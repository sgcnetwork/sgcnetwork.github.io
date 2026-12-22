// Values are cents. Both percentages use the full product subtotal once per order.
export const samplePickup={lat:-26.18,lng:27.965}
export const rates=[
 {max:3000,cents:2000},{max:5000,cents:2500},
 {max:10000,cents:3500},{max:15000,cents:4500}
]
export function validPin(pin){
 return !!pin&&Number.isFinite(pin.lat)&&Number.isFinite(pin.lng)&&
   pin.lat>=-35.2&&pin.lat<=-21.8&&pin.lng>=16&&pin.lng<=33.2
}
export const cleanPin=({lat,lng})=>({lat:+lat.toFixed(6),lng:+lng.toFixed(6)})
export function parsePin(str){
 const parts=str.trim().split(/\s*,\s*|\s+/)
 if(parts.length!==2||parts.some(x=>!/^[-+]?\d+(\.\d+)?$/.test(x)))return null
 const pin={lat:Number(parts[0]),lng:Number(parts[1])}
 return validPin(pin)?cleanPin(pin):null
}
const radius=6371000,rad=Math.PI/180
export function distanceMetres(a,b){
 if(!validPin(a)||!validPin(b))return null
 const h=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lng-a.lng)*rad/2)**2
 return Math.round(2*radius*Math.asin(Math.sqrt(Math.min(1,h))))
}
export function samplePin(start,km){
 const delta=km*1000/radius/rad
 return cleanPin({lat:start.lat+(start.lat+delta<=-21.8?delta:-delta),lng:start.lng})
}
export const prettyDistance=m=>m<1000?m+' m':(m/1000)+' km'
export const handlingFee=subtotal=>Math.floor((subtotal*15+500)/1000)
export function split(subtotal,distance_m){
 if(!Number.isSafeInteger(subtotal)||subtotal<1||subtotal>10000000)throw Error('Check your product subtotal.')
 if(!Number.isInteger(distance_m)||distance_m<0)throw Error('Choose your delivery pin.')
 const courier=rates.find(r=>distance_m<=r.max)?.cents
 if(!courier)throw Error('Outside the 15 km delivery range. Check your pin or choose a closer store.')
 const company=Math.floor((subtotal+5)/10),handling=handlingFee(subtotal)
 return {pricing_version:2,subtotal,distance_m,company,seller:subtotal-company,handling,courier,total:subtotal+handling+courier}
}
