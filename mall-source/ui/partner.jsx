import {Evidence} from './business.jsx'
import {ReviewOrder,DriverTracking,ReleaseDriver} from './operations.jsx'
import {BuyerPayments,paymentLabel} from './payments.jsx'
import {prettyDistance} from './pricing.js'
import {PinLink} from './pins.jsx'
import {deliveryLabel,deliveryStage,driverAction,offered,delivering} from './dispatch.js'
import {NextRole,PrivateBadge} from './owner.jsx'
import React,{useState as state,useRef as ref} from 'react'
import {Store,Eye,EyeOff,ShieldCheck,UserRound,Clock,MapPin,Package,ShoppingBag,Check,CheckCircle2,RefreshCw,ClipboardList,Plus,ChevronDown,ReceiptText,FileImage,Wallet,Bike,Lock,Download,HandCoins,Power,ChevronRight} from 'lucide-react'
import {AreaFields} from './delivery.jsx'
import {fullArea} from './delivery.js'
import {cats,roles,explain,money,status,active,short,session,api,friendly,ownerAuthBegin,ownerAuthEnroll,ownerAuthFinish} from './data.js'
function Options({items}){return items.map(x=><option key={x} value={x}>{x}</option>)}
function Failure({msg}){return msg?<div className="error" role="alert">{msg}</div>:null}
export function Access({role,join:requestedJoin,joining,area,enter,me,signout,openRecovery}){
 const [busy,saving]=state(false),[err,fail]=state(''),[show,reveal]=state(false),[mfa,setMfa]=state(null)
 const owner=role==='owner',join=!owner&&requestedJoin
 async function submit(e){
  e.preventDefault();if(busy)return
  const values=Object.fromEntries(new FormData(e.currentTarget));fail('');saving(true)
  try{
    if(owner){setMfa(await ownerAuthBegin(values.email.trim(),values.password));return}
    const res=await api(join?'register':'login',{role,...values,email:values.email.trim()})
    await enter(res)
  }catch(e){fail(friendly(e))}finally{saving(false)}
 }
 if(owner&&mfa)return <div className="pad stack"><h3>{mfa.enrolled?'Authenticator verification':'Secure your owner account'}</h3>{!mfa.factor?<><p>Set up your authenticator before accessing the owner dashboard. Install an authenticator app on your phone, then scan the setup QR code.</p><button className="black" disabled={busy} onClick={async()=>{saving(true);fail('');try{setMfa(await ownerAuthEnroll(mfa))}catch(e){fail(friendly(e))}finally{saving(false)}}}>Set up authenticator</button></>:<form className="stack" onSubmit={async e=>{e.preventDefault();if(busy)return;const code=new FormData(e.currentTarget).get('code');saving(true);fail('');try{await enter(await ownerAuthFinish(mfa,code));setMfa(null)}catch(e){fail(friendly(e))}finally{saving(false)}}}>{mfa.setup&&<><p>Scan this code in your authenticator. Keep the setup key private.</p>{mfa.setup.qr_code?.startsWith('data:image/svg+xml')&&<img alt="Authenticator setup QR code" src={mfa.setup.qr_code} style={{width:220,maxWidth:'100%',alignSelf:'center',background:'#fff'}}/>}<details><summary>Manual setup key</summary><code style={{overflowWrap:'anywhere'}}>{mfa.setup.secret}</code></details></>}<label>Six-digit authenticator code<input name="code" required pattern="[0-9]{6}" inputMode="numeric" autoComplete="one-time-code" maxLength={6}/></label><button className="black" disabled={busy}>Verify and sign in</button></form>}{err&&<p className="error" role="alert">{err}</p>}<button className="link" disabled={busy} onClick={()=>{setMfa(null);fail('')}}>Back to sign in</button></div>
 if(me)return <div className="pad stack"><p>You’re signed in as {me.name} ({roles[me.role]}). Sign out to switch accounts.</p><button onClick={signout} className="black">Sign out</button></div>
 return <form className="pad stack" onSubmit={submit}>
 {!owner&&<div className="chips tabs">{[false,true].map(v=><button type="button" key={String(v)} className={join===v?'active':''} onClick={()=>{joining(v);fail('')}}>{v?'Create account':'Sign in'}</button>)}</div>}
 <p>{owner?'Use your SGC email and password to access all four views.':join&&role==='driver'?'Step 1 of 2. Create your account, then upload your ID or passport and your driver’s licence for owner approval.':join&&role==='vendor'?'Step 1 of 2. Add your store details, then submit an ID or passport, proof of address, a bank confirmation letter and any applicable certificates for owner approval.':explain[role]+'.'}</p>
 {join&&<><label>Full name<input name="name" autoComplete="name" minLength="2" maxLength="70" required placeholder="Your full name"/></label>
 <label>Mobile number<input name="phone" type="tel" autoComplete="tel" maxLength="16" required placeholder="082 123 4567"/></label>
 <AreaFields area={area} service={role!=='shopper'}/>
 {role==='vendor'&&<><div className="pair"><label>Store name<input required name="shop" minLength="2" maxLength="60"/></label><label>Category<select required name="category"><Options items={cats}/></select></label></div><label>Pickup address<input required name="pickup" minLength="5" maxLength="180" placeholder="Street number and street name"/></label><small>After approval, set the pickup pin under My store to appear in the mall. The mall takes 10% of product sales. You keep 90%.</small></>}
 {role==='driver'&&<label>Vehicle<select required name="vehicle"><Options items={['Bicycle','Motorbike','Scooter','Car','Van']}/></select></label>}
 </>}
 <label>{owner?'SGC email':'Email'}<input name="email" type="email" required autoComplete="username" placeholder="you@example.com" maxLength="160"/></label>
 <label>{owner?'SGC password':'Password'}<div className="pw"><input name="password" type={show?'text':'password'} autoComplete={join?'new-password':'current-password'} placeholder={join?'At least 10 characters':'Password'} minLength={join?10:1} maxLength={owner?250:72} required/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>reveal(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label>
 {join&&<small>Your profile is saved. {role==='vendor'?'Your shop and products appear after approval and pickup pin setup.':role==='driver'?'Your details are shared with the owner for review.':role==='shopper'?'The owner and your assigned driver can see your delivery address during a job.':''}</small>}
 <Failure msg={err}/><button className="black" disabled={busy}>{busy?'Please wait…':join?role==='shopper'?'Create shopper account':'Continue to documents':'Sign in as '+roles[role].toLowerCase()}</button>
 {!owner&&!join&&<button type="button" className="link" onClick={()=>openRecovery(role)}>Forgot password?</button>}
 </form>
}
export function Split({o}){
 const modern=o.pricing_version===2
 const labels=modern?{seller:'Vendor · 90%',company:'Mall · 10%',courier:'Driver · 100% delivery',handling:'SGC Network · 1.5%'}:
  {seller:'Vendor',company:'Mall',courier:'Driver',...(o.handling?{handling:'SGC Network'}:{})}
 return <div className="breakdown">{Object.entries(labels).map(([k,label])=><div key={k}><span>{label}</span><strong>{money(o[k])}</strong></div>)}</div>
}
function OrderPrices({o,driver,vendor}){
 const modern=o.pricing_version===2
 if(driver)return <>
  {modern&&<small>Straight-line distance · {prettyDistance(o.distance_m)}</small>}
  <div className="spread"><b>{modern?'Full delivery fee':'Driver earnings'}</b><b>{money(o.courier)}</b></div>
 </>
 return <>
  {modern&&<>
   <div className="spread"><span>Products</span><b>{money(o.subtotal)}</b></div>
   {vendor?<div className="spread"><span>Mall commission · 10%</span><span>−{money(o.company)}</span></div>:<>
    <div className="spread"><span>SGC Network handling · 1.5%</span><span>{money(o.handling)}</span></div>
    <div className="spread"><span>Delivery · {prettyDistance(o.distance_m)}</span><span>{money(o.courier)}</span></div>
   </>}
  </>}
  <div className="spread"><b>{vendor?modern?'Vendor · 90%':'Vendor earnings':o.paymode==='payfast'?'Order total':'Test order total'}</b><b>{money(vendor?o.seller:o.total)}</b></div>
 </>
}
export function Order({o,reorder,role,act,demo=false,notify,openPreview,switchTo}){
 const [busy,saving]=state(false),[err,fail]=state(''),[code,otp]=state(''),[expanded,show]=state(active(o))
 const s=o.status, vendor=role==='vendor',driver=role==='driver',shopper=role==='shopper',owner=role==='owner'
 const next=vendor?{Placed:['Accept order','Preparing'],Preparing:['Ready for pickup','Ready']}[s]:driver?driverAction(o):shopper&&s==='On the way'?['Confirm receipt','Delivered']:null
 const canCancel=active(o)&&(owner||((shopper||vendor)&&s==='Placed'))
 async function advance(move){
  if(busy)return
  if(move==='Cancelled'&&!confirm(o.paymode==='payfast'?'Cancel this paid order and request a full refund? The owner must process it through PayFast.':'Cancel this test order?'))return
  if(move==='Delivered'&&shopper&&!confirm('Confirm you received the order?'))return
  saving(true);fail('')
  try{await act('advance',{id:o.id,status:move,...(move==='Delivered'&&driver?{code}:{} )});notify('Order '+short(o.id)+' · '+(move==='Assigned'?delivering:move==='Ready'?'Ready for pickup':move))}catch(e){fail(friendly(e))}finally{saving(false)}
 }
 return <article className="order" id={'order-'+o.id}>
 <button className="row full textLeft" onClick={()=>show(!expanded)} aria-expanded={expanded}><div className="fill"><b>{o.shop}</b>{o.practice&&<PrivateBadge/>}<small>{short(o.id)} · {new Date(o.created).toLocaleString('en-ZA',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></div>{!active(o)&&<span className="badge">{s}</span>}<ChevronDown size={17}/></button>
 {o.paymode==='payfast'?<small>{driver&&offered(o)?'Paid order':'PayFast · '+(paymentLabel[o.paymentState]||'Paid')}</small>:!o.practice&&<small>Sample order · No charge</small>}
 {active(o)&&<div className="dispatchStatus"  aria-live="polite">
   <span className={'dispatchLabel '+(offered(o)?'awaiting':'claimed')}>{offered(o)?<Clock/>:<Bike/>}{deliveryLabel(o)}</span>
   <small>{deliveryStage(o)}</small>
 </div>}
 {expanded&&<><div className="divider"/>
 {s!=='Cancelled'&&<div className="progress">{status.map((t,i)=><span title={t==='Assigned'?'Driver accepted and store ready':t} key={t} className={i<=status.indexOf(s)?'done':''}/>)}</div>}
 <div className="row"><MapPin size={18}/><p>{(driver&&(offered(o)||!['Assigned','On the way'].includes(s)))||!o.address||vendor?fullArea(o.area):o.demo?o.address:o.address+', '+fullArea(o.area)}</p></div>
 {driver&&o.pickup&&!offered(o)&&active(o)&&<p>Pickup at {o.pickup}</p>}
 {driver&&active(o)&&(o.pickup_pin||o.dropoff_pin)&&<div className="row wrapRow"><PinLink point={o.pickup_pin}>Pickup map</PinLink><PinLink point={o.dropoff_pin}>Delivery map</PinLink></div>}
 {driver&&o.driver&&['Placed','Preparing'].includes(s)&&<p>Delivery accepted. Wait for the store to mark it ready before pickup.</p>}
 {driver&&o.phone&&<p>Shopper · <a href={'tel:'+o.phone}>{o.phone}</a></p>}
 {!driver&&o.driverName&&<p>Driver · {o.driverName}</p>}
 {!driver&&o.items.map((p,i)=><div key={i} className="spread"><span>{p.qty} × {p.title}</span><span>{money(p.price*p.qty)}</span></div>)}
 <OrderPrices {...{o,driver,vendor}}/>
 {owner&&s!=='Cancelled'&&<Split o={o}/>}
 {shopper&&active(o)&&o.code&&<div className="note">Delivery code <b className="code">{o.code}</b><br/>Share it with the driver only when you receive your order.</div>}
 {driver&&s==='On the way'&&<label>Delivery code<input inputMode="numeric" placeholder={demo?'Sample code '+o.code:'Ask the shopper for their code'} maxLength="5" value={code} onChange={e=>otp(e.target.value)}/></label>}
 {!demo&&!o.practice&&s==='On the way'&&(driver||shopper||owner)&&<DriverTracking {...{o,role,switchTo}}/>}
 {!demo&&!o.practice&&o.driver&&(driver||owner)&&['Placed','Preparing','Assigned'].includes(s)&&<ReleaseDriver {...{o,act,notify}}/>}
 {!demo&&!o.practice&&['On the way','Delivered'].includes(s)&&(driver||shopper||owner)&&<Evidence {...{o,role,switchTo}}/>}
 {!demo&&!o.practice&&shopper&&s==='Delivered'&&reorder&&<button className="soft" onClick={()=>reorder(o)}>Order again</button>}
 {!demo&&!o.practice&&shopper&&s==='Delivered'&&o.paymode==='payfast'&&!o.reviewed&&<ReviewOrder {...{o,act,notify}}/>}
 <Failure msg={err}/>
 {(next||canCancel)&&<div className="row wrapRow">{next&&<button disabled={busy} className="black fill" onClick={()=>advance(next[1])}>{next[0]}</button>}{canCancel&&<button className="soft" disabled={busy} onClick={()=>advance('Cancelled')}>Cancel order</button>}</div>}
 {switchTo&&<NextRole role={role} order={o} switchTo={switchTo}/>}
 {shopper&&demo&&active(o)&&<>
   {['Placed','Preparing'].includes(s)&&<button className="soft" onClick={()=>openPreview('vendor',o.vendor)}>Try the vendor dashboard</button>}
   <button className="soft" onClick={()=>openPreview('driver',o.vendor)}>Try the driver dashboard</button>
 </>}
 </>}
 </article>
}
export function Orders({reorder,openRecovery,finance,paymentReturn,releaseCart,mock,orders,me,stale,act,demoAdvance,refresh,notify,account,openPreview,scrollToStores,switchTo}){
 const returned=finance?.receipts?.find(p=>p.ref===paymentReturn?.ref)
 const waiting=finance?.pending?.find(p=>p.ref===paymentReturn?.ref)
 const arr=[...orders].sort((a,b)=>new Date(b.created)-new Date(a.created))
 return <div className="pad stack"><div className="spread"><b>{me?'Orders and payments':'Your orders'}</b>{me&&<button onClick={()=>refresh().then(()=>notify('Orders refreshed')).catch(e=>notify(friendly(e)))} className="circle" aria-label="Refresh orders"><RefreshCw/></button>}</div>
 {paymentReturn&&<div className="notice" role="status">{returned?(returned.order?'PayFast · '+paymentLabel[returned.state]+' · '+short(returned.order):'Your payment needs a refund. See the details below.'):waiting?(paymentReturn.cancel?'You returned from PayFast without confirmation. Check the payment before trying again.':'Waiting for payment confirmation. This page updates automatically.'):'Check the latest payment status below. Contact the mall if you were charged and no order appears.'}</div>}
 <BuyerPayments {...{finance,act,releaseCart}}/>
 {stale&&<p role="alert">Reconnecting. Order updates may be delayed.</p>}
 
 {!arr.length&&!finance?.pending?.length&&<div className="empty"><ShoppingBag/><h3>No orders yet</h3><p>Once you check out, delivery updates appear here.</p><button className="black" onClick={scrollToStores}>Explore stores</button></div>}
 {arr.map(o=><Order key={o.id} reorder={reorder} role="shopper" o={o} act={act} {...{notify,switchTo}}/>)}
 {!me&&openRecovery&&<button className="soft" onClick={()=>openRecovery('guest')}>Recover a guest order</button>}
 {!me&&<button className="soft" onClick={()=>account('shopper')}>Sign in to view account orders</button>}</div>
}

