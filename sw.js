// 網頁 App 用：先抓網路最新版，離線時用快取
const C='r2778';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok){const c=r.clone();caches.open(C).then(k=>k.put(e.request,c));} return r; }).catch(()=>caches.match(e.request)));
});
