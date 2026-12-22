export const foodCategory=category=>['Food','Pizza','Bakery'].includes(category)
export function vendorFields({kind,registered,food}){
 return [
  ['identity',kind==='passport'?'Passport':'ID'],
  ['address','Proof of address'],
  ['bank','Bank confirmation letter'],
  ...(registered?[['registration','Business registration certificate']]:[]),
  ...(food?[['safety','Food safety certificate']]:[])
 ]
}
export function vendorSubmission({kind,registered,food},photos){
 if(typeof registered!=='boolean'||typeof food!=='boolean'||!['passport','id'].includes(kind))return null
 const fields=vendorFields({kind,registered,food})
 const values=fields.map(([key])=>photos[key])
 if(values.some(x=>!x)||new Set(values).size!==fields.length)return null
 return {kind,registered,food,photos:Object.fromEntries(fields.map(([key])=>[key,photos[key]]))}
}
