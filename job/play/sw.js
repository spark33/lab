// One Twig without a connection. Online the game always comes from the net, so a new version shows at once; the kept copy is only for when the net is gone.
// The next line is written by stamp.py: run it before every publish.
const BUILD = '8834bb428803', FILES = ["Mansalva-Regular.ttf", "RoundedBoxGeometry.js", "daily-level.js", "daily.js", "engine.js", "game.js", "hint.js", "icon-180.png", "icon-32.png", "icon-512.png", "icon-mask-512.png", "index.html", "levels.js", "offer.js", "one-twig.webmanifest", "scene.js", "shelf.js", "species.js", "style.css", "three.module.min.js", "today.js"];
const NAME = 'one-twig-' + BUILD, WAIT = 4000; // ms before a silent net counts as gone
const home = () => new URL('./', self.location).href, offline = new Set(); // pages that were opened from the kept copy get all their files from it, never a mix of two versions
const kept = async (url) => (await caches.open(NAME)).match(url, { ignoreSearch: true });
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(NAME); await c.addAll(['./', ...FILES.filter((f) => f !== 'index.html')].map((f) => new Request(f, { cache: 'no-cache' }))); await self.skipWaiting(); })())); // all or nothing
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('one-twig-') && n !== NAME) await caches.delete(n); await self.clients.claim(); })()));
const net = (req, ms) => new Promise((yes, no) => { const t = ms && setTimeout(() => no(new Error('slow')), ms); fetch(req).then((r) => { clearTimeout(t); yes(r); }, (x) => { clearTimeout(t); no(x); }); });
async function page(e) {
  try { const r = await net(e.request, WAIT); if (r.status < 500) return r; } catch (x) { /* no net */ }
  const r = await kept(home()); if (r) { offline.add(e.resultingClientId); return r; }
  return fetch(e.request); }
async function file(e) {
  if (offline.has(e.clientId)) { const r = await kept(e.request.url); if (r) return r; }
  try { return await fetch(e.request); } catch (x) { const r = await kept(e.request.url); if (r) return r; throw x; } }
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(home())) return;
  if (e.request.mode === 'navigate') { if (u.href.split(/[?#]/)[0] === home() || u.pathname.endsWith('/index.html')) e.respondWith(page(e)); } else e.respondWith(file(e)); });
