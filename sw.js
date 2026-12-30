/* ネットがないときも開けるように、ファイルを端末に保存する。
   つながるときはいつも新しいほうを使うので、index.html を入れ替えてもここは変えなくてよい */
const V='kawara-1', CORE=['./','index.html','remote.html','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('kawara-')===0&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const isFont=u=>/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u);
/* 最初に開いたときに読んだ文字の形も保存しておく */
self.addEventListener('message',e=>{const l=(e.data&&e.data.fonts||[]).filter(isFont);e.waitUntil(caches.open(V).then(c=>Promise.all(l.map(u=>c.match(u).then(h=>h||c.add(u).catch(()=>{}))))))});
self.addEventListener('fetch',e=>{
  const q=e.request,u=q.url.split(/[?#]/)[0];if(q.method!=='GET')return;
  if(isFont(q.url)){e.respondWith(caches.open(V).then(c=>c.match(q.url).then(h=>h||fetch(q).then(r=>{if(r.ok||r.type==='opaque')c.put(q.url,r.clone());return r}))));return}
  if(u.indexOf(self.registration.scope)!==0)return;
  e.respondWith(caches.open(V).then(c=>{
    const saved=()=>c.match(u);
    const net=fetch(q.mode==='navigate'?new Request(q.url,{cache:'no-cache'}):q).then(r=>{if(r.ok){c.put(u,r.clone());return r}
      return saved().then(h=>h||r)}); // 置き場所が消えて404になっても、保存したほうを出す
    // 電波が弱くて4秒たっても来ないときは、保存したほうを出す
    const slow=new Promise(ok=>setTimeout(ok,4000)).then(saved).then(h=>h||net);
    e.waitUntil(net.catch(()=>{}));
    return Promise.race([net,slow]).catch(()=>saved().then(h=>h||Response.error()));
  }));
});
