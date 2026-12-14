// Bewaart de pagina en alle geluiden op de telefoon, zodat het geluidenbord ook zonder internet werkt.
// Verander VERSIE als er bestanden wijzigen; dan haalt de telefoon bij de volgende keer online alles opnieuw op.
const VERSIE = "kerst-geluiden-v3";
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;800&display=swap";
const BESTANDEN = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png",
  ...["wind", "koe", "ezel", "hoeven", "baby", "stro", "klop", "deur", "schapen", "harp", "koor",
      "belletjes", "kameel", "ster", "kistje", "muntjes", "lucifer", "kurk", "muziekdoos"]
    .map(n => `./geluiden/${n}.mp3`),
  "./geluiden/vuur.wav"
];

async function bewaarLettertype(cache) {
  try {
    const css = await fetch(FONT_CSS, { mode: "cors" });
    if (!css.ok) return;
    await cache.put(FONT_CSS, css.clone());
    const urls = [...(await css.text()).matchAll(/url\((https:[^)]+\.woff2)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(u => cache.add(new Request(u, { mode: "cors" })).catch(() => {})));
  } catch (e) { /* zonder lettertype werkt alles ook */ }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSIE);
    await cache.addAll(BESTANDEN.map(u => new Request(u, { cache: "reload" })));   // altijd vers van internet
    await bewaarLettertype(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const naam of await caches.keys()) if (naam !== VERSIE) await caches.delete(naam);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSIE);
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(event.request);
      if (res.ok && (event.request.url.startsWith(self.location.origin) || event.request.url.includes("fonts.g")))
        cache.put(event.request, res.clone());
      return res;
    } catch (e) {
      if (event.request.mode === "navigate") return (await cache.match("./index.html")) || Response.error();
      return Response.error();
    }
  })());
});
