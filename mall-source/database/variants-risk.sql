alter table elokishini.products add column variant_group text not null default '' check(length(variant_group)<=80), add column variant_option text not null default '' check(length(variant_option)<=80);
alter table elokishini.products add constraint valid_variant_pair check ((variant_group='' and variant_option='') or (length(variant_group)>=2 and length(variant_option)>=1));
create unique index mall_variant_option_unique on elokishini.products(vendor,lower(variant_group),lower(variant_option)) where variant_group<>'';
create function elokishini.risk_summary(m elokishini.members) returns jsonb language plpgsql set search_path='' as $$
declare result jsonb;
begin
 if m.role<>'owner' or m.state<>'approved' then return jsonb_build_object('error','Owner access required.');end if;
 select coalesce(jsonb_agg(to_jsonb(r) order by r.occurred desc),'[]') into result from (
   select 'Repeated checkout attempts'::text as kind,shopper::text as reference,count(*)::integer as count,max(created_at) as occurred from elokishini.checkouts where created_at>now()-interval '1 hour' group by shopper having count(*)>=5
   union all
   select 'Multiple cancelled orders',shopper::text,count(*)::integer,max(updated) from elokishini.orders where private_owner is null and status='Cancelled' and updated>now()-interval '7 days' group by shopper having count(*)>=3
   union all
   select 'Repeated delivery code failures',id::text,failed,updated from elokishini.orders where private_owner is null and failed>=3 and status not in ('Delivered','Cancelled')
   union all
   select 'Payment needs review',id::text,1,updated_at from elokishini.payments where state in ('requested','review','processing') and updated_at>now()-interval '30 days'
 ) r;
 return jsonb_build_object('flags',result,'pendingMail',(select count(*) from elokishini.mail_outbox where sent_at is null),'failedMail',(select count(*) from elokishini.mail_outbox where sent_at is null and attempts>=10),'sentMail',(select count(*) from elokishini.mail_outbox where sent_at is not null));
end $$;
revoke all on function elokishini.risk_summary(elokishini.members) from public,anon,authenticated;
grant execute on function elokishini.risk_summary(elokishini.members) to service_role;
do $patch$
declare s text;old text;new text;
begin
 select pg_get_functiondef('public.elokishini_v1(text,jsonb,text,uuid,text)'::regprocedure) into s;
 old:=$s$'stock',p1.stock_qty,'available',true$s$;new:=$s$'stock',p1.stock_qty,'variantGroup',p1.variant_group,'variantOption',p1.variant_option,'available',true$s$;if strpos(s,old)=0 then raise exception 'Catalog patch missing';end if;s:=replace(s,old,new);
 old:=$s$if op='saveProduct' and me.role='vendor' then$s$;new:=$s$if op='riskSummary' then return elokishini.risk_summary(me);
 elsif op='saveProduct' and me.role='vendor' then
   if length(trim(coalesce(payload->>'variantGroup','')))>80 or length(trim(coalesce(payload->>'variantOption','')))>80 or ((trim(coalesce(payload->>'variantGroup',''))='')<>(trim(coalesce(payload->>'variantOption',''))='')) or (trim(coalesce(payload->>'variantGroup',''))<>'' and length(trim(payload->>'variantGroup'))<2) then return jsonb_build_object('error','Enter both a product group and a variant option, or leave both blank.');end if;
   if trim(coalesce(payload->>'variantGroup',''))<>'' and exists(select 1 from elokishini.products pr where pr.vendor=me.id and lower(pr.variant_group)=lower(trim(payload->>'variantGroup')) and lower(pr.variant_option)=lower(trim(payload->>'variantOption')) and pr.id is distinct from (payload->>'id')::uuid) then return jsonb_build_object('error','This variant already exists. Edit its existing SKU.');end if;$s$;if strpos(s,old)=0 then raise exception 'Save patch missing';end if;s:=replace(s,old,new);
 old:=$s$sku,available,stock_qty) values(me.id,label,detail,amount,img,alternate,trim(coalesce(payload->>'unit','')),trim(coalesce(payload->>'sku','')),coalesce((payload->>'available')::boolean,true),(payload->>'stockQty')::int)$s$;
 new:=$s$sku,available,stock_qty,variant_group,variant_option) values(me.id,label,detail,amount,img,alternate,trim(coalesce(payload->>'unit','')),trim(coalesce(payload->>'sku','')),coalesce((payload->>'available')::boolean,true),(payload->>'stockQty')::int,trim(coalesce(payload->>'variantGroup','')),trim(coalesce(payload->>'variantOption','')))$s$;
 if strpos(s,old)=0 then raise exception 'Insert patch missing';end if;s:=replace(s,old,new);
 old:=$s$stock_qty=case when payload ? 'stockQty' then (payload->>'stockQty')::int else stock_qty end where vendor=me.id$s$;
 new:=$s$stock_qty=case when payload ? 'stockQty' then (payload->>'stockQty')::int else stock_qty end,variant_group=case when payload ? 'variantGroup' then trim(coalesce(payload->>'variantGroup','')) else variant_group end,variant_option=case when payload ? 'variantOption' then trim(coalesce(payload->>'variantOption','')) else variant_option end where vendor=me.id$s$;
 if strpos(s,old)=0 then raise exception 'Update patch missing';end if;s:=replace(s,old,new);
 old:=$s$'title',p.title,'qty',qty,'price',p.price$s$;new:=$s$'title',p.title||case when p.variant_option<>'' then ' — '||p.variant_option else '' end,'qty',qty,'price',p.price$s$;if strpos(s,old)=0 then raise exception 'Order snapshot patch missing';end if;s:=replace(s,old,new);
 execute s;
end $patch$;
