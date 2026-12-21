const name="elokishini-1273eea530ef",assets=["./","./app.webmanifest","./icon-192.png","./icon-512.png","./index.html","./mall.css","./mall.js","./img/400Regular.ttf","./img/700Bold.ttf","./img/Inter-LICENSE.txt","./img/cat0.webp","./img/cat1.webp","./img/cat2.webp","./img/cat3.webp","./img/cat4.webp","./img/cat5.webp","./img/cat6.webp","./img/cat7.webp","./img/cat8.webp","./img/mark.svg","./img/ride.webp","./img/shop0.webp","./img/shop1.webp","./img/shop2.webp","./img/shop3.webp","./img/shop4.webp","./img/shop5.webp","./img/shop6.webp","./img/shop7.webp","./img/shop8.webp"]
self.addEventListener("install", e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("elokishini-")&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return
 const local=url.pathname.slice(new URL(self.registration.scope).pathname.length)
 if(!assets.includes('./'+local))return
 event.respondWith(caches.open(name).then(async c=>await c.match('./'+local)||fetch(req)))
})
