create table elokishini.launch_policy (
 singleton boolean primary key default true check(singleton),
 payout_frequency text not null default 'weekly' check(payout_frequency='weekly'),
 payout_eligibility text not null default 'confirmed_delivery' check(payout_eligibility='confirmed_delivery'),
 payout_method text not null default 'owner_review' check(payout_method='owner_review'),
 subscription_enabled boolean not null default false check(not subscription_enabled),
 promotion_enabled boolean not null default false check(not promotion_enabled),
 loyalty_enabled boolean not null default false check(not loyalty_enabled),
 subscription_rules jsonb,promotion_rules jsonb,loyalty_rules jsonb,
 updated_at timestamptz not null default now()
);
insert into elokishini.launch_policy(singleton) values(true);
alter table elokishini.launch_policy enable row level security;
revoke all on elokishini.launch_policy from public,anon,authenticated;
grant select on elokishini.launch_policy to service_role;
create function elokishini.launch_settings(m elokishini.members) returns jsonb language plpgsql set search_path='' as $$
begin
 if m.role<>'owner' or m.state<>'approved' then return jsonb_build_object('error','Owner access required.');end if;
 return (select to_jsonb(s)-'singleton' from elokishini.launch_policy s where s.singleton);
end $$;
revoke all on function elokishini.launch_settings(elokishini.members) from public,anon,authenticated;
grant execute on function elokishini.launch_settings(elokishini.members) to service_role;
do $patch$ declare s text;begin
 select pg_get_functiondef('public.elokishini_v1(text,jsonb,text,uuid,text)'::regprocedure) into s;
 if strpos(s,'elsif op=''riskSummary'' then')=0 then raise exception 'Settings dispatcher patch missing';end if;
 s:=replace(s,'elsif op=''riskSummary'' then','elsif op=''launchSettings'' then return elokishini.launch_settings(me); elsif op=''riskSummary'' then');execute s;
end $patch$;
