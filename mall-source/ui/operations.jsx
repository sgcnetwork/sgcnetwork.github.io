import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import {api,rolePayload,friendly,short,recoveryApi} from './data.js'
import {PinLink} from './pins.jsx'

export function SupportCentre({me,orders=[],act,notify,staff=false}){
 const owner=staff||me.role==='owner'
 const [tickets,set]=state([]),[err,fail]=state(''),[busy,setBusy]=state(false),[opened,open]=state(''),[ready,loaded]=state(false)
 async function load(){try{const r=await act('supportList');set(r.tickets||[]);loaded(true);fail('')}catch(e){fail(friendly(e))}}
 effect(()=>{load()},[me.id])
 async function send(e,op,id){e.preventDefault();if(busy)return;const f=e.currentTarget,values=Object.fromEntries(new FormData(f));setBusy(true);fail('');try{const r=await act(op,{...values,...(id?{id}:{})});f.reset();if(r.id)open(r.id);await load();notify(r.id?'Ticket ELM-'+r.id.slice(0,13).toUpperCase():op==='opsSurvey'?'Thanks for your feedback':'Support ticket updated')}catch(e){fail(friendly(e))}finally{setBusy(false)}}
 return <div className="stack">
 <div className="spread"><b>{owner?'Customer and partner cases':'Your support tickets'}</b><button className="soft" onClick={load}>Refresh</button></div>
 {err&&<p className="error" role="alert">{err}</p>}
 {!owner&&<form className="panel stack" onSubmit={e=>send(e,'supportCreate')}><h3>Open a support ticket</h3><small>We aim to reply within 24 hours. Unanswered cases are escalated to the owner.</small><label>Category<select name="category">{['Order','Delivery','Refund','Account','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label>Related order (optional)<select name="order"><option value="">None</option>{orders.filter(o=>!o.practice).map(o=><option key={o.id} value={o.id}>{short(o.id)} · {o.shop}</option>)}</select></label><label>Subject<input name="subject" minLength={3} maxLength={100} required/></label><label>Message<textarea name="body" minLength={2} maxLength={2000} required rows={4}/></label><small>Refund requests are reviewed by the owner; opening a ticket does not issue a refund.</small><button className="black" disabled={busy}>Submit ticket</button></form>}
 {ready&&!tickets.length&&<p className="note">No support tickets yet.</p>}
 {tickets.map(t=><article className="panel stack" key={t.id}><button className="spread full textLeft" onClick={()=>open(opened===t.id?'':t.id)}><b>{t.subject}</b><span className="badge">{t.status}</span></button><small><b>{t.ref}</b>{t.due?' · Response due '+new Date(t.due).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'})+' SAST':''}{t.escalated&&t.status==='Open'?' · Escalated':''}</small><small>{t.category}{t.order?' · '+short(t.order):''}{owner?' · '+t.name+' ('+t.role+')':''}</small>{opened===t.id&&<>{t.messages.map((m,i)=><div key={i} className="note"><b>{m.owner?'Mall support':'Requester'}</b><small>{new Date(m.created).toLocaleString('en-ZA')}</small><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.body}</p></div>)}{t.status==='Resolved'&&(t.rating?<p className="note">Service rating · {t.rating}/5 {t.feedback}</p>:!owner&&<form className="stack" onSubmit={e=>send(e,'opsSurvey',t.id)}><label>How was your support?<select required name="rating" defaultValue=""><option value="">Choose a score</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} out of 5</option>)}</select></label><label>Feedback (optional)<textarea name="feedback" maxLength={300}/></label><button disabled={busy} className="black">Submit rating</button></form>)}{t.status!=='Resolved'&&<form className="stack" onSubmit={e=>send(e,'supportReply',t.id)}><label>Reply<textarea name="body" required minLength={2} maxLength={2000}/></label><button disabled={busy} className="black">Send reply</button>{owner&&<button type="button" className="soft" disabled={busy} onClick={async()=>{setBusy(true);try{await act('supportResolve',{id:t.id});await load()}catch(e){fail(friendly(e))}finally{setBusy(false)}}}>Resolve case</button>}</form>}</>}</article>)}
 </div>
}

export function ReviewOrder({o,act,notify}){
 const [done,set]=state(false),[err,fail]=state(''),[busy,wait]=state(false)
 return done?<p className="note">Thank you for your verified review.</p>:<form className="stack note" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);wait(true);try{await act('reviewOrder',{id:o.id,storeRating:Number(f.get('store')),driverRating:f.get('driver')?Number(f.get('driver')):null});set(true);notify('Review published')}catch(e){fail(friendly(e))}finally{wait(false)}}}><b>Rate your completed order</b><label>Store rating<select name="store" required defaultValue=""><option value="" disabled>Choose stars</option>{[5,4,3,2,1].map(s=><option key={s} value={s}>{s} / 5</option>)}</select></label>{o.driver&&<label>Driver rating (optional)<select name="driver"><option value="">Skip</option>{[5,4,3,2,1].map(s=><option key={s} value={s}>{s} / 5</option>)}</select></label>}{err&&<p role="alert">{err}</p>}<button className="black" disabled={busy}>Submit review</button></form>
}
export function DriverTracking({o,role,switchTo}){
 const [point,set]=state(null),[err,fail]=state(''),[sharing,share]=state(false),watch=ref(null),last=ref(0),alive=ref(true),wake=ref(null),[visible,setVisible]=state(!document.hidden)
 const send=(op,arg={})=>api(op,rolePayload(switchTo?role:'',{id:o.id,...arg}))
 function stop(){if(wake.current){wake.current.release().catch(()=>{});wake.current=null}if(watch.current!==null){navigator.geolocation.clearWatch(watch.current);watch.current=null;send('positionStop').catch(()=>{})}if(alive.current)share(false)}
 effect(()=>{alive.current=true;if(role==='driver')return()=>{alive.current=false;stop()};let active=true;const poll=()=>send('positionGet').then(r=>{if(active){set(r.pin?r:null);fail('')}}).catch(e=>{if(active){set(null);fail(friendly(e))}});poll();const timer=setInterval(poll,12000);return()=>{active=false;clearInterval(timer)}},[o.id,role])
 effect(()=>{if(role!=='driver')return;const check=()=>{setVisible(!document.hidden);if(!document.hidden&&sharing&&navigator.wakeLock&&!wake.current)navigator.wakeLock.request('screen').then(lock=>{if(alive.current&&watch.current!==null){wake.current=lock;lock.addEventListener('release',()=>{if(wake.current===lock)wake.current=null})}else lock.release().catch(()=>{})}).catch(()=>{})};document.addEventListener('visibilitychange',check);check();return()=>document.removeEventListener('visibilitychange',check)},[sharing,role])
 function start(){if(!navigator.geolocation)return fail('Location is unavailable on this device.');last.current=0;fail('');share(true);watch.current=navigator.geolocation.watchPosition(p=>{if(Date.now()-last.current<15000)return;last.current=Date.now();send('positionUpdate',{pin:{lat:p.coords.latitude,lng:p.coords.longitude}}).then(()=>{if(alive.current)fail('')}).catch(e=>{if(alive.current)fail(friendly(e))})},e=>{fail(e.message);stop()},{enableHighAccuracy:true,maximumAge:10000,timeout:20000})}
 return <div className="note stack"><b>Live delivery location</b>{role==='driver'?<><p>Share your live location while delivering. Location sharing requires permission and the app to stay open. Keep the screen safely mounted; do not interact with it while driving. The app requests screen wake lock where supported.</p>{sharing&&!visible&&<small role="alert">Location sharing may pause while the app is hidden. Return to the delivery screen to resume.</small>}<button className="soft" onClick={sharing?stop:start}>{sharing?'Stop sharing':'Share my location'}</button></>:point?<><small>Updated {new Date(point.updated).toLocaleTimeString('en-ZA')}</small><PinLink point={point.pin}>View driver on map</PinLink></>:<small>Waiting for the driver to share a current location.</small>}{err&&<small role="alert">{err}</small>}</div>
}
export function ReleaseDriver({o,act,notify}){
 const [busy,set]=state(false)
 return <button disabled={busy} className="soft" onClick={async()=>{if(!confirm('Release the driver before pickup? The delivery will be offered again.'))return;set(true);try{await act('releaseDriver',{id:o.id});notify('Delivery offered again')}catch(e){notify(friendly(e))}finally{set(false)}}}>Release driver for reassignment</button>
}

export function Recovery({link,role='shopper',recover,signin}){
 const [kind,choose]=state(role==='guest'?'guest':'password'),[busy,waiting]=state(false),[err,fail]=state(''),[done,set]=state(false)
 const complete=!!link
 async function submit(e){e.preventDefault();if(busy)return;waiting(true);fail('');const values=Object.fromEntries(new FormData(e.currentTarget));try{
  if(complete&&link.kind==='password'&&values.password!==values.confirm)throw Error('Passwords do not match.')
  const result=await recoveryApi(complete?'complete':'request',complete?{token:link.token,password:values.password}:{kind,role:values.role||role,email:values.email,orderRef:values.orderRef?.trim()})
  if(result.token)await recover(result);else set(true)
 }catch(e){fail(friendly(e))}finally{waiting(false)}}
 if(done)return <div className="stack note" role="status">{complete?<><b>Password changed.</b><button className="black" onClick={()=>signin(role)}>Sign in</button></>:<><b>Check your email</b><p>If the email is connected to an eligible account or paid guest order, a one-time recovery link will be sent. The link lasts 20 minutes.</p></>}</div>
 return <form className="stack" onSubmit={submit}>
 {!complete?<><label>Recovery type<select value={kind} onChange={e=>choose(e.target.value)}><option value="password">Reset account password</option><option value="guest">Recover paid guest orders</option></select></label>{kind==='guest'&&<label>Order reference (optional)<input name="orderRef" maxLength={37} placeholder="#123ABCD"/><small>Use the seven characters from the order email. Leave blank for your latest paid guest session.</small></label>}{kind==='password'&&<label>Account type<select name="role" defaultValue={role==='owner'?'shopper':role}>{['shopper','vendor','driver'].map(r=><option key={r}>{r}</option>)}</select></label>}<label>Email<input name="email" type="email" autoComplete="email" required maxLength={160}/></label></>:link.kind==='password'?<><label>New password<input name="password" type="password" minLength={10} maxLength={72} required autoComplete="new-password"/></label><label>Confirm password<input name="confirm" type="password" minLength={10} maxLength={72} required autoComplete="new-password"/></label></>:<p>Use this one-time link to recover the guest session for your order.</p>}
 {err&&<p className="error" role="alert">{err}</p>}<button className="black" disabled={busy}>{busy?'Please wait…':complete?link.kind==='password'?'Reset password':'Recover guest orders':'Send recovery link'}</button>
 </form>
}

export function RiskMonitor({act}){
 const [result,set]=state(null),[error,fail]=state('')
 async function refresh(){try{set(await act('riskSummary'));fail('')}catch(e){fail(friendly(e))}}
 effect(()=>{refresh()},[])
 return <section className="panel stack"><div className="spread"><h3>Risk monitoring</h3><button className="soft" onClick={refresh}>Refresh</button></div><small>Rule-based signals require human review. A flag does not prove fraud or automatically block a person.</small>{error&&<p className="error">{error}</p>}{result&&<><div className="spread"><b>Open signals</b><b>{result.flags.length}</b></div>{result.flags.length?result.flags.map((f,i)=><div className="note" key={i}><b>{f.kind}</b><p>{f.count} · {f.reference.slice(0,8)} · {new Date(f.occurred).toLocaleString('en-ZA')}</p></div>):<p>No current risk signals.</p>}<h3>Notification queue</h3><p>Sent: {result.sentMail} · Pending: {result.pendingMail} · Retry limit reached: {result.failedMail}</p></>}</section>
}

export function EmailVerification({me,refresh,notify}){
 const [busy,wait]=state(false),[err,fail]=state(''),[sent,set]=state(false)
 if(!me||me.role==='owner'||me.guest_email||me.managed_by||me.email_verified_at)return null
 return <section className="note stack"><b>{me.email_verification_required?'Verify your email to continue':'Verify your email address'}</b><p>{me.email_verification_required?'Check your inbox for the verification link. New accounts need verification before checkout or approval.':'Existing accounts can verify their email for additional security.'}</p><button className="soft" disabled={busy} onClick={async()=>{wait(true);fail('');try{const r=await api('emailVerifyRequest');if(r.verified){await refresh();notify('Email verified')}else set(true)}catch(e){fail(friendly(e))}finally{wait(false)}}}>{busy?'Sending…':'Send verification link'}</button>{sent&&<small>Verification email sent. Check your inbox and spam folder.</small>}{err&&<p className="error" role="alert">{err}</p>}</section>
}
export function VerifyEmailLink({token,refresh,close}){
 const [busy,wait]=state(false),[err,fail]=state(''),[done,set]=state(false)
 return <section className="stack">{done?<><h3>Email verified</h3><p>Your email verification is complete. You can return to your account.</p><button className="black" onClick={close}>Continue</button></>:<><p>Confirm the email address linked to your E-Lokishini account. This link can only be used once.</p><button className="black" disabled={busy} onClick={async()=>{wait(true);fail('');try{await api('emailVerifyComplete',{token});set(true);await refresh().catch(()=>{})}catch(e){fail(friendly(e))}finally{wait(false)}}}>{busy?'Verifying…':'Confirm email'}</button></>}{err&&<p className="error" role="alert">{err}</p>}</section>
}
export function LaunchSettings({act}){
 const [settings,set]=state(null),[err,fail]=state('')
 effect(()=>{act('launchSettings').then(set).catch(e=>fail(friendly(e)))},[])
 return <section className="panel stack"><h3>Launch settings</h3>{err&&<p className="error">{err}</p>}{settings&&<><div className="spread"><b>Vendor and driver payouts</b><span className="badge">Weekly</span></div><p>After confirmed delivery, reconcile eligible amounts and review the weekly batch before making a transfer. Existing commission, fees and payment settings remain unchanged.</p><p><b>Subscriptions</b> · Disabled</p><p><b>Promotions</b> · Disabled</p><p><b>Loyalty rewards</b> · Disabled</p><small>Pricing, funding and rules are not yet approved. No recurring charges, discounts or points are created.</small></>}<h3>Outstanding infrastructure</h3><p>Road route provider: configure an approved OSRM-compatible HTTPS service. Background tracking: native mobile app required for tracking while closed.</p><p>Backup recovery: restore into an isolated project, not the live database.</p></section>
}

export function HelpCentre(){
 const faq=[
 ['How do I find stores that deliver to me?', 'Choose your province, town and suburb. You can also enter an area manually. Confirm the delivery point on the map before ordering. The fee uses the straight-line distance from the store.'],
 ['Why is a store closed or missing?', 'Only cleared stores are shown. Stores may be offline, outside your area or closed for a holiday. A product may be sold out or awaiting approval.'],
 ['How do I recover a guest order?', 'Choose Orders, then Recover a guest order. Enter your original email and optional order reference. Use the one-time link within 20 minutes.'],
 ['Can I reorder or resume a cart?', 'Expand a delivered order and select Order again. A saved cart stays on this browser for up to seven days. Review current prices, quantities and your address.'],
 ['What if my order is late or incorrect?', 'Open a ticket, select your order and tell us what happened. Keep the delivery code private until you have the goods. Never include passwords or banking details.'],
 ['Where can I see my ticket?', 'Return to Support in the same account or recovered guest session. Open the ticket to reply. Cases awaiting a response for 24 hours escalate to the owner.'],
 ['How do I sell or deliver?', 'Apply from the homepage, verify your email and submit the required documents. An owner reviews applications. Vendors set pickup details and hours. Approved drivers can opt in to nearby offers.']
 ]
 const [term,set]=state('')
 const rows=faq.filter(a=>a.join(' ').toLowerCase().includes(term.trim().toLowerCase()))
 return <section className="faq stack"><h3>Help centre</h3><label>Search help<input type="search" placeholder="Guest orders, delivery, returns…" value={term} onChange={e=>set(e.target.value)}/></label><div>{rows.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}{!rows.length&&<p>No matches. Try a shorter search or contact support.</p>}</div></section>
}
