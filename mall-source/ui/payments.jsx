import React,{useState} from 'react'
import {Lock,Download,RefreshCw,ArrowUpRight} from 'lucide-react'
import {api,money,short,friendly} from './data.js'
import {saDate} from './ledger.js'
import {exportFinance} from './statements.js'
import './payments.css'

export function goPayfast(result,total){
 const trusted='https://www.payfast.co.za/eng/process'
 if(result.action!==trusted||!result.fields?.signature||result.fields.amount!==(total/100).toFixed(2)||
    result.fields.m_payment_id!=='ELM-'+result.ref)throw Error('Checkout changed. Please review your order.')
 const form=document.createElement('form')
 form.action=trusted;form.method='POST';form.hidden=true
 for(const [name,value] of Object.entries(result.fields)){
  const input=document.createElement('input')
  input.type='hidden';input.name=name;input.value=value;form.appendChild(input)
 }
 document.body.appendChild(form)
 try{form.submit()}finally{setTimeout(()=>form.remove(),1500)}
}
export const paymentLabel={paid:'Paid',requested:'Refund requested',sending:'Checking refund',processing:'Refund submitted',review:'Refund under review',refunded:'Refunded'}
const transferLabel={due:'Due',reserved:'In progress',settled:'Settled',void:'Reversed',recovery:'Recovery due',recovered:'Recovered'}
const names={driver:'Driver',vendor:'Vendor',mall:'E-Lokishini Mall',sgc:'SGC Network'}
const done=s=>s==='settled'||s==='recovered'||s==='void'
const provider='https://www.payfast.co.za/'
const fullDate=t=>new Date(t).toLocaleString('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'})
function useAction(){
 const [busy,wait]=useState(false),[error,fail]=useState(''),[message,say]=useState('')
 const run=async task=>{
  if(busy)return
  wait(true);fail('');say('')
  try{const msg=await task();if(typeof msg==='string')say(msg)}
  catch(e){fail(friendly(e))}finally{wait(false)}
 }
 const feedback=error?<div className="error" role="alert">{error}</div>:message?<div className="note" role="status">{message}</div>:null
 return {run,busy,feedback}
}
function ProviderLink(){
 return <a className="link" href={provider} target="_blank" rel="noopener noreferrer">Open PayFast <ArrowUpRight size={15}/></a>
}
export function MerchantSettings({finance,act}){
 const {run,busy,feedback}=useAction()
 const [edit,setEdit]=useState(false),[checked,check]=useState(false),[connected,setConnected]=useState(false)
 const live=!!finance.live
 function save(e){
  e.preventDefault()
  const form=e.currentTarget
  run(async()=>{
    const payload=Object.fromEntries(new FormData(form))
    await act('merchantConnect',{...payload,approved:true})
    form.reset();setEdit(false);check(false);setConnected(true)
    return 'PayFast verified. Public checkout is enabled.'
  })
 }
 return <section className="panel stack finance">
  <div className="spread wrapRow"><div><small>Customer payments</small><h3>PayFast · SGC Network</h3></div>
   <span className={'payState '+(live?'ok':'')}>{live?'Live checkout':'Payments paused'}</span></div>
  <small>PayFast confirms each payment before the store or drivers see the order. Private and sample orders always stay separate.</small>
  <div className="row wrapRow">
   <button className="outlineBtn" disabled={busy} onClick={()=>run(async()=>{setConnected(false);await api('merchantCheck');setConnected(true);return 'PayFast verified the live API connection.'})}><RefreshCw size={16}/>Check connection</button>
   <button className="outlineBtn" disabled={busy} onClick={()=>setEdit(!edit)}>{edit?'Close settings':'Update merchant'}</button>
   {live&&<button className="soft" disabled={busy} onClick={()=>{if(confirm('Pause new payments? Already issued PayFast checkouts may still complete.'))run(async()=>{await act('paymentSwitch',{enabled:false});check(false);return 'New payments paused.'})}}>Pause payments</button>}
  </div>
  {edit&&<form className="stack" autoComplete="off" onSubmit={save}>
   <small>Use the approved SGC Network live account. Changes apply only to this mall. Find the credentials in PayFast under Settings → Developer Settings.</small>
   <ProviderLink/>
   <label>Merchant ID<input required name="merchant_id" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} autoComplete="off"/></label>
   <label>Merchant key<input required name="merchant_key" type="password" maxLength={100} autoComplete="new-password"/></label>
   <label>Passphrase<input required name="passphrase" type="password" maxLength={255} autoComplete="new-password"/></label>
   <label className="check"><input type="checkbox" required/>PayFast has approved this SGC merchant for mall collections. Enable customer payments when verified.</label>
   <button className="black" disabled={busy}><Lock/>{busy?'Checking…':'Verify and enable PayFast'}</button>
  </form>}
  {!live&&!edit&&connected&&<><label className="check"><input type="checkbox" checked={checked} onChange={e=>check(e.target.checked)}/>This SGC merchant is approved to receive mall payments.</label>
   <button className="black" disabled={!checked||busy} onClick={()=>run(async()=>{await act('paymentSwitch',{enabled:true,approved:checked});check(false);return 'Live checkout enabled.'})}>Enable live checkout</button></>}
  {feedback}
 </section>
}

export function BankDetails({finance,act}){
 const [edit,open]=useState(false),{run,busy,feedback}=useAction()
 function save(e){
  e.preventDefault()
  const form=e.currentTarget,details=Object.fromEntries(new FormData(form))
  run(async()=>{
   if(details.number!==details.confirm)throw Error('The two account numbers do not match.')
   await act('bankDetails',details);form.reset();open(false)
   return 'Payout details saved.'
  })
 }
 return <section className="panel stack finance">
  <div className="spread wrapRow"><div><small>Bank account for manual EFT payouts</small><h3>{finance.last4?'Account ending '+finance.last4:'Add your bank details'}</h3></div>
   <button className="outlineBtn" onClick={()=>open(!edit)}>{edit?'Cancel':finance.last4?'Update account':'Add account'}</button></div>
  {edit&&<form className="stack" onSubmit={save} autoComplete="off">
   <small>Use your own South African account. The mall owner will use these details to make an EFT. Never enter a bank login, PIN or card number.</small>
   <label>Account holder<input name="holder" required minLength={3} maxLength={90}/></label>
   <div className="pair"><label>Bank<input required name="bank" minLength={2} maxLength={55}/></label>
    <label>Branch code<input required name="branch" inputMode="numeric" pattern="[0-9]{6}" maxLength={6}/></label></div>
   <label>Account type<select name="type"><option>Savings</option><option>Current</option><option>Transmission</option></select></label>
   <label>Account number<input required inputMode="numeric" name="number" pattern="[0-9]{6,16}" maxLength={16} autoComplete="off"/></label>
   <label>Confirm account number<input required inputMode="numeric" name="confirm" pattern="[0-9]{6,16}" maxLength={16} autoComplete="off"/></label>
   <button disabled={busy} className="black"><Lock/>Save payout details</button>
  </form>}
  {feedback}
 </section>
}
function RefundRequest({receipt:r,act}){
 const {run,busy,feedback}=useAction()
 const [show,open]=useState(false)
 return <div className="moneyBlock">
  <button className="link" onClick={()=>open(!show)}>{show?'Close request':'Request a refund'}</button>
  {show&&<form className="moneyBlock" onSubmit={e=>{
    e.preventDefault()
    const reason=new FormData(e.currentTarget).get('reason')
    run(async()=>{await act('requestRefund',{id:r.order,reason});open(false)})
   }}>
    <label>Reason for full refund<textarea name="reason" required minLength={3} maxLength={180} rows={2}/></label>
    <small>The mall owner will review the request. Leave out bank and card details.</small>
    <button disabled={busy} className="soft">Request {money(r.gross)}</button>
  </form>}
  {feedback}
 </div>
}
export function BuyerPayments({finance,act,releaseCart}){
 const {run,busy,feedback}=useAction()
 if(!finance)return null
 const {pending=[],receipts=[]}=finance
 if(!pending.length&&!receipts.length)return null
 return <div className="finance moneyBlock">
  {pending.map(p=><div className="payCard moneyBlock" key={p.ref}>
   <div className="spread"><b>Waiting for PayFast</b><b>{money(p.amount)}</b></div>
   <small>{p.shop} · {short(p.ref)} · Expires {fullDate(p.expires)}</small>
   <small>Payment confirmation can take a few minutes. If you were charged, wait here and refresh your orders. Do not pay again.</small>
   <button className="soft" disabled={busy} onClick={()=>{
    if(confirm('Close this unpaid checkout only if you have not been charged. A late payment will need a refund.'))run(async()=>{await act('closeCheckout',{id:p.ref});releaseCart(p.cart);return 'Checkout closed. You can return to your cart.'})
   }}>Close unpaid checkout</button>
  </div>)}
  {feedback}
  {receipts.filter(r=>r.state!=='paid'||r.status==='Delivered'||!r.order).map(r=><details key={r.id} className="payCard" open={r.state!=='paid'}>
   <summary>{short(r.ref)} · {paymentLabel[r.state]} · {money(r.gross)}</summary>
   <div className="moneyBlock"><small>{r.shop} · {fullDate(r.created)}</small>
   {r.reason&&<small>{r.reason}</small>}
   {r.decision&&<small>{r.state==='paid'?'Refund declined · '+r.decision:r.state==='refunded'?'Full refund confirmed by PayFast.':r.state==='processing'?'The refund has been submitted to PayFast.':'The owner is reviewing your refund.'}</small>}
   {r.state==='paid'&&r.status==='Delivered'&&!r.decision&&<RefundRequest receipt={r} act={act}/>}
   </div>
  </details>)}
 </div>
}
function Receipt({r,act,lines}){
 const {run,busy,feedback}=useAction()
 const [eligible,allow]=useState(false)
 const pending=['sending','requested','review','processing'].includes(r.state)
 const payload={id:r.id,amount:r.gross}
 const reserved=lines.some(l=>l.state==='reserved')
 const paidOut=lines.some(l=>l.state==='settled')
 return <article className="payCard moneyBlock">
  <div className="spread"><b>{r.shop} · {short(r.ref)}</b><b>{money(r.gross)}</b></div>
  <div className="spread wrapRow"><small>{fullDate(r.created)} · PayFast {r.pf}</small><span className={'payState '+(pending?'':'ok')}>{paymentLabel[r.state]}</span></div>
  <small>{r.status||'No fulfilment'} · Processing fee {r.fee==null?'unreported':money(r.fee)}</small>
  {r.reason&&<p>{r.reason}</p>}
  {r.decision&&<small>{r.decision}</small>}
  {r.state==='paid'&&r.status==='Delivered'&&<RefundRequest receipt={r} act={act}/>}
  {pending&&<>
   {paidOut&&<div className="error">Some shares were already paid. Recover them separately after the refund.</div>}
   {reserved&&<small>Finish or release the transfer in progress before refunding.</small>}
   <div className="row wrapRow">
   {r.state==='requested'&&!reserved&&<button className="outlineBtn" disabled={busy} onClick={()=>run(async()=>{
     allow(false);const x=await api('refundReview',payload);allow(x.eligible);return x.detail
    })}>Check eligibility</button>}
   <button className="outlineBtn" disabled={busy} onClick={()=>run(async()=>{const x=await act('refundCheck',payload);return x.detail||'Refund status refreshed.'})}>Check refund status</button>
   <ProviderLink/></div>
   {r.state==='requested'&&eligible&&!reserved&&<button className="black" disabled={busy} onClick={()=>{
    if(confirm('Refund '+money(r.gross)+' on PayFast transaction '+r.pf+' to the original payment method? This sends a real refund.'))run(async()=>{
      allow(false);const x=await act('refundSubmit',payload)
      return x.state==='processing'?'Refund submitted. Check its status before taking any other action.':'Verify this payment on PayFast before taking further action.'
    })
   }}>Refund {money(r.gross)} via PayFast</button>}
   {r.state==='requested'&&r.status==='Delivered'&&<details><summary>Decline request</summary>
    <form className="moneyBlock" onSubmit={e=>{
      e.preventDefault();const reason=new FormData(e.currentTarget).get('reason')
      if(confirm('Decline this request and release outstanding payouts?'))run(()=>act('refundDecline',{id:r.id,reason}))
     }}><label>Reason shown to shopper<input name="reason" minLength={3} maxLength={180} required/></label>
     <button disabled={busy} className="soft">Confirm decline</button></form></details>}
  </>}
  {feedback}
 </article>
}
function Transfer({line:l,owner,act}){
 const {run,busy,feedback}=useAction()
 const [bank,show]=useState(null)
 const held=l.paymentState!=='paid'
 const payload={id:l.id,amount:l.amount}
 const recovery=l.state==='recovery'
 const detail=bank?.details
 function record(e){
  e.preventDefault()
  const reference=new FormData(e.currentTarget).get('reference')
  if(confirm('Confirm '+money(l.amount)+(recovery?' has been recovered':' has already been settled')+' with reference '+reference+'?'))run(async()=>{
   await act(recovery?'payoutRecover':'payoutSettle',{...payload,reference});show(null);return 'Reference saved.'
  })
 }
 return <article className="payCard moneyBlock">
  <div className="spread"><b>{owner?names[l.kind]:l.shop} · {short(l.order)}</b><b>{money(l.amount)}</b></div>
  <div className="spread wrapRow"><small>{owner&&l.name?l.name+' · ':''}{saDate(l.created)}{l.last4?' · •••• '+l.last4:''}</small>
   <span className={'payState '+(done(l.state)?'ok':'')}>{held&&l.state==='due'?'On hold':transferLabel[l.state]}</span></div>
  {l.reference&&<small>Reference · {l.reference}</small>}
  {l.recovery&&<small>Recovery · {l.recovery}</small>}
  {owner&&!done(l.state)&&<>
   {l.member&&!l.last4&&!recovery&&<small>Awaiting bank details from the recipient.</small>}
   {held&&l.state==='reserved'&&<div className="error">Refund requested. Stop this EFT. If you already paid, record the reference. Otherwise release the reservation.</div>}
   {l.last4&&!recovery&&!held&&<button className="link" disabled={busy} onClick={()=>bank?show(null):run(async()=>{show(await api('payoutView',payload))})}>{bank?'Hide bank details':'Review bank details'}</button>}
   {detail&&!held&&<div className="bankBox"><b>{detail.holder}</b><p>{detail.bank} · {detail.type}</p><p>Branch {detail.branch} · Account {detail.number}</p></div>}
   {l.state==='due'&&!held&&(!l.member||detail)&&<button className="outlineBtn" disabled={busy} onClick={()=>run(async()=>{
      await act('payoutReserve',{...payload,version:bank?.version});return 'Reserved. Complete the transfer before recording it.'
    })}>Reserve for settlement</button>}
   {l.state==='reserved'&&!held&&<small>{l.member?'Check the account before making your manual EFT. Record the reference only once the bank confirms payment.':'Record the reference after transferring this share or reconciling it in your accounts.'}</small>}
   {recovery&&<small>PayFast refunded the customer. Check this payout and record the recovery once reconciled.</small>}
   {(l.state==='reserved'||recovery)&&<form className="moneyBlock" onSubmit={record}>
     <label>{recovery?'Recovery reference':'Bank or accounting reference'}<input required name="reference" minLength={4} maxLength={90}/></label>
     <button className="black" disabled={busy}>{recovery?'Record recovery':'Record settlement'} · {money(l.amount)}</button>
   </form>}
   {l.state==='reserved'&&<button className="link" disabled={busy} onClick={()=>{if(confirm('Release this reservation only if no transfer was made.'))run(()=>act('payoutRelease',payload))}}>Release unused reservation</button>}
  </>}
  {feedback}
 </article>
}
export function Finance({finance,owner,act}){
 const [filter,choose]=useState('Outstanding'),[term,search]=useState('')
 const {receipts=[],settlements=[]}=finance||{}
 const refunds=receipts.filter(p=>!['paid','refunded'].includes(p.state))
 const due=settlements.filter(l=>l.paymentState==='paid'&&(l.state==='due'||(!owner&&l.state==='reserved')))
 const total=rows=>money(rows.reduce((n,l)=>n+l.amount,0))
 const options=owner?['Outstanding','Settled','Refunds','Receipts']:['Outstanding','Settled']
 const transfers=filter==='Settled'||filter==='Outstanding'
 const rows=(transfers?settlements.filter(l=>done(l.state)===(filter==='Settled')):filter==='Refunds'?refunds:receipts)
  .filter(x=>[x.shop,x.name,x.order,x.ref,x.pf,names[x.kind],x.reference].join(' ').toLowerCase().includes(term.trim().replace('#','').toLowerCase()))
 return <>
  {owner?<MerchantSettings {...{finance,act}}/>:<BankDetails {...{finance,act}}/>}
  <section className="panel stack finance">
   <div className="spread wrapRow"><div><small>{owner?'Available for settlement':'Awaiting settlement'}</small><h2>{total(due)}</h2>{owner&&settlements.some(l=>l.state==='reserved')&&<small>Reserved · {total(settlements.filter(l=>l.state==='reserved'))}</small>}</div>
    <div><small>{owner?'Open refunds':'Paid to date'}</small><h3>{owner?refunds.length:total(settlements.filter(l=>l.state==='settled'))}</h3></div></div>
   {owner&&<div className="moneyBlock"><b>Manual EFT payouts</b>
     <small>After delivery, review the beneficiary and reserve the amount. Pay through your bank, then record the reference here. The mall does not send EFTs.</small>
     <small>Open refunds put outstanding amounts on hold. Receipts list PayFast processing fees separately.</small></div>}
   <div className="chips">{options.map(x=><button key={x} aria-pressed={x===filter} className={x===filter?'active':''} onClick={()=>choose(x)}>{x}{x==='Refunds'&&refunds.length?' ('+refunds.length+')':''}</button>)}</div>
   <input type="search" value={term} onChange={e=>search(e.target.value)} aria-label="Find a payment" placeholder="Find an order, store or reference"/>
   {owner&&rows.length>0&&<button className="outlineBtn" onClick={()=>exportFinance(rows,filter,transfers)}><Download size={16}/>Download {filter.toLowerCase()} {transfers?'transfers ':''}(CSV)</button>}
   {rows.length===0?<p>{term?'No matching records.':filter==='Refunds'?'No open refunds.':filter==='Receipts'?'No payments received yet.':filter==='Settled'?'No completed settlements yet.':'No outstanding transfers.'}</p>:<div className="moneyGrid">{rows.map(r=>transfers?<Transfer key={r.id+r.state} line={r} {...{owner,act}}/>:<Receipt key={r.id+r.state} r={r} act={act} lines={settlements.filter(l=>l.order===r.order)}/>)}</div>}
  </section>
 </>
}
