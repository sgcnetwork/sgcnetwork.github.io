import React,{useEffect,useState,useRef} from 'react'
import {api,rolePayload,money,friendly,short} from './data.js'
import {header,parseProducts} from './store-tools.js'
import {resize} from './merchant.jsx'
import {SupportCentre} from './operations.jsx'
import {Bell,Clock3,PackageOpen,ShieldCheck,ChartNoAxesCombined,ChevronDown,MapPin,RefreshCw,MessagesSquare} from 'lucide-react'
import './business.css'

const date=t=>t?new Date(t).toLocaleString('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'}):'—'
function Section({title,icon:Icon=ChartNoAxesCombined,children,expanded=false,badge}){
 return <details className="opsSection" open={expanded||undefined}>
  <summary><Icon size={19}/><b>{title}</b>{badge!=null&&<span>{badge}</span>}<ChevronDown className="fold" size={17}/></summary>
  <div className="opsContent stack">{children}</div>
 </details>
}
function Upload({save,remaining}){
 const [rows,set]=useState([]),[error,fail]=useState(''),file=useRef()
 async function read(f){
  set([]);fail('')
  if(!f)return
  try{
   if(f.size>110000)throw Error('Choose a smaller CSV file.')
   const parsed=parseProducts(await f.text())
   if(parsed.length>remaining)throw Error('Only '+remaining+' product spaces left. Remove rows before importing.')
   if(new Blob([JSON.stringify(parsed)]).size>88000)throw Error('Please split the file into smaller batches.')
   set(parsed)
  }catch(e){fail(e.message)}
 }
 return <Section title="Bulk product upload" icon={PackageOpen}>
  <p>Save your spreadsheet as CSV UTF-8. Enter prices in rand and stock in whole units. Use a different SKU for each new item. Existing products stay unchanged.</p>
  <a download="E-Lokishini-products.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+header+'\r\n')} className="link">Download CSV template</a>
  <label>Product file · {remaining} spaces available<input type="file" accept=".csv,text/csv" ref={file} onChange={e=>read(e.target.files[0])}/></label>
  {error&&<p className="error" role="alert">{error}</p>}
  {rows.length>0&&<><div className="opsList">{rows.map(r=><div key={r.sku}><b>{r.title} · {money(r.price)}</b><small>{r.sku} · {r.stock} in stock</small></div>)}</div>
  <button className="black" onClick={async()=>{if(await save('opsImport',{rows},'Products submitted for review')){set([]);file.current.value=''}}}>Submit {rows.length} for approval</button></>}
  <small>Items appear after approval. We send a low-stock alert at five units and when stock runs out.</small>
 </Section>
}
function Schedule({h={},save}){
 return <Section title="Store hours & closures" icon={Clock3}>
 <form className="stack" onSubmit={e=>{
   e.preventDefault();const f=new FormData(e.currentTarget)
   save('opsHours',{...Object.fromEntries(f),days:f.getAll('days'),scheduled:f.has('scheduled')},'Schedule saved')
 }}>
  <label>Estimated preparation time in minutes<input type="number" min="1" max="720" required name="prep" defaultValue={h.prep??''}/></label>
  <label className="check"><input name="scheduled" type="checkbox" defaultChecked={!!h.scheduled}/>Follow weekly hours in South African time</label>
  <div className="opsDays">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((name,i)=><label key={name} className="check"><input name="days" type="checkbox" value={i+1} defaultChecked={h.days?h.days.includes(i+1):i<5}/>{name}</label>)}</div>
  <div className="pair"><label>Open<input name="opens" type="time" defaultValue={h.opens?.slice(0,5)||'08:00'} required/></label><label>Close<input name="closes" type="time" defaultValue={h.closes?.slice(0,5)||'17:00'} required/></label></div>
  <b>Temporary closure</b><small>Both dates are inclusive. Clear both to remove a closure. Switching your store offline always takes priority.</small>
  <div className="pair"><label>First closed day<input name="holiday" type="date" defaultValue={h.holiday||''}/></label><label>Last closed day<input name="until" type="date" defaultValue={h.until_day||''}/></label></div>
  <button className="black">Save schedule</button>
 </form></Section>
}
function Expiry({people=[],owner,entries,save}){
 const [edit,set]=useState(null)
 return <Section title="Document reminders" icon={Clock3} badge={entries.length}>
  <small>Set the next expiry for each document. Reminders run 30, 7 and 1 day before expiry and on the day. This does not change approval.</small>
  <div className="opsList">{entries.map(e=><div key={e.member+e.document}><button className="link" onClick={()=>set(e)}>Edit</button> {e.document} · {e.expires}<small>{e.name}</small></div>)}</div>
  <form className="stack" key={JSON.stringify(edit)} onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;if(await save('opsExpiry',Object.fromEntries(new FormData(form)),'Reminder saved')){form.reset();set(null)}}}>
  {owner&&<label>Partner<select name="member" required defaultValue={edit?.member||''}><option value="">Choose a partner</option>{people.filter(b=>['driver','vendor'].includes(b.role)&&!b.removed_at).map(b=><option key={b.id} value={b.id}>{b.shop||b.name} · {b.role}</option>)}</select></label>}
  <label>Document name<input name="document" required minLength={2} maxLength={60} defaultValue={edit?.document||''} readOnly={!!edit} placeholder="e.g. Trading permit"/></label>
  <label>Expiry date<input name="expires" type="date" required defaultValue={edit?.expires||''}/></label>
  <button className="black">Save reminder</button>{edit&&<button type="button" className="soft" onClick={()=>set(null)}>Cancel edit</button>}</form>
 </Section>
}
function Moderation({items,save,request}){
 const [check,set]=useState(null),[err,fail]=useState('')
 return <Section title="Product approvals" icon={PackageOpen} badge={items.length}>
  {!items.length&&<small>No items waiting for review.</small>}
  {err&&<p role="alert" className="error">{err}</p>}
  <div className="opsList">{items.map(p=><div key={p.id} className="stack">
   <div><small>{p.shop}</small><b>{p.title} {p.variant_option} · {money(p.price)}</b><p>{p.description}</p></div>
   {check?.id===p.id&&check.revision===p.revision?<>{!check.photo&&!check.other&&<small>No images supplied</small>}{[check.photo,check.other].filter(Boolean).map((src,i)=><img key={i} className="opsPhoto" alt="Product submitted for approval" src={src}/>)}
    <div className="row wrapRow">{['approved','rejected'].map(decision=><button key={decision} className={decision==='approved'?'black':'soft'} onClick={()=>save('opsModerate',{id:p.id,revision:p.revision,decision},'Product '+decision)}>{decision==='approved'?'Approve':'Reject'}</button>)}</div></>
    :<button className="soft" onClick={async()=>{try{fail('');set({...p,...await request('opsItem',{id:p.id})})}catch(e){fail(friendly(e))}}}>Review listing</button>}
  </div>)}</div>
 </Section>
}
function Staff({staff,save}){
 const [edit,set]=useState(null)
 return <Section title="Staff access" icon={ShieldCheck} badge={staff.length}>
  <p>Each staff member signs in with their own verified shopper account. Choose their permissions here. A change signs them out and takes effect on their next sign-in.</p>
  {staff.map(s=><div key={s.email}><b>{s.name}</b><small>{s.email} · {s.permissions.join(', ')}</small><button className="link" onClick={()=>set(s)}>Edit permissions</button></div>)}
  <form key={edit?.email||'new'} className="stack" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form),permissions=f.getAll('permissions'),email=f.get('email')
   if(!permissions.length&&!edit)return
   if(confirm((permissions.length?'Grant '+permissions.join(', ')+' to ':'Remove all staff access for ')+email+'?')&&await save('opsStaff',{email,permissions},'Access updated')){set(null);form.reset()}}}>
   <label>Verified email<input name="email" type="email" required defaultValue={edit?.email||''} readOnly={!!edit}/></label>
   {Object.entries({operations:'View order activity and reports',moderation:'Review product listings',support:'Read and respond to all support cases'}).map(([id,title])=><label className="check" key={id}><input name="permissions" type="checkbox" value={id} defaultChecked={edit?.permissions.includes(id)}/>{title}</label>)}
   {edit&&<small>Clear all permissions to revoke access.</small>}<button className="black">Save staff permissions</button>{edit&&<button className="soft" type="button" onClick={()=>set(null)}>Cancel edit</button>}
  </form>
 </Section>
}
function Summary({s,driver=false}){
 return <div className="opsNumbers">{[['Orders',s.orders],['Open',s.open],['Delivered',s.delivered],['Cancelled',s.cancelled],...(!driver&&s.sales!=null?[['Paid product sales',money(s.sales)]]:[]),['Mean time to delivery',s.minutes==null?'—':s.minutes+' min']].map(([label,n])=><div key={label}><small>{label}</small><strong>{n}</strong></div>)}</div>
}
function Reports({r,owner}){
 const [period,choose]=useState('day')
 const rows=(r.reports||[]).filter(a=>a.period===period)
 return <>
 <Section title="Live orders" badge={r.jobs.length} expanded>
  <small>Unaccepted orders escalate after 10 minutes. No automatic cancellations.</small>
  {!r.jobs.length&&<p>No active orders.</p>}
  <div className="opsList">{r.jobs.map(j=>{
   const elapsed=Math.max(0,Math.floor((Date.now()-Date.parse(j.created))/60000))
   return <div key={j.id}><b>{short(j.id)} · {j.shop}</b><small>{j.status} · {elapsed} min · {j.assigned?'Driver assigned':'No driver'}</small>
   {elapsed>=10&&j.status==='Placed'&&<span className="opsAlert">Acceptance overdue</span>}{j.incident&&<p className="opsAlert">{j.incident}</p>}</div>
  })}</div>
 </Section>
 <Section title="Operations reports">
  <div className="chips">{Object.entries({day:'Daily',week:'Weekly',month:'Monthly'}).map(([value,title])=><button className={value===period?'active':''} key={value} onClick={()=>choose(value)}>{title}</button>)}</div>
  <small>Completed periods in South African time, grouped by order date. Sales include delivered, paid products at the reporting cut-off.</small>
  {!rows.length&&<p>Reports appear after the first complete period.</p>}
  <div className="opsList">{rows.map(a=><div key={a.starts}><b>{a.starts} – {a.ends}</b><Summary s={a.stats}/></div>)}</div>
 </Section>
 <Section title="Partner performance">
  <small>Last 30 days · orders received and completed. Delivery time includes store preparation.</small>
  <div className="opsList">{['vendor','driver'].map(role=><div key={role}><h3>{role==='vendor'?'Vendors':'Drivers'}</h3>{r.partners.filter(p=>p.role===role).sort((a,b)=>b.stats.delivered-a.stats.delivered).map((p,i)=><div key={i}><b>{p.name}</b><Summary s={p.stats} driver={role==='driver'}/></div>)}</div>)}</div>
 </Section>
 <Section title="Website & support health" icon={ShieldCheck}>
  <div><b>Homepage · {r.health?r.health.status===200?'Responding':'Check needed':'Awaiting check'}</b><small>{date(r.health?.created)} · checks every five minutes</small></div>
  <div><b>{r.errors||0} error reports</b><small>Last 24 hours · no page content collected</small></div>
  <div><b>{r.overdue||0} overdue support cases</b><small>Average support score · {r.satisfaction?r.satisfaction+' / 5':'No ratings yet'}</small></div>
  {owner&&<div><b>Latest verified snapshot</b><small>{date(r.backup)} · encrypted in the same database. Covers product, order, support and operations records. Independent backups are still needed.</small></div>}
 </Section>
 </>
}

export function Business({data,switchTo,refresh,act,notify,onDeleted}){
 const {member:m,orders=[],people=[],products=[]}=data
 const owner=m.role==='owner',vendor=m.role==='vendor',driver=m.role==='driver'
 const [r,set]=useState(null),[error,fail]=useState(''),[status,say]=useState(''),[busy,wait]=useState(false)
 const seq=useRef(0),saving=useRef(false)
 const request=(name,p={})=>api(name,rolePayload(switchTo&&!owner?m.role:'',p))
 async function reload(){
  const id=++seq.current
  try{const next=await request('opsRead');if(id!==seq.current)return;set(next);fail('')}
  catch(e){if(id===seq.current)fail(friendly(e))}
 }
 useEffect(()=>{
  reload()
  const tick=()=>{if(!document.hidden&&!saving.current)reload()}
  const timer=setInterval(tick,30000)
  window.addEventListener('online',tick);document.addEventListener('visibilitychange',tick)
  return()=>{clearInterval(timer);seq.current++;window.removeEventListener('online',tick);document.removeEventListener('visibilitychange',tick)}
 },[m.id])
 async function save(name,p,message='Saved'){
  if(saving.current)return false
  saving.current=true;wait(true);say('');fail('')
  try{
   await request(name,p)
   say(message);notify(message)
   await reload()
   if(['opsImport','opsHours','opsModerate'].includes(name)){window.dispatchEvent(new Event('elm:catalog'));refresh().catch(()=>{})}
   return true
  }catch(e){fail(friendly(e));notify(friendly(e));return false}
  finally{saving.current=false;wait(false)}
 }
 const unread=r?.notices?.filter(n=>!n.seen).length||0
 return <div className="business stack" aria-busy={busy}>
 <div className="spread wrapRow"><small>{r?'Updates every 30 seconds':'Loading operations…'}</small><button aria-label="Refresh operations" className="soft" onClick={reload}><RefreshCw size={16}/>Refresh</button></div>
 {error&&<p className="error" role="alert">{error}</p>}
 {status&&<small role="status">{status}</small>}
 {r&&<>
 {r.stats&&<div><h3>{driver||vendor?'Last 30 days':'Last 24 hours'}</h3><Summary s={r.stats} driver={driver}/>{(driver||vendor)&&<small>Average customer rating · {r.rating?r.rating+' / 5':'No ratings yet'}</small>}</div>}
 <Section title="Notifications" icon={Bell} badge={unread} expanded={!!unread}>
  {unread>0&&<button className="link" onClick={()=>save('opsSeen',{},'Notifications marked as read')}>Mark my notifications as read</button>}
  {!r.notices?.length&&<p>You’re up to date.</p>}
  <div className="opsList">{r.notices?.map(n=><div key={n.key}><small>{date(n.created)}</small><b>{n.seen?'':'● '}{n.kind}</b><p>{n.message}</p></div>)}</div>
 </Section>
 {r.jobs&&<Reports {...{r,owner}}/>}
 {r.queue&&<Moderation items={r.queue} {...{save,request}}/>}
 {vendor&&m.state==='approved'&&<>
  <Schedule h={r.hours||{}} save={save}/>
  <Upload remaining={Math.max(0,60-products.length)} save={save}/>
  <Section title="Best sellers · 30 days">
    {!r.best?.length&&<small>No completed sales in this period.</small>}
    {r.best?.map((p,i)=><div key={i}><b>{i+1}. {p.title}</b><small>{p.qty} sold · {money(p.sales)}</small></div>)}
  </Section>
 </>}
 {(owner||driver||vendor)&&<Expiry {...{people,owner,save}} entries={r.expiry||[]}/>}
 {owner&&<>
  <Staff staff={r.staff||[]} save={save}/>
  <Section title="Account matches" icon={ShieldCheck} badge={r.duplicates?.length||0}>
   <p>Matching phone numbers or emails in the same role are flagged for review. Accounts remain separate.</p>
   {r.duplicates?.map((p,i)=><div key={i}><b>{p.name}</b><small>{p.role} · {p.ref}</small></div>)}
  </Section>
  <Section title="Admin activity" icon={ShieldCheck}>
    <small>Entries marked “Requested” record an attempt. Check the affected record to confirm the result.</small>
    {!r.audit?.length&&<p>No recent changes.</p>}
    <div className="opsList">{r.audit?.map((a,i)=><div key={i}><b>{a.name} · {a.action}</b><small>{date(a.created)} · {a.target}</small></div>)}</div>
  </Section>
 </>}
 {r.permissions?.includes('support')&&<Section title="Staff support desk" icon={MessagesSquare}><SupportCentre me={m} staff {...{act,notify,orders}}/></Section>}
 {m.role==='shopper'&&!m.guest_email&&!switchTo&&<Section title="Delete my account" icon={ShieldCheck}>
  <p>Deletion removes your profile details and ends your sessions. Order, support and transaction records may be retained for fulfilment, disputes and record keeping. This cannot be undone.</p>
  <form className="stack" onSubmit={async e=>{
   e.preventDefault();if(busy||!confirm('Permanently delete your shopper profile and sign out everywhere?'))return
   const f=new FormData(e.currentTarget);wait(true)
   try{await request('opsDelete',Object.fromEntries(f));onDeleted()}catch(e){notify(friendly(e));fail(friendly(e))}finally{wait(false)}
  }}>
   <label>Password<input type="password" name="password" autoComplete="current-password" required/></label>
   <label>Type DELETE to confirm<input name="confirm" pattern="DELETE" autoComplete="off" required/></label>
   <button className="outlineBtn" disabled={busy}>Delete my shopper profile</button>
  </form>
 </Section>}
 </>}
 </div>
}
export function Proximity({m,switchTo}){
 const [enabled,set]=useState(false),[message,say]=useState('')
 useEffect(()=>{
  if(!enabled||!m.active)return
  let cancelled=false,inFlight=false
  const report=()=>{if(document.hidden||inFlight)return
   inFlight=true
   navigator.geolocation.getCurrentPosition(async pos=>{
    if(cancelled)return
    try{
     await api('opsPresence',rolePayload(switchTo?'driver':'',{pin:{lat:+pos.coords.latitude.toFixed(5),lng:+pos.coords.longitude.toFixed(5)}}))
     if(!cancelled)say('Location updated at '+new Date().toLocaleTimeString('en-ZA'))
    }catch(e){if(!cancelled)say(friendly(e))}finally{inFlight=false}
   },()=>{if(!cancelled){say('Location unavailable. Allow location access or use open offers.');set(false)}inFlight=false},{maximumAge:30000,timeout:15000})
  }
  report();const t=setInterval(report,60000)
  document.addEventListener('visibilitychange',report)
  return()=>{cancelled=true;clearInterval(t);document.removeEventListener('visibilitychange',report);api('opsPresence',rolePayload(switchTo?'driver':'')).catch(()=>{})}
 },[enabled,m.active,m.id])
 if(!m.active)return null
 return <div className="note stack"><div className="row"><MapPin size={18}/><b>Nearby offers</b></div>
 <small>Share your position while this page is visible for priority offers near a pickup. Offers last two minutes. One active delivery at a time. Locations expire after five minutes.</small>
 <button className="soft" onClick={()=>{if(!navigator.geolocation)return say('This browser cannot share your location.');say('');set(!enabled)}}>{enabled?'Stop sharing location':'Enable nearby offers'}</button>
 {message&&<small role="status">{message}</small>}</div>
}
export function Evidence({o,role,switchTo}){
 const [proof,set]=useState(null),[busy,wait]=useState(false),[msg,say]=useState(''),[err,fail]=useState('')
 const request=(op,p)=>api(op,rolePayload(switchTo&&role!=='owner'?role:'',{id:o.id,...p}))
 async function send(op,p={}){
  if(busy)return
  wait(true);fail('');say('')
  try{
   if(op==='opsProof')p={photo:await resize(p.file,77000,900)}
   const r=await request(op,p)
   if(op==='opsIncident')say('Escalated to Mall Support · ELM-'+r.id.slice(0,13).toUpperCase()+'. Keep the goods safe and wait for instructions.')
   if(op==='opsProof')say('Photo saved. Confirm delivery separately.')
   if(op==='opsViewProof')set(r)
   else set(null)
  }catch(e){fail(friendly(e))}finally{wait(false)}
 }
 return <details className="note"><summary>Delivery evidence & assistance</summary><div className="stack">
 {role==='driver'&&o.status==='On the way'&&<>
  <small>Take a photo of the parcel only. Avoid faces, labels and private interiors. A photo does not complete delivery.</small>
  <label>Attach or replace delivery photo<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)send('opsProof',{file:f})}}/></label>
  <p>If safe, call the shopper. If there is no response, report the issue here. Keep the parcel secure and follow the owner’s instructions. Never mark a failed handover as delivered.</p>
  <form className="stack" onSubmit={e=>{e.preventDefault();send('opsIncident',{incident:new FormData(e.currentTarget).get('incident')})}}>
   <label>Delivery issue<select name="incident">{['Customer unavailable','Address not found','Running late','Unsafe delivery','Delivery failed'].map(s=><option key={s}>{s}</option>)}</select></label>
   <button className="black" disabled={busy}>Alert support & shopper</button>
  </form></>}
 <button type="button" className="soft" disabled={busy} onClick={()=>proof?set(null):send('opsViewProof')}>{proof?'Hide evidence':'View delivery record'}</button>
 {proof&&<div>{proof.photo&&<img className="opsPhoto" src={proof.photo} alt="Delivery parcel"/>}<p>{proof.incident}</p><small>{proof.updated?date(proof.updated):'No evidence on file.'}</small></div>}
 {msg&&<p role="status">{msg}</p>}{err&&<p className="error" role="alert">{err}</p>}
 </div></details>
}
