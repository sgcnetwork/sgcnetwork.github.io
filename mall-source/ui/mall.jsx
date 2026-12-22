import {goPayfast} from './payments.jsx'
import {useOrderUpdates} from './alerts.jsx'
import {previewUpdate} from './dispatch.js'
import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import {createRoot} from 'react-dom/client'
import {MapPin,Search,ChevronDown,ChevronLeft,ChevronRight,ShoppingBag,SlidersHorizontal,Heart,UserRound,Star,Clock3,Ellipsis,X,Check,Minus,Plus,Store,Truck,Package,ShoppingBasket,ReceiptText,Home,LayoutGrid,Bike,ShieldCheck,LogOut,Settings2,CheckCircle2,Eye,EyeOff,RefreshCw,Wallet,ClipboardList,ImagePlus,Clock,Smartphone,Menu,MapPinned,Banknote,ShoppingCart,Tag,BadgeCheck,CircleHelp,Share2,Download,PlusCircle,XCircle,Info,ChevronUp,Trash2,Compass,HandCoins,LocateFixed} from 'lucide-react'
import {Checkout,Fees} from './checkout.jsx'
import {DeliveryForm} from './delivery.jsx'
import {national,emptyAddress,fullArea,sameArea,covers,addressText,addressError} from './delivery.js'
import {cats,roles,explain,money,photo,status,active,short,tid,get,save,session,api,samples,readLocalOrders,mockOrder,friendly} from './data.js'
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
 return <div className="line"><ProductPictures p={product}/><div className="fill"><b>{product.title}</b>{product.unit&&<small>{product.unit}</small>}<p>{product.description}</p><strong>{money(product.price)}</strong></div>{qty?<Counter qty={qty} adjust={adjust}/>:<button disabled={disabled} className="circle add" aria-label={'Add '+product.title} onClick={()=>adjust(1)}><Plus/></button>}</div>
}
function Filters({filter,apply}){
 const [draft,set]=state(filter)
 return <div className="pad stack"><b>Delivery time</b><div className="chips">{[0,25,35,45].map(n=><button key={n} className={draft.time===n?'active':''} onClick={()=>set({...draft,time:n})}>{n?'Up to '+n+' min':'Any time'}</button>)}</div><b>Minimum rating</b><div className="chips">{[0,4.5,4.8,4.9].map(n=><button key={n} className={draft.rating===n?'active':''} onClick={()=>set({...draft,rating:n})}>{n?n+' +':'Any'}</button>)}</div><label className="check"><input type="checkbox" checked={draft.open} onChange={e=>set({...draft,open:e.target.checked})}/>Open now</label><label className="check"><input type="checkbox" checked={draft.local} onChange={e=>set({...draft,local:e.target.checked})}/>Hide sample stores</label>
 <div className="row"><button className="soft" onClick={()=>apply(clearFilter)}>Reset</button><button className="black fill" onClick={()=>apply(draft)}>Apply filters</button></div></div>
}
const clearFilter={time:0,rating:0,open:false,local:false},sortOpts=['Recommended','Fastest delivery','Highest rated','Nearest','Name A–Z']
function Mall(){
 const [area,setArea]=state(()=>get('area',national)),[term,query]=state(''),[category,select]=state('All'),[saved,favourite]=state(()=>get('saved',[])),[onlySaved,viewSaved]=state(false)
 const [sort,sortBy]=state(0),[filter,setFilter]=state(clearFilter),[localities,setLocalities]=state([]),[mod,modal]=state(''),[role,setRole]=state('shopper'),[join,joining]=state(false)
 const [data,setData]=state(null),[stores,real]=state([]),[offline,connection]=state(false),[picked,pick]=state(null),[cart,basket]=state(()=>get('cart',null)),[change,replace]=state(null),[dest,setDest]=state(emptyAddress),[busy,saving]=state(false)
 const [mock,trial]=state(readLocalOrders),[demoRole,preview]=state(''),[demoShop,mimic]=state(null),[msg,toast]=state(''),[install,installTip]=state(false),[resume,pending]=state(false)
 const list=ref(),search=ref(),timer=ref(),lock=ref(false)
 const [invite,setInvite]=state('')
 const [switching,changing]=state(false),[focus,setFocus]=state('')
 const view=ref(''),moving=ref(false),epoch=ref(0),refreshId=ref(0),catalogId=ref(0),savingCount=ref(0)
 const [live,setLive]=state(false),[paymentReturn,returning]=state(null),[previewStores,setPreviewStores]=state(false)
 const me=data?.member, count=cart?.items.reduce((n,x)=>n+x.qty,0)||0,total=cart?.items.reduce((n,x)=>n+x.qty*x.price,0)||0
 const isOwner=me?.role==='owner'||data?.owner?.role==='owner'
 const actionRole=isOwner&&me.role!=='owner'?me.role:''
 const ownStore=actionRole==='shopper'&&data?.ownStore&&withCover(data.ownStore)
 const myOrder=isOwner&&cart&&data?.ownStore?.id===cart.store.id
 const anywhere=area===national
 const belongs=s=>anywhere||covers(s.area,area)
 const samplesHere=samples(area),all=[...(ownStore&&belongs(ownStore)&&ownStore.products.length?[ownStore]:[]),...stores.filter(s=>belongs(s)&&s.id!==ownStore?.id),...((!stores.length||previewStores)?samplesHere:[])]
 const found=all.filter(s=>(!onlySaved||saved.includes(s.id))&&(category==='All'||s.cat===category)&&(s.name+' '+s.cat+' '+s.products.map(x=>x.title+' '+x.description).join(' ')).toLowerCase().includes(term.toLowerCase().trim())&&(!filter.rating||s.rating>=filter.rating)&&(!filter.time||s.mins+10<=filter.time)&&(!filter.open||s.active)&&(!filter.local||!s.demo))
 if(sort)found.sort((a,b)=>[0,(a.mins??500)-(b.mins??500),(b.rating??0)-(a.rating??0),(a.km??500)-(b.km??500),a.name.localeCompare(b.name)][sort])
 const nfilters=Object.values(filter).filter(Boolean).length
 const notify=s=>{toast(s);clearTimeout(timer.current);timer.current=setTimeout(()=>toast(''),4300)}
 const updateMock=x=>{trial(x);save('demoOrders',x.map(o=>({...o,address:'Demo address, '+o.area})))}
 const cartTo=x=>{basket(x);save('cart',x?.store.own?null:x)}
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
 const loadCatalog=async a=>{
   const seq=++catalogId.current
   try{const res=await api('catalog',{area:a});if(seq===catalogId.current){setLive(!!res.live);real(res.stores.map(withCover));setLocalities(res.areas||[]);connection(false)}}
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
   returning(null);session(null);setData(null);setDest(emptyAddress);trial(readLocalOrders());pick(null);replace(null);cartTo(null);setFocus('')
 }
 effect(()=>{loadCatalog(area)},[area])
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
       if(['review','saveProduct','stock','availability','ownerProfile','merchantConnect','paymentSwitch','storeImage','saveStore','removeProduct','removePartner','restorePartner'].includes(op))loadCatalog(area)
     }
     return r
   }finally{savingCount.current--}
 }
 const signout=async()=>{const out=api('logout').catch(()=>{});forget();close();notify('Signed out');await out}
 const enter=async x=>{
   session(x.token);++epoch.current;view.current='';setFocus('')
   setData({member:x.member,people:[],orders:[],products:[]});refresh().catch(e=>notify(friendly(e)))
   if(x.member.role==='shopper'){
     if(!cart&&anywhere)setAreaAndSave(x.member.area)
     if(paymentReturn)modal('orders');else if(resume&&cart){modal('checkout');pending(false)}
     else{close();notify('Welcome, '+x.member.name.split(' ')[0])}
   }else modal('dashboard')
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
     if(target==='store'&&store){openStore(store);return}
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
 const openStore=s=>{pick(s);modal('store')}
 const adjust=(s,p,dx)=>{
  if(cart&&cart.store.id!==s.id){replace({s,p});modal('replace');return}
  const items=cart?.items||[],qty=(items.find(x=>x.id===p.id)?.qty||0)+dx
  if(qty>30)return
  const next=items.some(x=>x.id===p.id)?items.map(x=>x.id===p.id?{...x,qty}:x).filter(x=>x.qty>0):[...items,{id:p.id,title:p.title,price:p.price,qty:1}]
  cartTo(next.length?{id:tid(),store:{id:s.id,name:s.name,area:s.area,demo:s.demo,own:s.own,km:s.km},items:next}:null)
 }
 const checkout=()=>{if(isOwner&&me.role!=='shopper')return switchTo('shopper','checkout');if(!cart.store.demo&&me?.role!=='shopper')return account('shopper',false,true);modal('checkout')}
 const order=async (e,dropoffPin,quote)=>{
   e.preventDefault();if(lock.current||!cart)return
   const values=Object.fromEntries(new FormData(e.currentTarget))
   const address={street:values.street,unit:values.unit,postal:values.postal}
   const specified=values.province||values.town||values.suburb||addressText(address)
   const place=values.area||national
   if(!values.area&&(specified||!cart.store.demo)){notify('Select a province and enter your town or city.');return}
   if(!cart.store.demo&&!covers(cart.store.area,place)){notify('This store delivers to '+fullArea(cart.store.area)+'. Choose a store in your delivery area.');return}
   const reason=addressError(address,!cart.store.demo&&!myOrder)
   if(reason){notify(reason);return}
   lock.current=true;saving(true)
   try{
    if(cart.store.demo){
      const example=mockOrder({...cart.store,area:place},cart.items,total,cart.id,quote.distance_m)
      if(addressText(address))example.address=addressText(address)+', '+place
      updateMock([example,...mock].slice(0,60))
    }else{
     const payload={id:cart.id,dropoffPin,quote,vendor:cart.store.id,items:cart.items,address:addressText(address)||'Sample delivery address',area:place}
     if(myOrder)await act('order',payload)
     else{
      const result=await api('startCheckout',rolePayload(actionRole,payload))
      if(!result.paid){
       setAreaAndSave(place);setDest(address)
       goPayfast(result,quote.total)
       return
      }
      await refresh()
     }
    }
    setAreaAndSave(place);setDest(address);cartTo(null);modal('orders')
   }catch(e){if(e.closed)releaseCart(cart.id);notify(friendly(e))}finally{lock.current=false;saving(false)}
 }
 const openPreview=(r='owner',store=null)=>{preview(r);mimic(store);modal('preview')}
 const demoAdvance=async (op,p)=>{
  if(op!=='advance')return
  const o=mock.find(x=>x.id===p.id)
  if(!o||!active(o))return
  if(p.status==='Delivered'&&p.code!==undefined&&p.code!==o.code)throw Error('That code does not match your test order.')
  updateMock(mock.map(x=>x.id===p.id?previewUpdate(x,p.status):x))
 }
 const chosen=demoShop||mock[0]?.vendor||samplesHere[0].id
 const demoData={member:{name:'Delivery preview',id:'demo',role:demoRole,state:'approved',shop:demoRole==='vendor'?(mock.find(o=>o.vendor===chosen)?.shop||samplesHere[0].name):null,active:true,area},orders:mock.filter(o=>demoRole==='vendor'?o.vendor===chosen:demoRole!=='driver'||o.status!=='Cancelled'),products:samplesHere.find(s=>s.id.split('-')[2]===chosen.split('-')[2])?.products||[],people:[]}
 const orders=()=>{if(isOwner&&me.role!=='shopper')return switchTo('shopper','orders');if(me)refresh().catch(()=>{});modal('orders')}
 const storeQ=(cat)=>{select(cat);query('');viewSaved(false);close()}
 const visibleBranch=!!term||onlySaved||category!=='All'
 const drawer=(title,content,back=null,wide=false)=><Modal key={mod+(isOwner?me.role:'')} title={title} back={back} close={close} wide={wide}>{content}{msg&&<div className="toast" role="status">{msg}</div>}</Modal>
 const cartAction=()=>modal('cart')
 if(mod==='dashboard'&&me&&me.role!=='shopper')return <Workspace key={me.role+focus} switchTo={ownerSwitch} {...{data,act,refresh,notify,focus,switching,home,signout,Logo,msg,stale}}/>
 if(mod==='preview'){
   const previewTools=<div className="panel stack"><div className="chips">{['vendor','driver','owner'].map(r=><button key={r} className={demoRole===r?'active':''} onClick={()=>preview(r)}>{roles[r]}</button>)}</div><p>Sample dashboard · Only orders on this device appear here. Sign in to manage your account.</p>
   {demoRole==='vendor'&&mock.length>1&&<select aria-label="Preview store" value={chosen} onChange={e=>mimic(e.target.value)}>{Array.from(new Map(mock.map(o=>[o.vendor,o.shop+' · '+o.area]))).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>}</div>
   return <Workspace key={demoRole+chosen} data={demoData} act={demoAdvance} demo {...{notify,home,orders,previewTools,Logo,msg}}/>
 }
 if(mod==='claim'||(mod==='access'&&role==='vendor'&&!me))return <div className="workspace entryPage">
  <div className="portalTop"><div className="portalWidth"><Logo go={home}/><button className="outlineBtn" onClick={home}><ShoppingBag size={17}/>Back to mall</button></div></div>
  <main className="authStage">
    <section className="entryImage"><img src="./img/shop0.webp" alt=""/><div><Store size={30}/><h1>{mod==='claim'?'Join the mall.':'Your store, your way.'}</h1><p>{mod==='claim'?'Set up your private partner login.':'Manage your store, products, orders and earnings.'}</p></div></section>
    <div className="entryForm"><h2>{mod==='claim'?'Set up your account':join?'Vendor sign up':'Vendor sign in'}</h2>
    {mod==='claim'?<InviteClaim code={invite} enter={enter} close={r=>account(r)}/>:<Access {...{role,join,joining,area,enter,me,signout}}/>}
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
 {!visibleBranch&&<Hero browse={scrollToStores} account={account}/>}
 <div className="cats" role="group" aria-label="Shop by category">
 {['All',...cats.slice(0,7),'More'].map((c,i)=><button key={c} aria-pressed={c===category||(i===8&&['Pizza','Other'].includes(category))} onClick={()=>i===8?modal('categories'):storeQ(c)}><div className={'catIcon '+(i===0||i===8?'plain':'')}>{i===0?<LayoutGrid/>:i===8?<Ellipsis/>:<img src={'./img/cat'+(i-1)+'.webp'} alt=""/>}</div><span>{i===8&&['Pizza','Other'].includes(category)?category:c}</span></button>)}
 </div>
 <section ref={list} id="stores"><div className="listing">
 <h2>{onlySaved?'Saved stores':term?'Search results':category==='All'?anywhere?'Explore stores':'Stores near you':category+(anywhere?'':' near you')}</h2>
 <div className="actions"><button onClick={()=>modal('sort')} className={sort?'selected':''}><span className="sortName">{sort?sortOpts[sort]:'Sort by'}</span><ChevronDown size={17}/></button><button aria-label="Filters" onClick={()=>modal('filter')} className={nfilters?'selected':''}><SlidersHorizontal size={17}/><span>Filters</span>{nfilters?' ('+nfilters+')':''}</button></div></div>
 {anywhere&&!visibleBranch&&<div className="row countryChoice"><MapPin size={16}/><span><button onClick={()=>modal('area')}>Enter your address</button> to find stores that deliver to you.</span></div>}
 {!stores.length&&!offline&&!onlySaved&&<div className="note">No public stores are listed here yet. Sample stores let you try the app without paying.</div>}
 {!!stores.length&&!onlySaved&&<button className="link" onClick={()=>setPreviewStores(!previewStores)}>{previewStores?'Hide sample stores':'Show sample stores'}</button>}
 {found.length?<div className="stores">{found.map(s=><article key={s.id}>
 <button className="card" onClick={()=>openStore(s)}><div className="cover"><img src={s.cover} alt={s.name} loading="lazy"/><span className="time"><Clock3 size={15} strokeWidth={2.3}/>{!s.active?'Closed':s.mins?s.mins+'–'+(s.mins+10)+' min':'Local delivery'}</span></div>
 <div className="cardtitle"><h3>{s.name}</h3><b>{s.rating&&<Star size={15} fill="currentColor"/>}{s.rating||'New'}</b></div>
 <div className="sub">{s.cat}<i/>{s.km?s.km+' km':s.area}{s.demo&&<><i/>Sample</>}{s.own&&<><i/>My store</>}</div></button>
 <button className="save" onClick={()=>toggle(s.id)} aria-pressed={saved.includes(s.id)} aria-label={(saved.includes(s.id)?'Unsave ':'Save ')+s.name}><Heart size={19} fill={saved.includes(s.id)?'black':'white'}/></button>
 </article>)}</div>:<Empty title={onlySaved?'No saved stores here':'No stores found'} icon={onlySaved?Heart:Search} detail={onlySaved?'Tap a heart on a store to save it in this area.':'Try another search, area or filter.'} action="See all stores" onClick={reset}/>}
 {offline&&<div className="note">Showing sample stores while the live catalogue is offline. <button className="link" onClick={()=>loadCatalog(area)}>Retry</button></div>}
 </section>
 <section className="partners"><button onClick={()=>account('vendor',true)}><Store/><span><strong>{isOwner?'Vendor dashboard':'Sell on E-LOKISHINI'}</strong><small>{isOwner?'Manage your store':'Register your store'}</small></span><ChevronRight/></button><button onClick={()=>account('driver',true)}><Bike/><span><strong>{isOwner?'Driver dashboard':'Deliver in your area'}</strong><small>{isOwner?'View your deliveries':'Apply as a driver'}</small></span><ChevronRight/></button></section>
 </main>
 <footer><div className="wrap"><Logo go={home}/><div><button onClick={orders}>Orders</button><button onClick={()=>modal('install')}>Install app</button>{!isOwner&&<button onClick={()=>openPreview()}>Try dashboards</button>}<button onClick={()=>account('owner')}>Owner access</button></div><p>{live?'Secure payments through PayFast · Sample orders are free.':'Store registrations open · Customer payments paused.'}</p></div></footer>
 <nav className="bottom"><button onClick={home} aria-pressed={!onlySaved&&!mod}><Home/>Home</button><button onClick={showSaved} aria-pressed={onlySaved}><Heart/>Saved</button><button onClick={orders}><ReceiptText/>Orders</button><button onClick={accountMenu}><UserRound/>Account</button></nav>
 {!mod&&msg&&<div className="toast" role="status">{msg}</div>}
 {mod==='categories'&&drawer('All categories',<div className="more">{cats.map((c,i)=><button key={c} onClick={()=>storeQ(c)}><img alt="" src={'./img/cat'+i+'.webp'}/>{c}</button>)}</div>)}
 {mod==='area'&&drawer('Deliver to',<DeliveryForm {...{area,dest,localities}} apply={switchArea}/>)}
 {mod==='sort'&&drawer('Sort stores',<div className="pad">{sortOpts.map((s,i)=><button className="option" key={s} onClick={()=>{sortBy(i);close()}}><span className="fill">{s}</span>{i===sort&&<Check/>}</button>)}</div>)}
 {mod==='filter'&&drawer('Filters',<Filters filter={filter} apply={x=>{setFilter(x);close()}}/>)}
 {mod==='store'&&drawer(picked.name,<><div className="shopPic"><img src={picked.cover} alt=""/><button className="save" onClick={()=>toggle(picked.id)} aria-label="Save store"><Heart fill={saved.includes(picked.id)?'black':'white'}/></button></div>
 <div className="pad"><div className="row wrapRow"><b>{picked.cat}</b>· {picked.area} {picked.rating&&<><Star size={15} fill="black"/>{picked.rating}</>}</div>
 <PublicDetails s={picked}/>
 {picked.own&&<><p className="note"><PrivateBadge/> Only you can prepare and deliver orders you place here.</p>
 {(!picked.active||!picked.products.length)&&<div className="stack"><p>{!picked.active?'Open your store to take orders.':'List a product to try checkout.'}</p><button className="black" onClick={()=>switchTo('vendor')}>Open vendor dashboard</button></div>}</>}
 {picked.demo&&<p className="note">Sample store · Try a test order with no charge or delivery.</p>}{!picked.active&&!picked.own&&<p className="note">This store is currently closed.</p>}
 {picked.products.map(p=><ProductRow key={p.id} product={p} qty={cart?.store.id===picked.id&&cart.items.find(x=>x.id===p.id)?.qty} adjust={dx=>adjust(picked,p,dx)} disabled={!picked.active}/>)}</div>
 {count>0&&<div className="dock"><button className="black full" onClick={cartAction}><ShoppingBag/>View cart ({count}) · {money(total)}</button></div>}</>,null,true)}
 {mod==='replace'&&drawer('Start a new cart?',<div className="pad stack"><p>Your cart contains items from {cart?.store.name}. Each order is delivered from one store. Switching will remove those items.</p><button className="black" onClick={()=>{cartTo({id:tid(),store:{id:change.s.id,name:change.s.name,area:change.s.area,demo:change.s.demo,own:change.s.own,km:change.s.km},items:[{id:change.p.id,title:change.p.title,price:change.p.price,qty:1}]});modal('store')}}>Start new cart</button><button className="soft" onClick={cartAction}>Keep current cart</button></div>)}
 {mod==='cart'&&drawer('Your cart',!cart?<Empty title="Your cart is empty" detail="Find something you love at a nearby store." action="Explore stores" onClick={scrollToStores}/>:<div className="pad stack"><h3>{cart.store.name}</h3><div>{cart.items.map(p=><div key={p.id} className="line"><div className="fill"><b>{p.title}</b><p>{money(p.price*p.qty)}</p></div><Counter qty={p.qty} adjust={dx=>adjust(cart.store,p,dx)}/></div>)}</div>
 <button className="link" onClick={()=>{const s=all.find(s=>s.id===cart.store.id);if(s)openStore(s);else close()}}>Add more items</button>
 {myOrder&&<PrivateBadge/>}<Fees total={total} cartOnly/>
 <button className="black" onClick={checkout}>Checkout</button>
 <button className="link" onClick={()=>cartTo(null)}>Clear cart</button></div>)}
 {mod==='checkout'&&cart&&drawer('Checkout',<Checkout live={data?.finance?.live??live} key={cart.id} area={anywhere?cart.store.area:area} {...{cart,total,myOrder,ownStore,actionRole,dest,localities,busy,order}}/>,cartAction)}
 {mod==='account'&&drawer(me?'My account':'Sign in or join',<div className="pad">
 {me?<><div className="notice"><UserRound/><div><strong>{data.owner?.name||me.name}</strong><p>{roles[me.role]} · {me.area}</p></div></div>{switcher()}<button className="option" onClick={()=>me.role==='shopper'?orders():modal('dashboard')}><LayoutGrid/><b className="fill">{me.role==='shopper'?'My orders':roles[me.role]+' dashboard'}</b><ChevronRight/></button><button className="option" onClick={signout}><LogOut/>Sign out</button></>:Object.entries(roles).map(([r,label])=>{const Icon=icons[r];return <button className="option" key={r} onClick={()=>account(r)}><span className="circle"><Icon/></span><span className="fill"><b>{label}</b><small>{explain[r]}</small></span><ChevronRight size={19}/></button>})}
 <div className="extra"><button onClick={orders}><ReceiptText/>Orders</button>{isOwner?<button onClick={()=>switchTo('shopper','store')}><Store/>My store</button>:<button onClick={()=>openPreview()}><LayoutGrid/>Try dashboards</button>}<button onClick={()=>modal('install')}><Smartphone/>Install</button></div></div>)}
 {mod==='access'&&drawer(roles[role]+' '+(join&&role!=='owner'?'sign up':'sign in'),<Access {...{role,join,joining,area,enter,me,signout}}/>,resume?cartAction:accountMenu)}
 {mod==='orders'&&drawer('Your orders',<>{switcher()}<Orders finance={me?.role==='shopper'?data.finance:null} paymentReturn={paymentReturn} releaseCart={releaseCart} switchTo={ownerSwitch} {...{mock,me,act,refresh,account,notify,demoAdvance,openPreview,scrollToStores}} stale={stale} orders={me?.role==='shopper'?data.orders:[]}/></>,null,true)}
 {mod==='install'&&drawer('Install E-LOKISHINI',<div className="pad stack"><div className="notice"><Smartphone/><p>Add the mall to your home screen for quick access. Sign-in and checkout require a connection.</p></div>{promptInstall&&!install?<button className="black" onClick={async()=>{await promptInstall.prompt();promptInstall=null;installTip(true)}}>Install app</button>:<><b>Android and desktop</b><p>Open your browser menu and choose Install app or Add to Home screen.</p><b>iPhone</b><p>Open the mall in Safari, tap Share and choose Add to Home Screen.</p></>}</div>)}
 </>
}
createRoot(document.getElementById('root')).render(<Mall/>)
if('serviceWorker' in navigator&&location.hostname==='e-lokishini.sgcnetwork.co.za')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{}))

