create function elokishini.ops_service(m elokishini.members,op text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare r jsonb:='{}';x jsonb;target uuid;ord elokishini.orders;ticket uuid;perm text[];owner_ok boolean:=m.role='owner' and m.state='approved';ops_ok boolean:=elokishini.ops_permitted(m,'operations');mod_ok boolean:=elokishini.ops_permitted(m,'moderation');v text;d date; n int;ref text;
begin
 if op='opsRead' then
 r:=jsonb_build_object('permissions',coalesce((select permissions from elokishini.ops_staff where member=m.id),'{}'),
 'notices',coalesce((select jsonb_agg(a) from (select key,kind,message,created,seen from elokishini.ops_notice where recipient=m.id or (recipient is null and (owner_ok or (ops_ok and kind in ('Delivery escalation','Acceptance overdue','Delivery delay','Driver needed','Website unavailable','Website errors')))) order by created desc limit 60) a),'[]'),
 'expiry',coalesce((select jsonb_agg(a) from (select e.*,coalesce(b.shop,b.name) as name from elokishini.ops_expiry e join elokishini.members b on b.id=e.member where e.member=m.id or owner_ok order by e.expires limit 100) a),'[]'));
 if m.role='vendor' then
 r:=r||jsonb_build_object('hours',(select to_jsonb(h) from elokishini.ops_hours h where vendor=m.id),
 'best',coalesce((select jsonb_agg(a) from (select i->>'title' title,sum((i->>'qty')::int) qty,sum((i->>'qty')::bigint*(i->>'price')::bigint) sales
 from elokishini.orders a cross join lateral jsonb_array_elements(a.items) i where a.private_owner is null and vendor=m.id and status='Delivered' and a.created>=now()-interval '30 days' group by 1 order by 2 desc limit 10) a),'[]'));
 end if;
 if m.role in ('driver','vendor') then
 r:=r||jsonb_build_object('stats',elokishini.ops_stats(now()-interval '30 days',now(),m.id),
 'rating',(select round(avg(case when m.role='vendor' then rv.store_rating else rv.driver_rating end),1) from elokishini.reviews rv where m.id in (rv.vendor,rv.driver)));
 if m.role='driver' then r:=r #- '{stats,sales}';end if;
 end if;
 if mod_ok then
 r:=r||jsonb_build_object('queue',coalesce((select jsonb_agg(a) from (select z.id,z.xmin::text revision,z.title,z.description,z.price,z.variant_option,z.moderation,b.shop from elokishini.products z join elokishini.members b on b.id=z.vendor where z.moderation='pending' and b.removed_at is null and (b.managed_by is null or b.listed) order by z.created limit 80) a),'[]'));
 end if;
 if ops_ok then
 r:=r||jsonb_build_object('stats',elokishini.ops_stats(now()-interval '24 hours',now()),
 'jobs',coalesce((select jsonb_agg(a) from (select j.id,j.status,j.created,b.shop,j.driver is not null assigned,pr.incident from elokishini.orders j join elokishini.members b on b.id=j.vendor left join elokishini.ops_proof pr on pr.job=j.id where j.private_owner is null and j.status not in ('Cancelled','Delivered') order by j.created limit 100) a),'[]'),
 'reports',coalesce((select jsonb_agg(a) from (select * from elokishini.ops_reports order by ends desc,period limit 50) a),'[]'),
 'partners',coalesce((select jsonb_agg(a) from (select coalesce(nullif(b.shop,''),b.name) name,b.role,elokishini.ops_stats(now()-interval '30 days',now(),b.id) stats from elokishini.members b where b.role in ('driver','vendor') and b.state='approved' and b.removed_at is null and (b.managed_by is null or b.listed) order by b.created desc limit 100) a),'[]'),
 'health',(select to_jsonb(a) from (select created,status from elokishini.ops_checks where finished is not null order by created desc limit 1) a),
 'errors',(select coalesce(sum(n1.n),0) from elokishini.ops_errors n1 where bucket>=now()-interval '24 hours'),
 'overdue',(select count(*) from elokishini.support_tickets where status='Open' and updated_at<=now()-interval '24 hours'),
 'satisfaction',(select round(avg(rating),1) from elokishini.support_tickets));
 end if;
 if owner_ok then
 r:=r||jsonb_build_object('audit',coalesce((select jsonb_agg(a) from (select b.name,l.action,l.target,l.created from elokishini.ops_audit l join elokishini.members b on b.id=l.actor order by l.created desc limit 60) a),'[]'),
 'staff',coalesce((select jsonb_agg(jsonb_build_object('name',b.name,'email',b.email,'permissions',s.permissions)) from elokishini.ops_staff s join elokishini.members b on b.id=s.member),'[]'),
 'backup',elokishini.ops_backup_status(),
 'duplicates',coalesce((select jsonb_agg(a) from (select b.name,b.role,left(b.id::text,7) ref from elokishini.members b where b.removed_at is null and b.guest_email is null and b.managed_by is null and b.role<>'owner' and exists(select from elokishini.members y where y.id<>b.id and y.role=b.role and y.removed_at is null and y.guest_email is null and y.managed_by is null and (lower(y.email)=lower(b.email) or (length(regexp_replace(b.phone,'[^0-9]','','g'))>=9 and right(regexp_replace(y.phone,'[^0-9]','','g'),9)=right(regexp_replace(b.phone,'[^0-9]','','g'),9)))) limit 60) a),'[]'));
 end if;
 return r;
 elsif op='opsSeen' then
 update elokishini.ops_notice set seen=now() where seen is null and (recipient=m.id or (recipient is null and owner_ok));return '{"ok":true}';
 elsif op='opsStaff' and owner_ok then
 select id into target from elokishini.members where role='shopper' and email=lower(trim(p->>'email')) and removed_at is null and managed_by is null and guest_email is null and state='approved' and email_verified_at is not null for update;
 if target is null then return jsonb_build_object('error','Use an existing shopper account with a verified email address.');end if;
 perm:=array(select distinct jsonb_array_elements_text(p->'permissions'));
 if cardinality(perm)=0 then delete from elokishini.ops_staff where member=target;
 else insert into elokishini.ops_staff values(target,perm) on conflict(member) do update set permissions=excluded.permissions;end if;
 -- Changes take effect only in a fresh authenticated session.
 delete from elokishini.sessions where member=target;
 insert into elokishini.ops_audit(actor,action,target) values(m.id,'Staff access · '||coalesce(nullif(array_to_string(perm,','),''),'revoked'),target::text);
 elsif op='opsItem' and mod_ok then
 select jsonb_build_object('photo',z.photo,'other',z.alt_photo) into r from elokishini.products z where z.id=(p->>'id')::uuid and z.moderation='pending';return coalesce(r,'{}');
 elsif op='opsModerate' and mod_ok and p->>'decision' in ('approved','rejected') then
 update elokishini.products set moderation=p->>'decision' where id=(p->>'id')::uuid and moderation='pending' and xmin::text=p->>'revision' returning vendor,title into target,v;
 if not found then return jsonb_build_object('error','Item changed. Refresh the queue before deciding.');end if;
 perform elokishini.ops_notice_to('mod-'||gen_random_uuid(),target,'Product review',v||' · '||(p->>'decision'));
 insert into elokishini.ops_audit(actor,action,target) values(m.id,'Product '||(p->>'decision'),p->>'id');
 elsif op='opsHours' and m.role='vendor' and m.state='approved' then
 insert into elokishini.ops_hours values(m.id,(p->>'prep')::int,(p->>'scheduled')::boolean,array(select jsonb_array_elements_text(p->'days')::int),(p->>'opens')::time,(p->>'closes')::time,nullif(p->>'holiday','')::date,nullif(p->>'until','')::date)
 on conflict(vendor) do update set prep=excluded.prep,scheduled=excluded.scheduled,days=excluded.days,opens=excluded.opens,closes=excluded.closes,holiday=excluded.holiday,until_day=excluded.until_day;
 elsif op='opsExpiry' and (owner_ok or m.role in ('vendor','driver')) then
 target:=case when owner_ok then (p->>'member')::uuid else m.id end;
 if not exists(select from elokishini.members where id=target and role in ('vendor','driver') and removed_at is null) then return jsonb_build_object('error','Choose a partner.');end if;
 insert into elokishini.ops_expiry values(target,trim(p->>'document'),(p->>'expires')::date) on conflict(member,document) do update set expires=excluded.expires;
 insert into elokishini.ops_audit(actor,action,target) values(m.id,'Expiry reminder',target::text);
 elsif op='opsImport' and m.role='vendor' and m.state='approved' then
 perform 1 from elokishini.members where id=m.id for update;
 n:=jsonb_array_length(p->'rows');
 if n is null or n not between 1 and 60 or n+(select count(*) from elokishini.products where vendor=m.id)>60 then return jsonb_build_object('error','Up to 60 products per store, including existing items.');end if;
 begin
 for x in select value from jsonb_array_elements(p->'rows') loop
 v:=trim(coalesce(x->>'sku',''));
 if length(v) not between 1 and 45 or length(trim(coalesce(x->>'title',''))) not between 2 and 80 or length(coalesce(x->>'description',''))>500 or length(coalesce(x->>'unit',''))>45 or
 coalesce(x->>'price','') !~ '^[0-9]{1,8}$' or (x->>'price')::int not between 1 and 10000000 or coalesce(x->>'stock','') !~ '^[0-9]{1,7}$' or (x->>'stock')::int>1000000 or
 exists(select from elokishini.products where vendor=m.id and lower(sku)=lower(v)) then raise exception 'Invalid product';end if;
 insert into elokishini.products(vendor,sku,title,description,price,unit_label,stock_qty) values(m.id,v,trim(x->>'title'),coalesce(x->>'description',''),(x->>'price')::int,coalesce(x->>'unit',''),(x->>'stock')::int);
 end loop;
 exception when others then return jsonb_build_object('error','Import cancelled. Check duplicate SKUs, titles, prices and quantities.');end;
 elsif op='opsPresence' and m.role='driver' then
 if not (p?'pin') then delete from elokishini.ops_presence where driver=m.id;
 elsif m.active and m.state='approved' and elokishini.valid_pin(p->'pin') then
 insert into elokishini.ops_presence values(m.id,p->'pin',now()) on conflict(driver) do update set pin=excluded.pin,updated=now();
 else return jsonb_build_object('error','Go online with a valid location first.');end if;
 elsif op in ('opsProof','opsIncident','opsViewProof') then
 select * into ord from elokishini.orders where id=(p->>'id')::uuid and private_owner is null for update;
 if not found or not (owner_ok or m.id=ord.shopper or m.id is not distinct from ord.driver) then return jsonb_build_object('error','Delivery unavailable.');end if;
 if op='opsViewProof' then
 select jsonb_build_object('photo',a.photo,'incident',a.incident,'updated',a.updated) into r from elokishini.ops_proof a where a.job=ord.id;
 return coalesce(r,'{}');end if;
 if m.id is distinct from ord.driver or ord.status<>'On the way' then return jsonb_build_object('error','Only the assigned driver can record an active delivery.');end if;
 if op='opsProof' then
 v:=p->>'photo';
 if v is null or length(v) not between 100 and 78000 or v !~ '^data:image/(jpeg|webp);base64,[a-zA-Z0-9+/=]+$' then return jsonb_build_object('error','Upload a smaller delivery photo.');end if;
 insert into elokishini.ops_proof(job,driver,photo) values(ord.id,m.id,v) on conflict(job) do update set photo=excluded.photo,updated=now();
 else
 v:=p->>'incident';
 if v is null or v not in ('Customer unavailable','Unsafe delivery','Address not found','Delivery failed','Running late') then return jsonb_build_object('error','Choose a delivery problem.');end if;
 if (select count(*) from elokishini.support_tickets where member=m.id and created_at>now()-interval '1 hour')>=8 then return jsonb_build_object('error','Please update an existing support case.');end if;
 if exists(select from elokishini.ops_proof a where a.job=ord.id and a.incident=v and a.updated>now()-interval '30 minutes') then return jsonb_build_object('error','This issue was already reported.');end if;
 insert into elokishini.ops_proof(job,driver,incident) values(ord.id,m.id,v) on conflict(job) do update set incident=excluded.incident,updated=now();
 insert into elokishini.support_tickets(member,order_id,category,subject,escalated_at) values(m.id,ord.id,'Delivery',v,now()) returning id into ticket;
 insert into elokishini.support_messages(ticket,actor,body) values(ticket,m.id,'Delivery needs owner assistance. '||v);
 ref:='#'||upper(left(ord.id::text,7))||' · '||v;
 perform elokishini.ops_notice_to('issue-'||ticket,null,'Delivery escalation',ref,true);
 perform elokishini.ops_notice_to('issue-c-'||ticket,ord.shopper,'Delivery update',ref||'. Contact Mall Support for assistance.',true);
 return jsonb_build_object('ok',true,'id',ticket);
 end if;
 elsif op='opsSurvey' then
 update elokishini.support_tickets set rating=(p->>'rating')::int,feedback=trim(p->>'feedback') where id=(p->>'id')::uuid and member=m.id and status='Resolved' and rating is null and (p->>'rating')::int between 1 and 5;
 if not found then return jsonb_build_object('error','This survey is unavailable.');end if;
 elsif op='opsDelete' and m.role='shopper' and m.managed_by is null and m.guest_email is null then
 perform 1 from elokishini.members where id=m.id for update;
 insert into elokishini.attempts as throttle values('privacy-'||m.id,floor(extract(epoch from now())/600),1) on conflict(who,period) do update set n=throttle.n+1 returning throttle.n into n;
 if n>5 then return jsonb_build_object('error','Try again in 10 minutes.');end if;
 if m.secret is null or p->>'confirm' is distinct from 'DELETE' or octet_length(coalesce(p->>'password',''))>72 or extensions.crypt(coalesce(p->>'password',''),m.secret) is distinct from m.secret then return jsonb_build_object('error','Confirm your password and type DELETE.');end if;
 if exists(select from elokishini.orders where shopper=m.id and status not in ('Delivered','Cancelled')) or exists(select from elokishini.checkouts where shopper=m.id and state='pending') or exists(select from elokishini.support_tickets where member=m.id and status<>'Resolved') or exists(select from elokishini.ops_staff where member=m.id) then return jsonb_build_object('error','Close active orders, checkouts and cases or remove staff access first.');end if;
 delete from elokishini.sessions where member=m.id;delete from elokishini.recovery_tokens where member=m.id;delete from elokishini.email_verification where member=m.id;
 delete from elokishini.ops_notice where recipient=m.id;
 update elokishini.members set removed_at=now(),email='deleted-'||m.id||'@removed.invalid',name='Deleted shopper',phone='',area='',secret=null,email_verified_at=null,active=false,state='suspended' where id=m.id;
 else return jsonb_build_object('error','This action is unavailable for your account.');end if;
 return '{"ok":true}';
exception when check_violation or not_null_violation or data_exception then return jsonb_build_object('error','Check the fields, dates and limits before saving.');
end $$;
