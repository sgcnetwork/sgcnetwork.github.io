do $patch$ declare s text:=pg_get_functiondef('public.elokishini_v1(text,jsonb,text,uuid,text)'::regprocedure);begin
 if strpos(s,$old$if op='catalog' then$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 1';end if;
 s:=replace(s,$old$if op='catalog' then$old$,$new$if op='opsError' then
   if payload->>'kind' in ('render','request','async') then
    insert into elokishini.attempts as a values('telemetry:'||client_id,period_no,1) on conflict(who,period) do update set n=a.n+1 returning n into count_ip;
    if count_ip<=5 then insert into elokishini.ops_errors as e(bucket,kind) values(date_trunc('hour',now()),payload->>'kind') on conflict(bucket,kind) do update set n=e.n+1;end if;
   end if;return '{"ok":true}';
 end if;
 if op='catalog' then$new$);
 if strpos(s,$old$'cat',v.category,'active',v.active,$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 2';end if;
 s:=replace(s,$old$'cat',v.category,'active',v.active,$old$,$new$'cat',v.category,'active',v.active and elokishini.ops_open(v.id),'prep',(select h.prep from elokishini.ops_hours h where h.vendor=v.id),'lite',payload->>'light'='true',$new$);
 if strpos(s,$old$pp.vendor=v.id and pp.available$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 3';end if;
 s:=replace(s,$old$pp.vendor=v.id and pp.available$old$,$new$pp.vendor=v.id and pp.moderation='approved' and pp.available$new$);
 if strpos(s,$old$'images',v.store_images,$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 4';end if;
 s:=replace(s,$old$'images',v.store_images,$old$,$new$'images',case when payload->>'light'='true' then jsonb_build_object('cover',v.store_images->'cover') else v.store_images end,$new$);
 if strpos(s,$old$'photo',p1.photo,'otherPhoto',p1.alt_photo,'unit',p1.unit_label,'stock'$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 5';end if;
 s:=replace(s,$old$'photo',p1.photo,'otherPhoto',p1.alt_photo,'unit',p1.unit_label,'stock'$old$,$new$'photo',case when payload->>'light' is distinct from 'true' then p1.photo end,'otherPhoto',case when payload->>'light' is distinct from 'true' then p1.alt_photo end,'unit',p1.unit_label,'stock'$new$);
 if strpos(s,$old$p1.vendor=v.id and p1.available$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 6';end if;
 s:=replace(s,$old$p1.vendor=v.id and p1.available$old$,$new$p1.vendor=v.id and p1.moderation='approved' and p1.available$new$);
 if strpos(s,$old$and (area_in='South Africa' or elokishini.serves(v.area,area_in))$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 7';end if;
 s:=replace(s,$old$and (area_in='South Africa' or elokishini.serves(v.area,area_in))$old$,$new$and (area_in='South Africa' or elokishini.serves(v.area,area_in)) and (payload->>'store' is null or v.id::text=payload->>'store')$new$);
 if strpos(s,$old$if me.role='owner' then principal:=me;end if;$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 8';end if;
 s:=replace(s,$old$if me.role='owner' then principal:=me;end if;$old$,$new$if me.role='owner' then principal:=me;end if;
 if principal.id is not null and op in ('addPartner','review','removePartner','restorePartner','newInvite','viewVendorDocuments','viewDriverDocuments','orderCost','advance','ownerProfile','availability','saveStore','saveProduct','removeProduct','stock','uploadDriverDocuments','uploadVendorDocuments','releaseDriver') then
 insert into elokishini.ops_audit(actor,action,target) values(principal.id,'Requested '||op,case when payload->>'id' ~ '^[0-9A-Fa-f-]{36}$' then payload->>'id' else me.id::text end);end if;
 if op in ('supportReply','supportResolve') and elokishini.ops_permitted(me,'support') then insert into elokishini.ops_audit(actor,action,target) values(me.id,'Requested '||op,left(payload->>'id',36));end if;
 if op in ('opsRead','opsSeen','opsStaff','opsItem','opsModerate','opsHours','opsExpiry','opsImport','opsPresence','opsProof','opsIncident','opsViewProof','opsSurvey','opsDelete') then
 return elokishini.ops_service(me,op,payload);end if;$new$);
 if strpos(s,$old$pickup_point:=vendor_row.pickup_pin;$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 9';end if;
 s:=replace(s,$old$pickup_point:=vendor_row.pickup_pin;$old$,$new$if not elokishini.ops_open(vendor_row.id) then return jsonb_build_object('error','Store closed. Please check its opening hours.');end if;pickup_point:=vendor_row.pickup_pin;$new$);
 if strpos(s,$old$and vendor=vendor_row.id and available for share$old$)=0 then raise exception 'Unexpected elokishini_v1 source at step 10';end if;
 s:=replace(s,$old$and vendor=vendor_row.id and available for share$old$,$new$and vendor=vendor_row.id and moderation='approved' and available for share$new$);
 execute s;end $patch$;
do $patch$ declare s text:=pg_get_functiondef('elokishini.ops_action(elokishini.members,text,jsonb)'::regprocedure);begin
 if strpos(s,$old$'category',k.category,$old$)=0 then raise exception 'Unexpected ops_action source at step 13';end if;
 s:=replace(s,$old$'category',k.category,$old$,$new$'category',k.category,'ref','ELM-'||upper(left(k.id::text,13)),'due',case when k.status='Open' then k.updated_at+interval '24 hours' end,'escalated',k.escalated_at,'rating',k.rating,'feedback',k.feedback,$new$);
 if strpos(s,$old$(m.role='owner' and m.state='approved') or k.member=m.id$old$)=0 then raise exception 'Unexpected ops_action source at step 14';end if;
 s:=replace(s,$old$(m.role='owner' and m.state='approved') or k.member=m.id$old$,$new$elokishini.ops_permitted(m,'support') or k.member=m.id$new$);
 if strpos(s,$old$(m.role='owner' and m.state='approved') or member=m.id$old$)=0 then raise exception 'Unexpected ops_action source at step 15';end if;
 s:=replace(s,$old$(m.role='owner' and m.state='approved') or member=m.id$old$,$new$elokishini.ops_permitted(m,'support') or member=m.id$new$);
 if strpos(s,$old$if m.role<>'owner' then$old$)=0 then raise exception 'Unexpected ops_action source at step 16';end if;
 s:=replace(s,$old$if m.role<>'owner' then$old$,$new$if not elokishini.ops_permitted(m,'support') or m.id=t.member then$new$);
 if strpos(s,$old$status=case when m.role='owner' then$old$)=0 then raise exception 'Unexpected ops_action source at step 17';end if;
 s:=replace(s,$old$status=case when m.role='owner' then$old$,$new$status=case when elokishini.ops_permitted(m,'support') and m.id<>t.member then$new$);
 execute s;end $patch$;
do $patch$ declare s text:=pg_get_functiondef('public.elokishini_recovery(text,jsonb,text)'::regprocedure);begin
 if strpos(s,$old$o.paymode='payfast') order by a.created desc$old$)=0 then raise exception 'Unexpected elokishini_recovery source at step 20';end if;
 s:=replace(s,$old$o.paymode='payfast') order by a.created desc$old$,$new$o.paymode='payfast' and (coalesce(trim(payload->>'orderRef'),'')='' or lower(trim(both '#' from trim(payload->>'orderRef'))) in (left(o.id::text,7),o.id::text))) and a.removed_at is null order by a.created desc$new$);
 execute s;end $patch$;
