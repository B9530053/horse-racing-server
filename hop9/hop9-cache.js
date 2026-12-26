'use strict';
const VERSION='hop9-mobile-6-2';
const root=new URL('./',self.location.href);
const home=new URL('?openExternalBrowser=1&v=6.1',root).href;
const allowed=new Set(['qr-v3.js','sunny-v4.mp3'].map(file=>new URL(file,root).href));
async function update(cache,where){
 const r=await fetch(where,{cache:'no-cache',credentials:'omit'});
 if(r.ok&&r.type==='basic'&&!r.redirected&&r.status===200){
  if(where!==home||(await r.clone().text()).includes('name="hop9-version" content="6.1"'))await cache.put(where,r.clone())
 }
 return r
}
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const tab=tabs.map(c=>new URL(c.url)).find(u=>u.origin===root.origin&&u.pathname===root.pathname&&u.searchParams.get('v')==='6.1');
 if(tab){
  tab.hash='';
  try{
   const r=await fetch(tab.href,{cache:'force-cache',credentials:'same-origin'});
   if(r.type==='basic'&&r.ok&&!r.redirected&&(await r.clone().text()).includes('name="hop9-version" content="6.1"'))await cache.put(home,r)
  }catch{}
 }
 if(!await cache.match(home))await update(cache,home);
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
 const page=req.mode==='navigate'&&u.pathname===root.pathname&&['6.1','6','5.1','5','4','3',null].includes(u.searchParams.get('v'));
 if(!page&&!allowed.has(u.href))return;
 const key=page?home:u.href;
 const hit=caches.open(VERSION).then(async cache=>({cache,response:await cache.match(key)}));
 ev.respondWith(hit.then(({cache,response})=>response||update(cache,key)).catch(()=>fetch(req)));

});
