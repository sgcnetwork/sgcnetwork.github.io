alter table elokishini.members add column email_verified_at timestamptz, add column email_verification_required boolean not null default false;
create table elokishini.email_verification (
 digest text primary key,member uuid not null unique references elokishini.members(id) on delete cascade, email text not null,created_at timestamptz not null default now(),expires timestamptz not null
);
alter table elokishini.email_verification enable row level security;
revoke all on elokishini.email_verification from public,anon,authenticated;
grant select,insert,update,delete on elokishini.email_verification to service_role;
create function public.elokishini_email_verify(op text,payload jsonb,session_key text,client_id text) returns jsonb language plpgsql security definer set search_path='' as $$
declare m elokishini.members;r elokishini.email_verification;token text;bucket bigint:=floor(extract(epoch from now())/600);n int;
begin
 if op='request' then
  select a.* into m from elokishini.members a join elokishini.sessions s on s.member=a.id where s.digest=encode(extensions.digest(coalesce(session_key,''),'sha256'),'hex') and s.expires>now() and a.removed_at is null and a.managed_by is null and a.role in ('shopper','driver','vendor') and a.guest_email is null and a.secret is not null for update of a;
  if not found then return jsonb_build_object('error','Sign in to verify your email.');end if;
  if m.email_verified_at is not null then return jsonb_build_object('ok',true,'verified',true);end if;
  insert into elokishini.attempts as a values('verify-email:'||m.id,bucket,1) on conflict(who,period) do update set n=a.n+1 returning a.n into n;
  if n>3 then return jsonb_build_object('error','Please wait before requesting another link.');end if;
  if exists(select 1 from elokishini.email_verification where member=m.id and created_at>now()-interval '60 seconds') then return jsonb_build_object('error','Please wait one minute before requesting another link.');end if;
  delete from elokishini.email_verification where member=m.id or expires<=now();
  token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into elokishini.email_verification(digest,member,email,expires) values(encode(extensions.digest(token,'sha256'),'hex'),m.id,m.email,now()+interval '30 minutes');
  return jsonb_build_object('ok',true,'mail',jsonb_build_object('email',m.email,'token',token));
 elsif op='complete' then
  if coalesce(payload->>'token','') !~ '^[a-f0-9]{64}$' then return jsonb_build_object('error','Invalid or expired verification link.');end if;
  insert into elokishini.attempts as a values('verify-link:'||client_id,bucket,1) on conflict(who,period) do update set n=a.n+1 returning a.n into n;
  if n>30 then return jsonb_build_object('error','Try again later.');end if;
  select * into r from elokishini.email_verification where digest=encode(extensions.digest(payload->>'token','sha256'),'hex') and expires>now() for update;
  if not found then return jsonb_build_object('error','Invalid, expired or already used verification link.');end if;
  update elokishini.members set email_verified_at=now() where id=r.member and email=r.email and removed_at is null;
  if not found then return jsonb_build_object('error','Invalid verification link.');end if;
  delete from elokishini.email_verification where member=r.member;
  return jsonb_build_object('ok',true,'verified',true);
 end if;
 return jsonb_build_object('error','Invalid verification action.');
end $$;
revoke all on function public.elokishini_email_verify(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.elokishini_email_verify(text,jsonb,text,text) to service_role;
do $patch$
declare s text;old text;new text;
begin
 select pg_get_functiondef('public.elokishini_v1(text,jsonb,text,uuid,text)'::regprocedure) into s;
 old:=$s$if me.id is null then return jsonb_build_object('error','An account already exists for this role. Sign in instead.'); end if;$s$;
 new:=old||$s$
     if role_in<>'owner' then update elokishini.members set email_verification_required=true where id=me.id returning * into me;end if;$s$;
 if strpos(s,old)=0 then raise exception 'Registration patch missing';end if;s:=replace(s,old,new);
 old:=$s$if op='review' and (payload->>'state'='approved'$s$;
 new:=$s$if op='review' and payload->>'state'='approved' and partner.email_verification_required and partner.email_verified_at is null then return jsonb_build_object('error','The applicant must verify their email before approval.');
    elsif op='review' and (payload->>'state'='approved'$s$;
 -- Existing branch starts IF, preserve parent conditional structure using separate IF only if review is in a nested block.
 if strpos(s,old)=0 then raise exception 'Approval patch missing';end if;s:=replace(s,old,new);
 old:=$s$elsif op in ('order','quoteDelivery','startCheckout') and me.role='shopper' then$s$;
 new:=old||$s$
   if me.email_verification_required and me.email_verified_at is null then return jsonb_build_object('error','Verify your email before checkout. Open My account and request a verification link.');end if;$s$;
 if strpos(s,old)=0 then raise exception 'Checkout patch missing';end if;s:=replace(s,old,new);execute s;
end $patch$;
create function public.elokishini_owner_factor_status(identity_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('allowed',exists(select 1 from elokishini.owner_identity i where i.uid=identity_id),'enrolled',exists(select 1 from auth.mfa_factors f where f.user_id=identity_id and f.status='verified'))
$$;
revoke all on function public.elokishini_owner_factor_status(uuid) from public,anon,authenticated;
grant execute on function public.elokishini_owner_factor_status(uuid) to service_role;
