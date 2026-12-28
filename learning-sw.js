const VERSION='hub-shell-v2-08';
const publicFiles=['learning.html','learning/hub.css','learning/hub.js','learning/adapter.js','learning/games.js','learning/bridge.js','learning/live-recorder.js','learning/hub.webmanifest','learning/book.svg'];
const allowed=new Set(publicFiles.map(p=>new URL(p,self.location.href).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll([...allowed])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('hub-shell-v2-')&&name!==VERSION)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!allowed.has(e.request.url))return;
 // 有網就攞最新，3 秒冇回應或者離線先用快取。以前快取優先，改咗程式仍然會行舊版。
 e.respondWith((async()=>{
  const c=await caches.open(VERSION),old=await c.match(e.request);
  const net=fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(e.request,r.clone());return r});
  if(!old)return net;
  net.catch(()=>{});
  return Promise.race([net.then(r=>r.ok?r:old,()=>old),new Promise(r=>setTimeout(r,3000,old))]);
 })());
});
