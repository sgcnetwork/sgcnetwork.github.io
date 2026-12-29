import React,{useId,useState as state} from 'react'
import {MapPin,Check,MapPinned,ChevronRight,Globe2} from 'lucide-react'
import {national,provinces,towns,original,fold,tidy,validPlace,parts,areaKey,fullArea,addressError,addressText,emptyAddress} from './delivery.js'
import {friendly} from './data.js'
import './delivery.css'

const unique=items=>[...new Set(items.filter(Boolean))].sort((a,b)=>a.localeCompare(b))
export function AreaFields({area,localities=[],onChange,optional=false,service=false}){
 const id=useId()
 const [fields,set]=state(()=>parts(area))
 const {province,town,suburb}=fields
 const nearby=localities.map(parts).filter(d=>province===d.province)
 const cities=unique([...(towns[province]||[]),...nearby.map(d=>d.town)])
 const suburbs=unique([...(province==='Gauteng'&&fold(town)==='johannesburg'?original:[]),...nearby.filter(d=>fold(town)===fold(d.town)).map(d=>d.suburb)])
 function change(patch){
  const next={...fields,...patch}
  set(next);onChange?.(areaKey(next),next)
 }
 const invalid=(tidy(town)&&!validPlace(town))||(tidy(suburb)&&!validPlace(suburb))
 return <div className="zaFields">
  <input type="hidden" name="area" value={areaKey(fields)}/>
  <label>Province<select name="province" autoComplete="address-level1" required={!optional||!!town||!!suburb} value={province} onChange={e=>change({province:e.target.value,town:'',suburb:''})}>
    <option value="">Select a province</option>{provinces.map(p=><option key={p}>{p}</option>)}
  </select></label>
  <div className="pair">
   <label>City, town or village<input type="text" name="town" list={id+'towns'} autoComplete="address-level2" placeholder="Enter a place" required={!optional||!!province||!!suburb} maxLength={64} minLength={2} value={town} onChange={e=>change({town:e.target.value})}/></label>
   <label>Suburb or township<input type="text" name="suburb" list={id+'suburbs'} autoComplete="address-level3" placeholder="Optional" maxLength={64} minLength={2} value={suburb} onChange={e=>change({suburb:e.target.value})}/></label>
  </div>
  <datalist id={id+'towns'}>{cities.map(n=><option key={n} value={n}/>)}</datalist>
  <datalist id={id+'suburbs'}>{suburbs.map(n=><option key={n} value={n}/>)}</datalist>
  {invalid?<small role="alert">Use a place name with at least two characters. Enter each place separately, without commas.</small>:service?<small>Leave the suburb blank to cover the whole town. Add a suburb to serve just that neighbourhood.</small>:null}
 </div>
}
export function AddressFields({value,change,required=false,history=[]}){
 const listId=useId()
 const addresses=[...new Set(history.filter(x=>typeof x==='string'&&x.length>=3&&x.length<=200))].slice(0,8)
 const saved=address=>{
  const parts=address.split(', '),postal=parts.length>1&&/^\d{4}$/.test(parts.at(-1))?parts.pop():''
  const street=parts.shift(),unit=parts.join(', ')
  change({street,unit,postal})
 }
 const err=value.street&&addressError(value,required)

 const field=k=>({name:k,value:value[k],onChange:e=>change({...value,[k]:e.target.value})})
 return <div className="zaFields">
  {addresses.length>0&&<><datalist id={listId}>{addresses.map(x=><option key={x} value={x.split(', ')[0]}/>)}</datalist>
  <label>Use a previous delivery address<select value="" onChange={e=>{if(e.target.value)saved(e.target.value)}}><option value="">Choose an address</option>{addresses.map(x=><option key={x}>{x}</option>)}</select></label></>}
  <label>Street address or landmark<input {...field('street')} list={listId} placeholder="House number and street, stand or landmark" autoComplete="address-line1" required={required} minLength={3} maxLength={120}/></label>
  {err&&<small role="alert">{err}</small>}<div className="unitRow">
   <label>Unit, building or complex<input {...field('unit')} autoComplete="address-line2" maxLength={68} placeholder="Optional"/></label>
   <label>Postal code<input {...field('postal')} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="postal-code" title="Four digits" placeholder="Optional"/></label>
  </div>
 </div>
}
export function DeliveryForm({area,dest,localities,apply,history}){
 const [zone,choose]=state(areaKey(parts(area))),[info,change]=state(dest),[error,fail]=state('')
 const [reset,bump]=state(0)
 function save(e){
  e.preventDefault()
  const err=addressError(info,false)
  if(!zone||err){fail(!zone?'Choose a province and enter your city, town or village.':err);return}
  apply(zone,info)
 }
 return <form className="pad stack deliveryForm" onSubmit={save} onChange={()=>fail('')}>
  <div className="countryRow"><MapPinned size={21}/><div className="fill"><b>South Africa</b><small>Choose any province and type your area, even if it’s not suggested.</small></div></div>
  <AreaFields area={area} localities={localities} onChange={choose}/>
  <div className="divider"/>
  <div className="spread"><b>Delivery details</b>{!!addressText(info)&&<button type="button" className="link" onClick={()=>{change(emptyAddress);bump(reset+1);fail('')}}>Clear address</button>}</div>
  <AddressFields history={history} key={reset} value={info} change={change}/>
  <small>Enter the delivery address or leave it blank to browse. Only your area is remembered on this device.</small>
  {error&&<div className="error" role="alert">{error}</div>}
  <button className="black"><MapPin size={18}/>{addressText(info)?'Use this address':'Use this area'}</button>
  {area!==national&&<button type="button" className="allZA" onClick={()=>apply(national,emptyAddress)}><Globe2 size={18}/>Browse all of South Africa<ChevronRight size={17}/></button>}
 </form>
}

export function DriverArea({m,act,notify}){
 const [editing,edit]=state(false),[busy,set]=state(false),[err,fail]=state('')
 async function save(e){
  e.preventDefault()
  if(busy)return
  const area=new FormData(e.currentTarget).get('area')
  if(!area){fail('Enter your delivery area.');return}
  set(true);fail('')
  try{await act('driverArea',{area});edit(false);notify('Delivery area saved')}
  catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <section className="panel stack">
  <div className="spread wrapRow"><div className="row"><MapPin size={19}/><div className="fill"><small>Delivery area</small><b>{fullArea(m.area)}</b></div></div>
  {!editing&&<button className="outlineBtn" onClick={()=>{edit(true);fail('')}}>Change area</button>}</div>
  {editing&&<form className="stack" onSubmit={save}>
    <AreaFields area={m.area} service/>
    {err&&<div className="error" role="alert">{err}</div>}
    <div className="row"><button type="button" className="soft" onClick={()=>edit(false)} disabled={busy}>Cancel</button>
    <button className="black" disabled={busy}><Check size={17}/>Save delivery area</button></div>
  </form>}
 </section>
}

export function CheckoutAddress({area,dest,localities,sample,myOrder,history}){
 const [draft,change]=state(dest)
 return <div className="stack">
  <div className="row"><MapPin size={18}/><b>Delivery address</b></div>
  <AreaFields area={area} localities={localities} optional={false}/>
  <AddressFields history={history} value={draft} change={change} required={true}/>
 </div>
}
