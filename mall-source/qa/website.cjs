const engine=process.env.ENGINE||'chromium'
const browserType=require('playwright')[engine]
const fs=require('fs'), path=require('path'),assert=require('assert/strict')
;(async()=>{
const browser=await browserType.launch({headless:true,executablePath:process.env.QA_BROWSER||undefined})
const errors=[]
try{
for(const width of [390,1366])for(const role of ['owner','vendor','driver','shopper','guest']){
const origin='https://mall-qa.invalid',calls=[]
const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:844},isMobile:width<500&&engine!=='firefox',hasTouch:width<500,permissions:['geolocation'],geolocation:{latitude:-26.18,longitude:27.965}})
page.setDefaultTimeout(12000)
page.on('pageerror',e=>errors.push(role+': '+e.message))
page.on('dialog',d=>d.accept())
const store={id:'5ae69635-8fb6-4ef2-b7e5-a32e676fe9ce',name:'QA store',area:'Bosmont, Randburg, Gauteng',prep:15,cat:'Fashion',active:true,ready:true,products:[{id:'a837c2aa-5d6d-481e-b4bd-b75b27ca0edd',title:'Linen shirt',variantGroup:'Linen shirt',variantOption:'Blue / Small',price:1000,description:'Cotton blend',available:true,stock:3},{id:'a837c2aa-5d6d-481e-b4bd-b75b27ca0ede',title:'Linen shirt',variantGroup:'Linen shirt',variantOption:'Red / Medium',price:1500,description:'',available:true,stock:4}]}
const member={id:'member'+role,role,active:true,listed:true,shop:role==='vendor'?store.name:null,category:'Fashion',name:'Example '+role,email:'qa@example.invalid',email_verified_at:new Date(),state:'approved',area:store.area,pickup_pin:{lat:-26.18,lng:27.965}}
const order={id:'ccac5cc6-3151-4e90-b93f-ce670f866634',created:new Date(),updated:new Date(),shop:store.name,vendor:store.id,driver:'driver-id',area:store.area,address:'12 Test St, Unit 5, 2093',status:role==='driver'?'On the way':'Delivered',paymode:'payfast',paymentState:'paid',practice:false,subtotal:1000,courier:2000,total:3015,seller:900,company:100,handling:15,pricing_version:2,distance_m:990,items:[{id:store.products[0].id,title:'Linen shirt',price:1000,qty:1}]}
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}
const stats={orders:1,delivered:1,open:0,cancelled:0,minutes:29,sales:1000}
const payload={permissions:[],notices:[],expiry:[],stats,...role==='owner'?{jobs:[],reports:[{starts:'2026-12-01',ends:'2026-12-01',period:'day',stats}],partners:[{name:'QA store',role:'vendor',stats}],errors:0,queue:[{...store.products[0],revision:'99',shop:'QA store'}],audit:[],staff:[],duplicates:[],health:{status:200,created:new Date()},backup:new Date()}:role==='vendor'?{best:[{title:'shirt',qty:1,sales:1000}],hours:null}:{}}
let retry=role==='guest',rated=false
await page.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url())
 if(url.hostname==='mall-qa.invalid'){const f=path.join(__dirname,'../../mall-static',url.pathname==='/'?'mall.html':url.pathname.slice(1));if(!fs.existsSync(f))return route.fulfill({status:404});return route.fulfill({path:f})}
 if(req.method()==='OPTIONS')return route.fulfill({status:200,headers})
 if(!url.pathname.includes('/functions/v1/'))return route.abort()
 let {op,payload:arg}=req.postDataJSON();calls.push([op,arg]);let r={ok:true}
 if(op==='catalog'){
   if(retry){retry=false;return route.fulfill({status:503,headers,body:'{}'})}
   r={stores:[{...store,lite:!!arg.light}],live:true,areas:[store.area]}
 }
 if(op==='dashboard')r={member,people:[],products:[],orders:role==='shopper'||role==='driver'?[order]:[],driverDocs:{approved:new Date()},vendorDocs:{approved:new Date()},finance:{live:true},...(role==='owner'?{owner:member}:{})}
 if(op==='opsRead')r=payload
 if(op==='opsSurvey')rated=true
 if(op==='supportList')r={tickets:[{id:'ccac5cc6-3151-4e90-b93f-ce670f866634',category:'Order',status:'Resolved',ref:'ELM-CCAC5CC6-3151',subject:'Where is my order?',messages:[],rating:rated?5:null}]}
 if(op==='opsIncident')r={ok:true,id:order.id}
 if(op==='orderPulse')r={open:{}}
 await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(r)})
})
if(role!=='guest')await page.addInitScript(()=>sessionStorage.setItem('elm.ticket','a'.repeat(64)))
const btn=name=>page.getByRole('button',{name,exact:true}).first()
const summary=t=>page.locator('summary').filter({hasText:t}).first().click()
const check=async()=>{
 const overflow=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('dialog[open],.business,.opsContent')].map(x=>x.scrollWidth-x.clientWidth)])
 if(Math.max(...overflow)>4)throw Error('Overflow '+JSON.stringify(overflow))
}
try{
await page.goto(origin+(['owner','vendor','driver'].includes(role)?'/#'+role:'/'))
if(['owner','vendor','driver'].includes(role)){
 if(role==='driver'){
   await btn('Enable nearby offers').click();await page.getByText(/Location updated at/).waitFor()
   await summary('Delivery evidence')
   await btn('Alert support & shopper').click()
   await page.getByText(/Escalated to Mall Support/).waitFor()
   await page.locator('input[type=file][capture=environment]').first().setInputFiles(path.join(__dirname,'../../mall-static/icon-192.png'))
   await page.getByText('Photo saved.',{exact:false}).waitFor()
 }
 await btn('Operations').click()
 await page.locator('.opsNumbers').first().waitFor()
 await check()
 if(role==='owner'){
  await summary('Product approvals')
  await btn('Review listing').click();await btn('Approve').click()
  await page.getByText('Product approved',{exact:true}).first().waitFor()
  await summary('Staff access');await page.locator('input[name=email]').fill('qa@example.invalid');await page.locator('input[value=support]').check()
  await btn('Save staff permissions').click()
  await summary('Operations reports');await summary('Website & support health')
  await page.getByText('Homepage · Responding').waitFor()
 }
 if(role==='vendor'){
  await summary('Store hours')
  await page.locator('input[name=prep]').fill('24')
  await page.locator('input[name=scheduled]').check();await btn('Save schedule').click()
  await summary('Bulk product upload')
  await page.locator('.business input[type=file]').setInputFiles({name:'products.csv',mimeType:'text/csv',buffer:Buffer.from('sku,title,price,stock,unit,description\r\nP22,Shirt,10.45,10,each,"Smart, simple"')})
  await btn('Submit 1 for approval').click()
  await page.getByText('Products submitted for review').first().waitFor()
  assert.equal(calls.find(c=>c[0]==='opsImport')[1].rows[0].price,1045)
  assert.equal(calls.find(c=>c[0]==='opsHours')[1].days.length,5)
 }
 await check()
}else if(role==='shopper'){
 await page.locator('header [aria-label="My account"]').waitFor({state:'attached'});await btn(width<500?'Account':'My account').click();await btn('Notifications & account settings').click();await summary('Delete my account');await check()
 await btn('Close').click()
 await btn('Orders').click();await page.locator('.order [aria-expanded]').click();await btn('Order again').click()
 await btn('Checkout').click()
 await page.getByLabel('Use a previous delivery address').selectOption(order.address)
 assert.equal(await page.locator('input[name=postal]').inputValue(),'2093')
 await btn('Close').click()
 await btn('Support').click();await page.getByText('Where is my order?').click()
 await page.locator('select[name=rating]').selectOption('5')
 await btn('Submit rating').click();await page.getByText(/Service rating/).waitFor()
 await check()
}else{
 await page.locator('button.card').first().waitFor()
 assert(calls.filter(x=>x[0]==='catalog').length>=2)
 await page.getByLabel('Search stores and products').fill('medium shirt')
 assert.equal(await page.locator('.matchedItem').count(),1)
 await page.locator('.matchedItem').first().click();await btn('Add Red / Medium').click()
 await page.reload()
 await btn('Resume cart').click();await btn('Checkout').waitFor()
 await btn('Close').click();await btn('Orders').click();await btn('Recover a guest order').click()
 await page.locator('input[name=orderRef]').fill('#CCAC5CC');await page.locator('input[type=email]').fill('test@example.invalid')
 await page.locator('dialog form button.black').click()
 await page.getByText('Check your email',{exact:true}).waitFor()
 assert.equal(calls.find(x=>x[0]==='request')[1].orderRef,'#CCAC5CC')
 await check()
}
if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,role+width+'.png')})
console.log('PASS',engine,role,width)
}catch(e){console.log('FAIL',engine,role,width,e.message.slice(0,320),errors.slice(-2), (await page.locator('body').innerText()).slice(-300));process.exitCode=1}
await page.close()
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
