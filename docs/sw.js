// Copia sin conexión. Primero internet; si falla, lo último guardado.
const P = 'ihi-web-', V = P + '202612301744', F = ["./", "pwa.js", "acerca.js", "manifest.webmanifest", "iconos/icono-192.png", "puente.js", "app.css", "app.js", "calculo.js", "publicas.js", "buscador.js", "ambito.js", "movil.css", "movil.js", "cuenta.js", "manual.js", "data/base.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
// las dos aplicaciones comparten dirección base: cada una borra solo sus propias copias
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith(P) && k != V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method != 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const k = u.origin + u.pathname; e.respondWith((async () => { const c = await caches.open(V); try { const r = await fetch(e.request, {cache: 'no-cache'}); if (r.ok) await c.put(k, r.clone()); return r; } catch (x) { const g = await c.match(k); if (g) return g; throw x; } })()); });
