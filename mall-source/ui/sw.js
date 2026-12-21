const name="elokishini-BUILD_ID",assets=ASSET_LIST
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
