import React,{useState,useEffect,useRef} from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {MapPin,LocateFixed,Map as MapIcon,Check} from 'lucide-react'
import {cleanPin,validPin,parsePin} from './pricing.js'
import './pins.css'

const asText=p=>p?p.lat+', '+p.lng:''
function MapEditor({initial,choose}){
 const container=useRef(),marker=useRef(),map=useRef()
 const [coords,edit]=useState(asText(initial)),[unavailable,warn]=useState(false)
 const point=parsePin(coords)
 function show(latlng,zoom=false){
  const p=cleanPin(latlng)
  edit(asText(p))
  if(marker.current)marker.current.setLatLng(p)
  else marker.current=L.marker(p,{draggable:true,autoPan:true,title:'Move pin',icon:L.divIcon({
   className:'mapDrop',html:'<span></span>',iconSize:[30,38],iconAnchor:[15,38]
  })}).addTo(map.current).on('dragend',event=>show(event.target.getLatLng()))
  if(zoom)map.current.setView(p,16)
 }
 useEffect(()=>{
  const m=map.current=L.map(container.current,{scrollWheelZoom:false,minZoom:5,maxZoom:19,attributionControl:true})
   .setView(initial||[-28.5,24.6],initial?16:5)
  m.attributionControl.setPrefix(false)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',
   attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
  }).on('tileerror',()=>warn(true)).addTo(m)
  m.on('click',e=>show(e.latlng))
  if(initial)show(initial)
  const ro=new ResizeObserver(()=>m.invalidateSize())
  ro.observe(container.current)
  return ()=>{ro.disconnect();m.remove();map.current=null;marker.current=null}
 },[])
 return <>
  <small>Zoom in and tap the map. Drag the pin to adjust it, or paste coordinates below.</small>
  <div className="pinMap" ref={container} aria-label="Location map"/>
  {unavailable&&<small>Some map tiles could not load. You can still enter coordinates.</small>}
  <label>Latitude, longitude<input autoComplete="off" placeholder="-26.180000, 27.965000" value={coords}
   onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(point)choose(point)}}}
   onChange={e=>{const value=e.target.value;edit(value)
    const p=parsePin(value)
    if(p){show(p,true);edit(value)}
   }}/></label>
  {coords&&!point&&<small role="alert">Enter a pin in South Africa using decimal degrees.</small>}
  <button type="button" className="black" disabled={!point} onClick={()=>choose(point)}><Check/>Use this pin</button>
 </>
}
export function PinPicker({label,value,onChange,onEditing,disabled=false,children}){
 const [editing,setMap]=useState(false),[busy,setBusy]=useState(false),[error,fail]=useState('')
 const request=useRef(0)
 useEffect(()=>()=>{request.current++},[])
 function toggle(open){
  setMap(open);onEditing(open);fail('')
 }
 function select(p){
  onChange(p);toggle(false)
 }
 function locate(){
  const id=++request.current
  setBusy(true);onEditing(true);fail('')
  const problem=()=>{
   if(request.current!==id)return
   fail('Location unavailable. Choose a pin on the map or paste coordinates.');setBusy(false);onEditing(editing)
  }
  if(!navigator.geolocation)return problem()
  try{navigator.geolocation.getCurrentPosition(({coords})=>{
   if(request.current!==id)return
   const p=cleanPin({lat:coords.latitude,lng:coords.longitude})
   if(!validPin(p))return problem()
   setBusy(false);select(p)
  },problem,{enableHighAccuracy:true,maximumAge:30000,timeout:12000})}catch{problem()}
 }
 return <div className="pinPicker">
  <div className="row"><MapPin size={20}/><div className="fill"><b>{label}</b>
   <small aria-live="polite">{value?asText(value):'Choose a location in South Africa'}</small></div></div>
  {children}
  <div className="pinTools">
   <button type="button" className="soft" disabled={busy||disabled} onClick={locate}><LocateFixed/>{busy?'Locating…':'Use my location'}</button>
   <button type="button" className="soft" disabled={busy||disabled} aria-expanded={editing} onClick={()=>toggle(!editing)}><MapIcon/>{editing?'Cancel edit':value?'Edit pin':'Choose on map'}</button>
  </div>
  {error&&<small role="alert">{error}</small>}
  {editing&&!busy&&<MapEditor initial={value} choose={select}/>}
 </div>
}
export function PinLink({point,children}){
 if(!validPin(point))return null
 return <a className="pinLink" target="_blank" rel="noreferrer noopener" href={'https://www.openstreetmap.org/?mlat='+point.lat+'&mlon='+point.lng+'#map=18/'+point.lat+'/'+point.lng}><MapPin size={16}/> {children}</a>
}
