// When anything changes, raise the number here and after ?v= in index.html together, so a phone never mixes old and new files.
// Keeps Nova opening without internet. Network first, so updates arrive on the next open.
const C='nova-v12',F=['./','index.html','style.css?v=12','art.js?v=12','shelf.js?v=12','look.js?v=12','store.js?v=12','cloud.js?v=12','goals.js?v=12','app.js?v=12','manifest.webmanifest','icons/192.png','icons/180.png','fonts/anton.woff2','fonts/pinyon.woff2','fonts/sans-400.woff2','fonts/sans-600.woff2','fonts/sans-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match(e.request,{ignoreSearch:true})).then(r=>r||caches.match('index.html'))))});
