/* ChessLab: Road to FM. Кэш приложения и проверенного модуля chess.js. */
'use strict';
const BASE=self.registration.scope;
const PREFIX='chesslab:'+BASE+':';
const CACHE_VERSION='v2';
const CACHE=PREFIX+CACHE_VERSION+':0bc9fdc6a85030c1';
const ENTRY=new URL('index.html',BASE).href;
const FILES=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(path=>new URL(path,BASE).href);
const MODULE='https://cdnjs.cloudflare.com/ajax/libs/chess.js/1.4.0/chess.min.js';
const MODULE_SRI='sha384-27GqqWSc7me1sdhVW17ODzP68T/poTz1LAKiLJX/ajM/ovwkVGCmo55N2PJV9VpS';
async function cacheRules(cache){
 // CDN и резервный файл в архиве содержат одинаковые байты.
 const options={mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',integrity:MODULE_SRI};
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),4000);
 let content;
 try{
  const remote=await fetch(new Request(MODULE,{...options,signal:controller.signal}));
  if(!remote.ok)throw Error('CDN unavailable');
  content=await remote.arrayBuffer();
 }catch{
  const local=await fetch(new Request(new URL('chess-1.4.0.min.js',BASE),options));
  if(!local.ok)throw Error('chess.js unavailable');
  content=await local.arrayBuffer();
 }finally{clearTimeout(timer)}
 await cache.put(MODULE,new Response(content,{headers:{'Content-Type':'text/javascript;charset=UTF-8','Access-Control-Allow-Origin':'*'}}));
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.all([cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'}))),cacheRules(cache)]);
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 if(req.url===MODULE){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const hit=await cache.match(MODULE);
   if(hit)return hit;
   await cacheRules(cache);
   return cache.match(MODULE);
  })());
  return;
 }
 const url=new URL(req.url);
 url.search='';url.hash='';
 const key=url.href===BASE?ENTRY:url.href;
 if(!FILES.includes(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(key);
  if(cached)return cached;
  const response=await fetch(req);
  if(response.ok)await cache.put(key,response.clone());
  return response;
 })());
});
