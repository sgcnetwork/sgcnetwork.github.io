const base='https://bxpexanyoyubxeqqlggh.supabase.co',publishable='sb_publishable_Z0_Y-Bj_G5qw4hMgDbQlgA__jj8rGGq'
import {sampleId} from './delivery.js'
import {split} from './pricing.js'
export {split}
export const cats=['Food','Groceries','Fashion','Beauty','Electronics','Home','Bakery','Pizza','Other']
export const roles={shopper:'Shopper',vendor:'Vendor',driver:'Driver',owner:'Owner'}
export const explain={shopper:'Shop locally and follow your orders',vendor:'List products and manage your store',driver:'Find deliveries and track earnings',owner:'Review partners and manage the mall'}
export const money=(n)=>'R'+(n/100).toLocaleString('en-ZA',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}).replace(',','.')
export function photo(cat){return './img/shop'+[0,1,2,4,6,7,5,8,1][Math.max(0,cats.indexOf(cat))]+'.webp'}
export const status=['Placed','Preparing','Ready','Assigned','On the way','Delivered']
export const short=id=>'#'+id.slice(0,7).toUpperCase()
export const active=o=>!['Cancelled','Delivered'].includes(o.status)
export const tid=()=>crypto.randomUUID()
export function get(key,fallback){try{const raw=localStorage.getItem('elm.v1.'+key);return raw?JSON.parse(raw):fallback}catch{return fallback}}
export function save(key,val){try{localStorage.setItem('elm.v1.'+key,JSON.stringify(val))}catch{}}
export function session(token,guest=false){
 try{
  if(token===null){sessionStorage.removeItem('elm.ticket');localStorage.removeItem('elm.guestTicket');return null}
  if(token){sessionStorage.setItem('elm.ticket',token);if(guest)localStorage.setItem('elm.guestTicket',JSON.stringify({token,expires:Date.now()+7*86400000}));else localStorage.removeItem('elm.guestTicket');return token}
  const current=sessionStorage.getItem('elm.ticket');if(current)return current
  const saved=JSON.parse(localStorage.getItem('elm.guestTicket')||'null')
  if(saved?.expires>Date.now()&&/^[a-f0-9]{64}$/.test(saved.token))return saved.token
  localStorage.removeItem('elm.guestTicket');return null
 }catch{return null}
}
const retryable=new Set(['catalog','dashboard','orderPulse','opsRead','supportList','opsItem','positionGet','opsViewProof','routeEstimate','riskSummary','launchSettings'])
const sent=new Map()
export function reportError(kind){
 if(typeof window==='undefined'||!navigator.onLine||(sent.get(kind)||0)>Date.now()-60000)return
 sent.set(kind,Date.now())
 fetch(base+'/functions/v1/elokishini-mall',{method:'POST',headers:{'Content-Type':'application/json',apikey:publishable},body:JSON.stringify({op:'opsError',payload:{kind}}),cache:'no-store',keepalive:true}).catch(()=>{})
}
export async function api(op,payload={}){
 const original=session()
 for(let n=0;;n++){
  try{return await call(op,payload)}catch(e){
   const temporary=['TypeError','TimeoutError','AbortError','SyntaxError'].includes(e.name)||e.transient
   if(!temporary)throw e
   if(!retryable.has(op)||n>=2||!navigator.onLine){reportError('request');throw e}
   await new Promise(resolve=>setTimeout(resolve,350*3**n+Math.random()*180))
   if(original!==session())throw Error('Account changed. Refresh to continue.')
  }
 }
}
async function call(op,payload){
 const headers={'Content-Type':'application/json',apikey:publishable},current=session()
 if(['login','register'].includes(op)&&payload.role==='owner'&&!payload.ownerToken){
  const x=await fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers,body:JSON.stringify({email:payload.email,password:payload.password})})
  const who=await x.json()
  if(!x.ok||!who.access_token)throw Error('Use the verified SGC owner email and password.')
  payload={...payload,password:undefined,ownerToken:who.access_token}
 }
 const upload=op==='uploadDriverDocuments'?'driver':op==='uploadVendorDocuments'?'vendor':''
 const documents=upload||op==='viewDriverDocuments'||op==='viewVendorDocuments'
 const x=await fetch(base+'/functions/v1/elokishini-mall'+(upload?'?upload='+upload:''),{method:'POST',headers,body:JSON.stringify({op,payload,token:current}),cache:'no-store',signal:AbortSignal.timeout(documents?90000:op.startsWith('refund')||op.startsWith('merchant')?45000:25000)})
 if(x.status>=500&&retryable.has(op))throw Object.assign(Error('The website is temporarily unavailable.'),{transient:true})
 if(x.status>=500)reportError('request')
 const res=await x.json()
 if(res.expired&&current===session()){session(null);window.dispatchEvent(new Event('elm:expired'))}
 if(res.error||!x.ok)throw Object.assign(Error(res.error||'Connection unavailable. Please try again.'),{closed:!!res.closed})
 return res
}
export function friendly(err){return /fetch|network|timed out|timeout|json/i.test(err.message)?'Could not reach the mall. Check your connection and retry.':err.message}

export function rolePayload(view,payload={}){
 return view?{...payload,asRole:view}:payload
}
export function withCover(store){
 return {...store,cover:store.images?.cover||store.products.find(p=>p.photo)?.photo||photo(store.cat)}
}

export async function recoveryApi(op,payload){
 const r=await fetch(base+'/functions/v1/elokishini-recovery',{method:'POST',headers:{'Content-Type':'application/json',apikey:publishable},body:JSON.stringify({op,payload}),cache:'no-store',signal:AbortSignal.timeout(25000)})
 const j=await r.json();if(!r.ok||j.error)throw Error(j.error||'Recovery is temporarily unavailable.');return j
}

async function authRequest(path,token,body,method='POST'){
 const res=await fetch(base+'/auth/v1/'+path,{method,headers:{apikey:publishable,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(20000)})
 const result=await res.json();if(!res.ok)throw Error(result.msg||result.message||'Owner authentication unavailable.');return result
}
export async function ownerAuthBegin(email,password){
 const auth=await authRequest('token?grant_type=password',null,{email,password})
 const status=await api('ownerMfaPreflight',{role:'owner',ownerToken:auth.access_token})
 const person=await authRequest('user',auth.access_token,null,'GET')
 const factors=person.factors||[]
 const factor=factors.find(f=>f.status==='verified'&&f.factor_type==='totp')
 if(status.enrolled&&!factor)throw Error('An existing second factor is enrolled. Contact the SGC account administrator to recover access.')
 return {token:auth.access_token,email, factor, enrolled:status.enrolled}
}
export async function ownerAuthEnroll(ctx){
 const result=await authRequest('factors',ctx.token,{factor_type:'totp',friendly_name:'E-Lokishini Mall'})
 if(!result.id||!result.totp?.secret)throw Error('Authenticator enrollment unavailable.')
 return {...ctx,factor:{id:result.id},setup:result.totp}
}
export async function ownerAuthFinish(ctx,code){
 const challenge=await authRequest('factors/'+encodeURIComponent(ctx.factor.id)+'/challenge',ctx.token,{})
 const result=await authRequest('factors/'+encodeURIComponent(ctx.factor.id)+'/verify',ctx.token,{challenge_id:challenge.id,code})
 if(!result.access_token)throw Error('Authenticator verification failed.')
 return api('login',{role:'owner',email:ctx.email,ownerToken:result.access_token})
}
