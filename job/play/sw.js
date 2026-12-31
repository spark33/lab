// One Twig without a connection. Online the game always comes from the net, so a new version shows at once; the kept copy is only for when the net is gone.
// The next line is written by stamp.py: run it before every publish.
const BUILD = '1fdc2535933b', FILES = {"RoundedBoxGeometry.js": "d20aeaf7077c459a8d952d215738d7b44fba028440bb862d84b622a34f0c80bb", "daily-level.js": "2bc0ddd6a3490de1b1a89e8a8fb413c16a0dd28c10d3f837ef65ba9d2fa4dfa3", "daily.js": "263adfca16be8fac59015a353ff8c3b660b6f24e3d9300ce021b68dd6525efd2", "engine.js": "2add768048e08a5299798c3c8580a36a0ccbdf4ef30d71939ec383f33e836568", "fonts.css": "00658d096004313b1f801fe2802864d828dc62baa1bca828c512373c8d1cc87a", "game.js": "d5b0613eb1ea046f90d0b78af724b0840d28e06168292d529df8e18bfab83ee9", "hint.js": "ab6855b5abc37462ed07c0d204a099f5ca826e17caf74cb85eab3bee5064fabd", "icon-180.png": "bbf2f707915f45a9ff8b4b11b636751f772d09149f9022fb0018d1b808480989", "icon-32.png": "2cd14a937ba082c36216c6eab6554e7f4c0fa14c3f9bb45cc0162811690987f7", "icon-512.png": "40f3cc9048df8cc907d966541383fad149274e0ab1c132a5cff310189ffd671f", "icon-mask-512.png": "36d11beafa224cec4aded8a86c06fff1da7404845027214ea97604d7792751a6", "index.html": "4ea9c0f0573eb3a10cf80cd85efe18d3cb8d6c097592c78d6551564b58ffca82", "levels.js": "1ab2b10e7cc4e6c0abf918a2d9157a7d91631245138e1f8022d12e329e9d919a", "offer.js": "73d2f876c461b1064097395948bf9e819064d3f91ceaaaf2ef365c5f3efde7a3", "one-twig.webmanifest": "a89ed71cc8fc031197bfbe98266852c8ddd8cca75e33544a198e0380fa15a891", "scene.js": "54ed0b75c2b812ec96dc5b6aaf44a77c71d7ca3229046445c42816378dbf6b8e", "shelf.js": "9abcac8770cfb17e0904bb6b07f55d95294308522bab7124cc6811f760500679", "species.js": "dd607b49c92031f279ca848de061ccea3bd216573fee8afbc62b55bcb70f33ba", "style.css": "bb93f8371ae8724ee32c94f6b0790da50abb3807d3009a811c16cb340783f255", "three.module.min.js": "08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7", "today.js": "3bac4eb77f972e74bdc131178125bdc6bfd8729146695e52db62435a5524f3b5"};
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
