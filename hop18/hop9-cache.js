'use strict';
const VERSION='hop18-mobile-1';
const root=new URL('./',self.location.href);
const home=new URL('?v=18',root).href;
const allowed=new Set(['qr-v3.js','sunny-v4.mp3'].map(file=>new URL(file,root).href));
async function update(cache,where){
 const r=await fetch(where,{cache:'no-cache',credentials:'omit'});
 if(r.ok&&r.type==='basic'&&!r.redirected&&r.status===200){
  if(where!==home||(await r.clone().text()).includes('name="hop9-version" content="18"'))await cache.put(where,r.clone())
 }
 return r
}
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const tab=tabs.map(c=>new URL(c.url)).find(u=>u.origin===root.origin&&u.pathname===root.pathname&&u.searchParams.get('v')==='18');
 if(tab){
  tab.hash='';
  try{
   const r=await fetch(tab.href,{cache:'force-cache',credentials:'same-origin'});
   if(r.type==='basic'&&r.ok&&!r.redirected&&(await r.clone().text()).includes('name="hop9-version" content="18"'))await cache.put(home,r)
  }catch{}
 }
 if(!await cache.match(home))await update(cache,home);
 if(!await cache.match(home))throw new Error('game not ready');
 await self.skipWaiting()
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('hop18-mobile-')&&k!==VERSION).map(k=>caches.delete(k)));
 await self.clients.claim()
})()));
async function songRange(req,range){
 const hit=await caches.open(VERSION).then(c=>c.match(req.url)).catch(()=>null);
 if(!hit||hit.status!==200)return fetch(req);
 const buf=await hit.arrayBuffer(),n=buf.byteLength;
 const start=Number(range[1]),end=range[2]?Math.min(n-1,Number(range[2])):n-1;
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
 return new Response(buf.slice(start,end+1),{status:206,headers:{
  'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
  'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+n
 }})
}
self.addEventListener('fetch',ev=>{
 const req=ev.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==root.origin)return;
 if(req.headers.has('range')){
  const range=/^bytes=(\d+)-(\d*)$/i.exec(req.headers.get('range'));
  if(range&&u.href===new URL('sunny-v4.mp3',root).href)ev.respondWith(songRange(req,range));
  return
 }
 const page=req.mode==='navigate'&&u.pathname===root.pathname&&['18','17','16','15','14','13','12','11','10.6','10.5','10.4','10.3','10.2','10.1','10','9.1','9','8','7','6.1','6','5.1','5','4','3',null].includes(u.searchParams.get('v'));
 if(!page&&!allowed.has(u.href))return;
 const key=page?home:u.href;
 const hit=caches.open(VERSION).then(async cache=>({cache,response:await cache.match(key)}));
 ev.respondWith(hit.then(({cache,response})=>response||update(cache,key)).catch(()=>fetch(req)));

});
