alter table elokishini.products add column stock_qty integer check(stock_qty between 0 and 1000000);
create table elokishini.support_tickets (
 id uuid primary key default gen_random_uuid(), member uuid not null references elokishini.members(id),
 order_id uuid references elokishini.orders(id), category text not null check(category in ('Order','Delivery','Refund','Account','Other')),
 subject text not null check(length(subject) between 3 and 100), status text not null default 'Open' check(status in ('Open','Waiting for customer','Resolved')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table elokishini.support_messages (
 id uuid primary key default gen_random_uuid(), ticket uuid not null references elokishini.support_tickets(id),
 actor uuid not null references elokishini.members(id), body text not null check(length(body) between 2 and 2000), created_at timestamptz not null default now()
);
create index support_member_idx on elokishini.support_tickets(member,updated_at desc);
create index support_reply_idx on elokishini.support_messages(ticket,created_at);
create table elokishini.reviews (
 order_id uuid primary key references elokishini.orders(id), vendor uuid not null references elokishini.members(id),
 driver uuid references elokishini.members(id), store_rating integer not null check(store_rating between 1 and 5),
 driver_rating integer check(driver_rating between 1 and 5), created_at timestamptz not null default now()
);
create index reviews_vendor_idx on elokishini.reviews(vendor);
create table elokishini.driver_positions (
 order_id uuid primary key references elokishini.orders(id), driver uuid not null references elokishini.members(id),
 pin jsonb not null check(elokishini.valid_pin(pin)), updated_at timestamptz not null default now()
);
alter table elokishini.support_tickets enable row level security;
alter table elokishini.support_messages enable row level security;
alter table elokishini.reviews enable row level security;
alter table elokishini.driver_positions enable row level security;
revoke all on elokishini.support_tickets,elokishini.support_messages,elokishini.reviews,elokishini.driver_positions from public,anon,authenticated;
grant select,insert,update,delete on elokishini.support_tickets,elokishini.support_messages,elokishini.reviews,elokishini.driver_positions to service_role;
create function elokishini.clear_position() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status in ('Cancelled','Delivered') or old.driver is distinct from new.driver then delete from elokishini.driver_positions where order_id=new.id;end if;
 return new;
end $$;
revoke all on function elokishini.clear_position() from public,anon,authenticated;
grant execute on function elokishini.clear_position() to service_role;
create trigger clear_driver_position after update of status,driver on elokishini.orders for each row execute function elokishini.clear_position();
create function elokishini.ops_action(m elokishini.members,op text,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t elokishini.support_tickets; o elokishini.orders; oid uuid; body_in text:=trim(coalesce(payload->>'body','')); subject_in text:=trim(coalesce(payload->>'subject','')); cat_in text:=payload->>'category'; score int; ds int; result jsonb;
begin
 if op='supportList' then
  select coalesce(jsonb_agg(z.obj order by z.updated_at desc),'[]') into result from
    (select k.updated_at,jsonb_build_object('id',k.id,'order',k.order_id,'category',k.category,'subject',k.subject,'status',k.status,'updated',k.updated_at,
    'name',s.name,'role',s.role,'messages',(select coalesce(jsonb_agg(jsonb_build_object('body',a.body,'owner',a.actor<>k.member,'created',a.created_at) order by a.created_at),'[]') from elokishini.support_messages a where a.ticket=k.id)) obj
    from elokishini.support_tickets k join elokishini.members s on s.id=k.member
    where (m.role='owner' and m.state='approved') or k.member=m.id order by k.updated_at desc limit 100) z;
  return jsonb_build_object('tickets',result);
 elsif op='supportCreate' then
  if m.managed_by is not null or m.role='owner' then return jsonb_build_object('error','Use an independent customer or partner account.');end if;
  if length(subject_in) not between 3 and 100 or length(body_in) not between 2 and 2000 or cat_in not in ('Order','Delivery','Refund','Account','Other') then return jsonb_build_object('error','Check the subject, category and message.');end if;
  if (select count(*) from elokishini.support_tickets where member=m.id and created_at>now()-interval '1 hour')>=5 then return jsonb_build_object('error','Please update your existing ticket instead.');end if;
  if nullif(payload->>'order','') is not null then
   oid:=(payload->>'order')::uuid;
   select * into o from elokishini.orders where id=oid and m.id in (shopper,vendor,driver) and private_owner is null;
   if not found then return jsonb_build_object('error','Order not found.');end if;
  end if;
  insert into elokishini.support_tickets(member,order_id,category,subject) values(m.id,oid,cat_in,subject_in) returning * into t;
  insert into elokishini.support_messages(ticket,actor,body) values(t.id,m.id,body_in);
  return jsonb_build_object('ok',true,'id',t.id);
 elsif op in ('supportReply','supportResolve') then
  select * into t from elokishini.support_tickets where id=(payload->>'id')::uuid and ((m.role='owner' and m.state='approved') or member=m.id) for update;
  if not found then return jsonb_build_object('error','Ticket not found.');end if;
  if op='supportResolve' then
    if m.role<>'owner' then return jsonb_build_object('error','Owner access required.');end if;
    update elokishini.support_tickets set status='Resolved',updated_at=now() where id=t.id;
  else
    if t.status='Resolved' then return jsonb_build_object('error','This ticket is resolved. Open a new ticket if needed.');end if;
    if length(body_in) not between 2 and 2000 then return jsonb_build_object('error','Enter a message.');end if;
    if (select count(*) from elokishini.support_messages where ticket=t.id and created_at>now()-interval '1 minute')>=10 then return jsonb_build_object('error','Please wait before sending another reply.');end if;
    insert into elokishini.support_messages(ticket,actor,body) values(t.id,m.id,body_in);
    update elokishini.support_tickets set status=case when m.role='owner' then 'Waiting for customer' else 'Open' end,updated_at=now() where id=t.id;
  end if;
  return '{"ok":true}';
 elsif op='reviewOrder' then
  score:=(payload->>'storeRating')::int;ds:=(payload->>'driverRating')::int;
  select * into o from elokishini.orders where id=(payload->>'id')::uuid and shopper=m.id and status='Delivered' and private_owner is null and paymode='payfast';
  if not found or score not between 1 and 5 or score is null or (ds is not null and ds not between 1 and 5) then return jsonb_build_object('error','Only delivered paid orders can be reviewed.');end if;
  insert into elokishini.reviews(order_id,vendor,driver,store_rating,driver_rating) values(o.id,o.vendor,o.driver,score,ds) on conflict(order_id) do nothing;
  if not found then return jsonb_build_object('error','This order has already been reviewed.');end if;
  return '{"ok":true}';
 elsif op in ('positionUpdate','positionStop','positionGet','releaseDriver') then
  select * into o from elokishini.orders where id=(payload->>'id')::uuid and private_owner is null for update;
  if not found then return jsonb_build_object('error','Delivery not found.');end if;
  if op='positionGet' then
   if m.id<>o.shopper and not (m.role='owner' and m.state='approved') then return jsonb_build_object('error','Delivery not found.');end if;
   select jsonb_build_object('pin',p.pin,'updated',p.updated_at) into result from elokishini.driver_positions p where p.order_id=o.id and p.driver=o.driver and o.status='On the way' and p.updated_at>now()-interval '2 minutes';
   return coalesce(result,'{}'::jsonb);
  elsif op='releaseDriver' then
   if o.driver is null or o.status not in ('Placed','Preparing','Assigned') or (m.id is distinct from o.driver and not(m.role='owner' and m.state='approved')) then return jsonb_build_object('error','Driver can only be released before pickup.');end if;
   update elokishini.orders set driver=null,status=case when o.status='Assigned' then 'Ready' else o.status end,updated=now() where id=o.id;
   insert into elokishini.events(order_id,actor,kind) values(o.id,m.id,'Released-'||gen_random_uuid()::text);
   return jsonb_build_object('ok',true,'_driverAlert',jsonb_build_object('id',o.id,'kind','Placed'));
  elsif m.id is distinct from o.driver or o.status<>'On the way' then return jsonb_build_object('error','Only the assigned driver can share location during delivery.');end if;
  if op='positionStop' then delete from elokishini.driver_positions where order_id=o.id;return '{"ok":true}';end if;
  if not elokishini.valid_pin(payload->'pin') then return jsonb_build_object('error','Invalid map location.');end if;
  insert into elokishini.driver_positions(order_id,driver,pin) values(o.id,m.id,payload->'pin') on conflict(order_id) do update set pin=excluded.pin,updated_at=now(),driver=excluded.driver where elokishini.driver_positions.updated_at<now()-interval '5 seconds';
  return '{"ok":true}';
 end if;
 return jsonb_build_object('error','Action unavailable.');
end $$;
revoke all on function elokishini.ops_action(elokishini.members,text,jsonb) from public,anon,authenticated;
grant execute on function elokishini.ops_action(elokishini.members,text,jsonb) to service_role;
