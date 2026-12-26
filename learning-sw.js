const VERSION='hub-shell-v2-03';
const publicFiles=['learning.html','learning/hub.css','learning/hub.js','learning/adapter.js','learning/games.js','learning/bridge.js','learning/hub.webmanifest','learning/book.svg'];
const allowed=new Set(publicFiles.map(p=>new URL(p,self.location.href).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll([...allowed])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('hub-shell-v2-')&&name!==VERSION)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!allowed.has(e.request.url))return;
 e.respondWith(caches.open(VERSION).then(async c=>(await c.match(e.request))||fetch(e.request)));
});
