// The room, the pot, the goals and the plant. The room, pot and goals are built once per window size.
// The plant is three instanced meshes (stems, needle tufts, flowers); growth runs in the vertex shader from times stored per instance.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { SPECIES, stemGeo, leafGeo, flowerGeo, sproutGeo } from './species.js';
const E = window.Engine, { key, unkey, toXY } = E;
const V = (x, y, z) => new T.Vector3(x, y, z);
const INK = '#2a1a4a', COBALT = '#2f74ff', PINK = '#ff4a8d', WHITE = '#fff3d9', RED = '#e8264a', DEEP = '#38228f', SEA = '#1740b0', ROSE = '#b0124f', MOSS = '#2b7d14'; // nothing has a dark line: an edge is a deeper shade of the thing's own colour. INK: eyes; COBALT: the brush, SEA its edge; ROSE, MOSS: the edges of a bud; DEEP: round white letters
export const fat = (z) => `400 ${z}px "Lilita One",sans-serif`, txt = (z) => `600 ${z}px Fredoka,sans-serif`; // names and buttons; lines of words
const S0 = 45, D = 42, CAM = 9, WALL = -2.15, FRONT = 2.3, RX = 238; // px per world unit; the world's middle is at RX, and so is the root unless a level moves it (F.rx)
const POT_R = 3.12, POT_H = 4.95, POT_D = 0.6, U = 1.16, ROOT = -4.18; // pot; twig step on it; where the twig starts
const NEEDLES = 40, still = matchMedia('(prefers-reduced-motion: reduce)');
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
const sunDir = V(-0.3, 0.46, 1).normalize(), sun = new T.DirectionalLight('#fff1cf', 1.5); // nearly from the front: short shadows
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 7; sun.shadow.intensity = 0.5;
scene.add(sun, sun.target, new T.HemisphereLight('#ffffff', '#b9c4ff', 2.05));

const room = new T.Group(), pot = new T.Group(), plant = new T.Group(), gobo = new T.Group();
scene.add(room, pot, plant, gobo);
const mesh = (to, geo, mat, cast = true, recv = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; to.add(m); return m; };
// Paint: smooth from light to dark, a deeper shade of its own colour where a shape turns away or looks down, a soft sheen, and one round highlight on shiny things. Every surface uses this one shader.
const ramp = (() => { const n = 128, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 - 1, k = Math.min(1, Math.max(0, (x + 0.3) / 1.2)); d.fill(255 * Math.pow(k, 1.15), i * 4, i * 4 + 4); } const t = new T.DataTexture(d, n, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
const std = (color, { gloss = 0, top = 1, shade = top ? 1 : 0, ...o } = {}) => { const m = new T.MeshToonMaterial({ color, gradientMap: ramp, ...o }), own = { uGloss: { value: gloss }, uTop: { value: top }, uShade: { value: shade } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGloss,uTop,uShade;').replace('#include <opaque_fragment>', `{ float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.),up=inverseTransformDirection(normal,viewMatrix).y,hi=max(0.,dot(normal,vec3(-.33,.50,.80))); vec3 c=outgoingLight,deep=c*c/(max(c.r,max(c.g,c.b))+.03);
 c=mix(c,deep*.55,uShade*.9*(1.-smoothstep(.08,.6,nv))); c=mix(c,deep*.72,uShade*.6*(1.-smoothstep(-.75,.1,up))); c*=1.+uTop*.14*smoothstep(.1,.9,up); c+=(c*.35+.05)*uShade*pow(hi,9.); outgoingLight=mix(c,vec3(1.),uGloss*(.8*smoothstep(.962,.99,hi)+.16*smoothstep(.86,.97,hi))); }
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'paint'; return m; };
const line = (m) => m; // the cartoon version drew a dark line round everything here
const toy = (to, geo, color, o) => mesh(to, geo, std(color, o));
// willReadFrequently: painted by the processor. These pictures are painted once and handed to the graphics card, and waiting for the card to paint them held up the first picture of the shelf by 0.3 s
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); draw(c.getContext('2d', { willReadFrequently: true })); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
function merge(parts) { // [geometry, matrix, colour] -> one geometry
  const P = [], N = [], C = [], I = [], v = V(), nm = new T.Matrix3(); let base = 0;
  for (const [g, m, c] of parts) { const p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
    for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + base); base += p.count; }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); o.setIndex(I); return o; }

// ---------- the plant's shaders ----------
// vE: where a pair of eyes sits (x, y in eye units, z: 1 = there is a face here)
const uni = { uT: { value: 0 }, uR: { value: 1 }, uB: { value: 0 }, uYoung: { value: new T.Color('#8fae3a') }, uOld: { value: new T.Color('#7a4f33') }, uPal: { value: ['#1f7a3c', '#2f9440', '#4fac3c', '#7cc53a', '#a9da44'].map((c) => new T.Color(c)) }, uRing: { value: new T.Color() }, uCore: { value: new T.Color() }, uTh: { value: new T.Vector4() }, uFl: { value: new T.Vector4() }, uTip: { value: 0 }, uWay: { value: 0 }, uAll: { value: 0 }, uNod: { value: 0 }, uEye: { value: 1 }, uGlad: { value: 0 }, uFront: { value: 0 }, uSeed: { value: 1 } };
const HEAD = `uniform float uT,uR,uB; uniform vec3 uYoung,uOld,uPal[5]; varying vec3 vCol,vE; float oW,uFat; attribute vec4 aG;
void fatten(float k){ uFat=clamp(pow(k/length(modelMatrix[2].xyz),.8),1.,1.4); } // on a level that is drawn small, and on the shelf, everything is fatter
float kf(vec4 a){float x=clamp((uT-a.z)/a.w,0.,1.);x=1.-(1.-x)*(1.-x)*(1.-x);return mix(a.x,a.y,x);}
float kb(vec4 a){float x=clamp((uT-a.z)/a.w,0.,1.),y=x-1.;x=a.y>a.x?1.+2.9*y*y*y+1.9*y*y:1.+y*y*y;return max(0.,mix(a.x,a.y,x));}\n`; // kb: a little too far and back
const PK = 'const vec3 pkD=vec3(.79,.012,.10),pk=vec3(1.,.072,.238),pkL=vec3(1.,.33,.52),whD=vec3(.60,.62,.95),wh=vec3(1.,.97,.9);\n';
const STEM = HEAD + PK + `uniform vec3 uRing; uniform float uWay,uNod,uSeed; attribute vec2 aH; attribute vec3 aA,aB,aM,aE; attribute vec4 aRad,aAge,aX,aU,aW;
float bw(float y){return .34*pow(max(0.,sin(3.1416*pow(clamp(y,0.,1.),.7))),.72);}
void shape(out vec3 P,out vec3 N){ fatten(.8); vE=vec3(0.); bool bud=position.y>1.5; float g=kf(aG),t=bud?g:position.y*g,L=length(aB-aA),t2=t*t,t3=t2*t; vec3 m0=aM*L,m1=aE*L;
 vec3 c=(2.*t3-3.*t2+1.)*aA+(t3-2.*t2+t)*m0+(3.*t2-2.*t3)*aB+(t3-t2)*m1;
 vec3 d=normalize((6.*t2-6.*t)*aA+(3.*t2-4.*t+1.)*m0+(6.*t-6.*t2)*aB+(3.*t2-2.*t)*m1),s=normalize(cross(d,vec3(0.,0.,1.))),u=cross(s,d),o=s*position.x+u*position.z;
 if(bud){ float y=position.y-2.,sw=smoothstep(0.,1.,(uT-aW.z)/aW.w),z=step(.002,g)*kb(aU)*(1.-smoothstep(0.,1.,(uT-aW.x)/aW.y))*(1.+.3*sw)*mix(1.,uFat,.7),R=bw(y)*(1.+.12*sw);
  vec3 q=(d*(y-.05)*.82+o*R)*z; N=normalize(o*.82-d*(bw(y+.04)-bw(y-.04))*12.5+d*.001);
  if(aA.y<-.2){ float cn=cos(uNod),sn=sin(uNod); q=vec3(q.x*cn-q.y*sn,q.x*sn+q.y*cn,q.z)*(1.+.3*abs(uNod))*uSeed; N=vec3(N.x*cn-N.y*sn,N.x*sn+N.y*cn,N.z); } P=c+q; oW=min(1.,z*1.5); // only the bud in the soil starts below it: it can shake its head
  bool w=mod(floor(aX.x*.5),2.)>.5; vCol=mix(w?whD:pkD,w?wh:pk,smoothstep(.1,.5,y)); vCol=mix(uYoung,vCol,step(.2+.07*cos(3.*atan(position.z,position.x)+1.57),y)); vE=vec3(position.x*R/.075,(y-.44)*.82/.075,position.z>.1&&y>.2&&y<.7?1.:0.); return; }
 vec2 x=clamp((uR-aX.zw)/(1.-aX.zw),0.,1.),rr=mix(aRad.xy,aRad.zw,x); float r=mix(rr.x,rr.y,t)*uFat;
 float f=max(0.,1.-t/.7); r*=1.+mod(aX.x,2.)*.4*f*f; oW=step(.002,g);
 r*=.35+.65*min(1.,g*1.3); r*=mix(1.,sqrt(max(0.,1.-pow(position.y,8.))),1.-smoothstep(.96,1.,g)); if(aX.x>3.5) r*=sqrt(max(0.,1.-pow(position.y,14.))); r*=1.+aX.y*1.1*smoothstep(.45,.85,position.y); r*=step(.002,g);
 float li=clamp(((uT-aH.x)/abs(aH.y)-t)*4.,0.,1.)*(1.-smoothstep(uWay-.3,uWay,uT)); r=mix(r,aH.y<0.?max(r*1.1,.08):max(r*1.4,.12),li);
 c-=d*r*.6*(1.-step(.001,position.y)); P=c+o*r; P.z+=.5*li; N=normalize(o); // a lit stem comes in front of its leaves; a stem starts a little inside the one before, so no slit opens at a bend
 vec2 ag=mix(aAge.xy,aAge.zw,x); vCol=mix(uYoung,uOld,smoothstep(.22,.62,mix(ag.x,ag.y,t))); vCol=mix(vCol,uRing,smoothstep(1.03,1.15,length(position.xz))); vCol=mix(vCol,aH.y<0.?vec3(.52,.78,1.1):vec3(.02,.42,1.25),li); }\n`;
const TUFT = HEAD + `uniform float uAll,uFront; attribute vec3 aC,aN; attribute vec4 aS,aQ; attribute float aV;
void shape(out vec3 P,out vec3 N){ fatten(.72); vE=vec3(0.); float g=kb(aG),w=clamp((uR-aS.w)/(1.-aS.w),0.,1.); oW=min(1.,g*1.2)*step(.01,g); vec3 a=normalize(cross(aN,vec3(.31,.2,.93))),b=cross(a,aN); float c=cos(aS.y),s=sin(aS.y);
 vec3 p=position; p.xz*=mix(.4,1.,min(1.,g)); p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); vec3 n=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);
 float r=mix(aQ.x,aQ.y,w)*uFat; vec3 off=uAll>.5?normalize(a*p.x+b*p.z+a*1e-4)*min(1.,length(p.xz)*6.)*r*.7*g:aN*(r*.7+.02);
 P=aC+off+(a*p.x+aN*p.y+b*p.z)*aS.x*g*uFat; P.z+=uFront*g; N=a*n.x+aN*n.y+b*n.z;
 float k=clamp((1.-mix(aQ.z,aQ.w,w))*2.6+aS.z*1.1-.2,0.,4.); int i=int(min(k,3.)); vCol=mix(uPal[i],uPal[i+1],k-float(i))*(1.+aV); }\n`;
const FLOWER = HEAD + PK + `uniform vec3 uCore; uniform vec4 uTh,uFl; uniform float uTip; attribute vec4 aP,aK,aF;
void shape(out vec3 P,out vec3 N){ fatten(.72); vE=vec3(0.); float g=kb(aG),b=clamp(uB*1.6-aF.x*.6,0.,1.); b=b*b*(3.-2.*b); b+=.35*sin(b*3.1416)*b; float t=aK.x; oW=min(1.,g*1.2)*step(.01,g);
 float th=mix(mix(.28*(1.-t),uTh.x-t*uTh.y,min(g,1.)),uTh.z-t*uTh.w,b),c=cos(th),s=sin(th),az=aK.y+(aF.z<0.?3.1416:0.),cy=cos(az),sy=sin(az);
 vec3 p=position*aK.w; p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); p=vec3(p.x*cy+p.z*sy,p.y+uFl.w+t*uFl.x,p.z*cy-p.x*sy);
 vec3 n=vec3(normal.x,normal.y*c-normal.z*s,normal.y*s+normal.z*c); n=vec3(n.x*cy+n.z*sy,n.y,n.z*cy-n.x*sy);
 float ct=cos(uTip),st=sin(uTip); vec3 e=vec3(0.,uFl.z*ct,0.); p=vec3(p.x,p.y*ct-p.z*st,p.y*st+p.z*ct); n=vec3(n.x,n.y*ct-n.z*st,n.y*st+n.z*ct);
 float turn=aP.w+aF.w*(aK.z>2.5?smoothstep(-.45,.05,p.y):1.),cz=cos(turn),sz=sin(turn),q=1.05*g*abs(aF.z)*uFat; p*=q; // aF.w: the head nods away from a drop, its stalk stays on the stem
 P=aP.xyz+vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,p.z); N=vec3(n.x*cz-n.y*sz,n.x*sz+n.y*cz,n.z);
 bool w=aF.y>.5; vCol=aK.z>2.5?uYoung:aK.z>1.5?uCore:aK.z<.5?mix(w?whD:pkD,w?wh:pk,aK.z*2.):mix(w?wh:pk,w?vec3(1.):pkL,aK.z*2.-1.);
 if(uFl.y>0.&&t>.99&&aK.w<1.5){ vec3 h=vec3(-e.y*sz,e.y*cz,0.)*q; vE=vec3((P.xy-aP.xy-h.xy)/(uFl.y*q),N.z>.25?1.:0.); } }\n`;
const EYES = `uniform float uEye,uGlad; float eyes(vec2 e){ float x=abs(e.x)-1.35,k=length(vec2(x/.62,e.y/.86)),aa=fwidth(e.x)*1.2+.02; // round, a thin line when shut, a happy arc after a win
 float open=1.-smoothstep(1.-aa,1.+aa,k),shut=(1.-smoothstep(.2,.2+aa,abs(e.y+.25-.5*x*x)))*(1.-smoothstep(.8,.8+aa,abs(x))),glad=(1.-smoothstep(.24,.24+aa,abs(e.y-.5+.9*x*x)))*(1.-smoothstep(.85,.85+aa,abs(x)));
 return mix(mix(shut,open,step(.5,uEye)),glad,step(.5,uGlad)); }\n`;
function wire(mat, head, depth) {
  const was = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => { if (!depth) was(s); Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 gP,gN; shape(gP,gN); vec3 transformed=gP;');
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 gP,gN; shape(gP,gN); vec3 objectNormal=gN;').replace('#include <begin_vertex>', 'vec3 transformed=gP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol,vE;\n' + EYES).replace('#include <color_fragment>', 'diffuseColor.rgb*=vCol;')
        .replace('#include <opaque_fragment>', `if(vE.z>.5){ float k=eyes(vE.xy); outgoingLight=mix(outgoingLight,vec3(.024,.008,.037),k); if(uEye>.5&&uGlad<.5) outgoingLight=mix(outgoingLight,vec3(1.),1.-smoothstep(.2,.32,length(vec2(abs(vE.x)-1.35+.18*sign(vE.x),vE.y-.32)))); }\n#include <opaque_fragment>`); } };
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
const stems = flock({ aA: 3, aB: 3, aM: 3, aE: 3, aRad: 4, aAge: 4, aX: 4, aU: 4, aW: 4, aG: 4, aH: 2 }, 300, STEM, std('#fff', { top: 0.5, gloss: 0.3 })), tufts = flock({ aC: 3, aN: 3, aS: 4, aQ: 4, aG: 4 }, 900, TUFT, std('#fff', { gloss: 0.5 })), flowers = flock({ aP: 4, aF: 4, aG: 4 }, 60, FLOWER, std('#fff', { gloss: 0.45 }));
let SP = SPECIES.larch;
const TRIS = 85000; // the most the plant may draw in one pass; leaves are thinned out before that, stems and flowers never
function species(id) { // another plant: its colours and shapes; the old shapes leave the graphics card
  SP = SPECIES[id] || SPECIES.larch; uni.uYoung.value.set(SP.young); uni.uOld.value.set(SP.old); uni.uRing.value.set(SP.ring); uni.uCore.value.set(SP.core); uni.uTh.value.set(...SP.th); uni.uFl.value.set(...SP.fl); uni.uTip.value = SP.tip; uni.uFront.value = SP.front; uni.uAll.value = SP.put === 'whorl' ? 1 : 0; SP.pal.forEach((c, i) => uni.uPal.value[i].set(c));
  stems.dress(stemGeo(SP)); tufts.dress(leafGeo(SP)); flowers.dress(flowerGeo(SP)); }
function lod(f) { thin = f; } let thin = 1; // thin: the share of the leaves that is drawn, from the quality step

// ---------- the plant's data ----------
const pos = (q, r) => { const [x, y] = toXY(q, r); return V(x + Math.sin(q * 2.1 + r * 1.7) * 0.045, y, q ? 0.36 * Math.sin(q * 1.35 + r * 0.55) : 0); }; // fixed per lattice point, so a stem that stays never moves
const dirOf = (d) => V(Math.sin(d * Math.PI / 3), Math.cos(d * Math.PI / 3), 0);
const wide = (w) => SP.wide[0] + SP.wide[1] * Math.sqrt(Math.max(0, w - 0.6));
let watch = [[0, 0, 0.2]], limbs = new Map(), blooms = new Map(), thick = tw(1), goals = [];
const gv = (o, t) => val(o, t), arr = (o) => [o.a, o.b, o.t, o.d];
// The bud on a stem's tip: u brings it to its size, w = [when it goes, how fast, when it swells, how fast]. Same sums as the shader.
const NEVER = 1e6, DARK = [NEVER, 1], ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const budSize = (l, t) => val(l.u, t) * (1 - ease((t - l.w[0]) / l.w[1])) * (1 + 0.4 * ease((t - l.w[2]) / l.w[3]));
function setBud(l, t, size, start, d, out = NEVER, outD = 0.1, beat = 0, small = 0) { const a = Math.max(budSize(l, t), small); l.u = { a, b: size, t: start, d: Math.max(0.001, d) }; l.w = [out, outD, beat ? out - beat : NEVER, beat || 1]; poke(out < NEVER ? out + outD : start + d); }
let winkAt = -99, napTill = 0, squashAt = -99, squashBy = 0, idleT = 0; // a blink; until when the buds of a level just opened sleep; the pot's squash
const seed0 = { s: { q: 0, r: 0, dir: 0, day: 0 }, A: V(0, -0.4, 0), B: V(0, 0.04, 0), M: V(0, 1, 0), E: V(0, 1, 0), g: tw(1), tufts: [], u: tw(0), w: [NEVER, 1, NEVER, 1], rr: [0.04, 0.04], rs: [0.04, 0.04], ar: [0, 0], as: [0, 0], s0: 0, s1: 0 }; // the bud in the soil that everything grows from
// Day 0: the bud in the soil sits between its two first leaves, all of it as big as the goals beside it allow, so the board isn't bare before the first stem.
const sprout = (() => { const o = sproutGeo(), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.N, 3)); g.setIndex(o.I); const m = mesh(plant, g, std('#5fd035', { gloss: 0.5 })); m.visible = false; return m; })();
function seedSize() { const near = Math.min(9, ...['drops', 'nests', 'stones', 'blooms'].flatMap((k) => (level[k] || []).map((p) => toXY(...p)).filter(([, y]) => y < 1.6).map(([x, y]) => Math.hypot(x, Math.max(0, y - 0.6)) - (k === 'drops' ? 0.4 : 0.55)))); return Math.max(1, Math.min(1.6, near / 0.5)); }
function poseSprout(t) { const k = budSize(seed0, t) * (seed0.g.b ? 1 : val(seed0.g, t)) * uni.uSeed.value; sprout.visible = k > 0.02; if (!sprout.visible) return; sprout.scale.setScalar(k); sprout.position.set(0, 0.02, 0.1); sprout.rotation.z = uni.uNod.value * 0.3; }
export const grown = () => { const t = now(); let n = 0; for (const l of limbs.values()) if (!l.bump && gv(l.g, t) > 0.9) n++; return n; };
export const standing = () => { let n = 0; for (const l of limbs.values()) if (!l.bump && l.g.b) n++; return n; };

const A0 = (l) => Math.max(0, l.A.y);
// ---------- crumbs: a stem that is pushed into the soil throws a few ----------
const CR = 6, PUFFS = 8, LIFE = 1.05, crumbs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), std('#8a4a2a'), CR * PUFFS), cM = new T.Object3D(); crumbs.count = 0; crumbs.frustumCulled = false; crumbs.castShadow = true; plant.add(crumbs);
let puffing = [];
// Droplets when a drop fills, petals when the flowers open. Few, small, gone in a moment, and never with reduced motion.
const flecks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), std('#fff'), 72); flecks.count = 0; flecks.visible = false; flecks.frustumCulled = false; plant.add(flecks); const FC = { gold: new T.Color('#ffc928'), sky: new T.Color('#59d0ff'), drop: new T.Color('#3d9bff'), A: new T.Color('#ff7fab'), B: new T.Color('#fffaf0') }; for (let i = 0; i < 72; i++) flecks.setColorAt(i, FC.A);
let bits = []; const throwBits = (list) => { bits = bits.concat(list).slice(-72); for (const b of list) poke(b.t + b.life + 0.03); };
const splash = (g, at) => { rnd(hash(g.x * 9 | 0, g.y * 9 | 0)); throwBits(Array.from({ length: 6 }, (_, i) => ({ t: at, life: 0.62, x: g.x + (i - 2.5) * 0.08, y: g.y + 0.35, z: 0.5, vx: (i - 2.5) * 0.75, vy: 2.0 + rnd() * 1.1, g: 5.2, r: 0.075 + rnd() * 0.045, c: 'drop' }))); };
const petals = (at) => { const all = [...blooms.values()].filter((f) => f.g.b), n = Math.min(3, Math.floor(30 / (all.length || 1)) || 1); rnd(5); throwBits(all.slice(0, 30).flatMap((f) => Array.from({ length: n }, () => ({ t: at + 0.15 + rnd() * 0.5, life: 1.9 + rnd() * 0.4, x: f.p.x, y: f.p.y + 0.3, z: 1.1, vx: (rnd() - 0.5) * 1.5, vy: 1.3 + rnd() * 0.8, g: 0.95, r: 0.12 + rnd() * 0.04, c: [f.b.c === 'B' ? 'B' : 'A', 'gold', 'sky'][rnd() * 3 | 0], spin: rnd() * 6 })))); };
function poseBits(t) { if (!bits.length && !flecks.count) return; bits = bits.filter((b) => t < b.t + b.life); let n = 0;
  for (const b of bits) { const a = t - b.t; if (a < 0) continue; const petal = b.spin !== undefined; cM.position.set(b.x + b.vx * (petal ? 0.7 * (1 - Math.exp(-a * 2.2)) : a) + (petal ? 0.12 * Math.sin(a * 5 + b.spin) : 0), b.y + (petal ? b.vy * 0.6 * (1 - Math.exp(-a * 3)) - b.g * a * a * 0.55 : b.vy * a - b.g * a * a), b.z); cM.rotation.set(petal ? 0.9 * Math.sin(a * 4 + b.spin) : 0, 0, petal ? b.spin + a * 2.4 : 0); const k = b.r * Math.min(1, a * 14, (b.life - a) * 4); cM.scale.set(k, petal ? k * 1.5 : k, petal ? k * 0.35 : k); cM.updateMatrix(); flecks.setMatrixAt(n, cM.matrix); flecks.setColorAt(n++, FC[b.c]); }
  flecks.count = n; flecks.visible = n > 0; flecks.instanceMatrix.needsUpdate = flecks.instanceColor.needsUpdate = true; }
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
  if (!bump) { if (!SP.sparse || root || hash(s.q, s.r, s.dir) % 5 < SP.sparse) leaves(l, root); }
  return l; }

function leaves(l, root) { // where this plant's leaves sit on a stem, and which way their upper side looks
  const ends = [key(l.s.q, l.s.r), key(...E.stemEnd([l.s.q, l.s.r, l.s.dir]))], turn = hash(l.s.q, l.s.r, l.s.dir) % 7, F = V(0, 1, 0), put = (t, n, k, z) => { const a = n.clone().cross(LEAN).normalize(), b = a.clone().cross(n); l.tufts.push({ t, c: curve(l, t), n, k, spin: Math.atan2(F.dot(a), F.dot(b)), z, old: rnd() < SP.bare, g: tw(0) }); };
  F.z = SP.face; SP.at.forEach((t, i) => { const j = t + (rnd() - 0.5) * 0.06, k = 0.92 + rnd() * 0.16; if (root && t < SP.from) return; const c = curve(l, j), d = curve(l, j + 0.01).sub(c).normalize(), sd = d.clone().cross(V(0, 0, 1)).normalize(), u = sd.clone().cross(d);
    if (SP.up && Math.abs(d.x) > 0.5) { if (i) return; const c2 = curve(l, 0.45), bird = keepOff.some((p) => p[2] === 0.62 && Math.hypot(p[0] - c2.x, p[1] + 0.4 - c2.y) < 1.1) || keepOff.some((p) => p[3] && !ends.includes(p[3]) && Math.hypot(p[0] - c2.x, p[1] + 0.55 - c2.y) < 1.05); return put(0.45, curve(l, 0.46).sub(c2).normalize().multiplyScalar(0.3).add(V(0, 1, 0)).normalize(), k * (bird ? 0.62 : 1.16), rnd()); } // a side branch carries one wide skirt, not a row of ribs; a smaller one beside a bird, so its face stays clear, and over a drop it doesn't fill
    if (SP.put === 'whorl' && !SP.up && keepOff.some((p) => p[2] === 0.52 && Math.hypot(p[0] - c.x, p[1] - c.y) < 1.2)) return put(j, d, k * 0.6, rnd()); /* short needles beside a drop, so it stays whole */ if (SP.put === 'whorl') return put(j, SP.up ? d.multiplyScalar(0.3).add(V(0, 1, 0)).normalize() : d, k, rnd());
    const out = (an, k2) => put(j, sd.clone().multiplyScalar(Math.cos(an)).addScaledVector(u, Math.sin(an)).multiplyScalar(Math.sin(SP.lean)).addScaledVector(d, Math.cos(SP.lean)).normalize(), k2, rnd()), free = (an) => [0.35, 0.85].every((f) => { const w = Math.cos(an) * Math.sin(SP.lean), m = Math.cos(SP.lean), x = c.x + (sd.x * w + d.x * m) * SP.size * f, y = c.y + (sd.y * w + d.y * m) * SP.size * f; return !keepOff.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] + (p[3] ? SP.spread : 0) && !(p[3] && ends.includes(p[3]))); });
    if (SP.put === 'pair') { const an = (i + turn) % 2 ? 0.35 : -0.35; if (free(an)) out(an, k); if (free(Math.PI + an)) out(Math.PI + an, k * 0.96); return; }
    const an = (i + turn) % 2 * Math.PI + (rnd() - 0.5) * 1.1 + ((i + turn) % 4 > 1 ? 0.5 : -0.4); if (free(an)) out(an, k); else if (free(an + Math.PI)) out(an + Math.PI, k); }); }
let keepOff = []; // the middle of every drop, nest and ring: no leaf grows over them. With a joint as the fourth value: the place of an empty drop, only for stems that don't reach it
const LEAN = V(0.31, 0.2, 0.93); // the same helper direction as in the leaf shader

// Show this plant. mode: 'live' (regrow from what is on screen), 'show' (slow, from t0, step seconds a day), 'now' (at most 0.2 s).
export function setPlant({ segs, buds, blocked = [], days, waits = {} }, mode = 'live', t0 = 0, step = 0.75) {
  endWay(); const t = now(), want = new Map(); bits = bits.filter((b) => b.t <= t); const day = { '0,0': 0 }, into = { '0,0': 0 }, first = {}, kids = {}, W = {};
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
    const st = hit ? landed[g.k] || t : t + 0.1; go(g.v, hit ? 1 : 0, st, mode === 'now' ? 0.2 : g.t === 'nest' ? 0.7 : 0.55, false); if (showing) g.v.a = 0; g.hitAt = hit && mode !== 'now' ? st : -99; if (hit) { poke(st + 2.2); if (g.t === 'drop') { fire(st + 0.12, 'glass', g); if (!still.matches) splash(g, st + 0.1); } } }
  { const seen = fresh.filter(([id, s]) => !s.bump && limbs.get(id)).map(([id]) => [born[id] + 0.1, limbs.get(id).B.x, limbs.get(id).B.y]).sort((a, b) => a[0] - b[0]), high = segs.length ? null : [t, 0, 0.2]; if (seen.length || high) watch = seen.length ? seen : [high]; }
  write(); return Math.max(last, ...[...blooms.values()].map((f) => f.g.t + f.g.d)) + 0.02; }

const dropAt = (k) => goals.some((g) => g.t === 'drop' && g.k === k), NEAR = 0.8, HEAD_UP = 0.42, NEST_Z = 0.3; // NEAR: how close a flower's head may come to the middle of a nest, in steps; HEAD_UP: how far the head is from its node; nests stand a little forward
export const shy = () => { const all = [...blooms.values()].filter((f) => f.g.b && f.gap !== undefined); return { turned: all.filter((f) => f.shy).length, small: all.filter((f) => f.small < 1).length, nearest: Math.min(9, ...all.filter((f) => f.small === 1).map((f) => f.gap)), was: Math.min(9, ...all.map((f) => f.was)) }; }; // how the flowers keep off the nests: nearest head to a nest's middle now, and where it would have been
function write() { // fill the instance buffers from the data; this is the whole cost of an edit
  const many = limbs.size > 90, crowd = blooms.size > 40, from = new Set([...limbs.values()].filter((l) => l.g.b).map((l) => key(l.s.q, l.s.r))); let all = 0, k = 0; for (const l of limbs.values()) all += l.tufts.length;
  const left = TRIS - (limbs.size + 1) * stems.tris(many) - blooms.size * flowers.tris(crowd), keep = Math.min(thin, Math.max(0.12, left / (all * tufts.tris() || 1))); // too much for a phone: fewer leaves, evenly
  stems.start(limbs.size + 1, many); tufts.start(all); flowers.start(blooms.size, crowd);
  for (const l of [seed0, ...limbs.values()]) { const s = l.s, root = l !== seed0 && !s.q && !s.r;
    stems.put({ aA: l.A.toArray(), aB: l.B.toArray(), aM: l.M.toArray(), aE: l.E.toArray(), aRad: [l.rr[0], l.rs[0], l.rr[1], l.rs[1]], aAge: [l.ar[0], l.as[0], l.ar[1], l.as[1]], aX: [(root ? 1 : 0) + (l.white ? 2 : 0) + (l !== seed0 && !l.bump && !from.has(key(...E.stemEnd([s.q, s.r, s.dir]))) ? 4 : 0), l.bump && !l.soil ? 1 : 0, l.s0, l.s1], aU: arr(l.u), aW: l.w, aG: arr(l.g), aH: l.way || DARK }); }
  const nestAt = goals.filter((g) => g.t === 'nest').map((g) => [g.x, g.y + 0.08]), faces = [];
  const seen = new Set(), ringAt = new Set((level.blooms || []).map((p) => key(...p)));
  for (const f of blooms.values()) { const spot = key(f.b.q, f.b.r); if (SP.flat && f.g.b) { const same = spot + f.b.c; if (seen.has(same)) continue; seen.add(same); }
    const turn = SP.hang ? 0 : -f.b.h * Math.PI / 3 * 0.8, wet = !SP.hang && dropAt(key(f.b.q, f.b.r)), x = f.b.h > 3 ? f.b.h - 6 : f.b.h, side = x ? Math.sign(x) : f.p.x < -0.1 ? -1 : 1, lie = wet ? -side * Math.max(SP.nod, Math.abs(x) * 0.84) : 0, off = wet ? SP.aside : 0; // beside a drop the flower turns outward and a little down
    let t2 = wet && x ? -x * Math.PI / 3 * 0.8 : turn, small = 1, back = 0;
    if (nestAt.length && !wet) { // a flower's head never lies on a nest: it turns away, and where two nests leave no room it stays small, behind them
      const gap = (th) => { const hx = SP.hang ? f.p.x : f.p.x - Math.sin(th) * HEAD_UP, hy = SP.hang ? f.p.y - HEAD_UP : f.p.y + Math.cos(th) * HEAD_UP; let d = 9, n = null; for (const p of nestAt) { const e = Math.hypot(hx - p[0], hy - p[1]); if (e < d) { d = e; n = p; } } return [d, n]; }, [d0, n] = gap(t2);
      if (d0 < NEAR) { back = 1; f.shy = true; if (!SP.hang) { const away = Math.atan2(n[0] - f.p.x, f.p.y - n[1]), d = Math.atan2(Math.sin(away - t2), Math.cos(away - t2)); for (const k of [0.3, 0.55, 0.8]) { const th = t2 + Math.max(-1.75, Math.min(1.75, d)) * k; if (gap(th)[0] >= NEAR || k === 0.8) { t2 = th; break; } } } if (gap(t2)[0] < NEAR) small = 0.66; } else f.shy = false; f.gap = gap(t2)[0]; f.was = d0; f.small = small; { const hx = SP.hang ? f.p.x : f.p.x - Math.sin(t2) * HEAD_UP, hy = SP.hang ? f.p.y - HEAD_UP : f.p.y + Math.cos(t2) * HEAD_UP; if (nestAt.some((p) => Math.hypot(hx - p[0], hy - p[1] - 0.42) < 1.05)) back = 1; } /* nor before a bird's face */ }
    if (back) faces.push(SP.hang ? [f.p.x, f.p.y - HEAD_UP] : [f.p.x - Math.sin(t2) * HEAD_UP, f.p.y + Math.cos(t2) * HEAD_UP]);
    const dz = back ? 0.14 - f.p.z : wet ? 0.3 : ringAt.has(spot) ? (SP.flat ? 0.3 : 0.2) : /* a gold ring lies over its flower, never under it */ SP.flat && f.b.c === 'B' ? 0.56 : 0.66, sc = plant.scale.x, kx = (F.cx - plant.position.x - f.p.x * sc) * dz / D, ky = (CAM - plant.position.y - f.p.y * sc) * dz / D; // it stands before the leaves, but on the screen still on its stem
    flowers.put({ aP: [f.p.x + kx + side * off, f.p.y + ky + (f.b.q || f.b.r ? 0 : 0.05) - off * 0.6, f.p.z + dz, t2], aF: [f.z, f.b.c === 'B' ? 1 : 0, (SP.hang && (f.b.h > 3 || (!(f.b.h % 3) && f.z < 0.5)) ? -SP.bloom : SP.bloom) * small, wet ? lie - t2 : 0], aG: arr(f.g) }); }
  for (const l of [seed0, ...limbs.values()]) { const ex = l.E.x - l.A.x, ey = l.E.y - l.A.y, el = 0.3 / (Math.hypot(ex, ey) || 1), dx = ex * el, dy = ey * el; // leaves lean on along their stem
    for (const f of l.tufts) { const m = (p, q) => p + (q - p) * f.t, a = m(l.ar[1], l.as[1]); if (f.old && l.bare) continue; if (faces.some((h) => Math.hypot(f.c.x + f.n.x * 0.2 + dx - h[0], f.c.y + f.n.y * 0.2 + dy - h[1]) < 0.5)) continue; /* no leaf over a face that stands back */ k += keep; if (k < 1) continue; k -= 1;
      tufts.put({ aC: f.c.toArray(), aN: f.n.toArray(), aS: [SP.size * (0.86 + 0.18 * Math.min(1, a * 1.6)) * f.k, f.spin, f.z, m(l.s0, l.s1)], aQ: [m(l.rr[0], l.rs[0]), m(l.rr[1], l.rs[1]), m(l.ar[0], l.as[0]), a], aG: arr(f.g) }); } }
  stems.end(); tufts.end(); flowers.end(); }

// ---------- layout: design pixels, 390 wide ----------
let F = {}, level, K = 1, ox = 0, dw = 390, dh = 844;
const at = (px, py, z) => { const x = (px - RX) / S0, y = (F.ry - py) / S0, k = (D - z) / D; return V(F.cx + (x - F.cx) * k, CAM + (y - CAM) * k, z); };
const toScreen = (v) => { const k = D / (D - v.z); return [((F.cx + (v.x - F.cx) * k) * S0 + RX + ox) * K, (F.ry - (CAM + (v.y - CAM) * k) * S0) * K]; };
function inset(side) { const d = document.createElement('div'); d.style.cssText = `position:fixed;height:env(safe-area-inset-${side},0px)`; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; }
function measure() {
  const w = innerWidth, h = innerHeight; K = w / h > 0.75 ? h / 800 : Math.min(w / 390, h / 690); dw = w / K; dh = h / K; ox = (dw - 390) / 2;
  const it = inset('top') / K, ib = inset('bottom') / K, small = Math.min(1, Math.max(0, (dh - it - ib - 690) / 150));
  F.ib = ib; F.low = small < 0.5; F.top = it + (F.low ? -12 : 0); F.bh = F.low ? 42 : 54; F.bar = F.top + 26 + F.bh; // bh: the cream boxes in the bar, bar: where the bar ends. A short phone has a lower bar, a smaller pot and a lower tools row, so a tall plant keeps its size
  // The front of the counter has two rows: play and the days below, Undo, Clear, Hint and the count above. A low, wide window has one row: there the upper one stands left of play.
  F.bw = K < 0.6 ? 80 : 66; F.cs = K < 0.6 ? Math.min(26, 14 / K) : 22; const cw = F.cs * 6.2, end = 38 - Math.max(23, 22 / K) - 14, pitch = Math.max(74, 44 / K + 4), x1st = end - cw - 10 - F.bw / 2; F.one = K < 0.6 || (ox > 60 && x1st - 2 * pitch - F.bw / 2 - 8 > -ox);
  F.bt = F.one ? Math.min(58, Math.max(44, 38 / K)) : Math.max((F.low ? 44 : 47) + 5 * small, 38 / K); F.dt = F.one ? Math.max(46, F.bt) : 42 + 4 * small; F.pot = F.one ? 0.92 + 0.08 * small : 0.82 + 0.125 * small; F.tiles = dh - ib - (F.one ? 50 : 8 + 9 * small + F.dt / 2);
  F.upper = F.one ? F.tiles : F.tiles - Math.max(48 + 2 * small, (Math.max(44 / K, F.dt + 6) + Math.max(44 / K, F.bt + 6)) / 2 + 0.5); F.end = F.tiles; if (!F.one) F.bw = words.hint ? 66 : 82;
  F.bx = F.one ? { hint: x1st - 2 * pitch, undo: x1st - pitch, clear: x1st } : Object.fromEntries((words.hint ? ['shelf', 'undo', 'clear', 'hint', 'sound'] : ['shelf', 'undo', 'clear', 'sound']).map((id, i, l) => [id, 14 + F.bw / 2 + i * (362 - F.bw) / (l.length - 1)])); if (F.one) { const far = Math.min(ox - 34, 46); F.bx.shelf = -far + 4; F.bx.sound = 390 + far - 2; } // with the tools; on a wide window at the two ends of the bar
  F.shelf = F.one ? dh - ib - 118 - 9 * small : F.upper - F.bt / 2 - 4 - 4 * small - (CAM + POT_H * F.pot) * (D / (D - FRONT) - 1) * S0; // the last part: how far below the pot's foot the counter's front edge shows
  F.ry = F.shelf - POT_H * F.pot * S0; F.cx = ((dw / 2 - ox) - RX) / S0;
  const pts = []; for (const k of ['drops', 'stones', 'nests', 'blooms']) for (const p of level[k] || []) pts.push([...toXY(...p), k === 'drops' ? 1.48 : k === 'nests' ? 0.95 : 0.6]);
  const g = E.grow(level, level.solution); for (const s of g.segs) pts.push([...toXY(...E.stemEnd([s.q, s.r, s.dir])), 0.7]);
  for (const [q, r] of level.blooms || []) { const [x, y] = toXY(q, r); pts.push([x + Math.sign(x) * 0.16, y, 0.6]); } /* a ring is wider than a flower: it keeps off the board's rim */ const x0 = Math.min(-0.4, ...pts.map((p) => p[0])), x1 = Math.max(0.4, ...pts.map((p) => p[0])), top = Math.max(3, ...pts.map((p) => p[1] + p[2])), head = F.bar + (F.low ? 20 : 24);
  F.ls = small < 0.5 ? 17 : 18; F.lh = F.ls + 2; F.line = F.bar + (F.low ? 18 : 22); // the words stand on the board, under the bar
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
  const ways = [300, 262, 228, 200, 172, 146].map((w) => { const rows = (mine ? [mine.rows] : words.won).map((p) => rowsOf(p, w)); return { w, sets: rows.map((r) => rowBoxes(r, true).map(([a, b, c, d]) => [a, b, c, d + 8])), foot: F.line + 21 + (Math.max(...rows.map((r) => r.length)) - 1) * F.lh + F.ls * 0.3 + 5 }; });
  let S = Math.min(60, (wy - F.bar - 45) / top, 372 / (x1 - x0 + 2 * SIDE)), hit; const inside = () => wx(S) + S * (x0 - SIDE) >= 4 - ox && wx(S) + S * (x1 + SIDE) <= 386 + ox;
  for (; S > WMIN; S *= 0.98) { if (!inside()) continue; const b = blocks([wx(S), wy, S]); if ((hit = ways.find((o) => wy - S * tall >= o.foot && !o.sets.some((r) => meet(r, b))))) break; }
  F.wS = Math.max(WMIN, S); F.wlw = (hit || ways[0]).w; F.wx = wx(F.wS); F.wtop = wy - F.wS * tall; }
// The words under the name keep clear of the goals: wrap them narrower first, then make the plant's space a little smaller.
let words = { play: [], won: [] }; const pen2 = document.createElement('canvas').getContext('2d');
const long = (s, size = F.ls) => { pen2.font = txt(size); return pen2.measureText(s).width; };
function rowsOf(parts, w) { // each part starts a row; a part that doesn't fit breaks between its sentences, then between words
  const out = []; for (const p of parts) for (const s of long(p) <= w ? [p] : p.match(/[^.]+\.?/g).map((x) => x.trim())) { let row = ''; for (const x of s.split(' ')) { if (row && long(row + ' ' + x) > w) { out.push(row); row = x; } else row = row ? row + ' ' + x : x; } if (row) out.push(row); } return out; }
const blocks = ([x0, y0, S]) => ['drops', 'nests', 'stones', 'blooms'].flatMap((k) => (level[k] || []).map((p) => { const [x, y] = toXY(...p), w = (k === 'drops' ? 0.46 : 0.58) * S + 6, up = k === 'drops' ? 1.48 * S + 9 : k === 'nests' ? 0.95 * S : 0.5 * S; /* a bird is taller than its nest */ return [x0 + x * S - w, y0 - y * S - up, x0 + x * S + w, y0 - y * S + 0.5 * S]; }));
const rowBoxes = (rows, mid) => { const w = Math.max(0, ...rows.map((r) => long(r))), x = mid ? 195 - w / 2 : 31; return rows.map((r, i) => [x - 5, F.line + 21 + i * F.lh - F.ls * 0.95, x + w + 5, F.line + 21 + i * F.lh + F.ls * 0.45]); }; // the words with the dark patch behind them; mid: after a win they stand in the middle
const meet = (a, b) => a.some((p) => b.some((q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]));
const stood = ([x0, y0, S]) => (level.date ? [] : E.grow(level, level.solution).segs.map((s) => toXY(...E.stemEnd([s.q, s.r, s.dir]))).map(([x, y]) => [x0 + (x - 0.45) * S, y0 - (y + 0.75) * S, x0 + (x + 0.45) * S, y0 - (y - 0.4) * S])); // where the plant that solves a level stands; on a daily pot the hints need the room more
function room4(sets, S, view) { const rows = {}, at = (w) => rows[w] || (rows[w] = sets.map((p) => rowBoxes(rowsOf(p, w)))), W = [300, 262, 228, 200, 172, 146]; // the goals never lie under the words; where a narrower column also keeps clear of the plant that solves the level, it is taken
  let best = null, end = 28; for (let i = 0; i <= end; i++) { const k = S * (1 - i * 0.01), v = view(k), b = blocks(v), fit = W.filter((w) => !at(w).some((r) => meet(r, b))); if (!fit.length) continue; if (!best) { best = [k, fit[0]]; end = Math.min(28, i + 7); }
    const grown = stood(v), free = fit.find((w) => !at(w).some((r) => meet(r, grown))); if (free) return [k, free]; } return best || [S * 0.86, 200]; } // up to 7% smaller for that
let shown = []; export const lineClash = (won) => meet(words.two && !won ? [...rowBoxes(shown), [11, F.card - 42, 79, F.card + 42]] : rowBoxes(shown, won), blocks(won ? [F.wx, F.wy, F.wS] : [F.rx, F.ry, F.S]));

// ---------- room ----------
const texts = {}, tiles = {}; let shelf;
const flat = (map, o) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...o }); // drawn as it is: letters and buttons
export const letters = (g, s, size, x, y, fill = '#fff', w = 0.17, ink = DEEP) => { g.font = fat(size); g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = size * w; g.strokeText(s, x, y); g.strokeText(s, x, y + size * 0.075); g.fillStyle = fill; g.fillText(s, x, y); }; // fat letters with an edge in the deep tone of what lies behind, thicker below
export const lettersWide = (s, size) => { pen2.font = fat(size); return pen2.measureText(s).width; };
function decal(id, x, y, w, h, z = WALL + 0.012) { // painted on the wall. x, y: top left
  const q = Math.min(3, Math.max(2, K * (devicePixelRatio || 1))), t = sheet(w * q, h * q, () => {}), k = (D - z) / D / S0, m = mesh(room, new T.PlaneGeometry(w * k, h * k), flat(t), false, false);
  const home = at(x + w / 2, y + h / 2, z); m.position.copy(home);
  return texts[id] = { m, home, box: [x + w / 2, y + h / 2, z], fade: tw(1), shake: -99, draw(f) { const c = t.image, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(q, q); g.fillStyle = g.strokeStyle = INK; g.textBaseline = 'alphabetic'; f(g, w, h); t.needsUpdate = true; poke(now() + 0.05); } }; }
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const COATS = { cream: ['#ffe9bf', '#fffaf0', '#cf9f62', '#5a3fc4'], pink: ['#ff3f86', '#ff86b4', '#b3185a', '#fff', '#9c1150'], gold: ['#ffae0a', '#ffe052', '#c06a00', '#fff', '#a35200'], green: ['#3fbf1c', '#96ec4c', '#1f7f0e', '#fff', '#19680b'], blue: ['#2a8cff', '#7accff', '#1450b0', '#fff', '#12459c'], mute: ['#7f86c4', '#a3a9dc', '#4c5296', '#fff', '#444a8c'], dim: ['#6f5fd0', '#7a6bd8', '#5341ae', '#a99ee8', '#5a48b8'] }; // face, its top, its edge and lip, the letters, the letters' edge
export const pour = (g, y, h, ...c) => { const f = g.createLinearGradient(0, y, 0, y + h); c.forEach((x, i) => f.addColorStop(i / (c.length - 1), x)); return f; };
export function button(g, x, y, w, h, coat) { // a shiny button, thicker below. x, y, w, h: all of it but its shadow
  const [a, b, d] = COATS[coat], r = Math.min(16, h * 0.34), lip = Math.min(5, h * 0.11), f = h - lip; g.save(); if (coat !== 'dim') { g.fillStyle = 'rgba(22,10,80,.3)'; box(g, x - 0.5, y + 1, w + 1, h + 2.2, r + 1); g.fill(); }
  g.fillStyle = d; box(g, x, y, w, h, r); g.fill(); g.fillStyle = pour(g, y, f, b, a, a); box(g, x + 1.7, y + 1.6, w - 3.4, f - 1.6, r - 1.6); g.fill(); g.clip();
  if (coat !== 'dim') { g.fillStyle = pour(g, y, f * 0.52, 'rgba(255,255,255,.62)', 'rgba(255,255,255,.12)'); box(g, x + 4.4, y + 3.6, w - 8.8, f * 0.4, Math.min(r * 0.75, f * 0.2)); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y + f - 2.4, w, 1.6); } g.restore(); }
export const word = (g, s, size, x, y, coat) => { const c = COATS[coat]; g.textAlign = 'center'; if (c[4]) letters(g, s, size, x, y, c[3], coat === 'dim' ? 0 : 0.17, c[4]); else { g.font = fat(size); g.fillStyle = c[3]; g.fillText(s, x, y); } };
const RIM = 5; // room round a button for its dark line
function tile(id, px, py, w, h, coat, draw, Z, out) { // a picture of a button for each state, made when it is first needed
  const k = (D - Z) / D / S0, tall = id === 'card' ? h : h - 5, W = w + 2 * RIM, H = h + 2 * RIM + 2, q = Math.min(4, Math.max(3, 1.4 * K * (devicePixelRatio || 1))), maps = {}, m = mesh(room, new T.PlaneGeometry(W * k, H * k), flat(null), false, false); m.renderOrder = 4;
  const wear = (c) => { m.material.map = maps[c] || (maps[c] = sheet(W * q, H * q, (g) => { g.scale(q, q); button(g, RIM, RIM + (h - tall) * 0.3, w, tall, c); g.save(); g.translate(RIM, RIM + (h - tall) * 0.3); draw(g, w, tall - Math.min(6, tall * 0.12), c); g.restore(); })); }; wear(coat);
  m.addEventListener('gone', () => { for (const c in maps) maps[c].dispose(); });
  const was = tiles[id], t = tiles[id] = { m, px, py, w, h, Z, out, coat, wear, sink: was ? was.sink : tw(0) }; if (was && was.lit !== undefined) mark(id, was.lit, was.dim); return t; }
const say = (s, size) => (g, w, h, c) => word(g, s, size, w / 2, h / 2 + size * 0.36, c);
const tri = (g, w, h, c) => { g.lineJoin = 'round'; for (const [k, l] of [[COATS[c][4], 7], ['#fff', 3]]) { g.strokeStyle = g.fillStyle = k; g.lineWidth = l; g.beginPath(); g.moveTo(w / 2 - 6, h / 2 - 8); g.lineTo(w / 2 + 9, h / 2); g.lineTo(w / 2 - 6, h / 2 + 8); g.closePath(); g.fill(); g.stroke(); } };
// the tools: a white picture with its word under it (beside it where the button is low and wide)
const SIGN = {
  shelf: (g) => { for (const [y, xs] of [[-2, [-5]], [9, [4]]]) { g.beginPath(); g.moveTo(-10.5, y); g.lineTo(10.5, y); g.stroke(); for (const x of xs) { g.beginPath(); g.moveTo(x - 3.6, y - 7.5); g.lineTo(x + 3.6, y - 7.5); g.lineTo(x + 2.4, y - 2.4); g.lineTo(x - 2.4, y - 2.4); g.closePath(); g.stroke(); g.fill(); } } },
  undo: (g) => { g.beginPath(); g.moveTo(-6, 7.5); g.lineTo(2.5, 7.5); g.arc(2.5, 1.7, 5.8, Math.PI / 2, -Math.PI / 2, true); g.lineTo(-6, -4.1); g.stroke(); g.beginPath(); g.moveTo(-4, -9.2); g.lineTo(-10, -4.1); g.lineTo(-4, 1); g.closePath(); g.stroke(); g.fill(); },
  clear: (g) => { g.beginPath(); g.moveTo(-6.5, -3); g.lineTo(-5, 9); g.lineTo(5, 9); g.lineTo(6.5, -3); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.moveTo(-9, -6); g.lineTo(9, -6); g.moveTo(-2.5, -9); g.lineTo(2.5, -9); g.stroke(); },
  hint: (g) => { g.beginPath(); g.arc(0, -3, 6, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-2.6, 5); g.lineTo(2.6, 5); g.moveTo(-1.6, 8.8); g.lineTo(1.6, 8.8); g.stroke(); },
  sound: (g, on) => { g.beginPath(); g.moveTo(-10.5, -3); g.lineTo(-6.5, -3); g.lineTo(-1, -7.6); g.lineTo(-1, 7.6); g.lineTo(-6.5, 3); g.lineTo(-10.5, 3); g.closePath(); g.stroke(); g.fill(); g.beginPath(); if (on) for (const r of [5.5, 10]) { g.moveTo(r * Math.cos(-0.8) + 0.5, r * Math.sin(-0.8)); g.arc(0.5, 0, r, -0.8, 0.8); } else { g.moveTo(4, -3.5); g.lineTo(11, 3.5); g.moveTo(11, -3.5); g.lineTo(4, 3.5); } g.stroke(); } };
export const tool = (id, s) => (g, w, h, c) => { const k = COATS[c], z = Math.min(14.5, h * 0.3), q = Math.min(1.12, h / 44), y = h * 0.35; g.lineCap = g.lineJoin = 'round'; for (const [col, l, dy] of c === 'dim' ? [[k[3], 2.4, 0]] : [[k[4], 5.4, 1], ['#fff', 2.4, 0]]) { g.save(); g.translate(w / 2, y + dy); g.scale(q, q); g.strokeStyle = g.fillStyle = col; g.lineWidth = l; SIGN[id](g, c !== 'mute'); g.restore(); } word(g, s, z, w / 2, h - 3.6, c); };
let wallMap;
const paint = () => { if (wallMap) return; const n = 512; rnd(11); // flat patches of a slightly lighter yellow; they repeat without a seam
  wallMap = sheet(512, 320, (g) => { g.fillStyle = pour(g, 40, 200, '#7fd0ff', '#c4ecff', '#e6f8e6'); g.fillRect(0, 0, 512, 320); // a garden out of focus: the sheet is tiny on purpose (8 points a step), the screen blurs it
    for (let i = 0; i < 26; i++) { const x = i * 21 + rnd() * 14 - 20, y = 172 + rnd() * 30, r = 16 + rnd() * 20; g.fillStyle = ['#a9e0a4', '#97d79a', '#b9e8a6'][i % 3]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#8fd392'; g.fillRect(0, 196, 512, 130);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; const x = rnd() * 512, y = 30 + rnd() * 90; for (const [a, b, r] of [[0, 0, 9], [9, 3, 7], [-9, 3, 6]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); } } }); };
export function wallOf(to) { paint(); const m = mesh(to, new T.PlaneGeometry(64, 40), new T.MeshBasicMaterial({ map: wallMap }), false, false); m.position.set(F.cx, 4, WALL - 0.03); return m; }
export function counter(to, top, d, w = 70) { // a painted board with a thick front edge on a darker front. top: the height of its upper side; d: how far it stands out from the wall
  const g = new T.Group(), H = 0.06; g.position.set(F.cx, top - 4, WALL + d / 2); to.add(g); const b = toy(g, new RoundedBoxGeometry(w, H, d + 0.04, 2, 0.03), '#ffd9a0', { shade: 0 }); b.position.set(0, 4 - H / 2, 0.02); const f = mesh(g, new RoundedBoxGeometry(w - 0.2, 8, d - 0.05, 1, 0.02), std('#6a4be0', { top: 0 })); f.position.y = -H; return g; }
// The board: a rounded panel with a cream rim, in nine pieces, so its corners keep their shape at any size. It takes the plant's shadow.
let plateMap = null; export function plate(to, c = 30, z0 = 0) { const q = 4, C0 = 30, n = C0 * 2 * q + 64, map = plateMap || (plateMap = sheet(n, n, (g) => { g.fillStyle = 'rgba(30,50,110,.25)'; box(g, 2, 8, n - 4, n - 8, C0 * q * 0.94); g.fill(); g.fillStyle = '#c9925a'; box(g, 0, 0, n, n - 4, C0 * q * 0.94); g.fill(); g.fillStyle = pour(g, 0, n, '#fffaf0', '#ffe6b8'); box(g, 0, 0, n, n - 12, C0 * q * 0.94); g.fill(); const e = 7 * q; g.fillStyle = '#2f3f96'; box(g, e - 3, e - 3, n - 2 * e + 6, n - 2 * e - 4, C0 * q * 0.76); g.fill(); g.fillStyle = pour(g, e, n - 2 * e, '#6f93f0', '#5677de', '#4560c8'); box(g, e, e + 7, n - 2 * e, n - 2 * e - 17, C0 * q * 0.74); g.fill(); }));
  const g = new T.PlaneGeometry(1, 1, 3, 3), U = [0, C0 * q / n, 1 - C0 * q / n, 1], uv = g.attributes.uv; for (let i = 0; i < 16; i++) uv.setXY(i, U[i % 4], 1 - U[i >> 2]); const m = mesh(to, g, std('#fff', { map, transparent: true, depthWrite: false, top: 0 }), false); m.renderOrder = -3;
  m.put = (l, t, r, b, z = WALL) => { const P = g.attributes.position, X = [l, l + c, r - c, r], Y = [t, t + c, b - c, b]; for (let i = 0; i < 16; i++) { const p = at(X[i % 4], Y[i >> 2], z); P.setXYZ(i, p.x, p.y, p.z - z0); } P.needsUpdate = true; g.computeBoundingSphere(); }; return m; } // c: how big its corners and rim are; z0: where the group it hangs in stands
function board() { const m = plate(room); texts.panel = { m, home: V(), box: [0, 0, WALL], fade: tw(1), shake: -99, put() { const more = Math.max(0, Math.min(ox - 8, 150)); m.put(9 - more, F.bar + 8, 381 + more, F.shelf - 41); } }; texts.panel.put(); }
const leafMark = (g, x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(r * 0.95, r * 0.4, r * 0.7, -r * 0.7, 0, -r); g.bezierCurveTo(-r * 0.7, -r * 0.7, -r * 0.95, r * 0.4, 0, r); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = r * 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, r); g.lineTo(0, -r * 0.55); g.stroke(); g.restore(); };
const over = (id, n = 3) => { const m = texts[id].m; m.material.depthTest = false; m.renderOrder = n; return texts[id]; }; // the bar lies over a tall wrong try, never under it
export const BAR = { goal: [100, 188], left: [298, 82] }, creamBox = (g, x, y, w, h, s) => { g.fillStyle = 'rgba(30,14,110,.35)'; box(g, x - 1, y, w + 2, h + 3, 15); g.fill(); g.fillStyle = '#4329ad'; box(g, x, y, w, h, 14); g.fill(); g.fillStyle = pour(g, y, h, '#fffaf0', '#ffe6b8'); box(g, x + 2.6, y + 2.6, w - 5.2, h - 6.4, 11.5); g.fill(); g.font = fat(13); const lw = g.measureText(s).width + 18; g.fillStyle = '#4329ad'; box(g, x + (w - lw) / 2, y - 9, lw, 18.5, 9); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(s, x + w / 2, y + 4.6); g.textAlign = 'left'; };
const ICON = { // small pictures of the goals, 30 points square around 0, 0
  drop: (g) => { const d = () => { g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(3, -7, 10.5, -1, 10.5, 5.2); g.bezierCurveTo(10.5, 11.5, 5.8, 15, 0, 15); g.bezierCurveTo(-5.8, 15, -10.5, 11.5, -10.5, 5.2); g.bezierCurveTo(-10.5, -1, -3, -7, 0, -15); g.closePath(); }; d(); g.fillStyle = '#0b62c4'; g.fill(); g.save(); d(); g.clip(); g.translate(-0.4, -0.8); g.scale(0.88, 0.88); d(); g.fillStyle = pour(g, -14, 28, '#8fe6ff', '#22b4ff', '#0f86f5'); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-4.4, 2.6, 1.9, 3.8, 0.35, 0, 7); g.fill(); },
  nest: (g) => { for (const x of [-5.4, 5.4, 0]) { g.fillStyle = '#3fae97'; g.beginPath(); g.ellipse(x, -3.4, 5.2, 7, 0, 0, 7); g.fill(); g.fillStyle = '#a6f3df'; g.beginPath(); g.ellipse(x - 0.4, -3.9, 4.2, 6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 1.7, -6.2, 1.1, 1.9, 0.3, 0, 7); g.fill(); } for (const [y, w, c, d] of [[8.4, 10, '#c47a3a', '#8a4a1c'], [4.6, 13, '#d98f48', '#9c5a24'], [0.6, 14.6, '#f0b062', '#b06c2c']]) { g.fillStyle = d; box(g, -w, y - 1.6, w * 2, 7, 3.5); g.fill(); g.fillStyle = c; box(g, -w + 0.9, y - 1.2, w * 2 - 1.8, 4.8, 2.4); g.fill(); } },
  bloom: (g) => { for (const [c, l] of [['#b06a00', 7.6], ['#ffc21f', 5.4]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(0, 0, 10.4, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 11.4, 3.5, 4.7); g.stroke(); } };
export const badge = (g, ok) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 7.8, 0, 7); g.fill(); g.fillStyle = ok ? '#37b418' : RED; g.beginPath(); g.arc(0, 0, 6.4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (ok) { g.moveTo(-3, 0.2); g.lineTo(-0.8, 2.6); g.lineTo(3.2, -2.4); } else { g.moveTo(-2.4, -2.4); g.lineTo(2.4, 2.4); g.moveTo(2.4, -2.4); g.lineTo(-2.4, 2.4); } g.stroke(); };
// The goals in the bar: how many drops are full, rings lit, nests safe. Read from the goals themselves, so the number moves when the drop does.
const tally = { now: '', at: -99, which: '' }, KINDS = ['drop', 'bloom', 'nest'];
const tallied = (t) => KINDS.map((k) => { const all = goals.filter((g) => g.t === k); return all.length && [k, all.filter((g) => (k === 'nest' ? !(g.v.b && t >= g.v.t) : k === 'bloom' ? g.shine.b && t >= g.shine.t : g.v.b && t >= g.v.t + 0.12)).length, all.length]; }).filter(Boolean);
function poseTally(t) { if (!texts.goals) return; const L = tallied(t), s = L.join('|'); if (s !== tally.now) { const old = Object.fromEntries(tally.now.split('|').map((x) => [x.split(',')[0], x])); tally.which = L.filter((x) => old[x[0]] && old[x[0]] !== String(x)).map((x) => x[0]).join(); tally.now = s; tally.at = still.matches || ahead ? -99 : t; if (tally.at > 0) poke(t + 0.34); inkTally(L, t); } else if (tally.at > -9) { inkTally(L, t); if (t - tally.at > 0.3) tally.at = -99; } }
function inkTally(L, t) { const x = (t - tally.at) / 0.3, pop = x >= 0 && x < 1 ? 1 + 0.4 * Math.sin(Math.PI * Math.sqrt(x)) : 1; texts.goals.draw((g, w, h) => { const c = w / L.length; L.forEach(([k, n, of], i) => { const ok = n === of, bad = k === 'nest' && !ok, few = L.length < 3, z = few ? (F.low ? 23 : 25) : 18, q = few ? (F.low ? 0.94 : 1.2) : 0.8, gap = few ? 8 : 3; g.font = fat(z); const s = `${n}/${of}`, tw = g.measureText(s).width, x0 = c * (i + 0.5) - (30 * q + gap + tw) / 2, y = h / 2; g.save(); g.translate(x0 + 15 * q, y); const p = tally.which.includes(k) ? pop : 1; g.scale(q * p, q * p); ICON[k](g); if (ok || bad) { g.translate(10, 9.5); badge(g, ok); } g.restore(); g.fillStyle = bad ? RED : ok ? '#2a9410' : '#4329ad'; g.fillText(s, x0 + 30 * q + gap, y + z * 0.35); }); }); }
export const tallyNow = () => tally.now;
const RIB = 306; // the ribbon's width
function ribbon(g, w, h) { if (F.low) { g.translate(w / 2, 0); g.scale(0.86, 0.86); g.translate(-w / 2, 0); } const x0 = (w - RIB) / 2, x1 = x0 + RIB, y = 16, H = 58, arc = (y0, d) => { g.moveTo(x0 + 22, y0 + d); g.quadraticCurveTo(w / 2, y0 - d, x1 - 22, y0 + d); };
  for (const s of [1, -1]) { g.save(); if (s < 0) { g.translate(w, 0); g.scale(-1, 1); } g.fillStyle = '#a80f4e'; g.beginPath(); g.moveTo(x0 - 4, y + 20); g.lineTo(x0 + 40, y + 14); g.lineTo(x0 + 40, y + H + 14); g.lineTo(x0 - 4, y + H + 18); g.lineTo(x0 + 10, y + H / 2 + 19); g.closePath(); g.fill(); g.fillStyle = '#e02a72'; g.beginPath(); g.moveTo(x0 + 1, y + 22); g.lineTo(x0 + 38, y + 17); g.lineTo(x0 + 38, y + H + 10); g.lineTo(x0 + 2, y + H + 14); g.lineTo(x0 + 14, y + H / 2 + 19); g.closePath(); g.fill(); g.fillStyle = '#7e0a3a'; g.beginPath(); g.moveTo(x0 + 22, y + H + 2); g.lineTo(x0 + 40, y + H + 2); g.lineTo(x0 + 40, y + H + 13); g.closePath(); g.fill(); g.restore(); }
  const body = (dy, dh) => { g.beginPath(); arc(y + dy, 5); g.lineTo(x1 - 22, y + H + 5 - dh); g.quadraticCurveTo(w / 2, y + H - 5 - dh, x0 + 22, y + H + 5 - dh); g.closePath(); }; body(0, 0); g.fillStyle = '#a80f4e'; g.fill(); body(1.8, 4.4); g.fillStyle = pour(g, y, H, '#ff8ab8', '#ff4a8d', '#f5327c'); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); arc(y + 5, 5); g.lineTo(x1 - 22, y + 18); g.quadraticCurveTo(w / 2, y + 9, x0 + 22, y + 18); g.fill(); g.restore(); g.textAlign = 'center'; letters(g, words.cheer || 'Solved!', 42, w / 2, y + H / 2 + 14, '#fff', 0.17, '#9c1150'); }
function buildRoom() {
  wallOf(room); board(); { const y0 = F.bar + 17, h = F.shelf - 52 - y0; decal('print', 18, y0, 354, h).draw((g) => { g.fillStyle = 'rgba(255,255,255,.075)'; for (let r = 0; r * 62 < h + 30; r++) for (let c = 0; c < 5; c++) { const x = 28 + c * 74 + (r % 2) * 37, y = 30 + r * 62; if (x < 345 && y < h - 16) leafMark(g, x, y, 15, ((r + c) % 2 ? 0.6 : -0.6)); } g.globalCompositeOperation = 'source-over'; }); texts.print.m.renderOrder = -2; } shelf = counter(room, -POT_H * F.pot, FRONT - WALL); const t = F.top, [gx, gw] = BAR.goal, [lx, lw] = BAR.left, by = t + 21, bh = F.bh;
  decal('rays', 195 - 230, (F.wtop + F.wy) / 2 - 230, 460, 460, WALL + 0.02).draw((g, w) => { const c = w / 2, f = g.createRadialGradient(c, c, 10, c, c, c); f.addColorStop(0, 'rgba(255,246,190,.95)'); f.addColorStop(0.35, 'rgba(255,250,215,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c, a, a + 0.24); g.closePath(); g.fill(); } const e = g.createRadialGradient(c, c, 0, c, c, c * 0.8); e.addColorStop(0, 'rgba(255,248,200,.6)'); e.addColorStop(1, 'rgba(255,248,200,0)'); g.fillStyle = e; g.fillRect(0, 0, w, w); rnd(31); for (let i = 0; i < 44; i++) { const a = rnd() * 6.283, r = c * (0.3 + 0.62 * Math.sqrt(rnd())), z = 4 + rnd() * 4.5; g.save(); g.translate(c + Math.cos(a) * r * 0.86, c + Math.sin(a) * r); g.rotate(rnd() * 6); g.fillStyle = ['#ffd23f', '#ff6aa2', '#6fe0ff', '#fff', '#a7f04c'][i % 5]; if (i % 3) { box(g, -z, -z * 0.45, z * 2, z * 0.9, z * 0.4); g.fill(); } else { g.beginPath(); g.arc(0, 0, z * 0.62, 0, 7); g.fill(); } g.restore(); } }); texts.rays.m.renderOrder = -1;
  decal('bar', -ox - 4, -90, dw + 8, 90 + F.bar + 10); over('bar').draw((g, w) => { const b = 90 + F.bar; g.fillStyle = 'rgba(30,20,90,.22)'; g.fillRect(0, b, w, 6); g.fillStyle = '#3f28a6'; g.fillRect(0, b - 4, w, 6); g.fillStyle = pour(g, 90, b - 90, '#8a6cff', '#6a4be0'); g.fillRect(0, 0, w, b - 4); g.fillStyle = '#b9a6ff'; g.fillRect(0, b - 6.5, w, 2.5); });
  decal('tops', 0, by - 14, 390, bh + 24); over('tops', 4).draw((g) => { creamBox(g, gx, 14, gw, bh, 'Goal'); creamBox(g, lx, 14, lw, bh, 'Stems left'); const fitTo = (s, z, m) => { g.font = fat(z); while (z > 9 && g.measureText(s).width > m) g.font = fat(--z); return z; }; g.textAlign = 'left'; const a = words.tag || '', z = fitTo(a, 23, 82), z2 = fitTo(level.name, 17, 82); letters(g, a, z, 12, F.low ? 32 : 38); letters(g, level.name, z2, 12, F.low ? 51 : 59, '#ffe680', 0.17); });
  decal('goals', gx + 4, by + 5, gw - 8, bh - 7); over('goals', 5); decal('count', lx + 4, by + 5, lw - 8, bh - 7); over('count', 5); tally.now = ''; tally.at = -99;
  decal('ribbon', 0, t - 2, 390, 104); over('ribbon', 6).draw(ribbon); decal('line', 14, F.line, 370, 150); over('line');
  const [tw0, th0] = F.one ? [58, 52] : [F.bw, F.bt], Z = FRONT + 0.2; for (const [id, s, out] of [['undo', 'Undo', 1], ['clear', 'Clear', 1], ...(words.hint ? [['hint', 'Hint', 1]] : [])]) tile(id, F.bx[id], F.upper, F.bw, F.bt, id === 'hint' ? 'gold' : 'blue', tool(id, s), Z, [0, 130]);
  tile('shelf', F.bx.shelf, topRow('shelf'), tw0, th0, 'blue', tool('shelf', 'Shelf'), F.one ? WALL + 0.02 : Z, null); tile('sound', F.bx.sound, topRow('sound'), tw0, th0, 'blue', tool('sound', 'Sound'), F.one ? WALL + 0.02 : Z, null); if (F.one) for (const id of ['shelf', 'sound']) { tiles[id].m.material.depthTest = false; }
  const n = level.days, tight = n > 4, far = F.one && 44 / K > 58, /* a phone turned sideways: bigger tiles a finger apart, to the right of play, where the counter is empty */ more = far ? 1.26 : 1, st = far ? 44 / K + 1 : Math.min(58, Math.max(228 / n, Math.min(48, 44 / K))), dayW = far ? 58 : Math.min(46, st - 7); /* never closer than a finger, down to 360 wide */
  tile('play', 38, F.tiles, far ? 54 : 48, F.dt, 'green', tri, Z, null); for (let d = 0; d <= n; d++) tile('day' + d, far ? 58 + (d + 1) * st : (tight ? 374 : 375) - dayW / 2 - (n - d) * st, F.tiles, dayW, F.dt, 'cream', say(String(d), 23 * more), Z, [0, 130]);
  { const x0 = far ? 58 + st - dayW / 2 : (tight ? 374 : 375) - dayW - n * st, w = dayW + n * st + 14, h = F.dt + 12; decal('track', x0 - 7, F.tiles - h / 2, w, h, FRONT + 0.05).draw((g) => { g.fillStyle = '#5236bd'; box(g, 0, 0, w, h, 15); g.fill(); g.fillStyle = '#5c40cc'; box(g, 0, 2, w, h - 2, 14); g.fill(); g.fillStyle = '#4c31b4'; for (let d = 0; d <= n; d++) { box(g, 7 + d * st, 8, dayW, h - 15, 12); g.fill(); } }); }
  { const k = (D - FRONT - 0.2) / D / S0, w = 40, h = 30, z = tight ? 15 : 17, map = sheet(w * 4, h * 4, (g) => { g.scale(4, 4); g.textAlign = 'right'; letters(g, 'Day', z, w - 3, 21); }); // says what the numbers are; it hangs on the first tile, so it comes and goes with the row
    const f = mesh(tiles.day0.m, new T.PlaneGeometry(w * k, h * k), flat(map), false, false); f.renderOrder = 4; f.scale.setScalar(more); f.position.set(-(dayW / 2 + (tight ? 1 : 3) + w * more / 2) * k, 0, 0.001); }
  if (words.two) { const C = tile('card', 45, F.card, 68, 84, 'cream', () => {}, WALL + 0.1, [-110, 0]), k = (D - WALL - 0.1) / D / S0; C.f = mesh(C.m, new T.PlaneGeometry(68 * k, 84 * k), flat(sheet(68 * 4, 84 * 4, () => {})), false, false); C.f.position.set(0, k, 0.002); C.f.renderOrder = 5; drawCard(); if (words.two === 'fixed') for (const x of [-1, 1]) for (const y of [-1, 1]) toy(C.m, new T.SphereGeometry(3.3 * k, 12, 8), '#ffc51f', { gloss: 1 }).position.set(x * 27 * k, y * 35 * k + 3 * k, 0.05); }
  const eh = Math.min(50, F.dt + 6); tile('again', words.next ? 122 : 299, F.end, words.next ? 104 : 146, eh, 'blue', say('Again', 23), Z, 'won'); if (words.next) { const s = words.next === true ? 'Next' : words.next; tile('next', 279, F.end, 194, eh, 'green', say(s, s.length > 6 ? 26 : 29), Z, 'won'); } tile('skip', 299, F.end, 146, eh, 'blue', say('Skip', 25), Z, 'skip'); }
const topRow = (k) => (F.one ? F.top + 20 + F.bh / 2 : F.upper); // where Shelf and Sound stand: with the tools, on a wide window at the two ends of the bar

// ---------- pot ----------
let footOf, prof = [], potCanvas, potBase, potMap, wet, wetP, wetN, wetO, wetA;
const radius = (y) => { let r = POT_R; for (let i = 1; i < prof.length; i++) if (prof[i].y >= y) { const a = prof[i - 1], b = prof[i], t = (y - a.y) / (b.y - a.y || 1); r = a.x + (b.x - a.x) * t; break; } return r; };
const bulge = (x, y) => { const r = radius(y); return POT_D * Math.sqrt(Math.max(0.01, r * r - x * x)); };
const TW = 1024, bw = 2.1 * POT_R, bh = 1.08 * POT_H, PX = TW / bw, TH = Math.round(bh * PX);
const toTex = (x, y) => [(x / bw + 0.5) * TW, (1 - (y + POT_H) / bh) * TH];
function brush(g, pts, wd, col, { ink = SEA, edge = 0.13, shine = true } = {}) { // one fat round stroke: its deep edge with a soft shadow, paint, a lighter back, a white streak along its upper left side
  g.lineCap = g.lineJoin = 'round'; const go = (off, w, c, dy = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + off, y + off + dy) : g.moveTo(x + off, y + off + dy))); g.stroke(); };
  if (ink) { go(0, wd * (1.1 + 2 * edge), 'rgba(110,60,10,.2)', wd * 0.2); go(0, wd * (1 + 2 * edge), ink); } if (col) go(0, wd, col); if (shine) { go(-wd * 0.11, wd * 0.5, 'rgba(150,215,255,.45)'); go(-wd * 0.2, wd * 0.15, 'rgba(255,255,255,.9)'); } }
function buildPot() {
  const r = POT_R, h = POT_H, pr = [[0.7, -h], [0.735, -h * 0.985], [0.78, -h * 0.93], [0.9, -h * 0.75], [0.985, -h * 0.5], [1.0, -h * 0.34], [0.965, -h * 0.16], [0.93, -h * 0.108], [0.965, -h * 0.103], [1.0, -h * 0.085], [1.015, -h * 0.045], [1.0, -h * 0.005], [0.96, h * 0.015], [0.91, h * 0.015], [0.875, -h * 0.005], [0.86, -h * 0.05], [0.86, -h * 0.2]];
  const sp = new T.SplineCurve(pr.map(([x, y]) => new T.Vector2(x * r, y))).getPoints(72); prof = sp.slice(0, sp.findIndex((p, i) => i > 4 && p.y > -h * 0.03)); sp.unshift(new T.Vector2(0, -h));
  const g = new T.LatheGeometry(sp, 72); g.scale(1, 1, POT_D); const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / bw + 0.5, (P.getY(i) + h) / bh);
  potBase = document.createElement('canvas'); potCanvas = document.createElement('canvas'); potBase.width = potCanvas.width = TW; potBase.height = potCanvas.height = TH;
  { const c = potBase.getContext('2d'), Y = (y) => toTex(0, y)[1], X = (x) => toTex(x, 0)[0], H = (y0, y1, col) => { c.fillStyle = col; c.fillRect(0, Y(y1), TW, Y(y0) - Y(y1)); };
    { const k = c.createLinearGradient(0, 0, 0, TH); k.addColorStop(0, '#fffaf0'); k.addColorStop(0.6, '#fff0d4'); k.addColorStop(1, '#ffdfae'); H(-h * 1.1, h * 0.2, k); } H(-h * 1.1, -h * 0.925, '#6a4be0'); H(-h * 0.105, h * 0.2, '#7a5af0'); H(-h * 0.135, -h * 0.103, 'rgba(190,130,60,.45)'); H(-h * 0.036, h * 0.2, '#a08aff'); // cream glaze, a violet rim with a light top and its shade below, a violet foot
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 0.2 * PX; c.beginPath(); c.moveTo(X(-r * 0.83), Y(-h * 0.3)); c.lineTo(X(-r * 0.845), Y(-h * 0.5)); c.stroke(); c.beginPath(); c.moveTo(X(-r * 0.825), Y(-h * 0.6)); c.lineTo(X(-r * 0.82), Y(-h * 0.605)); c.stroke(); }
  potMap = new T.CanvasTexture(potCanvas); potMap.colorSpace = T.SRGBColorSpace; potMap.anisotropy = 4;
  toy(pot, g, '#fff', { map: potMap, side: T.DoubleSide, top: 0.4, gloss: 0.35 }).position.y = 0.02;
  { const foot = mesh(pot, new T.PlaneGeometry(2, 2), flat(sheet(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, 'rgba(120,60,10,.75)'); g.addColorStop(0.55, 'rgba(130,70,20,.42)'); g.addColorStop(1, 'rgba(140,80,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })), false, false); foot.rotation.x = -Math.PI / 2; foot.scale.set(r * 1.12, r * 0.72, 1); foot.position.set(0, -h + 0.03, 0.1); foot.name = 'foot'; footOf = foot; }
  const soil = mesh(pot, new T.CircleGeometry(r * 0.87, 40), std('#7a4326')); soil.rotation.x = -Math.PI / 2; soil.scale.y = POT_D; soil.position.y = -0.06;
  const N = 46, crumb = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), std('#965631'), N), M = new T.Object3D(); rnd(77);
  for (let i = 0; i < N; i++) { const a = i * 2.4 + rnd(), q = Math.sqrt((i + 0.5) / N) * r * 0.76, k = 0.1 + rnd() * 0.12; M.position.set(Math.cos(a) * q, -0.08, Math.sin(a) * q * POT_D); M.scale.set(k * 1.3, k * 0.8, k); M.updateMatrix(); crumb.setMatrixAt(i, M.matrix); }
  crumb.receiveShadow = true; pot.add(crumb); pot.remove(footOf); pot.add(footOf);
  const I = [], n = 24, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
  wetP = new Float32Array((n + 1) * (m + 1) * 3); wetN = new Float32Array(wetP.length); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(wetP, 3)); wg.setAttribute('normal', new T.BufferAttribute(wetN, 3)); wg.setIndex(I);
  wetA = new Float32Array((n + 1) * (m + 1) * 4); wg.setAttribute('aL', new T.BufferAttribute(wetA, 4));
  wet = mesh(pot, wg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uBody: { value: new T.Color(COBALT) }, uLen: { value: 1 }, uW: { value: 0.1 } }, vertexShader: 'attribute vec4 aL; varying vec4 vL; void main(){ vL=aL; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', // the same paint as a finished stem: its body, a lighter back and a white streak, both towards the upper left
    fragmentShader: 'uniform vec3 uBody; uniform float uLen,uW; varying vec4 vL; float at(float k){ vec2 p=vL.xy-vL.zw*k*uW*2.; p.x-=clamp(p.x,0.,uLen); return length(p)/(uW*2.); }\nvoid main(){ float a=at(.11),b=at(.2),f=fwidth(a)*.8+.004; vec3 c=mix(uBody,vec3(.305,.679,1.),.45*(1.-smoothstep(.25-f,.25+f,a))); c=mix(c,vec3(1.),.9*(1.-smoothstep(.075-f,.075+f,b))); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }), false, false); wet.frustumCulled = false; wet.visible = false;
  { const o = new T.Mesh(wg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uInk: { value: new T.Color(SEA) } }, vertexShader: 'attribute vec2 aW; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(aW,-.03),1.); }', fragmentShader: 'uniform vec3 uInk; void main(){ gl_FragColor=vec4(uInk,1.);\n#include <colorspace_fragment>\n}' })); wetO = new Float32Array((n + 1) * (m + 1) * 2); wg.setAttribute('aW', new T.BufferAttribute(wetO, 2)); o.frustumCulled = false; wet.add(o); } // its dark line: the same strip, a little wider, behind it
  budPs.push(patch(1.5, 192, 0.03)); dotP = patch(0.5, 96, 0.025); ghostP = patch(2.1, 288, 0.02); knotP = patch(0.4, 96, 0.03); knotP.draw((c, u) => knob(c, u, 0, 0)); dotP.draw((c, u) => { c.fillStyle = '#2f9bff'; c.beginPath(); c.arc(0, 0, u * 0.085, 0, 7); c.fill(); }); }
const knob = (g, u, x, y) => { g.fillStyle = '#fff'; g.strokeStyle = SEA; g.lineWidth = u * 0.045; g.beginPath(); g.arc(x, y, u * 0.125, 0, 7); g.fill(); g.stroke(); }; // a joint
// small painted pieces that move on the pot without a redraw of its canvas: a wiggling bud, the dot ahead, the ghost stroke
const budPs = []; let hand = '', other = null, fly = null, flyers; // hand: whose twig is on the pot, on levels with two; other: the twig on the tile
let dotP, ghostP, knotP, knot = null, wig = null, ghost = null, aim = null, lastCard = null; const aimed = tw(1);
function patch(w, size, lift) {
  const n = 8, P = new Float32Array((n + 1) ** 2 * 3), N = new Float32Array(P.length), uv = [], I = [], g = new T.BufferGeometry(), c = document.createElement('canvas'); c.width = c.height = size; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { uv.push(i / n, j / n); if (i < n && j < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I);
  const m = mesh(pot, g, std('#fff', { map, transparent: true, depthWrite: false, top: 0.4 }), false); m.frustumCulled = false; m.visible = false;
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
    if (ghost.n !== f) { ghost.n = f; ghostP.draw((c, u) => { const y0 = u * 0.75, pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12 * e; pts.push([Math.sin(k * 3.14) * 0.05 * u, y0 - k * u]); } brush(c, pts, u * 0.25, COBALT); budShape(c, u, 0, y0 - e * u, 0, hand === 'B'); c.globalCompositeOperation = 'destination-out'; if (root ? !lastCard.stems.length : lastCard.buds[k0]) budShape(c, u, 0, y0 - (root ? u * 0.06 : 0), E.nodes(lastCard)[k0] - dir, false); c.globalCompositeOperation = 'source-over'; }); // behind the real bud
    }
    ghostP.m.material.opacity = 0.55 * (1 - Math.min(1, Math.max(0, (d - 1.0) / 0.8))); const [x, y] = spot(q, r); ghostP.put(x + 0.75 * U * Math.sin(a), y + 0.75 * U * Math.cos(a), a, 1); } }
export function wetLine(q, r, p) { // the wet stroke from a joint to the finger (pot coordinates), laid on the curve of the pot
  if (!p) { if (wet.visible) { wet.visible = false; poke(now() + 0.02); } return; }
  const [a, b] = toXY(q, r), x0 = a * U, y0 = ROOT + b * U, L = Math.hypot(p[0] - x0, p[1] - y0) || 0.01, dx = (p[0] - x0) / L, dy = (p[1] - y0) / L, hw = U * 0.136, lx = -dx + dy, ly = dy + dx; /* the way to the upper left, along the stroke and across it */ wet.material.uniforms.uLen.value = L; wet.material.uniforms.uW.value = hw; let o = 0;
  for (let i = 0; i <= 24; i++) { const s = i < 7 ? -hw * Math.cos(i / 7 * 1.571) : i > 17 ? L + hw * Math.cos((24 - i) / 7 * 1.571) : L * (i - 7) / 10, e = Math.min(s + hw, L + hw - s) / hw, w = hw * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - e) ** 2)) * (1 + 0.06 * Math.sin(s * 9)), bend = Math.sin(Math.min(1, Math.max(0, s / L)) * 3.14) * 0.05 * L;
    for (let j = 0; j <= 4; j++) { const v = (j / 2 - 1) * w, x = x0 + dx * s - dy * (v - bend), y = Math.min(-0.45, y0 + dy * s + dx * (v - bend)), z = bulge(x, y), l = Math.hypot(x, z / POT_D / POT_D) || 1; wetA.set([s, v, lx, ly], o / 3 * 4); wetP.set([x, y + 0.02, z + 0.035 + 0.02 * (1 - (j / 2 - 1) ** 2)], o); { const f = (j / 2 - 1), a = s < 0 ? s / hw : s > L ? (s - L) / hw : 0, b = Math.sqrt(Math.max(0, 1 - a * a)), q = 0.045; wetO.set([(-dy * f * b + dx * a) * q, (dx * f * b + dy * a) * q], o / 3 * 2); } o += 3; } }
  wet.geometry.attributes.position.needsUpdate = wet.geometry.attributes.aW.needsUpdate = wet.geometry.attributes.aL.needsUpdate = true; wet.visible = true; poke(now() + 0.02); }
export const dots = (() => { const d = []; for (let q = -2; q <= 2; q++) for (let r = -4; r <= 6; r++) { const y = r + q / 2; if (y >= 0 && y <= 3) d.push([q, r]); } return d; })();
export const step = () => U * S0 * F.pot * K;
const potX = () => (F.rx - RX) / S0; // where the pot stands in the world while it is played
export function potPoint(q, r) { const [a, b] = toXY(q, r), x = a * U, y = ROOT + b * U, v = V(x, y + 0.02, bulge(x, y)).multiplyScalar(F.pot); v.x += potX(); return toScreen(v); }
export function toPot(sx, sy) { let z = 1.5; const p = [0, 0]; for (let i = 0; i < 7; i++) { const v = at(sx / K - ox, sy / K, z * F.pot); v.x -= potX(); v.multiplyScalar(1 / F.pot); p[0] = v.x; p[1] = v.y; z = bulge(Math.max(-3, Math.min(3, v.x)), Math.max(-4.9, Math.min(-0.4, v.y))); } return p; }
export function onPot(sx, sy) { const p = toPot(sx, sy); return Math.abs(p[0]) < 3.15 && p[1] < 0.15 && p[1] > -5.2; }
let mood = 0; // the painted buds' eyes: 0 open, 1 closed, 2 glad
export function budShape(g, u, x, y, dir, white, line = 0.03, eyes = 1) { const body = () => { g.beginPath(); g.moveTo(0, -u * 0.6); g.bezierCurveTo(u * 0.12, -u * 0.42, u * 0.33, -u * 0.26, u * 0.29, -u * 0.01); g.bezierCurveTo(u * 0.25, u * 0.22, -u * 0.25, u * 0.22, -u * 0.29, -u * 0.01); g.bezierCurveTo(-u * 0.33, -u * 0.26, -u * 0.12, -u * 0.42, 0, -u * 0.6); g.closePath(); };
  g.save(); g.translate(x, y); g.rotate(dir * Math.PI / 3); g.lineJoin = g.lineCap = 'round'; body(); g.strokeStyle = white ? '#7f7fc0' : ROSE; g.lineWidth = u * (0.045 + line); g.stroke(); { const f = g.createRadialGradient(-u * 0.1, -u * 0.22, u * 0.02, 0, -u * 0.1, u * 0.44); f.addColorStop(0, white ? '#ffffff' : '#ff9cc4'); f.addColorStop(0.45, white ? '#f6f5ff' : PINK); f.addColorStop(1, white ? '#c3c6f2' : '#e01f68'); g.fillStyle = f; } g.fill();
  g.save(); body(); g.clip(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-u * 0.135, -u * 0.29, u * 0.036, u * 0.095, 0.42, 0, 7); g.fill();
  g.fillStyle = '#78d83c'; g.strokeStyle = MOSS; g.lineWidth = u * 0.034; g.beginPath(); g.moveTo(-u * 0.4, u * 0.3); g.lineTo(-u * 0.36, -u * 0.02); g.quadraticCurveTo(-u * 0.22, u * 0.01, -u * 0.14, u * 0.11); g.quadraticCurveTo(-u * 0.05, u * 0.05, 0, -u * 0.01); g.quadraticCurveTo(u * 0.05, u * 0.05, u * 0.14, u * 0.11); g.quadraticCurveTo(u * 0.22, u * 0.01, u * 0.36, -u * 0.02); g.lineTo(u * 0.4, u * 0.3); g.closePath(); g.fill(); g.stroke(); g.restore();
  if (eyes) for (const a of [-1, 1]) { g.fillStyle = g.strokeStyle = INK; if (mood) { const d = mood === 2 ? -0.09 : 0.05; g.lineWidth = u * 0.036; g.beginPath(); g.moveTo(a * u * 0.1 - u * 0.05, -u * 0.13); g.quadraticCurveTo(a * u * 0.1, -u * (0.13 - d), a * u * 0.1 + u * 0.05, -u * 0.13); g.stroke(); continue; } g.beginPath(); g.ellipse(a * u * 0.1, -u * 0.14, u * 0.043, u * 0.06, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(a * u * 0.1 - u * 0.013, -u * 0.162, u * 0.016, 0, 7); g.fill(); }
  g.restore(); }
const socket = (g, x, y, r) => { g.fillStyle = '#c9a271'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#e3c598'; g.beginPath(); g.arc(x, y + r * 0.22, r * 0.86, 0, 7); g.fill(); }; // a small hollow: here a stem can end
let lastHide = []; export const plainPot = (w) => sheet(w, w * TH / TW, (c) => { c.scale(w / TW, w / TW); c.imageSmoothingQuality = 'high'; c.drawImage(potBase, 0, 0); for (const [q, r] of dots) { const [a, b] = toXY(q, r), [x, y] = toTex(a * U, ROOT + b * U); socket(c, x, y, U * PX * 0.085); } }); // no twig on it, for the offer
export function drawPot(card, hide = []) { // the one canvas of the pot, redrawn when the twig changes
  if (fly) { fly = null; flyers.forEach((m) => { m.visible = false; }); drawCard(); }
  const g = potCanvas.getContext('2d'), u = U * PX, n = E.nodes(card), P = (q, r) => { const [x, y] = toXY(q, r); return toTex(x * U, ROOT + y * U); }; g.drawImage(potBase, 0, 0); if (kit.gold) goldRim(g);
  for (const [q, r] of dots) if (!(key(q, r) in n)) socket(g, ...P(q, r), u * 0.085);
  lastCard = card; lastHide = hide; wig = null; for (const p of budPs) p.m.visible = false; // hide: the buds that are wiggling just now
  drawTwig(g, u, P, card, hand, hide);
  potMap.needsUpdate = true; poke(now() + 0.03); }
function goldRim(g) { const Y = (y) => toTex(0, y * POT_H)[1], H = (a, b, c) => { g.fillStyle = c; g.fillRect(0, Y(b), TW, Y(a) - Y(b)); }; H(-0.105, 0.2, '#ffc01f'); H(-0.105, -0.085, '#e08a00'); H(-0.034, 0.2, '#ffe680'); H(-1.1, -0.932, '#ffc01f'); } // solved with the fewest stems
// What a hint points at, on the pot: a stem or a bud that turns pale and back three times and then stays pale until the drawing changes, or a pale bud where one belongs. 'joint': a brush ring where the next stem starts; 'drop', 'bloom', 'nest': the same ring on the wall. 'jolt': a painted stem that stays shakes. 'edge': the end of the twig at a joint shakes, because the pot has no dot further on. also: more of these at the same time, [[kind, at]].
const BRIEF = (k) => k === 'jolt' || k === 'edge';
let flash1 = null, halo = null; const OLD = '#1d2f86', PALE = '#c3d2fb', pale = () => flash1 && flash1.n % 2 === 0, atFlash = (kind, x) => flash1 && flash1.all.some(([k, a]) => k === kind && String(a) === String(x)), LIT = '#1fb4ff';
export function flash(kind, at, calm, also = []) { if (!kind) { if (!flash1) return; flash1 = null; circle(); if (!fly) drawPot(lastCard); return; } flash1 = { kind, at, all: [[kind, at], ...also], t: now(), n: calm ? 6 : 0 }; circle(); if (!wig) drawPot(lastCard); poke(flash1.t + (BRIEF(kind) ? 0.5 : calm ? 0.03 : 1.6)); }
const loop = (g, x, y, r, wd) => { const p = []; for (let i = 0; i <= 30; i++) { const a = -2.2 + i / 30 * 6.7, k = r * (0.96 + 0.09 * i / 30); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } brush(g, p, wd, LIT, { ink: '#fff', edge: 0.2, shine: false }); }; // one round stroke whose end passes its start
function circle() { // the ring around a drop or a bloom ring; it goes with the goals when they are built again or lent away
  const m = flash1 && flash1.all.find(([k]) => k === 'drop' || k === 'bloom' || k === 'nest'), g = m && goals.find((x) => x.t === m[0] && x.k === String(m[1])); if (halo && halo.parent !== kit.goals) halo = null;
  if (!g || !kit.goals) { if (halo) halo.visible = false; return; }
  if (!halo) { halo = mesh(kit.goals, new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: sheet(256, 256, (c) => loop(c, 128, 128, 96, 13)), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), false, false); halo.renderOrder = 9; }
  halo.position.set(g.x, g.y, 0); halo.scale.setScalar(big); halo.visible = pale(); }
export const flashing = () => flash1 && { kind: flash1.kind, at: String(flash1.at), all: flash1.all.map(([k, a]) => k + ' ' + a), ring: !!halo && halo.visible };
function poseFlash(t) { if (!flash1 || fly) return; const d = t - flash1.t; if (BRIEF(flash1.kind)) { if (d > 0.42) flash1 = null; return drawPot(lastCard); }
  const n = flash1.n === 6 ? 6 : Math.min(6, Math.floor(d / 0.25)); if (n !== flash1.n) { flash1.n = n; circle(); drawPot(lastCard); } }
function drawTwig(g, u, P, card, who, hide = [], fat = 1, turn = 0) { const lit = litOn(who || 'A'); // who: the colour of the bud this twig belongs to, '' where there is only one
  const tug = (k) => (atFlash('edge', k) ? Math.sin((now() - flash1.t) * 46) * u * 0.13 * Math.max(0, 1 - (now() - flash1.t) / 0.42) : 0), n = E.nodes(card), bu = u * fat, ln = fat > 1 ? 0.05 : 0.03, all = [];
  for (const [si, s] of card.stems.entries()) { const on = lit.includes(si), old = (level.given || []).some((v) => String(v) === String(s)), out = pale() && atFlash('stem', s), jolt = atFlash('jolt', s) ? Math.sin((now() - flash1.t) * 46) * u * 0.07 * Math.max(0, 1 - (now() - flash1.t) / 0.42) : 0, [x, y] = P(s[0], s[1]).map((v, i) => (i ? v : v + jolt)), [ex, ey] = P(...E.stemEnd(s)).map((v, i) => (i ? v : v + jolt + tug(key(...E.stemEnd(s))))), pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, b = Math.sin(t * 3.14) * 0.05; pts.push([x + (ex - x) * t - (ey - y) * b, y + (ey - y) * t + (ex - x) * b]); }
    all.push({ pts, wd: bu * (0.29 - 0.015 * toXY(s[0], s[1])[1]) * (on ? 1.3 : 1), col: on ? LIT : out ? PALE : old ? OLD : COBALT, ink: out ? '#8d9ccc' : on ? '#0a5fae' : SEA, old }); }
  const [rx, ry] = P(0, 0); g.fillStyle = SEA; g.beginPath(); g.ellipse(rx, ry, bu * 0.25, bu * 0.19, 0, 0, 7); g.fill(); for (const a of all) brush(g, a.pts, a.wd, null, { ink: a.ink, shine: null }); // every dark line first, so the joints run together
  g.fillStyle = COBALT; g.beginPath(); g.ellipse(rx, ry, bu * 0.2, bu * 0.14, 0, 0, 7); g.fill(); for (const a of all) { brush(g, a.pts, a.wd, a.col, { ink: null }); if (a.old && fat === 1) { const [px, py] = a.pts[6]; g.fillStyle = '#ffc51f'; g.strokeStyle = '#a86400'; g.lineWidth = u * 0.03; g.beginPath(); g.arc(px, py, u * 0.075, 0, 7); g.fill(); g.stroke(); } } // a brass pin holds it, as on the tile of a fixed twig
  if (!hide.includes('0,0')) { if (!card.stems.length) budShape(g, bu, rx, ry - u * 0.06, 0, who === 'B', ln); else if (who) budShape(g, bu * 0.8, rx, ry - u * 0.04, 0, who === 'B', ln); }
  for (const k in n) if (k !== '0,0' && !hide.includes(k)) { const [x, y] = P(...unkey(k)).map((v, i) => (i ? v : v + tug(k))); if (card.buds[k]) { g.globalAlpha = pale() && atFlash('off', k) ? 0.35 : 1; budShape(g, bu, x, y, n[k] + turn * 3 / Math.PI, card.buds[k] === 'B', ln); g.globalAlpha = 1; } else { knob(g, bu, x, y); if (pale() && atFlash('on', k)) { g.globalAlpha = 0.45; budShape(g, bu, x, y, n[k], false, ln); g.globalAlpha = 1; } } }
  if (pale() && fat === 1) for (const [k, a] of flash1.all) if (k === 'joint') loop(g, ...P(...a), u * 0.4, u * 0.1); }
// the second twig, on its tile
const BARE = { stems: [], buds: {} }, MID = 1.6, WIDE = 5; // a flying twig's picture: 5 steps square around the point 1.6 steps above its start
function fit(card) { const p = Object.keys(E.nodes(card)).map((k) => toXY(...unkey(k))), xs = p.map((a) => a[0]), ys = p.map((a) => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), free = words.two === 'free'; // a tile that can be swapped keeps its foot for the two arrows
  return { u: Math.min(50 / (x1 - x0 + 0.9), (free ? 53 : 64) / (y1 - y0 + 1.1), card.stems.length ? 27 : free ? 33 : 38), x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.16, cy: free ? 36 : 42 }; } // px per step, the middle of the twig, and where on the tile that lies
function swapMark(g) { g.save(); g.strokeStyle = '#5a3fc4'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; for (const [y, d] of [[67, 1], [74, -1]]) { g.beginPath(); g.moveTo(34 - 9 * d, y); g.quadraticCurveTo(34, y - 1.2 * d, 34 + 9 * d, y); g.moveTo(34 + 5 * d, y - 3.2); g.lineTo(34 + 9 * d, y); g.lineTo(34 + 5 * d, y + 3.2); g.stroke(); } g.restore(); }
export const setHand = (who) => { hand = who; }; // before drawPot
export function drawCard(card = other, blank, turn = 0) { other = card; const t = tiles.card; if (!t || !card) return;
  const map = t.f.material.map, g = map.image.getContext('2d'), f = fit(card); g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 68, 84); if (words.two === 'free') swapMark(g);
  if (!blank) drawTwig(g, f.u, (q, r) => { const [x, y] = toXY(q, r); return [34 + (x - f.x) * f.u, f.cy - (y - f.y) * f.u]; }, card, hand === 'B' ? 'A' : 'B', [], 1.2, turn);
  map.needsUpdate = true; poke(now() + 0.03); }
export function swapTwigs(mine, tile, who, calm) { // the tile's twig goes onto the pot and the pot's onto the tile
  endWay();
  if (fly) land(); if (calm) { hand = who; drawCard(tile); return drawPot(mine); }
  if (!flyers) flyers = [0, 1].map(() => { const m = mesh(scene, new T.PlaneGeometry(WIDE, WIDE), flat(sheet(560, 560, () => {}), { depthTest: false }), false, false); m.renderOrder = 9; m.visible = false; return m; });
  const [sx, sy] = potPoint(0, MID), onPotAt = [sx / K - ox, sy / K, U * S0 * F.pot], onTile = (c) => { const f = fit(c); return [45 - f.x * f.u, F.card - 42 + f.cy - (MID - f.y) * f.u, f.u]; };
  [[mine, who], [tile, who === 'B' ? 'A' : 'B']].forEach(([card, w], i) => { const map = flyers[i].material.map, g = map.image.getContext('2d'), u = 560 / WIDE; g.clearRect(0, 0, 560, 560); drawTwig(g, u, (q, r) => { const [x, y] = toXY(q, r); return [280 + x * u, 280 - (y - MID) * u]; }, card, w); map.needsUpdate = true; });
  hand = who; drawPot(BARE, ['0,0']); drawCard(tile, true); fly = { t: now(), mine, way: [[onTile(mine), onPotAt], [onPotAt, onTile(tile)]] }; poke(fly.t + 0.3); }
function land() { drawPot(fly.mine); }
let cardWig = null; export function wiggleCard() { if (!tiles.card || !other || !Object.keys(other.buds).length) return; cardWig = { t: now() }; poke(cardWig.t + 0.7); } // the buds of the twig on the tile shake their heads
export const shakeCard = () => { if (tiles.card) { tiles.card.shake = now(); poke(now() + 0.7); } };

// ---------- goals ----------
let big = 1; // on a level that is drawn small the goals are drawn larger, as far as they have room; where they sit doesn't change
function bigger() { const p = ['drops', 'nests', 'stones', 'blooms'].flatMap((k) => (level[k] || []).map((x) => toXY(...x))); let d = 9; p.forEach((a, i) => p.slice(0, i).forEach((b) => { d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1])); })); return Math.max(1, Math.min(1.25, 33 / F.S, d / 1.35)); }
let dropK = 1; // the drops are bigger still, unless a bird or another goal sits right below them
function dropSize() { const D = (level.drops || []).map((p) => toXY(...p)), P = ['nests', 'stones', 'blooms'].flatMap((k) => (level[k] || []).map((p) => toXY(...p))).concat(D); let d = 9; D.forEach((a) => P.forEach((b) => { if (a[0] !== b[0] || a[1] !== b[1]) d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1])); })); const g = E.grow(level, level.solution), near = g.history[g.history.length - 1].some((b) => D.some((a) => { const [x, y] = toXY(b.q, b.r), e = Math.hypot(a[0] - x, a[1] - y); return e > 0.1 && e < 1.1; })); /* a flower of the answer right beside a drop: its face stays clear */ return Math.max(big, d < 1.2 ? 1 : near ? 1.14 : 1.32); }
function buildGoals() {
  const old = Object.fromEntries(goals.map((g) => [g.t + g.k, g])), deep = -WALL / WMIN * S0 + 0.05; goals = [];
  const G = (t, q, r, o) => { const [x, y] = toXY(q, r), k = key(q, r), was = old[t + k]; const g = Object.assign({ t, k, x, y, v: tw(0), hitAt: -99, tip: 0 }, was ? { v: was.v, tip: was.tip, hitAt: was.hitAt, on: was.on, s: was.s, full: was.full, from: was.from, shine: was.shine, lift: was.lift, look: was.look } : {}, o); goals.push(g); return g; };
  const ledge = (x, y, w, out = 0) => toy(plant, new RoundedBoxGeometry(w, 0.15, deep + 0.42 + out, 3, 0.07), '#e08a45', { top: 1 }).position.set(x, y - 0.03, (0.42 + out - deep) / 2);
  const peg = (x, y, z, k = 1) => { const far = deep + z, pin = mesh(plant, new T.CylinderGeometry(0.035, 0.035, far, 6), std('#8a4a2a'), false); pin.rotation.x = Math.PI / 2; pin.position.set(x, y, z - far / 2); toy(plant, new T.SphereGeometry(0.095 * k, 12, 9), '#ff7a3d', { gloss: 0.9 }).position.set(x, y, z); };
  const pr = []; for (let i = 0; i <= 17; i++) { const t = i / 17 * Math.PI; pr.push(new T.Vector2(Math.max(0, Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15) * 0.43), Math.cos(t) * 0.5 + 0.02)); }
  const dg = new T.LatheGeometry(pr.reverse(), 20), th = new T.CylinderGeometry(0.034, 0.034, 1, 6);
  for (const [q, r] of level.drops || []) { const g = G('drop', q, r), p = new T.Group(); g.lift = g.lift || tw(0); p.position.set(g.x, g.y + 1.48, 0); plant.add(p); peg(g.x, g.y + 1.48, 0);
    const lvl = { value: -1 }, water = std('#fff', { gloss: 1, top: 0, shade: 0 }), was = water.onBeforeCompile; // blue below the water line, pale glass above; the line rocks while it rises
    water.onBeforeCompile = (s) => { was(s); s.uniforms.uL = lvl; s.uniforms.uT = uni.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uL,uT;').replace('#include <color_fragment>', 'float wl=uL+.035*sin(vP.x*11.+uT*7.),w=smoothstep(wl+.01,wl-.01,vP.y); diffuseColor.rgb=mix(vec3(.70,.86,1.),mix(vec3(.0,.20,.95),vec3(.02,.55,1.),smoothstep(-.3,.25,vP.y-vP.x*.6)),w); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.80,1.),smoothstep(.055,.045,abs(vP.y-wl+.03))*step(-.45,uL)*step(uL,.45));').replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vec3(.62,.93,1.),.85*(1.-smoothstep(.1,.62,dot(normal,normalize(vViewPosition)))));\n#include <opaque_fragment>'); }; water.customProgramCacheKey = () => 'water';
    g.i = line(mesh(p, dg, water, true, false), 1.1); g.th = mesh(p, th, std('#fff4d6'), false, false); line(g.th, 0.7); g.p = p; g.lvl = lvl; }
  for (const [q, r] of level.stones || []) { const g = G('stone', q, r, { v: null }), s = new T.SphereGeometry(0.5, 20, 14), P = s.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1.0 + 0.13 * Math.sin(v.x * 4.2 + 0.8) * Math.cos(v.y * 5 + 0.6), e = 0.88; const f = (a) => Math.sign(a) * Math.pow(Math.abs(a) * 2, e) / 2; P.setXYZ(i, f(v.x) * k * 1.06, f(v.y) * k * 0.86, f(v.z) * k * 0.8); } s.computeVertexNormals(); { const N = s.attributes.normal; for (let j = 0; j <= 14; j++) { const a = j * 21, b = a + 20; const n = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
    toy(plant, s, '#fff', { map: sheet(256, 128, (c) => { c.fillStyle = '#c3cae0'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#dde2f0'; for (const [x, y, a, b] of [[52, 46, 17, 9], [78, 62, 7, 5]]) { c.beginPath(); c.ellipse(x, y, a, b, 0.1, 0, 7); c.fill(); } c.strokeStyle = '#8f98b8'; c.lineWidth = 3.5; c.lineCap = c.lineJoin = 'round'; for (const l of [[[84, 38], [78, 46], [84, 53]], [[44, 74], [52, 71], [57, 77]]]) { c.beginPath(); l.forEach((a, i) => (i ? c.lineTo(...a) : c.moveTo(...a))); c.stroke(); } }) }).position.set(g.x, g.y, 0.05); ledge(g.x, g.y - 0.42, 1.0); }
  const straw = ['#b8652a', '#dc8f45', '#f6b868'].map((c) => new T.Color(c)), O = new T.Object3D(), egg = new T.SphereGeometry(0.155, 11, 8); egg.scale(1, 1.24, 1); const shellM = std('#fff', { gloss: 0.8, map: sheet(128, 64, (c) => { c.fillStyle = '#9ff2dc'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#3fb39c'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(rnd() * 128, 8 + rnd() * 48, 2.2, 1.8, 0, 0, 7); c.fill(); } }) });
  for (const [q, r] of level.nests || []) { const g = G('nest', q, r), N = g.p = new T.Group(); N.position.set(g.x, g.y, 0); N.scale.setScalar(0.92 * big); plant.add(N); rnd(hash(q, r)); const parts = []; // three fat rings of straw and a few loose ends
    [[0.3, -0.2, 0.11, 0], [0.4, -0.05, 0.12, 1], [0.45, 0.1, 0.105, 2]].forEach(([R0, y, r0, c]) => { O.position.set(0, y, 0); O.rotation.set(Math.PI / 2, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); parts.push([new T.TorusGeometry(R0, r0, 7, 19), O.matrix.clone(), straw[c]]); });
    for (const [x, y, a, c] of [[-0.5, 0.0, 0.5, 2], [0.52, -0.02, -0.55, 1], [-0.3, -0.2, -0.35, 2], [0.28, -0.14, 0.3, 2]]) { O.position.set(x, y, 0.28 - Math.abs(x) * 0.4); O.rotation.set(0, 0, Math.PI / 2 + a); O.updateMatrix(); parts.push([new T.CapsuleGeometry(0.045, 0.26, 3, 6), O.matrix.clone(), straw[c]]); }
    mesh(N, merge(parts), std('#fff', { vertexColors: true, gloss: 0.25 })); parts.forEach((p) => p[0].dispose());
    g.eggs = [0, 1, 2].map(() => line(mesh(plant, egg, shellM), 0.85)); g.eggs.forEach((e) => e.scale.setScalar(big)); ledge(g.x, g.y - 0.36 * big, big, NEST_Z); g.look = g.look || [0, 0.2]; g.bird = bird(); g.bk = big * ((level.drops || []).some((d) => { const p = toXY(...d); return Math.abs(p[0] - g.x) < 0.6 && p[1] > g.y && p[1] - g.y < 1.2; }) ? 0.76 : 1); /* under a drop sits a smaller one */ g.bird.scale.setScalar(g.bk); plant.add(g.bird); }
  for (const [q, r] of level.blooms || []) { const g = G('bloom', q, r), z = pos(q, r).z, p = g.p = new T.Group(); g.shine = g.shine || tw(0); p.position.set(g.x, g.y + 0.5 * big, z + 0.6); p.scale.set(big, big, 1); plant.add(p); // hangs from its peg, so it can swing
    g.m = std('#fff', { gloss: 0.9 }); const o = toy; line(mesh(p, new T.TorusGeometry(0.5, 0.08, 10, 34), g.m), 1.1).position.y = -0.5; peg(g.x, g.y + 0.5 * big, z + 0.68); } }
// A small round bird for each nest: one mesh; the wings and the eyes move in the shader
let birdGeo = null;
function bird() { if (!birdGeo) { const M = (x, y, z, sx = 1, sy = 1, sz = 1, rz = 0, rx = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), V(sx, sy, sz)), C = (c) => new T.Color(c), b = new T.SphereGeometry(1, 15, 10), s = new T.SphereGeometry(1, 8, 6), e = new T.SphereGeometry(1, 11, 6), A = '#ffc21f', L = '#ffdd5c', parts = [
    [b, M(0, 0, 0, 0.31, 0.3, 0.28), C(A), 0, 1], [s, M(0, -0.12, 0.1, 0.23, 0.19, 0.2), C('#fff6df'), 0, 0], [s, M(0.05, 0.33, 0, 0.05, 0.12, 0.05, -0.5), C(L), 0, 1], [s, M(-0.03, 0.34, 0, 0.05, 0.13, 0.05, 0.25), C(L), 0, 1],
    [s, M(-0.3, -0.05, 0.02, 0.1, 0.2, 0.14, -0.35), C('#f59a00'), 1, 1], [s, M(0.3, -0.05, 0.02, 0.1, 0.2, 0.14, 0.35), C('#f59a00'), -1, 1], [s, M(0, 0.0, 0.29, 0.085, 0.06, 0.11), C('#ff6a1f'), 0, 0.8],
    ...[-1, 1].flatMap((a) => [[e, M(a * 0.125, 0.1, 0.225, 0.105, 0.12, 0.05), C('#ffffff'), 2, 0.6], [e, M(a * 0.115, 0.09, 0.268, 0.058, 0.07, 0.02), C('#1c0d26'), 3, 0], [s, M(a * 0.115 - 0.02, 0.118, 0.288, 0.019, 0.021, 0.008), C('#ffffff'), 3, 0]])];
    birdGeo = merge(parts); const a = []; for (const p of parts) for (let i = 0; i < p[0].attributes.position.count; i++) a.push(p[3], p[4]); birdGeo.setAttribute('aB', new T.Float32BufferAttribute(a, 2)); }
  const u = { uFlap: { value: 0 }, uLid: { value: 1 }, uBig: { value: 1 }, uLook: { value: new T.Vector2() } }, head = `attribute vec2 aB; uniform float uFlap,uLid,uBig; uniform vec2 uLook;
vec3 bp(vec3 p){ if(abs(abs(aB.x)-1.)<.1){ vec2 c=vec2(-aB.x*.26,.08),q=p.xy-c; float a=-aB.x*uFlap,cs=cos(a),sn=sin(a); p.xy=c+vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs)*(1.+.25*min(1.,abs(uFlap))); } if(aB.x>1.5){ p.xy=mix(vec2(sign(p.x)*.12,.1),p.xy,uBig); p.y=(p.y-.1)*uLid+.1; if(aB.x>2.5) p.xy+=uLook; } return p; }\n`;
  const mat = std('#fff', { vertexColors: true, gloss: 0.35 }), was = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { was(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', 'vec3 transformed=bp(position);'); }; mat.customProgramCacheKey = () => 'bird';
  const m = mesh(new T.Group(), birdGeo, mat, true, false); m.userData.keepGeo = true; m.u = u; m.removeFromParent(); return m; }
const DULL = new T.Color('#c08a5c'), GOLD = new T.Color('#ffc81f');
export function setRings({ buds, open }, mode) { // after setPlant: a ring shines once a bud ends in it; a stem that only passes rocks it
  for (const g of goals) { if (g.t !== 'bloom') continue; const lit = !!open && buds.some((b) => key(b.q, b.r) === g.k); if (lit === !!g.shine.b) continue; const st = lit ? Math.max(now(), g.v.t) + 0.05 : now() + 0.05;
    go(g.shine, lit ? 1 : 0, st, mode === 'now' ? 0.15 : 0.4); if (lit && mode !== 'now') { g.hitAt = st; fire(st, 'bell', g); poke(st + 3); } } }
export const rings = () => goals.filter((g) => g.t === 'bloom').map((g) => ({ k: g.k, lit: !!g.shine.b, touched: !!g.v.b, shine: val(g.shine, now()), swing: g.p.rotation.z }));
const DRY = 0.74; // an empty drop is smaller than a full one: a stem that passes one step beside it must not look as if it touched it
function poseGoals(t) {
  for (const g of goals) { if (!g.v) continue; const v = val(g.v, t), dt = t - g.hitAt, sw = dt > 0 && dt < 3 ? Math.sin(dt * 7.5) * Math.exp(-dt * 2) * 0.2 : 0;
    if (g.t === 'drop') { const up0 = 0.2 + 0.6 * Math.max(0, Math.cos(g.tip * Math.PI / 3)), up = up0 + (0.82 - up0) * val(g.lift, t), y = -1.48 + (up + 0.35 * (dropK - 1)) * v; const sk = t - (g.shake || -99); g.p.rotation.z = sw + (sk < 0.65 ? 0.13 * Math.sin(sk * 24) * Math.exp(-sk * 5) : 0); g.p.position.z = 0.55 * v + 0.2 * val(g.lift, t); /* a full drop comes in front of the plant */ g.i.position.y = y; const j = dt > 0.1 && dt < 1.1 ? 0.2 * Math.sin((dt - 0.1) * 15) * Math.exp(-(dt - 0.1) * 4.5) : 0; const sz = dropK * (DRY + (1 - DRY) * v); g.i.scale.set(sz * (1 + j), sz * (1 - j), sz * (1 + j)); g.lvl.value = -0.55 + v * 1.12; const l = Math.max(0.05, -y - 0.5 * sz); g.th.scale.y = l; g.th.position.y = -l / 2; }
    else if (g.t === 'bloom') { const s = val(g.shine, t); g.p.rotation.z = dt > 0 && dt < 3 ? Math.sin(dt * 8) * Math.exp(-dt * 1.7) * (g.shine.b ? 0.55 : 0.28) : 0; g.m.color.copy(DULL).lerp(GOLD, s); }
    else poseNest(g, t); } }
const EGGS = [[-0.27, 0.2, 0.24], [0.02, 0.1, -0.1], [0.28, 0.2, 0.23]], LAND = [0, 0.37, -0.33], part = (s, a, b) => Math.min(1, Math.max(0, (s - a) / (b - a))), soft = (x) => x * x * (3 - 2 * x), ROCK = 1.6;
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
    const x = nx + ax * cs - ay * sn, y = ny + ax * sn + ay * cs, z = hz + (0.75 - hz) * roll; e.position.set(x + (land + LAND[i] - x) * fall, y + (floor - y) * fall * fall, z + LAND[i] * 0.3 * fall + NEST_Z * (1 - fall)); e.rotation.z = tilt - hx + 1.4 * roll + 3.1416 * fall; });
  poseBird(g, t, tilt, nx, ny); }
// The bird sits behind its eggs and looks at the plant. A knock throws it up with wide eyes and beating wings; it comes down on the high side of the tipped nest and stays uneasy until the nest is level again.
function poseBird(g, t, tilt, nx, ny) { const b = g.bird, u = b.u, s = g.s, up = part(s, 0.05, 0.35), down = soft(part(s, 0.9, 1.6)), k = soft(up), air = g.on && g.hitAt >= 0 && s < 1.7 ? k * (1 - down) : 0;
  const rest = [nx - Math.sin(tilt) * 0.36 * big, ny + 0.46 * big - 0.42 * (big - g.bk), NEST_Z + 0.04 * big], perch = [nx + 0.24 * big, ny + 0.66 * big, NEST_Z + 0.05], m = down || (g.on && s >= 1.6 ? 1 : 0), w = s >= 1.6 ? 1 : g.on ? m : soft(part(s, 0.3, 1.6));
  b.position.set(rest[0] + (perch[0] - rest[0]) * w, rest[1] + (perch[1] - rest[1]) * w + 0.42 * big * Math.sin(Math.PI * Math.min(1, part(s, 0.05, 1.6))) * (g.hitAt >= 0 || !g.on ? 1 : 0), rest[2] + (perch[2] - rest[2]) * w);
  u.uFlap.value = air > 0.02 ? 1.5 + 0.9 * Math.sin(t * 42) * air : 0.35 * w; u.uBig.value = 1 + 0.22 * Math.max(air, w); const d = t - winkAt; u.uLid.value = d >= 0 && d < 0.16 ? 0.12 : 1; b.rotation.z = -0.1 * w + tilt * 0.25 * (1 - w);
  const h = t - (g.cheer || -99), hop = h > 0 && h < 1.2 ? Math.abs(Math.sin(h * 7.85)) * (1 - h / 1.2) : 0; b.position.y += hop * 0.22 * big; if (hop) u.uFlap.value = 1.2 * hop; const sq = 1 - 0.12 * hop; b.scale.set(g.bk * (2 - sq), g.bk * sq, g.bk);
  let w0 = watch[0]; for (const x of watch) if (x[0] <= t) w0 = x; const lx = w0[1] - g.x, ly = w0[2] - g.y - 0.5, ll = Math.max(0.8, Math.hypot(lx, ly)), ease1 = still.matches ? 1 : 1 - Math.exp(-Math.min(0.1, Math.max(0, t - (g.lookAt || 0))) * 11); g.lookAt = t; g.look[0] += (lx / ll - g.look[0]) * ease1; g.look[1] += (ly / ll - g.look[1]) * ease1; // its eyes follow the newest tip
  u.uLook.value.set(g.look[0] * 0.042, g.look[1] * 0.045); }
export const life = () => ({ bits: bits.length, drawn: flecks.count, mood, eye: uni.uEye.value, squash: pot.scale.y / pot.scale.x });
export const birds = () => goals.filter((g) => g.bird).map((g) => ({ k: g.k, x: g.bird.position.x, y: g.bird.position.y, flap: g.bird.u.uFlap.value, lid: g.bird.u.uLid.value, look: g.bird.u.uLook.value.toArray() }));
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
export const soilPoint = () => onScreen(0, 0.3 * uni.uSeed.value, 0); // the middle of the bud in the soil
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
export const setZoom = (v, d) => go(zoom, v, now(), d, true), setLight = (v, d) => go(light, v, now(), d, true), setBloom = (v, d, wait = 0) => { go(bloom, v, now() + wait, d); if (!v) { bits = []; for (const g of goals) g.cheer = -99; } else if (d && !still.matches) { bits = bits.filter((b) => b.c === 'drop'); petals(now() + wait); squash(0.6, wait + 0.05); goals.filter((g) => g.bird).forEach((g, i) => { g.cheer = now() + wait + 0.1 + i * 0.16; poke(g.cheer + 1.25); }); } };
export const squash = (k = 1, wait = 0) => { if (still.matches) return; squashAt = now() + wait; squashBy = 0.075 * k; poke(squashAt + 0.55); }; // the pot gives way a little and springs back; its foot stays where it is
function idle() { clearTimeout(idleT); if (still.matches || kit.quiet) return; idleT = setTimeout(() => { if (away || raf || kit.quiet || still.matches || !level || document.hidden) return; winkAt = now(); poke(winkAt + 0.17); }, (4300 + Math.random() * 2600) * slow); } // long after the last movement everything with eyes blinks once; between two blinks nothing is drawn
export const zoomed = () => val(zoom, now());
const done = tw(0); // 1 once the replay is over: only then does Again come up
export const setDone = (v, d = 0.35, wait = 0) => go(done, v, now() + wait, d);
export const againUp = () => val(done, now()) > 0.95;
const row = tw(0); export const setRow = (v, d) => { if (row.b !== v || !d) go(row, v, now(), d, true); }, rowUp = () => val(row, now()); // the play tile and the days: up once there is a stem
const skip = tw(0), fold = tw(0); export const setSkip = (v, d = 0.3) => go(skip, v, now(), d);
export const levelNests = (d) => { const t = now(); for (const g of goals) if (g.t === 'nest' && g.v && g.v.b) { go(g.v, 0, t, d, false); g.hitAt = -99; } poke(t + d + 0.1); }; // on a win the eggs are back before the replay starts
export const setFold = (v, d) => { if (fold.b !== v || !d) go(fold, v, now(), d, true); }; // the whole plant sinks into the soil in one move
export const showLine = (v, d) => go(texts.line.fade, v, now(), d);
export const press = (id, v) => tiles[id] && go(tiles[id].sink, v, now(), v ? 0.05 : 0.16);
export const mark = (id, lit, dim) => { const t = tiles[id]; if (!t) return; t.lit = lit; t.dim = dim; t.wear(lit ? 'gold' : dim ? 'dim' : t.coat); poke(now() + 0.03); };
const playRows = (parts) => { const w0 = rowsOf(parts, F.lw), b = blocks([F.rx, F.ry, F.S]); if (meet(rowBoxes(w0), b)) for (const w of [262, 228, 200, 146]) { const r = rowsOf(parts, w); if (w < F.lw && r.length < 4 && !meet(rowBoxes(r), b)) return r; } if (w0.length < 3) return w0; let best = w0; for (const w of [262, 300, 328, 356]) { const r = rowsOf(parts, w); if (w > F.lw && r.length < best.length && !meet(rowBoxes(r), b) && !meet(rowBoxes(r), stood([F.rx, F.ry, F.S]))) best = r; } return best; }; // F.lw suits every line of the level; three rows may be wider where these words keep clear of the goals
export const setLine = (parts, won, hot) => { shown = won ? rowsOf(parts, F.wlw) : playRows(parts); texts.line.draw((g) => { if (!shown.length) return; const W = shown.map((r) => long(r)), wide = Math.max(...W), x0 = (won ? 195 - wide / 2 : 31) - 14; g.fillStyle = 'rgba(24,26,96,.5)'; box(g, x0 - 9, 21 - F.ls * 0.98, wide + 18, F.lh * (shown.length - 1) + F.ls * 1.46, 11); g.fill();
  shown.forEach((s, i) => { let x = x0 + (won ? (wide - W[i]) / 2 : 0); g.font = txt(F.ls); for (const w of s.split(/(nests?)/)) { g.fillStyle = hot && /^nests?$/.test(w) ? '#ffd84a' : '#fff'; g.fillText(w, x, 21 + i * F.lh); x += long(w); } }); }); };
export const rowsFor = (parts) => playRows(parts).length;
// The count. tick() before setCount: a stem has just been painted, so the number goes up by one with a small pop. Two stems in one quick move are counted one after the other.
const cnt = { n: 0, of: 0, on: 0, k: 1, at: -9, pop: false, due: -9, q: [], tick: false }, POP = 0.28, GAP = 0.13; // on: the number that stands there now
const inkCount = (n, k) => { cnt.on = n; cnt.k = k; texts.count.draw((g, w, h) => { const z = F.low ? 28 : 33, none = n >= cnt.of; g.translate(w / 2, h / 2); g.scale(k, k); g.textAlign = 'center'; g.font = fat(z); g.fillStyle = none ? '#a08bd8' : '#4329ad'; g.fillText(Math.max(0, cnt.of - n), 0, z * 0.36); }); }; // the bar says how many are left
export const tick = () => { cnt.tick = true; };
export function setCount(n, of) { const same = of === cnt.of, up = cnt.tick && same && n === cnt.n + 1; cnt.tick = false; if (same && n === cnt.n && (cnt.pop || cnt.q.length)) return; cnt.n = n; cnt.of = of;
  if (up) { cnt.due = Math.max(now(), cnt.due + GAP); cnt.q.push([cnt.due, n]); return poke(cnt.due + POP); } cnt.q = []; cnt.pop = false; inkCount(n, 1); }
function poseCount(t) { if (cnt.q.length && t >= cnt.q[0][0]) { cnt.on = cnt.q.shift()[1]; cnt.at = t; cnt.pop = true; } if (!cnt.pop) return; const x = (t - cnt.at) / POP; if (x >= 1) cnt.pop = false; inkCount(cnt.on, x >= 1 ? 1 : 1 + 0.55 * Math.sin(Math.PI * Math.sqrt(Math.max(0, x)))); }
export const counting = () => ({ n: cnt.on, size: cnt.k, joint: knot && key(...knot.p) });
export const shakeCount = () => { texts.count.shake = now(); poke(now() + 0.45); };
export const setSound = (on) => { tiles.sound.wear(on ? 'blue' : 'mute'); poke(now() + 0.03); };
export function rects() { const o = {}, r = (x, y, w, h) => ({ x: (x - w / 2 + ox) * K, y: (y - h / 2) * K, w: w * K, h: h * K }); const m = 44 / K; for (const k in tiles) { const t = tiles[k]; o[k] = r(t.px, t.py, Math.max(m, t.w + 4), Math.max(m, t.h + 6)); } return o; }

let ahead = false; function poseAt(t) { const u = until; ahead = t > now() + 1; pose(t); if (ahead) until = Math.min(until, Math.max(u, now() + 0.1)); ahead = false; } // the shelf sets the clock a minute on for its pictures; nothing may start there, or the shelf keeps drawing until that minute is over
function pose(t) {
  uni.uT.value = t; uni.uR.value = val(thick, t); uni.uB.value = val(bloom, t);
  { const glad = uni.uB.value > 0.5, shut = !glad && !still.matches && (t < napTill || (t >= winkAt && t < winkAt + 0.15)), m = glad ? 2 : shut ? 1 : 0; uni.uGlad.value = glad ? 1 : 0; uni.uEye.value = shut ? 0 : 1; if (m !== mood && !fly && !wig && !wet.visible) { mood = m; if (lastCard) drawPot(lastCard, lastHide); drawCard(); } }
  const z = val(zoom, t), m = (a, b) => a + (b - a) * z, root = at(m(F.rx, F.wx), m(F.ry, F.wy), 0), p = m(F.pot, F.wpot);
  pot.position.copy(root); pot.position.y = -POT_H * F.pot + POT_H * p; pot.scale.setScalar(p); { const q = t - squashAt; if (q > 0 && q < 0.55) { const s = squashBy * Math.sin(q * 17) * Math.exp(-q * 6.5); pot.scale.set(p * (1 + s * 0.6), p * (1 - s), p * (1 + s * 0.6)); pot.position.y -= POT_H * p * s; } } plant.position.copy(pot.position); plant.scale.setScalar(m(F.S, F.wS) / S0);
  gobo.position.x = val(light, t) * 6.5; 
  const down = 1 - val(row, t); for (const k in tiles) { const q = tiles[k], s = val(q.sink, t), low = k === 'play' || k.startsWith('day'), away = Math.max(low ? down : 0, q.out === 'won' ? 1 - val(done, t) : q.out === 'skip' ? 1 - val(skip, t) : q.out ? Math.min(1, z * 2) : 0), d = low || q.out === 'won' || q.out === 'skip' ? [0, 130] : q.out || [0, 0]; q.m.visible = away < 0.99; q.m.position.copy(at(q.px + d[0] * away, q.py + d[1] * away, q.Z)); q.m.position.y -= s * 0.09; q.m.scale.set(1 - s * 0.03, 1 - s * 0.07, 1); if (k === 'card') { const e = t - (q.shake || -99); q.m.rotation.z = e < 0.65 ? 0.13 * Math.sin(e * 24) * Math.exp(-e * 4.5) : 0; } }
  { const w = val(done, t), up = still.matches ? w : w <= 0 ? 0 : 1 + 2.2 * (w - 1) ** 3 + 1.2 * (w - 1) ** 2, sh = t - texts.count.shake; for (const id of ['tops', 'goals', 'count']) { const m = texts[id].m; m.material.opacity = 1 - w; m.visible = w < 0.99; } texts.count.m.position.x = texts.count.home.x + (sh < 0.4 ? Math.sin(sh * 48) * 0.12 * (1 - sh / 0.4) : 0);
    const r = texts.ribbon.m; r.visible = w > 0.01; r.material.opacity = Math.min(1, w * 3); r.scale.setScalar(0.5 + 0.5 * up); const y = texts.rays.m; y.visible = w > 0.01; y.material.opacity = w; y.rotation.z = -0.5 * val(bloom, t) - 0.25 * w; const q = val(done, t) || val(skip, t) || (z > 0 ? Math.min(1, z * 2) : 0); for (const id of ['bar', 'panel', 'print', 'track']) { const m = texts[id].m; m.material.opacity = id === 'track' ? 1 - q : 1; m.visible = m.material.opacity > 0.01; } }
  { const f = val(fold, t); sprout.visible = sprout.visible && f < 0.995; for (const x of [stems, tufts, flowers]) { x.m.visible = f < 0.995; x.m.scale.set(1 - 0.6 * f, Math.max(0.01, 1 - f), 1); } } texts.line.m.material.opacity = val(texts.line.fade, t);
  poseSprout(t); poseCount(t); poseTally(t); poseWay(t); poseHand(t); poseGoals(t); posePuffs(t); poseBits(t); if (kit.pose) kit.pose(t); }

// ---------- frames, only while something moves ----------
let until = 0, raf = 0, lastT = 0, stepQ = 0, bad = 0, good = 0, fN = 0; const lock = opts.has('q'), LADDER = [[2, 40, 1], [1.5, 40, 1], [1, 40, 1], [1, 24, 1], [1, 14, 1], [1, 14, 3]];
export const fitNow = () => ({ pot: F.pot, one: F.one, edge: (F.shelf + (CAM + POT_H * F.pot) * (D / (D - FRONT) - 1) * S0) * K, foot0: F.shelf * K, count: [(BAR.left[0] + ox) * K, (F.top + 21) * K, (BAR.left[0] + BAR.left[1] + ox) * K, (F.top + 21 + F.bh) * K], tally: tally.now, drawn: { w: F.bw * K, h: F.bt * K, day: F.dt * K }, rows: shown.length, foot: F.line + 21 + (shown.length - 1) * F.lh + F.ls * 0.3, win: { S: F.wS, top: F.wtop * K, foot: (F.line + 21 + (shown.length - 1) * F.lh + F.ls * 0.3) * K, pot: F.wy * K }, S: F.S, was: F.was, rx: F.rx, lw: F.lw, K, ox, potLeft: (F.rx - POT_R * S0 * F.pot + ox) * K, potRight: (F.rx + POT_R * S0 * F.pot + ox) * K });
export const stats = { frames: [], scripts: [], calls: 0, tris: 0, draws: 0, first: 0, get step() { return stepQ; }, textures: () => ({ pot: [TW, TH], wall: [1024, 1024], bump: [512, 512], shadow: sun.shadow.mapSize.toArray(), count: R.info.memory.textures }), get px() { return R.getPixelRatio(); } };
function quality() { const [p, n] = LADDER[stepQ]; R.setPixelRatio(Math.min(p, devicePixelRatio || 1)); lod(Math.min(1, n / 32)); size(); }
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
  if (!stats.first) { flecks.setMatrixAt(0, new T.Matrix4().makeScale(0, 0, 0)); flecks.instanceMatrix.needsUpdate = true; flecks.count = 1; flecks.visible = true; } // the splash's shader is made with the first picture, not in the middle of the first win (it cost up to half a second on a slow phone)
  R.info.reset(); R.render(scene, cam); stats.calls = R.info.render.calls; stats.tris = R.info.render.triangles; stats.draws++; if (!stats.first) { stats.first = performance.now(); document.documentElement.classList.add('on'); }
  stats.scripts.push(performance.now() - c0); if (stats.scripts.length > 2000) stats.scripts.splice(0, 1000);
  if (t < until || cues.length) { if (!raf) raf = requestAnimationFrame(frame); } else if (!raf) idle(); }

function size() { R.setSize(innerWidth, innerHeight, false); canvas.style.height = innerHeight + 'px'; } // a fixed height: the picture doesn't stretch before the next refit
export const drawNow = () => { if (level && !away) { cancelAnimationFrame(raf); frame(); } }; // in the same frame as a resize, so no empty picture shows
export const gone = () => lost;
function shift(d) { // everything that has a time moves on by the time away, so nothing jumps
  const w = (o) => { o.t += d; };
  for (const l of [seed0, ...limbs.values()]) { w(l.g); w(l.u); l.w = [l.w[0] + d, l.w[1], l.w[2] + d, l.w[3]]; if (l.way) l.way = [l.way[0] + d, l.way[1]]; l.tufts.forEach((f) => w(f.g)); }
  if (way) { way.t += d; way.end += d; uni.uWay.value = way.end; }
  for (const p of puffing) p.t += d; for (const b of bits) b.t += d; watch = watch.map(([a, ...b]) => [a + d, ...b]); winkAt += d; napTill += d; squashAt += d; for (const f of blooms.values()) w(f.g); for (const g of goals) { if (g.lift) w(g.lift); if (g.shake) g.shake += d; if (g.v) w(g.v); if (g.shine) w(g.shine); if (g.hitAt > 0) g.hitAt += d; if (g.cheer > 0) g.cheer += d; }
  [thick, zoom, light, bloom, done, skip, fold, row, aimed, ...kit.tws, ...cues].forEach(w); nodAt += d; for (const o of [wig, ghost, fly, cardWig, flash1]) if (o) w(o); for (const k in texts) { w(texts[k].fade); texts[k].shake += d; } for (const k in tiles) { w(tiles[k].sink); if (tiles[k].shake) tiles[k].shake += d; } until += d; write(); }
const leave = () => { if (!away) away = now(); };
function back() { if (lost || document.hidden) return; if (away) { const d = now() - away; away = 0; shift(d); lastT = 0; } poke(now() + 0.05); }
document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; leave(); });
canvas.addEventListener('webglcontextrestored', () => { lost = false; sun.shadow.map = null; size(); back(); });
export function refit() { // only the height changed a little (a phone's address bar): move things, build nothing
  if (!level || innerWidth !== seen[0] || Math.abs(innerHeight - seen[1]) > 170) return false; if (innerHeight === seen[2]) return true;
  const l = F.line, tp = F.top, lw = F.low; measure(); if (F.low !== lw) return false; view(); seen[2] = innerHeight; // another bar is built, not moved
  for (const k in tiles) tiles[k].py = k === 'card' ? F.card : k in F.bx ? (k in SIGN && (k === 'shelf' || k === 'sound') ? topRow(k) : F.upper) : tiles[k].out === 'won' || tiles[k].out === 'skip' ? F.end : F.tiles;
  for (const k in texts) { const t = texts[k]; if (t.put) { t.put(); continue; } t.box[1] += k === 'track' ? F.tiles - t.box[1] : k === 'rays' ? (F.wtop + F.wy) / 2 - t.box[1] : k === 'line' ? F.line - l : F.top - tp; t.home.copy(at(...t.box)); t.m.position.copy(t.home); }
  shelf.position.set(F.cx, -POT_H * F.pot - 4, shelf.position.z); size(); poke(now() + 0.05); return true; }
let seen = [0, 0, 0]; // window width and height at the last build, height at the last refit
function fresh(lv) { way = null; level = lv; limbs = new Map(); blooms = new Map(); goals = []; puffing = []; bits = []; watch = [[0, 0, 0.2]]; winkAt = squashAt = -99; napTill = still.matches ? 0 : now() + 0.9; thick = tw(1); other = null; cardWig = null; flash1 = null; unghost(); if (fly) land(); species(lv.species || lv.id); poke(napTill + 0.03); keepOff = [...(lv.drops || []).map((p) => [...toXY(...p), 0.5, 0.52]), ...(lv.drops || []).map((p) => [...toXY(...p), 0, 0.6, key(...p)]), ...(lv.nests || []).map((p) => [...toXY(...p), 0.05, 0.62]), ...(lv.blooms || []).map((p) => [...toXY(...p), 0, 0.5])].map(([x, y, h, far, k]) => [x, y + h, far, k]); }
export function build(lv, say) { // everything that depends on the level or the window
  const same = level === lv && !kit.lent; kit.lent = false; words = say; if (same) level = lv; else fresh(lv);
  seen = [innerWidth, innerHeight, innerHeight]; measure(); const drop = (g, keep = []) => [...g.children].forEach((c) => { if (!keep.includes(c)) { g.remove(c); c.traverse((o) => { if (o.userData.line) return; o.dispatchEvent({ type: 'gone' }); if (o.geometry && !o.userData.keepGeo) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== wallMap && o.material.map !== plateMap) o.material.map.dispose(); o.material.dispose(); } }); } });
  drop(room); drop(gobo); drop(plant, [stems.m, tufts.m, flowers.m, crumbs, flecks, sprout]); for (const k in tiles) if (!same) delete tiles[k];
  view(); big = bigger(); dropK = dropSize(); uni.uSeed.value = seedSize(); if (!pot.children.length) buildPot(); buildRoom(); buildGoals(); kit.goals = new T.Group(); kit.goals.add(...plant.children.filter((c) => ![stems.m, tufts.m, flowers.m, crumbs, flecks, sprout].includes(c))); plant.add(kit.goals); circle(); quality(); poke(now() + 0.05); }
function view() { // the camera and the sun's shadow fit the window
  const X0 = (-ox - RX) / S0, X1 = X0 + dw / S0, Y1 = F.ry / S0, Y0 = Y1 - dh / S0, near = 10; cam.position.set(F.cx, CAM, D);
  cam.projectionMatrix.makePerspective((X0 - F.cx) * near / D, (X1 - F.cx) * near / D, (Y1 - CAM) * near / D, (Y0 - CAM) * near / D, near, 80); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  const mid = V((X0 + X1) / 2, (Y0 + Y1) / 2, 0); sun.position.copy(mid).addScaledVector(sunDir, 30); sun.target.position.copy(mid); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  { const look = new T.Matrix4().lookAt(sun.position, mid, V(0, 1, 0)).setPosition(sun.position).invert(), b = new T.Box3(), wide2 = Math.min(ox, 420); for (const x of [-wide2, 390 + wide2]) for (const y of [0, dh]) for (const z of [WALL, FRONT]) b.expandByPoint(at(x, y, z).applyMatrix4(look)); const c = sun.shadow.camera; c.left = b.min.x - 0.2; c.right = b.max.x + 0.2; c.bottom = b.min.y - 0.2; c.top = b.max.y + 0.2; c.near = 1; c.far = 62; c.updateProjectionMatrix(); } }

// ---------- for the shelf (shelf.js) ----------
export function lend(lv) { fresh(lv); goals = []; kit.goals.visible = false; kit.lent = true; } // the live pot stands in for another level's pot; build() takes it back
export const kit = { T, R, cam, scene, canvas, room, pot, plant, gobo, sun, uni, texts, tiles, at, toScreen, mesh, std, sheet, tw, go, val, pose: null, set: poseAt, F, S0, D, WALL, FRONT, POT_R, POT_H, COBALT, INK, WHITE, line, toy, flat, sunDir, tws: [], quiet: false, gold: false, lent: false, goals: null, get level() { return level; }, get K() { return K; }, get ox() { return ox; }, get dw() { return dw; }, get dh() { return dh; }, get counter() { return shelf; } };
