// One Twig without a connection. Online the game always comes from the net, so a new version shows at once; the kept copy is only for when the net is gone.
// The next line is written by stamp.py: run it before every publish.
const BUILD = 'da22eccef33d', FILES = {"Mansalva-Regular.ttf": "613ca294f0a364fd282a06d5e8a65db5d8f2bb8b834f8b21437a53cf70dafb8a", "RoundedBoxGeometry.js": "d20aeaf7077c459a8d952d215738d7b44fba028440bb862d84b622a34f0c80bb", "daily-level.js": "2bc0ddd6a3490de1b1a89e8a8fb413c16a0dd28c10d3f837ef65ba9d2fa4dfa3", "daily.js": "263adfca16be8fac59015a353ff8c3b660b6f24e3d9300ce021b68dd6525efd2", "engine.js": "2add768048e08a5299798c3c8580a36a0ccbdf4ef30d71939ec383f33e836568", "game.js": "cfee4b34c17a6721c107079285b3ffe53b8039d4ef2ef62abc07555787cdfb39", "hint.js": "ab6855b5abc37462ed07c0d204a099f5ca826e17caf74cb85eab3bee5064fabd", "icon-180.png": "ba399aeddff1c0b995f42268748be056fd1a3d6b41c9153006ad656626b0a5a9", "icon-32.png": "60d73638338ce13c8c99ab28629a93ab869e01df313770ae42a007a18a94e348", "icon-512.png": "c3be73a540b317ef7ff55a3e1ff3c6415846c40924235019b98dcb5af8f3285a", "icon-mask-512.png": "daae2e5e1596f9dcfe385c18b1ca674f679c6f1b4dbac480b79f8b6864bed8f0", "index.html": "ea9adaaf5ad9815987d3a7d4ca03ac3704edf5bec3deee72630ad8b8c6cc794c", "levels.js": "f9db890808ad325f9f0d733dc335755712513d1b909d59ab3b78ccb9e3366967", "offer.js": "f9cdebb94b37c2841f6aa4bfdd83b84e89680fa0592e16453d7a16ce37ac8304", "one-twig.webmanifest": "f5ff428aab6aad2376c66aad10a9c3ba5c5c20e0ffe799d18417f00fb79fb61d", "scene.js": "2d8df1867fdff1030197142b92b3463c8558ed3a120a64f2507920cf614d5c72", "shelf.js": "2fc64af470b257af49e343b4d713d56d2d07ed884a7483f6fc1cf3ae1466bb28", "species.js": "b3ec2e4eec651fbe19f49fbb0c41254393e3a4dc76e0896e00239265be697348", "style.css": "c27c4fdbda5bb88ec3ae49c280c420ae7ecd994324d2f00db5288d61a596f648", "three.module.min.js": "08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7", "today.js": "3bac4eb77f972e74bdc131178125bdc6bfd8729146695e52db62435a5524f3b5"};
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
