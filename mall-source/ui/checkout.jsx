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
export function Checkout({live,cart,total,myOrder,ownStore,area,actionRole,dest,localities,busy,order}){
 const {store,items}=cart
 const test=store.demo||myOrder
 const origin=myOrder&&ownStore?.pickup_pin||samplePickup
 const [pin,choose]=useState(()=>test?samplePin(origin,Number(store.km)||2):null)
 const [editing,setEditing]=useState(false),[attempt,retry]=useState(0),[result,setResult]=useState(null)
 const current=result?.pin===pin&&result?.cart===cart&&result?.attempt===attempt?result:null
 const quote=current?.quote
 useEffect(()=>{
  if(!pin)return
  let cancelled=false
  async function getQuote(){
   try{
    const value=store.demo?split(total,distanceMetres(origin,pin)):
     await api('quoteDelivery',rolePayload(actionRole,{vendor:store.id,items,area:store.area,dropoffPin:pin}))
    if(!cancelled)setResult({pin,cart,attempt,quote:value})
   }catch(e){if(!cancelled)setResult({pin,cart,attempt,error:friendly(e)})}
  }
  getQuote()
  return ()=>{cancelled=true}
 },[cart,pin,attempt,actionRole])
 const ready=quote&&!busy&&!editing&&(test||live)
 return <form className="pad stack" onSubmit={e=>{e.preventDefault();if(ready)order(e,pin,quote)}}>
  <h3>{store.name}</h3>{myOrder&&<PrivateBadge/>}
  {test?<div className="notice"><CreditCard/><div><b>In-app test payment</b><p>No money moves and no delivery will be sent. Use a fictional address and pin while testing.</p></div></div>:
    <div className="notice"><Lock/><div><b>{live?'Secure payment with PayFast':'Payments paused'}</b>
    <p>{live?'Pay in rand on PayFast. You may see SGC Network as the merchant. We send the order to the store and drivers after payment is confirmed.':'You can review prices now. This store cannot accept payment yet.'}</p></div></div>}
  {!store.demo&&<div className="checkoutArea"><small>This store delivers to</small><b>{fullArea(store.area)}</b></div>}
  <CheckoutAddress sample={store.demo} {...{area,dest,myOrder,localities}}/>
  <PinPicker label="Delivery pin" value={pin} onChange={choose} onEditing={setEditing} disabled={busy}>
   {test?<><small>Try a sample delivery pin{!myOrder||!ownStore?.pickup_pin?' from a sample pickup point':''}.</small>
    <div className="samplePins">{[2,4,8,12].map(km=><button type="button" key={km} aria-pressed={quote?.distance_m===km*1000} disabled={editing||busy} onClick={()=>choose(samplePin(origin,km))}>{km} km</button>)}</div></>:
    <small>Set the pin at your delivery address. Only your assigned driver sees it once the store is ready.</small>}
  </PinPicker>
  {items.map(p=><div className="spread" key={p.id}><span>{p.qty} × {p.title}</span><b>{money(p.qty*p.price)}</b></div>)}
  <div aria-live="polite"><Fees total={total} quote={editing?null:quote}>
   {current?.error&&!editing&&<small role="alert">{current.error}</small>}
   {(editing||!pin||!current)&&<small>{editing?'Confirm or cancel the pin change.':pin?'Calculating delivery…':'Set a delivery pin to see the total.'}</small>}
   {!store.demo&&pin&&current&&!editing&&<button type="button" disabled={busy} className="link" onClick={()=>retry(n=>n+1)}>Refresh delivery fee</button>}
  </Fees></div>
  <button className="black" disabled={!ready}><Lock size={17}/>{busy?(test?'Placing order…':'Opening PayFast…'):test?(ready?'Place test order · '+money(quote.total):'Place test order'):!live?'Payments paused':ready?'Pay '+money(quote.total)+' with PayFast':'Pay with PayFast'}</button>
 </form>
}
