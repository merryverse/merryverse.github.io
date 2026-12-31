const CACHE='kids-page-v3';
const SOUNDS=['croudlaugh.mp3','success1.mp3','success2.mp3','success3.mp3','timer.mp3','wrong1.wav','wrong2.mp3','wrong3.mp3'];
const DIR=new URL('./',self.location.href).pathname;

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const urls=[...pages.map(p=>p.url),...SOUNDS.map(f=>DIR+'sound/'+f)];
    await Promise.all(urls.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('kids-page-')&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  const same=url.origin===self.location.origin;
  if(req.mode==='navigate'){
    if(!same||(url.pathname!==DIR&&url.pathname!==DIR+'index.html'))return;
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      try{
        const res=await fetch(req);
        if(res.ok)await c.put(req,res.clone());
        return res;
      }catch(err){
        return (await c.match(req,{ignoreSearch:true}))||Response.error();
      }
    })());
  }else if((same&&url.pathname.startsWith(DIR+'sound/'))||/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      const hit=await c.match(req.url);
      if(hit)return hit;
      const res=await fetch(req);
      if(res.status===200||res.type==='opaque')await c.put(req.url,res.clone()).catch(()=>{});
      return res;
    })());
  }
});
