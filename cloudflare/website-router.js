// SGC customer website router. Contains no credentials.
// Route: *.sgcnetwork.co.za/* ; wildcard DNS: A * -> 192.0.2.1, Proxied.
const ORIGIN = 'https://sgcnetwork.co.za';
const API = 'https://bxpexanyoyubxeqqlggh.supabase.co/functions/v1/website-publication';
const RESERVED = new Set(['www','mail','email','send','resend','smtp','imap','pop','api','app','admin','studio','dashboard','academy','community','shop','builder','support','help','status','assets','cdn','ftp','ns1','ns2','sgc','sgcnetwork']);
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src https:; media-src https:; connect-src https://bxpexanyoyubxeqqlggh.supabase.co; font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export default {
 async fetch(request) {
  const u = new URL(request.url), suffix = '.sgcnetwork.co.za';
  if (!u.hostname.endsWith(suffix)) return fetch(request);
  const slug = u.hostname.slice(0, -suffix.length);
  if (RESERVED.has(slug)) return fetch(request);
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP, 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 40) return new Response('Website not found', { status: 404, headers });
  if (slug === 'e-lokishini') return serveElokishini(request, u);
  if (slug === 'al-habib') return serveAlhabib(request, u);
  if (slug === 'anwaar') return serveAnwaar(request, u);
  if (slug === 'babm') return serveBabm(request, u);
  if (slug === 'djp') return serveDjp(request, u);
  if (slug === 'cfhp') return serveCfhp(request, u);
  if (slug === 'visaservices') return serveVisaServices(request, u);
  if (slug === 'revenuefpg') return serveRevenueFpg(request, u);
  if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers });
  if (u.protocol !== 'https:') { u.protocol = 'https:'; return Response.redirect(u.href, 301); }
  if (u.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { ...headers, 'Content-Type': 'text/plain' } });
  const assets = { '/business.js': 'text/javascript; charset=utf-8', '/business.css': 'text/css; charset=utf-8', '/product-storefront.css': 'text/css; charset=utf-8', '/product-media.js': 'text/javascript; charset=utf-8', '/product-purchase.js': 'text/javascript; charset=utf-8', '/storefront-cart.js': 'text/javascript; charset=utf-8' };
  const asset = Object.hasOwn(assets, u.pathname);
  if (!asset && u.pathname !== '/') return new Response('Page not found', { status: 404, headers });
  try {
   if (!asset) {
    // No HTML caching: expiry/unpublish must take effect on the next visit.
    const site = await fetch(API + '?site=' + encodeURIComponent(slug), { signal: AbortSignal.timeout(10000) });
    if (!site.ok) return new Response(site.status === 404 ? 'Website not found or currently unavailable' : 'Website temporarily unavailable', { status: site.status === 404 ? 404 : 503, headers });
   }
   // Construct a new request: never forward customer cookies or authorization.
   const response = await fetch(ORIGIN + (asset ? u.pathname : '/published-site.html'), { signal: AbortSignal.timeout(10000) });
   if (!response.ok) return new Response('Website temporarily unavailable', { status: 503, headers });
   return new Response(request.method === 'HEAD' ? null : response.body, { status: 200, headers: { ...headers, 'Content-Type': asset ? assets[u.pathname] : 'text/html; charset=utf-8' } });
  } catch { return new Response('Website temporarily unavailable', { status: 503, headers }); }
 }
};


// Al-Habib is served from SGC's repository and SGC Supabase project.
async function serveAlhabib(request, u) {
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
 const files={'/':'/al-habib/index.html','/black-friday':'/al-habib/black-friday/index.html','/black-friday/':'/al-habib/black-friday/index.html','/index.html':'/al-habib/index.html','/al-habib/app.js':'/al-habib/app.js','/al-habib/style.css':'/al-habib/style.css','/al-habib/favicon.svg':'/al-habib/favicon.svg'};
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 if(u.pathname==='/manage')return Response.redirect(u.origin+'/#manage',302);
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 if(u.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /\n',{headers:{...headers,'Content-Type':'text/plain'}});
 const path=files[u.pathname];if(!path)return new Response('Page not found',{status:404,headers});
 try{
 const r=await fetch(ORIGIN+path,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)return new Response('Store temporarily unavailable',{status:503,headers});
 headers['Content-Type']=path.endsWith('.js')?'text/javascript; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':path.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8';
 headers['Content-Security-Policy']="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' https: data:; media-src 'self' https:; connect-src 'self' https://bxpexanyoyubxeqqlggh.supabase.co; font-src 'self' https://fonts.gstatic.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
 return new Response(request.method==='HEAD'?null:r.body,{status:200,headers});
 }catch{return new Response('Store temporarily unavailable',{status:503,headers})}
}

// Document Journey Processing: SEO service rendering and sitemap, published 2026-11-06.
async function serveDjp(request,u){
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 const allowed=new Set(['index.html','visa.html','pcc.html','contact.html','privacy.html','manage.html','app.js','public.js','style.css','favicon.svg','journey.jpg','sitemap.xml']);
 const services=new Set(["criminal-record-expungement", "zim-clearance", "china-visa", "cambodia-visa", "mali-visa", "burkina-faso-visa", "dubai-uae-visa", "saudi-arabia-visa", "sworn-translations", "document-apostille", "cameroon-visa", "document-attestation", "sa-visas", "background-checks", "algeria-visa", "fbi-usa-clearance", "flights-travel-assistance", "home-affairs-documents", "taiwan-visa", "tourist-visitor-visas", "appeals", "visa-medical-coordination", "saqa-verification", "dha-documents", "study-visas", "kuwait-visa", "waivers", "schengen-visa", "mozambique-visa", "uk-visa", "work-visas", "turkey-visa", "business-visas", "japan-visa", "canada-visa", "ghana-visa", "hpcsa-document-support", "usa-visa", "umalusi-verification"]);
 let file=u.pathname==='/'?'index.html':u.pathname.replace(/^\/djp\/?/,'').replace(/^\//,'');
 if(!file)file='index.html';
 if(['index.html'].includes(file)&&u.pathname!=='/'){return Response.redirect(u.origin+'/'+u.search,301)}
 if(u.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /\nSitemap: https://djp.sgcnetwork.co.za/sitemap.xml\n',{headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
 if(!allowed.has(file))return new Response('Page not found',{status:404,headers});
 if(file==='visa.html'&&u.searchParams.has('service')){
  const service=u.searchParams.get('service');
  if(service==='police-clearance')return Response.redirect(u.origin+'/djp/pcc.html',301);
  if(!services.has(service))return new Response('Service not found',{status:404,headers});
  file='seo/'+service+'.html';
 }
 const version=/\.(js|css)$/.test(file)?u.searchParams.get('v'):null;
 try{const response=await fetch(ORIGIN+'/djp/'+file+(version?'?v='+encodeURIComponent(version):''),{signal:AbortSignal.timeout(15000)});
 if(!response.ok)return new Response('Website temporarily unavailable',{status:503,headers});
 headers['Content-Type']=file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.xml')?'application/xml; charset=utf-8':'text/html; charset=utf-8';
 if(/\.(js|css|svg|jpg)$/.test(file))headers['Cache-Control']='public, max-age=3600';
 if(file==='manage.html')headers['X-Robots-Tag']='noindex, nofollow';
 headers['Content-Security-Policy']="default-src 'self'; script-src 'self' 'sha256-l5uz54M7xNyGdJrRoFv33kdtswlRuoeoSqE6hCrk1+4=' https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com; style-src 'self' https://fonts.googleapis.com; img-src 'self' https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://www.google.co.za; connect-src https://bxpexanyoyubxeqqlggh.supabase.co https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://www.google.co.za https://ad.doubleclick.net; frame-src https://www.googletagmanager.com; font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
 return new Response(request.method==='HEAD'?null:response.body,{status:200,headers});
 }catch{return new Response('Website temporarily unavailable',{status:503,headers})}
}

// Higher for Purpose: only serve the explicitly listed public website assets.
async function serveCfhp(request,u){
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
 const files={'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','booking.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8','services.json':'application/json','favicon.svg':'image/svg+xml'};
 if(!Object.hasOwn(files,file))return new Response('Page not found',{status:404,headers});
 try{const r=await fetch(ORIGIN+'/higher-for-purpose/'+file,{signal:AbortSignal.timeout(15000)});headers['Content-Type']=files[file];
 headers['Content-Security-Policy']="default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; img-src 'self' https:; connect-src 'self' https://bxpexanyoyubxeqqlggh.supabase.co; font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
 return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers});}catch{return new Response('Website temporarily unavailable',{status:503,headers})}
}

// Visa Services uses SGC hosting and owner-restricted Supabase records/storage.
async function serveVisaServices(request,u){
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 if(u.pathname==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers:{...headers,'Content-Type':'text/plain'}});
 const file=['/roadmap','/roadmap/','/roadmap/index.html'].includes(u.pathname)?'roadmap/index.html':u.pathname==='/'?'index.html':u.pathname.replace(/^\/visaservices\//,'').replace(/^\//,'');
 const files={'index.html':'text/html; charset=utf-8','roadmap/index.html':'text/html; charset=utf-8','roadmap.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','pdf.worker.mjs':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8','favicon.svg':'image/svg+xml'};
 if(!Object.hasOwn(files,file))return new Response('Page not found',{status:404,headers});
 try{const r=await fetch(ORIGIN+'/visaservices/'+file,{signal:AbortSignal.timeout(15000)});headers['Content-Type']=files[file];
 headers['Content-Security-Policy']="default-src 'self'; worker-src 'self' blob:; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; connect-src 'self' https://bxpexanyoyubxeqqlggh.supabase.co; font-src 'self' https://fonts.gstatic.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
 return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers});}catch{return new Response('Website temporarily unavailable',{status:503,headers})}
}

// Revenue FPG: public application assets only; all company records require Finance auth and RLS.
async function serveRevenueFpg(request,u){
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 if(u.pathname==='/robots.txt')return new Response('User-agent: *\\nDisallow: /\\n',{headers:{...headers,'Content-Type':'text/plain'}});
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
 const files={'index.html':'text/html; charset=utf-8','customer.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','operations.js':'text/javascript; charset=utf-8','customer.js':'text/javascript; charset=utf-8','config.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8'};
 if(!Object.hasOwn(files,file))return new Response('Not found',{status:404,headers});
 const r=await fetch(ORIGIN+'/revenue-fpg/'+file,{signal:AbortSignal.timeout(15000)});headers['Content-Type']=files[file];
 return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers});
}

// Becoming a Better Muslimah: public Quran reader and source data.
async function serveBabm(request,u){
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 const headers={'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
 const files={'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','manifest.webmanifest':'application/manifest+json; charset=utf-8','icon.svg':'image/svg+xml','sw.js':'text/javascript; charset=utf-8','alimah-learning-preview.html':'text/html; charset=utf-8','alim-learning-preview.html':'text/html; charset=utf-8','educator-application.html':'text/html; charset=utf-8','data/quran-uthmani.json':'application/json; charset=utf-8','data/en.pickthall.json':'application/json; charset=utf-8','data/en.transliteration.json':'application/json; charset=utf-8'};
 if(!Object.hasOwn(files,file))return new Response('Page not found',{status:404,headers});
 try{const r=await fetch(ORIGIN+'/babm/'+file,{signal:AbortSignal.timeout(15000)});headers['Content-Type']=files[file];
 return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers});}catch{return new Response('Website temporarily unavailable',{status:503,headers})}
}

async function serveAnwaar(request,u){
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 const headers={'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
 const files={'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8','icon.svg':'image/svg+xml','poster.svg':'image/svg+xml'};
 if(!Object.hasOwn(files,file))return new Response('Page not found',{status:404,headers});
 try{const r=await fetch(ORIGIN+'/anwaar/'+file,{signal:AbortSignal.timeout(15000)});headers['Content-Type']=files[file];
 return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers});}catch{return new Response('Website temporarily unavailable',{status:503,headers})}
}


// E-LOKISHINI MALL · first-party store. Pass no visitor credentials to the static origin.
async function serveElokishini(request,u){
 if(u.protocol!=='https:'){u.protocol='https:';return Response.redirect(u.href,301)}
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const headers={'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; connect-src 'self' https://bxpexanyoyubxeqqlggh.supabase.co; img-src 'self' data: blob: https://tile.openstreetmap.org https://bxpexanyoyubxeqqlggh.supabase.co; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://www.payfast.co.za; object-src 'none'"};
 if(u.pathname==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers:{...headers,'Content-Type':'text/plain'}});
 const file=['/','/index.html'].includes(u.pathname)?'mall.html':u.pathname.slice(1);
 if(!/^(?:mall\.(?:html|js|css)|sw\.js|app\.webmanifest|icon-(?:192|512)\.png|img\/(?:(?:cat[0-8]|shop[0-8]|ride)\.webp|mark\.svg|(?:400Regular|700Bold)\.ttf|Inter-LICENSE\.txt))$/.test(file))return new Response('Not found',{status:404,headers});
 const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',webp:'image/webp',ttf:'font/ttf',svg:'image/svg+xml',webmanifest:'application/manifest+json',txt:'text/plain'};
 try{
 const versioned=['mall.html','mall.js','mall.css','sw.js','app.webmanifest'].includes(file)||/^img\/cat[0-8]\.webp$/.test(file);
 // The router can deploy before Pages. Limit how long a previous build can be cached under a new version.
 const releaseFile=['mall.js','mall.css','sw.js'].includes(file);
 const source=ORIGIN+'/mall-static/'+file+(versioned?'?v=34266d35c936':'')+(releaseFile?'&rev=2':'');
 const r=await fetch(source,{signal:AbortSignal.timeout(12000),...(releaseFile?{cf:{cacheTtlByStatus:{'200-299':60,'400-599':0}}}:{})});
 if(versioned) headers['Cache-Control']='no-store';
 if(!r.ok)return new Response('Mall temporarily unavailable',{status:503,headers});
 headers['Content-Type']=mime[file.split('.').pop()];
 return new Response(request.method==='HEAD'?null:r.body,{status:200,headers});
 }catch{return new Response('Mall temporarily unavailable',{status:503,headers})}
}
