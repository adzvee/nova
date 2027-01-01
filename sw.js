// Keeps Nova opening without internet. Network first, so updates arrive on the next open.
const C='nova-v5',F=['./','index.html','style.css','art.js','store.js','goals.js','app.js','manifest.webmanifest','icons/192.png','icons/180.png','fonts/anton.woff2','fonts/pinyon.woff2','fonts/sans-400.woff2','fonts/sans-600.woff2','fonts/sans-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
