// Cache only public BABM resources. No account, signed media or journal responses.
const VERSION='babm-shell-20261229-2';
const PUBLIC=new Set(['/','/icon.svg','/manifest.webmanifest','/data/quran-uthmani.json','/data/en.pickthall.json','/data/en.transliteration.json']);
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(VERSION);await c.addAll(['/','/icon.svg','/manifest.webmanifest']);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('babm-shell-')&&k!==VERSION)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin||!PUBLIC.has(u.pathname)||r.headers.has('Authorization'))return;
 if(u.search&&u.search!=='?source=app')return;
 e.respondWith((async()=>{
 const cache=await caches.open(VERSION);
 try{
 const res=await fetch(r);
 if(res.ok&&!res.redirected){try{await cache.put(u.pathname,res.clone())}catch{}}
 if(!res.ok&&res.status>=500)return (await cache.match(u.pathname))||res;
 return res
 }catch{return (await cache.match(u.pathname))||Response.error()}
 })());
});
