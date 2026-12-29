-- Check order readiness without starting checkout or reserving a driver.
create function elokishini.ops_coverage() returns void language plpgsql set search_path='' as $$
declare v record;job elokishini.orders;covered boolean;prior text;k text;
begin
 if not pg_try_advisory_xact_lock(68945133) then return;end if;
 for v in
 select m.id,m.shop,m.area from elokishini.members m where m.role='vendor' and m.state='approved' and m.active and m.removed_at is null
 and m.invite_hash is null and (m.managed_by is null or m.listed) and m.pickup_pin is not null and elokishini.ops_open(m.id)
 and elokishini.vendor_cleared(m.id,m.category) and exists(select 1 from elokishini.products p where p.vendor=m.id and p.moderation='approved' and p.available and coalesce(p.stock_qty,1)>0)
 loop
  job.area:=v.area;job.status:='Placed';
  k:='coverage-'||v.id;
  select kind into prior from elokishini.ops_notice where key=k;
  covered:=exists(select from elokishini.members d where d.role='driver' and elokishini.can_offer(d,job));
  if not covered and prior is distinct from 'No available driver' then
   insert into elokishini.ops_notice(key,recipient,kind,message)
    values(k,null,'No available driver',v.shop||' · '||v.area||'. Check driver document approval, service area, availability and active assignments. New deliveries cannot start until an eligible driver is available.')
    on conflict(key) do update set kind=excluded.kind,message=excluded.message,created=now(),seen=null;
  elsif covered and prior='No available driver' then
   update elokishini.ops_notice set kind='Delivery coverage restored',message=v.shop||' · '||v.area||'. At least one eligible driver is available again.',created=now(),seen=null where key=k;
  end if;
 end loop;
end $$;
revoke all on function elokishini.ops_coverage() from public,anon,authenticated,service_role;
select cron.schedule('elm-operations-coverage','*/5 * * * *','select elokishini.ops_coverage()');

