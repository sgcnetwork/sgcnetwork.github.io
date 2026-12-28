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
const mode=o=>o.paymode==='payfast'?'PayFast':o.practice?'PRIVATE TEST':'TEST'
const rand=c=>c==null?'':(c/100).toFixed(2)
const sheet=rows=>'\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
function saveCSV(content,label){
 const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='E-LOKISHINI-'+label+'-'+localTimestamp(Date.now()).slice(0,10)+'.csv'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function statement(orders,role,settlements=[]){
 const transfers=new Map()
 for(const line of settlements){
  if(role!=='owner'&&line.kind!==role)continue
  if(!transfers.has(line.order))transfers.set(line.order,[])
  transfers.get(line.order).push([line.kind,line.state,line.reference].filter(Boolean).join(' '))
 }

 const keys=role==='owner'?['subtotal','handling','courier','total','company','seller']:role==='vendor'?['subtotal','company','seller']:['courier']
 const captions={subtotal:'Product sales (ZAR)',total:'Shopper total (ZAR)',handling:'SGC Network handling (ZAR)',company:'Mall commission (ZAR)',seller:'Vendor earnings (ZAR)',courier:'Driver earnings (ZAR)'}
 const cents=(o,k)=>k==='subtotal'?o.subtotal??o.total:o[k]??0
 const delivered=orders.filter(o=>o.status==='Delivered'&&(o.paymode!=='payfast'||o.paymentState==='paid'))
 const head=['Mode','Order ID','Completed (SAST)','Store','Area','Pricing',...(role!=='vendor'?['Distance (m)']:[]),...(role==='owner'?['Driver','Driver reference','Vendor reference']:[]),...keys.map(k=>captions[k]),'Settlement']
 const rows=delivered.map(o=>[mode(o),o.id,localTimestamp(o.updated||o.created),o.shop,o.area,o.pricing_version===2?'Pin delivery':'Legacy',...(role!=='vendor'?[o.distance_m]:[]),...(role==='owner'?[o.driverName,o.driver,o.vendor]:[]),...keys.map(k=>(cents(o,k)/100).toFixed(2)),o.paymode==='payfast'?transfers.get(o.id)?.join(' / ')||'Check settlement':'Simulated only'])
 return sheet([head,...rows])
}
export function downloadStatement(orders,role,settlements){
 saveCSV(statement(orders,role,settlements),role+(orders.some(o=>o.paymode==='payfast')?'':'-test'))
}
export function financeCSV(rows,transfers){
 const head=transfers?['Settlement ID','Order ID','Store','Partner','Recipient','Amount (ZAR)','Payment status','Settlement status','Released (SAST)','Settled (SAST)','Reference','Recovery reference']:
  ['PayFast ID','Checkout ID','Order ID','Store','Received (SAST)','Gross (ZAR)','Processing fee (ZAR)','Payment status','Order status','Refund source','Refund reference']
 const body=rows.map(r=>transfers?[r.id,r.order,r.shop,r.kind,r.name,rand(r.amount),r.paymentState,r.state,localTimestamp(r.created),r.settled?localTimestamp(r.settled):'',r.reference,r.recovery]:
  [r.pf,r.ref,r.order,r.shop,localTimestamp(r.created),rand(r.gross),rand(r.fee),r.state,r.status,r.state==='refunded'?(r.ownerRecorded?'Owner record':'PayFast API'):'',r.refundReference])
 return sheet([head,...body])
}
export function exportFinance(rows,filter,transfers){
 saveCSV(financeCSV(rows,transfers),filter.toLowerCase())
}
export function partnerCSV(rows,role){
 const titles=['Partner ID','Name','Area','Status','Delivered','Products (ZAR)','Shopper total (ZAR)','SGC Network handling (ZAR)',role==='driver'?'Driver earnings (ZAR)':'Vendor earnings (ZAR)','Mall commission (ZAR)','Recorded costs','Missing costs (orders)','Mall profit after entered costs','Mode']
 const body=rows.map(p=>{
   const s=p.summary
   return [p.id,p.label,p.area,p.statusLabel,s.done.length,rand(s.subtotal),rand(s.sales),rand(s.handling),rand(role==='driver'?s.courier:s.seller),rand(s.company),rand(s.costs),s.missing,rand(s.profit),[...new Set(s.done.map(mode))].join(' / ')]
 })
 return sheet([titles,...body])
}
export function exportPartners(rows,role){
 saveCSV(partnerCSV(rows,role),role+'s')
}
