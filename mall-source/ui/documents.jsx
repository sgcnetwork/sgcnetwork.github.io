import React,{useState,useEffect,useRef} from 'react'
import {Camera,Check,CheckCircle2,Clock,Eye,EyeOff,LockKeyhole,RefreshCw,Upload,X,ZoomIn,ZoomOut} from 'lucide-react'
import {api,friendly} from './data.js'
import {foodCategory,vendorFields,vendorSubmission} from './vendor.js'
import {saDate} from './ledger.js'

const identityName=kind=>kind==='passport'?'Passport':'ID'
const licenceName='Driver’s licence'
const url=value=>'data:image/jpeg;base64,'+value
const types=['image/jpeg','image/png','image/webp']

// Re-encode only the pixels. The file name and original metadata stay on the device.
async function prepare(file){
 if(!types.includes(file.type)||!file.size||file.size>10000000)throw Error('Choose a JPG, PNG or WebP photo up to 10 MB.')
 let image
 try{image=await createImageBitmap(file)}catch{throw Error('This photo could not be opened. Choose another JPG, PNG or WebP.')}
 const canvas=document.createElement('canvas')
 try{
   const long=Math.max(image.width,image.height),short=Math.min(image.width,image.height)
   if(long<480||short<240)throw Error('This photo is too small. Take a closer photo of the full document.')
   for(const edge of [1920,1600,1280]){
     const scale=Math.min(1,edge/long)
     canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale)
     if(Math.min(canvas.width,canvas.height)<240)throw Error('Crop the photo to show just the full document.')
     const ctx=canvas.getContext('2d')
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
     ctx.drawImage(image,0,0,canvas.width,canvas.height)
     for(const q of [.9,.8,.7]){
       const jpg=canvas.toDataURL('image/jpeg',q)
       if(jpg.startsWith('data:image/jpeg;base64,')&&jpg.length<=983063)return jpg.slice(23)
     }
   }
   throw Error('Choose a smaller, clearer photo.')
 }finally{image.close();canvas.width=canvas.height=0}
}

function DocumentField({title,photo,select,disabled}){
 const file=useRef(null)
 const [error,fail]=useState(''),[busy,set]=useState(false)
 async function choose(e){
   const input=e.target.files?.[0]
   if(!input)return
   e.target.value=''
   set(true);fail('');select('')
   try{select(await prepare(input))}catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <div className="docField">
  <div className="spread"><b>{title}</b>
    {photo&&<button type="button" className="circle" disabled={disabled} aria-label={'Remove '+title} onClick={()=>select('')}><X size={16}/></button>}
  </div>
  <input type="file" hidden ref={file} aria-label={title+' photo'} accept={types.join(',')} onChange={choose} disabled={disabled||busy}/>
  <button className="docPick" disabled={disabled||busy} type="button" onClick={()=>file.current.click()} aria-label={(photo?'Replace ':'Choose ')+title+' photo'}>
    {photo?<img src={url(photo)} alt={title+' preview'}/>:<Camera size={26}/>}
    <span>{busy?'Preparing photo…':photo?'Replace photo':'Choose photo'}</span>
  </button>
  {error&&<small role="alert">{error}</small>}
 </div>
}

export function DriverDocuments({docs,member,act,check,managed}){
 const [replace,edit]=useState(false),[kind,choose]=useState(docs?.kind||'id')
 const [identity,setId]=useState(''),[licence,setLicence]=useState('')
 const [busy,set]=useState(false),[err,fail]=useState('')
 const submitted=docs&&!docs.returned
 if(docs?.approved)return <div className="notice"><CheckCircle2 size={19}/><div><b>Driver documents approved</b><small>{identityName(docs.kind)} and driver’s licence reviewed on {saDate(docs.approved)}. Photos removed.</small></div></div>
 if(submitted&&!replace)return <section className="panel stack formMax" role="status">
   <div className="row"><Clock/><h3>Documents awaiting review</h3></div>
   <p>{identityName(docs.kind)} and driver’s licence received on {saDate(docs.submitted)}. The mall owner must approve them before you can take new mall deliveries.</p>
   {managed&&<small>Switch to Owner and open Drivers to review the photos.</small>}
   <div className="row wrapRow"><button className="black" onClick={check}>Check status</button>
    <button className="soft" onClick={()=>edit(true)}>Replace documents</button></div>
 </section>
 async function submit(e){
   e.preventDefault()
   if(busy||!identity||!licence||identity===licence)return
   set(true);fail('')
   try{
     await act('uploadDriverDocuments',{kind,identity,licence})
     setId('');setLicence('');edit(false)
   }catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <form className="panel stack formMax driverDocs" onSubmit={submit}>
   <div className="spread wrapRow"><h3>{replace?'Replace documents':'Upload driver documents'}</h3>
     <span className="pill"><LockKeyhole size={14}/>Private review</span></div>
   {docs?.returned&&<div role="alert" className="notice">The owner requested new photos. Make sure all four corners and the text are visible.</div>}
   <p>{member.state==='pending'?'Step 2 of 2. ':''}Send one clear photo of your ID or passport and one of your driver’s licence. Show the side with your photo and details.</p>
   <div role="group" aria-label="Identity document" className="docChoice">
     {['id','passport'].map(k=><button key={k} type="button" disabled={busy} aria-pressed={kind===k} onClick={()=>{if(k!==kind){choose(k);setId('');fail('')}}}>
       {k===kind&&<Check size={16}/>}{identityName(k)}</button>)}
   </div>
   <div className="docPair">
    <DocumentField key={kind} title={identityName(kind)} photo={identity} select={v=>{setId(v);fail('')}} disabled={busy}/>
    <DocumentField title={licenceName} photo={licence} select={v=>{setLicence(v);fail('')}} disabled={busy}/>
   </div>
   <small>JPG, PNG or WebP up to 10 MB each. Only the mall owner can open submitted photos to review your application. The app removes the photos after a decision.</small>
   <small>Test marketplace. Use sample documents when testing.</small>
   {identity&&identity===licence&&<div className="error" role="alert">Choose a different photo for each document.</div>}
   {err&&<div role="alert" className="error">{err}</div>}
   <div className="row wrapRow">
    <button className="black" disabled={busy||!identity||!licence||identity===licence}><Upload/>{busy?'Uploading…':'Submit documents'}</button>
    {replace&&<button type="button" className="soft" disabled={busy} onClick={()=>{edit(false);setId('');setLicence('');fail('')}}>Cancel</button>}
   </div>
 </form>
}

function YesNo({title,value,onChange,disabled}){
 return <div className="docQuestion">
   <b>{title}</b>
   <div role="group" aria-label={title} className="docChoice">
    {[true,false].map(v=><button key={String(v)} type="button" disabled={disabled} aria-pressed={value===v} onClick={()=>onChange(v)}>
      {value===v&&<Check size={15}/>}{v?'Yes':'No'}</button>)}
   </div>
 </div>
}

export function VendorDocuments({docs,member,act,check,managed}){
 const [replace,edit]=useState(false),[kind,choose]=useState(docs?.kind||'id')
 const [registered,business]=useState(docs?.registered??null),[declared,declare]=useState(docs?.food??null)
 const [photos,save]=useState({}),[busy,set]=useState(false),[err,fail]=useState('')
 const automatic=foodCategory(member.category),food=automatic||declared
 const required=vendorFields({kind,registered,food})
 const picked=required.map(([key])=>photos[key]).filter(Boolean)
 const duplicate=new Set(picked).size!==picked.length
 const ready=vendorSubmission({kind,registered,food},photos)
 const unanswered=registered===null||food===null
 if(docs?.approved)return <div className="notice"><CheckCircle2 size={19}/><div><b>Vendor documents approved</b><small>Reviewed on {saDate(docs.approved)}. Photos removed.</small></div></div>
 if(docs&&!docs.returned&&!replace)return <section className="panel stack formMax" role="status">
   <div className="row"><Clock/><h3>Vendor documents awaiting review</h3></div>
   <p>{vendorFields(docs).length} documents received on {saDate(docs.submitted)}. The mall owner will review them before your store can sell to shoppers.</p>
   {managed&&<small>Switch to Owner and open Vendors to review the documents.</small>}
   <div className="row wrapRow"><button className="black" onClick={check}>Check status</button>
    <button className="soft" onClick={()=>edit(true)}>Replace documents</button></div>
 </section>
 function select(key,value){
   save(old=>({...old,[key]:value}));fail('')
 }
 async function submit(e){
   e.preventDefault()
   if(!ready||busy)return
   set(true);fail('')
   try{
     await act('uploadVendorDocuments',ready)
     save({});edit(false)
   }catch(e){fail(friendly(e))}finally{set(false)}
 }
 return <form className="panel stack formMax driverDocs vendorDocs" onSubmit={submit}>
   <div className="spread wrapRow"><h3>{replace?'Replace vendor documents':'Upload vendor documents'}</h3>
    <span className="pill"><LockKeyhole size={14}/>Private review</span></div>
   {docs?.returned&&<div role="alert" className="notice">{automatic&&!docs.food?'Your store category now needs a food safety certificate. Submit the updated set of documents.':'The owner requested new documents. Check that all details are clear and submit the full set again.'}</div>}
   <p>{member.state==='pending'?'Step 2 of 2. ':''}Add your ID or passport, proof of address and bank confirmation letter. Include the certificates that apply to {member.shop}.</p>
   <div className="docQuestions">
    <YesNo title="Is your business registered?" value={registered} disabled={busy} onChange={v=>{business(v);if(!v)select('registration','')}}/>
    {automatic?<div className="docQuestion"><b>Food safety certificate</b><span className="pill">Required for {member.category}</span></div>:
     <YesNo title="Does a food safety certificate apply to your store?" value={food} disabled={busy} onChange={v=>{declare(v);if(!v)select('safety','')}}/>}
   </div>
   <div className="spread wrapRow">
    <div role="group" aria-label="Identity document" className="docChoice">
      {['id','passport'].map(k=><button key={k} type="button" disabled={busy} aria-pressed={kind===k} onClick={()=>{if(k!==kind){choose(k);select('identity','')}}}>
        {k===kind&&<Check size={16}/>}{identityName(k)}</button>)}
    </div>
    <small role="status">{unanswered?picked.length+' added':picked.length+' of '+required.length+' added'}</small>
   </div>
   <small>One clear photo or screenshot per document. JPG, PNG or WebP up to 10 MB each. For a PDF, take a screenshot of the relevant page.</small>
   <div className="docPair">
    {required.map(([key,title])=><DocumentField key={key==='identity'?kind:key} title={title} photo={photos[key]} select={v=>select(key,v)} disabled={busy}/>)}
   </div>
   <small>Only the mall owner can open submitted photos to review your application. The app removes them after a decision. Use sample documents when testing.</small>
   {unanswered&&<small>Answer the certificate questions above to finish.</small>}
   {duplicate&&<div className="error" role="alert">Choose a different photo for each document.</div>}
   {err&&<div role="alert" className="error">{err}</div>}
   <div className="row wrapRow">
    <button className="black" disabled={busy||!ready}><Upload/>{busy?'Uploading…':'Submit documents'}</button>
    {replace&&<button type="button" className="soft" disabled={busy} onClick={()=>{edit(false);save({});fail('');choose(docs.kind);business(docs.registered);declare(docs.food)}}>Cancel</button>}
   </div>
 </form>
}

function ReviewImage({title,photo,loaded,failed}){
 const [zoom,toggle]=useState(false)
 return <div className="reviewImage">
  <div className="spread"><b>{title}</b><button className="soft" aria-pressed={zoom} onClick={()=>toggle(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}{zoom?'Fit':'Zoom'}</button></div>
  <div tabIndex={0} className={zoom?'enlarged':''}><img src={url(photo)} alt={title} onLoad={loaded} onError={failed}/></div>
 </div>
}

// Only request the selected application when the owner opens it.
export function DocumentReview({m,act,notify}){
 const vendor=m.role==='vendor',docs=vendor?m.vendorDocs:m.driverDocs
 const subject=vendor?'Vendor':'Driver'
 const [photos,show]=useState(null),[busy,set]=useState(false),[err,fail]=useState('')
 const [seen,loaded]=useState({}),request=useRef(0)
 const fields=photos?(vendor?vendorFields(photos):[['identity',identityName(photos.kind)],['licence',licenceName]]):[]
 const complete=fields.length>0&&fields.every(([key])=>seen[key])
 function clear(){request.current++;show(null);loaded({});set(false)}
 useEffect(()=>{
   const hide=()=>{if(document.hidden)clear()}
   document.addEventListener('visibilitychange',hide)
   return()=>{request.current++;document.removeEventListener('visibilitychange',hide)}
 },[])
 async function open(){
   if(busy)return
   if(photos){clear();return}
   const n=++request.current
   set(true);fail('')
   try{
     const r=await api(vendor?'viewVendorDocuments':'viewDriverDocuments',{id:m.id})
     if(n===request.current)show(r)
   }catch(e){if(n===request.current)fail(friendly(e))}finally{if(n===request.current)set(false)}
 }
 async function decide(approve){
   if(busy||!photos)return
   const message=approve?(m.state==='suspended'?'Approve these documents and resume ':'Approve these documents for ')+m.label+'? The photos will be removed.':'Remove these photos and ask '+m.label+' to upload new ones in the '+m.role+' dashboard?'
   if(!confirm(message))return
   set(true);fail('')
   try{
     await act(approve?'review':vendor?'returnVendorDocuments':'returnDriverDocuments',{id:m.id,revision:photos.revision,...(approve?{state:'approved'}:{})})
     notify(approve?subject+' documents approved':'New photos requested')
   }catch(e){fail(friendly(e))}finally{clear()}
 }
 if(docs?.approved)return <div className="row"><CheckCircle2 size={19}/><small>{vendor?'Vendor documents':identityName(docs.kind)+' and driver’s licence'} approved on {saDate(docs.approved)}. Photos removed.</small></div>
 if(!docs||docs.returned)return <div className="notice"><Clock size={18}/><div><b>{docs?.returned?'New photos requested':'Waiting for documents'}</b>
   <small>{vendor?'The vendor must submit an ID or passport, proof of address, a bank confirmation letter and any applicable certificates.':'Approval requires an ID or passport and a driver’s licence.'}</small></div></div>
 return <section className="stack docReview">
   <div className="spread wrapRow">
    <div><b>{vendor?vendorFields(docs).length+' vendor documents':identityName(docs.kind)+' and driver’s licence'}</b><small>Submitted on {saDate(docs.submitted)} · Private review</small></div>
    <button className="outlineBtn" onClick={open} disabled={busy}>{photos?<EyeOff/>:<Eye/>}{photos?'Hide documents':busy?'Opening…':'Review documents'}</button>
   </div>
   {photos&&<>
    {vendor&&<div className="notice"><div><b>Vendor declarations</b>
      <small>Registered business · {photos.registered?'Yes':'No'}</small>
      <small>Food safety certificate · {photos.food?'Applicable':'Declared not applicable'}</small>
    </div></div>}
    <div className="docPair">
     {fields.map(([field,title])=><ReviewImage key={field} title={title} photo={vendor?photos.photos[field]:photos[field]}
       loaded={()=>loaded(s=>({...s,[field]:true}))} failed={()=>fail('A photo cannot be displayed. Request new photos.')}/>)}
    </div>
    <small>{vendor?'Check the vendor’s declarations and all documents.':'Check the driver’s details and licence validity.'} The photos will be removed when you make a decision.</small>
    <div className="row wrapRow">
      <button className="black" disabled={busy||!complete} onClick={()=>decide(true)}><Check/>{m.state==='suspended'?'Approve and resume':m.state==='pending'?'Approve '+m.role:'Approve documents'}</button>
      <button className="soft" disabled={busy} onClick={()=>decide(false)}><RefreshCw/>Request new photos</button>
    </div>
   </>}
   {err&&<div role="alert" className="error">{err}</div>}
 </section>
}
