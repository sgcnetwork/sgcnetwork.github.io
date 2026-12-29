create function elokishini.ops_backup_status() returns timestamptz language sql stable security definer set search_path='' as $$
 select max(verified) from elokishini.ops_snapshots
$$;
create function elokishini.ops_backup() returns void language plpgsql set search_path='' as $$
declare k text; b jsonb:='{}';v jsonb; restored jsonb; tab text;today date:=(now() at time zone 'Africa/Johannesburg')::date; tables text[]:=array['products','ops_hours','ops_expiry','support_tickets','support_messages','ops_staff','ops_reports','reviews','orders','events'];bytes bigint;
begin
 if not pg_try_advisory_xact_lock(68945131) then return;end if;
 select decrypted_secret into k from vault.decrypted_secrets where name='elokishini.ops.backup.v1';
 if k is null then
 perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'elokishini.ops.backup.v1','Mall operational snapshot key');
 select decrypted_secret into strict k from vault.decrypted_secrets where name='elokishini.ops.backup.v1';end if;
 select sum(pg_total_relation_size(('elokishini.'||t)::regclass)) into bytes from unnest(tables)t;
 if bytes>32000000 then raise exception 'Use independent backup storage for a larger dataset';end if;
 foreach tab in array tables loop
 execute format('select coalesce(jsonb_agg(to_jsonb(a)),''[]''::jsonb) from elokishini.%I a',tab) into v;
 b:=b||jsonb_build_object(tab,v);end loop;
 insert into elokishini.ops_snapshots(day,backup) values(today,extensions.pgp_sym_encrypt(b::text,k,'cipher-algo=aes256,compress-algo=1')) on conflict(day) do update set backup=excluded.backup,verified=null;
 select extensions.pgp_sym_decrypt(backup,k)::jsonb into strict restored from elokishini.ops_snapshots where day=today;
 if restored is distinct from b then raise exception 'Snapshot mismatch';end if;
 foreach tab in array tables loop
 execute format('create temporary table elm_verify on commit drop as select * from jsonb_populate_recordset(null::elokishini.%I,$1)',tab) using restored->tab;
 if (select count(*) from pg_temp.elm_verify)<>jsonb_array_length(b->tab) then raise exception 'Snapshot count mismatch';end if;
 drop table pg_temp.elm_verify;end loop;
 update elokishini.ops_snapshots set verified=now() where day=today;
 delete from elokishini.ops_snapshots where day<today-6;
exception when others then
 perform elokishini.ops_notice_to('backup-'||today,null,'Backup failed','Check snapshot storage and the recovery job.',true);
end $$;
create function elokishini.ops_daily() returns void language plpgsql set search_path='' as $$
declare today date:=(now() at time zone 'Africa/Johannesburg')::date;period_name text;a date;b date;t record;msg text;
begin
 foreach period_name in array array['day','week','month'] loop
 b:=date_trunc(period_name,today::timestamp)::date;a:=(b-make_interval(months=>case when period_name='month' then 1 else 0 end,days=>case period_name when 'day' then 1 when 'week' then 7 else 0 end))::date;
 insert into elokishini.ops_reports values(period_name,a,b-1,elokishini.ops_stats(a::timestamp at time zone 'Africa/Johannesburg',b::timestamp at time zone 'Africa/Johannesburg')) on conflict do nothing;
 end loop;
 for t in select * from elokishini.ops_expiry where expires-today in (30,7,1,0) loop
 msg:=t.document||' expires on '||t.expires||'. Review the partner documents.';
 perform elokishini.ops_notice_to('expiry-'||t.member||t.document||today,t.member,'Document reminder',msg,true);
 perform elokishini.ops_notice_to('expiry-owner-'||t.member||t.document||today,null,'Partner document reminder',msg);end loop;
 delete from elokishini.attempts where who like 'telemetry:%' and period<floor(extract(epoch from now())/600)-1;
 delete from elokishini.ops_errors where bucket<now()-interval '30 days';
 delete from elokishini.ops_checks where created<now()-interval '30 days';
 delete from elokishini.ops_notice where created<now()-interval '90 days';
 delete from elokishini.ops_audit where created<now()-interval '365 days';
 delete from elokishini.ops_offers where expires<now()-interval '7 days';
 delete from elokishini.ops_proof pr using elokishini.orders o where pr.job=o.id and o.status in ('Delivered','Cancelled') and o.updated<now()-interval '30 days' and not exists(select from elokishini.support_tickets st where st.order_id=o.id and st.status<>'Resolved');
 delete from elokishini.recovery_tokens where expires<now();
 delete from elokishini.email_verification where expires<now();
 perform elokishini.ops_backup();
end $$;
create function public.elm_consume_pulse(proof text) returns jsonb language sql security definer set search_path='' as $$
 delete from elokishini.ops_pulse where digest=extensions.digest(proof,'sha256') and expires>now() returning events
$$;
revoke all on function public.elm_consume_pulse(text) from public,anon,authenticated;
grant execute on function public.elm_consume_pulse(text) to service_role;
create function elokishini.ops_tick() returns void language plpgsql set search_path='' as $$
declare j elokishini.orders;t record;msg text;tok text;pushes jsonb:='[]';h text:=to_char(now(),'YYYYMMDDHH24');tries int;pick uuid;
begin
 if not pg_try_advisory_xact_lock(68945132) then return;end if;
 delete from elokishini.ops_presence where updated<now()-interval '5 minutes';
 delete from elokishini.ops_pulse where expires<now();
 for j in select * from elokishini.orders where private_owner is null and status not in ('Delivered','Cancelled') order by created for update skip locked loop
 if j.driver is null then
 pick:=elokishini.ops_assign(j);
 if pick is not null then pushes:=pushes||jsonb_build_object('id',j.id,'kind','Placed');end if;
 end if;
 msg:='Order #'||upper(left(j.id::text,7));
 if j.status='Placed' and j.created<=now()-interval '10 minutes' then
 perform elokishini.ops_notice_to('timeout-'||j.id,null,'Acceptance overdue',msg||' needs vendor follow-up.',true);
 perform elokishini.ops_notice_to('accept-'||j.id,j.vendor,'Acceptance overdue',msg||' is waiting for you.',true);end if;
 if j.driver is null and j.created<now()-interval '5 minutes' then perform elokishini.ops_notice_to('driver-'||j.id,null,'Driver needed',msg||' is still unassigned.',true);end if;
 if (j.status in ('Placed','Preparing') and j.created<now()-make_interval(mins=>coalesce((select prep from elokishini.ops_hours where vendor=j.vendor),30)+10))
 or (j.status in ('Assigned','Ready','On the way') and j.updated<now()-interval '45 minutes') then
 perform elokishini.ops_notice_to('late-'||j.id,null,'Delivery delay',msg||' may need assistance.',true);
 perform elokishini.ops_notice_to('late-c-'||j.id,j.shopper,'Delivery update',msg||' is taking longer than expected. Check the order or contact Mall Support.',true);end if;
 end loop;
 for t in select * from elokishini.support_tickets where status='Open' and updated_at<=now()-interval '24 hours' loop
 msg:='ELM-'||upper(left(t.id::text,13))||' needs a response.';
 update elokishini.support_tickets set escalated_at=now() where id=t.id and escalated_at is null;
 perform elokishini.ops_notice_to('case-'||t.id||'-'||current_date,null,'Overdue support case',msg,true);
 perform elokishini.ops_notice_to('case-member-'||t.id||t.updated_at,t.member,'Case escalated','ELM-'||upper(left(t.id::text,13))||' was escalated for follow-up.');end loop;
 select count(*) into tries from elokishini.attempts where period>=floor(extract(epoch from now())/600)-1 and who not like 'telemetry:%' and (n>=10 or (who like 'recover-email:%' and n>=4));
 if tries>0 then perform elokishini.ops_notice_to('attempts-'||h,null,'Account activity','Repeated sign-in, registration or recovery attempts need review.',true);end if;
 if exists(select from elokishini.ops_errors where bucket>=date_trunc('hour',now()) and n>=3) then perform elokishini.ops_notice_to('errors-'||h,null,'Website errors','Repeated website errors were reported. Review site health.',true);end if;
 update elokishini.ops_checks c set status=case when r.status_code=200 and position('E-LOKISHINI MALL' in upper(coalesce(r.content,'')))>0 then 200 else coalesce(nullif(r.status_code,200),0) end,finished=now() from net._http_response r where r.id=c.id and c.finished is null;
 update elokishini.ops_checks set status=0,finished=now() where finished is null and created<now()-interval '2 minutes';
 if (select count(*) from (select status from elokishini.ops_checks where finished is not null order by created desc limit 2) c where status<>200)=2 then
 perform elokishini.ops_notice_to('uptime-'||h,null,'Website unavailable','Two consecutive homepage checks failed. Check the domain and hosting.',true);end if;
 if not exists(select from elokishini.ops_checks where created>now()-interval '5 minutes') then
 insert into elokishini.ops_checks(id) values(net.http_get(url:='https://e-lokishini.sgcnetwork.co.za/',timeout_milliseconds:=10000));end if;
 if pushes<>'[]' or exists(select from elokishini.mail_outbox where sent_at is null and attempts<10 and next_attempt<=now()) then
 tok:=encode(extensions.gen_random_bytes(32),'hex');
 insert into elokishini.ops_pulse values(extensions.digest(tok,'sha256'),now()+interval '90 seconds',pushes);
 perform net.http_post(url:='https://bxpexanyoyubxeqqlggh.supabase.co/functions/v1/elokishini-mall',body:=jsonb_build_object('op','automationPulse','payload',jsonb_build_object('proof',tok)),timeout_milliseconds:=15000);
 end if;
end $$;
create function elokishini.ops_ticket_trigger() returns trigger language plpgsql set search_path='' as $$
declare ref text:='ELM-'||upper(left(new.id::text,13));
begin
 if new.status='Open' and tg_op='UPDATE' then new.escalated_at:=null;end if;
 if new.status='Open' then perform elokishini.ops_notice_to('opened-'||new.id||new.updated_at,null,'Support request',ref||' needs a response.');
 else perform elokishini.ops_notice_to('reply-'||new.id||new.updated_at,new.member,'Support update',ref||' · '||new.status||case when new.status='Resolved' then '. You can now rate your support.' else '' end,true);end if;
 return new;
end $$;
create trigger elm_case before insert or update of status on elokishini.support_tickets for each row execute function elokishini.ops_ticket_trigger();
do $grants$ declare f record;begin
 for f in select oid::regprocedure as fqn,proname from pg_proc where pronamespace='elokishini'::regnamespace and left(proname,4)='ops_' and proname<>'ops_action' loop
 execute format('revoke all on function %s from public,anon,authenticated',f.fqn);
 if f.proname not in ('ops_backup','ops_daily','ops_tick') then execute format('grant execute on function %s to service_role',f.fqn);end if;
 end loop;
end $grants$;
select cron.schedule('elm-operations-minute','* * * * *','select elokishini.ops_tick()');
select cron.schedule('elm-operations-daily','10 22 * * *','select elokishini.ops_daily()');
