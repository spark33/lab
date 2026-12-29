// The fifteen plants: one table (level id -> species) and the builders of their stems, leaves and flowers.
// Colour carries the rule (a pink bud, a white bud), shape carries the plant. Every builder returns plain arrays for scene.js to hang on its instanced meshes.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
let seed = 1; const rnd = (s) => { if (s !== undefined) seed = s >>> 0; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r, 'ZXY')), typeof s === 'number' ? V(s, s, s) : V(...s));

// ---------- collecting triangles ----------
class Bag { // positions, normals, one value per vertex (light or dark), triangles
  constructor() { this.P = []; this.N = []; this.B = []; this.I = []; }
  add(o, m, light = 0) { const b = this.P.length / 3, nm = new T.Matrix3().getNormalMatrix(m || new T.Matrix4()), v = V();
    for (let i = 0; i < o.P.length; i += 3) { v.set(o.P[i], o.P[i + 1], o.P[i + 2]); if (m) v.applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.set(o.N[i], o.N[i + 1], o.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.B.push((o.B ? o.B[i / 3] : 0) + light); }
    for (const i of o.I) this.I.push(i + b); return this; } }
function smooth(P, I) { const N = new Array(P.length).fill(0), a = V(), b = V(), c = V(); // normals from the triangles around each vertex
  for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; a.fromArray(P, x); b.fromArray(P, y).sub(a); c.fromArray(P, z).sub(a); b.cross(c); for (const k of [x, y, z]) { N[k] += b.x; N[k + 1] += b.y; N[k + 2] += b.z; } }
  for (let i = 0; i < N.length; i += 3) { a.set(N[i], N[i + 1], N[i + 2]).normalize(); N[i] = a.x; N[i + 1] = a.y; N[i + 2] = a.z; } return N; }
function skin(nu, nv, f) { // a closed round body: f(angle, 0..1 from bottom to top) -> point; the seam and the poles share normals
  const P = [], I = [], id = (i, j) => i * nu + j % nu; for (let i = 0; i <= nv; i++) for (let j = 0; j < nu; j++) P.push(...f(j / nu * TAU, i / nv));
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), d = id(i + 1, j + 1); if (i) I.push(a, b, c); if (i < nv - 1) I.push(b, d, c); }
  const N = smooth(P, I); for (const i of [0, nv]) { const s = V(); for (let j = 0; j < nu; j++) s.add(V().fromArray(N, id(i ? nv - 1 : 1, j) * 3)); s.normalize(); for (let j = 0; j < nu; j++) s.toArray(N, id(i, j) * 3); }
  return { P, N, I }; }
const ball = (nu, nv, rx, ry, rz, y = 0) => skin(nu, nv, (a, v) => { const s = Math.sin(v * Math.PI); return [Math.cos(a) * s * rx, y - Math.cos(v * Math.PI) * ry, -Math.sin(a) * s * rz]; });
function rod(pts, r0, r1, B = 0) { // a thin three-sided stalk through the points
  const P = [], N = [], I = [], b = []; pts.forEach((p, i) => { const d = V(...pts[Math.min(i + 1, pts.length - 1)]).sub(V(...pts[Math.max(0, i - 1)])).normalize(), s = d.clone().cross(Math.abs(d.z) > 0.9 ? X : Z).normalize(), u = d.clone().cross(s), r = r0 + (r1 - r0) * i / (pts.length - 1);
    for (let j = 0; j < 3; j++) { const n = s.clone().multiplyScalar(Math.cos(j / 3 * TAU)).addScaledVector(u, Math.sin(j / 3 * TAU)); P.push(p[0] + n.x * r, p[1] + n.y * r, p[2] + n.z * r); N.push(n.x, n.y, n.z); b.push(B); } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 3; j++) { const a = i * 3 + j, c = i * 3 + (j + 1) % 3; I.push(a, c, a + 3, c, c + 3, a + 3); } return { P, N, I, B: b }; }

// ---------- leaves ----------
// One blade: grows along +y, its upper side looks to +z. Two halves meet in a crease; the blade is folded up at the edges and bends back.
function blade({ len = 1, half = 0.2, w = (t) => Math.sin(Math.PI * t), rows = 6, fold = 0.35, bend = 0.6, stalk = 0, cup = 0, base = 0, tone = 0.35, band }) {
  const o = new Bag(); let y = stalk, z = 0; const mid = [], at = [];
  for (let i = 0; i <= rows; i++) { const t = i / rows; mid.push([y, z]); at.push(bend * t); y += Math.cos(bend * (t + 0.5 / rows)) * len / rows; z -= Math.sin(bend * (t + 0.5 / rows)) * len / rows; }
  for (const s of [1, -1]) { const P = [], I = [], B = [], b = 0;
    for (let i = 0; i <= rows; i++) { const t = i / rows, [e, back = 0] = [].concat(w(t)), x = e * half, a = at[i], up = x * fold, n = [Math.sin(a), Math.cos(a)];
      for (const [k, l] of [[0, 0], [0.55, up * 0.45], [1, up * (1 - cup)]]) { P.push(s * x * k, mid[i][0] + n[0] * l - back * len * k, mid[i][1] + n[1] * l); B.push((k ? s * tone : 0.7) + (band ? band(t, k) : 0) - (k === 1 ? 0.12 : 0)); } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const a = b + i * 3 + j, c = a + 1, d = a + 3, e = a + 4; s > 0 ? I.push(a, c, d, c, e, d) : I.push(a, d, c, c, d, e); }
    o.add({ P, N: smooth(P, I), I, B }); }
  if (stalk || base) o.add(rod([[0, -0.06, 0], [0, stalk + len * 0.06, 0]], 0.022, 0.014, 0.6)); return o; }
const oval = (p = 0.8, q = 1) => (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, p)), q); // p under 1: widest below the middle
const teeth = (f, n, d) => (t) => { const x = t * n % 1; return [f(t) * (1 + d * (x < 0.5 ? 1 : -1)), x < 0.5 ? -0.02 : 0.05]; };
const many = (list) => { const o = new Bag(); for (const [g, m, l] of list) o.add(g, m, l); return o; };
const ray = (len, r, bend = 0) => rod([[0, 0, 0], [0, len * 0.55, -bend * 0.25 * len], [0, len, -bend * len]], r, r * 0.25);
const LEAF = {
  strap: () => blade({ len: 1, half: 0.052, w: (t) => Math.min(1, 0.55 + t * 2) * Math.pow(1 - Math.pow(t, 3), 0.8), rows: 9, fold: 0.6, bend: 1.7, tone: 0.3 }),
  grass: () => blade({ len: 1, half: 0.034, w: (t) => Math.min(1, 0.6 + t * 2) * (1 - t * t), rows: 8, fold: 0.7, bend: 2.1, tone: 0.3 }),
  clover: () => { const one = blade({ len: 0.5, half: 0.27, w: (t) => [Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + 0.8 * Math.pow(t, 0.85))), 0.75), t > 0.95 ? -0.09 : 0], rows: 7, fold: 0.28, bend: 0.35, tone: 0.18, band: (t, k) => (Math.abs(t - 0.5 + k * 0.12) < 0.09 ? 1.5 : 0) }), o = new Bag();
    o.add(rod([[0, -0.05, 0], [0, 0.25, 0.03], [0, 0.44, 0.1]], 0.024, 0.02, 0.5)); for (const a of [0, 2.1, -2.1]) o.add(one, mat([0, 0.44, 0.1]).multiply(mat([0, 0, 0], [-0.45, 0, 0])).multiply(mat([0, 0, 0], [0, 0, a]))); return o; },
  oval: () => blade({ len: 0.86, half: 0.2, w: oval(0.72, 1.05), rows: 8, fold: 0.38, bend: 0.85, stalk: 0.13, tone: 0.32 }),
  round: () => blade({ len: 0.78, half: 0.27, w: oval(0.86, 0.8), rows: 8, fold: 0.42, bend: 1.0, stalk: 0.1, tone: 0.32, band: (t, k) => (k === 0.55 ? 0.35 : 0) }),
  bamboo: () => { const one = blade({ len: 0.78, half: 0.068, w: oval(0.55, 0.9), rows: 7, fold: 0.4, bend: 0.8, stalk: 0.04, tone: 0.35 }); return many([[rod([[0, -0.05, 0], [0, 0.22, 0]], 0.022, 0.016, 0.4)], [one, mat([0, 0.2, 0], [0, 0, 0.1])], [one, mat([0, 0.13, 0], [0, 0.3, 0.75], 0.85), 0.5], [one, mat([0, 0.17, 0], [0, -0.3, -0.7], 0.9), -0.4]]); },
  bramble: () => { const one = blade({ len: 0.52, half: 0.18, w: teeth(oval(0.75, 0.8), 5, 0.16), rows: 10, fold: 0.4, bend: 0.6, stalk: 0.03, tone: 0.32 }); return many([[rod([[0, -0.05, 0], [0, 0.34, 0]], 0.024, 0.018, 0.5)], [one, mat([0, 0.33, 0])], [one, mat([0, 0.28, 0], [0, 0, 1.25], 0.86), 0.25], [one, mat([0, 0.28, 0], [0, 0, -1.25], 0.86), -0.15]]); },
  whorl: () => { const o = new Bag(); for (let k = 0; k < 11; k++) o.add(ray(0.86 + 0.2 * (k % 2), 0.034, 0.3), mat([0, 0, 0], [0, k / 11 * TAU, 0]).multiply(mat([0, 0, 0.05], [1.12, 0, 0])), k % 2 ? 0.4 : 0); return o; },
  spruce: () => { const o = new Bag(); rnd(9); for (let k = 0; k < 44; k++) { const a = k * 2.4, l = 0.6 + rnd() * 0.2; o.add(rod([[0, 0, 0], [0, l * 0.7, 0.02], [0, l, 0.03]], 0.05, 0.008), mat([0, k / 44 * 0.9 - 0.45, 0], [0, a, 0]).multiply(mat([0, 0, 0.06], [0.8 + rnd() * 0.25, 0, 0])), rnd() * 1.6 - 0.8); } return o; },
  hawthorn: () => blade({ len: 0.8, half: 0.36, w: (t) => { const k = [[0.12, 0], [0.28, 0], [0.95, -0.1], [0.5, 0.02], [0.4, 0.02], [0.98, -0.12], [0.42, 0.02], [0.36, 0.02], [0.62, -0.1], [0.3, 0.0], [0, 0]]; return k[Math.round(t * 10)]; }, rows: 10, fold: 0.36, bend: 0.65, stalk: 0.2, tone: 0.32 }),
  yew: () => { const o = new Bag(), one = blade({ len: 0.62, half: 0.056, w: (t) => (t < 0.8 ? 0.75 + t * 0.3 : 5 * (1 - t)), rows: 3, fold: 0.45, bend: 0.45, tone: 0.3 }); for (let k = 0; k < 5; k++) for (const s of [1, -1]) o.add(one, mat([s * 0.09, (k + (s > 0 ? 0 : 0.5)) * 0.19 - 0.45, 0.02], [0.12, 0, -s * 1.02]), (k % 2) * 0.4 - 0.1); return o; },
  thistle: () => blade({ len: 1, half: 0.3, w: (t) => { const i = Math.round(t * 14); return i === 14 ? 0 : i % 2 ? [(0.62 + 0.38 * Math.sin(Math.PI * t)) * (1.15 - t * 0.75), -0.075] : [0.3 * (1.1 - t * 0.7), 0.03]; }, rows: 14, fold: 0.6, bend: 1.0, tone: 0.3 }),
  rowan: () => { const one = blade({ len: 0.36, half: 0.082, w: oval(0.8, 0.8), rows: 4, fold: 0.35, bend: 0.5, tone: 0.3 }), o = new Bag(), spine = []; let y = 0, z = 0; for (let i = 0; i <= 5; i++) { const a = 0.95 * i / 5; spine.push([0, y - 0.04, z, a]); y += Math.cos(a) * 0.19; z -= Math.sin(a) * 0.19; }
    o.add(rod(spine, 0.024, 0.012, 0.5)); for (let i = 1; i <= 5; i++) for (const s of i === 5 ? [1, -1, 0] : [1, -1]) o.add(one, mat([0, spine[i][1], spine[i][2]], [-spine[i][3], 0, 0]).multiply(mat([0, 0, 0], [0, 0, -s * 1.12], 1.05 - 0.08 * Math.abs(i - 2.5))), s * 0.25); return o; },
  heart: () => blade({ len: 0.72, half: 0.37, w: (t) => { const k = [[0.42, 0.13], [0.82, 0.15], [1, 0.08], [0.98, 0.03], [0.85, 0], [0.66, 0], [0.43, 0], [0.2, 0], [0, 0]]; return k[Math.round(t * 8)]; }, rows: 8, fold: 0.3, bend: 0.8, stalk: 0.28, tone: 0.3 }),
};
export const leafGeo = (sp) => { const o = LEAF[sp.leaf](); return { P: o.P, N: o.N, I: o.I, extra: { aV: [o.B, 1] } }; };

// ---------- stems: a unit tube along y (radius 1); rings and thorns stand out beyond 1 and take the ring colour ----------
export function tube(P, I, ys, m, thorns = []) { const b = P.length / 3; ys.forEach(([y, r]) => { for (let j = 0; j <= m; j++) { const a = j / m * TAU; P.push(Math.cos(a) * r, y, Math.sin(a) * r); } });
  for (let i = 0; i < ys.length - 1; i++) for (let j = 0; j < m; j++) { const q = b + i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
  for (const [y, a, h] of thorns) { const c = P.length / 3; for (const [da, dy] of [[-0.42, 0], [0, 0.05], [0.42, 0], [0, -0.05]]) P.push(Math.cos(a + da) * 0.95, y + dy, Math.sin(a + da) * 0.95); P.push(Math.cos(a) * h, y - 0.03, Math.sin(a) * h); for (let j = 0; j < 4; j++) I.push(c + j, c + (j + 1) % 4, c + 4); } }
export function bud(P, I, h, k) { const b = P.length / 3; for (let i = 0; i <= h; i++) for (let j = 0; j <= k; j++) { const a = (j % k) / k * TAU; P.push(Math.cos(a), 2 + i / h, Math.sin(a)); } // the bud on the tip: height above 2 tells the shader
  for (let i = 0; i < h; i++) for (let j = 0; j < k; j++) { const q = b + i * (k + 1) + j; I.push(q, q + k + 1, q + 1, q + 1, q + k + 1, q + k + 2); } }
export function stemGeo(sp) { const P = [], I = [], lo = [], n = 11, plain = (n) => Array.from({ length: n + 1 }, (_, i) => [i / n, 1]); let ys = plain(n);
  if (sp.rings) { const [list, r, h] = sp.rings; ys = ys.filter(([y]) => list.every((c) => Math.abs(y - c) > h * 1.6)); for (const c of list) ys.push([c - h, 1], [c - h * 0.7, r], [c + h * 0.7, r], [c + h, 1]); ys = ys.filter(([y]) => y > 0 && y < 1).sort((a, b) => a[0] - b[0]); ys.unshift([0, 1]); ys.push([1, 1]); }
  tube(P, I, ys, 9, sp.thorns); bud(P, I, 8, 12); tube(P, lo, plain(5), 5); bud(P, lo, 4, 6); return { P, N: P, I, lo }; }

// ---------- flowers ----------
// A flower is a list of parts: [body, t, angle, size, tint]. t runs from the outside (0) to the middle (1); the shader opens the parts by t.
// tint 0..1: from the dark to the light pink; 2: the yellow of the middle; 3: green like the young stem.
function bunch(parts) { const P = [], N = [], K = [], I = []; for (const [g, t, a, s, c] of parts) { const b = P.length / 3; P.push(...g.P); N.push(...g.N); for (let i = 0; i < g.P.length / 3; i++) K.push(t, a, g.C ? g.C[i] : c, s); for (const i of g.I) I.push(i + b); } return { P, N, K, I }; }
const tinted = (list) => { const o = { P: [], N: [], I: [], C: [] }; for (const [g, c] of list) { const b = o.P.length / 3; o.P.push(...g.P); o.N.push(...g.N); for (let i = 0; i < g.P.length / 3; i++) o.C.push(typeof c === 'function' ? c(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]) : c); for (const i of g.I) o.I.push(i + b); } return o; };
const petal = (nu, nv, w, thick, curl = 0, notch = 0) => skin(nu, nv, (a, v) => { const y = (1 - Math.cos(v * Math.PI)) / 2, e = w(y), c = Math.cos(a), s = -Math.sin(a), ed = Math.min(1, Math.sin(v * Math.PI) * 1.6); return [c * e, y - notch * Math.pow(Math.max(0, 1 - Math.abs(c * e) * 5), 2) * Math.max(0, y - 0.6) * 2.5, s * thick * ed + curl * y * y + Math.abs(c) * e * 0.12]; });
const FLOWER = { // q: 1 for the full flower, 0 for a crowd of them
  cone: (q) => { const g = q ? ball(8, 6, 0.5, 1, 0.22, 0.75) : ball(5, 3, 0.52, 1, 0.24, 0.75), o = []; for (let k = 0; k < 34; k++) { const t = k / 33; o.push([g, t, k * 2.4, 0.2 * (0.72 + 0.5 * Math.sin(Math.min(1, t * 1.25) * 3)), k % 3 ? 0 : 1]); } return o; },
  head: (q) => { const g = q ? ball(6, 5, 0.36, 0.62, 0.26, 1.62) : ball(4, 3, 0.4, 0.62, 0.3, 1.62), n = 54, o = [[ball(9, 6, 1.5, 1.5, 1.5), 1, 0, 0.16, 0]]; for (let k = 0; k < n; k++) { const th = Math.acos(1 - (k + 0.5) / n * 1.72); o.push([g, 1 - th / 2.3, k * 2.4, 0.16, k % 3 ? 0.15 : 1]); } return o; },
  umbel: (q) => { const top = q ? skin(10, 4, (a, v) => { const s = Math.sin(v * Math.PI), r = 0.165 * s * (0.9 + 0.12 * Math.cos(a * 5)); return [Math.cos(a) * r, -Math.cos(v * Math.PI) * 0.07, -Math.sin(a) * r]; }) : ball(5, 3, 0.15, 0.07, 0.15), o = []; // the little heads touch, so the umbel reads as one plate
    [[1, 0, 0], [6, 0.4, 0.3], [12, 0.8, 0]].forEach(([n, th, off]) => { for (let k = 0; k < n; k++) { const l = 0.4 / Math.cos(th) * (0.96 + 0.08 * (k % 2)), up = (g, y) => ({ P: g.P.map((v, i) => { const yy = i % 3 === 1; return yy ? v + y : v; }), N: g.N, I: g.I }); o.push([tinted([[rod([[0, 0, 0], [0, l, 0]], 0.016, 0.012), 3], [up(top, l), k % 2 ? 0.8 : 0.45]]), 1 - th / 0.8, k / n * TAU + off, 1, 0]); } }); return o; },
  five: (q) => { const g = petal(q ? 12 : 6, q ? 7 : 4, (y) => 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, 0.03 + y * 0.97), 1.35)), 0.7), 0.075, -0.16, 0.3), o = []; for (let k = 0; k < 5; k++) o.push([g, 0, k / 5 * TAU, 0.4, k % 2 ? 0.55 : 0.95]);
    o.push([ball(8, 4, 0.085, 0.06, 0.085, 0.05), 1, 0, 1, 2]); if (q) for (let k = 0; k < 10; k++) o.push([tinted([[rod([[0, 0.04, 0], [0, 0.17, 0]], 0.009, 0.007), 1], [ball(5, 3, 0.022, 0.022, 0.022, 0.18), 2]]), 0.42 + 0.16 * (k % 2), k / 10 * TAU, 1, 2]); return o; },
  four: (q) => { const g = petal(q ? 12 : 6, q ? 8 : 4, (y) => 0.47 * Math.pow(Math.sin(Math.PI * Math.min(0.93, 0.02 + Math.pow(y, 0.9) * 0.93)), 0.75), 0.07, -0.1, 0.18), o = []; for (let k = 0; k < 4; k++) o.push([g, k % 2 * 0.06, k / 4 * TAU + 0.4, 0.5, k % 2 ? 0.5 : 0.95]);
    for (let k = 0; k < (q ? 9 : 1); k++) o.push([ball(6, 4, q ? 0.042 : 0.09, 0.05, q ? 0.042 : 0.09, q ? 0.085 : 0.05), k ? 0.35 : 1, k / 8 * TAU, 1, 2]); return o; },
  brush: (q) => { // a round green cup with a short, full dome of florets on it
    const cup = skin(q ? 12 : 6, q ? 7 : 4, (a, v) => { const r = 0.2 * Math.pow(Math.sin(Math.PI * Math.min(0.8, 0.05 + v * 0.75)), 0.6) * (q ? 1 + 0.06 * Math.cos(a * 6 + v * 12) : 1); return [Math.cos(a) * r, v * 0.27 - 0.04, -Math.sin(a) * r]; }), dome = ball(q ? 14 : 7, q ? 7 : 4, 0.235, 0.17, 0.235, 0.3), o = [[cup, 1, 0, 1, 3], [dome, 1, 0, 1, 0]], n = q ? 34 : 18;
    if (q) for (let k = 0; k < 10; k++) o.push([rod([[0, 0.14, 0], [0, 0.27, 0]], 0.03, 0.004), 0.02 + 0.2 * (k % 2), k * 2.4, 1, 3]);
    const f = ball(q ? 5 : 4, 3, 0.042, 0.13, 0.042, 0.33); for (let k = 0; k < n; k++) o.push([f, 0.12 + 0.88 * Math.sqrt((n - k - 0.5) / n), k * 2.4, 1, k % 3 ? 0.35 : 1]); return o; },
  plume: (q) => { const o = [[rod([[0, -0.72, 0], [0, 0.05, 0]], 0.02, 0.012), 1, 0, 1, 3]], n = q ? 58 : 30, g = q ? ball(5, 4, 0.2, 0.55, 0.16, 0.5) : ball(4, 3, 0.26, 0.55, 0.2, 0.5); for (let k = 0; k < n; k++) { const t = k / (n - 1); o.push([g, t, k * 2.4, 0.22 * (0.55 + 0.75 * Math.sin(Math.PI * (0.16 + t * 0.7))), k % 3 ? 0.1 : 1]); } return o; },
  spray: (q) => { const o = [[rod([[0, -0.62, 0], [0, 0.05, 0]], 0.014, 0.01), 1, 0, 1, 3]], n = q ? 26 : 16; for (let k = 0; k < n; k++) { const t = k / (n - 1), l = 1.15 - t * 0.75; o.push([tinted([[rod([[0, 0, 0], [0, l * 0.3, 0]], 0.008, 0.006), 3], [{ ...ball(5, 4, 0.036, 0.085, 0.036, l * 0.3 + 0.06) }, k % 2 ? 0.95 : 0.2]]), t, k * 2.4, 1, 0]); } return o; },
  lantern: (q) => { const c = [0.3, -0.06, 0.16], n = q ? 24 : 12, rib = (a) => Math.pow(Math.abs(Math.cos(a * 3)), 0.8), body = skin(n, q ? 11 : 6, (a, v) => { const y = 1 - v, r = 0.245 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, 0.02 + y * 0.98), 0.72)), 0.85) * (0.8 + 0.22 * rib(a)); return [c[0] + Math.cos(a) * r, c[1] - 0.58 * y, c[2] - Math.sin(a) * r]; });
    return [[tinted([[body, (x, y, z) => rib(Math.atan2(-(z - c[2]), x - c[0])) * 0.95], [rod([[0, -0.03, 0], [0.08, 0.13, 0.05], [0.2, 0.15, 0.11], [0.29, 0.06, 0.155], [0.3, -0.08, 0.16]], 0.026, 0.022), 3], [skin(8, 3, (a, v) => [c[0] + Math.cos(a) * 0.1 * Math.sin(v * Math.PI) * (1 + 0.3 * Math.cos(a * 4)), c[1] - 0.03 - Math.cos(v * Math.PI) * 0.035, c[2] - Math.sin(a) * 0.1 * Math.sin(v * Math.PI)]), 3]]), 1, 0, 1, 0]]; },
};
// how each shape opens: uTh = angle from the axis (outer part, change to the middle) when out of the bud, and when in full bloom; uFl = [height of the stack, light at t 0, light added up to t 1, lift]
const OPEN = { cone: [[1.05, 0.98, 1.55, 1.25], [0.34, 0.82, 0.32, 0.02]], head: [[2.1, 2.1, 2.3, 2.3], [0, 0.84, 0.22, 0.27]], umbel: [[0.55, 0.55, 0.8, 0.8], [0, 1.1, 0, 0]], five: [[0.8, 0.8, 1.3, 1.3], [0, 1, 0, 0.05]], four: [[0.85, 0.85, 1.32, 1.32], [0, 1.1, 0, 0.05]], brush: [[0.6, 0.6, 1.25, 1.25], [0, 1.14, -0.2, 0]], plume: [[0.45, 0.2, 0.62, 0.36], [0.72, 0.9, 0.18, 0]], spray: [[0.7, 0.4, 1.15, 0.75], [0.62, 0.95, 0.1, 0]], lantern: [[0, 0, 0, 0], [0, 1, 0, 0]] };
export function flowerGeo(sp) { const hi = bunch(FLOWER[sp.flower](1)), lo = bunch(FLOWER[sp.flower](0)), b = hi.P.length / 3; return { P: hi.P.concat(lo.P), N: hi.N.concat(lo.N), I: hi.I, lo: lo.I.map((i) => i + b), extra: { aK: [hi.K.concat(lo.K), 4] } }; }

// ---------- the table ----------
// leaf sites: at = places along a stem; put: 'turn' (round the stem), 'pair' (left and right), 'whorl' (all round, along the stem); lean = angle away from the stem; face = how much the upper side turns to the player
// wide = stem radius [young, added with weight]; from = the first stem is bare below this; bare = share of old leaves that have dropped; tip = how far a flat flower leans to the player
const base = { young: '#8fae3a', old: '#7a4f33', ring: '#6b4a2a', core: '#f2b51d', wide: [0.042, 0.03], glow: ['#3c7a1c', 0.22], lean: 1.05, face: 1.2, put: 'turn', from: 0.5, bare: 0, bloom: 1, tip: 0, aside: 0.12, nod: 1.75, sparse: 0 }; // aside, nod: how far a flower moves and turns out from under a drop; sparse: of 5 stems, how many carry leaves (0: all)
const S = (o) => { const s = Object.assign({}, base, o); [s.th, s.fl] = OPEN[s.flower]; return s; };
export const SPECIES = {
  larch: S({ flower: 'cone', pal: ['#1f7a3c', '#2f9440', '#4fac3c', '#7cc53a', '#a9da44'] }),
  reed: S({ leaf: 'strap', flower: 'plume', pal: ['#1f7d48', '#2f924c', '#46a64c', '#68bb50', '#90d058'], young: '#7fb83e', old: '#4f9a3c', wide: [0.056, 0.008], at: [0.12, 0.62], lean: 0.42, face: 0.55, size: 1.75, from: 0, bloom: 0.92, aside: -0.05, nod: 1.2 }),
  arch: S({ leaf: 'grass', flower: 'spray', pal: ['#3f8f3c', '#54a03e', '#6cb043', '#86c04a', '#a2ce55'], young: '#7fae40', old: '#5f9038', wide: [0.032, 0.01], at: [0.1, 0.4, 0.75], lean: 0.5, face: 0.6, size: 1.45, from: 0 }),
  arms: S({ leaf: 'clover', flower: 'head', pal: ['#1f8a3a', '#2c9c42', '#3dad48', '#5cbf50', '#80d060'], young: '#7cbb48', old: '#5b9a3c', wide: [0.036, 0.012], at: [0.22, 0.62], lean: 1.0, face: 1.6, size: 0.74, from: 0 }),
  fork: S({ leaf: 'oval', flower: 'umbel', pal: ['#176b3a', '#218043', '#33964a', '#52ac4f', '#7cc45a'], young: '#7f9f46', old: '#8a7458', wide: [0.04, 0.028], at: [0.3, 0.78], put: 'pair', lean: 1.05, face: 1.1, size: 0.95, from: 0.55, tip: 0.55, bloom: 1.1 }),
  stair: S({ leaf: 'bamboo', flower: 'plume', pal: ['#2f8f3c', '#46a03f', '#62b244', '#86c44c', '#acd65a'], young: '#8fc64a', old: '#5fa63c', ring: '#d8dd86', wide: [0.082, 0.014], rings: [[0.04, 0.5], 1.24, 0.045], at: [0.06, 0.53], lean: 0.95, face: 1.0, size: 1.0, from: 0.3, bloom: 1.05 }),
  arches: S({ leaf: 'bramble', flower: 'five', pal: ['#1d6d35', '#28803b', '#3d9543', '#5dab4b', '#85c25a'], young: '#c0605a', old: '#7d2f33', ring: '#e08a6a', wide: [0.04, 0.02], thorns: [[0.14, 0.2, 2.5], [0.4, 3.3, 2.5], [0.66, 0.4, 2.5], [0.88, 2.9, 2.5]], at: [0.25, 0.7], lean: 0.95, face: 1.3, size: 0.92, from: 0.3, tip: 0.7, bloom: 1.15 }),
  horsetail: S({ leaf: 'whorl', flower: 'cone', pal: ['#1c8a56', '#2b9c5a', '#43ae5c', '#66c062', '#8fd26e'], young: '#8cc668', old: '#58a254', ring: '#2c4a2c', wide: [0.056, 0.008], rings: [[0.1, 0.43, 0.76], 1.2, 0.045], at: [0.14, 0.47, 0.8], put: 'whorl', size: 0.5, from: 0 }),
  spruce: S({ leaf: 'spruce', flower: 'cone', pal: ['#0f4f3c', '#165f45', '#20724d', '#3a8c55', '#6cb062'], young: '#a98a4a', old: '#7d4a2c', wide: [0.044, 0.024], at: [0.1, 0.33, 0.56, 0.79, 0.98], put: 'whorl', size: 0.5, from: 0.3, glow: ['#1c5a34', 0.18] }),
  hawthorn: S({ leaf: 'hawthorn', flower: 'five', pal: ['#1f6e2c', '#2f8232', '#469639', '#62aa40', '#86be4c'], young: '#857a3c', old: '#6e5a4a', ring: '#8e6f58', wide: [0.04, 0.03], thorns: [[0.2, 0.3, 4.2], [0.52, 3.4, 4.2], [0.82, 0.1, 4.2]], at: [0.12, 0.42, 0.74], lean: 1.0, face: 1.4, size: 0.7, from: 0.5, tip: 0.85, bloom: 1.02 }),
  yew: S({ leaf: 'yew', flower: 'cone', pal: ['#14582c', '#1c6b31', '#2c8038', '#4e9c42', '#86bd50'], young: '#8f9a48', old: '#8a4a34', wide: [0.036, 0.032], at: [0.2, 0.53, 0.86], put: 'whorl', size: 0.52, from: 0.3, glow: ['#2a6a1c', 0.2] }),
  dogwood: S({ leaf: 'round', flower: 'four', pal: ['#2a7f3c', '#3a9242', '#50a548', '#6cb850', '#90ca5c'], young: '#d8483c', old: '#a02428', core: '#d9c23a', wide: [0.04, 0.02], at: [0.26, 0.7], put: 'pair', lean: 1.05, face: 1.1, size: 0.95, from: 0.4, tip: 0.85, bloom: 1.1 }),
  thistle: S({ leaf: 'thistle', flower: 'brush', pal: ['#4f7f62', '#628f6c', '#789f78', '#92b088', '#aec29a'], young: '#9cb27c', old: '#6f8a5e', ring: '#b9c99a', wide: [0.05, 0.022], thorns: [[0.2, 0.2, 2], [0.45, 3.2, 2], [0.7, 0.3, 2], [0.9, 3.0, 2]], at: [0.42], lean: 0.95, face: 1.1, size: 0.78, from: 0, glow: ['#3c5a3c', 0.2], tip: 0.3, sparse: 2, bloom: 1.05, aside: -0.02 }),
  rowan: S({ leaf: 'rowan', flower: 'umbel', pal: ['#1f7046', '#2b844b', '#3f984f', '#5dac54', '#86c25c'], young: '#9a8a56', old: '#8a7a6c', wide: [0.04, 0.03], at: [0.2, 0.7], lean: 0.95, face: 1.2, size: 0.8, from: 0.5, tip: 0.55, bloom: 1.05 }),
  lantern: S({ leaf: 'heart', flower: 'lantern', pal: ['#2a8a36', '#3c9b3c', '#54ac42', '#74be4a', '#9cd056'], young: '#a5b84a', old: '#7f8a3c', wide: [0.04, 0.022], at: [0.3, 0.78], lean: 1.05, face: 1.5, size: 0.85, from: 0.3, hang: 1, bloom: 1.25 }),
};
