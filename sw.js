// 인터넷이 있으면 최신 파일, 없으면 저장해 둔 파일. 사진과 지도는 저장해 둔 것 먼저.
const C='sg27';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!u.protocol.startsWith('http'))return;
  const own=u.origin===location.origin,cdn=/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname);if(!own&&!cdn)return;
  const put=async r=>{if(r&&(r.ok||r.type==='opaque'))await (await caches.open(C)).put(q,r.clone());return r};
  const old=()=>caches.match(q,{ignoreSearch:own,ignoreVary:true});
  const fresh=own&&!/\.(webp|jpg|png)$/.test(u.pathname);
  // 느린 로밍에서 오래 기다리지 않게 4초만 기다린다
  const quick=()=>new Promise((ok,no)=>{const t=setTimeout(async()=>{const r=await old();if(r)ok(r)},4000);fetch(q).then(put).then(r=>{clearTimeout(t);ok(r)},x=>{clearTimeout(t);no(x)})});
  e.respondWith(fresh?quick().catch(async()=>await old()||(q.mode==='navigate'?caches.match('./'):undefined)||Response.error()):old().then(r=>r||fetch(q).then(put)));
});
