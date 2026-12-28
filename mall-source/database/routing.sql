create function public.elokishini_route_context(session_key text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m elokishini.members;v elokishini.members;dest jsonb:=payload->'dropoffPin';
begin
 select a.* into m from elokishini.members a join elokishini.sessions s on s.member=a.id where s.digest=encode(extensions.digest(coalesce(session_key,''),'sha256'),'hex') and s.expires>now() and a.removed_at is null and a.role in ('shopper','owner');
 if not found then return jsonb_build_object('error','Sign in to estimate the delivery route.');end if;
 if coalesce(payload->>'vendor','') !~ '^[0-9a-f-]{36}$' or not elokishini.valid_pin(dest) then return jsonb_build_object('error','Choose a valid delivery pin.');end if;
 select * into v from elokishini.members where id=(payload->>'vendor')::uuid and role='vendor' and state='approved' and active and removed_at is null and (managed_by is null or listed) and elokishini.vendor_cleared(id,category) and elokishini.serves(area,payload->>'area');
 if not found or not elokishini.valid_pin(v.pickup_pin) or elokishini.distance_m(v.pickup_pin,dest)>15000 then return jsonb_build_object('error','Route unavailable for this store and delivery pin.');end if;
 return jsonb_build_object('pickup',v.pickup_pin,'destination',dest);
end $$;
revoke all on function public.elokishini_route_context(text,jsonb) from public,anon,authenticated;
grant execute on function public.elokishini_route_context(text,jsonb) to service_role;
