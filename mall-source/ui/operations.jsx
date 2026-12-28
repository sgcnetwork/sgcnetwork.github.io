import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import {api,rolePayload,friendly,short,recoveryApi} from './data.js'
import {PinLink} from './pins.jsx'

export function SupportCentre({me,orders=[],act,notify}){
 const owner=me.role==='owner'
 const [tickets,set]=state([]),[err,fail]=state(''),[busy,setBusy]=state(false),[opened,open]=state(''),[ready,loaded]=state(false)
 async function load(){try{const r=await act('supportList');set(r.tickets||[]);loaded(true);fail('')}catch(e){fail(friendly(e))}}
 effect(()=>{load()},[me.id])
 async function send(e,op,id){e.preventDefault();if(busy)return;const f=e.currentTarget,values=Object.fromEntries(new FormData(f));setBusy(true);fail('');try{const r=await act(op,{...values,...(id?{id}:{})});f.reset();if(r.id)open(r.id);await load();notify('Support ticket updated')}catch(e){fail(friendly(e))}finally{setBusy(false)}}
 return <div className="stack">
 <div className="spread"><b>{owner?'Customer and partner cases':'Your support tickets'}</b><button className="soft" onClick={load}>Refresh</button></div>
 {err&&<p className="error" role="alert">{err}</p>}
 {!owner&&<form className="panel stack" onSubmit={e=>send(e,'supportCreate')}><h3>Open a support ticket</h3><label>Category<select name="category">{['Order','Delivery','Refund','Account','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label>Related order (optional)<select name="order"><option value="">None</option>{orders.filter(o=>!o.practice).map(o=><option key={o.id} value={o.id}>{short(o.id)} · {o.shop}</option>)}</select></label><label>Subject<input name="subject" minLength={3} maxLength={100} required/></label><label>Message<textarea name="body" minLength={2} maxLength={2000} required rows={4}/></label><small>Refund requests are reviewed by the owner; opening a ticket does not issue a refund.</small><button className="black" disabled={busy}>Submit ticket</button></form>}
 {ready&&!tickets.length&&<p className="note">No support tickets yet.</p>}
 {tickets.map(t=><article className="panel stack" key={t.id}><button className="spread full textLeft" onClick={()=>open(opened===t.id?'':t.id)}><b>{t.subject}</b><span className="badge">{t.status}</span></button><small>{t.category}{t.order?' · '+short(t.order):''}{owner?' · '+t.name+' ('+t.role+')':''}</small>{opened===t.id&&<>{t.messages.map((m,i)=><div key={i} className="note"><b>{m.owner?'Mall support':'Requester'}</b><small>{new Date(m.created).toLocaleString('en-ZA')}</small><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.body}</p></div>)}{t.status!=='Resolved'&&<form className="stack" onSubmit={e=>send(e,'supportReply',t.id)}><label>Reply<textarea name="body" required minLength={2} maxLength={2000}/></label><button disabled={busy} className="black">Send reply</button>{owner&&<button type="button" className="soft" disabled={busy} onClick={async()=>{setBusy(true);try{await act('supportResolve',{id:t.id});await load()}catch(e){fail(friendly(e))}finally{setBusy(false)}}}>Resolve case</button>}</form>}</>}</article>)}
 </div>
}

export function ReviewOrder({o,act,notify}){
 const [done,set]=state(false),[err,fail]=state(''),[busy,wait]=state(false)
 return done?<p className="note">Thank you for your verified review.</p>:<form className="stack note" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);wait(true);try{await act('reviewOrder',{id:o.id,storeRating:Number(f.get('store')),driverRating:f.get('driver')?Number(f.get('driver')):null});set(true);notify('Review published')}catch(e){fail(friendly(e))}finally{wait(false)}}}><b>Rate your completed order</b><label>Store rating<select name="store" required defaultValue=""><option value="" disabled>Choose stars</option>{[5,4,3,2,1].map(s=><option key={s} value={s}>{s} / 5</option>)}</select></label>{o.driver&&<label>Driver rating (optional)<select name="driver"><option value="">Skip</option>{[5,4,3,2,1].map(s=><option key={s} value={s}>{s} / 5</option>)}</select></label>}{err&&<p role="alert">{err}</p>}<button className="black" disabled={busy}>Submit review</button></form>
}
export function DriverTracking({o,role,switchTo}){
 const [point,set]=state(null),[err,fail]=state(''),[sharing,share]=state(false),watch=ref(null),last=ref(0),alive=ref(true)
 const send=(op,arg={})=>api(op,rolePayload(switchTo?role:'',{id:o.id,...arg}))
 function stop(){if(watch.current!==null){navigator.geolocation.clearWatch(watch.current);watch.current=null;send('positionStop').catch(()=>{})}if(alive.current)share(false)}
 effect(()=>{alive.current=true;if(role==='driver')return()=>{alive.current=false;stop()};let active=true;const poll=()=>send('positionGet').then(r=>{if(active){set(r.pin?r:null);fail('')}}).catch(e=>{if(active){set(null);fail(friendly(e))}});poll();const timer=setInterval(poll,12000);return()=>{active=false;clearInterval(timer)}},[o.id,role])
 function start(){if(!navigator.geolocation)return fail('Location is unavailable on this device.');last.current=0;fail('');share(true);watch.current=navigator.geolocation.watchPosition(p=>{if(Date.now()-last.current<15000)return;last.current=Date.now();send('positionUpdate',{pin:{lat:p.coords.latitude,lng:p.coords.longitude}}).then(()=>{if(alive.current)fail('')}).catch(e=>{if(alive.current)fail(friendly(e))})},e=>{fail(e.message);stop()},{enableHighAccuracy:true,maximumAge:10000,timeout:20000})}
 return <div className="note stack"><b>Live delivery location</b>{role==='driver'?<><p>Share your live location while delivering. Location sharing requires permission and the app to stay open.</p><button className="soft" onClick={sharing?stop:start}>{sharing?'Stop sharing':'Share my location'}</button></>:point?<><small>Updated {new Date(point.updated).toLocaleTimeString('en-ZA')}</small><PinLink point={point.pin}>View driver on map</PinLink></>:<small>Waiting for the driver to share a current location.</small>}{err&&<small role="alert">{err}</small>}</div>
}
export function ReleaseDriver({o,act,notify}){
 const [busy,set]=state(false)
 return <button disabled={busy} className="soft" onClick={async()=>{if(!confirm('Release the driver before pickup? The delivery will be offered again.'))return;set(true);try{await act('releaseDriver',{id:o.id});notify('Delivery offered again')}catch(e){notify(friendly(e))}finally{set(false)}}}>Release driver for reassignment</button>
}

export function Recovery({link,role='shopper',recover,signin}){
 const [kind,choose]=state('password'),[busy,waiting]=state(false),[err,fail]=state(''),[done,set]=state(false)
 const complete=!!link
 async function submit(e){e.preventDefault();if(busy)return;waiting(true);fail('');const values=Object.fromEntries(new FormData(e.currentTarget));try{
  if(complete&&link.kind==='password'&&values.password!==values.confirm)throw Error('Passwords do not match.')
  const result=await recoveryApi(complete?'complete':'request',complete?{token:link.token,password:values.password}:{kind,role:values.role||role,email:values.email})
  if(result.token)await recover(result);else set(true)
 }catch(e){fail(friendly(e))}finally{waiting(false)}}
 if(done)return <div className="stack note" role="status">{complete?<><b>Password changed.</b><button className="black" onClick={()=>signin(role)}>Sign in</button></>:<><b>Check your email</b><p>If the email is connected to an eligible account or paid guest order, a one-time recovery link will be sent. The link lasts 20 minutes.</p></>}</div>
 return <form className="stack" onSubmit={submit}>
 {!complete?<><label>Recovery type<select value={kind} onChange={e=>choose(e.target.value)}><option value="password">Reset account password</option><option value="guest">Recover paid guest orders</option></select></label>{kind==='password'&&<label>Account type<select name="role" defaultValue={role==='owner'?'shopper':role}>{['shopper','vendor','driver'].map(r=><option key={r}>{r}</option>)}</select></label>}<label>Email<input name="email" type="email" autoComplete="email" required maxLength={160}/></label></>:link.kind==='password'?<><label>New password<input name="password" type="password" minLength={10} maxLength={72} required autoComplete="new-password"/></label><label>Confirm password<input name="confirm" type="password" minLength={10} maxLength={72} required autoComplete="new-password"/></label></>:<p>Use this one-time link to recover the paid orders associated with your guest email.</p>}
 {err&&<p className="error" role="alert">{err}</p>}<button className="black" disabled={busy}>{busy?'Please wait…':complete?link.kind==='password'?'Reset password':'Recover guest orders':'Send recovery link'}</button>
 </form>
}
