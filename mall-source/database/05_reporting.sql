-- Preserve the response deadline when a requester follows up.
alter table elokishini.support_tickets add column respond_by timestamptz;
update elokishini.support_tickets set respond_by=updated_at+interval '24 hours' where status='Open';
create index elm_sla on elokishini.support_tickets(respond_by) where status='Open';
create or replace function elokishini.ops_ticket_trigger() returns trigger language plpgsql set search_path='' as $$
declare ref text:='ELM-'||upper(left(new.id::text,13));
begin
 if new.status='Open' then
  if tg_op='INSERT' or old.status<>'Open' then
   if tg_op='UPDATE' then new.escalated_at:=null;end if;
   new.respond_by:=new.updated_at+interval '24 hours';
  end if;
  perform elokishini.ops_notice_to('opened-'||new.id||new.updated_at,null,'Support request',ref||' needs a response.');
 else
  new.respond_by:=null;
  perform elokishini.ops_notice_to('reply-'||new.id||new.updated_at,new.member,'Support update',ref||' · '||new.status||case when new.status='Resolved' then '. You can now rate your support.' else '' end,true);
 end if;
 return new;
end $$;

-- Retain the underlying delivery counts. Count only verified paid sales.
create or replace function elokishini.ops_stats(a timestamptz,b timestamptz,person uuid default null) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('orders',count(*),'delivered',count(*) filter(where j.status='Delivered'),'open',count(*) filter(where j.status not in ('Cancelled','Delivered')),
 'cancelled',count(*) filter(where j.status='Cancelled'),'sales',coalesce(sum(j.subtotal) filter(where j.status='Delivered' and j.paymode='payfast' and exists(select 1 from elokishini.payments receipt where receipt.order_id=j.id and receipt.state='paid')),0),
 'minutes',round(avg(extract(epoch from (j.updated-j.created))/60) filter(where j.status='Delivered')))
 from elokishini.orders j where j.private_owner is null and j.created>=a and j.created<b and (person is null or person in (j.vendor,j.driver))
$$;
do $patch$ declare s text;begin
 s:=pg_get_functiondef('elokishini.ops_service(elokishini.members,text,jsonb)'::regprocedure);
 if strpos(s,$a$vendor=m.id and status='Delivered' and a.created$a$)=0 then raise exception 'Unexpected reporting source';end if;
 s:=replace(s,$a$vendor=m.id and status='Delivered' and a.created$a$,$b$vendor=m.id and status='Delivered' and a.paymode='payfast' and exists(select from elokishini.payments receipt where receipt.order_id=a.id and receipt.state='paid') and a.created$b$);
 s:=replace(s,$a$status='Open' and updated_at<=now()-interval '24 hours'$a$,$b$status='Open' and respond_by<=now()$b$);
 execute s;
 s:=pg_get_functiondef('elokishini.ops_tick()'::regprocedure);
 s:=replace(s,$a$status='Open' and updated_at<=now()-interval '24 hours'$a$,$b$status='Open' and respond_by<=now()$b$);
 s:=replace(s,$a$'case-member-'||t.id||t.updated_at$a$,$b$'case-member-'||t.id||t.respond_by$b$);
 execute s;
 s:=pg_get_functiondef('elokishini.ops_action(elokishini.members,text,jsonb)'::regprocedure);
 s:=replace(s,$a$then k.updated_at+interval '24 hours' end$a$,$b$then k.respond_by end$b$);
 execute s;
 s:=pg_get_functiondef('public.elokishini_v1(text,jsonb,text,uuid,text)'::regprocedure);
 if strpos(s,$a$'about',v.about,'hours',v.hours,$a$)=0 then raise exception 'Unexpected catalogue source';end if;
 s:=replace(s,$a$'about',v.about,'hours',v.hours,$a$,$b$'about',v.about,'hours',v.hours,'schedule',(select to_jsonb(h)-'vendor' from elokishini.ops_hours h where h.vendor=v.id),$b$);
 execute s;
end $patch$;

