const origin='https://e-lokishini.sgcnetwork.co.za'
const base=Deno.env.get('SUPABASE_URL')!, key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type, apikey','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'}
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers})
Deno.serve(async req=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return reply({error:'Unavailable'},403)
 if(req.method==='OPTIONS')return new Response(null,{headers})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Use JSON POST'},405)
 try{
  const raw=await req.text();if(raw.length>4096)return reply({error:'Request too large'},413)
  const {op,payload}=JSON.parse(raw)
  if(!['request','complete'].includes(op)||!payload||typeof payload!=='object'||Array.isArray(payload))return reply({error:'Invalid request'},400)
  const mailKey=Deno.env.get('RESEND_API_KEY')
  if(op==='request'&&!mailKey)return reply({error:'Email recovery is temporarily unavailable.'},503)
  const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',').pop()?.trim()||'origin'
  const client_id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip)))).join('-')
  const res=await fetch(base+'/rest/v1/rpc/elokishini_recovery',{method:'POST',headers:{apikey:key,authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({op,payload,client_id}),signal:AbortSignal.timeout(12000)})
  if(!res.ok)return reply({error:'Recovery is temporarily unavailable.'},503)
  const result=await res.json()
  if(op==='request'){
   if(result.mail){
    const {email,kind,token}=result.mail
    if(/^[a-f0-9]{64}$/.test(token)){
     const link=origin+'/#recover='+kind+':'+token
     const subject=kind==='guest'?'Recover your E-Lokishini order access':'Reset your E-Lokishini password'
     EdgeRuntime.waitUntil(fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mailKey,'Content-Type':'application/json'},body:JSON.stringify({from:'E-Lokishini Mall <noreply@sgcnetwork.co.za>',to:[email],subject,text:subject+'\n\nUse this one-time link within 20 minutes:\n'+link+'\n\nIf you did not request this, ignore this message.'}),signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)console.warn('Mall recovery email rejected')}).catch(()=>console.warn('Mall recovery email unavailable')))
    }
   }
   return reply({ok:true})
  }
  return reply(result,result.error?400:200)
 }catch{return reply({error:'Recovery is temporarily unavailable.'},503)}
})
