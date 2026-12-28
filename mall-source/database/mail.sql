create table elokishini.mail_outbox (
 id uuid primary key default gen_random_uuid(), recipient text not null, subject text not null, body text not null,
 fingerprint text unique not null, created_at timestamptz not null default now(), next_attempt timestamptz not null default now(),
 attempts int not null default 0, sent_at timestamptz, last_error text
);
alter table elokishini.mail_outbox enable row level security;
revoke all on elokishini.mail_outbox from public,anon,authenticated;
grant select,insert,update,delete on elokishini.mail_outbox to service_role;
create index mail_pending on elokishini.mail_outbox(next_attempt) where sent_at is null and attempts<10;
create function elokishini.enqueue_mail(recipient text,subject text,body text,fingerprint text) returns void language sql set search_path='' as $$
 insert into elokishini.mail_outbox(recipient,subject,body,fingerprint)
 select recipient,subject,body,fingerprint where recipient ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
 on conflict(fingerprint) do nothing
$$;
create function elokishini.order_mail_trigger() returns trigger language plpgsql set search_path='' as $$
declare mail text; storemail text; ref text:=upper(left(new.id::text,7)); label text; message text;
begin
 if new.private_owner is not null or new.paymode<>'payfast' then return new;end if;
 if tg_op='UPDATE' then
  if new.status is not distinct from old.status and new.driver is not distinct from old.driver then return new;end if;
 end if;
 select coalesce(guest_email,email) into mail from elokishini.members where id=new.shopper;
 select email into storemail from elokishini.members where id=new.vendor;
 label:=case new.status when 'Placed' then 'Payment confirmed and order placed' when 'Preparing' then 'Your store is preparing the order' when 'Ready' then 'Order ready for pickup' when 'Assigned' then 'Driver assigned' when 'On the way' then 'Order is on the way' when 'Delivered' then 'Order delivered' when 'Cancelled' then 'Order cancelled; refund requires review' else new.status end;
 if tg_op='UPDATE' and old.status=new.status and new.driver is distinct from old.driver then label:=case when new.driver is null then 'Delivery reassignment in progress' else 'Driver assigned' end;end if;
 message:=label||E'\nOrder #'||ref||E'\nTotal: R'||to_char(new.total::numeric/100,'FM999999990.00')||E'\n\nTrack the order or contact Mall Support at https://e-lokishini.sgcnetwork.co.za/. No sensitive delivery details are included in this email.';
 perform elokishini.enqueue_mail(mail,'E-Lokishini Mall · Order #'||ref||' · '||label,message,'order:'||new.id||':'||label||':'||coalesce(new.driver::text,'none')||':shopper');
 if tg_op='INSERT' then perform elokishini.enqueue_mail(storemail,'E-Lokishini Mall · New paid order #'||ref,'A verified customer payment was received. Open your vendor dashboard to review and prepare order #'||ref||'. https://e-lokishini.sgcnetwork.co.za/#vendor','order:'||new.id||':vendor');end if;
 return new;
exception when others then raise warning 'Mall order email enqueue unavailable';return new;
end $$;
create trigger mall_order_mail after insert or update of status,driver on elokishini.orders for each row execute function elokishini.order_mail_trigger();
create function elokishini.application_mail_trigger() returns trigger language plpgsql set search_path='' as $$
begin
 if new.role in ('vendor','driver') and new.state is distinct from old.state and new.state in ('approved','declined','suspended') and new.managed_by is null and new.invite_hash is null then
 perform elokishini.enqueue_mail(new.email,'E-Lokishini Mall · Application status','Your '||new.role||' application status is now '||new.state||'. Sign in to your dashboard to see the current status and contact support if needed. https://e-lokishini.sgcnetwork.co.za/#'||new.role,'application:'||new.id||':'||new.state||':'||gen_random_uuid());
 end if;return new;
exception when others then raise warning 'Mall application email enqueue unavailable';return new;
end $$;
create trigger mall_application_mail after update of state on elokishini.members for each row execute function elokishini.application_mail_trigger();
create function public.elokishini_mail_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 with work as (select id from elokishini.mail_outbox where sent_at is null and attempts<10 and next_attempt<=now() order by created_at limit 8 for update skip locked),
 taken as (update elokishini.mail_outbox m set attempts=m.attempts+1,next_attempt=now()+interval '5 minutes' from work where m.id=work.id returning m.id,m.recipient,m.subject,m.body)
 select coalesce(jsonb_agg(to_jsonb(taken)),'[]') into result from taken;
 return result;
end $$;
create function public.elokishini_mail_finish(mail_id uuid,success boolean) returns void language sql security definer set search_path='' as $$
 update elokishini.mail_outbox set sent_at=case when success then now() else sent_at end,last_error=case when success then null else 'Email delivery not confirmed' end,next_attempt=case when success then next_attempt else now()+interval '5 minutes' end where id=mail_id and sent_at is null
$$;
revoke all on function elokishini.enqueue_mail(text,text,text,text),elokishini.order_mail_trigger(),elokishini.application_mail_trigger(),public.elokishini_mail_claim(),public.elokishini_mail_finish(uuid,boolean) from public,anon,authenticated;
grant execute on function elokishini.enqueue_mail(text,text,text,text),elokishini.order_mail_trigger(),elokishini.application_mail_trigger(),public.elokishini_mail_claim(),public.elokishini_mail_finish(uuid,boolean) to service_role;
