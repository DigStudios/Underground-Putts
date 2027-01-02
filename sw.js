const build="95179017817bc1fc237b", files=["18-cavern.js","18-drift.js","18-mine.js","18-molten.js","18-temple.js","18-tour.js","18-win.js","art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","cave1672.webp","cave960.webp","font-menu.woff2","game.webmanifest","icon192.png","icon512.png","index.html","privacy.html","styles.css","support.html","three.min.js","updates.js"];
const prefix = "underground-putt-";
const cacheId = prefix + build;
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(cacheId);
  try {
    await cache.addAll(files.map(name => new Request(name,{cache:"no-cache"})));
    // A rolling deployment can briefly return HTML from the previous release.
    const html = await (await cache.match("index.html")).text();
    if (!html.includes('name="putt-build" content="'+build+'"')) throw Error("Mismatched release");
  } catch (error) {
    await caches.delete(cacheId);
    throw error;
  }
  // Existing tabs keep playing. Only a navigation replaces a running game.
  await self.skipWaiting();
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
// When online, consult the small release file before returning a cached page.
// A failed deploy or offline launch can still use the last complete game.
async function openGame(request) {
  const cached = await caches.match("index.html",{cacheName:cacheId});
  if (!cached) return fetch(request);
  try {
    const v = await fetch("version.json",{cache:"no-store",signal:AbortSignal.timeout(3500)});
    if (v.ok && (await v.json()).build === build) return cached;
  } catch { return cached; }
  try {
    const page = await fetch(request,{cache:"no-store",signal:AbortSignal.timeout(12000)});
    if (page.ok && (await page.clone().text()).includes('name="putt-build"')) return page;
  } catch {}
  return cached;
}
self.addEventListener("fetch",event => {
  const scope = self.registration.scope;
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !url.href.startsWith(scope)) return;
  const name = url.pathname.slice(new URL(scope).pathname.length) || "index.html";
  if (name === "index.html" && event.request.mode === "navigate") {
    event.respondWith(openGame(event.request));
    return;
  }
  // New HTML can load before its offline cache has finished installing.
  if (url.searchParams.has("v") && url.searchParams.get("v") !== build) return;
  if (files.includes(name)) event.respondWith(caches.match(name,{cacheName:cacheId}).then(hit => hit || fetch(event.request)));
});
