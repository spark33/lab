// The room, the pot, the goals and the plant. The room, pot and goals are built once per window size.
// The plant is three instanced meshes (stems, needle tufts, flowers); growth runs in the vertex shader from times stored per instance.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
const E = window.Engine, { key, unkey, toXY } = E;
const V = (x, y, z) => new T.Vector3(x, y, z);
const COBALT = '#1b3a9c', PINK = '#d92f6b', WHITE = '#f3f2ea';
const S0 = 45, D = 42, CAM = 9, WALL = -2.15, FRONT = 2.3, RX = 238; // px per world unit; the root stands at RX
const POT_R = 3.12, POT_H = 4.95, POT_D = 0.6, U = 1.16, ROOT = -4.18; // pot; twig step on it; where the twig starts
const NEEDLES = 40;
let seed = 7; const rnd = (s) => { if (s !== undefined) seed = s >>> 0; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const hash = (q, r, d = 0) => ((q + 40) * 7919 + (r + 40) * 104729 + d * 1299709) >>> 0;

// ---------- time ----------
const opts = new URLSearchParams(location.hash.slice(1)), slow = +opts.get('slow') || 1;
export const now = () => performance.now() / 1000 / slow;
const tw = (v) => ({ a: v, b: v, t: 0, d: 0.001 }); // a value on its way from a to b
const val = (w, t) => { const x = Math.min(1, Math.max(0, (t - w.t) / w.d)); return w.a + (w.b - w.a) * (w.io ? x * x * (3 - 2 * x) : 1 - (1 - x) ** 3); };
const go = (w, b, start, d, io) => { w.a = val(w, now()); w.b = b; w.t = start; w.d = Math.max(0.001, d); w.io = io; poke(start + d); return w; };

// ---------- renderer ----------
const canvas = document.getElementById('c');
const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T.NoToneMapping; R.info.autoReset = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera();
{ const e = new T.Scene(); e.background = new T.Color('#8d7a4e'); // a tiny room to reflect: dark walls, one bright window
  const pane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: new T.Color(9, 9, 9), side: T.DoubleSide }));
  for (const [x, y] of [[-1, 1], [0.2, 1], [-1, -0.5], [0.2, -0.5]]) { const p = pane.clone(); p.scale.set(1.0, 1.3, 1); p.position.set(x * 1.1 - 2.2, y * 1.1 + 2.2, 4); p.lookAt(0, 0, 0); e.add(p); }
  const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(e, 0.01).texture; scene.environmentIntensity = 0.42; g.dispose(); }
const sunDir = V(-0.62, 0.78, 0.95).normalize(), sun = new T.DirectionalLight('#fff4e2', 2.0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target, new T.HemisphereLight('#fff6ea', '#ffd9a0', 1.72));

const room = new T.Group(), pot = new T.Group(), plant = new T.Group(), gobo = new T.Group();
scene.add(room, pot, plant, gobo);
const mesh = (to, geo, mat, cast = true, recv = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; to.add(m); return m; };
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
function merge(parts) { // [geometry, matrix, colour] -> one geometry
  const P = [], N = [], C = [], I = [], v = V(), nm = new T.Matrix3(); let base = 0;
  for (const [g, m, c] of parts) { const p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
    for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + base); base += p.count; }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); o.setIndex(I); return o; }

// ---------- the plant's shaders ----------
const uni = { uT: { value: 0 }, uR: { value: 1 }, uB: { value: 0 }, uYoung: { value: new T.Color('#8fae3a') }, uOld: { value: new T.Color('#7a4f33') }, uPal: { value: ['#1f7a3c', '#2f9440', '#4fac3c', '#7cc53a', '#a9da44'].map((c) => new T.Color(c)) } };
const HEAD = `uniform float uT,uR,uB; uniform vec3 uYoung,uOld,uPal[5]; varying vec3 vCol; attribute vec4 aG;
float kf(vec4 a){float x=clamp((uT-a.z)/a.w,0.,1.);x=1.-(1.-x)*(1.-x)*(1.-x);return mix(a.x,a.y,x);}\n`;
const STEM = HEAD + `attribute vec3 aA,aB,aM,aE; attribute vec4 aRad,aAge; attribute vec2 aX;
void shape(out vec3 P,out vec3 N){ float g=kf(aG),t=position.y*g,L=length(aB-aA),t2=t*t,t3=t2*t; vec3 m0=aM*L,m1=aE*L;
 vec3 c=(2.*t3-3.*t2+1.)*aA+(t3-2.*t2+t)*m0+(3.*t2-2.*t3)*aB+(t3-t2)*m1;
 vec3 d=normalize((6.*t2-6.*t)*aA+(3.*t2-4.*t+1.)*m0+(6.*t-6.*t2)*aB+(3.*t2-2.*t)*m1),s=normalize(cross(d,vec3(0.,0.,1.))),u=cross(s,d);
 vec2 rr=mix(aRad.xy,aRad.zw,uR); float r=mix(rr.x,rr.y,t),e=min(t,1.-t);
 r*=1.+.05*sin(t*17.+aA.y*5.)+.2*exp(-e*e*90.); float f=max(0.,1.-t/.7); r*=1.+aX.x*.55*f*f;
 r*=.35+.65*min(1.,g*1.3); r*=mix(1.,sqrt(max(0.,1.-pow(position.y,8.))),1.-smoothstep(.96,1.,g)); r*=1.+aX.y*1.1*smoothstep(.45,.85,position.y); r*=step(.002,g);
 P=c+(s*position.x+u*position.z)*r; N=normalize(s*position.x+u*position.z);
 vec2 ag=mix(aAge.xy,aAge.zw,uR); vCol=mix(uYoung,uOld,clamp(mix(ag.x,ag.y,t)*1.5,0.,1.)); }\n`;
const TUFT = HEAD + `attribute vec3 aC,aN; attribute vec4 aS,aQ; attribute float aV;
void shape(out vec3 P,out vec3 N){ float g=kf(aG); vec3 a=normalize(cross(aN,vec3(.31,.2,.93))),b=cross(a,aN); float c=cos(aS.y),s=sin(aS.y);
 vec3 p=position; p.xz*=mix(.25,1.,g); p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); vec3 n=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);
 P=aC+aN*(mix(aQ.x,aQ.y,uR)*.8+.03)+(a*p.x+aN*p.y+b*p.z)*aS.x*g; N=a*n.x+aN*n.y+b*n.z;
 float k=clamp((1.-mix(aQ.z,aQ.w,uR))*3.4+aS.z*1.4-.9+aV*.5,0.,4.); int i=int(min(k,3.)); vCol=mix(uPal[i],uPal[i+1],k-float(i))*(1.+aV*.22); }\n`;
const FLOWER = HEAD + `attribute vec4 aP,aK; attribute vec3 aF;
void shape(out vec3 P,out vec3 N){ float g=kf(aG),b=clamp(uB*1.6-aF.x*.6,0.,1.); b=b*b*(3.-2.*b); float t=aK.x;
 float th=mix(mix(.28*(1.-t),1.05-t*.98,g),1.55-t*1.25,b),c=cos(th),s=sin(th),cy=cos(aK.y),sy=sin(aK.y);
 vec3 p=position*aK.w; p.y+=.06*sin(t*3.14); p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); p=vec3(p.x*cy+p.z*sy,p.y+.02+t*.34,p.z*cy-p.x*sy);
 vec3 n=vec3(normal.x,normal.y*c-normal.z*s,normal.y*s+normal.z*c); n=vec3(n.x*cy+n.z*sy,n.y,n.z*cy-n.x*sy);
 float cz=cos(aP.w),sz=sin(aP.w); p*=1.05*g*aF.z; P=aP.xyz+vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,p.z); N=vec3(n.x*cz-n.y*sz,n.x*sz+n.y*cz,n.z);
 vCol=mix(mix(vec3(.76,.042,.187),vec3(.888,.145,.328),aK.z),vec3(.9,.87,.8),aF.y)*(.82+t*.32); }\n`;
function wire(mat, head, depth) {
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 gP,gN; shape(gP,gN); vec3 transformed=gP;');
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 gP,gN; shape(gP,gN); vec3 objectNormal=gN;').replace('#include <begin_vertex>', 'vec3 transformed=gP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vCol;'); } };
  mat.customProgramCacheKey = () => head.length + (depth ? 'd' : 'c'); return mat; }
function flock(base, attrs, cap, head, mat) { // one instanced mesh with its own attributes
  const g = new T.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  const at = {}; for (const k in attrs) { const a = at[k] = new T.InstancedBufferAttribute(new Float32Array(cap * attrs[k]), attrs[k]); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); }
  g.instanceCount = 0; const m = mesh(plant, g, wire(mat, head)); m.frustumCulled = false; m.customDepthMaterial = wire(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), head, true);
  let n = 0;
  return { m, g, cap, start() { n = 0; }, put(o) { if (n >= cap) return; for (const k in at) at[k].array.set(o[k], n * attrs[k]); n++; }, end() { g.instanceCount = n; for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, n * attrs[k]); at[k].needsUpdate = true; } } }; }
const geo = (P, N, I, extra = {}) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); for (const k in extra) g.setAttribute(k, new T.Float32BufferAttribute(...extra[k])); g.setIndex(I); return g; };
let stems, tufts, flowers;
{ const P = [], I = [], n = 11, m = 9; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2; P.push(Math.cos(a), i / n, Math.sin(a)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
  stems = flock(geo(P, P, I), { aA: 3, aB: 3, aM: 3, aE: 3, aRad: 4, aAge: 4, aX: 2, aG: 4 }, 900, STEM, std('#fff', { roughness: 0.85 })); }
{ const P = [], N = [], B = [], I = [], up = V(0, 1, 0), q = new T.Quaternion(), v = V(); rnd(5); // one tuft: 40 bent needles, three-sided
  for (let k = 0; k < NEEDLES; k++) { const d = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().add(V(0.1, 0.5, 0)).normalize(); if (d.y < -0.1) { d.y += 0.7; d.normalize(); }
    q.setFromUnitVectors(up, d).multiply(new T.Quaternion().setFromAxisAngle(up, rnd() * 6.28)); const len = 0.8 + rnd() * 0.4, br = rnd() * 2 - 1, b0 = P.length / 3;
    for (const [y, w] of [[0, 1], [0.55, 0.72], [1, 0.05]]) for (let j = 0; j < 3; j++) { const a = j / 3 * 6.283; v.set(Math.cos(a) * w * 0.058, y * len, Math.sin(a) * w * 0.058 - y * y * 0.16).applyQuaternion(q).addScaledVector(up, 0.12); P.push(v.x, v.y, v.z); v.set(Math.cos(a), 0.05, Math.sin(a)).normalize().applyQuaternion(q); N.push(v.x, v.y, v.z); B.push(br); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const a = b0 + i * 3 + j, b = b0 + i * 3 + (j + 1) % 3; I.push(a, a + 3, b, b, a + 3, b + 3); } }
  tufts = flock(geo(P, N, I, { aV: [B, 1] }), { aC: 3, aN: 3, aS: 4, aQ: 4, aG: 4 }, 3000, TUFT, std('#fff', { roughness: 0.6, emissive: '#3c7a1c', emissiveIntensity: 0.22 })); }
{ const s = new T.SphereGeometry(1, 8, 6); s.scale(0.5, 1, 0.22); s.translate(0, 0.75, 0); const P = [], N = [], K = [], I = [], n = 34, p = s.attributes.position, m = s.attributes.normal; // one flower: 34 scales
  for (let k = 0; k < n; k++) { const t = k / (n - 1), b = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); K.push(t, k * 2.4, k % 3 ? 0 : 1, 0.2 * (0.72 + 0.5 * Math.sin(Math.min(1, t * 1.25) * 3))); } for (let i = 0; i < s.index.count; i++) I.push(s.index.getX(i) + b); }
  flowers = flock(geo(P, N, I, { aK: [K, 4] }), { aP: 4, aF: 3, aG: 4 }, 500, FLOWER, std('#fff', { roughness: 0.42 })); }

// ---------- the plant's data ----------
const pos = (q, r) => { const [x, y] = toXY(q, r); return V(x + Math.sin(q * 2.1 + r * 1.7) * 0.045, y, q ? 0.36 * Math.sin(q * 1.35 + r * 0.55) : 0); }; // fixed per lattice point, so a stem that stays never moves
const dirOf = (d) => V(Math.sin(d * Math.PI / 3), Math.cos(d * Math.PI / 3), 0);
const wide = (w) => 0.042 + 0.03 * Math.sqrt(Math.max(0, w - 0.6));
let limbs = new Map(), blooms = new Map(), thick = tw(1), goals = [];
const gv = (o, t) => val(o, t), arr = (o) => [o.a, o.b, o.t, o.d];
export const grown = () => { const t = now(); let n = 0; for (const l of limbs.values()) if (!l.bump && gv(l.g, t) > 0.9) n++; return n; };
export const standing = () => { let n = 0; for (const l of limbs.values()) if (!l.bump && l.g.b) n++; return n; };

function curve(l, t) { const L = l.A.distanceTo(l.B), t2 = t * t, t3 = t2 * t; return V(0, 0, 0).addScaledVector(l.A, 2 * t3 - 3 * t2 + 1).addScaledVector(l.M, (t3 - 2 * t2 + t) * L).addScaledVector(l.B, 3 * t2 - 2 * t3).addScaledVector(l.E, (t3 - t2) * L); }
function limb(s, parentDir, bump, per) {
  const e = E.stemEnd([s.q, s.r, s.dir]), A = pos(s.q, s.r), B = pos(...e), own = B.clone().sub(A).normalize(), sway = (hash(s.q, s.r, s.dir) % 2 ? 1 : -1) * 0.16;
  const M = dirOf(parentDir).multiplyScalar(0.62).add(own.clone().multiplyScalar(0.55)).add(V(own.y * sway, -own.x * sway, 0)).normalize(), l = { s, A, B, M, E: own.clone().add(V(-own.y * sway, own.x * sway, 0)).normalize(), g: tw(0), bump, tufts: [], r: [0.05, 0.05], a: [0, 0] };
  rnd(hash(s.q, s.r, s.dir)); const root = !s.q && !s.r && s.dir === 0;
  if (!bump) for (let i = 0; i < per; i++) { const t = (i + 0.55) / per * 0.98; if (root && t < 0.72) continue; const c = curve(l, t), d = curve(l, t + 0.01).sub(c).normalize(), sd = d.clone().cross(V(0, 0, 1)).normalize(), u = sd.clone().cross(d), an = i * 2.5 + rnd() * 0.9 + (i % 2) * 0.6;
    const n = sd.multiplyScalar(Math.cos(an)).addScaledVector(u, Math.sin(an)).addScaledVector(d, 0.2).normalize(); l.tufts.push({ t, c, n, k: 0.88 + rnd() * 0.24, spin: rnd() * 6.28, z: rnd(), old: rnd() < 0.2, g: tw(0) }); }
  return l; }

// Show this plant. mode: 'live' (regrow from what is on screen), 'show' (slow, from t0, step seconds a day), 'now' (at most 0.2 s).
export function setPlant({ segs, buds, blocked = [], days }, mode = 'live', t0 = 0, step = 0.75) {
  const t = now(), want = new Map(), day = { '0,0': 0 }, into = { '0,0': 0 }, first = {}, kids = {}, W = {};
  uni.uT.value = t; const oldR = val(thick, t);
  for (const s of segs) { const a = key(s.q, s.r), b = key(...E.stemEnd([s.q, s.r, s.dir])), id = a + '|' + s.dir; want.set(id, s); if (!(b in day)) { day[b] = s.day; into[b] = s.dir; first[id] = b; (kids[a] = kids[a] || []).push(b); } }
  const weigh = (k) => (W[k] = 1 + (kids[k] || []).reduce((n, c) => n + weigh(c), 0)); weigh('0,0');
  const per = Math.max(2, Math.min(7, Math.floor(2800 / (segs.length || 1))));
  for (const b of blocked) want.set(key(b.q, b.r) + '|' + b.dir, Object.assign({ bump: true }, b));
  for (const [id, l] of limbs) if (!l.g.b && t > l.g.t + l.g.d) limbs.delete(id); // gone for good
  for (const [id, f] of blooms) if (!f.g.b && t > f.g.t + f.g.d) blooms.delete(id);
  // what goes
  let top = 0, went = false; for (const [id, l] of limbs) if (!want.has(id) && l.g.b) top = Math.max(top, l.s.day);
  for (const [id, l] of limbs) if (l.g.b && (!want.has(id) || !!want.get(id).bump !== !!l.bump)) { went = true; const w = mode === 'live' ? (top - l.s.day) * 0.05 : 0; go(l.g, 0, t + w, 0.24); for (const f of l.tufts) go(f.g, 0, t + w * 0.5, 0.14); }
  // what comes
  const fresh = []; for (const [id, s] of want) { const l = limbs.get(id); if (!l || !l.g.b || !!l.bump !== !!s.bump) fresh.push([id, s]); }
  const ds = [...new Set(fresh.map((f) => f[1].day))].sort((a, b) => a - b), beat = mode === 'show' ? step : Math.min(0.26, 0.8 / (ds.length || 1)), base = mode === 'show' ? t0 : t + (went && mode === 'live' ? 0.1 : 0), deep = Math.max(1, ...segs.map((s) => s.step + 1));
  let last = base; const done = {}, landed = {};
  fresh.sort((a, b) => a[1].day - b[1].day || a[1].step - b[1].step);
  for (const [id, s] of fresh) {
    const a = key(s.q, s.r); let l = limbs.get(id), g0 = 0;
    if (l && !!l.bump === !!s.bump) g0 = gv(l.g, t); else { l = limb(s, into[a] || 0, s.bump, per); limbs.set(id, l); }
    l.s = s; let st = base + (mode === 'show' ? s.day - 1 : ds.indexOf(s.day)) * beat + s.step / deep * beat * 0.7, d = mode === 'show' ? step * 0.62 : 0.3;
    if (done[a]) st = Math.max(st, done[a]); if (mode === 'now') { st = t; d = 0.12; }
    if (g0 > 0.02) st = mode === 'show' ? st : t;
    go(l.g, s.bump ? 0.44 : 1, st, d); done[first[id]] = st + d * 0.7; if (first[id]) landed[first[id]] = st + d * 0.8; last = Math.max(last, st + d);
    for (const f of l.tufts) go(f.g, 1, mode === 'now' ? t : st + d * (0.35 + f.t * 0.6), mode === 'now' ? 0.18 : mode === 'show' ? 0.5 : 0.32);
    if (!s.bump) fire(st, 'creak', s); }
  // how thick and how old each stem is now, eased from what it was
  const age = (k) => 1 - (day[k] || 0) / days, mix = (p) => p[0] + (p[1] - p[0]) * oldR;
  for (const [id, l] of limbs) { const s = want.get(id); l.r0 = [mix(l.rr || [0, 0]), mix(l.rs || [0, 0])]; l.a0 = [mix(l.ar || [0, 0]), mix(l.as || [0, 0])]; const isNew = !l.rr; let r0, r1, a0, a1;
    if (s) { const a = key(s.q, s.r), b = key(...E.stemEnd([s.q, s.r, s.dir])), heavy = Math.max(0, ...(kids[a] || []).map((k) => W[k])); r1 = wide(first[id] ? W[b] : 1); r0 = wide(W[a]); if (a !== '0,0' && !(first[id] && W[b] === heavy)) r0 = Math.min(r0, r1 * 1.25); a0 = age(a); a1 = s.bump ? age(a) : 1 - s.day / days; if (s.bump) { r0 = r1 = 0.09; } }
    else { r0 = l.rr[1]; r1 = l.rs[1]; a0 = l.ar[1]; a1 = l.as[1]; }
    l.rr = [isNew ? r0 : l.r0[0], r0]; l.rs = [isNew ? r1 : l.r0[1], r1]; l.ar = [isNew ? a0 : l.a0[0], a0]; l.as = [isNew ? a1 : l.a0[1], a1]; }
  thick = tw(0); go(thick, 1, t, mode === 'now' ? 0.2 : 0.6);
  // flowers sit on the buds
  const wantB = new Map(buds.map((b) => [key(b.q, b.r) + '|' + b.h + b.c, b]));
  for (const [id, f] of blooms) if (f.g.b && !wantB.has(id)) go(f.g, 0, t, 0.14);
  let i = 0;
  for (const [id, b] of wantB) { let f = blooms.get(id); if (f && f.g.b) continue; if (!f) { f = { b, g: tw(0), p: pos(b.q, b.r), z: (hash(b.q, b.r, b.h) % 97) / 97 }; blooms.set(id, f); }
    const st = Math.max((landed[key(b.q, b.r)] || 0), mode === 'now' ? t : last - (mode === 'show' ? 0 : 0.05)); go(f.g, 1, st + (mode === 'now' ? 0 : (i++ % 6) * 0.03), mode === 'now' ? 0.2 : 0.36); }
  // goals answer when the stem arrives
  for (const g of goals) { if (!g.v) continue; const hit = g.k in day && g.k !== '0,0', b = hit && buds.find((x) => key(x.q, x.r) === g.k); g.tip = b ? b.h : hit ? into[g.k] : g.tip; if (hit === !!g.v.b) continue;
    const st = hit ? landed[g.k] || t : t + 0.1; go(g.v, hit ? 1 : 0, st, mode === 'now' ? 0.2 : g.t === 'nest' ? 0.7 : 0.55, false); g.hitAt = hit && mode !== 'now' ? st : -99; if (hit) { poke(st + 2.2); if (g.t === 'drop') fire(st + 0.12, 'glass', g); } }
  write(); return Math.max(last, ...[...blooms.values()].map((f) => f.g.t + f.g.d)) + 0.02; }

function write() { // fill the instance buffers from the data; this is the whole cost of an edit
  stems.start(); tufts.start(); flowers.start();
  for (const l of limbs.values()) { const s = l.s, root = !s.q && !s.r;
    stems.put({ aA: l.A.toArray(), aB: l.B.toArray(), aM: l.M.toArray(), aE: l.E.toArray(), aRad: [l.rr[0], l.rs[0], l.rr[1], l.rs[1]], aAge: [l.ar[0], l.as[0], l.ar[1], l.as[1]], aX: [root ? 1 : 0, l.bump ? 1 : 0], aG: arr(l.g) });
    for (const f of l.tufts) { const m = (p, q) => p + (q - p) * f.t, a = m(l.ar[1], l.as[1]); if (f.old && l.as[1] > 0.6) continue;
      tufts.put({ aC: f.c.toArray(), aN: f.n.toArray(), aS: [(0.31 + 0.1 * Math.min(1, a * 1.6)) * f.k, f.spin, f.z, 0], aQ: [m(l.rr[0], l.rs[0]), m(l.rr[1], l.rs[1]), m(l.ar[0], l.as[0]), a], aG: arr(f.g) }); } }
  for (const f of blooms.values()) flowers.put({ aP: [f.p.x, f.p.y + (f.b.q || f.b.r ? 0 : 0.05), f.p.z, -f.b.h * Math.PI / 3 * 0.8], aF: [f.z, f.b.c === 'B' ? 1 : 0, 1], aG: arr(f.g) });
  stems.end(); tufts.end(); flowers.end(); }

// ---------- layout: design pixels, 390 wide ----------
let F = {}, level, K = 1, ox = 0, dw = 390, dh = 844;
const at = (px, py, z) => { const x = (px - RX) / S0, y = (F.ry - py) / S0, k = (D - z) / D; return V(F.cx + (x - F.cx) * k, CAM + (y - CAM) * k, z); };
const toScreen = (v) => { const k = D / (D - v.z); return [((F.cx + (v.x - F.cx) * k) * S0 + RX + ox) * K, (F.ry - (CAM + (v.y - CAM) * k) * S0) * K]; };
function inset(side) { const d = document.createElement('div'); d.style.cssText = `position:fixed;height:env(safe-area-inset-${side},0px)`; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; }
function measure() {
  const w = innerWidth, h = innerHeight; K = w / h > 0.75 ? h / 800 : Math.min(w / 390, h / 690); dw = w / K; dh = h / K; ox = (dw - 390) / 2;
  const it = inset('top') / K, ib = inset('bottom') / K, small = Math.min(1, Math.max(0, (dh - it - ib - 690) / 150));
  F.shelf = dh - ib - 118 - 9 * small; F.pot = 0.92 + 0.08 * small; F.tiles = dh - ib - 50; F.top = it + (small < 0.5 ? -12 : 0);
  F.ry = F.shelf - POT_H * F.pot * S0; F.cx = ((dw / 2 - ox) - RX) / S0;
  const pts = []; for (const k of ['drops', 'stones', 'nests', 'blooms']) for (const p of level[k] || []) pts.push([...toXY(...p), k === 'drops' ? 1.48 : 0.6]);
  const g = E.grow(level, level.solution); for (const s of g.segs) pts.push([...toXY(...E.stemEnd([s.q, s.r, s.dir])), 0.7]);
  const x0 = Math.min(-0.4, ...pts.map((p) => p[0])), x1 = Math.max(0.4, ...pts.map((p) => p[0])), top = Math.max(3, ...pts.map((p) => p[1] + p[2])), head = F.top + 77;
  F.S = Math.min(48, (F.ry - head) / top, (RX - 14) / (-x0 + 0.6), (390 - 12 - RX) / (x1 + 0.6));
  F.wpot = F.pot * 0.52; const wy = F.shelf - POT_H * F.wpot * S0; F.wy = wy; F.wS = Math.min(60, (wy - head - 18) / top, 372 / (x1 - x0 + 1.5)); F.wx = Math.max(90, Math.min(292, 195 - F.wS * (x0 + x1) / 2)); }

// ---------- room ----------
const texts = {}, tiles = {}; let gobBase = 0;
function decal(id, x, y, w, h, z = WALL + 0.012) { // painted on the wall, so sun and shadow cross it. x, y: top left
  const q = Math.min(3, Math.max(2, K * (devicePixelRatio || 1))), t = sheet(w * q, h * q, () => {}), k = (D - z) / D / S0, m = mesh(room, new T.PlaneGeometry(w * k, h * k), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95 }), false);
  const home = at(x + w / 2, y + h / 2, z); m.position.copy(home);
  return texts[id] = { m, home, fade: tw(1), shake: -99, draw(f) { const c = t.image, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(q, q); g.fillStyle = g.strokeStyle = COBALT; g.textBaseline = 'alphabetic'; f(g, w, h); t.needsUpdate = true; poke(now() + 0.05); } }; }
const ink = (s, size, x, y) => (g) => { g.font = `${size}px Paint`; g.fillText(s, x, y); };
function tile(id, px, py, w, h, face, draw, Z, out) {
  const k = (D - Z) / D / S0, m = mesh(room, new RoundedBoxGeometry(w * k, h * k, 0.3, 4, 5 * k), new T.MeshPhysicalMaterial({ color: face, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }));
  const map = sheet(w * 4, h * 4, (g) => { g.scale(4, 4); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; draw(g, w, h); });
  const f = mesh(m, new T.PlaneGeometry(w * k, h * k), new T.MeshStandardMaterial({ map, color: COBALT, transparent: true, roughness: 0.4 }), false); f.position.z = 0.155;
  tiles[id] = { m, f, px, py, w, h, Z, out, sink: tiles[id] ? tiles[id].sink : tw(0), lit: tiles[id] && tiles[id].lit, dim: tiles[id] && tiles[id].dim }; }
const say = (s, size) => (g, w, h) => { g.font = `${size}px Paint`; g.fillText(s, w / 2, h / 2 + size * 0.34); };
const tri = (g, w, h) => { g.beginPath(); g.moveTo(w / 2 - 6, h / 2 - 10); g.lineTo(w / 2 + 11, h / 2); g.lineTo(w / 2 - 6, h / 2 + 10); g.closePath(); g.fill(); };
let wallMap, wallBump;
function buildRoom() {
  if (!wallMap) { const n = 1024; rnd(7); // plaster, drawn so it repeats without a seam
    const blots = (g, count, col, a, b, c, d) => { for (let i = 0; i < count; i++) { g.fillStyle = col(); const x = rnd() * g.canvas.width, y = rnd() * g.canvas.width, rx = a + rnd() * b, ry = c + rnd() * d, r = rnd() * 3, N = g.canvas.width; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -160 || x + dx > N + 160 || y + dy < -160 || y + dy > N + 160) continue; g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, r, 0, 7); g.fill(); } } };
    wallMap = sheet(n, n, (g) => { g.fillStyle = '#ffc414'; g.fillRect(0, 0, n, n); blots(g, 420, () => (rnd() < 0.5 ? 'rgba(255,226,110,.055)' : 'rgba(225,140,0,.05)'), 23, 110, 5, 16); });
    wallBump = sheet(512, 512, (g) => { g.fillStyle = '#888'; g.fillRect(0, 0, 512, 512); blots(g, 2600, () => { const v = 100 + rnd() * 70 | 0; return `rgba(${v},${v},${v},.35)`; }, 4, 22, 1, 4); }); wallBump.colorSpace = T.NoColorSpace;
    for (const t of [wallMap, wallBump]) t.wrapS = t.wrapT = T.RepeatWrapping; wallMap.repeat.set(8, 5); wallBump.repeat.set(12, 7.5); }
  { const m = mesh(room, new T.PlaneGeometry(64, 40), std('#fff', { map: wallMap, bumpMap: wallBump, bumpScale: 1.2, roughness: 0.95 }), false); m.position.set(F.cx, 4, WALL); }
  { const d = FRONT - WALL, m = mesh(room, new RoundedBoxGeometry(70, 8, d, 3, 0.1), std('#1d3f9e', { roughness: 0.45 })); m.position.set(F.cx, -POT_H * F.pot - 4, WALL + d / 2); }
  // window frame between the sun and the wall. It never shows, it only casts its shadow.
  { const gob = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), side = ox > 60, l = side ? Math.max(-ox + 60, -340) : 8, r = side ? Math.min(390 + ox - 60, 730) : 520, a = at(l, F.top + 36, WALL), b = at(r, 900, WALL), sh = -0.1, B = 14;
    const box = (x, y, w, h) => { const m = mesh(gobo, new T.BoxGeometry(w, h, 0.1), gob, true, false); m.frustumCulled = false; m.position.set(x, y + sh * (x - a.x), WALL).addScaledVector(sunDir, 14); if (w > h) m.rotation.z = Math.atan(sh); };
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; box(a.x - B / 2, cy, B, 60); box(b.x + B / 2, cy, B, 60); box(cx, a.y + B / 2, 60, B);
    for (let x = 188 - 4 * 178; x < r - 40; x += 178) if (x > l + 40 && (side || x === 188)) box(at(x, 0, WALL).x, cy, 0.26, b.x - a.x + 40); }
  const t = F.top;
  decal('name', 14, t + 26, 230, 84).draw(ink(level.name, level.name.length > 8 ? 42 : 58, 6, 62)); decal('line', 14, t + 90, 330, 56); decal('count', 8, F.shelf - 206, 96, 54); decal('sound', 332, t + 34, 40, 36);
  tile('undo', 45, F.shelf - 119, 66, 44, WHITE, say('Undo', 22), WALL + 0.1, [-110, 0]); tile('clear', 45, F.shelf - 65, 66, 44, WHITE, say('Clear', 22), WALL + 0.1, [-110, 0]);
  tile('play', 38, F.tiles, 46, 46, WHITE, tri, FRONT, null);
  const n = level.days, st = Math.min(58, 252 / n); for (let d = 0; d <= n; d++) tile('day' + d, 348 - (n - d) * st, F.tiles, Math.min(46, st - 5), 46, WHITE, say(String(d), 25), FRONT, [0, 130]);
  tile('again', 299, F.tiles, 146, 52, PINK, say('Again', 27), FRONT, 'won'); tiles.again.f.material.color.set('#fff'); }

// ---------- pot ----------
let prof = [], potCanvas, potBase, potMap, wet, wetP, wetN;
const radius = (y) => { let r = POT_R; for (let i = 1; i < prof.length; i++) if (prof[i].y >= y) { const a = prof[i - 1], b = prof[i], t = (y - a.y) / (b.y - a.y || 1); r = a.x + (b.x - a.x) * t; break; } return r; };
const bulge = (x, y) => { const r = radius(y); return POT_D * Math.sqrt(Math.max(0.01, r * r - x * x)); };
const TW = 1024, bw = 2.1 * POT_R, bh = 1.08 * POT_H, PX = TW / bw, TH = Math.round(bh * PX);
const toTex = (x, y) => [(x / bw + 0.5) * TW, (1 - (y + POT_H) / bh) * TH];
function brush(g, pts, wd, col) { // a loaded brush: many hairs, denser at the edges
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = wd; const line = (off) => { g.beginPath(); pts.forEach(([x, y], i) => { const n = pts[Math.min(i + 1, pts.length - 1)], m = pts[Math.max(i - 1, 0)], L = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1, a = x - (n[1] - m[1]) / L * off, b = y + (n[0] - m[0]) / L * off; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); };
  line(0); g.globalAlpha = 0.2; for (let i = 0; i < 9; i++) { g.strokeStyle = i % 3 ? '#0c1f66' : '#7f9cf0'; g.lineWidth = wd * (0.03 + rnd() * 0.07); line((rnd() - 0.5) * wd * 0.85); } g.globalAlpha = 1; }
function buildPot() {
  const r = POT_R, h = POT_H, pr = [[0.7, -h], [0.735, -h * 0.985], [0.78, -h * 0.93], [0.9, -h * 0.75], [0.985, -h * 0.5], [1.0, -h * 0.34], [0.965, -h * 0.16], [0.915, -h * 0.07], [0.9, -h * 0.045], [0.95, -h * 0.03], [0.975, -h * 0.005], [0.965, h * 0.018], [0.93, h * 0.025], [0.89, h * 0.01], [0.87, -h * 0.05], [0.86, -h * 0.2]];
  const sp = new T.SplineCurve(pr.map(([x, y]) => new T.Vector2(x * r, y))).getPoints(72); prof = sp.slice(0, sp.findIndex((p, i) => i > 4 && p.y > -h * 0.06)); sp.unshift(new T.Vector2(0, -h));
  const g = new T.LatheGeometry(sp, 72); g.scale(1, 1, POT_D); const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / bw + 0.5, (P.getY(i) + h) / bh);
  potBase = document.createElement('canvas'); potCanvas = document.createElement('canvas'); potBase.width = potCanvas.width = TW; potBase.height = potCanvas.height = TH;
  { const c = potBase.getContext('2d'); rnd(31); c.fillStyle = '#f2f1ea'; c.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 260; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(214,222,236,.35)' : 'rgba(250,240,214,.4)'; c.beginPath(); c.ellipse(rnd() * TW, rnd() * TH, TW * (0.03 + rnd() * 0.12), 2 + rnd() * 6, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(80,66,60,${0.15 + rnd() * 0.4})`; c.beginPath(); c.arc(rnd() * TW, rnd() * TH, 0.6 + rnd() ** 3 * 2.8, 0, 7); c.fill(); }
    const band = (y, wd) => { const p = []; for (let i = 0; i <= 40; i++) p.push([i / 40 * TW, toTex(0, y)[1] + Math.sin(i * 0.9) * wd * 0.08]); brush(c, p, wd, COBALT); }; band(0, h * 0.075 * PX); band(-h * 0.105, h * 0.012 * PX); band(-h * 0.95, h * 0.035 * PX); }
  potMap = new T.CanvasTexture(potCanvas); potMap.colorSpace = T.SRGBColorSpace; potMap.anisotropy = 4;
  mesh(pot, g, new T.MeshPhysicalMaterial({ map: potMap, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08, side: T.DoubleSide })).position.y = 0.02;
  const soil = mesh(pot, new T.CircleGeometry(r * 0.87, 40), std('#4a2c1b', { roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.scale.y = POT_D; soil.position.y = -0.06;
  const crumb = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), std('#5d3822', { roughness: 1 }), 420), M = new T.Object3D(); rnd(77);
  for (let i = 0; i < 420; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r * 0.79; M.position.set(Math.cos(a) * q, -0.06, Math.sin(a) * q * POT_D); M.rotation.set(rnd() * 3, rnd() * 3, 0); M.scale.setScalar(0.03 + rnd() * 0.07); M.updateMatrix(); crumb.setMatrixAt(i, M.matrix); }
  crumb.castShadow = crumb.receiveShadow = true; pot.add(crumb);
  const I = [], n = 24, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
  wetP = new Float32Array((n + 1) * (m + 1) * 3); wetN = new Float32Array(wetP.length); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(wetP, 3)); wg.setAttribute('normal', new T.BufferAttribute(wetN, 3)); wg.setIndex(I);
  wet = mesh(pot, wg, new T.MeshPhysicalMaterial({ color: '#17338f', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, side: T.DoubleSide }), false); wet.frustumCulled = false; wet.visible = false; }
export function wetLine(q, r, p) { // the wet stroke from a joint to the finger (pot coordinates), laid on the curve of the pot
  if (!p) { if (wet.visible) { wet.visible = false; poke(now() + 0.02); } return; }
  const [a, b] = toXY(q, r), x0 = a * U, y0 = ROOT + b * U, L = Math.hypot(p[0] - x0, p[1] - y0) || 0.01, dx = (p[0] - x0) / L, dy = (p[1] - y0) / L, hw = U * 0.115; let o = 0;
  for (let i = 0; i <= 24; i++) { const s = -hw + (L + 2 * hw) * i / 24, e = Math.min(s + hw, L + hw - s) / hw, w = hw * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - e) ** 2)) * (1 + 0.06 * Math.sin(s * 9)), bend = Math.sin(Math.min(1, Math.max(0, s / L)) * 3.14) * 0.05 * L;
    for (let j = 0; j <= 4; j++) { const v = (j / 2 - 1) * w, x = x0 + dx * s - dy * (v - bend), y = Math.min(-0.45, y0 + dy * s + dx * (v - bend)), z = bulge(x, y), l = Math.hypot(x, z / POT_D / POT_D) || 1; wetP.set([x, y + 0.02, z + 0.035 + 0.02 * (1 - (j / 2 - 1) ** 2)], o); wetN.set([x / l + (-dy) * (j / 2 - 1) * 0.5, dx * (j / 2 - 1) * 0.5, z / POT_D / POT_D / l], o); o += 3; } }
  wet.geometry.attributes.position.needsUpdate = wet.geometry.attributes.normal.needsUpdate = true; wet.visible = true; poke(now() + 0.02); }
export const dots = (() => { const d = []; for (let q = -2; q <= 2; q++) for (let r = -4; r <= 6; r++) { const y = r + q / 2; if (y >= 0 && y <= 3) d.push([q, r]); } return d; })();
export const step = () => U * S0 * F.pot * K;
export function potPoint(q, r) { const [a, b] = toXY(q, r), x = a * U, y = ROOT + b * U; return toScreen(V(x, y + 0.02, bulge(x, y)).multiplyScalar(F.pot)); }
export function toPot(sx, sy) { let z = 1.5; const p = [0, 0]; for (let i = 0; i < 7; i++) { const v = at(sx / K - ox, sy / K, z * F.pot).multiplyScalar(1 / F.pot); p[0] = v.x; p[1] = v.y; z = bulge(Math.max(-3, Math.min(3, v.x)), Math.max(-4.9, Math.min(-0.4, v.y))); } return p; }
export function onPot(sx, sy) { const p = toPot(sx, sy); return Math.abs(p[0]) < 3.15 && p[1] < 0.15 && p[1] > -5.2; }
export function drawPot(card) { // the one canvas of the pot, redrawn when the twig changes
  const g = potCanvas.getContext('2d'), u = U * PX, n = E.nodes(card), P = (q, r) => { const [x, y] = toXY(q, r); return toTex(x * U, ROOT + y * U); }; g.drawImage(potBase, 0, 0);
  g.fillStyle = '#7d95d6'; for (const [q, r] of dots) if (!(key(q, r) in n)) { const [x, y] = P(q, r); g.beginPath(); g.ellipse(x, y, u * 0.075, u * 0.068, 0.4, 0, 7); g.fill(); }
  for (const s of card.stems) { const [x, y] = P(s[0], s[1]), [ex, ey] = P(...E.stemEnd(s)), pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, b = Math.sin(t * 3.14) * 0.05; pts.push([x + (ex - x) * t - (ey - y) * b, y + (ey - y) * t + (ex - x) * b]); } rnd(hash(...s)); brush(g, pts, u * (0.24 - 0.02 * toXY(s[0], s[1])[1]), COBALT); }
  const [rx, ry] = P(0, 0); g.fillStyle = COBALT; g.beginPath(); g.ellipse(rx, ry, u * 0.19, u * 0.13, 0, 0, 7); g.fill();
  const bud = (x, y, dir, white) => { g.save(); g.translate(x, y); g.rotate(dir * Math.PI / 3); g.fillStyle = white ? '#fffdf5' : PINK; g.beginPath(); g.moveTo(0, -u * 0.52); g.bezierCurveTo(u * 0.1, -u * 0.36, u * 0.27, -u * 0.2, u * 0.22, 0); g.bezierCurveTo(u * 0.16, u * 0.2, -u * 0.16, u * 0.2, -u * 0.22, 0); g.bezierCurveTo(-u * 0.27, -u * 0.2, -u * 0.1, -u * 0.36, 0, -u * 0.52); g.fill(); g.strokeStyle = white ? COBALT : '#8f1242'; g.lineWidth = u * 0.03; if (white) g.stroke(); g.lineCap = 'round'; for (const a of [-1, 0, 1]) { g.beginPath(); g.moveTo(a * u * 0.09, u * 0.06); g.quadraticCurveTo(a * u * 0.13, -u * 0.12, a * u * 0.03, -u * 0.32); g.stroke(); } g.restore(); };
  if (!card.stems.length) bud(rx, ry - u * 0.06, 0, false);
  for (const k in n) if (k !== '0,0') { const [x, y] = P(...unkey(k)); if (card.buds[k]) bud(x, y, n[k], card.buds[k] === 'B'); else { g.fillStyle = '#f2f1ea'; g.strokeStyle = COBALT; g.lineWidth = u * 0.055; g.beginPath(); g.arc(x, y, u * 0.11, 0, 7); g.fill(); g.stroke(); } }
  potMap.needsUpdate = true; poke(now() + 0.03); }

// ---------- goals ----------
function buildGoals() {
  const old = Object.fromEntries(goals.map((g) => [g.t + g.k, g])), wood = std('#8d5330', { roughness: 0.7 }), brass = std('#b9822c', { metalness: 0.8, roughness: 0.35 }), deep = -WALL / Math.min(F.S, F.wS) * S0 + 0.05; goals = [];
  const G = (t, q, r, o) => { const [x, y] = toXY(q, r), k = key(q, r), was = old[t + k]; const g = Object.assign({ t, k, x, y, v: tw(0), hitAt: -99, tip: 0 }, was ? { v: was.v, tip: was.tip } : {}, o); goals.push(g); return g; };
  const ledge = (x, y, w) => mesh(plant, new RoundedBoxGeometry(w, 0.09, deep + 0.42, 3, 0.04), wood).position.set(x, y, (0.42 - deep) / 2);
  const pr = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI; pr.push(new T.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), 1.35) * 0.36, Math.cos(t) * 0.46)); }
  const dg = new T.LatheGeometry(pr.reverse(), 28), th = new T.CylinderGeometry(0.014, 0.014, 1, 6), shell = new T.MeshPhysicalMaterial({ color: '#0f56d8', roughness: 0.1, side: T.BackSide });
  for (const [q, r] of level.drops || []) { const g = G('drop', q, r), p = new T.Group(); p.position.set(g.x, g.y + 1.48, 0); plant.add(p);
    const pin = mesh(plant, new T.CylinderGeometry(0.045, 0.045, deep, 10), brass); pin.rotation.x = Math.PI / 2; pin.position.set(g.x, g.y + 1.48, -deep / 2);
    const lvl = { value: -1 }, water = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }); // blue below the water line, pale glass above
    water.onBeforeCompile = (s) => { s.uniforms.uL = lvl; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform float uL;').replace('#include <color_fragment>', 'float w=smoothstep(uL+.012,uL-.012,vY); diffuseColor.rgb=mix(vec3(.74,.87,1.),vec3(.0048,.093,.687),w);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=w*vec3(.001,.018,.17);'); };
    g.o = mesh(p, dg, shell, true, false); g.i = mesh(p, dg, water, false, false); g.th = mesh(p, th, std('#f6efe0')); g.p = p; g.lvl = lvl; }
  for (const [q, r] of level.stones || []) { const g = G('stone', q, r, { v: null }), s = new T.SphereGeometry(0.46, 32, 22), P = s.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1.02 + 0.2 * Math.sin(v.x * 4.2 + 0.8) * Math.cos(v.y * 5 + 0.6) + 0.06 * Math.sin(v.z * 8 + v.y * 7); P.setXYZ(i, v.x * k * 1.05, v.y * k * 0.86, v.z * k * 0.8); } s.computeVertexNormals(); rnd(9);
    mesh(plant, s, new T.MeshStandardMaterial({ roughness: 0.92, map: sheet(256, 256, (c) => { c.fillStyle = '#8f8aa6'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { c.fillStyle = ['#a7a2ba', '#77728f', '#c3bfd0', '#5f5a78'][i % 4] + '88'; c.beginPath(); c.ellipse(rnd() * 256, rnd() * 256, 0.8 + rnd() * 3, 0.8 + rnd() * 2, rnd() * 3, 0, 7); c.fill(); } }) })).position.set(g.x, g.y, 0.05); ledge(g.x, g.y - 0.4, 0.95); }
  const straw = ['#5b3417', '#7a4a22', '#94602f', '#4a2811'].map((c) => new T.Color(c)), O = new T.Object3D(), egg = new T.SphereGeometry(0.15, 18, 14); egg.scale(1, 1.32, 1); const shellM = std('#bfe3de', { roughness: 0.35 });
  for (const [q, r] of level.nests || []) { const g = G('nest', q, r), N = g.p = new T.Group(); N.position.set(g.x, g.y, 0); N.scale.setScalar(0.92); plant.add(N); rnd(hash(q, r)); const parts = [];
    for (let i = 0; i < 46; i++) { const t = i / 46; O.position.set(0, -0.26 + t * 0.34, 0); O.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.32, (rnd() - 0.5) * 0.32, rnd() * 6.28); O.updateMatrix(); parts.push([new T.TorusGeometry(0.22 + 0.24 * Math.sqrt(t) + (rnd() - 0.5) * 0.05, 0.018 + rnd() * 0.012, 4, 18, 2.4 + rnd() * 2.6), O.matrix.clone(), straw[i % 4]]); }
    mesh(N, merge(parts), std('#fff', { vertexColors: true, roughness: 0.9 })); parts.forEach((p) => p[0].dispose());
    [[0.16, 0.05], [0, -0.1]].forEach(([x, z]) => { const e = mesh(N, egg, shellM); e.position.set(x, 0.2, z + 0.03); e.rotation.z = -x; });
    g.egg = mesh(plant, egg, shellM); ledge(g.x, g.y - 0.34, 1.0); }
  for (const [q, r] of level.blooms || []) { const g = G('bloom', q, r, { v: null }), m = mesh(plant, new T.TorusGeometry(0.42, 0.035, 8, 32), brass); m.position.set(g.x, g.y, 0.1); const pin = mesh(plant, new T.CylinderGeometry(0.04, 0.04, deep, 8), brass); pin.rotation.x = Math.PI / 2; pin.position.set(g.x, g.y + 0.42, -deep / 2); } }
function poseGoals(t) {
  for (const g of goals) { if (!g.v) continue; const v = val(g.v, t), dt = t - g.hitAt, sw = dt > 0 && dt < 3 ? Math.sin(dt * 7.5) * Math.exp(-dt * 2) * 0.2 : 0;
    if (g.t === 'drop') { const up = 0.2 + 0.6 * Math.max(0, Math.cos(g.tip * Math.PI / 3)), y = -1.48 + up * v; g.p.rotation.z = sw; g.p.position.z = (g.tip === 0 ? -0.08 : 0.14) * v; g.o.position.y = g.i.position.y = y; const s = 0.78 + 0.22 * Math.max(0, v * 4 - 3); g.i.scale.setScalar(s); g.i.position.z = 0.2 * (1 - v); g.o.visible = v < 0.999; g.i.castShadow = v >= 0.999; g.lvl.value = -0.5 + v * 1.0; const l = Math.max(0.05, -y - 0.44); g.th.scale.y = l; g.th.position.y = -l / 2; }
    else { g.p.rotation.z = 0.42 * v + sw * 0.5; g.p.position.x = g.x - 0.06 * v; g.p.position.y = g.y + 0.06 * v; const inPot = g.x * F.S / S0 > -POT_R * F.pot * 0.85, floor = (inPot ? 0.14 : -POT_H * F.pot * S0 / F.S + 0.16), roll = Math.min(1, v / 0.3), fall = Math.max(0, (v - 0.3) / 0.7);
      g.egg.position.set(g.x - 0.147 - 0.5 * roll - 0.12 * fall, g.y + 0.184 + 0.1 * Math.sin(roll * 3.14) - 0.1 * roll, 0.055 + 0.75 * roll); g.egg.position.y += (floor - g.egg.position.y) * fall * fall; g.egg.rotation.z = 0.16 + 1.4 * v + 3.1416 * fall; } } }

// ---------- what moves besides the plant ----------
const zoom = tw(0), light = tw(0), bloom = tw(0), cues = [];
let heard = () => {};
export const listen = (f) => { heard = f; };
const fire = (t, what, arg) => { cues.push({ t, f: () => heard(what, arg), s: true }); poke(t); };
export const later = (dt, f) => { cues.push({ t: now() + dt, f }); poke(now() + dt); };
export const hush = (all) => { for (let i = cues.length; i--;) if (all || cues[i].s) cues.splice(i, 1); };
export const setZoom = (v, d) => go(zoom, v, now(), d, true), setLight = (v, d) => go(light, v, now(), d, true), setBloom = (v, d, wait = 0) => go(bloom, v, now() + wait, d);
export const zoomed = () => val(zoom, now());
export const press = (id, v) => tiles[id] && go(tiles[id].sink, v, now(), v ? 0.05 : 0.16);
export const mark = (id, lit, dim) => { const t = tiles[id]; if (!t) return; t.lit = lit; t.dim = dim; t.m.material.color.set(lit || id === 'again' ? PINK : WHITE); t.f.material.color.set(lit || id === 'again' ? '#fff' : dim ? '#8b98c4' : COBALT); poke(now() + 0.03); };
export const setLine = (rows) => texts.line.draw((g) => rows.forEach((s, i) => ink(s, 20, 9, 22 + i * 22)(g)));
export const setCount = (n, of) => texts.count.draw((g) => { ink(`${n} of ${of}`, 22, 6, 23)(g); ink('stems', 19, 6, 44)(g); });
export const shakeCount = () => { texts.count.shake = now(); poke(now() + 0.45); };
export const setSound = (on) => texts.sound.draw((g) => { g.beginPath(); g.moveTo(5, 14); g.lineTo(11, 14); g.lineTo(19, 7); g.lineTo(18, 29); g.lineTo(11, 22); g.lineTo(5, 22); g.closePath(); g.fill(); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); if (on) { g.arc(18, 18, 8, -0.8, 0.8); g.moveTo(18 + 14 * Math.cos(-0.8), 18 + 14 * Math.sin(-0.8)); g.arc(18, 18, 14, -0.8, 0.8); } else { g.moveTo(25, 13); g.lineTo(35, 23); g.moveTo(35, 13); g.lineTo(25, 23); } g.stroke(); });
export function rects() { const o = {}, r = (x, y, w, h) => ({ x: (x - w / 2 + ox) * K, y: (y - h / 2) * K, w: w * K, h: h * K }); const m = 44 / K; for (const k in tiles) { const t = tiles[k]; o[k] = r(t.px, t.py, Math.max(m, t.w + 4), Math.max(m, t.h + 6)); } o.sound = r(352, F.top + 52, Math.max(m, 48), Math.max(m, 48)); return o; }

function pose(t) {
  uni.uT.value = t; uni.uR.value = val(thick, t); uni.uB.value = val(bloom, t);
  const z = val(zoom, t), m = (a, b) => a + (b - a) * z, root = at(m(RX, F.wx), m(F.ry, F.wy), 0), p = m(F.pot, F.wpot);
  pot.position.copy(root); pot.position.y = -POT_H * F.pot + POT_H * p; pot.scale.setScalar(p); plant.position.copy(pot.position); plant.scale.setScalar(m(F.S, F.wS) / S0);
  gobo.position.x = val(light, t) * 6.5;
  for (const k in tiles) { const q = tiles[k], s = val(q.sink, t), away = q.out === 'won' ? 1 - Math.max(0, z * 2 - 1) : q.out ? Math.min(1, z * 2) : 0, d = q.out === 'won' ? [0, 130] : q.out || [0, 0]; q.m.visible = away < 0.99; q.m.position.copy(at(q.px + d[0] * away, q.py + d[1] * away, q.Z)); q.m.position.z += 0.04 - s * 0.16; }
  texts.count.m.material.opacity = 1 - Math.min(1, z * 2); texts.count.m.visible = z < 0.5; const sh = t - texts.count.shake; texts.count.m.position.x = texts.count.home.x + (sh < 0.4 ? Math.sin(sh * 48) * 0.12 * (1 - sh / 0.4) : 0);
  poseGoals(t); }

// ---------- frames, only while something moves ----------
let until = 0, raf = 0, lastT = 0, stepQ = 0, bad = 0, good = 0, fN = 0; const lock = opts.has('q'), LADDER = [[2, 40, 1], [1.5, 40, 1], [1, 40, 1], [1, 24, 1], [1, 14, 1], [1, 14, 3]];
export const stats = { frames: [], scripts: [], calls: 0, tris: 0, draws: 0, first: 0, get step() { return stepQ; }, textures: () => ({ pot: [TW, TH], wall: [1024, 1024], bump: [512, 512], shadow: sun.shadow.mapSize.toArray(), count: R.info.memory.textures }), get px() { return R.getPixelRatio(); } };
function quality() { const [p, n] = LADDER[stepQ]; R.setPixelRatio(Math.min(p, devicePixelRatio || 1)); tufts.g.setDrawRange(0, n * 36); size(); }
export function poke(t) { if (t > until) until = t; if (!raf && level) { lastT = 0; raf = requestAnimationFrame(frame); } }
export const moving = () => !!raf;
function frame() {
  const c0 = performance.now(), t = now(); raf = 0;
  if (lastT) { const dt = c0 - lastT; stats.frames.push([c0, dt]); if (stats.frames.length > 600) stats.frames.splice(0, 300); if (!lock) { bad = dt > 24 ? bad + 1 : Math.max(0, bad - 2); if (bad > 14 && stepQ < LADDER.length - 1) { bad = -10; stepQ++; quality(); } } }
  lastT = c0;
  for (let i = 0; i < cues.length; i++) if (cues[i].t <= t) { const c = cues.splice(i--, 1)[0]; c.f(); }
  pose(t); if (fN++ % LADDER[stepQ][2] === 0 || t >= until) R.shadowMap.needsUpdate = true;
  R.info.reset(); R.render(scene, cam); stats.calls = R.info.render.calls; stats.tris = R.info.render.triangles; stats.draws++; if (!stats.first) { stats.first = performance.now(); document.documentElement.classList.add('on'); }
  stats.scripts.push(performance.now() - c0); if (stats.scripts.length > 2000) stats.scripts.splice(0, 1000);
  if (t < until || cues.length) { if (!raf) raf = requestAnimationFrame(frame); } }

function size() { R.setSize(innerWidth, innerHeight, false); }
export function build(lv) { // everything that depends on the level or the window
  const same = level === lv; level = lv; if (!same) { limbs = new Map(); blooms = new Map(); goals = []; thick = tw(1); }
  measure(); const drop = (g, keep = []) => [...g.children].forEach((c) => { if (!keep.includes(c)) { g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== wallMap) o.material.map.dispose(); o.material.dispose(); } }); } });
  drop(room); drop(gobo); drop(plant, [stems.m, tufts.m, flowers.m]); for (const k in tiles) if (!same) delete tiles[k];
  const X0 = (-ox - RX) / S0, X1 = X0 + dw / S0, Y1 = F.ry / S0, Y0 = Y1 - dh / S0, near = 10; cam.position.set(F.cx, CAM, D);
  cam.projectionMatrix.makePerspective((X0 - F.cx) * near / D, (X1 - F.cx) * near / D, (Y1 - CAM) * near / D, (Y0 - CAM) * near / D, near, 80); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  const mid = V((X0 + X1) / 2, (Y0 + Y1) / 2, 0); sun.position.copy(mid).addScaledVector(sunDir, 30); sun.target.position.copy(mid); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  { const look = new T.Matrix4().lookAt(sun.position, mid, V(0, 1, 0)).setPosition(sun.position).invert(), b = new T.Box3(), wide2 = Math.min(ox, 420); for (const x of [-wide2, 390 + wide2]) for (const y of [0, dh]) for (const z of [WALL, FRONT]) b.expandByPoint(at(x, y, z).applyMatrix4(look)); const c = sun.shadow.camera; c.left = b.min.x - 0.2; c.right = b.max.x + 0.2; c.bottom = b.min.y - 0.2; c.top = b.max.y + 0.2; c.near = 1; c.far = 62; c.updateProjectionMatrix(); }
  if (!pot.children.length) buildPot(); buildRoom(); buildGoals(); quality(); poke(now() + 0.05); }
