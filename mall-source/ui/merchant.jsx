import {PinPicker} from './pins.jsx'
import React,{useState as state,useRef as ref} from 'react'
import {Camera,Plus,ImagePlus,Trash2,Pencil,Search,Eye,EyeOff,ArrowLeft,ArrowRight,Store,Check,Package,MapPin,Clock3,ShoppingBag} from 'lucide-react'
import {AreaFields} from './delivery.jsx'
import {cats,money,photo,friendly,withCover} from './data.js'
import {foodCategory} from './vendor.js'
import {randToCents} from './ledger.js'
const options=list=>list.map(x=><option key={x}>{x}</option>)
export async function resize(file,limit,width){
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>8e6)throw Error('Choose a JPG, PNG or WebP under 8 MB.')
 const img=await createImageBitmap(file)
 try{
  for(const edge of [width,width*.72,width*.5,width*.36]){
   const factor=Math.min(1,edge/Math.max(img.width,img.height))
   const canvas=document.createElement('canvas')
   canvas.width=Math.ceil(img.width*factor);canvas.height=Math.ceil(img.height*factor)
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   for(const quality of [.88,.75,.58,.45]){
    let url=canvas.toDataURL('image/webp',quality)
    if(!url.startsWith('data:image/webp;'))url=canvas.toDataURL('image/jpeg',quality)
    if(url.length<limit)return url
   }
  }
  throw Error('Choose a smaller photo.')
 }finally{img.close()}
}
function PhotoField({title,src,save,wide=false,product=false}){
 const [err,fail]=state(''),[busy,set]=state(false)
 const file=ref()
 async function change(f){
   set(true);fail('')
   try{
    if(f&&!['image/jpeg','image/webp','image/png'].includes(f.type))throw Error('Choose a JPG, PNG or WebP.')
    await save(f?await resize(f,product?42000:82500,product?680:wide?1240:760):null)
   }catch(e){fail(e.name==='InvalidStateError'?'This image could not be opened. Try another photo.':friendly(e))}
   finally{set(false);if(file.current)file.current.value=''}
 }
 return <div className={'photoField'+(wide?' bannerField':'')}>
   <input hidden type="file" ref={file} aria-label={title+' file'} accept="image/jpeg,image/png,image/webp" onChange={e=>{if(e.target.files[0])change(e.target.files[0])}}/>
   <button type="button" className="photoTarget" onClick={()=>file.current.click()} aria-label={(src?'Replace ':'Upload ')+title} disabled={busy}>
    {src?<img alt={title} src={src}/>:<ImagePlus size={27}/>}<span><Camera size={15}/>{busy?'Saving…':title}</span>
   </button>
   {src&&<button type="button" className="imageRemove circle" title="Remove" aria-label={'Remove '+title} disabled={busy} onClick={()=>{if(product||confirm('Remove this store picture?'))change(null)}}><Trash2/></button>}
   {err&&<small role="alert">{err}</small>}
 </div>
}
export function StoreEditor({m,docs,managed,act,notify}){
 const [error,fail]=state(''),[busy,set]=state(false)
 const [pin,choose]=state(m.pickup_pin||null),[editing,setEditing]=state(false)
 const pictures=m.store_images||{}
 async function save(e){
  e.preventDefault();if(busy)return
  const changes=Object.fromEntries(new FormData(e.currentTarget))
  changes.listed=changes.listed==='on'
  if(editing)return fail('Confirm the new pickup pin or cancel the edit.')
  if(pin)changes.pickupPin=pin
  else if(!managed||changes.listed)return fail('Set a pickup pin to list this store.')
  if(docs&&!docs.food&&!docs.returned&&foodCategory(changes.category)){
   if(!confirm('This category requires a food safety certificate. Your public listing will pause until the owner approves the updated documents. Continue?'))return
  }else if(managed&&!m.listed&&changes.listed&&!confirm(docs?.approved?'List this store and its available products in the mall?':'Save these settings and open the vendor document form?'))return
  set(true);fail('')
  try{await act('saveStore',changes);notify('Store details saved')}
  catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <div className="editorGrid">
  <section className="panel stack">
   <div><h3>Store pictures</h3><small>Pictures save on upload. JPG, PNG or WebP up to 8 MB.</small></div>
   <div className="mediaGrid">{[['cover','Cover photo'],['logo','Logo'],['gallery1','Photo 1'],['gallery2','Photo 2']].map(([slot,title])=><PhotoField key={slot} title={title} wide={slot==='cover'} src={pictures[slot]} save={async photo=>{await act('storeImage',{slot,photo});notify(photo?'Store picture saved':'Store picture removed')}}/>)}</div>
   <small>Use a landscape cover for your store card. The logo and gallery also appear inside your shop.</small>
  </section>
  <form onSubmit={save} className="panel stack">
   <h3>Store details</h3>
   <div className="pair"><label>Store name<input name="shop" required defaultValue={m.shop} minLength={2} maxLength={60}/></label><label>Category<select name="category" defaultValue={m.category}>{options(cats)}</select></label></div>
   <label>About the store<textarea rows={4} defaultValue={m.about} name="about" maxLength={480} placeholder="What do you sell? What makes your shop special?"/></label>
   <label>Trading hours<input name="hours" maxLength={140} defaultValue={m.hours} placeholder="Mon–Sat 08:00–18:00"/></label>
   <div className="divider"/>
   <h3>Contact & collection</h3>
   <div className="pair"><label>Contact name<input name="name" required defaultValue={m.name} minLength={2} maxLength={70}/></label><label>Mobile number<input type="tel" name="phone" required defaultValue={m.phone} maxLength={16}/></label></div>
   <AreaFields area={m.area} service/>
   <label>Pickup address<input name="pickup" required minLength={5} maxLength={180} defaultValue={m.pickup}/></label>
   <small>Only the area appears on the public store page. Check the pin when you change the address.</small>
   <PinPicker label="Store pickup pin" value={pin} onChange={choose} onEditing={setEditing} disabled={busy}>
    <small>Match the pickup address. The mall uses this pin to calculate the delivery fee. A pin is required for a public listing.</small>
   </PinPicker>
   {managed&&<><label className="check"><input type="checkbox" name="listed" defaultChecked={m.listed}/>List this store in the mall</label><small>Public listings require approved vendor documents. Leave this off for a private test store.</small></>}
   {error&&<div role="alert" className="error">{error}</div>}
   <button className="black" disabled={busy||editing}><Check/>{busy?'Saving…':'Save store details'}</button>
  </form>
 </div>
}

function ProductForm({p,act,close,notify}){
 const [main,first]=state(p.photo||null),[alt,second]=state(p.alt_photo||null)
 const [busy,set]=state(false),[err,fail]=state(''),[price,update]=state(p.price?p.price/100:'')
 async function save(e){
  e.preventDefault();if(busy)return
  if(e.currentTarget.querySelector('.photoTarget:disabled')){fail('Wait for the pictures to finish loading.');return}
  const values=Object.fromEntries(new FormData(e.currentTarget))
  set(true);fail('')
  try{
   let image=main||alt,otherPhoto=main?alt:null
   if(otherPhoto&&image.length>42500)image=await resize(new Blob([Uint8Array.from(atob(image.split(',')[1]),ch=>ch.charCodeAt(0))],{type:image.slice(5,image.indexOf(';'))}),42000,680)
   await act('saveProduct',{...values,id:p.id,price:randToCents(price),stockQty:values.stockQty===""?null:Number(values.stockQty),available:values.available==='on',photo:image,otherPhoto})
   notify('Product saved. New or changed listings need owner review.');close()
  }catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <form className="panel stack" onSubmit={save}>
  <div className="spread"><h3>{p.id?'Edit product':'New product'}</h3><button type="button" className="link" onClick={close}>Back to products</button></div>
  <div className="productForm">
   <div className="stack"><b>Product pictures</b><div className="pair photoPair"><PhotoField product title="Main photo" src={main} save={first}/><PhotoField product title="Extra photo" src={alt} save={second}/></div>
    <small>Upload up to two images per item. Photos save with the product.</small></div>
   <div className="stack">
    <label>Product name<input name="title" required defaultValue={p.title} autoFocus minLength={2} maxLength={80}/></label>
    <div className="pair"><label>Price (R)<input name="price" type="number" required step=".01" min=".01" max="100000" value={price} onChange={e=>update(e.target.value)} placeholder="0.00"/></label>
     <label>Size or unit<input name="unit" defaultValue={p.unit_label} maxLength={45} placeholder="500 g, pair, 2 pack"/></label></div>
    <div className="pair"><label>Product family (optional)<input name="variantGroup" defaultValue={p.variant_group||''} maxLength={80} placeholder="e.g. Linen shirt"/></label><label>Variant option<input name="variantOption" defaultValue={p.variant_option||''} maxLength={80} placeholder="e.g. Blue / Medium"/></label></div><small>Use the same product family for all variants. Each option has its own price, SKU and stock.</small><label>Stock quantity (blank if untracked)<input name="stockQty" type="number" min="0" max="1000000" step="1" defaultValue={p.stock_qty??""}/></label><small>Set stock separately for each size or colour SKU.</small><label>SKU (optional)<input name="sku" defaultValue={p.sku} maxLength={45} placeholder="Your product code"/></label>
    <label>Description<textarea name="description" defaultValue={p.description} rows={5} maxLength={500} placeholder="Ingredients, colours, sizes or other details"/></label>
    <label className="check"><input type="checkbox" name="available" defaultChecked={p.available!==false}/>Available to order</label>
    {err&&<div role="alert" className="error">{err}</div>}
    <div className="row wrapRow"><button disabled={busy} className="black"><Check/>Save product</button><button type="button" className="soft" onClick={close}>Cancel</button></div>
   </div>
  </div>
 </form>
}
export function Catalogue({products,act,notify,demo=false,creating=false}){
 const [edit,change]=state(creating?{}:null),[term,query]=state(''),[filter,set]=state('All')
 const listed=p=>p.available&&(!p.moderation||p.moderation==='approved')&&p.stock_qty!==0
 const rows=products.filter(p=>(filter==='All'||listed(p)===(filter==='Listed'))&&[p.title,p.description,p.sku,p.unit_label,p.variant_group,p.variant_option].join(' ').toLowerCase().includes(term.toLowerCase().trim()))
 async function action(p,op){
  if(op==='removeProduct'&&!confirm('Delete '+p.title+'? This removes the product and photos. Past orders keep their details.'))return
  try{await act(op,{id:p.id});notify(op==='stock'?(p.available?'Product hidden':'Availability updated'):'Product deleted')}
  catch(e){notify(friendly(e))}
 }
 if(edit&&!demo)return <ProductForm p={edit} {...{act,notify}} close={()=>{change(null);query('');set('All')}}/>
 return <div className="stack">
  <div className="spread wrapRow"><div><h3>{products.length} product{products.length!==1?'s':''}</h3><small>{products.filter(listed).length} listed</small></div>{!demo&&<button className="black" onClick={()=>change({})}><Plus/>Add product</button>}</div>
  <div className="row productFilter"><div className="search fill"><Search size={17}/><input aria-label="Search products" value={term} placeholder="Search name or SKU" onChange={e=>query(e.target.value)}/></div><select aria-label="Product visibility" value={filter} onChange={e=>set(e.target.value)}>{options(['All','Listed','Hidden'])}</select></div>
  <div className="productGrid">{rows.map(p=><article className="panel productTile" key={p.id}>
    <div className="itemImage">{p.photo?<img alt={p.title} src={p.photo} loading="lazy" decoding="async"/>:<ImagePlus size={34}/>}<span className="pill">{p.moderation==='pending'?'In review':p.moderation==='rejected'?'Rejected':!p.available?'Hidden':p.stock_qty===0?'Sold out':'Listed'}</span></div>
    <div className="itemBody stack">
     <div className="spread"><b>{p.title}</b><strong>{money(p.price)}</strong></div>
     {(p.unit_label||p.sku)&&<small>{[p.unit_label,p.sku].filter(Boolean).join(' · ')}</small>}
     {p.variant_group&&<small>{p.variant_group} · {p.variant_option}</small>}<p>{p.description||'No description'}</p>{p.stock_qty!=null&&<small className={p.stock_qty<=5?"note":""}>{p.stock_qty===0?"Out of stock":p.stock_qty<=5?"Low stock · "+p.stock_qty+" left":p.stock_qty+" in stock"}</small>}
     {!demo&&<div className="row"><button className="outlineBtn" onClick={()=>change(p)}><Pencil/>Edit</button><button className="outlineBtn" onClick={()=>change({...p,id:undefined,sku:'',variant_group:p.variant_group||p.title,variant_option:'',stock_qty:null})}>Add variant</button><button className="outlineBtn" onClick={()=>action(p,'stock')}>{p.available?<EyeOff/>:<Eye/>}{p.available?'Hide':'List'}</button><button className="circle" aria-label={'Delete '+p.title} onClick={()=>action(p,'removeProduct')}><Trash2/></button></div>}
    </div>
   </article>)}</div>
   {!rows.length&&<div className="panel empty"><Package/><h3>{products.length?'No matching products':'Your catalogue is empty'}</h3><p>{products.length?'Try another search or filter.':'Add your first product with its photo, price and description.'}</p></div>}
 </div>
}

export function PublicDetails({s}){
 const h=s.schedule
 const weekly=h?.scheduled&&['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].filter((_,i)=>h.days.includes(i+1)).join(' · ')
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Johannesburg'}).format(new Date())

 return <div className="shopIntro">
  {s.images?.logo&&<img className="storeAvatar" alt={s.name+' logo'} src={s.images.logo}/>}
  <div>{s.about&&<p>{s.about}</p>}{weekly?<small><Clock3 size={15}/> {weekly} · {h.opens.slice(0,5)}–{h.closes.slice(0,5)} SAST</small>:s.hours&&<small><Clock3 size={15}/> {s.hours}</small>}{h?.until_day&&h.until_day>=today&&<small>Closed from {h.holiday} through {h.until_day}</small>}</div>
  <div className="shopGallery">{[s.images?.gallery1,s.images?.gallery2].filter(Boolean).map((src,i)=><img key={i} loading="lazy" decoding="async" alt={s.name+' photo '+(i+1)} src={src}/>)}</div>
 </div>
}
export function ProductPictures({p}){
 const [index,show]=state(0)
 const other=p.otherPhoto||p.alt_photo
 if(!p.photo)return null
 const img=<img loading="lazy" decoding="async" className="thumb" src={other&&index?other:p.photo} alt={p.title}/>
 return other?<button className="switchPicture" aria-label={'Next photo for '+p.title} onClick={()=>show(1-index)}>{img}<span>{index+1}/2</span></button>:img
}
export function PreviewStore({m,products}){
 const visible=products.filter(p=>p.available&&p.stock_qty!==0&&(!p.moderation||p.moderation==='approved'))
 const s=withCover({name:m.shop,cat:m.category,products:visible,about:m.about,hours:m.hours,images:m.store_images})
 return <section className="panel previewStore">
  <div className="shopPic"><img src={s.cover} alt={s.name}/></div>
  <div className="pad"><h2>{s.name}</h2><p>{m.category} · {m.area} · {m.active?'Open':'Closed'}</p>
   <PublicDetails s={s}/>
   {visible.map(p=><div key={p.id} className="line"><ProductPictures p={p}/><div className="fill"><b>{p.title}</b><p>{p.description}</p><small>{p.unit_label}</small></div><strong>{money(p.price)}</strong></div>)}
   {!visible.length&&<div className="empty">List a product to show it in your store.</div>}
  </div>
 </section>
}
