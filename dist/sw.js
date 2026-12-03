const CACHE='sixfold-v1.4.0';
const ASSETS=['./','./index.html','./styles.css','./app.js','./engine.js','./data.js','./storage.js','./i18n.js','./messages-zh.js','./data-zh.js','./reading-export.js','./context.js','./guidance.js','./guidance-view.js','./hex-lenses.js','./timeframe.js','./outlook.js','./outlook-view.js','./wealth-guidance.js','./brief.js','./manifest.webmanifest','./assets/icon.svg','./assets/fonts.css','./assets/dm-sans-400.ttf','./assets/dm-sans-500.ttf','./assets/dm-sans-600.ttf','./assets/dm-sans-700.ttf','./assets/lora-400.ttf','./assets/lora-500.ttf','./assets/lora-italic-400.ttf'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('sixfold-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  // Network first keeps deployed content current; cache only successful responses.
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)));}
    return response;
  }).catch(async()=>{
    const cached=await caches.match(event.request);
    if(cached)return cached;
    if(event.request.mode==='navigate')return await caches.match('./index.html')||Response.error();
    return Response.error();
  }));
});
