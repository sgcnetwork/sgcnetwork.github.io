import React,{useEffect,useRef,useState} from 'react'
import {Bell,BellRing,BellOff} from 'lucide-react'
import {api,rolePayload,short,session} from './data.js'
import {ordersChanged,offered} from './dispatch.js'

const supported=()=>window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
const registration=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Service worker not ready')),9000))])
const decode=key=>Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))

// Server registration is tied to this particular login. Never assume an existing browser
// subscription is linked to the driver currently using a shared phone.
const localEnabled=id=>{try{return sessionStorage.getItem('elm.alerts')===id}catch{return false}}
function localAlert(member,order,title){
 if(!supported()||Notification.permission!=='granted'||!localEnabled(member.id))return
 const key=session()
 registration().then(sw=>{
   if(key&&key===session()&&localEnabled(member.id))return sw.showNotification(title,{
     body:'E-LOKISHINI MALL · Test order '+short(order.id),tag:'elm-'+order.id,icon:'./icon-192.png'
   })
 }).catch(()=>{})
}

export function DeviceAlerts({member,managed,push}){
 const [status,set]=useState(()=>!push&&localEnabled(member.id)?'on':'off'),[busy,saving]=useState(false),[error,fail]=useState('')
 const ready=supported(),view=managed?'driver':''
 const call=(op,values)=>api(op,rolePayload(view,values))
 useEffect(()=>{
   if(!ready||!push||Notification.permission!=='granted')return
   let live=true
   registration().then(r=>r.pushManager.getSubscription()).then(async sub=>{
     if(!live||!sub)return
     const info=await call('pushInfo',{endpoint:sub.endpoint})
     if(live&&info.subscribed)set('on')
   }).catch(()=>{if(live)fail('Could not check device alerts. Try again when connected.')})
   return()=>{live=false}
 },[member.id,ready,view,push])
 const blocked=ready&&Notification.permission==='denied',enabled=status==='on'&&!blocked
 async function toggle(){
   if(busy)return
   const key=session()
   saving(true);fail('')
   try{
     if(!enabled&&await Notification.requestPermission()!=='granted'){
       fail('Allow notifications in your browser settings for device alerts.');return
     }
     const sw=await registration()
     if(key!==session())return
     if(!push){
       if(enabled)sessionStorage.removeItem('elm.alerts')
       else sessionStorage.setItem('elm.alerts',member.id)
       set(enabled?'off':'on')
       return
     }
     let sub=await sw.pushManager.getSubscription()
     if(key!==session())return
     if(enabled){
       if(sub){await call('unsubscribeDriver',{endpoint:sub.endpoint});await sub.unsubscribe().catch(()=>{})}
       set('off')
     }else{
       const {publicKey}=await call('pushInfo',{endpoint:sub?.endpoint})
       if(!publicKey||key!==session())throw Error()
       if(!sub)sub=await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(publicKey)})
       if(key!==session())return
       await call('subscribeDriver',sub.toJSON())
       set('on')
     }
   }catch{fail('Device alerts could not be updated. Keep this dashboard open for in-app alerts.')}
   finally{saving(false)}
 }
 return <section className="driverSettings">
   <div className="spread wrapRow">
     <div className="row"><span className="alertIcon">{enabled?<BellRing/>:blocked?<BellOff/>:<Bell/>}</span>
       <div className="fill"><b>{enabled?'Device alerts on':'Order alerts'}</b>
       <small>{!ready?'Keep this page open for alerts. On iPhone, add the mall to your Home Screen for device alerts.':
         blocked?'In-app alerts are on. Allow notifications in your browser for device alerts.':
         !push?enabled?'Keep the mall open to receive notifications for available deliveries.':'Enable browser notifications while the mall is open.':
         enabled?'You’ll get notifications for new jobs while online and for pickups on accepted orders.':
         'Get notified of new orders even when the app is closed.'}</small></div>
     </div>
     {ready&&!blocked&&<button className="outlineBtn" onClick={toggle} disabled={busy}>{busy?'Please wait…':enabled?'Disable notifications':'Enable notifications'}</button>}
   </div>
   {error&&<small role="alert">{error}</small>}
 </section>
}

export function Offers({orders,show}){
 const jobs=orders.filter(offered)
 if(!jobs.length)return null
 return <section className="jobNotice" role="status">
   <span className="alertIcon"><BellRing/></span>
   <div className="fill"><b>{jobs.length===1?'Delivery available':jobs.length+' deliveries available'}</b>
    <small>{jobs.length===1?jobs[0].shop+' · '+short(jobs[0].id):'The first driver to accept each order gets the delivery.'}</small></div>
   <button className="black" onClick={()=>show(jobs[0])}>{jobs.length===1?'View order':'View orders'}</button>
 </section>
}

export function useOrderUpdates({data,mod,refresh,moving,savingCount,view,notify,openDriver}){
 const latest=useRef()
 latest.current={data,notify,refresh,openDriver}
 const member=data?.member,driver=member?.role==='driver'
 const [stale,setStale]=useState(false)
 useEffect(()=>{
   setStale(false)
   if(!member||(!driver&&!['dashboard','orders','account'].includes(mod)))return
   let disposed=false,running=false,lastFull=Date.now(),timer
   const key=session()
   const live=()=>!disposed&&key&&key===session()&&!moving.current&&!savingCount.current
   async function poll(force=false){
     if(!live()||running)return
     if(document.hidden&&!(driver&&!latest.current.data.devicePush&&localEnabled(member.id)))return
     running=true
     try{
       if(!force&&latest.current.data.dispatchVersion&&Date.now()-lastFull<20000){
         const pulse=await api('orderPulse',rolePayload(view.current))
         if(!live())return
         if(!ordersChanged(latest.current.data,pulse)){setStale(false);return}
       }
       if(!live())return
       await latest.current.refresh()
       if(live()){lastFull=Date.now();setStale(false)}
     }catch{if(live())setStale(true)}
     finally{running=false}
   }
   const resume=()=>poll(true)
   const message=e=>{
     if(e.data?.type==='elm:openDriver')latest.current.openDriver()
     if(driver&&e.data?.type==='elm:driverUpdate')resume()
   }
   const fast=driver||member.role==='shopper'||latest.current.data?.dispatchVersion
   timer=setInterval(()=>poll(),fast?5000:12000)
   document.addEventListener('visibilitychange',resume)
   window.addEventListener('online',resume)
   navigator.serviceWorker?.addEventListener?.('message',message)
   return()=>{
     disposed=true;clearInterval(timer)
     document.removeEventListener('visibilitychange',resume)
     window.removeEventListener('online',resume)
     navigator.serviceWorker?.removeEventListener?.('message',message)
   }
 },[member?.id,member?.role,mod])
 const previous=useRef()
 useEffect(()=>{
   const prev=previous.current
   previous.current=data
   if(!driver||prev?.member.id!==member.id)return
   const before=new Map(prev.orders.map(o=>[o.id,o]))
   const fresh=data.orders.filter(o=>offered(o)&&!before.has(o.id))
   const ready=data.orders.find(o=>o.status==='Assigned'&&['Placed','Preparing'].includes(before.get(o.id)?.status)&&before.get(o.id)?.driver)
   const cancelled=data.orders.find(o=>o.status==='Cancelled'&&before.get(o.id)?.driver&&before.get(o.id)?.status!=='Cancelled')
   if(cancelled)latest.current.notify('Order '+short(cancelled.id)+' was cancelled.')
   else if(ready)latest.current.notify(ready.shop+' · Ready for pickup')
   else if(fresh.length)latest.current.notify(fresh.length===1?'New delivery · '+fresh[0].shop:fresh.length+' new deliveries available')
   if(!data.devicePush){
     if(cancelled)localAlert(member,cancelled,'Delivery cancelled')
     if(ready)localAlert(member,ready,'Ready for pickup')
     if(fresh.length)localAlert(member,fresh[0],fresh.length===1?'New delivery available':fresh.length+' deliveries available')
   }
   if(!supported())return
   const current=new Map(data.orders.map(o=>[o.id,o]))
   const cleared=prev.orders.filter(o=>{
     const next=current.get(o.id)
     return (offered(o)&&(!next||!offered(next)))||(o.status==='Assigned'&&next?.status!=='Assigned')
   })
   if(cleared.length)navigator.serviceWorker.getRegistration().then(async sw=>{
     if(!sw)return
     for(const n of await sw.getNotifications())if(cleared.some(o=>n.tag==='elm-'+o.id))n.close()
   }).catch(()=>{})
 },[data,driver,member?.id])
 return stale
}
