// One Twig without a connection. Online the game always comes from the net, so a new version shows at once; the kept copy is only for when the net is gone.
// The next line is written by stamp.py: run it before every publish.
const BUILD = '82110af87c49', FILES = {"RoundedBoxGeometry.js": "d20aeaf7077c459a8d952d215738d7b44fba028440bb862d84b622a34f0c80bb", "daily-level.js": "2bc0ddd6a3490de1b1a89e8a8fb413c16a0dd28c10d3f837ef65ba9d2fa4dfa3", "daily.js": "263adfca16be8fac59015a353ff8c3b660b6f24e3d9300ce021b68dd6525efd2", "engine.js": "2add768048e08a5299798c3c8580a36a0ccbdf4ef30d71939ec383f33e836568", "fonts.css": "504c50a6a6e1b13fe7d3ef2958fc002b274e2c3f600dd385a0db9e2f8e545624", "game.js": "5107c85b8ba0641efc62989fce62abc2750f84e2a9b77cb99d70fac300ba886d", "hint.js": "ab6855b5abc37462ed07c0d204a099f5ca826e17caf74cb85eab3bee5064fabd", "icon-180.png": "bbf2f707915f45a9ff8b4b11b636751f772d09149f9022fb0018d1b808480989", "icon-32.png": "2cd14a937ba082c36216c6eab6554e7f4c0fa14c3f9bb45cc0162811690987f7", "icon-512.png": "40f3cc9048df8cc907d966541383fad149274e0ab1c132a5cff310189ffd671f", "icon-mask-512.png": "36d11beafa224cec4aded8a86c06fff1da7404845027214ea97604d7792751a6", "index.html": "a05ef2496a5fdea8e16fc69794aa29e60b56ea4acc96b9feafd5dc528cf22588", "levels.js": "001e40a3018a4e8a82cc3710432817b396084ca509c391a898b8562a8e7dad3a", "offer.js": "78e3a539d528972a68c06ad43974909c6dfddc52d940e8bf922eb5bc25730b3a", "one-twig.webmanifest": "3ae8ac3e5f5d0b030a529720e77a3497b437b355f038660e888e3d1aadd06c2f", "scene.js": "6c6a672bf0ea3dfee23e773da2471b23fdae156fd1dd5db53eaf0ebff54f8bbb", "shelf.js": "efb621dcbb4fc6c92c131bfe977b87550bb94b825d9c0d47998fd2e0437be240", "species.js": "c9e3f88163fbefa4263b92bb0b1c57c05c01258a78bd9e78431221f50a9be731", "style.css": "31ab9eb1973a3c0b923fd25f5d9cd683b0d5455a9042d0fa490be5487f82d86d", "three.module.min.js": "08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7", "today.js": "3bac4eb77f972e74bdc131178125bdc6bfd8729146695e52db62435a5524f3b5"};
const NAME = 'one-twig-' + BUILD, WAIT = 4000, STUCK = 8000; // ms before a silent net counts as gone, for the page and for a file
const home = () => new URL('./', self.location).href, offline = new Set(); let lost = false; // a page that was opened from the kept copy gets all its files from it, never a mix of two versions. lost: the same for Safari, which doesn't say which page asks
const kept = async (url) => (await caches.open(NAME)).match(url, { ignoreSearch: true });
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const all = await Promise.all(Object.keys(FILES).map(async (f) => { const url = f === 'index.html' ? './' : f, r = await fetch(url, { cache: 'no-cache' }), sum = await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer());
    if (!r.ok || [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('') !== FILES[f]) throw new Error('not this build: ' + f); return [url, r]; })); // just after a publish the host can still send old files, or a page in place of a missing one
  const c = await caches.open(NAME); for (const [url, r] of all) await c.put(url, r); await self.skipWaiting(); })())); // all or nothing
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('one-twig-') && n !== NAME) await caches.delete(n); await self.clients.claim(); })()));
const net = (req, ms) => new Promise((yes, no) => { const t = ms && setTimeout(() => no(new Error('slow')), ms); fetch(req).then((r) => { clearTimeout(t); yes(r); }, (x) => { clearTimeout(t); no(x); }); });
async function page(e) {
  try { const r = await net(e.request, WAIT); if (r.status < 500) { lost = false; return r; } } catch (x) { /* no net */ }
  const r = await kept(home()); if (r) { lost = true; if (e.resultingClientId) offline.add(e.resultingClientId); return r; }
  return fetch(e.request); }
async function file(e) {
  if (lost || offline.has(e.clientId)) { const r = await kept(e.request.url); if (r) return r; }
  try { return await net(e.request, STUCK); } catch (x) { const r = await kept(e.request.url); if (r) return r; throw x; } }
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(home())) return;
  if (e.request.mode === 'navigate') { if (u.href.split(/[?#]/)[0] === home() || u.pathname.endsWith('/index.html')) e.respondWith(page(e)); } else e.respondWith(file(e)); });
