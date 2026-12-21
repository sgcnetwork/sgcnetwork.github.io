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
 const keys=role==='owner'?['total','seller','company','courier']:role==='vendor'?['total','seller']:['total','courier']
 const captions={total:'Order total (ZAR)',company:'Company 7% (ZAR)',seller:'Vendor 88% (ZAR)',courier:'Driver 5% (ZAR)'}
 const delivered=orders.filter(o=>o.status==='Delivered')
 const head=['Mode','Order ID','Completed (SAST)','Store','Area',...(role==='owner'?['Driver','Driver reference','Vendor reference']:[]),...keys.map(k=>captions[k]),'Settlement']
 const rows=delivered.map(o=>[o.practice?'PRIVATE TEST':'TEST',o.id,localTimestamp(o.updated||o.created),o.shop,o.area,...(role==='owner'?[o.driverName,o.driver,o.vendor]:[]),...keys.map(k=>(o[k]/100).toFixed(2)),'Simulated only'])
 return '\uFEFF'+[head,...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
}
export function downloadStatement(orders,role){
 const url=URL.createObjectURL(new Blob([statement(orders,role)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='E-LOKISHINI-'+role+'-test-'+localTimestamp(Date.now()).slice(0,10)+'.csv';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}


export function partnerCSV(rows,role){
 const rand=c=>c==null?'':(c/100).toFixed(2)
 const titles=['Partner ID','Name','Area','Status','Delivered','Order sales (ZAR)',role==='driver'?'Driver 5%':'Vendor 88%','Company 7%','Recorded costs','Missing costs (orders)','Company profit after entered costs','Mode']
 const body=rows.map(p=>{
   const s=p.summary
   return [p.id,p.label,p.area,p.statusLabel,s.done.length,rand(s.sales),rand(role==='driver'?s.courier:s.seller),rand(s.company),rand(s.costs),s.missing,rand(s.profit),'Test']
 })
 return '\uFEFF'+[titles,...body].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
}
export function exportPartners(rows,role){
 const url=URL.createObjectURL(new Blob([partnerCSV(rows,role)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='E-LOKISHINI-'+role+'s-'+localTimestamp(Date.now()).slice(0,10)+'.csv'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
