const name="elokishini-232b276c1e31",assets=["./","./index.html","./app.webmanifest","./icon-192.png","./icon-512.png","./mall.css","./mall.js","./img/400Regular.ttf","./img/700Bold.ttf","./img/Inter-LICENSE.txt","./img/cat0.webp","./img/cat1.webp","./img/cat2.webp","./img/cat3.webp","./img/cat4.webp","./img/cat5.webp","./img/cat6.webp","./img/cat7.webp","./img/cat8.webp","./img/mark.svg","./img/ride.webp","./img/shop0.webp","./img/shop1.webp","./img/shop2.webp","./img/shop3.webp","./img/shop4.webp","./img/shop5.webp","./img/shop6.webp","./img/shop7.webp","./img/shop8.webp"]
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
