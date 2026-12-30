// The room, the pot, the goals and the plant. The room, pot and goals are built once per window size.
// The plant is three instanced meshes (stems, needle tufts, flowers); growth runs in the vertex shader from times stored per instance.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { SPECIES, stemGeo, leafGeo, flowerGeo } from './species.js';
const E = window.Engine, { key, unkey, toXY } = E;
const V = (x, y, z) => new T.Vector3(x, y, z);
const COBALT = '#1b3a9c', PINK = '#d92f6b', WHITE = '#f3f2ea';
const S0 = 45, D = 42, CAM = 9, WALL = -2.15, FRONT = 2.3, RX = 238; // px per world unit; the world's middle is at RX, and so is the root unless a level moves it (F.rx)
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
const reflect = () => { const e = new T.Scene(); e.background = new T.Color('#8d7a4e'); // a tiny room to reflect: dark walls, one bright window
  const pane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: new T.Color(9, 9, 9), side: T.DoubleSide }));
  for (const [x, y] of [[-1, 1], [0.2, 1], [-1, -0.5], [0.2, -0.5]]) { const p = pane.clone(); p.scale.set(1.0, 1.3, 1); p.position.set(x * 1.1 - 2.2, y * 1.1 + 2.2, 4); p.lookAt(0, 0, 0); e.add(p); }
  const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(e, 0.01).texture; scene.environmentIntensity = 0.42; g.dispose(); }; reflect(); // lives only on the graphics card: made again after a lost context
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
const uni = { uT: { value: 0 }, uR: { value: 1 }, uB: { value: 0 }, uYoung: { value: new T.Color('#8fae3a') }, uOld: { value: new T.Color('#7a4f33') }, uPal: { value: ['#1f7a3c', '#2f9440', '#4fac3c', '#7cc53a', '#a9da44'].map((c) => new T.Color(c)) }, uRing: { value: new T.Color() }, uCore: { value: new T.Color() }, uTh: { value: new T.Vector4() }, uFl: { value: new T.Vector4() }, uTip: { value: 0 }, uWay: { value: 0 }, uAll: { value: 0 }, uNod: { value: 0 } };
const HEAD = `uniform float uT,uR,uB; uniform vec3 uYoung,uOld,uPal[5]; varying vec3 vCol; attribute vec4 aG;
float kf(vec4 a){float x=clamp((uT-a.z)/a.w,0.,1.);x=1.-(1.-x)*(1.-x)*(1.-x);return mix(a.x,a.y,x);}\n`;
const STEM = HEAD + `uniform vec3 uRing; uniform float uWay,uNod; attribute vec2 aH; attribute vec3 aA,aB,aM,aE; attribute vec4 aRad,aAge,aX,aU,aW;
float bw(float y){return .2*pow(max(0.,sin(3.1416*pow(clamp(y,0.,1.),.62))),.85);}
void shape(out vec3 P,out vec3 N){ bool bud=position.y>1.5; float g=kf(aG),t=bud?g:position.y*g,L=length(aB-aA),t2=t*t,t3=t2*t; vec3 m0=aM*L,m1=aE*L;
 vec3 c=(2.*t3-3.*t2+1.)*aA+(t3-2.*t2+t)*m0+(3.*t2-2.*t3)*aB+(t3-t2)*m1;
 vec3 d=normalize((6.*t2-6.*t)*aA+(3.*t2-4.*t+1.)*m0+(6.*t-6.*t2)*aB+(3.*t2-2.*t)*m1),s=normalize(cross(d,vec3(0.,0.,1.))),u=cross(s,d),o=s*position.x+u*position.z;
 if(bud){ float y=position.y-2.,sw=smoothstep(0.,1.,(uT-aW.z)/aW.w),z=step(.002,g)*kf(aU)*(1.-smoothstep(0.,1.,(uT-aW.x)/aW.y))*(1.+.4*sw),lobe=abs(cos(1.5*atan(position.z,position.x)+y*1.3)),R=bw(y)*(.86+.2*lobe)*(1.+.15*sw);
  vec3 q=(d*(y-.07)*.62+o*R)*z; N=normalize(o*.62-d*(bw(y+.04)-bw(y-.04))*12.5+d*.001);
  if(aA.y<-.2){ float cn=cos(uNod),sn=sin(uNod); q=vec3(q.x*cn-q.y*sn,q.x*sn+q.y*cn,q.z)*(1.+.5*abs(uNod)); N=vec3(N.x*cn-N.y*sn,N.x*sn+N.y*cn,N.z); } P=c+q; // only the bud in the soil starts below it: it can shake its head
  vec3 pk=mix(vec3(.3,.006,.06),mix(vec3(.72,.03,.16),vec3(.9,.12,.3),y),smoothstep(.12,.66,lobe)),wh=mix(vec3(.45,.5,.72),vec3(.92,.9,.82),smoothstep(.12,.66,lobe));
  vCol=mix(uYoung*.8,aX.x>1.5?wh:pk,smoothstep(.16,.26,y+.08*lobe)); return; }
 vec2 x=clamp((uR-aX.zw)/(1.-aX.zw),0.,1.),rr=mix(aRad.xy,aRad.zw,x); float r=mix(rr.x,rr.y,t),e=min(t,1.-t);
 r*=1.+.05*sin(t*17.+aA.y*5.)+.2*exp(-e*e*90.); float f=max(0.,1.-t/.7); r*=1.+mod(aX.x,2.)*.55*f*f;
 r*=.35+.65*min(1.,g*1.3); r*=mix(1.,sqrt(max(0.,1.-pow(position.y,8.))),1.-smoothstep(.96,1.,g)); r*=1.+aX.y*1.1*smoothstep(.45,.85,position.y); r*=step(.002,g);
 float li=clamp(((uT-aH.x)/abs(aH.y)-t)*4.,0.,1.)*(1.-smoothstep(uWay-.3,uWay,uT)); r=mix(r,aH.y<0.?max(r*1.1,.06):max(r*1.5,.085),li);
 c-=d*r*.6*(1.-step(.001,position.y)); P=c+o*r; P.z+=.4*li; N=normalize(o); // a lit stem comes in front of its leaves; a stem starts a little inside the one before, so no slit opens at a bend

 vec2 ag=mix(aAge.xy,aAge.zw,x); vCol=mix(uYoung,uOld,clamp(mix(ag.x,ag.y,t)*1.5,0.,1.)); vCol=mix(vCol,uRing,smoothstep(1.03,1.15,length(position.xz))); vCol=mix(vCol,aH.y<0.?vec3(.5,.72,1.1):vec3(.03,.26,1.25),li); }\n`;
const TUFT = HEAD + `uniform float uAll; attribute vec3 aC,aN; attribute vec4 aS,aQ; attribute float aV;
void shape(out vec3 P,out vec3 N){ float g=kf(aG),w=clamp((uR-aS.w)/(1.-aS.w),0.,1.); vec3 a=normalize(cross(aN,vec3(.31,.2,.93))),b=cross(a,aN); float c=cos(aS.y),s=sin(aS.y);
 vec3 p=position; p.xz*=mix(.25,1.,g); p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); vec3 n=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);
 float r=mix(aQ.x,aQ.y,w); vec3 off=uAll>.5?normalize(a*p.x+b*p.z+a*1e-4)*r*.85*g:aN*(r*.8+.03);
 P=aC+off+(a*p.x+aN*p.y+b*p.z)*aS.x*g; N=a*n.x+aN*n.y+b*n.z;
 float k=clamp((1.-mix(aQ.z,aQ.w,w))*3.4+aS.z*1.4-.9+aV*.5,0.,4.); int i=int(min(k,3.)); vCol=mix(uPal[i],uPal[i+1],k-float(i))*(1.+aV*.22); }\n`;
const FLOWER = HEAD + `uniform vec3 uCore; uniform vec4 uTh,uFl; uniform float uTip; attribute vec4 aP,aK,aF;
void shape(out vec3 P,out vec3 N){ float g=kf(aG),b=clamp(uB*1.6-aF.x*.6,0.,1.); b=b*b*(3.-2.*b); float t=aK.x;
 float th=mix(mix(.28*(1.-t),uTh.x-t*uTh.y,g),uTh.z-t*uTh.w,b),c=cos(th),s=sin(th),az=aK.y+(aF.z<0.?3.1416:0.),cy=cos(az),sy=sin(az);
 vec3 p=position*aK.w; p.y+=.06*sin(t*3.14); p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); p=vec3(p.x*cy+p.z*sy,p.y+uFl.w+t*uFl.x,p.z*cy-p.x*sy);
 vec3 n=vec3(normal.x,normal.y*c-normal.z*s,normal.y*s+normal.z*c); n=vec3(n.x*cy+n.z*sy,n.y,n.z*cy-n.x*sy);
 float ct=cos(uTip),st=sin(uTip); p=vec3(p.x,p.y*ct-p.z*st,p.y*st+p.z*ct); n=vec3(n.x,n.y*ct-n.z*st,n.y*st+n.z*ct);
 float turn=aP.w+aF.w*smoothstep(-.45,.05,p.y),cz=cos(turn),sz=sin(turn); p*=1.05*g*abs(aF.z); // aF.w: the head nods away from a drop, its stalk stays on the stem
  P=aP.xyz+vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,p.z); N=vec3(n.x*cz-n.y*sz,n.x*sz+n.y*cz,n.z);
 vCol=aK.z>2.5?uYoung*.85:aK.z>1.5?uCore:mix(mix(vec3(.76,.042,.187),vec3(.888,.145,.328),aK.z),vec3(.9,.87,.8),aF.y)*(uFl.y+t*uFl.z); }\n`;
function wire(mat, head, depth) {
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 gP,gN; shape(gP,gN); vec3 transformed=gP;');
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 gP,gN; shape(gP,gN); vec3 objectNormal=gN;').replace('#include <begin_vertex>', 'vec3 transformed=gP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vCol;'); } };
  mat.customProgramCacheKey = () => head.length + (depth ? 'd' : 'c'); return mat; }
function flock(attrs, cap, head, mat) { // one instanced mesh with its own attributes; dress() gives it a shape: positions, normals, triangles, and perhaps simpler triangles for a crowd
  const g = new T.InstancedBufferGeometry(), at = {}, own = new Set(); let n = 0, hi, lo, rough = false;
  const room = (c) => { cap = c; for (const k in attrs) { const a = at[k] = new T.InstancedBufferAttribute(new Float32Array(cap * attrs[k]), attrs[k]); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } }; room(cap);
  g.instanceCount = 0; const m = mesh(plant, g, wire(mat, head)); m.frustumCulled = false; m.customDepthMaterial = wire(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), head, true);
  return { m, g, tris: (crowd) => (crowd && lo ? lo : hi).count / 3,
    dress(o) { g.dispose(); for (const k of own) g.deleteAttribute(k); own.clear(); const put = (k, a, w) => { own.add(k); g.setAttribute(k, new T.Float32BufferAttribute(a, w)); }; // dispose frees the old shape on the graphics card
      put('position', o.P, 3); put('normal', o.N, 3); for (const k in o.extra) put(k, ...o.extra[k]); const ix = (I) => new (o.P.length > 196600 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute)(I, 1); hi = ix(o.I); lo = o.lo && ix(o.lo); rough = false; g.setIndex(hi); g.instanceCount = 0; },
    start(need, crowd) { n = 0; if (need > cap) { g.dispose(); room(Math.ceil(need * 1.3)); } crowd = !!(crowd && lo); if (crowd !== rough) { g.dispose(); rough = crowd; g.setIndex(crowd ? lo : hi); } }, // never too small: a wild twig loses no stem and no flower
    put(o) { for (const k in at) at[k].array.set(o[k], n * attrs[k]); n++; }, end() { g.instanceCount = n; for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, n * attrs[k]); at[k].needsUpdate = true; } } }; }
const LARCH = {}; // the larch's own tuft; every other shape is built in species.js when its level opens
const stems = flock({ aA: 3, aB: 3, aM: 3, aE: 3, aRad: 4, aAge: 4, aX: 4, aU: 4, aW: 4, aG: 4, aH: 2 }, 300, STEM, std('#fff', { roughness: 0.85 })), tufts = flock({ aC: 3, aN: 3, aS: 4, aQ: 4, aG: 4 }, 900, TUFT, std('#fff', { roughness: 0.6, emissive: '#3c7a1c', emissiveIntensity: 0.22 })), flowers = flock({ aP: 4, aF: 4, aG: 4 }, 60, FLOWER, std('#fff', { roughness: 0.42 }));
{ const P = [], N = [], B = [], I = [], up = V(0, 1, 0), q = new T.Quaternion(), v = V(); rnd(5); // one tuft: 40 bent needles, three-sided
  for (let k = 0; k < NEEDLES; k++) { const d = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().add(V(0.1, 0.5, 0)).normalize(); if (d.y < -0.1) { d.y += 0.7; d.normalize(); }
    q.setFromUnitVectors(up, d).multiply(new T.Quaternion().setFromAxisAngle(up, rnd() * 6.28)); const len = 0.8 + rnd() * 0.4, br = rnd() * 2 - 1, b0 = P.length / 3;
    for (const [y, w] of [[0, 1], [0.55, 0.72], [1, 0.05]]) for (let j = 0; j < 3; j++) { const a = j / 3 * 6.283; v.set(Math.cos(a) * w * 0.058, y * len, Math.sin(a) * w * 0.058 - y * y * 0.16).applyQuaternion(q).addScaledVector(up, 0.12); P.push(v.x, v.y, v.z); v.set(Math.cos(a), 0.05, Math.sin(a)).normalize().applyQuaternion(q); N.push(v.x, v.y, v.z); B.push(br); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const a = b0 + i * 3 + j, b = b0 + i * 3 + (j + 1) % 3; I.push(a, a + 3, b, b, a + 3, b + 3); } }
  Object.assign(LARCH, { P, N, I, extra: { aV: [B, 1] } }); }
let SP = SPECIES.larch, needles = 1; // needles: the share of a larch tuft that is drawn, from the quality step
const TRIS = 170000; // the most the plant may draw in one pass; leaves are thinned out before that, stems and flowers never
function species(id) { // another plant: its colours and shapes; the old shapes leave the graphics card
  SP = SPECIES[id] || SPECIES.larch; uni.uYoung.value.set(SP.young); uni.uOld.value.set(SP.old); uni.uRing.value.set(SP.ring); uni.uCore.value.set(SP.core); uni.uTh.value.set(...SP.th); uni.uFl.value.set(...SP.fl); uni.uTip.value = SP.tip; uni.uAll.value = SP.put === 'whorl' ? 1 : 0; SP.pal.forEach((c, i) => uni.uPal.value[i].set(c));
  const m = tufts.m.material, side = SP.leaf ? T.DoubleSide : T.FrontSide; m.emissive.set(SP.glow[0]); m.emissiveIntensity = SP.glow[1]; if (m.side !== side) { m.side = side; m.needsUpdate = true; }
  stems.dress(stemGeo(SP)); tufts.dress(SP.leaf ? leafGeo(SP) : LARCH); flowers.dress(flowerGeo(SP)); lod(needles); }
function lod(f) { needles = f; tufts.g.setDrawRange(0, SP.leaf ? Infinity : f * NEEDLES * 36); }

// ---------- the plant's data ----------
const pos = (q, r) => { const [x, y] = toXY(q, r); return V(x + Math.sin(q * 2.1 + r * 1.7) * 0.045, y, q ? 0.36 * Math.sin(q * 1.35 + r * 0.55) : 0); }; // fixed per lattice point, so a stem that stays never moves
const dirOf = (d) => V(Math.sin(d * Math.PI / 3), Math.cos(d * Math.PI / 3), 0);
const wide = (w) => SP.wide[0] + SP.wide[1] * Math.sqrt(Math.max(0, w - 0.6));
let limbs = new Map(), blooms = new Map(), thick = tw(1), goals = [];
const gv = (o, t) => val(o, t), arr = (o) => [o.a, o.b, o.t, o.d];
// The bud on a stem's tip: u brings it to its size, w = [when it goes, how fast, when it swells, how fast]. Same sums as the shader.
const NEVER = 1e6, DARK = [NEVER, 1], ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const budSize = (l, t) => val(l.u, t) * (1 - ease((t - l.w[0]) / l.w[1])) * (1 + 0.4 * ease((t - l.w[2]) / l.w[3]));
function setBud(l, t, size, start, d, out = NEVER, outD = 0.1, beat = 0, small = 0) { const a = Math.max(budSize(l, t), small); l.u = { a, b: size, t: start, d: Math.max(0.001, d) }; l.w = [out, outD, beat ? out - beat : NEVER, beat || 1]; poke(out < NEVER ? out + outD : start + d); }
const seed0 = { s: { q: 0, r: 0, dir: 0, day: 0 }, A: V(0, -0.4, 0), B: V(0, 0.04, 0), M: V(0, 1, 0), E: V(0, 1, 0), g: tw(1), tufts: [], u: tw(0), w: [NEVER, 1, NEVER, 1], rr: [0.04, 0.04], rs: [0.04, 0.04], ar: [0, 0], as: [0, 0], s0: 0, s1: 0 }; // the bud in the soil that everything grows from
export const grown = () => { const t = now(); let n = 0; for (const l of limbs.values()) if (!l.bump && gv(l.g, t) > 0.9) n++; return n; };
export const standing = () => { let n = 0; for (const l of limbs.values()) if (!l.bump && l.g.b) n++; return n; };

const A0 = (l) => Math.max(0, l.A.y);
// ---------- crumbs: a stem that is pushed into the soil throws a few ----------
const CR = 6, PUFFS = 8, LIFE = 1.05, crumbs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), std('#5d3822', { roughness: 1 }), CR * PUFFS), cM = new T.Object3D(); crumbs.count = 0; crumbs.frustumCulled = false; crumbs.castShadow = true; plant.add(crumbs);
let puffing = [];
function puffs(dug) { // dug: [limb, when]. Only where there is soil, the ones nearest the root first, and never more than a handful
  if (!dug.length) return; const k = S0 * F.pot / F.S, reach = POT_R * 0.8 * k, t = now(); puffing = puffing.filter((p) => t < p.t + LIFE);
  for (const [l, at] of dug) fire(at, 'thud', { x: l.A.x });
  for (const [l, at] of dug.filter(([l]) => Math.abs(l.A.x) < reach).sort((a, b) => Math.abs(a[0].A.x) - Math.abs(b[0].A.x)).slice(0, PUFFS - puffing.length)) { const a = l.A.y > 0.01 ? l.A.y / (l.A.y - l.B.y) : 0, c = curve(l, a); rnd(hash(l.s.q, l.s.r, l.s.dir));
    puffing.push({ t: at, x: c.x, z: c.z + 0.1 * k, k, bits: Array.from({ length: CR }, () => [(rnd() - 0.5) * 1.7, 2.8 + rnd() * 1.4, rnd() * 0.7, 0.05 + rnd() * 0.05, rnd() * 6]) }); poke(at + LIFE + 0.05); } }
function posePuffs(t) { if (!puffing.length && !crumbs.count) return; let n = 0; puffing = puffing.filter((p) => t < p.t + LIFE);
  for (const p of puffing) { const a = t - p.t; if (a < 0) continue; for (const [vx, vy, vz, r, spin] of p.bits) { cM.position.set(p.x + vx * a * p.k, Math.max(-0.04, vy * a - 4 * a * a) * p.k, p.z + vz * a * p.k); cM.rotation.set(spin + a * 9, spin * 2, 0); cM.scale.setScalar(r * p.k * Math.min(1, a * 30, (LIFE - a) * 5)); cM.updateMatrix(); crumbs.setMatrixAt(n++, cM.matrix); } }
  crumbs.count = n; crumbs.instanceMatrix.needsUpdate = true; }
export const dust = () => ({ puffs: puffing.length, crumbs: crumbs.count, stubs: [...limbs.values()].filter((l) => l.soil && l.g.b).length });
function curve(l, t) { const L = l.A.distanceTo(l.B), t2 = t * t, t3 = t2 * t; return V(0, 0, 0).addScaledVector(l.A, 2 * t3 - 3 * t2 + 1).addScaledVector(l.M, (t3 - 2 * t2 + t) * L).addScaledVector(l.B, 3 * t2 - 2 * t3).addScaledVector(l.E, (t3 - t2) * L); }
function limb(s, parentDir, bump, per) {
  const e = E.stemEnd([s.q, s.r, s.dir]), A = pos(s.q, s.r), B = pos(...e), own = B.clone().sub(A).normalize(), sway = (hash(s.q, s.r, s.dir) % 2 ? 1 : -1) * 0.16;
  const M = dirOf(parentDir).multiplyScalar(0.62).add(own.clone().multiplyScalar(0.55)).add(V(own.y * sway, -own.x * sway, 0)).normalize(), l = { s, A, B, M, E: own.clone().add(V(-own.y * sway, own.x * sway, 0)).normalize(), g: tw(0), bump, soil: !!s.soil, tufts: [], u: tw(0), w: [NEVER, 1, NEVER, 1], s0: 0, s1: 0 };
  rnd(hash(s.q, s.r, s.dir)); const root = !s.q && !s.r && s.dir === 0;
  if (!bump && SP.leaf) { if (!SP.sparse || root || hash(s.q, s.r, s.dir) % 5 < SP.sparse) leaves(l, root); }
  else if (!bump) for (let i = 0; i < per; i++) { const t = (i + 0.55) / per * 0.98; if (root && t < 0.72) continue; const c = curve(l, t), d = curve(l, t + 0.01).sub(c).normalize(), sd = d.clone().cross(V(0, 0, 1)).normalize(), u = sd.clone().cross(d), an = i * 2.5 + rnd() * 0.9 + (i % 2) * 0.6;
    const n = sd.multiplyScalar(Math.cos(an)).addScaledVector(u, Math.sin(an)).addScaledVector(d, 0.2).normalize(); l.tufts.push({ t, c, n, k: 0.88 + rnd() * 0.24, spin: rnd() * 6.28, z: rnd(), old: rnd() < 0.2, g: tw(0) }); }
  return l; }

function leaves(l, root) { // where this plant's leaves sit on a stem, and which way their upper side looks
  const turn = hash(l.s.q, l.s.r, l.s.dir) % 7, F = V(0, 1, 0), put = (t, n, k, z) => { const a = n.clone().cross(LEAN).normalize(), b = a.clone().cross(n); l.tufts.push({ t, c: curve(l, t), n, k, spin: Math.atan2(F.dot(a), F.dot(b)), z, old: rnd() < SP.bare, g: tw(0) }); };
  F.z = SP.face; SP.at.forEach((t, i) => { const j = t + (rnd() - 0.5) * 0.06, k = 0.92 + rnd() * 0.16; if (root && t < SP.from) return; const c = curve(l, j), d = curve(l, j + 0.01).sub(c).normalize(), sd = d.clone().cross(V(0, 0, 1)).normalize(), u = sd.clone().cross(d);
    if (SP.put === 'whorl') return put(j, d, k, rnd());
    const out = (an, k2) => put(j, sd.clone().multiplyScalar(Math.cos(an)).addScaledVector(u, Math.sin(an)).multiplyScalar(Math.sin(SP.lean)).addScaledVector(d, Math.cos(SP.lean)).normalize(), k2, rnd()), free = (an) => [0.35, 0.85].every((f) => { const w = Math.cos(an) * Math.sin(SP.lean), m = Math.cos(SP.lean), x = c.x + (sd.x * w + d.x * m) * SP.size * f, y = c.y + (sd.y * w + d.y * m) * SP.size * f; return !keepOff.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2]); });
    if (SP.put === 'pair') { const an = (i + turn) % 2 ? 0.35 : -0.35; if (free(an)) out(an, k); if (free(Math.PI + an)) out(Math.PI + an, k * 0.96); return; }
    const an = (i + turn) % 2 * Math.PI + (rnd() - 0.5) * 1.1 + ((i + turn) % 4 > 1 ? 0.5 : -0.4); if (free(an)) out(an, k); else if (free(an + Math.PI)) out(an + Math.PI, k); }); }
let keepOff = []; // the middle of every drop, nest and ring: no leaf grows over them
const LEAN = V(0.31, 0.2, 0.93); // the same helper direction as in the leaf shader

// Show this plant. mode: 'live' (regrow from what is on screen), 'show' (slow, from t0, step seconds a day), 'now' (at most 0.2 s).
export function setPlant({ segs, buds, blocked = [], days, waits = {} }, mode = 'live', t0 = 0, step = 0.75) {
  endWay(); const t = now(), want = new Map(), day = { '0,0': 0 }, into = { '0,0': 0 }, first = {}, kids = {}, W = {};
  uni.uT.value = t; const oldR = val(thick, t), today = Math.max(0, ...segs.map((s) => s.day), ...blocked.map((b) => b.day)), open = today >= days;
  for (const s of segs) { const a = key(s.q, s.r), b = key(...E.stemEnd([s.q, s.r, s.dir])), id = a + '|' + s.dir; want.set(id, s); if (!(b in day)) { day[b] = s.day; into[b] = s.dir; first[id] = b; (kids[a] = kids[a] || []).push(b); } }
  const weigh = (k) => (W[k] = 1 + (kids[k] || []).reduce((n, c) => n + weigh(c), 0)); weigh('0,0');
  const per = Math.max(2, Math.min(7, Math.floor(2800 / (segs.length || 1))));
  for (const b of blocked) want.set(key(b.q, b.r) + '|' + b.dir, Object.assign({ bump: true }, b));
  for (const [id, l] of limbs) if (!l.g.b && t > l.g.t + l.g.d) limbs.delete(id); // gone for good
  for (const [id, f] of blooms) if (!f.g.b && t > f.g.t + f.g.d) blooms.delete(id);
  if (mode === 'show') { limbs.clear(); blooms.clear(); } // a replay starts from the bare soil, also when a phone stalls and the old plant had no time to go
  // what goes
  let top = 0, went = false; for (const [id, l] of limbs) if (!want.has(id) && l.g.b) top = Math.max(top, l.s.day);
  for (const [id, l] of limbs) if (l.g.b && (!want.has(id) || !!want.get(id).bump !== !!l.bump)) { went = true; const w = mode === 'live' ? (top - l.s.day) * 0.05 : 0; go(l.g, 0, t + w, 0.24); for (const f of l.tufts) go(f.g, 0, t + w * 0.5, 0.14); }
  // what comes
  const fresh = []; for (const [id, s] of want) { const l = limbs.get(id); if (!l || !l.g.b || !!l.bump !== !!s.bump) fresh.push([id, s]); }
  const ds = [...new Set(fresh.map((f) => f[1].day))].sort((a, b) => a - b), showing = mode === 'show', deep = Math.max(1, ...segs.map((s) => s.step + 1));
  // a day is a beat (the buds stop and swell) and then a run (they split and the twig's stems push out)
  const slot = showing ? step + 0.3 : Math.min(0.42, 1.16 / (ds.length || 1)), pause = showing ? 0.3 : slot * 0.4, run = (slot - pause) / deep, base = showing ? t0 + 0.3 : t + (went && mode === 'live' ? 0.1 : 0);
  let last = base; const landed = {}, splits = {}, born = {}, dug = [];
  for (const [id, l] of limbs) if (l.g.b && !l.bump && want.has(id) && first[id] && t < l.g.t + l.g.d) landed[first[id]] = l.g.t + l.g.d * 0.77; // still on its way from the change before
  fresh.sort((a, b) => a[1].day - b[1].day || a[1].step - b[1].step);
  for (const [id, s] of fresh) {
    const a = key(s.q, s.r); let l = limbs.get(id), g0 = 0;
    if (l && !!l.bump === !!s.bump) g0 = gv(l.g, t); else { l = limb(s, into[a] || 0, s.bump, per); limbs.set(id, l); }
    let st = base + (showing ? s.day - 1 : ds.indexOf(s.day)) * slot + pause + s.step * run, d = run * 1.3;
    if (a in landed) st = Math.max(st, landed[a] + (s.step ? 0 : pause)); if (mode === 'now') { st = t; d = 0.12; }
    if (g0 > 0.02 && !showing) st = t;
    l.s = s; go(l.g, s.soil ? Math.min(0.7, (A0(l) + 0.13) / (A0(l) - l.B.y)) : s.bump ? 0.44 : 1, st, d); /* into the soil: the tip ends a little under it */ born[id] = st; if (first[id]) landed[first[id]] = st + d * 0.77; last = Math.max(last, st + d); splits[a] = Math.min(splits[a] || NEVER, st);
    for (const f of l.tufts) go(f.g, 1, mode === 'now' ? t : st + d * (0.5 + f.t * 0.7), mode === 'now' ? 0.18 : showing ? 0.5 : 0.3);
    if (!s.bump) fire(st, 'creak', s); else if (s.soil && mode !== 'now' && g0 < 0.02) dug.push([l, st + d * 0.75]); }
  puffs(dug);
  // the buds: one rides every tip; where the twig is copied again it waits, swells and splits; those left on the last day open
  const ends = new Map(buds.map((b) => [key(b.q, b.r), b])), gone = mode === 'now' ? 0.1 : showing ? 0.16 : 0.07, opens = {}, rides = (l, k, start, d, small) => {
    const kept = ends.get(k), at = Math.max(landed[k] || t, t), split = splits[k] || 0; l.white = (kept ? kept.c : waits[k]) === 'B';
    if (kept && !open) setBud(l, t, 1, start, d, NEVER, 1, 0, small);
    else if (kept) { opens[k] = mode === 'now' || !(k in landed) ? t : at + pause; const had = k in landed || budSize(l, t) > 0.01; setBud(l, t, had ? 0.85 : 0, start, d, opens[k] + (mode === 'now' ? 0 : 0.1), mode === 'now' ? 0.1 : 0.2, mode === 'now' ? 0 : pause, small); }
    else if (split && mode !== 'now') setBud(l, t, 0.85, start, d, split, gone, split - at > pause * 0.5 ? Math.min(pause, split - at) : 0, small);
    else setBud(l, t, k in landed && mode !== 'now' ? 0.7 : budSize(l, t), start, d, mode === 'now' ? t : at, 0.14, 0, small); }; // a tip without a bud
  for (const [id, l] of limbs) { const s = want.get(id); if (!s) { setBud(l, t, budSize(l, t), t, 0.1, l.g.b ? NEVER : Math.max(t, l.g.t), 0.2); continue; }
    if (l.bump) { setBud(l, t, 0.6, l.g.t, 0.05, l.g.t + l.g.d * 0.8, 0.12); continue; }
    const fork = s.step && (kids[key(s.q, s.r)] || []).length < 2 ? 0.8 : s.step ? 0.55 : 0.4; // passing a joint of the twig, the bud hardly changes; a split starts small
    if (first[id]) rides(l, first[id], id in born ? born[id] : t, id in born ? l.g.d * 1.1 : 0.2, id in born && mode !== 'now' ? fork : 0); else setBud(l, t, 0.5, l.g.t, 0.05, l.g.t + l.g.d * 0.6, 0.1); }
  { const any = segs.length || blocked.length, d = mode === 'now' ? 0.1 : 0.28; if (any || buds.length) { if (showing) landed['0,0'] = t0 + 0.3; rides(seed0, '0,0', showing ? t0 : t, d, 0); } else setBud(seed0, t, budSize(seed0, t), t, 0.1, t, 0.15); go(seed0.g, any || buds.length ? 1 : 0, t, 0.2); }
  // how thick and how old each stem is now, eased from what it was
  const D = mode === 'now' ? 0.2 : Math.max(0.35, last - t), from = (x) => Math.min(0.97, ease((x - t) / D)); // the part of the way at which a joint is born and starts to thicken
  const age = (k) => (today - (day[k] || 0)) / days, mix = (p, s) => p[0] + (p[1] - p[0]) * Math.min(1, Math.max(0, (oldR - s) / (1 - s)));
  for (const [id, l] of limbs) { const s = want.get(id); l.r0 = [mix(l.rr || [0.045, 0.045], l.s0), mix(l.rs || [0.045, 0.045], l.s1)]; l.a0 = [mix(l.ar || [0, 0], l.s0), mix(l.as || [0, 0], l.s1)]; let r0, r1, a0, a1;
    if (s) { const a = key(s.q, s.r), b = key(...E.stemEnd([s.q, s.r, s.dir])), heavy = Math.max(0, ...(kids[a] || []).map((k) => W[k])); r1 = wide(first[id] ? W[b] : 1); r0 = wide(W[a]); if (a !== '0,0' && !(first[id] && W[b] === heavy)) r0 = Math.min(r0, r1 * 1.25); a0 = age(a); a1 = s.bump ? age(a) : (today - s.day) / days; if (s.bump) { r0 = r1 = 0.09; } if (s.soil) { r0 = 0.062; r1 = 0.05; } }
    else { r0 = l.rr[1]; r1 = l.rs[1]; a0 = l.ar[1]; a1 = l.as[1]; }
    l.s0 = id in born ? from(born[id]) : 0; l.s1 = id in born ? from(born[id] + l.g.d * 0.77) : 0; l.bare = 1 - l.s.day / days > 0.6; l.rr = [l.r0[0], r0]; l.rs = [l.r0[1], r1]; l.ar = [l.a0[0], a0]; l.as = [l.a0[1], a1]; }
  thick = tw(0); go(thick, 1, t, D, true);
  // on the last day the flowers open out of the buds
  const wantB = new Map((open ? buds : []).map((b) => [key(b.q, b.r) + '|' + b.h + b.c, b]));
  for (const [id, f] of blooms) if (f.g.b && !wantB.has(id)) go(f.g, 0, t, 0.14);
  for (const [id, b] of wantB) { let f = blooms.get(id); if (f && f.g.b) continue; if (!f) { f = { b, g: tw(0), p: pos(b.q, b.r), z: (hash(b.q, b.r, b.h) % 97) / 97 }; blooms.set(id, f); }
    go(f.g, 1, opens[key(b.q, b.r)] || t, mode === 'now' ? 0.2 : showing ? 0.6 : 0.3); }
  // goals answer when the stem arrives
  for (const g of goals) { if (!g.v) continue; const hit = g.k in day && g.k !== '0,0', b = hit && buds.find((x) => key(x.q, x.r) === g.k); g.tip = b ? b.h : hit ? into[g.k] : g.tip; if (g.t === 'drop') { const up = b && open && !SP.hang ? 1 : 0; if (g.lift.b !== up) go(g.lift, up, up ? opens[g.k] || t : t, mode === 'now' ? 0.2 : 0.4, true); } if (hit === !!g.v.b) continue;
    const st = hit ? landed[g.k] || t : t + 0.1; go(g.v, hit ? 1 : 0, st, mode === 'now' ? 0.2 : g.t === 'nest' ? 0.7 : 0.55, false); if (showing) g.v.a = 0; g.hitAt = hit && mode !== 'now' ? st : -99; if (hit) { poke(st + 2.2); if (g.t === 'drop') fire(st + 0.12, 'glass', g); } }
  write(); return Math.max(last, ...[...blooms.values()].map((f) => f.g.t + f.g.d)) + 0.02; }

const dropAt = (k) => goals.some((g) => g.t === 'drop' && g.k === k), NEAR = 0.8, HEAD_UP = 0.42, NEST_Z = 0.3; // NEAR: how close a flower's head may come to the middle of a nest, in steps; HEAD_UP: how far the head is from its node; nests stand a little forward
export const shy = () => { const all = [...blooms.values()].filter((f) => f.g.b && f.gap !== undefined); return { turned: all.filter((f) => f.shy).length, small: all.filter((f) => f.small < 1).length, nearest: Math.min(9, ...all.filter((f) => f.small === 1).map((f) => f.gap)), was: Math.min(9, ...all.map((f) => f.was)) }; }; // how the flowers keep off the nests: nearest head to a nest's middle now, and where it would have been
function write() { // fill the instance buffers from the data; this is the whole cost of an edit
  const many = limbs.size > 90, crowd = blooms.size > 40; let all = 0, k = 0; for (const l of limbs.values()) all += l.tufts.length;
  const left = TRIS - (limbs.size + 1) * stems.tris(many) - blooms.size * flowers.tris(crowd), keep = Math.min(1, Math.max(0.12, left / (all * tufts.tris() || 1))); // too much for a phone: fewer leaves, evenly
  stems.start(limbs.size + 1, many); tufts.start(all); flowers.start(blooms.size, crowd);
  for (const l of [seed0, ...limbs.values()]) { const s = l.s, root = l !== seed0 && !s.q && !s.r;
    stems.put({ aA: l.A.toArray(), aB: l.B.toArray(), aM: l.M.toArray(), aE: l.E.toArray(), aRad: [l.rr[0], l.rs[0], l.rr[1], l.rs[1]], aAge: [l.ar[0], l.as[0], l.ar[1], l.as[1]], aX: [(root ? 1 : 0) + (l.white ? 2 : 0), l.bump && !l.soil ? 1 : 0, l.s0, l.s1], aU: arr(l.u), aW: l.w, aG: arr(l.g), aH: l.way || DARK });
    for (const f of l.tufts) { const m = (p, q) => p + (q - p) * f.t, a = m(l.ar[1], l.as[1]); if (f.old && l.bare) continue; k += keep; if (k < 1) continue; k -= 1;
      tufts.put({ aC: f.c.toArray(), aN: f.n.toArray(), aS: [(SP.leaf ? SP.size * (0.86 + 0.18 * Math.min(1, a * 1.6)) : 0.31 + 0.1 * Math.min(1, a * 1.6)) * f.k, f.spin, f.z, m(l.s0, l.s1)], aQ: [m(l.rr[0], l.rs[0]), m(l.rr[1], l.rs[1]), m(l.ar[0], l.as[0]), a], aG: arr(f.g) }); } }
  const nestAt = goals.filter((g) => g.t === 'nest').map((g) => [g.x, g.y + 0.08]);
  for (const f of blooms.values()) { const turn = SP.hang ? 0 : -f.b.h * Math.PI / 3 * 0.8, wet = !SP.hang && dropAt(key(f.b.q, f.b.r)), x = f.b.h > 3 ? f.b.h - 6 : f.b.h, side = x ? Math.sign(x) : f.p.x < -0.1 ? -1 : 1, lie = wet ? -side * Math.max(SP.nod, Math.abs(x) * 0.84) : 0, off = wet ? SP.aside : 0; // beside a drop the flower turns outward and a little down
    let t2 = wet && x ? -x * Math.PI / 3 * 0.8 : turn, small = 1, back = 0;
    if (nestAt.length && !wet) { // a flower's head never lies on a nest: it turns away, and where two nests leave no room it stays small, behind them
      const gap = (th) => { const hx = SP.hang ? f.p.x : f.p.x - Math.sin(th) * HEAD_UP, hy = SP.hang ? f.p.y - HEAD_UP : f.p.y + Math.cos(th) * HEAD_UP; let d = 9, n = null; for (const p of nestAt) { const e = Math.hypot(hx - p[0], hy - p[1]); if (e < d) { d = e; n = p; } } return [d, n]; }, [d0, n] = gap(t2);
      if (d0 < NEAR) { back = 1; f.shy = true; if (!SP.hang) { const away = Math.atan2(n[0] - f.p.x, f.p.y - n[1]), d = Math.atan2(Math.sin(away - t2), Math.cos(away - t2)); for (const k of [0.3, 0.55, 0.8]) { const th = t2 + Math.max(-1.75, Math.min(1.75, d)) * k; if (gap(th)[0] >= NEAR || k === 0.8) { t2 = th; break; } } } if (gap(t2)[0] < NEAR) small = 0.66; } else f.shy = false; f.gap = gap(t2)[0]; f.was = d0; f.small = small; }
    flowers.put({ aP: [f.p.x + side * off, f.p.y + (f.b.q || f.b.r ? 0 : 0.05) - off * 0.6, back ? Math.min(f.p.z, -0.3) : f.p.z + (wet ? 0.05 : 0), t2], aF: [f.z, f.b.c === 'B' ? 1 : 0, (SP.hang && (f.b.h > 3 || (!(f.b.h % 3) && f.z < 0.5)) ? -SP.bloom : SP.bloom) * small, wet ? lie - t2 : 0], aG: arr(f.g) }); }
  stems.end(); tufts.end(); flowers.end(); }

// ---------- layout: design pixels, 390 wide ----------
let F = {}, level, K = 1, ox = 0, dw = 390, dh = 844;
const at = (px, py, z) => { const x = (px - RX) / S0, y = (F.ry - py) / S0, k = (D - z) / D; return V(F.cx + (x - F.cx) * k, CAM + (y - CAM) * k, z); };
const toScreen = (v) => { const k = D / (D - v.z); return [((F.cx + (v.x - F.cx) * k) * S0 + RX + ox) * K, (F.ry - (CAM + (v.y - CAM) * k) * S0) * K]; };
function inset(side) { const d = document.createElement('div'); d.style.cssText = `position:fixed;height:env(safe-area-inset-${side},0px)`; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; }
function measure() {
  const w = innerWidth, h = innerHeight; K = w / h > 0.75 ? h / 800 : Math.min(w / 390, h / 690); dw = w / K; dh = h / K; ox = (dw - 390) / 2;
  const it = inset('top') / K, ib = inset('bottom') / K, small = Math.min(1, Math.max(0, (dh - it - ib - 690) / 150));
  F.ib = ib; F.top = it + (small < 0.5 ? -12 : 0);
  // The front of the counter has two rows: play and the days below, Undo, Clear, Hint and the count above. A low, wide window has one row: there the upper one stands left of play.
  F.bw = K < 0.6 ? 80 : 66; F.cs = K < 0.6 ? Math.min(26, 14 / K) : 22; const cw = F.cs * 6.2, end = 38 - Math.max(23, 22 / K) - 14, pitch = Math.max(74, 44 / K + 4), x1st = end - cw - 10 - F.bw / 2; F.one = K < 0.6 || (ox > 60 && x1st - 2 * pitch - F.bw / 2 - 8 > -ox);
  F.bt = F.one ? Math.min(58, Math.max(44, 38 / K)) : Math.max(40, 38 / K); F.dt = F.one ? Math.max(46, F.bt) : 42 + 4 * small; F.pot = F.one ? 0.92 + 0.08 * small : 0.87 + 0.075 * small; F.tiles = dh - ib - (F.one ? 50 : 11 + 6 * small + F.dt / 2);
  F.upper = F.one ? F.tiles : F.tiles - Math.max(48 + 2 * small, (Math.max(44 / K, F.dt + 6) + Math.max(44 / K, F.bt + 6)) / 2 + 0.5); F.end = F.one ? F.tiles : F.tiles - 9;
  F.bx = F.one ? { hint: x1st - 2 * pitch, undo: x1st - pitch, clear: x1st } : { undo: 15 + F.bw / 2, clear: 15 + F.bw / 2 + pitch, hint: 15 + F.bw / 2 + 2 * pitch }; F.cr = F.one ? end : 371; // cr: where the count ends
  F.shelf = F.one ? dh - ib - 118 - 9 * small : F.upper - F.bt / 2 - 4 - 4 * small - (CAM + POT_H * F.pot) * (D / (D - FRONT) - 1) * S0; // the last part: how far below the pot's foot the counter's front edge shows
  F.ry = F.shelf - POT_H * F.pot * S0; F.cx = ((dw / 2 - ox) - RX) / S0;
  const pts = []; for (const k of ['drops', 'stones', 'nests', 'blooms']) for (const p of level[k] || []) pts.push([...toXY(...p), k === 'drops' ? 1.48 : 0.6]);
  const g = E.grow(level, level.solution); for (const s of g.segs) pts.push([...toXY(...E.stemEnd([s.q, s.r, s.dir])), 0.7]);
  const x0 = Math.min(-0.4, ...pts.map((p) => p[0])), x1 = Math.max(0.4, ...pts.map((p) => p[0])), top = Math.max(3, ...pts.map((p) => p[1] + p[2])), head = F.top + 77;
  F.ls = small < 0.5 ? 18 : 19; F.lh = F.ls + 2; F.line = F.top + (small < 0.5 ? 74 : 81); { const z = level.name.length > 7 ? 42 : F.ls < 19 ? 47 : 53; pen2.font = `${z}px Paint`; F.line = Math.max(F.line, F.top + 26 + (F.ls < 19 ? 47 : 54) + pen2.measureText(level.name).actualBoundingBoxDescent + 5 - 21 + F.ls * 0.8); // a g or a p keeps its tail clear of the words
    const x = 20 + pen2.measureText(level.name).width + 11, y = F.top + 26 + (F.ls < 19 ? 47 : 54) - 8, n = words.nth || ''; let q = F.ls + 1; pen2.font = `${q}px Paint`; while (q > 13 && x + pen2.measureText(n).width > 288) pen2.font = `${--q}px Paint`;
    F.nth = n ? [x, y, q, [x - 2, y - q * 0.85, x + pen2.measureText(n).width + 2, y + 3]] : null; } // which level of how many: small, beside the name, a little above its foot so that a drop's pin passes under it
  F.card = F.shelf - 130; // the second twig's tile: on the wall beside the pot, below its rim, so no plant grows over it
  // The root stands where the level has the most room: a plant that leans right moves the pot left, as far as the tiles let it. A wide window gives the wall beside the phone's column as well.
  const half = POT_R * S0 * F.pot, lo = Math.min(RX, (words.two ? 79 + 8 : 6) + half), hi = Math.max(RX, 390 - 6 - half), xl = 14 - ox, xr = 378 + ox, tile = [[11, F.card - 42, 79, F.card + 42]];
  const under = (rx, S) => meet(tile, blocks([rx, F.ry, S])) || pts.some(([x, y]) => rx + (x + 0.55) * S > 8 && rx + (x - 0.55) * S < 82 && F.ry - (y - 0.55) * S > F.card - 44);
  const sizeAt = (rx) => { let S = Math.min(48, (F.ry - head) / top, (rx - xl) / (-x0 + 0.6), (xr - rx) / (x1 + 0.6)), lw; // the words keep clear of the goals, and nothing of the level lies under the second twig's tile
    for (let i = 0; i < 5; i++) { [S, lw] = room4(words.play, S, (k) => [rx, F.ry, k]); if (!words.two || !under(rx, S)) break; while (S > 16 && under(rx, S)) S *= 0.98; } return [S, lw, rx]; };
  const mid = Math.max(lo, Math.min(hi, (xl * (x1 + 0.6) + xr * (-x0 + 0.6)) / (x1 - x0 + 1.2))), home = sizeAt(RX), tries = [mid, (mid + RX) / 2, lo, hi].filter((x) => Math.abs(x - RX) > 1).map(sizeAt), most = Math.max(...tries.map((t) => t[0]), 0);
  [F.S, F.lw, F.rx] = most > home[0] * 1.03 ? tries.find((t) => t[0] > most * 0.995) : home; F.was = home[0]; // a move for less than 3% is not worth it
  F.wpot = F.pot * 0.52; F.wy = F.shelf - POT_H * F.wpot * S0; winView(); }
// The end picture fits the plant that won, with its goals: its top stays under the words, its sides inside the window. Worked out once per win and once per window size.
let mine = null; const WMIN = 14, TIP = 1, SIDE = 0.75; // mine: { segs, rows }, the player's plant on the last day and its words; WMIN: the smallest step; TIP, SIDE: a flower or a leaf beyond the end of a stem
export function frameWin(segs, rows, go) { mine = segs ? { segs, rows } : null; if (go) winView(); }
function winView() {
  const P = (mine ? mine.segs : E.grow(level, level.solution).segs).map((s) => toXY(...E.stemEnd([s.q, s.r, s.dir]))), G = ['drops', 'stones', 'nests', 'blooms'].flatMap((k) => (level[k] || []).map((p) => { const [x, y] = toXY(...p); return [x, y, k === 'drops' ? 1.48 : 0.6]; })), xs = [...P, ...G].map((p) => p[0]), wy = F.wy;
  const x0 = Math.min(-0.4, ...xs), x1 = Math.max(0.4, ...xs), tall = Math.max(...P.map((p) => p[1])) + TIP, top = Math.max(3, ...G.map((p) => p[1] + p[2])), wx = (S) => Math.max(90, Math.min(292, 195 - S * (x0 + x1) / 2));
  const ways = [300, 262, 228, 200, 172, 146].map((w) => { const rows = (mine ? [mine.rows] : words.won).map((p) => rowsOf(p, w)); return { w, sets: rows.map((r) => rowBoxes(r).map(([a, b, c, d]) => [a, b, c, d + 8])), foot: F.line + 21 + (Math.max(...rows.map((r) => r.length)) - 1) * F.lh + F.ls * 0.3 + 5 }; });
  let S = Math.min(60, (wy - F.top - 95) / top, 372 / (x1 - x0 + 2 * SIDE)), hit; const inside = () => wx(S) + S * (x0 - SIDE) >= 4 - ox && wx(S) + S * (x1 + SIDE) <= 386 + ox;
  for (; S > WMIN; S *= 0.98) { if (!inside()) continue; const b = blocks([wx(S), wy, S]); if ((hit = ways.find((o) => wy - S * tall >= o.foot && !o.sets.some((r) => meet(r, b))))) break; }
  F.wS = Math.max(WMIN, S); F.wlw = (hit || ways[0]).w; F.wx = wx(F.wS); F.wtop = wy - F.wS * tall; }
// The words under the name keep clear of the goals: wrap them narrower first, then make the plant's space a little smaller.
let words = { play: [], won: [] }; const pen2 = document.createElement('canvas').getContext('2d');
const long = (s, size = F.ls) => { pen2.font = `${size}px Paint`; return pen2.measureText(s).width; };
function rowsOf(parts, w) { // each part starts a row; a part that doesn't fit breaks between its sentences, then between words
  const out = []; for (const p of parts) for (const s of long(p) <= w ? [p] : p.match(/[^.]+\.?/g).map((x) => x.trim())) { let row = ''; for (const x of s.split(' ')) { if (row && long(row + ' ' + x) > w) { out.push(row); row = x; } else row = row ? row + ' ' + x : x; } if (row) out.push(row); } return out; }
const blocks = ([x0, y0, S]) => ['drops', 'nests', 'stones', 'blooms'].flatMap((k) => (level[k] || []).map((p) => { const [x, y] = toXY(...p), w = (k === 'drops' ? 0.36 : 0.58) * S + 6, up = k === 'drops' ? 1.48 * S + 9 : 0.5 * S; return [x0 + x * S - w, y0 - y * S - up, x0 + x * S + w, y0 - y * S + 0.5 * S]; }));
const rowBoxes = (rows) => rows.map((r, i) => [23, F.line + 21 + i * F.lh - F.ls * 0.8, 23 + long(r), F.line + 21 + i * F.lh + F.ls * 0.3]).concat(F.nth ? [F.nth[3]] : []); // the words under the name, and the small count beside it
const meet = (a, b) => a.some((p) => b.some((q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]));
function room4(sets, S, view) { for (let i = 0; i <= 28; i++) { const k = S * (1 - i * 0.01), b = blocks(view(k)); for (const w of [300, 262, 228, 200, 172, 146]) if (!sets.some((p) => meet(rowBoxes(rowsOf(p, w)), b))) return [k, w]; } return [S * 0.86, 200]; }
let shown = []; export const lineClash = (won) => meet(words.two && !won ? [...rowBoxes(shown), [11, F.card - 42, 79, F.card + 42]] : rowBoxes(shown), blocks(won ? [F.wx, F.wy, F.wS] : [F.rx, F.ry, F.S]));

// ---------- room ----------
const texts = {}, tiles = {}; let gobBase = 0, shelf;
function decal(id, x, y, w, h, z = WALL + 0.012) { // painted on the wall, so sun and shadow cross it. x, y: top left
  const q = Math.min(3, Math.max(2, K * (devicePixelRatio || 1))), t = sheet(w * q, h * q, () => {}), k = (D - z) / D / S0, m = mesh(room, new T.PlaneGeometry(w * k, h * k), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95 }), false);
  const home = at(x + w / 2, y + h / 2, z); m.position.copy(home);
  return texts[id] = { m, home, box: [x + w / 2, y + h / 2, z], fade: tw(1), shake: -99, draw(f) { const c = t.image, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(q, q); g.fillStyle = g.strokeStyle = COBALT; g.textBaseline = 'alphabetic'; f(g, w, h); t.needsUpdate = true; poke(now() + 0.05); } }; }
const ink = (s, size, x, y) => (g) => { g.font = `${size}px Paint`; g.fillText(s, x, y); };
function tile(id, px, py, w, h, face, draw, Z, out) {
  const k = (D - Z) / D / S0, m = mesh(room, new RoundedBoxGeometry(w * k, h * k, 0.3, 4, 5 * k), new T.MeshPhysicalMaterial({ color: face, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }));
  const map = sheet(w * 4, h * 4, (g) => { g.scale(4, 4); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; draw(g, w, h); });
  const f = mesh(m, new T.PlaneGeometry(w * k, h * k), new T.MeshStandardMaterial({ map, color: COBALT, transparent: true, roughness: 0.4 }), false); f.position.z = 0.155;
  m.receiveShadow = f.receiveShadow = false; // the window frame's shadow made a tile look switched off
  tiles[id] = { m, f, px, py, w, h, Z, out, sink: tiles[id] ? tiles[id].sink : tw(0), lit: tiles[id] && tiles[id].lit, dim: tiles[id] && tiles[id].dim }; }
const shelfSign = (g) => { g.lineWidth = 2.6; g.lineCap = 'round'; for (const y of [17, 31]) { g.beginPath(); g.moveTo(3, y); g.lineTo(29, y); g.stroke(); } for (const [x, y] of [[10, 17], [22, 31]]) { g.beginPath(); g.moveTo(x - 4.5, y - 9); g.lineTo(x + 4.5, y - 9); g.lineTo(x + 3.2, y - 1); g.lineTo(x - 3.2, y - 1); g.closePath(); g.fill(); } }; // the way to the shelf: two boards, two pots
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
  { const d = FRONT - WALL, m = mesh(room, new RoundedBoxGeometry(70, 8, d, 3, 0.1), std('#1d3f9e', { roughness: 0.45 })); m.position.set(F.cx, -POT_H * F.pot - 4, WALL + d / 2); shelf = m; }
  // window frame between the sun and the wall. It never shows, it only casts its shadow.
  { const gob = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), side = ox > 60, l = side ? Math.max(-ox + 60, -340) : 8, r = side ? Math.min(390 + ox - 60, 730) : 520, a = at(l, F.top + 36, WALL), b = at(r, 900, WALL), sh = -0.1, B = 14;
    const box = (x, y, w, h) => { const m = mesh(gobo, new T.BoxGeometry(w, h, 0.1), gob, true, false); m.frustumCulled = false; m.position.set(x, y + sh * (x - a.x), WALL).addScaledVector(sunDir, 14); if (w > h) m.rotation.z = Math.atan(sh); };
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; box(a.x - B / 2, cy, B, 60); box(b.x + B / 2, cy, B, 60); box(cx, a.y + B / 2, 60, B);
    for (let x = 188 - 4 * 178; x < r - 40; x += 178) if (x > l + 40 && (side || x === 188)) box(at(x, 0, WALL).x, cy, 0.26, b.x - a.x + 40); }
  const t = F.top;
  decal('name', 14, t + 26, 316, 84).draw((g) => { const y = F.ls < 19 ? 47 : 54; g.font = `${level.name.length > 7 ? 42 : F.ls < 19 ? 47 : 53}px Paint`; g.fillText(level.name, 6, y); if (F.nth) { g.font = `${F.nth[2]}px Paint`; g.fillText(words.nth, F.nth[0] - 14, F.nth[1] - t - 26); } }); /* which level of how many, small, on the name's line */ decal('line', 14, F.line, 370, 150); { const w = F.cs * 6.6, h = F.cs * 1.6; decal('count', F.cr - w + 2, F.upper - h / 2, w, h, FRONT + 0.012); } decal('sound', 332, t + 34, 40, 36); decal('shelf', 292, t + 34, 32, 36, WALL + 0.016).draw(shelfSign);
  const bz = Math.min(31, Math.max(22, 15 / K)); for (const [id, word] of [['undo', 'Undo'], ['clear', 'Clear'], ...(words.hint ? [['hint', 'Hint']] : [])]) tile(id, F.bx[id], F.upper, F.bw, F.bt, WHITE, say(word, bz), FRONT, [0, 130]);
  const n = level.days, tight = n > 4, far = F.one && 44 / K > 58, /* a phone turned sideways: bigger tiles a finger apart, to the right of play, where the counter is empty */ big = far ? 1.26 : 1, st = far ? 44 / K + 1 : Math.min(58, Math.max(228 / n, Math.min(48, 44 / K))), dayW = far ? 58 : Math.min(46, st - 5); /* never closer than a finger, down to 360 wide */
  tile('play', 36, F.tiles, far ? 54 : 42, F.dt, WHITE, tri, FRONT, null); for (let d = 0; d <= n; d++) tile('day' + d, far ? 58 + (d + 1) * st : (tight ? 374 : 371) - dayW / 2 - (n - d) * st, F.tiles, dayW, F.dt, WHITE, say(String(d), 25 * big), FRONT, [0, 130]);
  { const k = (D - FRONT) / D / S0, w = 34, h = 30, map = sheet(w * 4, h * 4, (g) => { g.scale(4, 4); g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = `${tight ? 18 : 19}px Paint`; g.fillText('Day', w - 1, 21); }); // says what the numbers are; it hangs on the first tile, so it comes and goes with the row
    const f = mesh(tiles.day0.m, new T.PlaneGeometry(w * k, h * k), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }), false, false); f.scale.setScalar(big); f.position.set(-(dayW / 2 + (tight ? 2.5 : 4) + w * big / 2) * k, 0, 0.155); }
  if (words.two) { tile('card', 45, F.card, 68, 84, WHITE, () => {}, WALL + 0.1, [-110, 0]); tiles.card.f.material.color.set('#fff'); drawCard(); if (words.two === 'fixed') for (const x of [-1, 1]) for (const y of [-1, 1]) { const k = (D - WALL) / D / S0, p = mesh(tiles.card.m, new T.SphereGeometry(3.1 * k, 14, 10), std('#c8902f', { metalness: 0.7, roughness: 0.3 })); p.scale.z = 0.7; p.position.set(x * 27.5 * k, y * 35.5 * k, 0.16); } }
  tile('again', words.next ? 147 : 299, F.end, words.next ? 138 : 146, 52, WHITE, say('Again', 27), FRONT, 'won'); if (words.next) { tile('next', 303, F.end, 138, 52, PINK, say(words.next === true ? 'Next' : words.next, 27), FRONT, 'won'); tiles.next.f.material.color.set('#fff'); } tile('skip', 299, F.end, 146, 52, WHITE, say('Skip', 27), FRONT, 'skip'); }

// ---------- pot ----------
let prof = [], potCanvas, potBase, potMap, wet, wetP, wetN;
const radius = (y) => { let r = POT_R; for (let i = 1; i < prof.length; i++) if (prof[i].y >= y) { const a = prof[i - 1], b = prof[i], t = (y - a.y) / (b.y - a.y || 1); r = a.x + (b.x - a.x) * t; break; } return r; };
const bulge = (x, y) => { const r = radius(y); return POT_D * Math.sqrt(Math.max(0.01, r * r - x * x)); };
const TW = 1024, bw = 2.1 * POT_R, bh = 1.08 * POT_H, PX = TW / bw, TH = Math.round(bh * PX);
const toTex = (x, y) => [(x / bw + 0.5) * TW, (1 - (y + POT_H) / bh) * TH];
function brush(g, pts, wd, col, hairs = ['#0c1f66', '#7f9cf0']) { // a loaded brush: many hairs, denser at the edges
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = wd; const line = (off) => { g.beginPath(); pts.forEach(([x, y], i) => { const n = pts[Math.min(i + 1, pts.length - 1)], m = pts[Math.max(i - 1, 0)], L = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1, a = x - (n[1] - m[1]) / L * off, b = y + (n[0] - m[0]) / L * off; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); };
  line(0); g.globalAlpha = 0.2; for (let i = 0; i < 9; i++) { g.strokeStyle = hairs[i % 3 ? 0 : 1]; g.lineWidth = wd * (0.03 + rnd() * 0.07); line((rnd() - 0.5) * wd * 0.85); } g.globalAlpha = 1; }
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
  wet = mesh(pot, wg, new T.MeshPhysicalMaterial({ color: '#17338f', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, side: T.DoubleSide }), false); wet.frustumCulled = false; wet.visible = false;
  budPs.push(patch(1.5, 192, 0.03)); dotP = patch(0.5, 96, 0.025); ghostP = patch(2.1, 288, 0.02); knotP = patch(0.4, 96, 0.03); knotP.draw((c, u) => { c.fillStyle = '#f2f1ea'; c.strokeStyle = COBALT; c.lineWidth = u * 0.055; c.beginPath(); c.arc(0, 0, u * 0.11, 0, 7); c.fill(); c.stroke(); }); dotP.draw((c, u) => { c.fillStyle = '#4263c8'; c.beginPath(); c.ellipse(0, 0, u * 0.075, u * 0.068, 0.4, 0, 7); c.fill(); }); }
// small painted pieces that move on the pot without a redraw of its canvas: a wiggling bud, the dot ahead, the ghost stroke
const budPs = []; let hand = '', other = null, fly = null, flyers; // hand: whose twig is on the pot, on levels with two; other: the twig on the tile
let dotP, ghostP, knotP, knot = null, wig = null, ghost = null, aim = null, lastCard = null; const aimed = tw(1);
function patch(w, size, lift) {
  const n = 8, P = new Float32Array((n + 1) ** 2 * 3), N = new Float32Array(P.length), uv = [], I = [], g = new T.BufferGeometry(), c = document.createElement('canvas'); c.width = c.height = size; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { uv.push(i / n, j / n); if (i < n && j < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I);
  const m = mesh(pot, g, new T.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08 }), false); m.frustumCulled = false; m.visible = false;
  return { m, draw(f) { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, size, size); x.translate(size / 2, size / 2); f(x, size / w); map.needsUpdate = true; },
    put(x0, y0, turn, k) { const cs = Math.cos(turn), sn = Math.sin(turn); let o = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * w * U * k, b = (j / n - 0.5) * w * U * k, x = x0 + a * cs + b * sn, y = y0 - a * sn + b * cs, z = bulge(x, y), l = Math.hypot(x, z / POT_D / POT_D) || 1; P.set([x, y + 0.02, z + lift], o); N.set([x / l, 0, z / POT_D / POT_D / l], o); o += 3; } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; m.visible = true; } }; }
const spot = (q, r) => { const [x, y] = toXY(q, r); return [x * U, ROOT + y * U]; };
export function wiggle(...list) { // the buds painted at these nodes shake their heads
  if (fly) land(); const card = lastCard, n = E.nodes(card); list = list.filter(([q, r]) => (key(q, r) === '0,0' ? !card.stems.length : card.buds[key(q, r)])); if (!list.length) return; drawPot(card, list.map((p) => key(...p)));
  wig = { t: now(), k: key(...list[0]), all: list.map(([q, r], i) => { const k = key(q, r), start = k === '0,0', [x, y] = spot(q, r), p = budPs[i] || (budPs[i] = patch(1.5, 192, 0.03)); p.draw((c, u) => budShape(c, u, 0, 0, 0, start ? hand === 'B' : card.buds[k] === 'B')); return { p, x, y: y + (start ? 0.06 * U : 0), turn: n[k] * Math.PI / 3 }; }) }; poke(wig.t + 0.7); }
let nodAt = -99; export function nod() { nodAt = now(); poke(nodAt + 0.7); } // the bud in the soil shakes its head like the painted one
export function ghostStroke(calm, s = [0, 0, 0]) { ghost = { t: now() - (calm ? 0.5 : 0), n: -1, s }; poke(ghost.t + 1.9); }
export function unghost() { if (ghost) { ghost = null; ghostP.m.visible = false; poke(now() + 0.02); } }
export function aimAt(d, calm) { // the dot the finger is heading for swells
  if ((d && key(...d)) === (aim && key(...aim))) return; aim = d; if (!d) { dotP.m.visible = false; poke(now() + 0.02); return; } aimed.a = aimed.b = 1; aimed.t = 0; go(aimed, 1.8, now(), calm ? 0 : 0.14); }
export function popJoint(p) { knot = { t: now(), p }; poke(knot.t + 0.34); } // where one stem of a stroke ends and the next begins
export const hint = () => ({ dot: aim && aim.slice(), size: aim ? val(aimed, now()) : 1, wiggle: wig && wig.k, ghost: !!ghost, stroke: ghost && ghost.s, soil: now() - nodAt < 0.65, card: !!cardWig });
function poseHand(t) {
  { const d = t - nodAt; uni.uNod.value = d >= 0 && d < 0.65 ? 0.5 * Math.sin(d * 21) * Math.exp(-d * 4.2) * Math.min(1, (0.65 - d) * 8) : 0; }
  if (fly) { const x = Math.min(1, (t - fly.t) / 0.25), e = ease(x); if (x >= 1) land(); else fly.way.forEach(([a, b], i) => { const m = flyers[i], Z = 2, k = (D - Z) / D / S0, u = a[2] + (b[2] - a[2]) * e; m.position.copy(at(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + (i ? 24 : -24) * Math.sin(x * 3.1416), Z)); m.scale.setScalar(u * k); m.visible = true; }); }
  if (wig) { const d = t - wig.t; if (d > 0.65) drawPot(lastCard); else for (const w of wig.all) w.p.put(w.x, w.y, w.turn + 0.5 * Math.sin(d * 21) * Math.exp(-d * 4.2) * Math.min(1, (0.65 - d) * 8), 1 + 0.14 * Math.sin(Math.min(1, d / 0.4) * 3.14)); }
  if (cardWig && !fly) { const d = t - cardWig.t; if (d > 0.65) { cardWig = null; drawCard(); } else if (d >= 0) drawCard(other, false, 0.5 * Math.sin(d * 21) * Math.exp(-d * 4.2) * Math.min(1, (0.65 - d) * 8)); }
  if (knot) { const d = (t - knot.t) / 0.3, n = E.nodes(lastCard); if (d >= 1 || !(key(...knot.p) in n) || lastCard.buds[key(...knot.p)]) { knot = null; knotP.m.visible = false; } else knotP.put(...spot(...knot.p), 0, 1 + 0.8 * Math.sin(Math.PI * Math.sqrt(Math.max(0, d)))); }
  if (aim) dotP.put(...spot(...aim), 0, val(aimed, t)); poseFlash(t);
  if (ghost) { const d = t - ghost.t, f = Math.min(1, d / 0.5), e = 1 - (1 - f) ** 2; if (d > 1.8) return unghost(); const [q, r, dir] = ghost.s, k0 = key(q, r), root = k0 === '0,0', a = dir * Math.PI / 3; // s: the stem it shows, straight up from the soil unless told otherwise
    if (ghost.n !== f) { ghost.n = f; ghostP.draw((c, u) => { const y0 = u * 0.75, pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12 * e; pts.push([Math.sin(k * 3.14) * 0.05 * u, y0 - k * u]); } rnd(3); brush(c, pts, u * 0.24, COBALT); budShape(c, u, 0, y0 - e * u, 0, hand === 'B'); c.globalCompositeOperation = 'destination-out'; if (root ? !lastCard.stems.length : lastCard.buds[k0]) budShape(c, u, 0, y0 - (root ? u * 0.06 : 0), E.nodes(lastCard)[k0] - dir, false); c.globalCompositeOperation = 'source-over'; }); // behind the real bud
    }
    ghostP.m.material.opacity = 0.55 * (1 - Math.min(1, Math.max(0, (d - 1.0) / 0.8))); const [x, y] = spot(q, r); ghostP.put(x + 0.75 * U * Math.sin(a), y + 0.75 * U * Math.cos(a), a, 1); } }
export function wetLine(q, r, p) { // the wet stroke from a joint to the finger (pot coordinates), laid on the curve of the pot
  if (!p) { if (wet.visible) { wet.visible = false; poke(now() + 0.02); } return; }
  const [a, b] = toXY(q, r), x0 = a * U, y0 = ROOT + b * U, L = Math.hypot(p[0] - x0, p[1] - y0) || 0.01, dx = (p[0] - x0) / L, dy = (p[1] - y0) / L, hw = U * 0.115; let o = 0;
  for (let i = 0; i <= 24; i++) { const s = -hw + (L + 2 * hw) * i / 24, e = Math.min(s + hw, L + hw - s) / hw, w = hw * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - e) ** 2)) * (1 + 0.06 * Math.sin(s * 9)), bend = Math.sin(Math.min(1, Math.max(0, s / L)) * 3.14) * 0.05 * L;
    for (let j = 0; j <= 4; j++) { const v = (j / 2 - 1) * w, x = x0 + dx * s - dy * (v - bend), y = Math.min(-0.45, y0 + dy * s + dx * (v - bend)), z = bulge(x, y), l = Math.hypot(x, z / POT_D / POT_D) || 1; wetP.set([x, y + 0.02, z + 0.035 + 0.02 * (1 - (j / 2 - 1) ** 2)], o); wetN.set([x / l + (-dy) * (j / 2 - 1) * 0.5, dx * (j / 2 - 1) * 0.5, z / POT_D / POT_D / l], o); o += 3; } }
  wet.geometry.attributes.position.needsUpdate = wet.geometry.attributes.normal.needsUpdate = true; wet.visible = true; poke(now() + 0.02); }
export const dots = (() => { const d = []; for (let q = -2; q <= 2; q++) for (let r = -4; r <= 6; r++) { const y = r + q / 2; if (y >= 0 && y <= 3) d.push([q, r]); } return d; })();
export const step = () => U * S0 * F.pot * K;
const potX = () => (F.rx - RX) / S0; // where the pot stands in the world while it is played
export function potPoint(q, r) { const [a, b] = toXY(q, r), x = a * U, y = ROOT + b * U, v = V(x, y + 0.02, bulge(x, y)).multiplyScalar(F.pot); v.x += potX(); return toScreen(v); }
export function toPot(sx, sy) { let z = 1.5; const p = [0, 0]; for (let i = 0; i < 7; i++) { const v = at(sx / K - ox, sy / K, z * F.pot); v.x -= potX(); v.multiplyScalar(1 / F.pot); p[0] = v.x; p[1] = v.y; z = bulge(Math.max(-3, Math.min(3, v.x)), Math.max(-4.9, Math.min(-0.4, v.y))); } return p; }
export function onPot(sx, sy) { const p = toPot(sx, sy); return Math.abs(p[0]) < 3.15 && p[1] < 0.15 && p[1] > -5.2; }
const budShape = (g, u, x, y, dir, white, line = 0.03) => { g.save(); g.translate(x, y); g.rotate(dir * Math.PI / 3); g.fillStyle = white ? '#fffdf5' : PINK; g.beginPath(); g.moveTo(0, -u * 0.52); g.bezierCurveTo(u * 0.1, -u * 0.36, u * 0.27, -u * 0.2, u * 0.22, 0); g.bezierCurveTo(u * 0.16, u * 0.2, -u * 0.16, u * 0.2, -u * 0.22, 0); g.bezierCurveTo(-u * 0.27, -u * 0.2, -u * 0.1, -u * 0.36, 0, -u * 0.52); g.fill(); g.strokeStyle = white ? COBALT : '#8f1242'; g.lineWidth = u * line; if (white) g.stroke(); g.lineCap = 'round'; for (const a of [-1, 0, 1]) { g.beginPath(); g.moveTo(a * u * 0.09, u * 0.06); g.quadraticCurveTo(a * u * 0.13, -u * 0.12, a * u * 0.03, -u * 0.32); g.stroke(); } g.restore(); };
export function drawPot(card, hide = []) { // the one canvas of the pot, redrawn when the twig changes
  if (fly) { fly = null; flyers.forEach((m) => { m.visible = false; }); drawCard(); }
  const g = potCanvas.getContext('2d'), u = U * PX, n = E.nodes(card), P = (q, r) => { const [x, y] = toXY(q, r); return toTex(x * U, ROOT + y * U); }; g.drawImage(potBase, 0, 0); if (kit.gold) goldRim(g);
  g.fillStyle = '#7d95d6'; for (const [q, r] of dots) if (!(key(q, r) in n)) { const [x, y] = P(q, r); g.beginPath(); g.ellipse(x, y, u * 0.075, u * 0.068, 0.4, 0, 7); g.fill(); }
  lastCard = card; wig = null; for (const p of budPs) p.m.visible = false; // hide: the buds that are wiggling just now
  drawTwig(g, u, P, card, hand, hide);
  potMap.needsUpdate = true; poke(now() + 0.03); }
function goldRim(g) { const p = []; for (let i = 0; i <= 40; i++) p.push([i / 40 * TW, toTex(0, 0)[1] + Math.sin(i * 0.9) * 2]); rnd(12); brush(g, p, POT_H * 0.078 * PX, '#efb21e', ['#a86400', '#fff4b8']); } // solved with the fewest stems
// What a hint points at, on the pot: a stem or a bud that turns pale and back three times and then stays pale until the drawing changes, or a pale bud where one belongs. 'joint': a brush ring where the next stem starts; 'drop', 'bloom', 'nest': the same ring on the wall. 'jolt': a painted stem that stays shakes. also: more of these at the same time, [[kind, at]].
let flash1 = null, halo = null; const OLD = '#0a1236', PALE = '#b4c0e6', pale = () => flash1 && flash1.n % 2 === 0, atFlash = (kind, x) => flash1 && flash1.all.some(([k, a]) => k === kind && String(a) === String(x)), LIT = '#2f8cff';
export function flash(kind, at, calm, also = []) { if (!kind) { if (!flash1) return; flash1 = null; circle(); if (!fly) drawPot(lastCard); return; } flash1 = { kind, at, all: [[kind, at], ...also], t: now(), n: calm ? 6 : 0 }; circle(); if (!wig) drawPot(lastCard); poke(flash1.t + (kind === 'jolt' ? 0.5 : calm ? 0.03 : 1.6)); }
const loop = (g, x, y, r, wd) => { const p = []; for (let i = 0; i <= 30; i++) { const a = -2.2 + i / 30 * 6.7, k = r * (0.96 + 0.09 * i / 30); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } rnd(5); brush(g, p, wd, LIT, ['#1c62d6', '#9cc8ff']); }; // one round stroke whose end passes its start
function circle() { // the ring around a drop or a bloom ring; it goes with the goals when they are built again or lent away
  const m = flash1 && flash1.all.find(([k]) => k === 'drop' || k === 'bloom' || k === 'nest'), g = m && goals.find((x) => x.t === m[0] && x.k === String(m[1])); if (halo && halo.parent !== kit.goals) halo = null;
  if (!g || !kit.goals) { if (halo) halo.visible = false; return; }
  if (!halo) { halo = mesh(kit.goals, new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: sheet(256, 256, (c) => loop(c, 128, 128, 96, 13)), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), false, false); halo.renderOrder = 9; }
  halo.position.set(g.x, g.y, 0); halo.scale.setScalar(big); halo.visible = pale(); }
export const flashing = () => flash1 && { kind: flash1.kind, at: String(flash1.at), all: flash1.all.map(([k, a]) => k + ' ' + a), ring: !!halo && halo.visible };
function poseFlash(t) { if (!flash1 || fly) return; const d = t - flash1.t; if (flash1.kind === 'jolt') { if (d > 0.42) flash1 = null; return drawPot(lastCard); }
  const n = flash1.n === 6 ? 6 : Math.min(6, Math.floor(d / 0.25)); if (n !== flash1.n) { flash1.n = n; circle(); drawPot(lastCard); } }
function drawTwig(g, u, P, card, who, hide = [], fat = 1, turn = 0) { const lit = litOn(who || 'A'); // who: the colour of the bud this twig belongs to, '' where there is only one
  const n = E.nodes(card), bu = u * fat, ln = fat > 1 ? 0.05 : 0.03;
  for (const [si, s] of card.stems.entries()) { const on = lit.includes(si), old = (level.given || []).some((v) => String(v) === String(s)), out = pale() && atFlash('stem', s), jolt = atFlash('jolt', s) ? Math.sin((now() - flash1.t) * 46) * u * 0.07 * Math.max(0, 1 - (now() - flash1.t) / 0.42) : 0, [x, y] = P(s[0], s[1]).map((v, i) => (i ? v : v + jolt)), [ex, ey] = P(...E.stemEnd(s)).map((v, i) => (i ? v : v + jolt)), pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, b = Math.sin(t * 3.14) * 0.05; pts.push([x + (ex - x) * t - (ey - y) * b, y + (ey - y) * t + (ex - x) * b]); } rnd(hash(...s)); brush(g, pts, bu * (0.24 - 0.02 * toXY(s[0], s[1])[1]) * (on ? 1.45 : 1), on ? '#2f8cff' : out ? PALE : old ? OLD : COBALT, out ? ['#93a4d8', '#dfe5f7'] : undefined); if (old && fat === 1) { const [px, py] = pts[6]; g.fillStyle = '#d9a23a'; g.strokeStyle = '#6b4310'; g.lineWidth = u * 0.022; g.beginPath(); g.arc(px, py, u * 0.062, 0, 7); g.fill(); g.stroke(); } } // a brass pin holds it, as on the tile of a fixed twig
  const [rx, ry] = P(0, 0); g.fillStyle = COBALT; g.beginPath(); g.ellipse(rx, ry, bu * 0.19, bu * 0.13, 0, 0, 7); g.fill();
  if (!hide.includes('0,0')) { if (!card.stems.length) budShape(g, bu, rx, ry - u * 0.06, 0, who === 'B', ln); else if (who) budShape(g, bu * 0.8, rx, ry - u * 0.04, 0, who === 'B', ln); }
  for (const k in n) if (k !== '0,0' && !hide.includes(k)) { const [x, y] = P(...unkey(k)); if (card.buds[k]) { g.globalAlpha = pale() && atFlash('off', k) ? 0.35 : 1; budShape(g, bu, x, y, n[k] + turn * 3 / Math.PI, card.buds[k] === 'B', ln); g.globalAlpha = 1; } else { g.fillStyle = '#f2f1ea'; g.strokeStyle = COBALT; g.lineWidth = bu * 0.055; g.beginPath(); g.arc(x, y, bu * 0.11, 0, 7); g.fill(); g.stroke(); if (pale() && atFlash('on', k)) { g.globalAlpha = 0.45; budShape(g, bu, x, y, n[k], false, ln); g.globalAlpha = 1; } } }
  if (pale() && fat === 1) for (const [k, a] of flash1.all) if (k === 'joint') loop(g, ...P(...a), u * 0.4, u * 0.1); }
// the second twig, on its tile
const BARE = { stems: [], buds: {} }, MID = 1.6, WIDE = 5; // a flying twig's picture: 5 steps square around the point 1.6 steps above its start
function fit(card) { const p = Object.keys(E.nodes(card)).map((k) => toXY(...unkey(k))), xs = p.map((a) => a[0]), ys = p.map((a) => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), free = words.two === 'free'; // a tile that can be swapped keeps its foot for the two arrows
  return { u: Math.min(50 / (x1 - x0 + 0.9), (free ? 53 : 64) / (y1 - y0 + 1.1), card.stems.length ? 27 : free ? 33 : 38), x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.16, cy: free ? 36 : 42 }; } // px per step, the middle of the twig, and where on the tile that lies
function swapMark(g) { g.save(); g.strokeStyle = COBALT; g.lineWidth = 2.1; g.lineCap = g.lineJoin = 'round'; for (const [y, d] of [[70, 1], [76.5, -1]]) { g.beginPath(); g.moveTo(34 - 9 * d, y); g.quadraticCurveTo(34, y - 1.2 * d, 34 + 9 * d, y); g.moveTo(34 + 5 * d, y - 3.2); g.lineTo(34 + 9 * d, y); g.lineTo(34 + 5 * d, y + 3.2); g.stroke(); } g.restore(); }
export const setHand = (who) => { hand = who; }; // before drawPot
export function drawCard(card = other, blank, turn = 0) { other = card; const t = tiles.card; if (!t || !card) return;
  const map = t.f.material.map, g = map.image.getContext('2d'), f = fit(card); g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 68, 84); if (words.two === 'free') swapMark(g);
  if (!blank) drawTwig(g, f.u, (q, r) => { const [x, y] = toXY(q, r); return [34 + (x - f.x) * f.u, f.cy - (y - f.y) * f.u]; }, card, hand === 'B' ? 'A' : 'B', [], 1.2, turn);
  map.needsUpdate = true; poke(now() + 0.03); }
export function swapTwigs(mine, tile, who, calm) { // the tile's twig goes onto the pot and the pot's onto the tile
  endWay();
  if (fly) land(); if (calm) { hand = who; drawCard(tile); return drawPot(mine); }
  if (!flyers) flyers = [0, 1].map(() => { const m = mesh(scene, new T.PlaneGeometry(WIDE, WIDE), new T.MeshStandardMaterial({ map: sheet(560, 560, () => {}), transparent: true, depthTest: false, roughness: 0.4 }), false, false); m.renderOrder = 9; m.visible = false; return m; });
  const [sx, sy] = potPoint(0, MID), onPotAt = [sx / K - ox, sy / K, U * S0 * F.pot], onTile = (c) => { const f = fit(c); return [45 - f.x * f.u, F.card - 42 + f.cy - (MID - f.y) * f.u, f.u]; };
  [[mine, who], [tile, who === 'B' ? 'A' : 'B']].forEach(([card, w], i) => { const map = flyers[i].material.map, g = map.image.getContext('2d'), u = 560 / WIDE; g.clearRect(0, 0, 560, 560); drawTwig(g, u, (q, r) => { const [x, y] = toXY(q, r); return [280 + x * u, 280 - (y - MID) * u]; }, card, w); map.needsUpdate = true; });
  hand = who; drawPot(BARE, ['0,0']); drawCard(tile, true); fly = { t: now(), mine, way: [[onTile(mine), onPotAt], [onPotAt, onTile(tile)]] }; poke(fly.t + 0.3); }
function land() { drawPot(fly.mine); }
let cardWig = null; export function wiggleCard() { if (!tiles.card || !other || !Object.keys(other.buds).length) return; cardWig = { t: now() }; poke(cardWig.t + 0.7); } // the buds of the twig on the tile shake their heads
export const shakeCard = () => { if (tiles.card) { tiles.card.shake = now(); poke(now() + 0.7); } };

// ---------- goals ----------
let big = 1; // on a level that is drawn small the goals are drawn larger, as far as they have room; where they sit doesn't change
function bigger() { const p = ['drops', 'nests', 'stones', 'blooms'].flatMap((k) => (level[k] || []).map((x) => toXY(...x))); let d = 9; p.forEach((a, i) => p.slice(0, i).forEach((b) => { d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1])); })); return Math.max(1, Math.min(1.25, 33 / F.S, d / 1.35)); }
function buildGoals() {
  const old = Object.fromEntries(goals.map((g) => [g.t + g.k, g])), wood = std('#8d5330', { roughness: 0.7 }), brass = std('#b9822c', { metalness: 0.8, roughness: 0.35 }), deep = -WALL / WMIN * S0 + 0.05; goals = [];
  const G = (t, q, r, o) => { const [x, y] = toXY(q, r), k = key(q, r), was = old[t + k]; const g = Object.assign({ t, k, x, y, v: tw(0), hitAt: -99, tip: 0 }, was ? { v: was.v, tip: was.tip, hitAt: was.hitAt, on: was.on, s: was.s, full: was.full, from: was.from, shine: was.shine, lift: was.lift } : {}, o); goals.push(g); return g; };
  const ledge = (x, y, w, out = 0) => mesh(plant, new RoundedBoxGeometry(w, 0.09, deep + 0.42 + out, 3, 0.04), wood).position.set(x, y, (0.42 + out - deep) / 2);
  const pr = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI; pr.push(new T.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), 1.35) * 0.36, Math.cos(t) * 0.46)); }
  const dg = new T.LatheGeometry(pr.reverse(), 28), th = new T.CylinderGeometry(0.014, 0.014, 1, 6), shell = new T.MeshPhysicalMaterial({ color: '#0f56d8', roughness: 0.1, side: T.BackSide });
  for (const [q, r] of level.drops || []) { const g = G('drop', q, r), p = new T.Group(); g.lift = g.lift || tw(0); p.position.set(g.x, g.y + 1.48, 0); plant.add(p);
    const pin = mesh(plant, new T.CylinderGeometry(0.045, 0.045, deep, 10), brass); pin.rotation.x = Math.PI / 2; pin.position.set(g.x, g.y + 1.48, -deep / 2);
    const lvl = { value: -1 }, water = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }); // blue below the water line, pale glass above
    water.onBeforeCompile = (s) => { s.uniforms.uL = lvl; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform float uL;').replace('#include <color_fragment>', 'float w=smoothstep(uL+.012,uL-.012,vY); diffuseColor.rgb=mix(vec3(.74,.87,1.),vec3(.0048,.093,.687),w);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=w*vec3(.001,.018,.17);'); };
    g.o = mesh(p, dg, shell, true, false); g.i = mesh(p, dg, water, false, false); g.th = mesh(p, th, std('#f6efe0')); g.p = p; g.lvl = lvl; }
  for (const [q, r] of level.stones || []) { const g = G('stone', q, r, { v: null }), s = new T.SphereGeometry(0.46, 32, 22), P = s.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1.02 + 0.2 * Math.sin(v.x * 4.2 + 0.8) * Math.cos(v.y * 5 + 0.6) + 0.06 * Math.sin(v.z * 8 + v.y * 7); P.setXYZ(i, v.x * k * 1.05, v.y * k * 0.86, v.z * k * 0.8); } s.computeVertexNormals(); rnd(9);
    mesh(plant, s, new T.MeshStandardMaterial({ roughness: 0.92, map: sheet(256, 256, (c) => { c.fillStyle = '#8f8aa6'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { c.fillStyle = ['#a7a2ba', '#77728f', '#c3bfd0', '#5f5a78'][i % 4] + '88'; c.beginPath(); c.ellipse(rnd() * 256, rnd() * 256, 0.8 + rnd() * 3, 0.8 + rnd() * 2, rnd() * 3, 0, 7); c.fill(); } }) })).position.set(g.x, g.y, 0.05); ledge(g.x, g.y - 0.4, 0.95); }
  const straw = ['#5b3417', '#7a4a22', '#94602f', '#4a2811'].map((c) => new T.Color(c)), O = new T.Object3D(), egg = new T.SphereGeometry(0.15, 18, 14); egg.scale(1, 1.32, 1); const shellM = std('#bfe3de', { roughness: 0.35 });
  for (const [q, r] of level.nests || []) { const g = G('nest', q, r), N = g.p = new T.Group(); N.position.set(g.x, g.y, 0); N.scale.setScalar(0.92 * big); plant.add(N); rnd(hash(q, r)); const parts = [];
    for (let i = 0; i < 46; i++) { const t = i / 46; O.position.set(0, -0.26 + t * 0.34, 0); O.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.32, (rnd() - 0.5) * 0.32, rnd() * 6.28); O.updateMatrix(); parts.push([new T.TorusGeometry(0.22 + 0.24 * Math.sqrt(t) + (rnd() - 0.5) * 0.05, 0.018 + rnd() * 0.012, 4, 18, 2.4 + rnd() * 2.6), O.matrix.clone(), straw[i % 4]]); }
    mesh(N, merge(parts), std('#fff', { vertexColors: true, roughness: 0.9 })); parts.forEach((p) => p[0].dispose());
    g.eggs = [0, 1, 2].map(() => mesh(plant, egg, shellM)); g.eggs.forEach((e) => e.scale.setScalar(big)); ledge(g.x, g.y - 0.34 * big, big, NEST_Z); }
  for (const [q, r] of level.blooms || []) { const g = G('bloom', q, r), z = pos(q, r).z, p = g.p = new T.Group(), far = deep + z; g.shine = g.shine || tw(0); p.position.set(g.x, g.y + 0.5 * big, z); p.scale.set(big, big, 1); plant.add(p); // hangs from its pin, so it can swing
    g.m = std('#fff', { metalness: 0.55 }); mesh(p, new T.TorusGeometry(0.48, 0.062, 10, 36), std('#5e3c1a', { roughness: 0.6 })).position.y = -0.48; mesh(p, new T.TorusGeometry(0.48, 0.042, 10, 36), g.m).position.set(0, -0.48, 0.045); // a bright ring in a dark one, so it reads on the yellow wall
    const pin = mesh(plant, new T.CylinderGeometry(0.05, 0.05, far + 0.08, 8), brass); pin.rotation.x = Math.PI / 2; pin.position.set(g.x, g.y + 0.5 * big, z + 0.04 - far / 2); } }
const DULL = new T.Color('#6e4a22'), GOLD = new T.Color('#ffe08a');
export function setRings({ buds, open }, mode) { // after setPlant: a ring shines once a bud ends in it; a stem that only passes rocks it
  for (const g of goals) { if (g.t !== 'bloom') continue; const lit = !!open && buds.some((b) => key(b.q, b.r) === g.k); if (lit === !!g.shine.b) continue; const st = lit ? Math.max(now(), g.v.t) + 0.05 : now() + 0.05;
    go(g.shine, lit ? 1 : 0, st, mode === 'now' ? 0.15 : 0.4); if (lit && mode !== 'now') { g.hitAt = st; fire(st, 'bell', g); poke(st + 3); } } }
export const rings = () => goals.filter((g) => g.t === 'bloom').map((g) => ({ k: g.k, lit: !!g.shine.b, touched: !!g.v.b, shine: val(g.shine, now()), swing: g.p.rotation.z }));
function poseGoals(t) {
  for (const g of goals) { if (!g.v) continue; const v = val(g.v, t), dt = t - g.hitAt, sw = dt > 0 && dt < 3 ? Math.sin(dt * 7.5) * Math.exp(-dt * 2) * 0.2 : 0;
    if (g.t === 'drop') { const up0 = 0.2 + 0.6 * Math.max(0, Math.cos(g.tip * Math.PI / 3)), up = up0 + (0.82 - up0) * val(g.lift, t), y = -1.48 + up * v; const sk = t - (g.shake || -99); g.p.rotation.z = sw + (sk < 0.65 ? 0.13 * Math.sin(sk * 24) * Math.exp(-sk * 5) : 0); g.p.position.z = (g.tip === 0 ? -0.08 : 0.14) * v; g.o.position.y = g.i.position.y = y; const s = big * (0.78 + 0.22 * Math.max(0, v * 4 - 3)); g.i.scale.setScalar(s); g.o.scale.setScalar(big); g.i.position.z = 0.2 * (1 - v); g.o.visible = v < 0.999; g.i.castShadow = v >= 0.999; g.lvl.value = -0.5 + v * 1.0; const l = Math.max(0.05, -y - 0.44 * big); g.th.scale.y = l; g.th.position.y = -l / 2; }
    else if (g.t === 'bloom') { const s = val(g.shine, t); g.p.rotation.z = dt > 0 && dt < 3 ? Math.sin(dt * 8) * Math.exp(-dt * 1.7) * (g.shine.b ? 0.55 : 0.28) : 0; g.m.color.copy(DULL).lerp(GOLD, s); g.m.roughness = 0.6 - 0.42 * s; g.m.emissive.set('#ff9a00').multiplyScalar(0.42 * s); }
    else poseNest(g, t); } }
const EGGS = [[-0.147, 0.184, 0.055], [0, 0.19, -0.065], [0.15, 0.184, 0.075]], LAND = [0, 0.37, -0.33], part = (s, a, b) => Math.min(1, Math.max(0, (s - a) / (b - a))), soft = (x) => x * x * (3 - 2 * x), ROCK = 1.6;
let rockAt = -99, rockTimer = 0;
function poseNest(g, t) { // g.s: seconds into the accident. A knock, the nest rocks and tips, the eggs roll off one by one; taking the stem away runs it back.
  const hit = g.v.b === 1, dt = t - g.v.t, lively = g.hitAt >= 0; g.s = g.s || 0; g.full = g.full || 0;
  if (hit && dt >= 0) { if (!g.on) { g.on = true; g.from = g.s; heard('knock', g); } g.full = g.s = lively ? Math.min(2, g.from + dt) : 2; }
  else if (!hit) { if (g.on) { g.on = false; heard('calm', g); } g.s = g.v.a ? g.full * val(g.v, t) / g.v.a : 0; }
  const again = t - rockAt, over = soft(part(g.s, 0.38, 0.85));
  const tilt = 0.62 * over + (g.on && lively && dt < 2.2 ? 0.36 * Math.sin(dt * 15) * Math.exp(-dt * 3) : 0) + (g.on && lively && g.s >= 2 && again < ROCK ? 0.1 * Math.sin(again / ROCK * 12.566) * Math.sin(again / ROCK * 3.1416) : 0);
  if (g.on && lively && g.s >= 2 && again >= ROCK && !rockTimer) rockTimer = setTimeout(() => { rockTimer = 0; if (goals.some((x) => x.on)) { rockAt = now(); poke(rockAt + ROCK + 0.05); } }, 1300 * slow); // a small slow rock now and then, with still time between, so the phone can rest
  const cs = Math.cos(tilt), sn = Math.sin(tilt), nx = g.x - 0.08 * over, ny = g.y + 0.1 * over, px = S0 * F.pot / F.S, inPot = g.x > -POT_R * 0.85 * px, floor = inPot ? 0.14 : -POT_H * px + 0.16, land = inPot ? Math.max(g.x - 0.77, -1.9 * px) : g.x - 0.77;
  g.p.rotation.z = tilt; g.p.position.set(nx, ny, NEST_Z); g.tilt = tilt;
  g.eggs.forEach((e, i) => { const [hx, hy, hz] = EGGS[i].map((v) => v * big), roll = soft(part(g.s, 0.55 + i * 0.3, 0.8 + i * 0.3)), fall = part(g.s, 0.76 + i * 0.3, 1.2 + i * 0.3), ax = hx + (-0.62 - hx) * roll, ay = hy + 0.12 * Math.sin(roll * 3.14) + 0.06 * roll;
    const x = nx + ax * cs - ay * sn, y = ny + ax * sn + ay * cs, z = hz + (0.75 - hz) * roll; e.position.set(x + (land + LAND[i] - x) * fall, y + (floor - y) * fall * fall, z + LAND[i] * 0.3 * fall + NEST_Z * (1 - fall)); e.rotation.z = tilt - hx + 1.4 * roll + 3.1416 * fall; }); }
export const nests = () => goals.filter((g) => g.t === 'nest').map((g) => ({ k: g.k, on: !!g.on, s: g.s || 0, tilt: g.tilt || 0 }));

// ---------- why: the way from the soil to a nest, or the one painted stem a stem of the plant copies ----------
let way = null; // { list: [{ id: the plant's stem, c: whose twig, i: which stem of it }], t, step, end, n: how far the light is }
const litOn = (c) => { if (!way || way.n < 0) return []; const all = way.calm || way.n >= way.list.length; return way.list.filter((w, j) => w.c === c && (w.on || !way.list.some((x) => x.on)) && (all || j === way.n)).map((w) => w.i); };
export function showWay(list, calm, hold) { // hold: for a hint the light stays, standing still, until something changes. on: the copies of one painted stem stand out, the rest of the way is pale (a length below zero says so to the shader)
  endWay(); const some = list.some((w) => w.on), t = now(), step = calm ? 0 : Math.min(0.35, 1.25 / list.length); way = { list, calm, t, step, n: -1, hold, end: t + (hold ? 1e5 : calm ? 2 : Math.max(2, list.length * step + 0.8)) };
  list.forEach((w, j) => { const l = limbs.get(w.id); if (l) l.way = calm ? [t - 9, 1] : [t + j * step, step]; if (l && some && !w.on) l.way[1] *= -1; }); uni.uWay.value = way.end; write(); poke(wayPoke()); }
const wayPoke = () => (way.hold ? way.t + way.list.length * way.step + 0.4 : way.end + 0.05); // no longer drawn than it moves
export function endWay() { if (!way) return; way = null; for (const l of limbs.values()) l.way = null; write(); if (!fly) { drawPot(lastCard); drawCard(); } poke(now() + 0.03); }
function poseWay(t) { if (!way || fly) return; if (way.n < 0 && !way.calm && t > way.t) { const d = t - way.t; way.t = t; way.end += d; uni.uWay.value = way.end; for (const l of limbs.values()) if (l.way) l.way[0] += d; write(); poke(wayPoke()); } // the light starts with the first picture, however late that comes
  if (t >= way.end) return endWay(); const n = way.calm ? 0 : Math.min(way.list.length, Math.floor((t - way.t) / way.step)); if (n !== way.n) { way.n = n; drawPot(lastCard); drawCard(); } }
export const wayNow = () => way && { ids: way.list.map((w) => w.id), stems: way.list.map((w) => w.c + w.i), on: way.list.filter((w) => w.on).map((w) => w.id), n: way.n, lit: [...litOn('A').map((i) => 'A' + i), ...litOn('B').map((i) => 'B' + i)] };
const onScreen = (x, y, z = 0) => toScreen(V(x, y, z).multiplyScalar(plant.scale.x).add(plant.position));
export const soilPoint = () => onScreen(0, 0.3, 0); // the middle of the bud in the soil
export const goalPoint = (k) => { const g = goals.find((x) => x.k === k); return g && onScreen(g.x, g.y); }, stemPoint = (id, t = 0.5) => { const l = limbs.get(id); return l && onScreen(...curve(l, t).toArray()); };
export function pick(sx, sy) { // what of the plant a tap means: a tipped nest, a stem that ends in one, or an empty drop
  let best = null, d = 1e9; const see = (p, r, o) => { const e = Math.hypot(p[0] - sx, p[1] - sy); if (e < r && e < d) { d = e; best = o; } }, on = new Set(goals.filter((g) => g.t === 'nest' && g.on).map((g) => g.k)), r = Math.max(24, 0.6 * plant.scale.x * S0 * K);
  for (const g of goals) if (g.t === 'nest' ? g.on : g.t === 'drop' && !g.v.b) see(onScreen(g.x, g.y), r, { t: g.t, k: g.k });
  if (best) return best; // a goal first, then any stem: nest says whether it ends in a tipped one
  for (const [id, l] of limbs) if (!l.bump && l.g.b) { const a = toScreen(V().copy(l.A).multiplyScalar(plant.scale.x).add(plant.position)); if (Math.hypot(a[0] - sx, a[1] - sy) > 30 + 1.2 * plant.scale.x * S0 * K) continue; const nest = on.has(key(...E.stemEnd([l.s.q, l.s.r, l.s.dir]))); for (const t of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) see(stemPoint(id, t), 22, { t: 'stem', id, nest }); }
  return best; }
export const shakeDrop = (k) => { const g = goals.find((x) => x.t === 'drop' && x.k === k); if (g) { g.shake = now(); poke(g.shake + 0.7); } };
export const shaking = () => goals.filter((g) => g.shake && now() - g.shake < 0.7).map((g) => g.k);

// ---------- what moves besides the plant ----------
const zoom = tw(0), light = tw(0), bloom = tw(0), cues = [];
let heard = () => {};
export const listen = (f) => { heard = f; };
const fire = (t, what, arg) => { cues.push({ t, f: () => heard(what, arg), s: true }); poke(t); };
export const later = (dt, f) => { cues.push({ t: now() + dt, f }); poke(now() + dt); };
export const hush = (all) => { for (let i = cues.length; i--;) if (all || cues[i].s) cues.splice(i, 1); };
export const setZoom = (v, d) => go(zoom, v, now(), d, true), setLight = (v, d) => go(light, v, now(), d, true), setBloom = (v, d, wait = 0) => go(bloom, v, now() + wait, d);
export const zoomed = () => val(zoom, now());
const done = tw(0); // 1 once the replay is over: only then does Again come up
export const setDone = (v, d = 0.35, wait = 0) => go(done, v, now() + wait, d);
export const againUp = () => val(done, now()) > 0.95;
const row = tw(0); export const setRow = (v, d) => { if (row.b !== v || !d) go(row, v, now(), d, true); }, rowUp = () => val(row, now()); // the play tile and the days: up once there is a stem
const skip = tw(0), fold = tw(0); export const setSkip = (v, d = 0.3) => go(skip, v, now(), d);
export const setFold = (v, d) => { if (fold.b !== v || !d) go(fold, v, now(), d, true); }; // the whole plant sinks into the soil in one move
export const showLine = (v, d) => go(texts.line.fade, v, now(), d);
export const press = (id, v) => tiles[id] && go(tiles[id].sink, v, now(), v ? 0.05 : 0.16);
export const mark = (id, lit, dim) => { const t = tiles[id]; if (!t) return; t.lit = lit; t.dim = dim; t.m.material.color.set(lit ? PINK : WHITE); t.f.material.color.set(lit ? '#fff' : dim ? '#8b98c4' : COBALT); poke(now() + 0.03); };
const playRows = (parts) => { const w0 = rowsOf(parts, F.lw), b = blocks([F.rx, F.ry, F.S]); if (w0.length < 3) return w0; let best = w0; for (const w of [262, 300, 328, 356]) { const r = rowsOf(parts, w); if (w > F.lw && r.length < best.length && !meet(rowBoxes(r), b)) best = r; } return best; }; // F.lw suits every line of the level; three rows may be wider where these words keep clear of the goals
export const setLine = (parts, won, hot) => { shown = won ? rowsOf(parts, F.wlw) : playRows(parts); texts.line.draw((g) => shown.forEach((s, i) => { let x = 9; g.font = `${F.ls}px Paint`; for (const w of s.split(/(nests?)/)) { g.fillStyle = hot && /^nests?$/.test(w) ? '#c4134f' : COBALT; g.fillText(w, x, 21 + i * F.lh); x += long(w); } })); };
export const rowsFor = (parts) => playRows(parts).length;
// The count. tick() before setCount: a stem has just been painted, so the number goes up by one with a small pop. Two stems in one quick move are counted one after the other.
const cnt = { n: 0, of: 0, on: 0, k: 1, at: -9, pop: false, due: -9, q: [], tick: false }, POP = 0.28, GAP = 0.13; // on: the number that stands there now
const inkCount = (n, k) => { cnt.on = n; cnt.k = k; texts.count.draw((g, w, h) => { const s = ` of ${cnt.of} ${cnt.of === 1 ? 'stem' : 'stems'}`, y = h / 2 + F.cs * 0.34; g.fillStyle = WHITE; g.textAlign = 'right'; ink(s, F.cs, w - 2, y)(g); const x = w - 2 - g.measureText(s).width; if (k === 1) g.fillText(n, x, y); else { g.translate(x - g.measureText(n).width / 2, y - F.cs * 0.32); g.scale(k, k); g.textAlign = 'center'; g.fillText(n, 0, F.cs * 0.32); } g.textAlign = 'left'; }); }; // white: cobalt can't be read on the blue
export const tick = () => { cnt.tick = true; };
export function setCount(n, of) { const same = of === cnt.of, up = cnt.tick && same && n === cnt.n + 1; cnt.tick = false; if (same && n === cnt.n && (cnt.pop || cnt.q.length)) return; cnt.n = n; cnt.of = of;
  if (up) { cnt.due = Math.max(now(), cnt.due + GAP); cnt.q.push([cnt.due, n]); return poke(cnt.due + POP); } cnt.q = []; cnt.pop = false; inkCount(n, 1); }
function poseCount(t) { if (cnt.q.length && t >= cnt.q[0][0]) { cnt.on = cnt.q.shift()[1]; cnt.at = t; cnt.pop = true; } if (!cnt.pop) return; const x = (t - cnt.at) / POP; if (x >= 1) cnt.pop = false; inkCount(cnt.on, x >= 1 ? 1 : 1 + 0.55 * Math.sin(Math.PI * Math.sqrt(Math.max(0, x)))); }
export const counting = () => ({ n: cnt.on, size: cnt.k, joint: knot && key(...knot.p) });
export const shakeCount = () => { texts.count.shake = now(); poke(now() + 0.45); };
export const setSound = (on) => texts.sound.draw((g) => { g.beginPath(); g.moveTo(5, 14); g.lineTo(11, 14); g.lineTo(19, 7); g.lineTo(18, 29); g.lineTo(11, 22); g.lineTo(5, 22); g.closePath(); g.fill(); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); if (on) { g.arc(18, 18, 8, -0.8, 0.8); g.moveTo(18 + 14 * Math.cos(-0.8), 18 + 14 * Math.sin(-0.8)); g.arc(18, 18, 14, -0.8, 0.8); } else { g.moveTo(25, 13); g.lineTo(35, 23); g.moveTo(35, 13); g.lineTo(25, 23); } g.stroke(); });
export function rects() { const o = {}, r = (x, y, w, h) => ({ x: (x - w / 2 + ox) * K, y: (y - h / 2) * K, w: w * K, h: h * K }); const m = 44 / K; for (const k in tiles) { const t = tiles[k]; o[k] = r(t.px, t.py, Math.max(m, t.w + 4), Math.max(m, t.h + 6)); } o.sound = r(352, F.top + 52, Math.max(m, 48), Math.max(m, 48)); { const w = Math.max(m, 44); o.shelf = r(328 - w / 2, F.top + 52, w, Math.max(m, 48)); } return o; }

function pose(t) {
  uni.uT.value = t; uni.uR.value = val(thick, t); uni.uB.value = val(bloom, t);
  const z = val(zoom, t), m = (a, b) => a + (b - a) * z, root = at(m(F.rx, F.wx), m(F.ry, F.wy), 0), p = m(F.pot, F.wpot);
  pot.position.copy(root); pot.position.y = -POT_H * F.pot + POT_H * p; pot.scale.setScalar(p); plant.position.copy(pot.position); plant.scale.setScalar(m(F.S, F.wS) / S0);
  gobo.position.x = val(light, t) * 6.5;
  const down = 1 - val(row, t); for (const k in tiles) { const q = tiles[k], s = val(q.sink, t), low = k === 'play' || k.startsWith('day'), away = Math.max(low ? down : 0, q.out === 'won' ? 1 - val(done, t) : q.out === 'skip' ? 1 - val(skip, t) : q.out ? Math.min(1, z * 2) : 0), d = low || q.out === 'won' || q.out === 'skip' ? [0, 130] : q.out || [0, 0]; q.m.visible = away < 0.99; q.m.position.copy(at(q.px + d[0] * away, q.py + d[1] * away, q.Z)); q.m.position.z += 0.04 - s * 0.16; if (k === 'card') { const e = t - (q.shake || -99); q.m.rotation.z = e < 0.65 ? 0.13 * Math.sin(e * 24) * Math.exp(-e * 4.5) : 0; } }
  texts.count.m.material.opacity = 1 - Math.min(1, z * 2); texts.count.m.visible = z < 0.5; const sh = t - texts.count.shake; texts.count.m.position.x = texts.count.home.x + (sh < 0.4 ? Math.sin(sh * 48) * 0.12 * (1 - sh / 0.4) : 0);
  { const f = val(fold, t); for (const x of [stems, tufts, flowers]) { x.m.visible = f < 0.995; x.m.scale.set(1 - 0.6 * f, Math.max(0.01, 1 - f), 1); } } texts.line.m.material.opacity = val(texts.line.fade, t);
  poseCount(t); poseWay(t); poseHand(t); poseGoals(t); posePuffs(t); if (kit.pose) kit.pose(t); }

// ---------- frames, only while something moves ----------
let until = 0, raf = 0, lastT = 0, stepQ = 0, bad = 0, good = 0, fN = 0; const lock = opts.has('q'), LADDER = [[2, 40, 1], [1.5, 40, 1], [1, 40, 1], [1, 24, 1], [1, 14, 1], [1, 14, 3]];
export const fitNow = () => ({ pot: F.pot, one: F.one, edge: (F.shelf + (CAM + POT_H * F.pot) * (D / (D - FRONT) - 1) * S0) * K, foot0: F.shelf * K, count: [(F.cr - F.cs * 6.2 + ox) * K, (F.upper - F.cs / 2) * K, (F.cr + ox) * K, (F.upper + F.cs / 2) * K], drawn: { w: F.bw * K, h: F.bt * K, day: F.dt * K }, rows: shown.length, foot: F.line + 21 + (shown.length - 1) * F.lh + F.ls * 0.3, win: { S: F.wS, top: F.wtop * K, foot: (F.line + 21 + (shown.length - 1) * F.lh + F.ls * 0.3) * K, pot: F.wy * K }, S: F.S, was: F.was, rx: F.rx, lw: F.lw, K, ox, potLeft: (F.rx - POT_R * S0 * F.pot + ox) * K, potRight: (F.rx + POT_R * S0 * F.pot + ox) * K });
export const stats = { frames: [], scripts: [], calls: 0, tris: 0, draws: 0, first: 0, get step() { return stepQ; }, textures: () => ({ pot: [TW, TH], wall: [1024, 1024], bump: [512, 512], shadow: sun.shadow.mapSize.toArray(), count: R.info.memory.textures }), get px() { return R.getPixelRatio(); } };
function quality() { const [p, n] = LADDER[stepQ]; R.setPixelRatio(Math.min(p, devicePixelRatio || 1)); lod(n / NEEDLES); size(); }
let away = 0, lost = false; // away: when the page went to the back or the graphics card was lost
export function poke(t) { if (away) return; if (t > until) until = t; if (!raf && level) { lastT = 0; raf = requestAnimationFrame(frame); } }
export const moving = () => !!raf;
function frame() {
  if (away) { raf = 0; return; }
  const c0 = performance.now(), t = now(); raf = 0;
  if (lastT) { const dt = c0 - lastT; stats.frames.push([c0, dt]); if (stats.frames.length > 600) stats.frames.splice(0, 300); if (!lock) { bad = dt > 40 && c0 - stats.first > 1500 ? bad + 1 : Math.max(0, bad - 2); if (bad > 14 && stepQ < LADDER.length - 1) { bad = -10; stepQ++; quality(); } } }
  lastT = c0;
  for (let i = 0; i < cues.length; i++) if (cues[i].t <= t) { const c = cues.splice(i--, 1)[0]; c.f(); }
  pose(t); if (fN++ % LADDER[stepQ][2] === 0 || t >= until) R.shadowMap.needsUpdate = true;
  R.info.reset(); R.render(scene, cam); stats.calls = R.info.render.calls; stats.tris = R.info.render.triangles; stats.draws++; if (!stats.first) { stats.first = performance.now(); document.documentElement.classList.add('on'); }
  stats.scripts.push(performance.now() - c0); if (stats.scripts.length > 2000) stats.scripts.splice(0, 1000);
  if (t < until || cues.length) { if (!raf) raf = requestAnimationFrame(frame); } }

function size() { R.setSize(innerWidth, innerHeight, false); canvas.style.height = innerHeight + 'px'; } // a fixed height: the picture doesn't stretch before the next refit
export const drawNow = () => { if (level && !away) { cancelAnimationFrame(raf); frame(); } }; // in the same frame as a resize, so no empty picture shows
export const gone = () => lost;
function shift(d) { // everything that has a time moves on by the time away, so nothing jumps
  const w = (o) => { o.t += d; };
  for (const l of [seed0, ...limbs.values()]) { w(l.g); w(l.u); l.w = [l.w[0] + d, l.w[1], l.w[2] + d, l.w[3]]; if (l.way) l.way = [l.way[0] + d, l.way[1]]; l.tufts.forEach((f) => w(f.g)); }
  if (way) { way.t += d; way.end += d; uni.uWay.value = way.end; }
  for (const p of puffing) p.t += d; for (const f of blooms.values()) w(f.g); for (const g of goals) { if (g.lift) w(g.lift); if (g.shake) g.shake += d; if (g.v) w(g.v); if (g.shine) w(g.shine); if (g.hitAt > 0) g.hitAt += d; }
  [thick, zoom, light, bloom, done, skip, fold, row, aimed, ...kit.tws, ...cues].forEach(w); nodAt += d; for (const o of [wig, ghost, fly, cardWig, flash1]) if (o) w(o); for (const k in texts) { w(texts[k].fade); texts[k].shake += d; } for (const k in tiles) { w(tiles[k].sink); if (tiles[k].shake) tiles[k].shake += d; } until += d; write(); }
const leave = () => { if (!away) away = now(); };
function back() { if (lost || document.hidden) return; if (away) { const d = now() - away; away = 0; shift(d); lastT = 0; } poke(now() + 0.05); }
document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; leave(); });
canvas.addEventListener('webglcontextrestored', () => { lost = false; sun.shadow.map = null; reflect(); size(); back(); });
export function refit() { // only the height changed a little (a phone's address bar): move things, build nothing
  if (!level || innerWidth !== seen[0] || Math.abs(innerHeight - seen[1]) > 170) return false; if (innerHeight === seen[2]) return true;
  const l = F.line, tp = F.top; measure(); view(); seen[2] = innerHeight;
  for (const k in tiles) tiles[k].py = k === 'card' ? F.card : k in F.bx ? F.upper : tiles[k].out === 'won' || tiles[k].out === 'skip' ? F.end : F.tiles;
  for (const k in texts) { const t = texts[k]; if (k === 'count') t.box[1] = F.upper; else t.box[1] += k === 'line' ? F.line - l : F.top - tp; t.home.copy(at(...t.box)); t.m.position.copy(t.home); }
  shelf.position.set(F.cx, -POT_H * F.pot - 4, shelf.position.z); size(); poke(now() + 0.05); return true; }
let seen = [0, 0, 0]; // window width and height at the last build, height at the last refit
function fresh(lv) { way = null; level = lv; limbs = new Map(); blooms = new Map(); goals = []; puffing = []; thick = tw(1); other = null; cardWig = null; flash1 = null; unghost(); if (fly) land(); species(lv.species || lv.id); keepOff = [...(lv.drops || []).map((p) => [...toXY(...p), 0.45, 0.44]), ...(lv.nests || []).map((p) => [...toXY(...p), 0.05, 0.62]), ...(lv.blooms || []).map((p) => [...toXY(...p), 0, 0.5])].map(([x, y, h, far]) => [x, y + h, far]); }
export function build(lv, say) { // everything that depends on the level or the window
  const same = level === lv && !kit.lent; kit.lent = false; words = say; if (same) level = lv; else fresh(lv);
  seen = [innerWidth, innerHeight, innerHeight]; measure(); const drop = (g, keep = []) => [...g.children].forEach((c) => { if (!keep.includes(c)) { g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== wallMap) o.material.map.dispose(); o.material.dispose(); } }); } });
  drop(room); drop(gobo); drop(plant, [stems.m, tufts.m, flowers.m, crumbs]); for (const k in tiles) if (!same) delete tiles[k];
  view(); big = bigger(); if (!pot.children.length) buildPot(); buildRoom(); buildGoals(); kit.goals = new T.Group(); kit.goals.add(...plant.children.filter((c) => ![stems.m, tufts.m, flowers.m, crumbs].includes(c))); plant.add(kit.goals); circle(); quality(); poke(now() + 0.05); }
function view() { // the camera and the sun's shadow fit the window
  const X0 = (-ox - RX) / S0, X1 = X0 + dw / S0, Y1 = F.ry / S0, Y0 = Y1 - dh / S0, near = 10; cam.position.set(F.cx, CAM, D);
  cam.projectionMatrix.makePerspective((X0 - F.cx) * near / D, (X1 - F.cx) * near / D, (Y1 - CAM) * near / D, (Y0 - CAM) * near / D, near, 80); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  const mid = V((X0 + X1) / 2, (Y0 + Y1) / 2, 0); sun.position.copy(mid).addScaledVector(sunDir, 30); sun.target.position.copy(mid); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  { const look = new T.Matrix4().lookAt(sun.position, mid, V(0, 1, 0)).setPosition(sun.position).invert(), b = new T.Box3(), wide2 = Math.min(ox, 420); for (const x of [-wide2, 390 + wide2]) for (const y of [0, dh]) for (const z of [WALL, FRONT]) b.expandByPoint(at(x, y, z).applyMatrix4(look)); const c = sun.shadow.camera; c.left = b.min.x - 0.2; c.right = b.max.x + 0.2; c.bottom = b.min.y - 0.2; c.top = b.max.y + 0.2; c.near = 1; c.far = 62; c.updateProjectionMatrix(); } }

// ---------- for the shelf (shelf.js) ----------
export function lend(lv) { fresh(lv); goals = []; kit.goals.visible = false; kit.lent = true; } // the live pot stands in for another level's pot; build() takes it back
export const kit = { T, R, cam, scene, canvas, room, pot, plant, gobo, sun, uni, texts, tiles, at, toScreen, mesh, std, sheet, tw, go, val, pose: null, set: pose, F, S0, D, WALL, FRONT, POT_R, POT_H, COBALT, WHITE, tws: [], gold: false, lent: false, goals: null, get level() { return level; }, get K() { return K; }, get ox() { return ox; }, get dw() { return dw; }, get dh() { return dh; }, get counter() { return shelf; } };
