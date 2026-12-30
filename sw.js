const cacheId="underground-putt-4359e9fea6aa78",files=["01-helpers.js","03-state.js","04-login-and-setup.js","05-ui-panels.js","06-game-modes.js","10-rules.js","11-course-builder.js","12-ball.js","13-rounds-and-scores.js","14-controls.js","15-physics.js","16-main-loop.js","17-audio-weather.js","18-cavern.js","18-drift.js","19-settings.js","20-graphics.js","21-mobile.js","22-cup.js","23-pro-physics.js","24-course-life.js","25-fit-invite.js","26-multiplayer.js","27-map.js","28-replay.js","29-art.js","30-menu.js","31-simulation.js","32-club.js","33-precision.js","34-world.js","35-league.js","36-audio.js","art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","font-menu.woff2","game.webmanifest","icon192.png","icon512.png","index.html","styles.css","three.min.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(cacheId).then(c=>c.addAll(files))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("underground-putt-")&&k!==cacheId).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=="GET"||url.origin!==location.origin)return;
 const name=url.pathname==="/"?"index.html":url.pathname.slice(1);
 if(files.includes(name))e.respondWith(caches.open(cacheId).then(c=>c.match(name)).then(hit=>hit||fetch(e.request)));
});