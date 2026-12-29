-- E-Lokishini website operations. Apply files in order, in one transaction.
alter table elokishini.products add column moderation text not null default 'approved' check(moderation in ('pending','approved','rejected'));
alter table elokishini.products alter column moderation set default 'pending';
create index elm_shop_items on elokishini.products(vendor,created desc) where available and moderation='approved';
alter table elokishini.support_tickets add column rating smallint check(rating between 1 and 5),
 add column feedback text check(length(feedback)<=300),add column escalated_at timestamptz;
create unique index elm_ticket_ref on elokishini.support_tickets(left(id::text,13));
create index elm_open_due on elokishini.support_tickets(updated_at) where status='Open';
create table elokishini.ops_hours(vendor uuid primary key references elokishini.members, prep int not null check(prep between 1 and 720),
 scheduled boolean not null,days int[] not null,opens time not null,closes time not null,holiday date,until_day date,
 check(not scheduled or (opens<>closes and cardinality(days)>0 and days <@ array[1,2,3,4,5,6,7])),
 check((holiday is null and until_day is null) or (holiday is not null and until_day is not null and until_day>=holiday)));
create table elokishini.ops_expiry(member uuid references elokishini.members, document text check(length(document) between 2 and 60),expires date not null,primary key(member,document));
create table elokishini.ops_staff(member uuid primary key references elokishini.members,permissions text[] not null check(permissions <@ array['operations','moderation','support']));
create table elokishini.ops_audit(id uuid primary key default gen_random_uuid(),actor uuid references elokishini.members,action text not null,target text,created timestamptz default now());
create table elokishini.ops_notice(key text primary key,recipient uuid references elokishini.members,kind text not null,message text not null,created timestamptz default now(),seen timestamptz);
create index elm_notices on elokishini.ops_notice(recipient,created desc);
create table elokishini.ops_reports(period text,starts date,ends date,stats jsonb not null,primary key(period,starts));
create table elokishini.ops_presence(driver uuid primary key references elokishini.members,pin jsonb not null check(elokishini.valid_pin(pin)),updated timestamptz not null default now());
create table elokishini.ops_offers(job uuid references elokishini.orders,driver uuid references elokishini.members,expires timestamptz not null,primary key(job,driver));
create index elm_offers on elokishini.ops_offers(driver,expires);
create unique index elm_capacity on elokishini.orders(driver) where private_owner is null and driver is not null and status not in ('Cancelled','Delivered');
create table elokishini.ops_proof(job uuid primary key references elokishini.orders,driver uuid not null references elokishini.members,photo text,incident text,updated timestamptz default now());
create table elokishini.ops_errors(bucket timestamptz,kind text,n int default 1,primary key(bucket,kind));
create table elokishini.ops_checks(id bigint primary key,created timestamptz default now(),status int,finished timestamptz);
create table elokishini.ops_pulse(digest bytea primary key,expires timestamptz not null,events jsonb not null);
create table elokishini.ops_snapshots(day date primary key,backup bytea not null,verified timestamptz);
do $access$ declare r record;begin
 for r in select tablename from pg_tables where schemaname='elokishini' and left(tablename,4)='ops_' loop
  execute format('alter table elokishini.%I enable row level security',r.tablename);
  execute format('revoke all on elokishini.%I from public,anon,authenticated',r.tablename);
  if r.tablename not in ('ops_snapshots','ops_pulse') then execute format('grant select,insert,update,delete on elokishini.%I to service_role',r.tablename);end if;
 end loop;
end $access$;
create function elokishini.ops_permitted(m elokishini.members,perm text) returns boolean language sql stable set search_path='' as $$
 select coalesce(m.state='approved' and m.removed_at is null and (m.role='owner' or
 (m.role='shopper' and m.guest_email is null and m.email_verified_at is not null and exists(select from elokishini.ops_staff a where a.member=m.id and perm=any(a.permissions)))),false)
$$;
create function elokishini.ops_open(vid uuid,ts timestamptz default now()) returns boolean language sql stable set search_path='' as $$
 select coalesce((select case when t::date between h.holiday and h.until_day then false when not h.scheduled then true
 when h.opens<h.closes then extract(isodow from t)::int=any(h.days) and t::time>=h.opens and t::time<h.closes
 else (extract(isodow from t)::int=any(h.days) and t::time>=h.opens)
 or (extract(isodow from (t-interval '1 day'))::int=any(h.days) and t::time<h.closes) end
 from elokishini.ops_hours h cross join (select ts at time zone 'Africa/Johannesburg' t) a where h.vendor=vid),true)
$$;
create function elokishini.ops_notice_to(k text,uid uuid,kind text,msg text,mail boolean default false) returns void language plpgsql set search_path='' as $$
declare addr text;
begin
 insert into elokishini.ops_notice(key,recipient,kind,message) values(k,uid,kind,msg) on conflict do nothing;
 if found and mail then
  select coalesce(guest_email,email) into addr from elokishini.members where (id=uid or (uid is null and role='owner')) and removed_at is null and managed_by is null and invite_hash is null and (email_verification_required is not true or email_verified_at is not null);
  perform elokishini.enqueue_mail(addr,'E-Lokishini Mall · '||kind,msg||E'\nOpen the website for details. https://e-lokishini.sgcnetwork.co.za/','ops:'||k);
 end if;
end $$;
create function elokishini.ops_item() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.title,new.description,new.photo,new.alt_photo,new.unit_label,new.variant_group,new.variant_option) is distinct from (old.title,old.description,old.photo,old.alt_photo,old.unit_label,old.variant_group,old.variant_option) then new.moderation:='pending';end if;
 if new.stock_qty<=5 and (tg_op='INSERT' or old.stock_qty is null or old.stock_qty>5 or (new.stock_qty=0 and old.stock_qty>0)) then
 perform elokishini.ops_notice_to('stock-'||new.id||'-'||gen_random_uuid(),new.vendor,'Low stock',left(new.title,80)||' has '||new.stock_qty||' left.',true);end if;
 return new;
end $$;
create trigger elm_stock before insert or update on elokishini.products for each row execute function elokishini.ops_item();
create function elokishini.ops_eligible(m elokishini.members,o elokishini.orders) returns boolean language sql stable set search_path='' as $$
 select coalesce(m.role='driver' and m.state='approved' and m.active and m.removed_at is null and o.driver is null and o.status in ('Placed','Preparing','Ready')
 and (case when o.private_owner is not null then o.private_owner=m.managed_by else
 (m.managed_by is null or m.listed) and elokishini.serves(m.area,o.area) and exists(select from elokishini.driver_documents d where d.driver=m.id and d.approved_at is not null)
 and not exists(select from elokishini.orders b where b.driver=m.id and b.private_owner is null and b.status not in ('Cancelled','Delivered'))
 and not exists(select from elokishini.ops_offers f where f.driver=m.id and f.job is distinct from o.id and f.expires>now()) end),false)
$$;
create or replace function elokishini.can_offer(m elokishini.members,o elokishini.orders) returns boolean language sql stable set search_path='' as $$
 select elokishini.ops_eligible(m,o) and (o.id is null or o.private_owner is not null or
 not exists(select from elokishini.ops_offers f where f.job=o.id and f.driver<>m.id and f.expires>now()))
$$;
create function elokishini.ops_assign(o elokishini.orders) returns uuid language plpgsql set search_path='' as $$
declare selected uuid;
begin
 if o.private_owner is not null or o.driver is not null or o.status not in ('Placed','Preparing','Ready') then return null;end if;
 if not pg_try_advisory_xact_lock(68945130) then return null;end if;
 if exists(select from elokishini.ops_offers f join elokishini.members d on d.id=f.driver where f.job=o.id and f.expires>now() and elokishini.ops_eligible(d,o)) then return null;end if;
 update elokishini.ops_offers set expires=now() where job=o.id and expires>now();
 select d.id into selected from elokishini.members d join elokishini.ops_presence pr on pr.driver=d.id join elokishini.members v on v.id=o.vendor
 where elokishini.ops_eligible(d,o) and pr.updated>now()-interval '5 minutes' and v.pickup_pin is not null
 and not exists(select from elokishini.ops_offers f where f.job=o.id and f.driver=d.id)
 order by elokishini.distance_m(pr.pin,v.pickup_pin),pr.updated desc limit 1;
 if selected is not null then
 insert into elokishini.ops_offers values(o.id,selected,now()+interval '2 minutes');
 perform elokishini.ops_notice_to('offer-'||o.id||selected,selected,'Delivery offer','Priority offer for #'||upper(left(o.id::text,7))||' for two minutes. Check availability before accepting.');
 end if;return selected;
end $$;
create function elokishini.ops_order() returns trigger language plpgsql set search_path='' as $$
begin
 if new.private_owner is not null then return new;end if;
 if new.driver is not null or new.status in ('Cancelled','Delivered') then
 update elokishini.ops_offers set expires=now() where job=new.id and expires>now();
 elsif tg_op='INSERT' or old.driver is not null then
 if tg_op='UPDATE' then insert into elokishini.ops_offers values(new.id,old.driver,now()) on conflict do nothing;end if;
 perform elokishini.ops_assign(new);
 end if;
 return new;
exception when others then raise warning 'Mall dispatch deferred to next scheduled check';return new;
end $$;
create trigger elm_dispatch after insert or update of status,driver on elokishini.orders for each row execute function elokishini.ops_order();
create function elokishini.ops_stats(a timestamptz,b timestamptz,person uuid default null) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('orders',count(*),'delivered',count(*) filter(where status='Delivered'),'open',count(*) filter(where status not in ('Cancelled','Delivered')),
 'cancelled',count(*) filter(where status='Cancelled'),'sales',coalesce(sum(subtotal) filter(where status='Delivered'),0),
 'minutes',round(avg(extract(epoch from (updated-created))/60) filter(where status='Delivered')))
 from elokishini.orders where private_owner is null and created>=a and created<b and (person is null or person in (vendor,driver))
$$;
create function elokishini.ops_duplicate() returns trigger language plpgsql set search_path='' as $$
declare ph text:=right(regexp_replace(new.phone,'[^0-9]','','g'),9);
begin
 if new.managed_by is null and new.guest_email is null and new.role<>'owner' and new.removed_at is null and exists(
 select from elokishini.members x where x.id<>new.id and x.managed_by is null and x.role=new.role and x.removed_at is null and x.guest_email is null and (lower(x.email)=lower(new.email) or (length(ph)=9 and ph=right(regexp_replace(x.phone,'[^0-9]','','g'),9)))) then
 perform elokishini.ops_notice_to('duplicate-'||new.id||current_date,null,'Possible duplicate','Review the '||new.role||' profile '||left(new.id::text,7)||' before taking any action.');end if;return new;
end $$;
create trigger elm_dupe after insert or update of phone,email on elokishini.members for each row execute function elokishini.ops_duplicate();
