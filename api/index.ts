import {checkoutForm,acceptITN,hostedStatus,refundAction} from './payfast.ts'
import {alertDrivers,publicPushKey,validPushEndpoint} from './driver-push.ts'
import {documentPhoto,limitedBody} from './driver-documents.ts'
// The mall owns its membership records. The only cross-project identity is the verified owner.
const origins=new Set(['https://e-lokishini.sgcnetwork.co.za'])
const base=Deno.env.get('SUPABASE_URL')!
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const rpcHeaders={'content-type':'application/json',apikey:key,authorization:'Bearer '+key}
async function pushService(action:string,args:Record<string,unknown>){
 const res=await fetch(base+'/rest/v1/rpc/elokishini_push_service',{method:'POST',headers:rpcHeaders,
    body:JSON.stringify({action,args}),signal:AbortSignal.timeout(6000)})
 if(!res.ok)throw Error('Driver notifications unavailable')
 return await res.json()
}
const env={base,headers:rpcHeaders}
async function drainMail(){
 const mailKey=Deno.env.get('RESEND_API_KEY');if(!mailKey)return
 const claim=await fetch(base+'/rest/v1/rpc/elokishini_mail_claim',{method:'POST',headers:rpcHeaders,body:'{}',signal:AbortSignal.timeout(5000)})
 if(!claim.ok)return
 const jobs=await claim.json()
 await Promise.all(jobs.map(async (m:{id:string,recipient:string,subject:string,body:string})=>{
  let success=false
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mailKey,'Content-Type':'application/json','Idempotency-Key':'elm-mail/'+m.id},body:JSON.stringify({from:'E-Lokishini Mall <noreply@sgcnetwork.co.za>',to:[m.recipient],subject:m.subject,text:m.body}),signal:AbortSignal.timeout(8000)})
   success=response.ok
  }catch{}
  await fetch(base+'/rest/v1/rpc/elokishini_mail_finish',{method:'POST',headers:rpcHeaders,body:JSON.stringify({mail_id:m.id,success}),signal:AbortSignal.timeout(5000)})
 }))
}
function scheduleMail(){EdgeRuntime.waitUntil(drainMail().catch(()=>console.warn('Mall notification queue unavailable')))}
async function recordPayment(event_name:string,data_in:Record<string,unknown>){
 const r=await fetch(base+'/rest/v1/rpc/elokishini_payment_event',{method:'POST',headers:rpcHeaders,body:JSON.stringify({event_name,data_in}),signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('Payment recording unavailable')
 const result=await r.json()
 if(event_name==='receipt'&&!result.error)scheduleMail()
 return result
}
async function emailVerification(action:string,payload:Record<string,unknown>,session_key:string,client_id:string){
 const mailKey=Deno.env.get('RESEND_API_KEY')
 if(action==='request'&&!mailKey)return {error:'Verification email service is temporarily unavailable.'}
 const res=await fetch(base+'/rest/v1/rpc/elokishini_email_verify',{method:'POST',headers:rpcHeaders,body:JSON.stringify({op:action,payload,session_key,client_id}),signal:AbortSignal.timeout(10000)})
 if(!res.ok)return {error:'Email verification is temporarily unavailable.'}
 const result=await res.json()
 if(result.mail){
  const {email,token}=result.mail;delete result.mail
  if(!/^[a-f0-9]{64}$/.test(token))return {error:'Verification is temporarily unavailable.'}
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mailKey,'Content-Type':'application/json'},body:JSON.stringify({from:'E-Lokishini Mall <noreply@sgcnetwork.co.za>',to:[email],subject:'Verify your E-Lokishini email',text:'Confirm your email within 30 minutes:\nhttps://e-lokishini.sgcnetwork.co.za/#verify='+token+'\n\nIf you did not register, ignore this message.'}),signal:AbortSignal.timeout(8000)})
  if(!response.ok)return {error:'Verification email could not be sent. Please try again in a minute.'}
 }
 return result
}
async function routeEstimate(payload:Record<string,unknown>,session_key:string){
 const endpoint=Deno.env.get('ELM_ROUTING_URL')
 if(!endpoint)return {available:false,reason:'Road routing provider not configured'}
 const url=new URL(endpoint)
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)return {available:false,reason:'Routing provider configuration invalid'}
 const result=await fetch(base+'/rest/v1/rpc/elokishini_route_context',{method:'POST',headers:rpcHeaders,body:JSON.stringify({session_key,payload}),signal:AbortSignal.timeout(5000)})
 if(!result.ok)return {available:false,reason:'Route context unavailable'}
 const ctx=await result.json()
 if(ctx.error)return {available:false,reason:ctx.error}
 const coord=(p:{lng:number,lat:number})=>p.lng.toFixed(5)+','+p.lat.toFixed(5)
 const route=await fetch(url.href.replace(/\/$/,'')+'/route/v1/driving/'+coord(ctx.pickup)+';'+coord(ctx.destination)+'?overview=false&steps=false',{signal:AbortSignal.timeout(8000),redirect:'error'})
 if(!route.ok)return {available:false,reason:'Road route unavailable'}
 const body=await route.json(),r=body.routes?.[0]
 if(body.code!=='Ok'||!r||!Number.isFinite(r.distance)||!Number.isFinite(r.duration)||r.distance<0||r.duration<0)return {available:false,reason:'Road route unavailable'}
 return {available:true,distance_m:Math.round(r.distance),duration_s:Math.round(r.duration)}
}
function verifiedAal(token:string){
 try{return JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(token.split('.')[1].length/4)*4,'='))).aal}catch{return null}
}
Deno.serve(async request=>{
 if(new URL(request.url).searchParams.get('notify')==='payfast')
  return acceptITN(env,request,recordPayment,id=>EdgeRuntime.waitUntil(alertDrivers(pushService,{id,kind:'Placed'}).catch(()=>console.warn('Driver notification service unavailable'))))

 const origin=request.headers.get('origin')??''
 if(origin&&!origins.has(origin)) return new Response(null,{status:403})
 const headers={'Access-Control-Allow-Origin':origin||'https://e-lokishini.sgcnetwork.co.za','Access-Control-Allow-Headers':'content-type, apikey','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin','Content-Type':'application/json'}
 const reply=(r:unknown,status=200)=>new Response(JSON.stringify(r),{status,headers})
 if(request.method==='OPTIONS')return new Response(null,{headers})
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Use JSON POST.'},405)
 try {
  const mode=new URL(request.url).searchParams.get('upload')
  const raw=await limitedBody(request,mode==='vendor'?5000000:mode==='driver'?2000000:95000)
  if(raw===null)return reply({error:'Upload a smaller photo.'},413)
  let body
  try{body=JSON.parse(raw)}catch{return reply({error:'Check your request.'},400)}
  const {op,payload={},token}=body||{}
  if(typeof op!=='string'||!payload||Array.isArray(payload)||typeof payload!=='object')return reply({error:'Check your request.'},400)
  if(op==='automationPulse'){
   if(typeof payload.proof!=='string'||!/^[a-f0-9]{64}$/.test(payload.proof))return reply({error:'Invalid job.'},403)
   const check=await fetch(base+'/rest/v1/rpc/elm_consume_pulse',{method:'POST',headers:rpcHeaders,body:JSON.stringify({proof:payload.proof}),signal:AbortSignal.timeout(5000)})
   if(!check.ok)return reply({error:'Job service unavailable.'},503)
   const events=await check.json()
   if(!Array.isArray(events))return reply({error:'Job expired.'},403)
   scheduleMail()
   for(const event of events)EdgeRuntime.waitUntil(alertDrivers(pushService,event).catch(()=>console.warn('Driver notification service unavailable')))
   return reply({ok:true})
  }
  if(op==='merchantConnect'||op==='merchantCheck')return reply({error:'The mall uses SGC Network hosted checkout. Refresh the page.'},409)
  if(op==='gatewayHealth')return reply(await hostedStatus(env))
  if(op==='hostedCheck'){
    if(typeof token!=='string'||!token)return reply({error:'Owner access required.'},403)
    const status=await hostedStatus(env,token.slice(0,72))
    return reply(status,status.error?403:200)
  }
  // paymentSwitch and startCheckout validate the shared settings in the database.
  const requiredMode=op==='uploadVendorDocuments'?'vendor':op==='uploadDriverDocuments'?'driver':null
  if(mode!==requiredMode)return reply({error:'Check the upload request.'},400)
  if(mode){
   if(typeof token!=='string'||!token)return reply({error:'Sign in again to submit documents.',expired:true},401)
  }
  if(mode==='vendor'){
   const {kind,registered,food,photos}=payload
   if(!['id','passport'].includes(kind)||typeof registered!=='boolean'||typeof food!=='boolean'||!photos||typeof photos!=='object'||Array.isArray(photos))
    return reply({error:'Choose an identity document and answer the certificate questions.'},400)
   const fields=['identity','address','bank',...(registered?['registration']:[]),...(food?['safety']:[])]
   if(Object.keys(photos).length!==fields.length||!fields.every(k=>documentPhoto(photos[k])))
    return reply({error:'Choose a clear photo or screenshot for each required document.'},400)
   if(new Set(Object.values(photos)).size!==fields.length)return reply({error:'Use a different photo for each document.'},400)
  }
  if(mode==='driver'){
   if(!['id','passport'].includes(payload.kind)||!documentPhoto(payload.identity)||!documentPhoto(payload.licence))
    return reply({error:'Choose two clear photos of your ID or passport and your driving licence.'},400)
   if(payload.identity===payload.licence)return reply({error:'Use a different photo for each document.'},400)
  }
  if(op==='subscribeDriver'&&!validPushEndpoint(payload.endpoint))return reply({error:'This browser does not support device alerts here.'},400)
  let identity_id=null
  if(['login','register','ownerMfaPreflight'].includes(op)&&payload.role==='owner'){
    if(!payload.ownerToken||typeof payload.ownerToken!=='string')return reply({error:'Verify your SGC owner login.'},403)
    const who=await fetch(base+'/auth/v1/user',{headers:{apikey:Deno.env.get('SUPABASE_ANON_KEY')!,authorization:'Bearer '+payload.ownerToken}})
    const person=await who.json()
    if(!who.ok||!person.id||!person.email_confirmed_at||person.is_anonymous||person.banned_until&&Date.parse(person.banned_until)>Date.now())return reply({error:'Verify your SGC owner login.'},403)
    const factorResponse=await fetch(base+'/rest/v1/rpc/elokishini_owner_factor_status',{method:'POST',headers:rpcHeaders,body:JSON.stringify({identity_id:person.id}),signal:AbortSignal.timeout(5000)})
    if(!factorResponse.ok)return reply({error:'Owner authentication unavailable.'},503)
    const factor=await factorResponse.json()
    if(!factor.allowed)return reply({error:'Owner access restricted.'},403)
    if(op==='ownerMfaPreflight')return reply({allowed:true,enrolled:factor.enrolled})
    if(!factor.enrolled||verifiedAal(payload.ownerToken)!=='aal2')return reply({error:'Verify your authenticator code before signing in.'},403)
    identity_id=person.id;payload.email=person.email;delete payload.ownerToken;delete payload.password
  }
  const ip=request.headers.get('cf-connecting-ip')||request.headers.get('x-forwarded-for')?.split(',').pop()?.trim()||'origin'
  const client_id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip)))).join('-')
  if(op==='emailVerifyRequest'||op==='emailVerifyComplete'){
   const result=await emailVerification(op==='emailVerifyRequest'?'request':'complete',payload,typeof token==='string'?token.slice(0,72):'',client_id)
   return reply(result,result.error?400:200)
  }
  if(op==='routeEstimate')return reply(await routeEstimate(payload,typeof token==='string'?token.slice(0,72):'').catch(()=>({available:false,reason:'Road routing temporarily unavailable'})))
  const res=await fetch(base+'/rest/v1/rpc/elokishini_v1',{method:'POST',headers:rpcHeaders,body:JSON.stringify({op,payload,session_key:typeof token==='string'?token.slice(0,72):'',identity_id,client_id})})
  if(!res.ok){return reply({error:'We could not save that change. Check the details and refresh.'},400)}
  const result=await res.json()
  if(op==='register'&&result.token&&result.member?.email_verification_required)EdgeRuntime.waitUntil(emailVerification('request',{},result.token,client_id).catch(()=>console.warn('Registration email unavailable')))
  if(!result.error&&op==='startCheckout'&&!result.paid){
    try{return reply(await checkoutForm(env,result))}catch{return reply({error:'PayFast is unavailable. Check Orders before retrying.'},503)}
  }
  if(!result.error&&['refundSubmit','refundCheck','refundReview'].includes(op))return reply(await refundAction(env,op,result,recordPayment))
  if(result.dispatchVersion&&result.member?.role==='driver')result.devicePush=true
  if(result._driverAlert){
    const event=result._driverAlert
    delete result._driverAlert
    EdgeRuntime.waitUntil(alertDrivers(pushService,event).catch(()=>console.warn('Driver notification service unavailable')))
  }
  if(!result.error&&['advance','review','releaseDriver','workspace','dashboard'].includes(op))scheduleMail()
  if(op==='pushInfo'&&result.canSubscribe===true)result.publicKey=await publicPushKey(pushService)
  return reply(result)
 }catch{return reply({error:'The mall is temporarily unavailable. Try again shortly.'},503)}
})

