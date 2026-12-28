const {chromium}=require('playwright')
const fs=require('fs'), path=require('path'), assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:await require('../docs-qa/chromium-qa/node_modules/@sparticuz/chromium').executablePath(),headless:true,args:['--no-sandbox']})
 try{
 const page=await browser.newPage({serviceWorkers:'block'})
 const origin='https://mall-qa.invalid', calls=[]
 const store={id:'5ae69635-8fb6-4ef2-b7e5-a32e676fe9ce',name:'QA store',area:'Bosmont, Randburg, Gauteng',cat:'Fashion',active:true,ready:true,products:[{id:'a837c2aa-5d6d-481e-b4bd-b75b27ca0edd',title:'Linen shirt',variantGroup:'Linen shirt',variantOption:'Blue / Small',price:1000,description:'',available:true,stock:3},{id:'a837c2aa-5d6d-481e-b4bd-b75b27ca0ede',title:'Linen shirt',variantGroup:'Linen shirt',variantOption:'Red / Medium',price:1500,description:'',available:true,stock:4}]}
 const owner={id:'qa-owner',name:'Owner QA',email:'owner@example.invalid',role:'owner',area:store.area,state:'approved'}
 const authHeaders={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url())
  if(u.hostname==='mall-qa.invalid'){const file=path.join(process.cwd(),'sgc-mall/mall-static',u.pathname==='/'?'mall.html':u.pathname.slice(1));return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404})}
  if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers:authHeaders})
  let result={}
  if(u.pathname.includes('/auth/v1/')){
   calls.push(u.pathname)
   if(u.pathname.endsWith('/token'))result={access_token:'qa-password-token'}
   else if(u.pathname.endsWith('/user'))result={factors:[]}
   else if(u.pathname.endsWith('/factors'))result={id:'qa-factor',totp:{secret:'QA-ONLY',qr_code:'data:image/svg+xml;utf-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E'}}
   else if(u.pathname.endsWith('/challenge'))result={id:'qa-challenge'}
   else if(u.pathname.endsWith('/verify'))result={access_token:'qa-aal2-token'}
  }else if(u.pathname.includes('/functions/v1/elokishini-mall')){
   const {op,payload}=r.request().postDataJSON();calls.push(op)
   if(op==='catalog')result={live:true,stores:[store],areas:[store.area]}
   if(op==='ownerMfaPreflight'){assert.equal(payload.ownerToken,'qa-password-token');result={allowed:true,enrolled:false}}
   if(op==='login'){assert.equal(payload.ownerToken,'qa-aal2-token');result={member:owner,token:'b'.repeat(64)}}
   if(op==='dashboard')result={member:owner,orders:[],people:[],products:[],finance:{live:true},owner}
   if(op==='riskSummary')result={flags:[],sentMail:1,pendingMail:0,failedMail:0}
   if(op==='launchSettings')result={payout_frequency:'weekly',subscription_enabled:false,promotion_enabled:false,loyalty_enabled:false}
   if(op==='emailVerifyComplete')result={ok:true,verified:true}
  }else return r.abort()
  return r.fulfill({status:200,contentType:'application/json',headers:authHeaders,body:JSON.stringify(result)})
 })
 await page.goto(origin)
 await page.locator('button.card').filter({hasText:'QA store'}).click()
 await page.getByLabel('Choose Linen shirt option').selectOption(store.products[1].id)
 await page.getByRole('button',{name:'Add Red / Medium'}).click()
 await page.getByRole('button',{name:/View cart/}).click()
 await page.getByText('Linen shirt — Red / Medium',{exact:true}).waitFor()
 await page.getByRole('button',{name:'Close',exact:true}).click()
 await page.getByRole('button',{name:'Policies',exact:true}).click()
 await page.getByText('Draft policies for review.',{exact:false}).waitFor()
 await page.locator('dialog select').selectOption('6')
 await page.getByText('Vendor and driver payout policy',{exact:true}).last().waitFor()
 await page.getByRole('button',{name:'Close',exact:true}).click()
 await page.goto(origin+'/#verify='+('a'.repeat(64)))
 await page.getByRole('button',{name:'Confirm email',exact:true}).click()
 await page.getByRole('heading',{name:'Email verified'}).waitFor()
 await page.getByRole('button',{name:'Continue',exact:true}).click()
 await page.getByRole('button',{name:'Owner access',exact:true}).click()
 await page.locator('dialog input[name=email]').fill(owner.email)
 await page.locator('dialog input[name=password]').fill('mock password')
 await page.getByRole('button',{name:'Sign in as owner'}).click()
 await page.getByRole('button',{name:'Set up authenticator'}).click()
 await page.getByLabel('Six-digit authenticator code').fill('123456')
 await page.getByRole('button',{name:'Verify and sign in'}).click()
 await page.getByRole('button',{name:'Risk monitor',exact:true}).click()
 await page.getByText('No current risk signals.').waitFor()
 await page.getByRole('button',{name:'Launch settings',exact:true}).click()
 await page.getByText('Weekly',{exact:true}).waitFor()
 assert(calls.includes('ownerMfaPreflight')&&calls.includes('/auth/v1/factors/qa-factor/verify'))
 console.log('Mock browser checks passed: variant-specific cart, policy navigation, one-time email link, owner MFA enrollment/challenge, risk panel and weekly settings')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
