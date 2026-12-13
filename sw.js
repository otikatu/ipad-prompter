const V='pr-1213k';
const MUST=['./','index.html'];const EXTRA=['manifest.json','icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{
  await c.addAll(MUST); // 画面に要る物だけは必ず入れる
  await Promise.all(EXTRA.map(u=>c.add(u).catch(()=>{}))); // アイコン等は失敗しても止めない
}).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pr-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// まずネットから取る。3秒たっても返らない・エラーの時は保存分を出す（保存分がなければネットを待つ）
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);if(url.origin!==self.location.origin)return;
  const cached=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):undefined));
  const net=fetch(e.request,{cache:'no-cache'}).then(r=>{
    if(r&&r.ok&&r.type==='basic'){const cp=r.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,cp)));}
    return r;
  });
  e.respondWith(new Promise(resolve=>{
    let done=false;const fin=r=>{if(!done&&r){done=true;resolve(r);}};
    const t=setTimeout(()=>cached().then(fin),3000);
    net.then(r=>{if(r.ok){clearTimeout(t);fin(r);}else cached().then(c=>fin(c||r));})
       .catch(()=>{clearTimeout(t);cached().then(c=>c?fin(c):fin(Response.error()));});
  }));
});
