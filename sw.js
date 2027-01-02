const build="4dc4b3f786a27c3d71e4", files=["18-cavern.js","18-drift.js","18-mine.js","18-molten.js","18-temple.js","18-tour.js","18-win.js","art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","cave1672.webp","cave960.webp","font-menu.woff2","game.webmanifest","icon192.png","icon512.png","index.html","privacy.html","styles.css","support.html","three.min.js","updates.js"];
const prefix = "underground-putt-";
const cacheId = prefix + build;
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(cacheId);
  try {
    await cache.addAll(files.map(name => new Request(name,{cache:"reload"})));
    // A rolling deployment can briefly return HTML from the previous release.
    const html = await (await cache.match("index.html")).text();
    if (!html.includes('name="putt-build" content="'+build+'"')) throw Error("Mismatched release");
  } catch (error) {
    await caches.delete(cacheId);
    throw error;
  }
  // V13 has no update UI. Let its next navigation open the new game.
  // Later releases wait until a player chooses Restart now or all tabs close.
  if (await caches.has("underground-putt-a21697a96c5654")) await self.skipWaiting();
})()));
self.addEventListener("message", event => {
  if (event.data?.type === "PUTT_VERSION") event.source.postMessage({type:"PUTT_VERSION",build});
  if (event.data?.type === "PUTT_ACTIVATE") event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", event => event.waitUntil((async () => {
  await self.clients.claim();
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheId).map(k => caches.delete(k)));
})()));
self.addEventListener("fetch",event => {
  const scope = self.registration.scope;
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !url.href.startsWith(scope)) return;
  const name = url.pathname.slice(new URL(scope).pathname.length) || "index.html";
  if (files.includes(name)) event.respondWith(caches.open(cacheId).then(c => c.match(name)).then(hit => hit || fetch(event.request)));
});
