import React,{useState as state} from 'react'
import {ShieldCheck,ShoppingBag,Store,Bike,Settings2,ChevronRight,ArrowRight,LockKeyhole,ReceiptText} from 'lucide-react'
import {roles,cats,friendly} from './data.js'

const views={owner:ShieldCheck,shopper:ShoppingBag,vendor:Store,driver:Bike}

export function RoleBar({role,switchTo,disabled,home=false}){
 return <div className={'roleBar'+(home?' atHome':'')}>
  <div className="roleHeading"><b>Owner access</b><small>{disabled?'Switching…':'Switch view'}</small></div>
  <div className="roleChoices" role="group" aria-label="Switch view" aria-busy={disabled}>
   {Object.entries(views).map(([value,Icon])=><button key={value} type="button" aria-pressed={role===value}
    disabled={disabled} onClick={()=>switchTo(value)}><Icon size={18}/>{roles[value]}</button>)}
  </div>
  {home&&<div className="shopLinks"><button onClick={()=>switchTo('shopper','store')} disabled={disabled}><Store/>My store</button><button onClick={()=>switchTo('shopper','orders')} disabled={disabled}><ReceiptText/>My orders</button></div>}
 </div>
}

export function OwnerTools({member:m,store,act,switchTo,notify}){
 const [settings,open]=state(false),[busy,saving]=state(false),[err,fail]=state('')
 const vendor=m.role==='vendor',owner=m.role==='owner'
 async function apply(e){
   e.preventDefault()
   if(busy)return
   const values=Object.fromEntries(new FormData(e.currentTarget))
   const listed=values.listed==='on'
   if(listed&&!m.listed&&!confirm(vendor?'List this store and all available products for shoppers in '+m.area+'?':'Show available mall jobs in '+m.area+'? You still choose which jobs to accept.'))return
   fail('');saving(true)
   try{
    await act('ownerProfile',{...values,listed})
    open(false);notify(vendor?'Store settings saved':'Driver settings saved')
   }catch(e){fail(friendly(e))}finally{saving(false)}
 }
 if(owner)return <button className="ownerTrial" onClick={()=>switchTo('shopper','store')}>
  <span className="circle"><ShoppingBag/></span>
  <span className="fill"><b>{store?'Shop my store':'Try a full order'}</b>
   <small>{store?'Orders you place at your store stay private.':'Start with a R100 meal. Switch to Vendor to prepare it, then Driver to deliver it.'}</small></span>
  <ChevronRight size={20}/>
 </button>
 return <div className="ownerTools">
  <div className="spread">
   <div className="fill"><b>{vendor?m.listed?'Listed in the mall':'Private store':m.listed?'Mall deliveries enabled':'Private deliveries'}</b>
    <small>{vendor?m.listed?'Available products are visible in '+m.area+'.':'Only you can see your store and products.':m.listed?'Go online to see jobs in '+m.area+'.':'Only your own test orders appear here.'}</small>
   </div>
   <button type="button" className="circle" aria-label={vendor?'Store settings':'Driver settings'} aria-expanded={settings} onClick={()=>{open(!settings);fail('')}}><Settings2/></button>
  </div>
  {settings?<form className="stack" onSubmit={apply}>
    {vendor?<><label>Store name<input name="shop" required minLength={2} maxLength={60} defaultValue={m.shop}/></label>
     <label>Category<select name="category" defaultValue={m.category}>{cats.map(c=><option key={c}>{c}</option>)}</select></label>
     <label>Pickup address in {m.area}<input name="pickup" required minLength={5} maxLength={180} defaultValue={m.pickup}/></label></>:
     <><label>Driver name<input name="name" required minLength={2} maxLength={70} defaultValue={m.name}/></label>
     <label>Vehicle<select name="vehicle" defaultValue={m.vehicle}>{['Bicycle','Motorbike','Scooter','Car','Van'].map(v=><option key={v}>{v}</option>)}</select></label></>}
    <label className="check"><input type="checkbox" name="listed" defaultChecked={m.listed}/>{vendor?'List this store in the mall':'Include other mall deliveries'}</label>
    <small>{vendor?'Before listing, replace the sample name and address. Edit or hide the starter item under Products.':'Mall deliveries require an ID or passport and a driver’s licence. Save to open the upload form. Private test orders do not require documents.'}</small>
    {err&&<div className="error" role="alert">{err}</div>}
    <div className="row"><button type="button" disabled={busy} className="soft" onClick={()=>open(false)}>Cancel</button><button disabled={busy} className="black fill">{busy?'Saving…':'Save settings'}</button></div>
  </form>:vendor?<button className="roleLink" onClick={()=>switchTo('shopper','store')}>Shop my store <ArrowRight/></button>:null}
 </div>
}

export function NextRole({role,order:o,switchTo}){
 if(!o.practice||!switchTo)return null
 const preparing=['Placed','Preparing'].includes(o.status)
 if(o.status==='Cancelled')return null
 if(o.status==='Delivered')return role==='owner'?null:<button className="roleLink" onClick={()=>switchTo('owner','commissions')}>View owner commissions <ArrowRight/></button>
 if(role==='driver'&&o.status==='On the way')return <button className="roleLink" onClick={()=>switchTo('shopper','orders')}>View code as shopper <ArrowRight/></button>
 const next=[preparing?'vendor':'driver']
 return next.filter(r=>r!==role).map(r=><button key={r} className="roleLink" onClick={()=>switchTo(r,'private')}>Continue as {roles[r].toLowerCase()} <ArrowRight/></button>)
}

export function PrivateBadge(){
 return <span className="privateFlag"><LockKeyhole size={13}/>Private test</span>
}
