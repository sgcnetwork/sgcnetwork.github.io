const base='https://bxpexanyoyubxeqqlggh.supabase.co',publishable='sb_publishable_Z0_Y-Bj_G5qw4hMgDbQlgA__jj8rGGq'
export const areas=['Bosmont','Newclare','Westbury','Coronationville','Sophiatown','Brixton','Auckland Park','Melville','Orlando East','Orlando West','Meadowlands','Dobsonville','Diepkloof','Dube','Mapetla','Zola','Lenasia','Eldorado Park','Mayfair','Fordsburg','Greymont','Florida','Soweto','Johannesburg CBD']
export const cats=['Food','Groceries','Fashion','Beauty','Electronics','Home','Bakery','Pizza','Other']
export const roles={shopper:'Shopper',vendor:'Vendor',driver:'Driver',owner:'Owner'}
export const explain={shopper:'Shop locally and follow your orders',vendor:'List products and manage your store',driver:'Find deliveries and track earnings',owner:'Review partners and manage the mall'}
export const money=(n)=>'R'+(n/100).toLocaleString('en-ZA',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}).replace(',','.')
export function split(total){let company=Math.round(total*7/100),courier=Math.round(total*5/100);return {total,company,courier,seller:total-company-courier}}
export function photo(cat){return './img/shop'+[0,1,2,4,6,7,5,8,1][Math.max(0,cats.indexOf(cat))]+'.webp'}
export const status=['Placed','Preparing','Ready','Assigned','On the way','Delivered']
export const short=id=>'#'+id.slice(0,7).toUpperCase()
export const active=o=>!['Cancelled','Delivered'].includes(o.status)
export const tid=()=>crypto.randomUUID()
export function get(key,fallback){try{const raw=localStorage.getItem('elm.v1.'+key);return raw?JSON.parse(raw):fallback}catch{return fallback}}
export function save(key,val){try{localStorage.setItem('elm.v1.'+key,JSON.stringify(val))}catch{}}
export function session(token){try{if(token===null)sessionStorage.removeItem('elm.ticket');else if(token)sessionStorage.setItem('elm.ticket',token);return sessionStorage.getItem('elm.ticket')}catch{return null}}
export async function api(op,payload={}){
 const headers={'Content-Type':'application/json',apikey:publishable},current=session()
 if(['login','register'].includes(op)&&payload.role==='owner'){
  const x=await fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers,body:JSON.stringify({email:payload.email,password:payload.password})})
  const who=await x.json()
  if(!x.ok||!who.access_token)throw Error('Use the verified SGC owner email and password.')
  payload={...payload,password:undefined,ownerToken:who.access_token}
 }
 const x=await fetch(base+'/functions/v1/elokishini-mall',{method:'POST',headers,body:JSON.stringify({op,payload,token:current}),signal:AbortSignal.timeout(18000)})
 const res=await x.json()
 if(res.expired&&current===session()){session(null);window.dispatchEvent(new Event('elm:expired'))}
 if(res.error||!x.ok)throw Error(res.error||'Connection unavailable. Please try again.')
 return res
}
const stores=[
 ['The Burger Joint','Food',4.9,20,1.2,[['Double smash burger',85,'Two grilled beef patties, cheddar, pickles and house sauce.'],['Cheeseburger & chips',79,'Single beef patty with a side of golden chips.'],['Loaded chips',45,'Crispy chips with melted cheddar and jalapeños.'],['Ginger beer',22,'Chilled 330 ml bottle.']]],
 ['Fresh Basket','Groceries',4.8,15,.8,[['Fresh veggie box',100,'Tomatoes, peppers, carrots, spinach and seasonal greens.'],['Fruit selection',65,'Apples, bananas and oranges, 2 kg.'],['Avocados',39.99,'Four ripe avocados.'],['Farm eggs',49.99,'A dozen large eggs.']]],
 ['Kasi Kicks','Fashion',4.7,30,2.1,[['Two-tone low tops · UK 6',599,'Black and white lace-up sneakers.'],['Two-tone low tops · UK 7',599,'Black and white lace-up sneakers.'],['Two-tone low tops · UK 8',599,'Black and white lace-up sneakers.'],['Crew socks',79,'Classic white pair.']]],
 ['Braai Republic','Food',4.9,25,1.6,[['Shisa nyama platter',149,'Flame-grilled chicken, boerewors, chips and chakalaka.'],['Quarter chicken meal',69,'Served with pap and gravy.'],['Boerewors roll',42,'Grilled onions, tomato relish and a fresh roll.']]],
 ['Glo Beauty','Beauty',4.8,20,1.8,[['Daily skincare set',285,'Gentle facial cleanser and moisturiser.'],['Body oil',110,'Unscented botanical oil, 100 ml.'],['Hand cream',65,'Rich moisturising treatment, 75 ml.']]],
 ['Golden Crust Bakery','Bakery',4.9,15,1.1,[['Butter croissants',59,'A freshly baked pair.'],['Cinnamon swirl',32,'Soft cinnamon pastry with vanilla icing.'],['Sourdough loaf',46,'Hand-shaped and baked this morning.']]],
 ['Plugged In','Electronics',4.7,30,3.4,[['Wireless headphones',549,'Over-ear headphones with a padded headband.'],['USB-C cable',79,'Braided charging cable, 1 m.'],['Portable speaker',310,'Rechargeable mini speaker.']]],
 ['Moya Living','Home',4.8,35,3.1,[['Textured cushion',169,'Oatmeal cotton with insert, 45 × 45 cm.'],['Ceramic bud vase',120,'Matte stoneware, 18 cm.'],['Cotton throw',329,'Woven natural cotton, 130 × 170 cm.']]],
 ['Slice of Jozi','Pizza',4.8,20,2.3,[['Pepperoni pizza',99,'30 cm thin base with tomato and mozzarella.'],['Margherita',85,'Tomato, basil and mozzarella.'],['Garlic flatbread',42,'Wood-fired with herbs.']]]
]
export const samples=area=>{
 const ix=Math.max(0,areas.indexOf(area)),offset=(ix*3)%stores.length
 return stores.map(([name,cat,rating,mins,km,items],i)=>({id:'sample-'+ix+'-'+i,area,name,cat,rating,mins:mins+ix%3*5,km:(km+.2*(ix%4)).toFixed(1),active:true,demo:true,cover:'./img/shop'+i+'.webp',products:items.map(([title,price,description],j)=>({id:'ex-'+i+'-'+j,title,price:Math.round(price*100),description,available:true}))})).sort((a,b)=>(+a.id.split('-')[2]+offset)%9-(+b.id.split('-')[2]+offset)%9)
}
export function readLocalOrders(){return get('demoOrders',[])}
export function mockOrder(store,items,amount,id){
 return {id,shop:store.name,area:store.area,items,...split(amount),status:'Placed',demo:true,vendor:store.id,pickup:'Demo collection point',address:'Demo address, '+store.area,code:String(Math.floor(10000+Math.random()*90000)),created:new Date().toISOString()}
}
export function friendly(err){return /fetch|network|timed out|timeout|json/i.test(err.message)?'Could not reach the mall. Check your connection and retry.':err.message}

export function rolePayload(view,payload={}){
 return view?{...payload,asRole:view}:payload
}
export function withCover(store){
 return {...store,cover:store.images?.cover||store.products.find(p=>p.photo)?.photo||photo(store.cat)}
}
