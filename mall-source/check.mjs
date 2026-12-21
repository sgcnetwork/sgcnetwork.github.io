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
