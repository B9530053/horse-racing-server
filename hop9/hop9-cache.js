'use strict';
const VERSION='hop9-mobile-4-1';
const root=new URL('./',self.location.href);
const home=new URL('?openExternalBrowser=1&v=4',root).href;
const allowed=new Set(['qr-v3.js','sunny-v4.mp3'].map(file=>new URL(file,root).href));
async function update(cache,where){
 const r=await fetch(where,{cache:'no-cache',credentials:'omit'});
 if(r.ok&&r.type==='basic'&&!r.redirected&&r.status===200){
  if(where!==home||(await r.clone().text()).includes('name="hop9-version" content="4"'))await cache.put(where,r.clone())
 }
 return r
}
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 await update(cache,home);
 if(!await cache.match(home))throw new Error('game not ready');
 await self.skipWaiting()
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('hop9-mobile-')&&k!==VERSION).map(k=>caches.delete(k)));
 await self.clients.claim()
})()));
self.addEventListener('fetch',ev=>{
 const req=ev.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==root.origin||req.headers.has('range'))return;
 const page=req.mode==='navigate'&&u.pathname===root.pathname&&['4','3',null].includes(u.searchParams.get('v'));
 if(!page&&!allowed.has(u.href))return;
 const key=page?home:u.href;
 const hit=caches.open(VERSION).then(async cache=>({cache,response:await cache.match(key)}));
 ev.respondWith(hit.then(({cache,response})=>response||update(cache,key)).catch(()=>fetch(req)));
 if(page)ev.waitUntil(hit.then(({cache,response})=>response&&update(cache,key)).catch(()=>{}))
});
