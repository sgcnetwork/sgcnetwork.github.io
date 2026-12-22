const name="elokishini-fee4c9ebdadf",assets=["./","./index.html","./app.webmanifest","./icon-192.png","./icon-512.png","./mall.css","./mall.js","./img/400Regular.ttf","./img/700Bold.ttf","./img/Inter-LICENSE.txt","./img/cat0.webp","./img/cat1.webp","./img/cat2.webp","./img/cat3.webp","./img/cat4.webp","./img/cat5.webp","./img/cat6.webp","./img/cat7.webp","./img/cat8.webp","./img/mark.svg","./img/ride.webp","./img/shop0.webp","./img/shop1.webp","./img/shop2.webp","./img/shop3.webp","./img/shop4.webp","./img/shop5.webp","./img/shop6.webp","./img/shop7.webp","./img/shop8.webp"]
self.addEventListener("install",e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('elokishini-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return
 const local='./'+url.pathname.slice(new URL(self.registration.scope).pathname.length)
 if(!assets.includes(local))return
 event.respondWith((async()=>{
   const cache=await caches.open(name)
   const cached=await cache.match(local)
   if(cached&&(local.startsWith('./img/')||local.endsWith('.png')))return cached
   try{
     const response=await fetch(req,{cache:'no-cache'})
     if(!response.ok&&cached)return cached
     if(response.ok&&response.type==='basic'&&!response.redirected)await cache.put(local,response.clone()).catch(()=>{})
     return response
   }catch(error){if(cached)return cached;throw error}
 })())
})

// Push payloads have only an order reference and event type. Open the authenticated
// dashboard for the current offer and never claim work from a notification click.
self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
   let data
   try{data=event.data.json()}catch{return}
   const titles={Placed:'New delivery available',Ready:'Ready for pickup',Cancelled:'Delivery cancelled'}
   if(!data||!Object.hasOwn(titles,data.kind)||!/^([a-f0-9-]{36})$/i.test(data.id))return
   const ref='#'+data.id.slice(0,7).toUpperCase()
   const info={body:'E-LOKISHINI MALL · Test order '+ref,tag:'elm-'+data.id,icon:'./icon-192.png',renotify:true}
   await self.registration.showNotification(titles[data.kind],info)
   const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
   for(const client of windows)client.postMessage({type:'elm:driverUpdate'})
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
   const url=new URL('./#driver',self.registration.scope)
   const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
   const driver=windows.find(c=>new URL(c.url).hash==='#driver')
   if(driver){await driver.focus();driver.postMessage({type:'elm:openDriver'});return}
   return self.clients.openWindow(url.href)
 })())
})
