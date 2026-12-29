import {Business} from './business.jsx'
import {productMatch,rebuildCart} from './store-tools.js'
import {reportError} from './data.js'
import {PolicyCentre} from './policies.jsx'
import {HelpCentre,SupportCentre,Recovery,EmailVerification,VerifyEmailLink} from './operations.jsx'
import {categoryIcons} from './category-icons.js'
import {goPayfast} from './payments.jsx'
import {useOrderUpdates} from './alerts.jsx'
import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import {createRoot} from 'react-dom/client'
import {MapPin,Search,ChevronDown,ChevronLeft,ChevronRight,ShoppingBag,SlidersHorizontal,Heart,UserRound,Star,Clock3,Ellipsis,X,Check,Minus,Plus,Store,Truck,Package,ShoppingBasket,ReceiptText,Home,LayoutGrid,Bike,ShieldCheck,LogOut,Settings2,CheckCircle2,Eye,EyeOff,RefreshCw,Wallet,ClipboardList,ImagePlus,Clock,Smartphone,Menu,MapPinned,Banknote,ShoppingCart,Tag,BadgeCheck,CircleHelp,Share2,Download,PlusCircle,XCircle,Info,ChevronUp,Trash2,Compass,HandCoins,LocateFixed} from 'lucide-react'
import {Checkout,Fees} from './checkout.jsx'
import {DeliveryForm} from './delivery.jsx'
import {national,emptyAddress,fullArea,sameArea,covers,addressText,addressError} from './delivery.js'
import {cats,roles,explain,money,photo,status,active,short,tid,get,save,session,api,friendly} from './data.js'
import {RoleBar,PrivateBadge} from './owner.jsx'
import {rolePayload,withCover} from './data.js'
import './mall.css'
import {Access,Orders} from './partner.jsx'
import {Workspace} from './portal.jsx'
import {InviteClaim} from './team.jsx'
import {PublicDetails,ProductPictures} from './merchant.jsx'
const icons={shopper:ShoppingBag,vendor:Store,driver:Bike,owner:ShieldCheck}
let promptInstall
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e})
function Logo({go}){
return <button onClick={go} className="logo" aria-label="E-LOKISHINI MALL home"><svg viewBox="0 0 46 49" width="42" fill="currentColor" aria-hidden="true"><path d="M14 16V12a9 9 0 1 1 18 0v4" stroke="currentColor" fill="none" strokeWidth="3.5"/><path d="M6 13h34l3.5 29q.2 4-4 4h-33q-4.2 0-4-4Z"/><path d="M15 20h18l-1.3 4.4H19.8l-.7 2.8h10.5l-1 4H18l-.8 3h12.4l-1.1 4.3H10Z" fill="white"/></svg><span>E-LOKISHINI<span>MALL</span></span></button>}
function Modal({title,wide,back,close,children}){
 const dia=ref(null)
 effect(()=>{const el=dia.current;el.showModal();document.body.classList.add('locked');return()=>{document.body.classList.remove('locked');el.close()}},[])
 return <dialog ref={dia} className={wide?'wide':''} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dia.current)close()}}>
 <section><div className="bar">{back&&<button className="circle" aria-label="Back" onClick={back}><ChevronLeft/></button>}<h2>{title}</h2><button onClick={close} className="circle" aria-label="Close"><X/></button></div>
 {children}</section></dialog>
}
function Hero({browse,account}){
 const [i,set]=state(0),at=ref(null)
 const slides=[['Your kasi,','delivered.','Explore stores',browse],['Sell in','your kasi.','Join as a vendor',()=>account('vendor',true)],['Drive local.','Earn local.','Join as a driver',()=>account('driver',true)]]
 const [a,b,label,click]=slides[i]
 return <section className={'hero h'+i} aria-label="Mall highlights" onTouchStart={e=>at.current=e.touches[0].clientX} onTouchEnd={e=>{let dx=at.current-e.changedTouches[0].clientX;if(Math.abs(dx)>55)set((i+(dx>0?1:2))%3)}}>
 <div className="motion"/><div className="heroType" key={i}><h1>{a}<br/>{b}</h1><button className="lightBtn" onClick={click}>{label}</button></div>
 <div className="dots">{slides.map((s,j)=><button aria-label={"Slide "+(j+1)+", "+s[2]} aria-pressed={i===j} key={j} onClick={()=>set(j)}><span/></button>)}</div></section>
}
function Counter({qty,adjust}){
 return <div className="qty"><button aria-label="Remove one" onClick={()=>adjust(-1)}>{qty===1?<Trash2/>:<Minus/>}</button><strong>{qty}</strong><button disabled={qty>=30} aria-label="Add one" onClick={()=>adjust(1)}><Plus/></button></div>
}
function Empty({icon:Icon=ShoppingBag,title,detail,action,onClick}){
 return <div className="empty"><Icon size={40}/><h3>{title}</h3><p>{detail}</p>{action&&<button className="black" onClick={onClick}>{action}</button>}</div>
}
function ProductRow({product,qty,adjust,disabled}){
 return <div className="line"><ProductPictures p={product}/><div className="fill"><b>{product.title}</b>{product.unit&&<small>{product.unit}</small>}<p>{product.description}</p>{product.stock!=null&&product.stock<=5&&<small>Only {product.stock} left</small>}<strong>{money(product.price)}</strong></div>{qty?<Counter qty={qty} adjust={adjust}/>:<button disabled={disabled} className="circle add" aria-label={'Add '+product.title} onClick={()=>adjust(1)}><Plus/></button>}</div>
}
function ProductOptions({products,cart,store,adjust,disabled}){
 const groups=new Map()
 for(const p of products){const key=p.variantGroup?'group:'+p.variantGroup.toLowerCase():'item:'+p.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
 return <>{[...groups.entries()].map(([key,options])=><VariantRow key={key} {...{options,cart,store,adjust,disabled}}/>)}</>
}
function VariantRow({options,cart,store,adjust,disabled}){
 const [choice,select]=state(options[0].id)
 const product=options.find(p=>p.id===choice)||options[0],variant=product.variantGroup
 return <div>{variant&&<label className="stack"><b>{variant}</b><select aria-label={'Choose '+variant+' option'} value={product.id} onChange={e=>select(e.target.value)}>{options.map(p=><option key={p.id} value={p.id}>{p.variantOption} · {money(p.price)}</option>)}</select></label>}<ProductRow product={{...product,title:variant?product.variantOption:product.title}} qty={cart?.store.id===store.id&&cart.items.find(x=>x.id===product.id)?.qty} adjust={dx=>adjust(store,product,dx)} disabled={disabled}/></div>
}
function Filters({filter,apply}){
 const [draft,set]=state(filter)
 return <div className="pad stack"><b>Product price in rand</b><div className="pair"><label>Minimum price<input type="number" step="0.01" min="0" value={draft.min} placeholder="R0" onChange={e=>set({...draft,min:e.target.value})}/></label><label>Maximum price<input type="number" step="0.01" min="0" value={draft.max} placeholder="Any" onChange={e=>set({...draft,max:e.target.value})}/></label></div><b>Store preparation time</b><div className="chips">{[0,25,35,45].map(n=><button key={n} className={draft.time===n?'active':''} onClick={()=>set({...draft,time:n})}>{n?'Up to '+n+' min':'Any time'}</button>)}</div><b>Minimum rating</b><div className="chips">{[0,4.5,4.8,4.9].map(n=><button key={n} className={draft.rating===n?'active':''} onClick={()=>set({...draft,rating:n})}>{n?n+' +':'Any'}</button>)}</div><label className="check"><input type="checkbox" checked={draft.open} onChange={e=>set({...draft,open:e.target.checked})}/>Open now</label>
 <div className="row"><button className="soft" onClick={()=>apply(clearFilter)}>Reset</button><button className="black fill" disabled={!!(draft.max&&Number(draft.min)>Number(draft.max))||Number(draft.min)<0||Number(draft.max)<0} onClick={()=>apply(draft)}>Apply filters</button></div></div>
}
const clearFilter={time:0,rating:0,open:false,min:'',max:''},sortOpts=['Recommended','Quickest preparation','Highest rated','Lowest product price','Name A–Z']
function validCart(cart){return cart?.store&&Array.isArray(cart.items)&&cart.items.length&&(!cart.savedAt||cart.savedAt>Date.now()-7*86400000)&&!cart.store.demo&&!cart.store.own&&!String(cart.store.id).startsWith('sample-')?cart:null}
function GuestDetails({area,enter,signIn}){
 const [busy,saving]=state(false),[error,fail]=state('')
 async function submit(e){
  e.preventDefault();if(busy)return
  const details=Object.fromEntries(new FormData(e.currentTarget))
  saving(true);fail('')
  try{await enter(await api('guestStart',{...details,area}))}
  catch(err){fail(friendly(err))}finally{saving(false)}
 }
 return <form className="pad stack" onSubmit={submit}>
  <h3>Checkout as a guest</h3>
  <p>No account or password required. Enter your contact details for this order.</p>
  <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={70} required/></label>
  <label>Email address<input name="email" type="email" autoComplete="email" maxLength={160} required/></label>
  <label>South African mobile number<input name="phone" type="tel" autoComplete="tel" maxLength={16} placeholder="082 123 4567" required/></label>
  <small>Delivery updates and payment details are linked to this private guest session. Track your orders on this browser for up to 7 days; don't clear browser data or end the guest session until delivery is complete.</small>
  {error&&<div className="error" role="alert">{error}</div>}
  <button className="black" disabled={busy}>{busy?'Please wait…':'Continue to delivery and payment'}</button>
  <button type="button" className="soft" disabled={busy} onClick={signIn}>Already have an account? Sign in</button>
 </form>
}
function Mall(){
 const [area,setArea]=state(()=>get('area',national)),[term,query]=state(''),[category,select]=state('All'),[saved,favourite]=state(()=>get('saved',[])),[onlySaved,viewSaved]=state(false)
 const [sort,sortBy]=state(0),[filter,setFilter]=state(clearFilter),[localities,setLocalities]=state([]),[mod,modal]=state(''),[role,setRole]=state('shopper'),[join,joining]=state(false)
 const [data,setData]=state(null),[stores,real]=state([]),[offline,connection]=state(false),[picked,pick]=state(null),[cart,basket]=state(()=>validCart(get('cart',null))),[change,replace]=state(null),[dest,setDest]=state(emptyAddress),[busy,saving]=state(false)
 const [msg,toast]=state(''),[install,installTip]=state(false),[resume,pending]=state(false)
 const list=ref(),search=ref(),timer=ref(),lock=ref(false)
 const [invite,setInvite]=state(''),[recovery,setRecovery]=state(null),[recoveryRole,setRecoveryRole]=state('shopper'),[verifyToken,setVerifyToken]=state('')
 const [switching,changing]=state(false),[focus,setFocus]=state('')
 const view=ref(''),moving=ref(false),epoch=ref(0),refreshId=ref(0),catalogId=ref(0),savingCount=ref(0)
 const [returnCart,offerCart]=state(()=>!!validCart(get('cart',null)))
 const [live,setLive]=state(false),[paymentReturn,returning]=state(null)
 const me=data?.member, count=cart?.items.reduce((n,x)=>n+x.qty,0)||0,total=cart?.items.reduce((n,x)=>n+x.qty*x.price,0)||0
 const isOwner=me?.role==='owner'||data?.owner?.role==='owner'
 const actionRole=isOwner&&me.role!=='owner'?me.role:''
 const ownStore=actionRole==='shopper'&&data?.ownStore&&withCover(data.ownStore)
 const anywhere=area===national
 const belongs=s=>anywhere||covers(s.area,area)
 const publicStores=stores.filter(s=>s.id!==ownStore?.id&&!s.demo&&!s.own)
 const localStores=publicStores.filter(belongs)
 const otherAreas=!anywhere&&!localStores.length&&publicStores.length>0
 const all=otherAreas?publicStores:localStores
 const canOrder=s=>!!s&&s.active&&s.ready!==false&&s.products.length>0&&belongs(s)
 const currentStore=id=>all.find(s=>s.id===id)
 const filtering=!!(term.trim()||filter.min||filter.max)
 const matches=new Map(all.map(s=>[s.id,productMatch(s,term,filter)]))
 const cheap=s=>Math.min(...matches.get(s.id).products.map(p=>p.price),Infinity)
 const found=all.filter(s=>(!onlySaved||saved.includes(s.id))&&(category==='All'||s.cat===category)&&matches.get(s.id).show&&(!filter.rating||s.rating>=filter.rating)&&(!filter.time||s.prep&&s.prep<=filter.time)&&(!filter.open||s.active&&s.ready!==false&&s.products.length>0))
 if(sort)found.sort((a,b)=>[0,(a.prep??10000)-(b.prep??10000),(b.rating??0)-(a.rating??0),cheap(a)-cheap(b),a.name.localeCompare(b.name)][sort])
 const addresses=me?.role==='shopper'?data.orders.filter(o=>!o.practice&&o.address).map(o=>o.address):[]
 const nfilters=Object.values(filter).filter(Boolean).length
 const notify=s=>{toast(s);clearTimeout(timer.current);timer.current=setTimeout(()=>toast(''),4300)}
 const cartTo=x=>{offerCart(false);basket(x);save('cart',x&&!x.store.own?{...x,savedAt:Date.now()}:null)}
 const close=()=>{modal('');pending(false);installTip(false);if(/^#(owner|driver|vendor)$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)}
 const scrollToStores=()=>{close();setTimeout(()=>list.current?.scrollIntoView({behavior:'smooth',block:'start'}),50)}
 const reset=()=>{query('');select('All');setFilter(clearFilter);sortBy(0);viewSaved(false)}
 const home=()=>{close();reset();window.scrollTo({top:0,behavior:'smooth'})}
 const showSaved=()=>{const next=!onlySaved;reset();viewSaved(next);close();window.scrollTo({top:0,behavior:'smooth'})}
 const account=(r,register=false,checkout=false)=>{
   if(isOwner)return switchTo(r,checkout?'checkout':'')
   if(me&&me.role===r&&r!=='shopper')return modal('dashboard')
   pending(checkout);setRole(r);joining(r!=='owner'&&register);modal('access')
 }
 const accountMenu=()=>modal('account')
 const openRecovery=(r='shopper')=>{setRecovery(null);setRecoveryRole(r);modal('recovery')}
 const loadCatalog=async a=>{
   const seq=++catalogId.current
   try{
     let res=await api('catalog',{area:a,light:true})
     if(a!==national&&!res.stores.some(s=>covers(s.area,a)&&!s.demo&&!s.own))res=await api('catalog',{area:national,light:true})
     if(seq===catalogId.current){setLive(!!res.live);real(res.stores.map(withCover));setLocalities(res.areas||[]);connection(false)}
   }
   catch{if(seq===catalogId.current)connection(true)}
 }
 const refresh=async()=>{
   const key=session(),id=++refreshId.current
   if(!key||moving.current)return
   const r=await api('dashboard',rolePayload(view.current))
   if(key===session()&&id===refreshId.current&&!moving.current)setData(r)
   return r
 }
 const forget=()=>{
   ++epoch.current;++refreshId.current;view.current='';moving.current=false;changing(false)
   try{sessionStorage.removeItem('elm.alerts')}catch{}
   returning(null);session(null);setData(null);setDest(emptyAddress);pick(null);replace(null);cartTo(null);setFocus('')
 }
 effect(()=>{save('demoOrders',[]);const savedCart=validCart(get('cart',null));save('cart',savedCart?{...savedCart,savedAt:savedCart.savedAt||Date.now()}:null);save('saved',get('saved',[]).filter(id=>!String(id).startsWith('sample-')))},[])
 effect(()=>{
  const reload=()=>loadCatalog(area)
  const reconnect=()=>{reload();if(session())refresh().catch(()=>{})}
  const disconnected=()=>connection(true)
  const visible=()=>{if(!document.hidden)reload()}
  const schedule=setInterval(()=>{if(!document.hidden&&!moving.current&&!savingCount.current&&navigator.onLine&&!location.hash)reload()},180000)
  reload()
  window.addEventListener('online',reconnect)
  window.addEventListener('offline',disconnected)
  window.addEventListener('elm:catalog',reload)
  document.addEventListener('visibilitychange',visible)
  return()=>{clearInterval(schedule);window.removeEventListener('online',reconnect);window.removeEventListener('offline',disconnected);window.removeEventListener('elm:catalog',reload);document.removeEventListener('visibilitychange',visible)}
 },[area])
 effect(()=>{
  if(!cart||!data?.finance?.receipts?.some(r=>r.cart===cart.id))return
  cartTo(null)
 },[data?.finance,cart])
 const releaseCart=id=>{if(cart?.id===id)cartTo({...cart,id:tid()});returning(null)}
 effect(()=>{
   const expired=()=>{forget();modal('account');notify('Your session ended. Sign in again.')}
   const openRoute=async()=>{
     const params=new URLSearchParams(location.search),payRef=params.get('checkout')
     if(payRef&&/^[a-f0-9-]{36}$/.test(payRef)){
       history.replaceState(null,'',location.pathname)
       returning({ref:payRef,cancel:params.get('result')==='cancel'})
       if(!session()){account('shopper');return}
       try{
         const current=await refresh()
         if(current?.member?.role==='shopper')modal('orders')
         else if(current?.member?.role==='owner')await switchTo('shopper','orders')
         else modal('account')
       }catch(e){notify(friendly(e))}
       return
     }
     const hash=location.hash.slice(1)
     if(/^verify=[a-f0-9]{64}$/.test(hash)){setVerifyToken(hash.slice(7));history.replaceState(null,'',location.pathname+location.search);modal('verifyEmail');return}
     if(/^recover=(password|guest):[a-f0-9]{64}$/.test(hash)){const [kind,token]=hash.slice(8).split(':');setRecovery({kind,token});history.replaceState(null,'',location.pathname+location.search);modal('recovery');return}
     if(hash.startsWith('invite=')){
       if(session()){modal('account');notify('Sign out before using a partner invitation.');return}
       setInvite(hash.slice(7));history.replaceState(null,'',location.pathname+location.search);modal('claim');return
     }
     const target=['owner','vendor','driver'].includes(hash)?hash:''
     if(!session()){if(target)account(target);return}
     const id=epoch.current
     try{
       const current=await refresh()
       if(!target||!current||id!==epoch.current)return
       if(current.member.role===target){setFocus('');modal('dashboard');return}
       if(current.owner){
         const next=await api('workspace',{asRole:target})
         if(id!==epoch.current)return
         view.current=target==='owner'?'':target
         setData(next);setFocus('');modal('dashboard')
       }else account(target)
     }catch(e){notify(friendly(e))}
   }
   window.addEventListener('elm:expired',expired);window.addEventListener('hashchange',openRoute)
   openRoute()
   return()=>{window.removeEventListener('elm:expired',expired);window.removeEventListener('hashchange',openRoute)}
 },[])
 effect(()=>{
   if(mod==='dashboard'&&me&&me.role!=='shopper'){
     if(location.hash!=='#'+me.role)history.replaceState(null,'','#'+me.role)
   }else if(mod&&mod!=='access'&&/^#(vendor|driver|owner)$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)
 },[mod,me?.role])
 const stale=useOrderUpdates({data,mod,refresh,moving,savingCount,view,notify,openDriver:()=>{
   if(me?.role!=='driver')return
   setFocus('alerts-'+Date.now());modal('dashboard');refresh().catch(()=>{})
 }})
 const act=async(op,payload={})=>{
   if(moving.current)throw Error('Wait for the view to open.')
   const id=epoch.current
   savingCount.current++
   try{
     ++refreshId.current
     const r=await api(op,rolePayload(actionRole,payload)).catch(async e=>{
       if(op==='advance'&&payload.status==='Assigned'&&id===epoch.current){
         await refresh().catch(()=>{})
         if(id===epoch.current)notify(friendly(e))
       }
       throw e
     })
     if(id===epoch.current){
       await refresh()
       if(['uploadVendorDocuments','uploadDriverDocuments','returnVendorDocuments','returnDriverDocuments','review','saveProduct','stock','availability','ownerProfile','hostedCheck','paymentSwitch','storeImage','saveStore','removeProduct','removePartner','restorePartner','reviewOrder'].includes(op))loadCatalog(area)
     }
     return r
   }finally{savingCount.current--}
 }
 const signout=async()=>{if(me?.guest_email&&!confirm('Ending this guest session removes access to its order tracking on this browser. Continue?'))return;const out=api('logout').catch(()=>{});forget();close();notify('Signed out');await out}
 const enter=async x=>{
   session(x.token);++epoch.current;view.current='';setFocus('')
   setData({member:x.member,people:[],orders:[],products:[]});refresh().catch(e=>notify(friendly(e)))
   if(x.member.role==='shopper'){
     if(!cart&&anywhere)setAreaAndSave(x.member.area)
     if(paymentReturn)modal('orders');else if(resume&&cart){modal('checkout');pending(false)}
     else{close();notify('Welcome, '+x.member.name.split(' ')[0])}
   }else modal('dashboard')
 }
 const enterGuest=async x=>{
   if(!x.token||!x.member?.guest_email)throw Error('Guest checkout unavailable. Try again.')
   session(x.token,true);++epoch.current;view.current='';setFocus('')
   setData({member:x.member,people:[],orders:[],products:[]})
   pending(false);modal('checkout');refresh().catch(e=>notify(friendly(e)))
 }
 const switchTo=async(next,target='')=>{
   if(!isOwner||moving.current||lock.current)return
   if(savingCount.current){notify('Finish saving your changes first.');return}
   const key=session(),id=++epoch.current
   ++refreshId.current;moving.current=true;changing(true);toast('')
   try{
     const r=await api('workspace',{asRole:next})
     if(id!==epoch.current||key!==session())return
     if(r.owner?.role!=='owner'||r.member?.role!==next)throw Error('Could not open this view. Please try again.')
     const store=r.ownStore&&withCover(r.ownStore)
     if(target==='store'&&cart&&store&&!sameArea(cart.store.area,store.area)){
       if(!confirm('Your store is in '+store.area+'. Switch areas and clear your current cart?'))return
       cartTo(null)
     }
     view.current=next==='owner'?'':next
     setData(r);pending(false);setFocus(target)
     if(next!=='shopper'){modal('dashboard');return}
     if(target==='checkout'){modal('checkout');return}
     if(target==='orders'){modal('orders');return}
     reset()
     if(store&&(target==='store'||(!cart&&anywhere))){if(!sameArea(store.area,area))setDest(emptyAddress);setAreaAndSave(store.area)}
     if(target==='store'){home();return}
     home()
   }catch(e){if(id===epoch.current)notify(friendly(e))}
   finally{if(id===epoch.current){moving.current=false;changing(false)}}
 }
 const ownerSwitch=isOwner?switchTo:undefined
 const switcher=(home=false)=>isOwner&&<RoleBar role={me.role} switchTo={switchTo} disabled={switching} home={home}/>
 const setAreaAndSave=a=>{setArea(a);save('area',a)}
 const switchArea=(a,info)=>{
   if(cart&&!sameArea(area,a)&&(cart.store.demo||!covers(cart.store.area,a))){
     if(!confirm('Changing delivery areas will clear your cart. Continue?'))return
     cartTo(null)
   }
   setAreaAndSave(a);setDest(info);reset();close();notify(a===national?'Browsing South Africa':'Shopping in '+a)
 }
 const toggle=id=>{const list=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];favourite(list);save('saved',list)}
 const detailStore=async id=>{
  const r=await api('catalog',{area:national,store:id})
  const s=r.stores?.find(s=>s.id===id)
  if(!s)throw Error('This store is not available right now.')
  return withCover(s)
 }
 const openStore=async(s,focusItem='')=>{
  if(s.demo||s.own)return
  const decorate=a=>({...a,focusItem,filtered:filtering})
  pick(decorate(s));modal('store')
  if(s.lite){
   try{const full=await detailStore(s.id);real(old=>old.map(x=>x.id===s.id?full:x));pick(prev=>prev?.id===s.id?{...full,focusItem:prev.focusItem,filtered:prev.filtered}:prev)}
   catch(e){notify(friendly(e))}
  }
 }
 const restore=async order=>{
  if(lock.current||!order)return
  const fromCart=!!order.store,id=order.vendor||order.store?.id
  if(fromCart&&data?.finance?.pending?.some(x=>x.cart===order.id)){notify('Review your pending order before continuing.');return orders()}
  if(!fromCart&&cart&&!confirm('Replace the current cart with items from this order?'))return
  lock.current=true
  const before=epoch.current
  try{
   const store=await detailStore(id)
   if(before!==epoch.current)return
   if(!store.active||store.ready===false){if(fromCart)modal('cart');return notify('This store is currently unavailable.')}
   const rebuilt=rebuildCart(store,order.items)
   if(!rebuilt.items.length){if(fromCart)modal('cart');return notify('These products are currently unavailable.')}
   if(rebuilt.issues.length&&!confirm(rebuilt.issues.join('\n')+'\nUpdate your cart and review it?'))return
   if(!belongs(store)){
    if(!confirm('Switch to '+store.area+' for this order?'))return
    setAreaAndSave(store.area);setDest(emptyAddress)
   }
   real(old=>[store,...old.filter(s=>s.id!==store.id)])
   cartTo({id:fromCart&&!rebuilt.issues.length?order.id:tid(),store:{id:store.id,name:store.name,area:store.area},items:rebuilt.items})
   modal('cart');notify('Current prices and stock checked. Review your cart.')
  }catch(e){notify(friendly(e))}finally{lock.current=false}
 }
 const adjust=(s,p,dx)=>{
  if(s.demo||s.own)return
  if(dx>0&&(!canOrder(currentStore(s.id))||offline)){notify('This store is not available for ordering in your delivery area yet.');return}
  if(cart&&cart.store.id!==s.id){replace({s,p});modal('replace');return}
  const items=cart?.items||[],qty=(items.find(x=>x.id===p.id)?.qty||0)+dx
  if(qty>30)return
  const current=currentStore(s.id)?.products.find(x=>x.id===p.id);if(dx>0&&(!current||(current.stock!=null&&qty>current.stock))){notify('Not enough stock available.');return}
  const next=items.some(x=>x.id===p.id)?items.map(x=>x.id===p.id?{...x,qty}:x).filter(x=>x.qty>0):[...items,{id:p.id,title:p.title+(p.variantOption?" — "+p.variantOption:""),price:p.price,qty:1}]
  cartTo(next.length?{id:tid(),store:{id:s.id,name:s.name,area:s.area,demo:s.demo,own:s.own,km:s.km},items:next}:null)
 }
 const checkout=()=>{if(!validCart(cart)||offline||!canOrder(currentStore(cart.store.id))){notify('This store is not available for checkout.');return}if(isOwner&&me.role!=='shopper')return switchTo('shopper','checkout');if(!me){if(session()){notify('Loading your session. Please try again in a moment.');refresh().catch(()=>{});return}modal('guest');return}if(me.role!=='shopper')return account('shopper',false,true);modal('checkout')}
 const order=async (e,dropoffPin,quote)=>{
   e.preventDefault();if(lock.current||!validCart(cart)||offline||!canOrder(currentStore(cart.store.id)))return
   const values=Object.fromEntries(new FormData(e.currentTarget))
   const address={street:values.street,unit:values.unit,postal:values.postal}
   const specified=values.province||values.town||values.suburb||addressText(address)
   const place=values.area||national
   if(!values.area){notify('Select a province and enter your town or city.');return}
   if(!covers(cart.store.area,place)){notify('This store delivers to '+fullArea(cart.store.area)+'. Choose a store in your delivery area.');return}
   const reason=addressError(address,true)
   if(reason){notify(reason);return}
   lock.current=true;saving(true)
   try{
    const payload={id:cart.id,dropoffPin,quote,vendor:cart.store.id,items:cart.items,address:addressText(address),area:place}
    const result=await api('startCheckout',rolePayload(actionRole,payload))
    if(!result.paid){setAreaAndSave(place);setDest(address);goPayfast(result,quote.total);return}
    await refresh()
    setAreaAndSave(place);setDest(address);cartTo(null);modal('orders')
   }catch(e){if(e.closed)releaseCart(cart.id);notify(friendly(e))}finally{lock.current=false;saving(false)}
 }
 const orders=()=>{if(isOwner&&me.role!=='shopper')return switchTo('shopper','orders');if(me)refresh().catch(()=>{});modal('orders')}
 const storeQ=(cat)=>{select(cat);query('');viewSaved(false);close()}
 const visibleBranch=!!term||onlySaved||category!=='All'
 const drawer=(title,content,back=null,wide=false)=><Modal key={mod+(isOwner?me.role:'')} title={title} back={back} close={close} wide={wide}>{content}{msg&&<div className="toast" role="status">{msg}</div>}</Modal>
 const cartAction=()=>{if(returnCart&&cart&&!offline)return restore(cart);modal('cart')}
 if(mod==='dashboard'&&me&&me.role!=='shopper')return <Workspace key={me.role+focus} switchTo={ownerSwitch} {...{data,act,refresh,notify,focus,switching,home,signout,Logo,msg,stale}}/>
 if(mod==='claim'||(mod==='access'&&role==='vendor'&&!me))return <div className="workspace entryPage">
  <div className="portalTop"><div className="portalWidth"><Logo go={home}/><button className="outlineBtn" onClick={home}><ShoppingBag size={17}/>Back to mall</button></div></div>
  <main className="authStage">
    <section className="entryImage"><img src="./img/shop0.webp" alt=""/><div><Store size={30}/><h1>{mod==='claim'?'Join the mall.':'Your store, your way.'}</h1><p>{mod==='claim'?'Set up your private partner login.':'Manage your store, products, orders and earnings.'}</p></div></section>
    <div className="entryForm"><h2>{mod==='claim'?'Set up your account':join?'Vendor sign up':'Vendor sign in'}</h2>
    {mod==='claim'?<InviteClaim code={invite} enter={enter} close={r=>account(r)}/>:<Access {...{role,join,joining,area,enter,me,signout,openRecovery}}/>}
    </div>
  </main>
  {msg&&<div className="toast" role="status">{msg}</div>}
 </div>
 return <>
 <header><nav className="wrap">
 <Logo go={home}/>
 <div className="vr"/><button className="destination" onClick={()=>modal('area')} title={fullArea(area)}><MapPin size={23} strokeWidth={2.25}/><span><small>Deliver to</small><b><strong>{anywhere?national:area.split(',')[0]}</strong> <ChevronDown size={15} strokeWidth={2.5}/></b></span></button>
 <div className="search"><Search size={21}/><input aria-label="Search stores and products" type="search" ref={search} value={term} onChange={e=>{query(e.target.value);select('All');viewSaved(false)}} onKeyDown={e=>{if(e.key==='Enter')scrollToStores()}} placeholder="Search stores and products"/>{term&&<button aria-label="Clear search" onClick={()=>query('')}><X size={19}/></button>}</div>
 <button className="favs icon" onClick={showSaved} title="Saved stores" aria-label="Saved stores"><Heart fill={onlySaved?'black':'none'}/></button>
 <button aria-label={me?"My account":"Sign in"} className="login" onClick={accountMenu}><UserRound size={21} strokeWidth={2.15}/><span>{me?me.name.split(' ')[0]:'Sign in'}</span></button>
 <button className="cartBtn" onClick={cartAction} aria-label={'Cart, '+count+' items'}><ShoppingBag size={19}/><span>Cart</span><b>{count}</b></button>
 </nav></header>
 <main className="wrap">
 {switcher(true)}
 {returnCart&&cart&&!paymentReturn&&<section className="recoverBag"><div className="fill"><b>Continue shopping at {cart.store.name}</b><small>{count} saved · check current availability and prices</small></div><button className="black" onClick={()=>restore(cart)}>Resume cart</button><button className="link" onClick={()=>cartTo(null)}>Clear</button></section>}
 {!visibleBranch&&<Hero browse={scrollToStores} account={account}/>}
 <div className="cats" role="group" aria-label="Shop by category">
 {['All',...cats.slice(0,7),'More'].map((c,i)=><button key={c} aria-pressed={c===category||(i===8&&['Pizza','Other'].includes(category))} onClick={()=>i===8?modal('categories'):storeQ(c)}><div className={'catIcon '+(i===0||i===8?'plain':'')}>{i===0?<LayoutGrid/>:i===8?<Ellipsis/>:<img src={categoryIcons[i-1]} alt=""/>}</div><span>{i===8&&['Pizza','Other'].includes(category)?category:c}</span></button>)}
 </div>
 <section ref={list} id="stores"><div className="listing">
 <h2>{onlySaved?'Saved stores':term?'Search results':category==='All'?anywhere?'Explore stores':otherAreas?'Stores in other areas':'Stores near you':category+(anywhere||otherAreas?'':' near you')}</h2>
 <div className="actions"><button onClick={()=>modal('sort')} className={sort?'selected':''}><span className="sortName">{sort?sortOpts[sort]:'Sort by'}</span><ChevronDown size={17}/></button><button aria-label="Filters" onClick={()=>modal('filter')} className={nfilters?'selected':''}><SlidersHorizontal size={17}/><span>Filters</span>{nfilters?' ('+nfilters+')':''}</button></div></div>
 {anywhere&&!visibleBranch&&<div className="row countryChoice"><MapPin size={16}/><span><button onClick={()=>modal('area')}>Enter your address</button> to find stores that deliver to you.</span></div>}
 {!anywhere&&<div className="row countryChoice"><MapPin size={16}/><span>{otherAreas?'No verified stores in your selected delivery area. Showing stores in other areas. ':'Looking beyond your delivery area? '}<button onClick={()=>switchArea(national,emptyAddress)}>Browse all South Africa</button></span></div>}
 {found.length?<div className="stores">{found.map(s=><article key={s.id}>
 <button className="card" onClick={()=>openStore(s)}><div className="cover"><img src={s.cover} alt={s.name} loading="lazy"/><span className="time"><Clock3 size={15} strokeWidth={2.3}/>{!s.products.length?'Products coming soon':s.ready===false?'Setup in progress':!s.active?'Closed':!belongs(s)?'Outside delivery area':s.prep?s.prep+' min prep':'Local delivery'}</span></div>
 <div className="cardtitle"><h3>{s.name}</h3><b>{s.rating&&<Star size={15} fill="currentColor"/>}{s.rating||'New'}</b></div>
 <div className="sub">{s.cat}<i/>{s.km?s.km+' km':s.area}{s.demo&&<><i/>Sample</>}{s.own&&<><i/>My store</>}</div></button>
 <button className="save" onClick={()=>toggle(s.id)} aria-pressed={saved.includes(s.id)} aria-label={(saved.includes(s.id)?'Unsave ':'Save ')+s.name}><Heart size={19} fill={saved.includes(s.id)?'black':'white'}/></button>
 {filtering&&matches.get(s.id).products.slice(0,3).map(p=><button className="matchedItem" key={p.id} onClick={()=>openStore(s,p.id)}><span>{p.title}<small>{p.variantOption||p.unit}</small></span><b>{money(p.price)}</b><ChevronRight size={15}/></button>)}
 </article>)}</div>:<Empty title={onlySaved?'No saved stores here':!stores.length&&!offline?'Stores coming soon':'No stores found'} icon={onlySaved?Heart:Search} detail={onlySaved?'Tap a heart on a store to save it in this area.':!stores.length&&!offline?'We’re welcoming our first verified vendors. Check back soon.':'Try another search, area or filter.'} action="See all stores" onClick={reset}/>}
 {offline&&<div className="note">The live catalogue is temporarily unavailable. <button className="link" onClick={()=>loadCatalog(area)}>Retry</button></div>}
 </section>
 <section className="partners"><button onClick={()=>account('vendor',true)}><Store/><span><strong>{isOwner?'Vendor dashboard':'Sell on E-LOKISHINI'}</strong><small>{isOwner?'Manage your store':'Register your store'}</small></span><ChevronRight/></button><button onClick={()=>account('driver',true)}><Bike/><span><strong>{isOwner?'Driver dashboard':'Deliver in your area'}</strong><small>{isOwner?'View your deliveries':'Apply as a driver'}</small></span><ChevronRight/></button></section>
 </main>
 <footer><div className="wrap"><Logo go={home}/><div><button onClick={orders}>Orders</button><button onClick={()=>modal('support')}>Support</button><button onClick={()=>modal('policies')}>Policies</button><button onClick={()=>modal('install')}>Install app</button><button onClick={()=>account('owner')}>Owner access</button></div><p>{live?'Secure payments through PayFast.':'Store registrations open · Customer payments paused.'}</p></div></footer>
 <nav className="bottom"><button onClick={home} aria-pressed={!onlySaved&&!mod}><Home/>Home</button><button onClick={showSaved} aria-pressed={onlySaved}><Heart/>Saved</button><button onClick={orders}><ReceiptText/>Orders</button><button onClick={accountMenu}><UserRound/>Account</button></nav>
 {!mod&&msg&&<div className="toast" role="status">{msg}</div>}
 {mod==='categories'&&drawer('All categories',<div className="more">{cats.map((c,i)=><button key={c} onClick={()=>storeQ(c)}><img alt="" src={categoryIcons[i]}/>{c}</button>)}</div>)}
 {mod==='area'&&drawer('Deliver to',<DeliveryForm history={addresses} {...{area,dest,localities}} apply={switchArea}/>)}
 {mod==='sort'&&drawer('Sort stores',<div className="pad">{sortOpts.map((s,i)=><button className="option" key={s} onClick={()=>{sortBy(i);close()}}><span className="fill">{s}</span>{i===sort&&<Check/>}</button>)}</div>)}
 {mod==='filter'&&drawer('Filters',<Filters filter={filter} apply={x=>{setFilter(x);close()}}/>)}
 {mod==='store'&&drawer(picked.name,<><div className="shopPic"><img src={picked.cover} alt=""/><button className="save" onClick={()=>toggle(picked.id)} aria-label="Save store"><Heart fill={saved.includes(picked.id)?'black':'white'}/></button></div>
 <div className="pad"><div className="row wrapRow"><b>{picked.cat}</b>· {picked.area} {picked.rating&&<><Star size={15} fill="black"/>{picked.rating}</>}</div>
 <PublicDetails s={picked}/>
 {picked.prep&&<p className="note">Estimated preparation · {picked.prep} minutes</p>}
 {picked.filtered&&<div className="spread"><b>Matching products</b><button className="link" onClick={()=>pick({...picked,focusItem:'',filtered:false})}>Show full store</button></div>}
 {!picked.active&&<p className="note">This store is currently closed.</p>}
 {!belongs(picked)&&<p className="note">This store is outside your selected delivery area. <button className="link" onClick={()=>modal('area')}>Change delivery area</button></p>}
 {!picked.products.length?<Empty icon={Package} title="Products coming soon" detail="This verified store is preparing its catalogue. Check back soon."/>:picked.ready===false&&<p className="note">This store is still setting up delivery. Ordering is not available yet.</p>}
 <ProductOptions key={picked.focusItem||String(picked.filtered)} products={picked.focusItem?picked.products.filter(p=>p.id===picked.focusItem):picked.filtered?productMatch(picked,term,filter).products:picked.products} store={picked} {...{cart,adjust}} disabled={!canOrder(currentStore(picked.id))||offline}/></div>
 {count>0&&<div className="dock"><button className="black full" onClick={cartAction}><ShoppingBag/>View cart ({count}) · {money(total)}</button></div>}</>,null,true)}
 {mod==='replace'&&drawer('Start a new cart?',<div className="pad stack"><p>Your cart contains items from {cart?.store.name}. Each order is delivered from one store. Switching will remove those items.</p><button className="black" onClick={()=>{cartTo({id:tid(),store:{id:change.s.id,name:change.s.name,area:change.s.area,demo:change.s.demo,own:change.s.own,km:change.s.km},items:[{id:change.p.id,title:change.p.title+(change.p.variantOption?" — "+change.p.variantOption:""),price:change.p.price,qty:1}]});modal('store')}}>Start new cart</button><button className="soft" onClick={cartAction}>Keep current cart</button></div>)}
 {mod==='cart'&&drawer('Your cart',!cart?<Empty title="Your cart is empty" detail="Find something you love at a nearby store." action="Explore stores" onClick={scrollToStores}/>:<div className="pad stack"><h3>{cart.store.name}</h3><div>{cart.items.map(p=><div key={p.id} className="line"><div className="fill"><b>{p.title}</b><p>{money(p.price*p.qty)}</p></div><Counter qty={p.qty} adjust={dx=>adjust(cart.store,p,dx)}/></div>)}</div>
 <button className="link" onClick={()=>{const s=all.find(s=>s.id===cart.store.id);if(s)openStore(s);else close()}}>Add more items</button>
 <Fees total={total} cartOnly/>
 <button className="black" onClick={checkout}>Checkout</button>
 <button className="link" onClick={()=>cartTo(null)}>Clear cart</button></div>)}
 {mod==='guest'&&cart&&drawer('Checkout',<GuestDetails area={cart.store.area} enter={enterGuest} signIn={()=>account('shopper',false,true)}/>,cartAction)}
 {mod==='checkout'&&cart&&drawer('Checkout',<Checkout history={addresses} prep={currentStore(cart.store.id)?.prep} live={data?.finance?.live??live} key={cart.id} area={anywhere?cart.store.area:area} {...{cart,total,actionRole,dest,localities,busy,order}}/>,cartAction)}
 {mod==='account'&&drawer(me?.guest_email?'Guest session':me?'My account':'Sign in or join',<div className="pad">
 {me?<><EmailVerification {...{me,refresh,notify}}/><div className="notice"><UserRound/><div><strong>{data.owner?.name||me.name}</strong><p>{me.guest_email?'Guest shopper':roles[me.role]} · {me.area}</p></div></div>{switcher()}{me.role==='shopper'&&<button className="option" onClick={()=>modal('myOperations')}><CircleHelp/><b className="fill">Notifications & account settings</b><ChevronRight/></button>}<button className="option"  onClick={()=>me.role==='shopper'?orders():modal('dashboard')}><LayoutGrid/><b className="fill">{me.role==='shopper'?'My orders':roles[me.role]+' dashboard'}</b><ChevronRight/></button><button className="option" onClick={signout}><LogOut/>{me.guest_email?'End guest session':'Sign out'}</button></>:Object.entries(roles).map(([r,label])=>{const Icon=icons[r];return <button className="option" key={r} onClick={()=>account(r)}><span className="circle"><Icon/></span><span className="fill"><b>{label}</b><small>{explain[r]}</small></span><ChevronRight size={19}/></button>})}
 <div className="extra">{!me&&<button onClick={()=>openRecovery()}>Recover access</button>}<button onClick={()=>modal('support')}><CircleHelp/>Support</button><button onClick={orders}><ReceiptText/>Orders</button>{isOwner&&<button onClick={()=>switchTo('vendor')}><Store/>My store</button>}<button onClick={()=>modal('install')}><Smartphone/>Install</button></div></div>)}
 {mod==='access'&&drawer(roles[role]+' '+(join&&role!=='owner'?'sign up':'sign in'),<Access {...{role,join,joining,area,enter,me,signout,openRecovery}}/>,resume?cartAction:accountMenu)}
 {mod==='orders'&&drawer('Your orders',<>{switcher()}<Orders reorder={restore} openRecovery={openRecovery} finance={me?.role==='shopper'?data.finance:null} paymentReturn={paymentReturn} releaseCart={releaseCart} switchTo={ownerSwitch} {...{me,act,refresh,account,notify,scrollToStores}} stale={stale} orders={me?.role==='shopper'?data.orders:[]}/></>,null,true)}
 {mod==='policies'&&drawer('Mall policies',<div className="pad stack"><PolicyCentre/></div>,null,true)}
 {mod==='verifyEmail'&&drawer('Verify your email',<div className="pad stack"><VerifyEmailLink token={verifyToken} {...{refresh,close}}/></div>)}
 {mod==='recovery'&&drawer('Account and guest order recovery',<div className="pad stack">{me&&recovery?.kind==='guest'?<><p>Sign out before recovering another guest session.</p><button className="soft" onClick={async()=>{await signout();modal('recovery')}}>Sign out</button></>:<Recovery link={recovery} role={recoveryRole} signin={r=>account(r)} recover={async x=>{await enter(x);session(x.token,true);modal('orders')}}/>}</div>,accountMenu)}
 {mod==='myOperations'&&me?.role==='shopper'&&drawer('Notifications & settings',<div className="pad"><Business key={me.id} {...{data,act,notify,refresh}} switchTo={ownerSwitch} onDeleted={()=>{forget();favourite([]);save('saved',[]);setAreaAndSave(national);close();notify('Shopper profile deleted')}}/></div>,accountMenu,true)}
 {mod==='support'&&drawer('Mall support',<div className="pad stack"><HelpCentre/>{me?<SupportCentre me={me} orders={data?.orders||[]} {...{act,notify}}/>:<><p>Sign in or return to your guest session to securely access support and order-related cases.</p><button className="soft" onClick={()=>openRecovery('guest')}>Recover a guest order</button><button className="black" onClick={()=>account('shopper')}>Sign in</button></>}</div>)}
 {mod==='install'&&drawer('Install E-LOKISHINI',<div className="pad stack"><div className="notice"><Smartphone/><p>Add the mall to your home screen for quick access. Guest checkout and sign-in require a connection.</p></div>{promptInstall&&!install?<button className="black" onClick={async()=>{await promptInstall.prompt();promptInstall=null;installTip(true)}}>Install app</button>:<><b>Android and desktop</b><p>Open your browser menu and choose Install app or Add to Home screen.</p><b>iPhone</b><p>Open the mall in Safari, tap Share and choose Add to Home Screen.</p></>}</div>)}
 </>
}
window.addEventListener('error',()=>reportError('render'))
window.addEventListener('unhandledrejection',()=>reportError('async'))
class MallBoundary extends React.Component{
 constructor(props){super(props);this.state={failed:false}}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){reportError('render')}
 render(){return this.state.failed?<div className="wrap stack pad"><h1>We couldn’t load this page.</h1><p>Check your connection and reload the mall. Review existing orders before placing a new one.</p><button className="black" onClick={()=>location.reload()}>Reload mall</button></div>:this.props.children}
}
createRoot(document.getElementById('root')).render(<MallBoundary><Mall/></MallBoundary>)
if('serviceWorker' in navigator&&location.hostname==='e-lokishini.sgcnetwork.co.za')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{}))

