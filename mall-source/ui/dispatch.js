// The store can still be preparing a delivery after a driver has claimed it.
export const collecting='ORDER TO BE COLLECTED'
export const delivering='DELIVERY IN PROGRESS'
export const offered=o=>!o.driver&&['Placed','Preparing','Ready'].includes(o.status)
export function deliveryLabel(o){
 if(o.status==='Delivered'||o.status==='Cancelled')return o.status
 return offered(o)?collecting:delivering
}
export function deliveryStage(o){
 if(o.status==='Placed')return 'Waiting for the store to accept'
 if(o.status==='Preparing')return 'The store is preparing the order'
 if(o.status==='Ready'||o.status==='Assigned')return 'Ready for pickup'
 if(o.status==='On the way')return 'On the way to the shopper'
 return ''
}
export function driverAction(o){
 if(offered(o))return ['Accept delivery','Assigned']
 if(o.status==='Assigned')return ['Confirm pickup','On the way']
 if(o.status==='On the way')return ['Complete delivery','Delivered']
 return null
}
export function previewUpdate(o,status){
 const claim=status==='Assigned'
 if(claim&&!offered(o))throw Error('This delivery is no longer available.')
 if(claim&&o.status!=='Ready')status=o.status
 else if(status==='Ready'&&o.driver)status='Assigned'
 return {...o,status,updated:new Date().toISOString(),...(claim?{driver:'demo',driverName:'Sample driver'}:{})}
}
export function ordersChanged({member,orders},pulse){
 if(!pulse.open||['state','area','active','listed'].some(k=>member[k]!==pulse[k]))return true
 const active=orders.filter(o=>!['Cancelled','Delivered'].includes(o.status))
 return active.length!==Object.keys(pulse.open).length||active.some(o=>pulse.open[o.id]!==o.status+(o.driver?'+':''))
}
