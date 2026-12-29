import {strict as assert} from 'node:assert'
import {statement} from './ui/statements.js'
import {split,rolePayload,withCover} from './ui/data.js'
const r={id:'123-test',created:'2026-12-20T23:01:00Z',shop:'=1+1',area:'Bosmont',driverName:'Sample',driver:'DR-01',vendor:'S-01',address:'Private address',status:'Delivered',...split(10000,4000)}
const list=[r,{...r,status:'Cancelled',id:'excluded'},{...r,status:'Ready',id:'waiting'}]
const own=statement(list,'owner'),seller=statement(list,'vendor'),driver=statement(list,'driver')
assert(own.includes('"100.00","1.50","25.00","126.50","10.00","90.00"'))
assert(own.includes('2026-12-21 01:01'))
assert(own.includes('DR-01'))
assert(!driver.includes('S-01')&&!seller.includes('DR-01'))
assert(driver.includes('"25.00"')&&seller.includes('"90.00"'))
assert(!driver.includes('"90.00"')&&!seller.includes('"25.00"'))
for(const f of [own,seller,driver]){assert(f.includes("'=1+1"));assert(!f.includes('Private address')&&!f.includes('waiting')&&!f.includes('excluded'));assert(f.includes('Simulated only'))}
import {distanceMetres,parsePin,samplePin,samplePickup,handlingFee} from './ui/pricing.js'
for(let n=1;n<200000;n++){
 const x=split(n,n%15001)
 assert.equal(x.company+x.seller,n)
 assert.equal(x.company+x.courier+x.seller+x.handling,x.total)
 assert.equal(x.total,n+x.handling+x.courier)
}
for(const [m,price] of [[0,2000],[3000,2000],[3001,2500],[5000,2500],[5001,3500],[10000,3500],[10001,4500],[15000,4500]]){
 const point=samplePin(samplePickup,m/1000)
 assert.equal(distanceMetres(samplePickup,point),m)
 assert.equal(split(10000,m).courier,price)
}
for(const m of [-1,null,15001,NaN])assert.throws(()=>split(10000,m))
for(const amount of [0,-1,1.11,10000001,NaN])assert.throws(()=>split(amount,0))
assert.deepEqual(split(15000,4000),{subtotal:15000,distance_m:4000,courier:2500,company:1500,seller:13500,handling:225,total:17725,pricing_version:2})
assert.equal(handlingFee(1),0)
assert.equal(handlingFee(100),2)
assert.equal(handlingFee(5000),75)
assert.equal(split(105,0).seller,94)
assert.deepEqual(parsePin(' -26.18,  27.965 '),samplePickup)
for(const invalid of ['','-26.3', '-26.3, 100','-26, 28.5, 55','no pin'])assert.equal(parsePin(invalid),null)
const legacy={...r,pricing_version:1,subtotal:null,distance_m:null,total:10000,seller:8800,company:700,courier:500,handling:0}
assert(statement([legacy],'owner').includes('"100.00","0.00","5.00","100.00","7.00","88.00"'))
assert(!driver.includes('SGC Network')&&!seller.includes('SGC Network'))
assert(!own.includes('NaN')&&!seller.includes('NaN')&&!driver.includes('NaN'))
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
assert.equal(totals([legacy,r]).sales,22650)
assert.equal(totals([legacy,r]).subtotal,20000)
assert.equal(totals([legacy,r]).handling,150)
assert.equal(totals([{...example,company_cost:1100}]).profit,-100)
const history=[example,{...r,practice:true},{...r,status:'Ready'},{...r,status:'Cancelled'}]
const team=[{id:'S-01',name:'Vendor',shop:'=Test store',role:'vendor',state:'approved',vendorDocs:{approved:'confirmed'}},{id:'DR-01',name:'Driver',role:'driver',state:'suspended'}]
for(const role of ['driver','vendor']){
 const rows=partnerRows(team,history,role)
 assert.equal(rows.length,1)
 assert.equal(rows[0].summary.company,1000)
 assert.equal(rows[0].summary.profit,850)
 assert.equal(rows[0].summary.open.length,1)
 assert.equal(rows[0].summary.done.length,1)
 assert.equal(rows[0].statusLabel,role==='driver'?'Paused':'Approved')
 assert(partnerCSV(rows,role).includes('"8.50"'))
}
assert.equal(totals([r]).profit,null)
assert.equal(totals([{...r,company_cost:0}]).profit,1000)
assert.equal(totals([{...r,company_cost:900}]).profit,100)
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
original.forEach((name,i)=>{
 const full=fullArea(name)
 assert(sameArea(name,full))
 assert(full.endsWith(', Johannesburg, Gauteng'))
})
assert(addressError(emptyAddress,true))
assert(!addressError(emptyAddress,false))
assert(addressError({...emptyAddress,street:'  ---  '},true))
const address={street:'Test road',unit:'Flat 2',postal:'0001'}
assert(!addressError(address,true))
assert.equal(addressText(address),'Test road, Flat 2, 0001')
assert(addressError({...address,postal:'12345'},true))
console.log('Nationwide areas, matching, address validation, postcodes  passed')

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

import {financeCSV} from './ui/statements.js'
const liveOrder={...r,paymode:'payfast',paymentState:'paid'}
const reversed={...liveOrder,paymentState:'refunded'}
const settlementLines=['driver','vendor','mall','sgc'].map(kind=>({kind,order:r.id,reference:'ref-'+kind,state:'settled',created:r.created,amount:500,number:'secret-info'}))
const liveDriver=statement([liveOrder],'driver',settlementLines)
assert(liveDriver.includes('"PayFast"')&&liveDriver.includes('ref-driver')&&!liveDriver.includes('ref-vendor'))
assert(!liveDriver.includes('Simulated')&&!liveDriver.includes('secret-info'))
assert(!statement([reversed],'owner').includes(r.id))
assert.equal(totals([reversed,liveOrder,{...r,paymode:'test'}]).sales,12650)
assert.equal(totals([{...r,paymode:'test',practice:true}]).sales,12650)
assert(!financeCSV(settlementLines,true).includes('secret-info'))
const receipts=financeCSV([{pf:'123',shop:'=formula',created:r.created,gross:12650,fee:399,reason:'secret-info'}],false)
assert(receipts.includes('"126.50","3.99"')&&receipts.includes("'=formula")&&!receipts.includes('secret-info'))
console.log('Live statement, settlement privacy, refund and receipt exports passed')

const manualReturn=financeCSV([{pf:'900',created:r.created,state:'refunded',ownerRecorded:true,refundReference:'=sample'}],false)
assert(manualReturn.includes('Owner record')&&manualReturn.includes("'=sample"))
const apiReturn=financeCSV([{pf:'901',created:r.created,state:'refunded'}],false)
assert(apiReturn.includes('"PayFast API"'))
console.log('Owner records and PayFast confirmations distinguished in receipt exports')

import {parseProducts,header,productMatch,rebuildCart} from './ui/store-tools.js'
const uploaded=parseProducts('\uFEFF'+header+'\r\nA,"Blue, fine",15.95,10,each,"A ""linen"" shirt"\r\n')
assert.equal(uploaded[0].price,1595)
assert.equal(uploaded[0].title,'Blue, fine')
assert.equal(uploaded[0].description,'A "linen" shirt')
assert.equal(parseProducts(header.replaceAll(',',';')+'\nA;Testing;12,23;1;;')[0].price,1223)
assert.throws(()=>parseProducts(header+'\na,one,1,5,,\nA,two,2,5,,'))
assert.throws(()=>parseProducts(header+'\na,broken,-1,2,,'))
assert.throws(()=>parseProducts(header+'\na,"unterminated,1,1,,'))
const catalogTest={name:'Local',cat:'Fashion',area:'Bosmont',products:[{id:'1',title:'Shirt',variantOption:'Red medium',unit:'each',price:2100,stock:2}]}
assert.equal(productMatch(catalogTest,'MEDIUM shirt red',{max:'22'}).show,true)
assert.equal(productMatch(catalogTest,'red',{min:'23'}).show,false)
const rebuilt=rebuildCart(catalogTest,[{id:'1',qty:3,price:1600},{id:'2',title:'Unavailable',qty:1}])
assert.equal(rebuilt.issues.length,3);assert.equal(rebuilt.items[0].qty,2);assert.equal(rebuilt.items[0].price,2100)
console.log('CSV parsing, duplicated SKUs, catalogue filters, stock and updated cart prices passed')

