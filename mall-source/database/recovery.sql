create table elokishini.recovery_tokens (
 digest text primary key, member uuid not null references elokishini.members(id) on delete cascade,
 kind text not null check(kind in ('password','guest')), expires timestamptz not null
);
alter table elokishini.recovery_tokens enable row level security;
revoke all on elokishini.recovery_tokens from public,anon,authenticated;
grant select,insert,update,delete on elokishini.recovery_tokens to service_role;
create function public.elokishini_recovery(op text,payload jsonb,client_id text) returns jsonb language plpgsql security definer set search_path='' as $$
declare m elokishini.members;r elokishini.recovery_tokens;email_in text:=lower(trim(coalesce(payload->>'email','')));kind_in text:=payload->>'kind';role_in text:=payload->>'role';pw text:=coalesce(payload->>'password','');token text;bucket bigint:=floor(extract(epoch from now())/600);n int;h text;generic jsonb:='{"ok":true}';
begin
 if op='request' then
  if length(email_in)>160 or email_in !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or kind_in not in ('password','guest') then return generic;end if;
  insert into elokishini.attempts as a values('recover-ip:'||client_id,bucket,1) on conflict(who,period) do update set n=a.n+1 returning a.n into n;
  if n>15 then return generic;end if;
  h:=encode(extensions.digest(email_in,'sha256'),'hex');
  insert into elokishini.attempts as a values('recover-email:'||h,bucket,1) on conflict(who,period) do update set n=a.n+1 returning a.n into n;
  if n>3 then return generic;end if;
  delete from elokishini.recovery_tokens where expires<now();
  if kind_in='guest' then
   select a.* into m from elokishini.members a where a.guest_email=email_in and a.role='shopper' and a.state='approved' and exists(select 1 from elokishini.orders o where o.shopper=a.id and o.private_owner is null and o.paymode='payfast') order by a.created desc limit 1;
  elsif role_in in ('shopper','vendor','driver') then
   select a.* into m from elokishini.members a where a.email=email_in and a.role=role_in and a.secret is not null and a.guest_email is null and a.managed_by is null and a.removed_at is null limit 1;
  end if;
  if m.id is null then return generic;end if;
  perform 1 from elokishini.members where id=m.id for update;
  delete from elokishini.recovery_tokens where member=m.id and kind=kind_in;
  token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into elokishini.recovery_tokens values(encode(extensions.digest(token,'sha256'),'hex'),m.id,kind_in,now()+interval '20 minutes');
  return jsonb_build_object('ok',true,'mail',jsonb_build_object('email',email_in,'token',token,'kind',kind_in));
 elsif op='complete' then
  if coalesce(payload->>'token','') !~ '^[a-f0-9]{64}$' then return jsonb_build_object('error','Invalid or expired recovery link.');end if;
  insert into elokishini.attempts as a values('recover-complete:'||client_id,bucket,1) on conflict(who,period) do update set n=a.n+1 returning a.n into n;
  if n>30 then return jsonb_build_object('error','Too many attempts. Please try later.');end if;
  select * into r from elokishini.recovery_tokens where digest=encode(extensions.digest(payload->>'token','sha256'),'hex') and expires>now() for update;
  if not found then return jsonb_build_object('error','Invalid or expired recovery link.');end if;
  select * into m from elokishini.members where id=r.member and removed_at is null and role<>'owner' for update;
  if not found then return jsonb_build_object('error','Invalid or expired recovery link.');end if;
  if r.kind='password' then
   if length(pw)<10 or octet_length(pw)>72 then return jsonb_build_object('error','Choose a password of 10 to 72 bytes.');end if;
   update elokishini.members set secret=extensions.crypt(pw,extensions.gen_salt('bf',11)) where id=m.id;
   delete from elokishini.sessions where member=m.id;
   delete from elokishini.recovery_tokens where member=m.id;
   return jsonb_build_object('ok',true,'role',m.role);
  elsif r.kind='guest' and m.guest_email is not null and m.state='approved' then
   delete from elokishini.recovery_tokens where member=m.id;
   token:=encode(extensions.gen_random_bytes(32),'hex');
   insert into elokishini.sessions values(encode(extensions.digest(token,'sha256'),'hex'),m.id,now()+interval '7 days');
   return jsonb_build_object('ok',true,'token',token,'member',(to_jsonb(m)-'secret'-'invite_hash'-'invite_until')||jsonb_build_object('email',m.guest_email));
  end if;
 end if;
 return jsonb_build_object('error','Invalid or expired recovery link.');
end $$;
revoke all on function public.elokishini_recovery(text,jsonb,text) from public,anon,authenticated;
grant execute on function public.elokishini_recovery(text,jsonb,text) to service_role;
