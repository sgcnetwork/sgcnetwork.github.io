import {strict as assert} from 'node:assert'
import {statement} from './ui/statements.js'
import {split,rolePayload,withCover} from './ui/data.js'
const r={id:'123-test',created:'2026-12-20T23:01:00Z',shop:'=1+1',area:'Bosmont',driverName:'Sample',driver:'DR-01',vendor:'S-01',address:'Private address',status:'Delivered',...split(10000)}
const list=[r,{...r,status:'Cancelled',id:'excluded'},{...r,status:'Ready',id:'waiting'}]
const own=statement(list,'owner'),seller=statement(list,'vendor'),driver=statement(list,'driver')
assert(own.includes('"100.00","88.00","7.00","5.00"'))
assert(own.includes('2026-12-21 01:01'))
assert(own.includes('DR-01'))
assert(!driver.includes('S-01')&&!seller.includes('DR-01'))
assert(driver.includes('"5.00"')&&seller.includes('"88.00"'))
assert(!driver.includes('"88.00"')&&!seller.includes('"5.00"'))
for(const f of [own,seller,driver]){assert(f.includes("'=1+1"));assert(!f.includes('Private address')&&!f.includes('waiting')&&!f.includes('excluded'));assert(f.includes('Simulated only'))}
for(let n=1;n<200000;n++){const x=split(n);assert.equal(x.company+x.courier+x.seller,n)}
console.log('3 role exports, date, formula escaping, isolation and 199999 totals passed')
const p={id:'test',status:'Preparing'}
assert.deepEqual(rolePayload('',p),p)
for(const role of ['vendor','shopper','driver'])assert.deepEqual(rolePayload(role,p),{...p,asRole:role})
assert(!('asRole' in p))
assert.equal(withCover({products:[],cat:'Food'}).cover,'./img/shop0.webp')
assert.equal(withCover({products:[{photo:'test-photo'}]}).cover,'test-photo')
for(const role of ['owner','vendor','driver']){
 const report=statement([{...r,practice:true}],role)
 assert(report.includes('"PRIVATE TEST"'))
 assert(!report.includes(r.address))
 assert(!statement([r],role).includes('PRIVATE TEST'))
}
console.log('Owner view requests, store images and private test labels passed')

import {totals,partnerRows,awaitingReview} from './ui/ledger.js'
import {partnerCSV} from './ui/statements.js'
const example={...r,company_cost:150}
const history=[example,{...r,practice:true},{...r,status:'Ready'},{...r,status:'Cancelled'}]
const team=[{id:'S-01',name:'Vendor',shop:'=Test store',role:'vendor',state:'approved',vendorDocs:{approved:'confirmed'}},{id:'DR-01',name:'Driver',role:'driver',state:'suspended'}]
for(const role of ['driver','vendor']){
 const rows=partnerRows(team,history,role)
 assert.equal(rows.length,1)
 assert.equal(rows[0].summary.company,700)
 assert.equal(rows[0].summary.profit,550)
 assert.equal(rows[0].summary.open.length,1)
 assert.equal(rows[0].summary.done.length,1)
 assert.equal(rows[0].statusLabel,role==='driver'?'Paused':'Approved')
 assert(partnerCSV(rows,role).includes('"5.50"'))
}
assert.equal(totals([r]).profit,null)
assert.equal(totals([{...r,company_cost:0}]).profit,700)
assert.equal(totals([{...r,company_cost:900}]).profit,-200)
assert.equal(withCover({images:{cover:'my-cover'},products:[{photo:'food'}]}).cover,'my-cover')
console.log('Partner grouping, company costs, private order exclusion and cover photos passed')

const applicant={id:'D-1',role:'driver',state:'pending',name:'Sample'}
const driverRow=change=>partnerRows([{...applicant,...change}],[],'driver')[0]
const submitted={kind:'passport',submitted:'2026-12-22T08:00:00Z'}
assert.equal(driverRow({invited:true}).statusLabel,'Invited')
assert(!awaitingReview(driverRow({})))
assert(awaitingReview(driverRow({driverDocs:submitted})))
assert(!awaitingReview(driverRow({driverDocs:{...submitted,returned:'sent back'}})))
assert.equal(driverRow({state:'approved'}).statusLabel,'Pending')
const reviewed=driverRow({state:'approved',driverDocs:{...submitted,approved:'confirmed'}})
assert.equal(reviewed.statusLabel,'Approved')
assert(!awaitingReview(reviewed))
assert(!/passport|confirmed|2026-12-22/.test(partnerCSV([reviewed],'driver')))
assert(!awaitingReview({role:'vendor',state:'pending'}))
console.log('Driver document review, invitations and report privacy passed')

import {vendorFields,vendorSubmission,foodCategory} from './ui/vendor.js'
for(const category of ['Food','Bakery','Pizza'])assert(foodCategory(category))
assert(!foodCategory('Other'))
for(const registered of [false,true])for(const food of [false,true]){
 const choice={kind:'passport',registered,food}
 const fields=vendorFields(choice)
 assert.deepEqual(fields.map(([k])=>k),['identity','address','bank',...(registered?['registration']:[]),...(food?['safety']:[])])
 const photos=Object.fromEntries(fields.map(([k])=>[k,'test '+k]))
 assert.deepEqual(vendorSubmission(choice,{...photos,unneeded:'skip'}),{...choice,photos})
 for(const [key] of fields)assert.equal(vendorSubmission(choice,{...photos,[key]:''}),null)
 assert.equal(vendorSubmission(choice,{...photos,bank:photos.address}),null)
 for(const key of ['food','registered'])assert.equal(vendorSubmission({...choice,[key]:null},photos),null)
}
const vendorRow=docs=>partnerRows([{...team[0],vendorDocs:docs}],[],'vendor')[0]
assert.equal(vendorRow(null).statusLabel,'Pending')
assert(awaitingReview(vendorRow(submitted)))
assert(!awaitingReview(vendorRow({...submitted,returned:'returned'})))
assert(!/passport|confirmed/.test(partnerCSV([vendorRow({...submitted,approved:'confirmed'})],'vendor')))
console.log('Vendor declarations, certificate requirements, complete submissions and privacy passed')

import {provinces,original,areaKey,parts,fullArea,covers,sameArea,emptyAddress,addressText,addressError,towns,national} from './ui/delivery.js'
import {samples} from './ui/data.js'
assert.equal(provinces.length,9)
const regions=provinces.map(province=>areaKey({province,town:'My Village',suburb:'Zone 7'}))
assert.equal(new Set(regions).size,9)
for (const area of regions){
 const entry=parts(area)
 assert.equal(areaKey(entry),area)
 assert(covers(areaKey({...entry,suburb:''}),area))
 assert(!covers(area,areaKey({...entry,suburb:''})))
 assert(!covers(area,areaKey({...entry,suburb:'Other'})))
 assert(covers(area,areaKey({...entry,town:' my   VILLAGE  '})))
 assert.equal(regions.filter(a=>covers(area,a)).length,1)
 for(const town of towns[entry.province])assert(areaKey({province:entry.province,town}))
}
assert.equal(areaKey({province:'Atlantis',town:'My Village'}),'')
assert.equal(areaKey({province:'Limpopo',town:'   '}),'')
assert.equal(areaKey({province:'Gauteng',town:'Pretoria, xyz'}),'')
assert(!covers('Pretoria, Gauteng','West Pretoria, Gauteng'))
assert(!covers('Pretoria, Gauteng',national))
assert.equal(new Set(regions.map(a=>samples(a)[0].id)).size,9)
original.forEach((name,i)=>{
 const full=fullArea(name)
 assert(sameArea(name,full))
 assert(full.endsWith(', Johannesburg, Gauteng'))
 assert(samples(full).every(s=>s.id.startsWith('sample-'+i+'-')))
})
assert(addressError(emptyAddress,true))
assert(!addressError(emptyAddress,false))
assert(addressError({...emptyAddress,street:'  ---  '},true))
const address={street:'Test road',unit:'Flat 2',postal:'0001'}
assert(!addressError(address,true))
assert.equal(addressText(address),'Test road, Flat 2, 0001')
assert(addressError({...address,postal:'12345'},true))
console.log('Nationwide areas, matching, address validation, postcodes and saved samples passed')

import {offered,deliveryLabel,driverAction,previewUpdate,ordersChanged} from './ui/dispatch.js'
const waiting={id:'job',status:'Placed',driver:null}
for(const status of ['Placed','Preparing','Ready']){
 const job={...waiting,status}
 assert(offered(job))
 assert.equal(deliveryLabel(job),'ORDER TO BE COLLECTED')
 assert.deepEqual(driverAction(job),['Accept delivery','Assigned'])
 const claimed=previewUpdate(job,'Assigned')
 assert(!offered(claimed))
 assert.equal(deliveryLabel(claimed),'DELIVERY IN PROGRESS')
 assert.throws(()=>previewUpdate(claimed,'Assigned'))
 if(status!=='Ready')assert.equal(driverAction(claimed),null)
 const ready=status==='Ready'?claimed:previewUpdate(claimed,'Ready')
 assert.equal(ready.status,'Assigned')
 assert.deepEqual(driverAction(ready),['Confirm pickup','On the way'])
 const travelling=previewUpdate(ready,'On the way')
 assert.equal(deliveryLabel(travelling),'DELIVERY IN PROGRESS')
 assert.deepEqual(driverAction(travelling),['Complete delivery','Delivered'])
 for(const state of ['Delivered','Cancelled']){
   const closed=previewUpdate(travelling,state)
   assert.equal(deliveryLabel(closed),state)
   assert(!offered(closed))
   assert.equal(driverAction(closed),null)
 }
}
const member={state:'approved',active:true,area:'Bosmont',listed:false}
const dash={member,orders:[waiting]}
const pulse={...member,open:{job:'Placed'}}
assert(!ordersChanged(dash,pulse))
assert(ordersChanged(dash,{...pulse,open:{job:'Placed+'}}))
assert(ordersChanged(dash,{...pulse,open:{}}))
assert(ordersChanged(dash,{...pulse,active:false}))
assert(ordersChanged(dash,{...pulse,open:{job:'Preparing'}}))
assert(ordersChanged(dash,{...pulse,open:{...pulse.open,next:'Placed'}}))
console.log('Driver offers, early and late claims, pickup, both labels, progress updates and completed orders passed')
