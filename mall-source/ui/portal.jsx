import {Business,Proximity} from './business.jsx'
import {PolicyCentre} from './policies.jsx'
import {SupportCentre,RiskMonitor,EmailVerification,LaunchSettings} from './operations.jsx'
import {Finance} from './payments.jsx'
import {DeviceAlerts,Offers} from './alerts.jsx'
import {DriverDocuments,VendorDocuments} from './documents.jsx'
import {offered} from './dispatch.js'
import React,{useState as state,useEffect as effect} from 'react'
import {ReceiptText as ReceiptIcon,LayoutDashboard,Store,Bike,Wallet,ClipboardList,Package,LogOut,ShoppingBag,ChevronRight,Power,RefreshCw,Download,ImagePlus,Settings2,Eye,Plus,Clock,UserRound,ArrowUpRight,Truck,ShieldCheck as ShieldIcon} from 'lucide-react'
import {DriverArea} from './delivery.jsx'
import {Order,Split} from './partner.jsx'
import {RoleBar,OwnerTools} from './owner.jsx'
import {Directory,Figures,CostEntry,Avatar} from './team.jsx'
import {Catalogue,StoreEditor,PreviewStore} from './merchant.jsx'
import {downloadStatement} from './statements.js'
import {roles,money,active,short,photo,friendly} from './data.js'
import {totals,partnerRows,saDate,awaitingReview} from './ledger.js'
import './portal.css'

const nav={
 owner:[['Overview',LayoutDashboard],['Vendors',Store],['Drivers',Bike],['Orders',ClipboardList],['Commissions',Wallet],['Payments',ReceiptIcon],['Support',ClipboardList],['Risk monitor',ShieldIcon],['Policies',ClipboardList],['Launch settings',Settings2]],
 vendor:[['Overview',LayoutDashboard],['Orders',ClipboardList],['Products',Package],['My store',Settings2],['Store preview',Eye],['Documents',ClipboardList],['Earnings',Wallet],['Support',ClipboardList]],
 driver:[['Deliveries',Truck],['History',ClipboardList],['Documents',ReceiptIcon],['Earnings',Wallet],['Support',ClipboardList]]
}
function Book({data,role,jump}){
 const rows=partnerRows(data.people,data.orders,role).filter(p=>!p.removed_at).sort((a,b)=>Number(awaitingReview(b))-Number(awaitingReview(a))||b.summary.company-a.summary.company)
 const title=roles[role]+'s'
 return <section className="panel book">
  <div className="spread"><h3>{title} <span className="num">{rows.length}</span></h3><button className="roleLink" onClick={()=>jump(title)}>Manage <ChevronRight/></button></div>
  {rows.slice(0,5).map(m=><button className="bookEntry" key={m.id} onClick={()=>jump(title,m.id)}><Avatar person={m}/><span className="fill"><b>{m.label}</b><small>{m.area} · {m.statusLabel}</small></span>
   <span><b>{money(m.summary.company)}</b><small>Commission</small></span><ChevronRight size={16}/></button>)}
  {!rows.length&&<div className="empty">{role==='vendor'?<Store/>:<Bike/>}<b>No {role}s yet</b><button className="outlineBtn" onClick={()=>jump(title,'add')}><Plus/>Add {role}</button></div>}
 </section>
}
function WorkSummary({role,data,s,privateOnly,jump,switchTo,act,notify,demo}){
 const m=data.member,owner=role==='owner',images=m.store_images||{}
 const pending=data.people.filter(awaitingReview).length
 return <>
 {owner?<><Figures items={[['Products sold',money(s.subtotal),s.done.length+' delivered'],[s.pricing_version===2?'Mall · 10%':'Mall commission',money(s.company),'Before costs'],privateOnly||demo?['Delivery fees',money(s.courier),'Test deliveries']:['Mall profit',s.profit==null?'Pending':money(s.profit),s.missing?s.missing+' orders need costs':'After entered costs'],['Open orders',s.open.length,pending+' applications']]}/>
 <div className="panel"><div className="spread wrapRow"><b>Shopper total</b><b>{money(s.sales)}</b></div><Split o={s}/></div>
 {!demo&&<div className="panelPair"><Book role="vendor" {...{data,jump}}/><Book role="driver" {...{data,jump}}/></div>}
 {switchTo&&<OwnerTools member={m} store={data.ownStore} {...{act,switchTo,notify}}/>}</>:<>
 <section className="storeHeader"><img src={images.cover||data.products.find(p=>p.available&&p.photo)?.photo||photo(m.category)} alt=""/>
 <div className="storeView"><div className="row">{images.logo&&<img src={images.logo} alt=""/>}<div className="fill"><h2>{m.shop}</h2><span>{[m.category,m.area,!demo&&(!switchTo||m.listed)&&!data.vendorDocs?.approved?'Pending verification':!demo&&(!switchTo||m.listed)&&!m.pickup_pin?'Pickup pin needed':m.active?'Open':'Closed'].filter(Boolean).join(' · ')}</span></div></div>
 {!demo&&<div className="row wrapRow"><button className="lightBtn" onClick={()=>jump('My store')}><Settings2 size={17}/>Store settings</button><button className="ghostWhite" onClick={()=>jump('Products','add')}><Plus size={18}/>Add product</button></div>}</div></section>
 <Figures items={[['Open orders',s.open.length],['Delivered',s.done.length],['Products listed',data.products.filter(p=>p.available&&p.stock_qty!==0&&(!p.moderation||p.moderation==='approved')).length],[s.pricing_version===2?'Vendor · 90%':'Vendor earnings',money(s.seller)]]}/>
 {!demo&&(!switchTo||m.listed)&&!m.pickup_pin&&<section className="panel spread wrapRow"><div className="fill"><b>Set your store pickup pin</b><small>Shoppers can order once your documents are approved, the pickup pin is saved and you have products available.</small></div><button className="outlineBtn" onClick={()=>jump('My store')}>Set pickup pin</button></section>}
 {switchTo&&<section className="panel spread wrapRow"><div className="fill"><b>{m.listed?data.vendorDocs?.approved&&m.pickup_pin?'Listed in the mall':'Listing pending':'Private store'}</b><small>{m.listed?data.vendorDocs?.approved&&m.pickup_pin?'Other shoppers can see listed products.':'Set a pickup pin and get your vendor documents approved to make this store public.':'Only you can see this store. Change visibility in My store.'}</small></div></section>}
 </>}
 <div className="spread"><h3>Open orders</h3><button className="roleLink" onClick={()=>jump('Orders')}>All orders <ChevronRight/></button></div>
 </>
}
function Results({role,s,act,notify,privateOnly,demo,settlements}){
 const owner=role==='owner',driver=role==='driver'
 const amount=owner?s.company:driver?s.courier:s.seller
 const heading=owner?(s.pricing_version===2?'Mall · 10%':'Mall commission'):driver?'Delivery fees':(s.pricing_version===2?'Vendor · 90%':'Vendor earnings')
 return <>
 <section className="panel stack">
  <div className="spread wrapRow"><div><small>{heading}</small>
  <h2>{money(amount)} from {s.done.length} {s.done.length===1?'delivery':'deliveries'}</h2></div>
  {!!s.done.length&&<button className="outlineBtn" onClick={()=>downloadStatement(s.done,role,settlements)}><Download/>{privateOnly||demo?'Download test statement (CSV)':'Download statement (CSV)'}</button>}</div>
  {owner&&<><div className="spread"><span>Products sold</span><b>{money(s.subtotal)}</b></div><div className="spread"><b>Shopper total</b><h3>{money(s.sales)}</h3></div><Split o={s}/></>}
  {!owner&&!driver&&<><div className="spread"><span>Product sales</span><b>{money(s.subtotal)}</b></div><div className="spread"><span>Mall commission</span><b>{money(s.company)}</b></div></>}
  {driver&&<small>You earn 100% of the delivery fee on each new order.</small>}
  {owner&&!privateOnly&&!demo&&<><div className="spread"><span>Recorded mall costs</span><b>{money(s.costs)}</b></div><div className="spread"><strong>Mall profit after costs</strong><b>{s.profit==null?'Pending':money(s.profit)}</b></div>
  {s.missing>0&&<small>Record costs for the remaining {s.missing} orders below to calculate profit.</small>}</>}
  <small>{privateOnly?'Private orders stay separate. ':''}{privateOnly||demo?'Test orders have no real payouts.':'Only delivered, paid orders count. Open refunds are held separately.'}</small>
 </section>
 <section className="panel stack"><h3>Delivered orders</h3>
 {!s.done.length&&<p>No completed deliveries yet.</p>}
 {s.done.map(o=>owner&&!demo&&!privateOnly?<CostEntry key={o.id} {...{o,act,notify}}/>:<div className="spread" key={o.id}><div className="fill"><b>{o.shop}</b><small>{short(o.id)} · {saDate(o.updated||o.created)}</small></div><strong>{money(owner?o.company:driver?o.courier:o.seller)}</strong></div>)}
 </section>
 </>
}

export function Workspace({data,act,refresh,notify,focus,switchTo,switching,home,signout,Logo,msg,stale,demo=false,previewTools,orders}){
 const {member:m,orders:every,products}=data,role=m.role,owner=role==='owner',driver=role==='driver',vendor=role==='vendor'
 const [page,choose]=state(['commissions','mallEarnings'].includes(focus)?'Commissions':focus==='private'&&!driver?'Orders':nav[role][0][0])
 const [startAt,initial]=state(''),[filter,change]=state('All'),[busy,set]=state(false)
 const [scope,setScope]=state(focus==='private'||focus==='commissions'?'private':'auto')
 const testCount=every.filter(o=>o.practice).length,mallCount=every.length-testCount
 const privateOnly=Boolean(switchTo&&testCount&&(scope==='private'||(scope==='auto'&&!mallCount)))
 const plain=every.filter(o=>!!o.practice===privateOnly),s=totals(plain)
 const managing=['Vendors','Drivers'].includes(page),bookRole=page==='Vendors'?'vendor':'driver'
 const paused=m.state==='suspended',limited=!['approved','suspended'].includes(m.state)
 const needsDocs=(vendor||driver)&&!demo&&(!switchTo||m.listed||data.vendorDocs||data.driverDocs)&&m.state!=='declined'
 const documentsDue=driver&&needsDocs&&!data.driverDocs?.approved
 const storePending=vendor&&needsDocs&&!data.vendorDocs?.approved
 const canRun=m.state==='approved'&&(!documentsDue||!!switchTo)
 const overview=page==='Overview',work=['Orders','Deliveries','History'].includes(page)
 const available=driver?s.open.filter(offered):[],claimed=driver?s.open.filter(o=>!offered(o)):[]
 const open=driver?[...claimed,...available]:s.open
 const list=overview?s.open.slice(0,4):page==='History'?s.done:driver?open:filter==='Active'?s.open:filter==='Delivered'?s.done:filter==='Cancelled'?plain.filter(o=>o.status==='Cancelled'):[...s.open,...plain.filter(o=>!active(o))]
 const jump=(p,start='')=>{choose(p);initial(start);change('All');window.scrollTo({top:0})}
 const showOffer=o=>{
   setScope(o.practice?'private':'mall')
   jump('Deliveries')
   requestAnimationFrame(()=>{
     const order=document.getElementById('order-'+o.id)
     if(!order)return
     const header=order.querySelector('[aria-expanded]')
     if(header?.getAttribute('aria-expanded')==='false')header.click()
     header?.focus({preventScroll:true})
     order.scrollIntoView({block:'center'})
   })
 }
 effect(()=>{window.scrollTo({top:0})},[role,focus])
 effect(()=>{if(paused)jump(driver?'Deliveries':'Orders')},[paused])
 async function run(op){
  if(busy)return
  set(true)
  try{if(op==='refresh'){await refresh();notify('Dashboard refreshed')}else await act('availability')}
  catch(e){notify(friendly(e))}finally{set(false)}
 }
 return <div className="workspace" data-role={role}>
 <div className="portalTop"><div className="portalWidth">
  <Logo go={home}/>
  {switchTo?<RoleBar role={role} switchTo={switchTo} disabled={switching}/>:<div className="portalRole"><b>{roles[role]} dashboard</b></div>}
  <div className="row"><button className="outlineBtn" onClick={home}><ShoppingBag/>Mall</button>
   {!demo&&<button className="circle" aria-label="Sign out" title="Sign out" onClick={signout}><LogOut/></button>}
  </div>
 </div></div>
 <div className="portalWidth pageFrame">
 <aside>
  <div className="personName">{owner?<span className="partnerPic"><LayoutDashboard size={19}/></span>:<Avatar person={{role,logo:m.store_images?.logo}}/>}<div className="fill"><b>{m.shop||m.name}</b><small>{roles[role]} dashboard</small></div></div>
  <nav aria-label="Dashboard sections">
   {(demo?nav[role]:[nav[role][0],['Operations',Clock],...nav[role].slice(1)]).filter(([p])=>p!=='Documents'||needsDocs).filter(([p])=>!vendor||!limited||p==='Overview'||p==='Documents'||p==='Support').filter(([p])=>!demo||!['Vendors','Drivers','My store','Payments'].includes(p)).filter(([p])=>!paused||p==='Deliveries'||p==='Orders'||p==='Documents'||p==='Support').map(([p,Icon])=>{
    const num=['Vendors','Drivers'].includes(p)?data.people.filter(row=>row.role===p.toLowerCase().slice(0,-1)&&awaitingReview(row)).length:p==='Orders'||p==='Deliveries'?s.open.length:0
    return <button key={p} aria-label={p} aria-current={p===page?'page':undefined} onClick={()=>jump(p)}><Icon size={19}/>{p}{num>0&&<span>{num}</span>}</button>})}
  </nav>
  <div className="sideHint"><span className="pill">{demo?'Sample preview':data.finance?.live?'PayFast enabled':'Payments paused'}</span><small>{demo?'No charges or real deliveries.':'Only confirmed payments create public orders.'}</small></div>
 </aside>
 <main className="portalBody stack">
  {previewTools}
  <div className="spread wrapRow">
   <div><small>{roles[role]} dashboard · {demo?'Preview':privateOnly&&page!=='Payments'?'Private test':data.finance?.live?'Live':'Payments paused'}</small><h1>{page}</h1></div>
   {!demo&&<div className="row wrapRow">
    {canRun&&!owner&&!storePending&&(!vendor||m.pickup_pin||switchTo&&!m.listed)&&<button disabled={busy} onClick={()=>run('availability')} className={m.active?'black':'outlineBtn'}><Power/>{vendor?m.active?'Store open · Pause':'Open store':m.active?'Online · Go offline':'Go online'}</button>}
    <button className="circle" aria-label="Refresh" disabled={busy} onClick={()=>run('refresh')}><RefreshCw/></button>
   </div>}
  </div>
  {stale&&<div className="notice" role="alert">Reconnecting. Order updates may be delayed.</div>}
  {driver&&canRun&&m.active&&<Offers orders={every} show={showOffer}/>}
  {vendor&&needsDocs&&(page==='Documents'||overview||(storePending&&(limited||page==='My store'||paused)))&&<VendorDocuments key={m.id+JSON.stringify(data.vendorDocs||{})+m.category} docs={data.vendorDocs} member={m} managed={!!switchTo} act={act} check={()=>run('refresh')}/>}
  {driver&&needsDocs&&(page==='Documents'||page==='Deliveries'||limited)&&<DriverDocuments key={m.id+JSON.stringify(data.driverDocs||{})} docs={data.driverDocs} member={m} managed={!!switchTo} act={act} check={()=>run('refresh')}/>}
  {!demo&&page==='Operations'&&<Business key={m.id} {...{data,switchTo,refresh,act,notify}}/>}
  {!demo&&page==='Support'&&<SupportCentre me={m} orders={every} {...{act,notify}}/>}
  {!demo&&owner&&page==='Policies'&&<PolicyCentre owner/>}
  {!demo&&owner&&page==='Risk monitor'&&<RiskMonitor act={act}/>}
  {!demo&&owner&&page==='Launch settings'&&<LaunchSettings act={act}/>}
  {!demo&&!owner&&<EmailVerification me={m} {...{refresh,notify}}/>}
  {limited?(!needsDocs&&<section className="panel stack"><div className="row"><Clock/><h3>Application {m.state}</h3></div><p>{m.state==='pending'?'Your application is with the mall owner for review.':'Contact the mall owner for help with your application.'}</p><button className="soft" onClick={()=>run('refresh')}>Check status</button></section>):<>
   {paused&&<div className="notice"><p>Paused by the mall owner. You can finish existing orders. New work is on hold.</p></div>}
   {switchTo&&testCount>0&&!managing&&!['Products','Store preview','My store','Payments'].includes(page)&&<div className="scopeChoice" role="group" aria-label="Order totals">
    <button aria-pressed={!privateOnly} onClick={()=>setScope('mall')}>Mall orders ({mallCount})</button>
    <button aria-pressed={privateOnly} onClick={()=>setScope('private')}>My tests ({testCount})</button>
   </div>}
   {overview&&owner&&!demo&&<section className="panel spread wrapRow"><div><b>{data.finance?.live?'PayFast hosted checkout enabled':'Customer payments paused'}</b><small>Manage payment settings, refunds and settlements.</small></div><button className="outlineBtn" onClick={()=>jump('Payments')}>Manage payments</button></section>}
   {!demo&&data.finance&&((page==='Payments'&&owner)||(page==='Earnings'&&!owner&&!privateOnly))&&<Finance finance={data.finance} {...{owner,act}}/>}
   {overview&&<WorkSummary {...{data,role,s,jump,switchTo,act,notify,privateOnly,demo}}/>}
   {managing&&!demo&&<Directory key={page+startAt} role={bookRole} initial={startAt} {...{data,act,notify,switchTo}}/>}
   {page==='My store'&&canRun&&!demo&&<StoreEditor m={m} docs={data.vendorDocs} managed={!!switchTo} {...{act,notify}}/>}
   {page==='Store preview'&&<PreviewStore {...{m,products}}/>}
   {page==='Products'&&canRun&&!demo&&<button className="soft" onClick={()=>jump('Operations')}>Bulk CSV upload & store hours</button>}
   {page==='Products'&&canRun&&<Catalogue key={startAt} creating={startAt==='add'} {...{products,act,notify,demo}}/>}
   {driver&&page==='Deliveries'&&<>
    {(!documentsDue||open.length>0||switchTo)&&<Figures items={[[m.active?'Available':'Offline',available.length],['In progress',claimed.length],['Delivery fees',money(s.courier)]]}/>}
   </>}
   {page==='Orders'&&<div className="chips">{['All','Active','Delivered','Cancelled'].map(x=><button className={x===filter?'active':''} key={x} onClick={()=>change(x)}>{x}</button>)}</div>}
   {(work||overview)&&(!documentsDue||page!=='Deliveries'||list.length>0||switchTo)&&<>{list.length?<div className="orderGrid">{list.map(o=><Order key={o.id} {...{o,role,act,notify,demo,switchTo}}/>)}</div>:<div className="panel empty"><Package/><b>{driver?page==='History'?'No completed deliveries yet':'No deliveries available':overview?'No open orders':'No matching orders'}</b><p>{driver?page==='History'?'Your completed deliveries will appear here.':m.active?'You’ll be alerted when a delivery is available.':'Go online to receive new delivery requests.':'Order updates will appear here.'}</p></div>}</>}
   {driver&&page==='Deliveries'&&!demo&&canRun&&<>
     {!documentsDue&&<Proximity {...{m,switchTo}}/>}
     <DeviceAlerts key={String(!!data.devicePush)} push={!!data.devicePush} member={m} managed={!!switchTo}/>
     <DriverArea {...{m,act,notify}}/>
     {switchTo&&<OwnerTools member={m} store={data.ownStore} {...{act,switchTo,notify}}/>}
   </>}
   {switchTo&&driver&&page==='Deliveries'&&!s.open.length&&<button className="soft" onClick={()=>switchTo(s.done.length?'owner':'vendor',privateOnly?(s.done.length?'commissions':'private'):(s.done.length?'mallEarnings':''))}>{s.done.length?'View owner commissions':'Open vendor orders'}<ChevronRight/></button>}
   {['Earnings','Commissions'].includes(page)&&<Results {...{role,s,act,notify,privateOnly,demo}} settlements={data.finance?.settlements}/>}
  </>}
  {demo&&<div className="row"><button className="soft" onClick={home}>Shop samples</button><button className="soft" onClick={orders}>My orders</button></div>}
 </main></div>
 {msg&&<div className="toast" role="status">{msg}</div>}
 </div>
}
