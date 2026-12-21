import {OwnerTools,NextRole,PrivateBadge} from './owner.jsx'
import {downloadStatement} from './statements.js'
import React,{useState as state,useRef as ref} from 'react'
import {Store,Eye,EyeOff,ShieldCheck,UserRound,Clock,MapPin,Package,ShoppingBag,Check,CheckCircle2,RefreshCw,ClipboardList,Plus,ChevronDown,ReceiptText,FileImage,Wallet,Bike,Lock,Download,HandCoins,Power,ChevronRight} from 'lucide-react'
import {areas,cats,roles,explain,money,status,active,short,session,api,friendly} from './data.js'
function Options({items}){return items.map(x=><option key={x} value={x}>{x}</option>)}
function Failure({msg}){return msg?<div className="error" role="alert">{msg}</div>:null}
export function Access({role,join,joining,area,enter,me,signout}){
 const [busy,saving]=state(false),[err,fail]=state(''),[show,reveal]=state(false)
 const owner=role==='owner'
 async function submit(e){
  e.preventDefault();if(busy)return
  const values=Object.fromEntries(new FormData(e.currentTarget));fail('');saving(true)
  try{
    const res=await api(join?'register':'login',{role,...values,email:values.email.trim()})
    await enter(res)
  }catch(e){
    if(owner&&!join&&e.message==='Activate the owner account first.'){joining(true);fail('One last step. Add your details to activate all four views.')}
    else fail(friendly(e))
  }finally{saving(false)}
 }
 if(me)return <div className="pad stack"><p>You’re signed in as {me.name} ({roles[me.role]}). Sign out to switch accounts.</p><button onClick={signout} className="black">Sign out</button></div>
 return <form className="pad stack" onSubmit={submit}>
 <div className="chips tabs">{[false,true].map(v=><button type="button" key={String(v)} className={join===v?'active':''} onClick={()=>{joining(v);fail('')}}>{v?owner?'Activate owner':'Create account':'Sign in'}</button>)}</div>
 <p>{owner?'Use your verified SGC login for Owner, Shopper, Vendor and Driver. Choose Activate owner on your first visit.':join&&['driver','vendor'].includes(role)?'The mall owner reviews your application before you can '+(role==='vendor'?'sell.':'accept jobs.'):explain[role]+'.'}</p>
 {join&&<><label>Full name<input name="name" autoComplete="name" minLength="2" maxLength="70" required placeholder="Your full name"/></label>
 <div className="pair"><label>Mobile number<input name="phone" type="tel" autoComplete="tel" maxLength="16" required placeholder="082 123 4567"/></label><label>{role==='driver'?'Delivery area':role==='vendor'?'Store area':'Area'}<select name="area" defaultValue={area}><Options items={areas}/></select></label></div>
 {role==='vendor'&&<><div className="pair"><label>Store name<input required name="shop" minLength="2" maxLength="60"/></label><label>Category<select required name="category"><Options items={cats}/></select></label></div><label>Pickup address<input required name="pickup" minLength="5" maxLength="180" placeholder="Street number and street name"/></label></>}
 {role==='driver'&&<label>Vehicle<select required name="vehicle"><Options items={['Bicycle','Motorbike','Scooter','Car','Van']}/></select></label>}
 </>}
 <label>{owner?'SGC email':'Email'}<input name="email" type="email" required autoComplete="username" placeholder="you@example.com" maxLength="160"/></label>
 <label>{owner?'SGC password':'Password'}<div className="pw"><input name="password" type={show?'text':'password'} autoComplete={join&&!owner?'new-password':'current-password'} placeholder={join&&!owner?'At least 10 characters':'Password'} minLength={join&&!owner?10:1} maxLength={owner?250:72} required/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>reveal(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label>
 {join&&<small>Test marketplace. Your profile is saved. {role==='vendor'?'Your shop and products become visible in your area once approved.':role==='driver'?'Your details are shared with the owner for review.':role==='shopper'?'Only an assigned driver sees your delivery details during a job.':''}</small>}
 <Failure msg={err}/><button className="black" disabled={busy}>{busy?'Please wait…':join?owner?'Activate dashboard':role==='shopper'?'Create shopper account':'Submit application':'Sign in as '+roles[role].toLowerCase()}</button>
 </form>
}
const priceLabel={seller:'Vendor · 88%',company:'Company · 7%',courier:'Driver · 5%'}
function Split({o}){
 return <div className="breakdown">{['seller','company','courier'].map(k=><div key={k}><span>{priceLabel[k]}</span><strong>{money(o[k])}</strong></div>)}</div>
}
function Order({o,role,act,demo=false,notify,openPreview,switchTo}){
 const [busy,saving]=state(false),[err,fail]=state(''),[code,otp]=state(''),[expanded,show]=state(active(o))
 const s=o.status, vendor=role==='vendor',driver=role==='driver',shopper=role==='shopper',owner=role==='owner'
 const next=vendor?{Placed:['Accept order','Preparing'],Preparing:['Ready for pickup','Ready']}[s]:driver?{Ready:['Accept delivery','Assigned'],Assigned:['Confirm pickup','On the way'],'On the way':['Complete delivery','Delivered']}[s]:shopper&&s==='On the way'?['Confirm receipt','Delivered']:null
 const canCancel=active(o)&&(owner||((shopper||vendor)&&s==='Placed'))
 async function advance(move){
  if(busy)return
  if(move==='Cancelled'&&!confirm('Cancel this test order?'))return
  if(move==='Delivered'&&shopper&&!confirm('Confirm you received the order?'))return
  saving(true);fail('')
  try{await act('advance',{id:o.id,status:move,...(move==='Delivered'&&driver?{code}:{} )});notify('Order '+short(o.id)+' · '+move)}catch(e){fail(friendly(e))}finally{saving(false)}
 }
 return <article className="order">
 <button className="row full textLeft" onClick={()=>show(!expanded)} aria-expanded={expanded}><div className="fill"><b>{o.shop}</b>{o.practice&&<PrivateBadge/>}<small>{short(o.id)} · {new Date(o.created).toLocaleString('en-ZA',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></div><span className="badge">{s}</span><ChevronDown size={17}/></button>
 {expanded&&<><div className="divider"/>
 {s!=='Cancelled'&&<div className="progress">{status.map((t,i)=><span title={t} key={t} className={i<=status.indexOf(s)?'done':''}/>)}</div>}
 <div className="row"><MapPin size={18}/><p>{driver&&s==='Ready'?o.area:(o.address||o.area)}{o.address&&!o.demo?', '+o.area:''}</p></div>
 {driver&&o.pickup&&s!=='Ready'&&<p>Pickup at {o.pickup}</p>}
 {driver&&o.phone&&<p>Shopper · <a href={'tel:'+o.phone}>{o.phone}</a></p>}
 {!driver&&o.driverName&&<p>Driver · {o.driverName}</p>}
 {!driver&&o.items.map((p,i)=><div key={i} className="spread"><span>{p.qty} × {p.title}</span><span>{money(p.price*p.qty)}</span></div>)}
 <div className="spread"><b>{driver?'Driver share · 5%':vendor?'Vendor share · 88%':'Test order total'}</b><b>{money(driver?o.courier:vendor?o.seller:o.total)}</b></div>
 {owner&&s!=='Cancelled'&&<Split o={o}/>}
 {shopper&&active(o)&&o.code&&<div className="note">Delivery code <b className="code">{o.code}</b><br/>Share it with the driver only when you receive your order.</div>}
 {driver&&s==='On the way'&&<label>Delivery code<input inputMode="numeric" placeholder={demo?'Sample code '+o.code:'Ask the shopper for their code'} maxLength="5" value={code} onChange={e=>otp(e.target.value)}/></label>}
 <Failure msg={err}/>
 {(next||canCancel)&&<div className="row wrapRow">{next&&<button disabled={busy} className="black fill" onClick={()=>advance(next[1])}>{next[0]}</button>}{canCancel&&<button className="soft" disabled={busy} onClick={()=>advance('Cancelled')}>Cancel order</button>}</div>}
 {switchTo&&<NextRole role={role} order={o} switchTo={switchTo}/>}
 {shopper&&demo&&active(o)&&<button className="soft" onClick={()=>openPreview(['Placed','Preparing'].includes(s)?'vendor':'driver',o.vendor)}>Try the {['Placed','Preparing'].includes(s)?'vendor':'driver'} dashboard</button>}
 </>}
 </article>
}
export function Orders({mock,orders,me,act,demoAdvance,refresh,notify,account,openPreview,scrollToStores,switchTo}){
 const arr=[...orders,...mock].sort((a,b)=>new Date(b.created)-new Date(a.created))
 return <div className="pad stack"><div className="spread"><p>Test orders · No money has moved.</p>{me&&<button onClick={()=>refresh().then(()=>notify('Orders refreshed')).catch(e=>notify(friendly(e)))} className="circle" aria-label="Refresh orders"><RefreshCw/></button>}</div>
 {switchTo&&<button className="soft" onClick={()=>switchTo('shopper','store')}><Store/>Shop my store</button>}
 {!arr.length&&<div className="empty"><ShoppingBag/><h3>No orders yet</h3><p>Once you check out, delivery updates appear here.</p><button className="black" onClick={scrollToStores}>Explore stores</button></div>}
 {arr.map(o=><Order key={o.id} role="shopper" o={o} act={o.demo?demoAdvance:act} demo={o.demo} {...{openPreview,notify,switchTo}}/>)}
 {!me&&<button className="soft" onClick={()=>account('shopper')}>Sign in to view account orders</button>}</div>
}
async function thumbnail(file){
 if(!file.type.match(/^image\/(jpeg|png|webp)$/)||file.size>8e6)throw Error('Choose a JPG, PNG or WebP under 8 MB.')
 const img=await createImageBitmap(file)
 const size=Math.min(1,540/Math.max(img.width,img.height))
 const c=document.createElement('canvas');c.width=Math.ceil(img.width*size);c.height=Math.ceil(img.height*size)
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);img.close()
 for(const q of [.85,.70,.55,.4]){const url=c.toDataURL('image/webp',q);if(url.length<81000)return url}
 throw Error('Choose a simpler or smaller photo.')
}
function Stock({products,act,notify,demo}){
 const [edit,change]=state(null),[err,fail]=state(''),[busy,saving]=state(false)
 async function saveItem(e){
   e.preventDefault();const f=new FormData(e.currentTarget);const file=f.get('photo');saving(true);fail('')
   try{const img=file?.size?await thumbnail(file):edit.photo||null
    await act('saveProduct',{id:edit.id,title:f.get('title'),description:f.get('description'),price:Math.round(Number(f.get('price'))*100),photo:img})
    change(null);notify('Product saved')
   }catch(e){fail(friendly(e))}finally{saving(false)}
 }
 if(edit)return <form className="stack" onSubmit={saveItem}><label>Product name<input required name="title" maxLength="80" minLength="2" defaultValue={edit.title}/></label>
 <label>Price (R)<input name="price" type="number" min=".01" step=".01" required max="100000" defaultValue={edit.price?edit.price/100:''}/></label>
 <label>Description<input name="description" maxLength="180" defaultValue={edit.description}/></label>
 <label>Product photo<input name="photo" type="file" accept="image/jpeg,image/webp,image/png"/></label>
 <small>The newest available photo is also your storefront cover.</small><Failure msg={err}/>
 <div className="row"><button type="button" className="soft" onClick={()=>change(null)}>Cancel</button><button className="black fill" disabled={busy}>Save product</button></div></form>
 return <div>{!demo&&<button className="black" onClick={()=>change({})}><Plus/> Add product</button>}
 {products.map(p=><div className="line wrapRow" key={p.id}>{p.photo&&<img className="thumb" src={p.photo} alt=""/>}<div className="fill"><b>{p.title}</b><p>{money(p.price)} · {p.available?'In stock':'Hidden'}</p></div>
 {!demo&&<><button className="link" onClick={()=>change(p)}>Edit</button><button className="soft" onClick={()=>act('stock',{id:p.id}).catch(e=>notify(friendly(e)))}>{p.available?'Hide':'List'}</button></>}</div>)}</div>
}
function Applicants({people,act,notify}){
 const [view,set]=state('Pending')
 return <div className="stack"><div className="chips">{['Pending','Vendors','Drivers'].map(t=><button key={t} className={view===t?'active':''} onClick={()=>set(t)}>{t}</button>)}</div>
 {people.filter(m=>view==='Pending'?m.state==='pending':m.role===view.slice(0,-1).toLowerCase()).map(m=><div key={m.id} className="order"><div className="spread"><b>{m.shop||m.name}</b><span className="badge">{m.state}</span></div>
 <p>{roles[m.role]} · {m.vehicle||m.category} · {m.area}</p><p>{m.name} · {m.phone}<br/>{m.email}<br/>{m.pickup}</p>
 <div className="row">{(m.state==='approved'?['suspended']:m.state==='pending'?['approved','declined']:['approved']).map(move=><button className={move==='approved'?'black':'soft'} key={move} onClick={()=>{if(confirm('Set '+(m.shop||m.name)+' to '+move+'?'))act('review',{id:m.id,state:move}).then(()=>notify('Application updated')).catch(e=>notify(friendly(e)))}}>{{suspended:'Suspend',approved:'Approve',declined:'Decline'}[move]}</button>)}</div></div>)}
 {!people.some(m=>view==='Pending'?m.state==='pending':m.role===view.slice(0,-1).toLowerCase())&&<p className="note">No {view==='Pending'?'pending applications':view.toLowerCase()}.</p>}</div>
}
export function Dash({data,act,refresh,demo=false,notify,browse,orders,switchTo,focus}){
 const {member:m,orders:every,people,products}=data,role=m.role,driver=role==='driver',owner=role==='owner',vendor=role==='vendor'
 const privateCount=every.filter(o=>o.practice).length, mallCount=every.length-privateCount
 const [scope,setScope]=state(focus==='private'||focus==='commissions'?'private':'auto')
 const privateOnly=Boolean(switchTo&&privateCount&&(scope==='private'||(scope==='auto'&&!mallCount)))
 const all=switchTo?every.filter(o=>!!o.practice===privateOnly):every
 const [tab,pick]=state(['commissions','mallEarnings'].includes(focus)?2:0),[busy,saving]=state(false)
 const tabs=owner?['Orders','Partners','Commissions']:vendor?['Orders','Products','Earnings']:['Deliveries','History','Earnings']
 const done=all.filter(x=>x.status==='Delivered'),ongoing=all.filter(active),sum=k=>done.reduce((n,o)=>n+o[k],0)
 const agg={total:sum('total'),company:sum('company'),seller:sum('seller'),courier:sum('courier')}
 const balance=owner?agg.company:driver?agg.courier:agg.seller
 const pending=people.filter(m=>m.state==='pending').length
 const list=driver?(tab===0?ongoing:done):[...ongoing,...all.filter(x=>!active(x))]
 const sync=async()=>{saving(true);try{await refresh();notify('Dashboard refreshed')}catch(e){notify(friendly(e))}finally{saving(false)}}
 if(m.state!=='approved')return <div className="pad stack"><div className="notice"><Clock/><div><h3>Application {m.state}</h3><p>{m.state==='pending'?'Your details have been sent to the mall owner for review.':'Your account is currently unavailable. Contact the mall owner.'}</p></div></div><p>{m.shop||m.name} · {m.area}</p><button disabled={busy} onClick={sync} className="soft">Check status</button></div>
 return <div className="pad stack">
 <div className="spread"><div><h3>{(vendor&&m.shop)||(owner?'E-LOKISHINI MALL':m.name)}</h3><small>{owner?'Owner':m.area} · Test transactions</small></div>
 {!demo&&<button className="circle" aria-label="Refresh" disabled={busy} onClick={sync}><RefreshCw/></button>}</div>
 {switchTo&&<OwnerTools member={m} store={data.ownStore} {...{switchTo,act,notify}}/>}
 {!owner&&!demo&&<button className={'soft '+(m.active?'on':'')} onClick={()=>act('availability').catch(e=>notify(friendly(e)))}><Power/>{vendor?m.active?'Store open · Pause orders':'Store paused · Open store':m.active?'Online · Go offline':'Offline · Go online'}</button>}
 {!!switchTo&&privateCount>0&&<div className="scopeChoice" role="group" aria-label="Order totals">
   <button aria-pressed={!privateOnly} onClick={()=>setScope('mall')}>Mall orders ({mallCount})</button>
   <button aria-pressed={privateOnly} onClick={()=>setScope('private')}>My tests ({privateCount})</button>
 </div>}
 <div className="metrics"><div><small>{driver?'Open jobs':'Active orders'}</small><strong>{ongoing.length}</strong></div><div><small>Delivered</small><strong>{done.length}</strong></div><div><small>{owner?'Company · 7%':driver?'Driver · 5%':'Vendor · 88%'}</small><strong>{money(balance)}</strong></div></div>
 <div className="chips tabs">{tabs.map((t,i)=><button key={t} onClick={()=>pick(i)} className={tab===i?'active':''}>{t}{owner&&i===1&&pending?' ('+pending+')':''}</button>)}</div>
 {tab===2?<><p>{privateOnly?'Private tests are separate from mall commissions. ':''}Only delivered orders count. These test amounts are before payment fees. No payouts have been sent.</p>
 {owner?<><div className="spread"><strong>Completed sales</strong><h3>{money(agg.total)}</h3></div><Split o={agg}/></>:<div className="notice"><Wallet/><strong>{money(balance)} from {done.length} deliveries</strong></div>}
 {done.length>0&&<button className="soft" onClick={()=>downloadStatement(done,role)}><Download/>Download test statement (CSV)</button>}{done.map(o=><div key={o.id} className="spread"><span className="fill">{short(o.id)} · {o.shop}{owner&&o.driverName&&<small>{o.driverName} · {money(o.courier)} driver share</small>}</span><b>{money(owner?o.company:vendor?o.seller:o.courier)}</b></div>)}</>:tab===1&&!driver?owner?<Applicants {...{people,act,notify}}/>:<Stock {...{products,act,demo,notify}}/>:
 <>{!list.length&&<div className="notice"><Package/><p>{driver?tab===1?'No completed deliveries yet.':'No jobs available. Orders appear here when the vendor marks them ready.':demo?'Place a sample order from any store to try this dashboard.':'No orders yet.'}</p></div>}{list.map(o=><Order key={o.id} {...{o,role,act,notify,demo,switchTo}}/>)}</>}
 {switchTo&&driver&&tab===0&&ongoing.length===0&&<button className="soft" onClick={()=>switchTo(done.length?'owner':'vendor',privateOnly?(done.length?'commissions':'private'):(done.length?'mallEarnings':''))}>{done.length?'View owner commissions':'Open vendor orders'}<ChevronRight/></button>}
 {demo&&<div className="row wrapRow"><button className="soft fill" onClick={browse}>Shop samples</button><button className="soft fill" onClick={orders}>My orders</button></div>}
 </div>
}

