export const header='sku,title,price,stock,unit,description'
export function parseProducts(csv){
 const data=csv.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
 const separator=data.split('\n')[0].includes(';')?';':','
 const rows=[],seen=new Set()
 let row=[],quoted=false,after=false,col=''
 for(let i=0;i<=data.length;i++){
  const c=data[i]??'\n'
  if(quoted){
   if(c!=='"')col+=c
   else if(data[i+1]==='"'){col+='"';i++}
   else{quoted=false;after=true}
  }else if(c===separator||c==='\n'){
   row.push(col.trim());col='';after=false
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(c==='"'&&!col&&!after)quoted=true
  else if(c==='"'||after&&c.trim())throw Error('Check quotation marks on row '+(rows.length+1)+'.')
  else col+=c
 }
 if(quoted)throw Error('Close the last quoted field.')
 if(rows.shift()?.join(',').toLowerCase()!==header)throw Error('Use the template headings in their original order.')
 if(!rows.length||rows.length>60)throw Error('Choose a CSV with 1 to 60 products.')
 return rows.map((r,i)=>{
  const [sku,title,rand,qty,unit,description]=r
  const price=Math.round(Number(rand?.replace(',','.'))*100),stock=Number(qty)
  if(r.length!==6||!sku||sku.length>45||seen.has(sku.toLowerCase())||title.length<2||title.length>80||unit.length>45||description.length>500||!/^\d+([,.]\d{1,2})?$/.test(rand)||price<1||price>1e7||!/^\d{1,7}$/.test(qty)||stock>1e6)throw Error('Check row '+(i+2)+'. Use a unique SKU, product name, price in rand and whole stock quantity.')
  seen.add(sku.toLowerCase())
  return {sku,title,price,stock,unit,description}
 })
}
const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function productMatch(store,term,filter){
 const terms=normal(term).split(/\s+/).filter(Boolean)
 const shop=normal([store.name,store.cat,store.area].join(' '))
 const fits=p=>{
  const text=normal([shop,p.title,p.description,p.variantGroup,p.variantOption,p.unit].join(' '))
  return terms.every(t=>text.includes(t))&&(!filter.min||p.price>=100*Number(filter.min))&&(!filter.max||p.price<=100*Number(filter.max))
 }
 const products=store.products.filter(fits)
 return {products,show:products.length>0||(!filter.min&&!filter.max&&terms.every(t=>shop.includes(t)))}
}
export function rebuildCart(store,items){
 const ready=[],issues=[]
 for(const item of items){
  const p=store.products.find(p=>p.id===item.id)
  if(!p||p.stock===0){issues.push(item.title+' is unavailable');continue}
  const qty=Math.min(item.qty,p.stock??30,30)
  if(qty!==item.qty)issues.push(p.title+' reduced to '+qty)
  if(item.price!==p.price)issues.push(p.title+' price changed')
  ready.push({id:p.id,title:p.title+(p.variantOption?' — '+p.variantOption:''),price:p.price,qty})
 }
 return {items:ready,issues}
}
