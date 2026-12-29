import React,{useEffect,useState} from 'react'
import {CreditCard,Lock} from 'lucide-react'
import {PinPicker} from './pins.jsx'
import {CheckoutAddress} from './delivery.jsx'
import {fullArea} from './delivery.js'
import {PrivateBadge} from './owner.jsx'
import {api,friendly,money,rolePayload} from './data.js'
import {distanceMetres,handlingFee,prettyDistance,rates,samplePickup,samplePin,split} from './pricing.js'

function RateGuide(){
 return <details><summary>Delivery rates by straight-line distance</summary>
  {rates.map(({max,cents},i)=><div key={max} className="spread">
   <span>{i?'Over '+rates[i-1].max/1000+' km to ':'Up to '}{max/1000} km</span><b>{money(cents)}</b>
  </div>)}
  <small>From the store pin to your delivery pin, rounded to the nearest metre. We deliver up to 15 km.</small>
  <small>Handling is 1.5% of products only, with no minimum.</small>
 </details>
}
export function Fees({total,quote,cartOnly=false,children}){
 return <div className="quoteBox">
  <div className="spread"><span>Products</span><b>{money(total)}</b></div>
  <div className="spread"><span>SGC Network handling · 1.5%</span><b>{money(quote?.handling??handlingFee(total))}</b></div>
  <div className="spread"><span>Delivery{quote?' · '+prettyDistance(quote.distance_m):''}</span><b>{quote?money(quote.courier):cartOnly?'R20–R45':'—'}</b></div>
  {cartOnly&&<small>Set the delivery pin at checkout for the exact fee.</small>}
  <RateGuide/>
  {children}
  {quote&&<div className="spread quoteTotal"><b>Total including fees</b><h3>{money(quote.total)}</h3></div>}
 </div>
}
export function Checkout({history,prep,live,cart,total,myOrder,ownStore,area,actionRole,dest,localities,busy,order}){
 const {store,items}=cart
 const [pin,choose]=useState(null)
 const [editing,setEditing]=useState(false),[attempt,retry]=useState(0),[result,setResult]=useState(null),[route,setRoute]=useState(null),[routeBusy,setRouteBusy]=useState(false)
 const current=result?.pin===pin&&result?.cart===cart&&result?.attempt===attempt?result:null
 const quote=current?.quote
 useEffect(()=>{
  if(!pin)return
  let cancelled=false
  async function getQuote(){
   try{
    const value=await api('quoteDelivery',rolePayload(actionRole,{id:cart.id,vendor:store.id,items,area:store.area,dropoffPin:pin}))
    if(!cancelled)setResult({pin,cart,attempt,quote:value})
   }catch(e){if(!cancelled)setResult({pin,cart,attempt,error:friendly(e)})}
  }
  getQuote()
  return ()=>{cancelled=true}
 },[cart,pin,attempt,actionRole])
 async function estimateRoad(){
  if(!pin||routeBusy)return;setRouteBusy(true)
  try{const value=await api('routeEstimate',{vendor:store.id,area:store.area,dropoffPin:pin});setRoute({pin,value})}
  catch(e){setRoute({pin,value:{available:false,reason:friendly(e)}})}
  finally{setRouteBusy(false)}
 }
 const road=route?.pin===pin?route.value:null
 const ready=quote&&!busy&&!editing&&live
 return <form className="pad stack" onSubmit={e=>{e.preventDefault();if(ready)order(e,pin,quote)}}>
  <h3>{store.name}</h3>
  <div className="notice"><Lock/><div><b>{live?'Secure payment with PayFast':'Payments paused'}</b><p>{live?'Pay in rand on PayFast. We send the order to the store and drivers after payment is confirmed.':'This store cannot accept payment yet.'}</p></div></div>
  <div className="checkoutArea"><small>This store delivers to</small><b>{fullArea(store.area)}</b></div>
  {prep&&<p className="note">Store preparation · approximately {prep} minutes before collection</p>}<CheckoutAddress {...{area,dest,localities,history}}/>
  <PinPicker label="Delivery pin" value={pin} onChange={choose} onEditing={setEditing} disabled={busy}><small>Set the pin at your delivery address. Only your assigned driver sees it once the store is ready.</small></PinPicker>
  {pin&&!editing&&<div className="note stack"><b>Road distance and driving time</b><small>The map pin works without a routing service. Fees use straight-line distance. Road estimates require an available provider and exclude live traffic.</small><button type="button" className="soft" disabled={routeBusy} onClick={estimateRoad}>{routeBusy?'Estimating…':'Estimate road route'}</button>{road&&(road.available?<p>{prettyDistance(road.distance_m)} · approximately {Math.max(1,Math.ceil(road.duration_s/60))} minutes driving{prep?' · about '+(prep+Math.ceil(road.duration_s/60))+' min including preparation, excluding driver wait':''}</p>:<small>{road.reason==='Road routing provider not configured'?'No road estimate yet. Use the address, map pin and straight-line fee below.':road.reason||'Road route unavailable.'}</small>)}</div>}
  {items.map(p=><div className="spread" key={p.id}><span>{p.qty} × {p.title}</span><b>{money(p.qty*p.price)}</b></div>)}
  <div aria-live="polite"><Fees total={total} quote={editing?null:quote}>
   {current?.error&&!editing&&<small role="alert">{current.error}</small>}
   {(editing||!pin||!current)&&<small>{editing?'Confirm or cancel the pin change.':pin?'Calculating delivery…':'Set a delivery pin to see the total.'}</small>}
   {pin&&current&&!editing&&<button type="button" disabled={busy} className="link" onClick={()=>retry(n=>n+1)}>Refresh delivery fee</button>}
  </Fees></div>
  <button className="black" disabled={!ready}><Lock size={17}/>{busy?'Opening PayFast…':!live?'Payments paused':ready?'Pay '+money(quote.total)+' with PayFast':'Pay with PayFast'}</button>
 </form>
}
