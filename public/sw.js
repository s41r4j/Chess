// Offline support. Pages and code check the network first so a new deployment shows up
// at once; images, fonts and the chess engine are cached after their first use.
const CACHE='chess-v3'
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./land-medieval.png','./top-medieval.png','./citadel.png','./crest.png'])).catch(()=>{}))
 self.skipWaiting()
})
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))))
 self.clients.claim()
})
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||url.pathname.endsWith('/play/health'))return
 const stable=/\.(png|woff2?|wasm)$|stockfish|\/assets\//.test(url.pathname)
 if(stable){
   e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
     if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
     return res
   })))
 }else{
   e.respondWith(fetch(req).then(res=>{
     if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
     return res
   }).catch(()=>caches.match(req).then(hit=>hit||caches.match('./index.html'))))
 }
})
