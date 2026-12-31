const cacheId="underground-putt-c0c5ec17ba3969",files=["18-cavern.js","18-drift.js","18-mine.js","18-molten.js","18-temple.js","18-tour.js","18-win.js","art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","cave1672.webp","cave960.webp","font-menu.woff2","game.webmanifest","icon192.png","icon512.png","index.html","styles.css","three.min.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(cacheId).then(c=>c.addAll(files.map(name=>new Request(name,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("underground-putt-")&&k!==cacheId).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=="GET"||url.origin!==location.origin)return;
 const scope=new URL(self.registration.scope).pathname;
 if(!url.pathname.startsWith(scope))return;
 const name=url.pathname.slice(scope.length)||"index.html";
 if(files.includes(name))e.respondWith(caches.open(cacheId).then(c=>c.match(name)).then(hit=>hit||fetch(e.request)));
});