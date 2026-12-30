const fs=require('fs'),crypto=require('crypto');
const files=fs.readdirSync(".").filter(f=>/^(index\.html|styles\.css|three\.min\.js|\d\d-[\w-]+\.js|art-\d\.jpg|font-menu\.woff2|cave(?:960|1672)\.webp|icon\d+\.png|game\.webmanifest)$/.test(f));
const hash=crypto.createHash("sha256");files.forEach(f=>hash.update(fs.readFileSync(f)));
fs.writeFileSync("sw.js",`const cacheId="underground-putt-${hash.digest("hex").slice(0,14)}",files=${JSON.stringify(files)};
self.addEventListener("install",e=>e.waitUntil(caches.open(cacheId).then(c=>c.addAll(files.map(name=>new Request(name,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("underground-putt-")&&k!==cacheId).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=="GET"||url.origin!==location.origin)return;
 const scope=new URL(self.registration.scope).pathname;
 if(!url.pathname.startsWith(scope))return;
 const name=url.pathname.slice(scope.length)||"index.html";
 if(files.includes(name))e.respondWith(caches.open(cacheId).then(c=>c.match(name)).then(hit=>hit||fetch(e.request)));
});`);console.log(files.length,"cached game assets");
