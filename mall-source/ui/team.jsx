import {deliveryLabel} from './dispatch.js'
import React,{useState as state} from 'react'
import {Search,ArrowLeft,Plus,Copy,ChevronRight,Store,Bike,Pause,Play,Trash2,Undo2,Mail,Download,Check,X,Send,LockKeyhole,UserRound} from 'lucide-react'
import {AreaFields} from './delivery.jsx'
import {cats,roles,money,friendly,short,api} from './data.js'
import {saDate,partnerRows,randToCents,awaitingReview,documentsFor} from './ledger.js'
import {DocumentReview} from './documents.jsx'
import {exportPartners} from './statements.js'

const options=list=>list.map(v=><option key={v}>{v}</option>)
const stateLabel=m=>m.statusLabel==='Approved'?(m.active?m.role==='driver'?'Online':'Open':m.role==='driver'?'Offline':'Closed'):m.statusLabel
export function Avatar({person:m}){
 const Icon=m.role==='vendor'?Store:Bike
 return m.logo?<img className="partnerPic" alt="" src={m.logo}/>:<span className="partnerPic"><Icon size={20}/></span>
}
export function InviteClaim({code,enter,close}){
 const [error,fail]=state(''),[busy,set]=state(false),[claimed,done]=state('')
 async function submit(e){
  e.preventDefault()
  const {email,password,again}=Object.fromEntries(new FormData(e.currentTarget))
  if(password!==again){fail('The passwords must match.');return}
  set(true);fail('')
  try{
   const r=await api('acceptInvite',{email:email.trim(),invite:code,password})
   done(r.role)
   history.replaceState(null,'','#'+r.role)
   await enter(await api('login',{role:r.role,email:email.trim(),password}))
  }catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <form className="stack pad" onSubmit={submit}>
 {claimed?<><h3>Your account is ready</h3><button type="button" className="black" onClick={()=>close(claimed)}>Sign in as {roles[claimed]}</button></>:<>
 <p>Enter the email your invitation was sent to and choose your own password.</p>
 <label>Email<input type="email" required name="email" autoComplete="username"/></label>
 <label>New password<input required minLength={10} maxLength={72} type="password" name="password" autoComplete="new-password" placeholder="At least 10 characters"/></label>
 <label>Repeat password<input required minLength={10} maxLength={72} type="password" name="again" autoComplete="new-password"/></label>
 <button className="black" disabled={busy}>{busy?'Setting up…':'Activate my account'}</button></>}
 {error&&<div className="error" role="alert">{error}</div>}
 </form>
}
function Invitation({invite,close,notify}){
 const url='https://e-lokishini.sgcnetwork.co.za/#invite='+invite
 return <section className="panel stack">
  <div className="row"><LockKeyhole/><h3>Private setup link</h3></div>
  <p>Share this link directly with the partner. It works once, expires in 48 hours and requires the email you entered. No message has been sent.</p>
  <input aria-label="Private setup link" className="clipInput" value={url} readOnly onFocus={e=>e.target.select()}/>
  <div className="row wrapRow"><button className="black" onClick={async()=>{try{await navigator.clipboard.writeText(url);notify('Link copied')}catch{notify('Select the link above and copy it.')}}}><Copy/>Copy link</button><button className="soft" onClick={close}>Done</button></div>
  <small>If you lose the link, you can create a new one from the profile.</small>
 </section>
}
function Enrol({role,area,act,created,back}){
 const vendor=role==='vendor'
 const [busy,set]=state(false),[err,fail]=state('')
 async function submit(e){
  e.preventDefault();if(busy)return
  set(true);fail('')
  try{created(await act('addPartner',{...Object.fromEntries(new FormData(e.currentTarget)),role}))}
  catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <form onSubmit={submit} className="panel stack formMax">
  <h3>Add {vendor?'vendor':'driver'}</h3>
  <p>{vendor?'Create a private setup link. The vendor sets a password and submits their identity, address, bank and applicable business documents for your review.':'Create a private setup link. The driver sets a password and submits an ID or passport and a driver’s licence for your review.'}</p>
  <div className="pair"><label>Full name<input required name="name" minLength={2} maxLength={70}/></label><label>Mobile number<input name="phone" required type="tel" maxLength={16} placeholder="082 123 4567"/></label></div>
  <label>Email<input name="email" type="email" required maxLength={160}/></label>
  <AreaFields area={area} service/>
  {vendor?<><div className="pair"><label>Store name<input name="shop" required minLength={2} maxLength={60}/></label><label>Category<select name="category">{options(cats)}</select></label></div>
    <label>Pickup address<input name="pickup" required minLength={5} maxLength={180}/></label></>:<label>Vehicle<select name="vehicle">{options(['Bicycle','Motorbike','Scooter','Car','Van'])}</select></label>}
  {err&&<div role="alert" className="error">{err}</div>}
  <div className="row wrapRow"><button disabled={busy} className="black"><Plus/>{busy?'Adding…':'Add '+role}</button><button type="button" className="soft" disabled={busy} onClick={back}>Cancel</button></div>
 </form>
}
export function CostEntry({o,act,notify}){
 const [open,edit]=state(false),[busy,set]=state(false),[err,fail]=state('')
 if(o.practice)return null
 async function save(e){
   e.preventDefault();set(true);fail('')
   const data=new FormData(e.currentTarget)
   try{await act('orderCost',{id:o.id,cost:randToCents(data.get('cost')),note:data.get('note')});edit(false);notify('Order costs updated')}
   catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <div className="costLine">
 <div className="spread wrapRow"><div><b>{short(o.id)} · {o.shop}</b><small>Delivered · {o.driverName||'Driver unavailable'}</small><small>{saDate(o.updated||o.created)} · Products {money(o.subtotal??o.total)} · Mall {money(o.company)}</small>
 {o.pricing_version===2&&<small>SGC Network {money(o.handling)} · Delivery {money(o.courier)} · Vendor {money(o.seller)} · Total {money(o.total)}</small>}
 {o.company_cost!=null&&<small>Costs {money(o.company_cost)} · Profit {money(o.company-o.company_cost)} {o.cost_note&&'· '+o.cost_note}</small>}</div>
 {!open&&<button className="soft" onClick={()=>edit(true)}>{o.company_cost==null?'Add costs':'Edit costs'}</button>}</div>
 {open&&<form onSubmit={save} className="stack">
 <div className="pair"><label>Mall costs (R)<input required type="number" min="0" max="1000000" step=".01" name="cost" defaultValue={o.company_cost==null?'':o.company_cost/100}/></label>
 <label>Note (optional)<input name="note" maxLength={140} defaultValue={o.cost_note||''} placeholder="e.g. payment fee"/></label></div>
 <small>Enter the full cost for this order once. Both the vendor and driver reports use the same amount. Enter 0 if there were no costs.</small>
 {err&&<div className="error" role="alert">{err}</div>}
 <div className="row"><button disabled={busy} className="black">Save costs</button><button type="button" className="soft" onClick={()=>edit(false)}>Cancel</button></div>
 </form>}
 </div>
}

export function Figures({items}){
 return <div className="figures">{items.map(([title,val,sub])=><div key={title}><small>{title}</small><strong>{val}</strong>{sub&&<small>{sub}</small>}</div>)}</div>
}
function Details({m,act,notify,invite,setInvite,switchTo}){
 const [busy,set]=state(false),[err,fail]=state(''),[info,show]=state(null),[fetching,read]=state(false)
 const vendor=m.role==='vendor',s=m.summary,docs=documentsFor(m)
 async function run(op,move){
  if(busy)return
  const prompts={removePartner:'Delete '+m.label+'? Sign-in and listing access will end. The profile and order history will remain under Deleted.',restorePartner:'Restore '+m.label+' as paused?',newInvite:'Create a new link for '+m.label+'? The previous link will expire.',review:({approved:'Approve or resume ',suspended:'Pause new work for ',declined:'Decline '})[move]+m.label+'?'}
  if(!confirm(prompts[op]))return
  set(true);fail('')
  try{
    const result=await act(op,{id:m.id,state:move})
    setInvite(result.invite||'');notify('Profile updated')
  }catch(e){fail(friendly(e))}finally{set(false)}
 }
 const button=(op,text,Icon,move,black=false)=><button disabled={busy} className={black?'black':'soft'} onClick={()=>run(op,move)}><Icon/>{text}</button>
 const fields=[['Contact',m.name],['Email',m.email],['Phone',m.phone],['Area',m.area],['Joined',saDate(m.created)],['Status',stateLabel(m)],
   ...(vendor?[['Category',m.category],['Pickup address',m.pickup],['Trading hours',m.hours],['About',m.about],['Products',m.available_count+' listed · '+m.product_count+' total']]:[['Vehicle',m.vehicle]]),['Partner ID',m.id]]
 return <div className="stack">
  {invite&&<Invitation {...{invite,notify}} close={()=>setInvite('')}/>}
  <section className="panel stack">
   <div className="row"><Avatar person={m}/><div className="fill"><h3>{m.label}</h3><small>{m.statusLabel} · {roles[m.role]}{m.managed?' · Owner profile':''}</small></div></div>
   <dl className="facts">{fields.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'Not provided'}</dd></div>)}</dl>
   {!m.removed_at&&!m.invited&&m.state!=='declined'&&<DocumentReview key={JSON.stringify(docs)} {...{m,act,notify}}/>}
   {m.managed?<button className="soft" onClick={()=>switchTo(m.role)}>Open my {m.role} dashboard</button>:<div className="row wrapRow">
    {m.removed_at?button('restorePartner','Restore',Undo2):<>
     {docs?.approved&&(m.state==='approved'?button('review','Pause',Pause,'suspended'):button('review',m.state==='suspended'?'Resume':'Approve',Play,'approved',true))}
     {m.state==='pending'&&!m.invited&&button('review','Decline',X,'declined')}
     {m.invited&&button('newInvite','New setup link',Mail)}
     {button('removePartner','Delete',Trash2)}
    </>}
   </div>}
   {m.invited&&!m.removed_at&&<small>Awaiting setup{m.invite_until?' · Link expires '+saDate(m.invite_until):''}. Only the invited partner can set their password.</small>}
   {err&&<div role="alert" className="error">{err}</div>}
  </section>
  <Figures items={[[vendor?'Product sales':'Shopper total',money(vendor?s.subtotal:s.sales),s.done.length+' delivered'],[vendor?'Vendor · 90%':'Delivery fees',money(vendor?s.seller:s.courier),s.open.length+' active'],['Mall · 10%',money(s.company),'Costs entered '+money(s.costs)],['Mall profit',s.profit==null?'Pending':money(s.profit),s.missing?s.missing+' missing costs':'After recorded costs']]}/>
  {vendor&&<section className="panel stack">
   <div className="spread wrapRow"><h3>Store & products</h3><button className="soft" disabled={fetching} onClick={async()=>{
    if(info)return show(null)
    read(true);try{show(await api('partnerInfo',{id:m.id}))}catch(e){notify(friendly(e))}finally{read(false)}
   }}>{fetching?'Loading…':info?'Hide catalogue':'View catalogue'}</button></div>
   {info&&<><div className="thumbs">{Object.entries(info.images).map(([k,v])=><img key={k} src={v} alt={k}/>)}</div>
   {info.products.map(p=><div key={p.id} className="line wrapRow">{[p.photo,p.alt_photo].filter(Boolean).map((src,i)=><img key={i} className="thumb" alt="" src={src}/>)}<div className="fill"><strong>{p.title}</strong><small>{[p.sku,p.unit_label,p.available?'Listed':'Hidden'].filter(Boolean).join(' · ')}</small><p>{p.description}</p></div><b>{money(p.price)}</b></div>)}
   {!info.products.length&&<p>No products yet.</p>}</>}
  </section>}
  <section className="panel stack"><h3>Order history</h3>
   {!m.history.length&&<p>No orders for this {m.role} yet.</p>}
   {m.history.map(o=>o.status==='Delivered'?<CostEntry key={o.id} {...{o,act,notify}}/>:<div key={o.id} className="spread"><span>{short(o.id)} · {saDate(o.created)} · {o.shop}</span><b>{deliveryLabel(o)}</b></div>)}
  </section>
 </div>
}

export function Directory({role,data,act,notify,switchTo,initial=''}){
 const [search,query]=state(''),[filter,choose]=state('Current'),[selected,select]=state(initial),[adding,start]=state(initial==='add'),[invite,setInvite]=state(''),[sort,orderBy]=state('Newest')
 const list=partnerRows(data.people,data.orders,role),vendor=role==='vendor'
 const rows=list.filter(m=>(filter==='Current'?!m.removed_at:filter===m.statusLabel)&&[m.label,m.name,m.email,m.phone,m.area,m.category,m.vehicle].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
 if(sort==='Largest commission')rows.sort((a,b)=>b.summary.company-a.summary.company)
 if(sort==='Highest profit')rows.sort((a,b)=>(b.summary.profit??-Infinity)-(a.summary.profit??-Infinity))
 if(sort==='Name')rows.sort((a,b)=>a.label.localeCompare(b.label))
 const m=list.find(x=>x.id===selected)
 const back=()=>{select('');start(false);setInvite('');window.scrollTo({top:0})}
 const created=r=>{select(r.id);setInvite(r.invite);start(false);choose('Current');query('')}
 if(adding||m||invite)return <div className="stack">
 <button className="roleLink" onClick={back}><ArrowLeft/>All {role}s</button>
 {adding?<Enrol area={data.member.area} {...{act,role,back,created}}/>:m?<Details key={m.id} {...{act,notify,m,invite,setInvite,switchTo}}/>:<Invitation {...{invite,notify}} close={back}/>}</div>
 const active=list.filter(x=>!x.removed_at)
 return <div className="stack">
  <div className="spread wrapRow"><div><h3>{active.length} {role}{active.length!==1?'s':''}</h3><small>{active.filter(awaitingReview).length} pending review · {active.filter(x=>x.state==='suspended').length} paused</small></div>
  <div className="row wrapRow">{rows.length>0&&<button className="outlineBtn" onClick={()=>exportPartners(rows,role)}><Download size={17}/>CSV</button>}<button className="black" onClick={()=>start(true)}><Plus/>Add {role}</button></div></div>
  <div className="panel noPad">
   <div className="rosterFilters">
    <div className="search"><Search size={18}/><input type="search" aria-label={'Search '+role+'s'} placeholder="Search name, area, email or phone" value={search} onChange={e=>query(e.target.value)}/></div>
    <select aria-label="Profile status" value={filter} onChange={e=>choose(e.target.value)}>{options(['Current','Pending','Approved','Invited','Paused','Declined','Deleted'])}</select>
    <select aria-label="Sort by" value={sort} onChange={e=>orderBy(e.target.value)}>{options(['Newest','Name','Largest commission','Highest profit'])}</select>
   </div>
   <div className="rosterHeader"><span>{vendor?'Store':'Driver'}</span><span>Status</span><span>Delivered</span><span>{vendor?'Sales':'Driver share'}</span><span>Mall 10%</span><span>Profit</span><span/></div>
   {rows.map(p=><button className="rosterRow" key={p.id} onClick={()=>{select(p.id);window.scrollTo({top:0})}}>
    <span className="row"><Avatar person={p}/><span className="fill"><b>{p.label}</b><small>{p.area} · {p.category||p.vehicle}</small>
      {!p.invited&&!p.removed_at&&p.state!=='declined'&&<small>{documentsFor(p)?.approved?'Documents approved':awaitingReview(p)?'Ready for review':documentsFor(p)?.returned?'New photos requested':'Waiting for documents'}</small>}
    </span></span>
    <span><span className="pill">{p.statusLabel==='Approved'?stateLabel(p):p.statusLabel}</span></span><span data-label="Delivered">{p.summary.done.length}</span>
    <span data-label={vendor?'Sales':'Driver share'}>{money(vendor?p.summary.subtotal:p.summary.courier)}</span><span data-label="Mall 10%">{money(p.summary.company)}</span>
    <span data-label="Profit"><b>{p.summary.profit==null?'Pending':money(p.summary.profit)}</b></span><ChevronRight size={19}/>
   </button>)}
   {!rows.length&&<div className="empty">{vendor?<Store/>:<Bike/>}<h3>{active.length||filter!=='Current'||search?'No matches':'No '+role+'s yet'}</h3><p>{active.length||filter!=='Current'||search?'Change your search or status filter.':'Add a '+role+' or review applications here.'}</p></div>}
  </div>
  <small>Only delivered mall orders count. Mall profit is the 10% commission on products less recorded costs. SGC Network handling fees are separate. Pending means an order still needs costs entered. Vendor and driver reports group the same orders.</small>
 </div>
}
