import {active} from './data.js'

export function totals(orders){
 const done=orders.filter(x=>x.status==='Delivered'&&(x.paymode==='payfast'?x.paymentState==='paid':x.paymode!=='test'||x.practice||x.demo))
 const sum=k=>done.reduce((n,o)=>n+(o[k]||0),0)
 const missing=done.filter(o=>o.company_cost==null).length
 const costs=sum('company_cost'),company=sum('company')
 return {done,open:orders.filter(active),sales:sum('total'),
         pricing_version:done.every(o=>o.pricing_version===2)?2:1,
         subtotal:done.reduce((n,o)=>n+(o.subtotal??o.total??0),0),handling:sum('handling'),seller:sum('seller'),courier:sum('courier'),company,costs,missing,
         profit:missing?null:company-costs}
}
export const documentsFor=m=>m.role==='vendor'?m.vendorDocs:m.driverDocs
export function awaitingReview(m){
 const docs=documentsFor(m)
 return !m.removed_at&&!m.invited&&!!docs&&!docs.returned&&!docs.approved
}
export function partnerRows(people,orders,role){
 const grouped=new Map()
 for(const o of orders){
  if(o.practice||!o[role])continue
  if(!grouped.has(o[role]))grouped.set(o[role],[])
  grouped.get(o[role]).push(o)
 }
 return people.filter(m=>m.role===role).map(m=>{
   const history=grouped.get(m.id)||[]
   const state=m.removed_at?'Deleted':m.state==='suspended'?'Paused':m.state==='declined'?'Declined':m.invited?'Invited':m.state==='pending'||!documentsFor(m)?.approved?'Pending':'Approved'
   return {...m,history,summary:totals(history),label:m.shop||m.name,statusLabel:state}
 })
}
export const randToCents=value=>Math.round(Number(value)*100)
export function saDate(str){
 return new Date(str).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Johannesburg'})
}
