const z=x=>String(x).padStart(2,'0')
function localTimestamp(stamp){
 const dt=new Date(new Date(stamp).getTime()+2*60*60*1000)
 return dt.getUTCFullYear()+'-'+z(dt.getUTCMonth()+1)+'-'+z(dt.getUTCDate())+' '+z(dt.getUTCHours())+':'+z(dt.getUTCMinutes())
}
function cell(value){
 let s=String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim()
 if(/^[=+\-@＝＋－＠]/.test(s))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
}
export function statement(orders,role){
 const keys=role==='owner'?['subtotal','handling','courier','total','company','seller']:role==='vendor'?['subtotal','company','seller']:['courier']
 const captions={subtotal:'Product sales (ZAR)',total:'Shopper total (ZAR)',handling:'SGC Network handling (ZAR)',company:'Mall commission (ZAR)',seller:'Vendor earnings (ZAR)',courier:'Driver earnings (ZAR)'}
 const cents=(o,k)=>k==='subtotal'?o.subtotal??o.total:o[k]??0
 const delivered=orders.filter(o=>o.status==='Delivered')
 const head=['Mode','Order ID','Completed (SAST)','Store','Area','Pricing',...(role!=='vendor'?['Distance (m)']:[]),...(role==='owner'?['Driver','Driver reference','Vendor reference']:[]),...keys.map(k=>captions[k]),'Settlement']
 const rows=delivered.map(o=>[o.practice?'PRIVATE TEST':'TEST',o.id,localTimestamp(o.updated||o.created),o.shop,o.area,o.pricing_version===2?'Pin delivery':'Legacy',...(role!=='vendor'?[o.distance_m]:[]),...(role==='owner'?[o.driverName,o.driver,o.vendor]:[]),...keys.map(k=>(cents(o,k)/100).toFixed(2)),'Simulated only'])
 return '\uFEFF'+[head,...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
}
export function downloadStatement(orders,role){
 const url=URL.createObjectURL(new Blob([statement(orders,role)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='E-LOKISHINI-'+role+'-test-'+localTimestamp(Date.now()).slice(0,10)+'.csv';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}


export function partnerCSV(rows,role){
 const rand=c=>c==null?'':(c/100).toFixed(2)
 const titles=['Partner ID','Name','Area','Status','Delivered','Products (ZAR)','Shopper total (ZAR)','SGC Network handling (ZAR)',role==='driver'?'Driver earnings (ZAR)':'Vendor earnings (ZAR)','Mall commission (ZAR)','Recorded costs','Missing costs (orders)','Mall profit after entered costs','Mode']
 const body=rows.map(p=>{
   const s=p.summary
   return [p.id,p.label,p.area,p.statusLabel,s.done.length,rand(s.subtotal),rand(s.sales),rand(s.handling),rand(role==='driver'?s.courier:s.seller),rand(s.company),rand(s.costs),s.missing,rand(s.profit),'Test']
 })
 return '\uFEFF'+[titles,...body].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
}
export function exportPartners(rows,role){
 const url=URL.createObjectURL(new Blob([partnerCSV(rows,role)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='E-LOKISHINI-'+role+'s-'+localTimestamp(Date.now()).slice(0,10)+'.csv'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
