// The fifteen plants: one table (level id -> species) and the builders of their stems, leaves and flowers.
// Colour carries the rule (a pink bud, a white bud), shape carries the plant. Every builder returns plain arrays for scene.js to hang on its instanced meshes.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
let seed = 1; const rnd = (s) => { if (s !== undefined) seed = s >>> 0; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r, 'ZXY')), typeof s === 'number' ? V(s, s, s) : V(...s));

// ---------- collecting triangles ----------
class Bag { // positions, normals, one value per vertex (light or dark), triangles
  constructor() { this.P = []; this.N = []; this.B = []; this.S = []; this.I = []; }
  add(o, m, light = 0) { const b = this.P.length / 3, nm = new T.Matrix3().getNormalMatrix(m || new T.Matrix4()), v = V();
    for (let i = 0; i < o.P.length; i += 3) { v.set(o.P[i], o.P[i + 1], o.P[i + 2]); if (m) v.applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.set(o.N[i], o.N[i + 1], o.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.B.push((o.B ? o.B[i / 3] : 0) + light); this.S.push(o.S ? o.S[i / 3] : 2); }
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
function rod(pts, r0, r1, B = 0, m = 5) { // a round stalk through the points
  const P = [], N = [], I = [], b = []; pts.forEach((p, i) => { const d = V(...pts[Math.min(i + 1, pts.length - 1)].slice(0, 3)).sub(V(...pts[Math.max(0, i - 1)].slice(0, 3))).normalize(), s = d.clone().cross(Math.abs(d.z) > 0.9 ? X : Z).normalize(), u = d.clone().cross(s), r = r0 + (r1 - r0) * i / (pts.length - 1);
    for (let j = 0; j < m; j++) { const n = s.clone().multiplyScalar(Math.cos(j / m * TAU)).addScaledVector(u, Math.sin(j / m * TAU)); P.push(p[0] + n.x * r, p[1] + n.y * r, p[2] + n.z * r); N.push(n.x, n.y, n.z); b.push(B); } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, c = i * m + (j + 1) % m; I.push(a, c, a + m, c, c + m, a + m); } return { P, N, I, B: b }; }

// ---------- leaves ----------
// Few, big and fat: every leaf is a closed body, so the dark line can run round it. It grows along +y, its upper side looks to +z.
// w(t): half its width at t (0 the stalk, 1 the tip), or [width, how far that point is pulled back]; fold: how much the edges rise; bend: how far it curls back.
function fatLeaf({ len = 1, half = 0.2, w = (t) => Math.sin(Math.PI * t), rows = 6, nu = 8, thick = 0.07, fold = 0.25, bend = 0.6, stalk = 0, even = false, plain = false, tone = 0 }) {
  const at = (v) => (even ? v : (1 - Math.cos(v * Math.PI)) / 2), mid = (t) => { const a = bend * t; return bend ? [Math.sin(a) / bend * len, -(1 - Math.cos(a)) / bend * len, a] : [t * len, 0, 0]; };
  const o = skin(nu, rows, (a, v) => { const t = at(v), [e, back = 0] = [].concat(w(t)), c = Math.cos(a), k = -Math.sin(a), x = c * e * half, [y, z, b] = mid(t), up = k * thick * Math.min(1, Math.sin(v * Math.PI) * 1.7) * Math.min(1, e * 1.6) + Math.abs(x) * fold, y1 = y - back * len * Math.abs(c); return [x, stalk + y1 + Math.sin(b) * up, z + Math.cos(b) * up]; });
  o.S = o.P.map(() => 0).slice(0, o.P.length / 3).map((_, i) => (plain ? 2 : Math.cos(i % nu / nu * TAU))); o.B = o.S.map(() => tone); if (!stalk) return o;
  const b = new Bag(); b.add(o); return b.add(rod([[0, -0.08, 0], [0, stalk + len * 0.1, 0]], 0.035, 0.03, 0.05, 4)); }
const oval = (p = 0.8, q = 0.8) => (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, p))), q); // p under 1: widest below the middle
const rowsOf = (k) => (t) => k[Math.round(t * (k.length - 1))]; // a width for each row: teeth and lobes
const many = (list) => { const o = new Bag(); for (const [g, m, l] of list) o.add(g, m, l); return o; };
const finger = (len, r, bend = 0.3, tone = 0, nu = 5, rows = 4) => fatLeaf({ len, half: r, thick: r * 0.95, w: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.91))), 0.45), rows, nu, fold: 0, bend, plain: true, tone });
const lathe = (nu, prof, wave = () => 1) => { const o = skin(nu, prof.length - 1, (a, v) => { const [r, y, k = 0] = prof[Math.round(v * (prof.length - 1))], f = 1 + k * wave(a); return [Math.cos(a) * r * f, y - k * wave(a) * 0.25, -Math.sin(a) * r * f]; }); o.S = Array(o.P.length / 3).fill(2); o.B = o.S.map((_, i) => (prof[i / nu | 0][3] || 0)); return o; };
const LEAF = {
  puff: () => { const R = (a) => 0.4 + 0.13 * Math.pow(Math.abs(Math.cos(2.5 * (a - Math.PI / 2))), 0.75), o = skin(20, 7, (a, v) => { const t = Math.sin(v * Math.PI), r = R(a) * Math.pow(t, 0.8); return [Math.cos(a) * r, 0.44 + Math.sin(a) * r, -Math.cos(v * Math.PI) * 0.3]; }); o.S = Array(o.P.length / 3).fill(2); o.B = o.S.map((_, i) => { const a = i % 20 / 20 * TAU, v = (i / 20 | 0) / 7; return (R(a) - 0.49) * 1.3 * Math.sin(v * Math.PI) + 0.12 * Math.sin(a) * Math.sin(v * Math.PI); }); return o; }, // one soft cushion with five lobes, dark in the creases, light at the top
  strap: () => fatLeaf({ len: 1, half: 0.085, thick: 0.05, nu: 4, rows: 7, w: (t) => Math.min(1, 0.5 + t * 2.2) * Math.pow(Math.max(0, 1 - Math.pow(t, 3)), 0.7), fold: 0.3, bend: 1.55, even: true }),
  grass: () => fatLeaf({ len: 1, half: 0.075, thick: 0.05, nu: 4, rows: 7, w: (t) => Math.min(1, 0.6 + t * 2) * (1 - t * t), fold: 0.3, bend: 2.0, even: true }),
  clover: () => { const one = fatLeaf({ len: 0.56, half: 0.34, w: rowsOf([0, 0.42, 0.78, 1, [0.98, -0.02], [0.72, -0.1], [0, 0.0]].map((x, i) => (i === 6 ? [0.02, 0] : x))), rows: 6, even: true, thick: 0.08, fold: 0.18, bend: 0.3 }), o = new Bag();
    o.add(rod([[0, -0.05, 0], [0, 0.25, 0.03], [0, 0.44, 0.1]], 0.045, 0.04, 0, 5)); for (const a of [0, 2.1, -2.1]) o.add(one, mat([0, 0.44, 0.1]).multiply(mat([0, 0, 0], [-0.4, 0, 0])).multiply(mat([0, 0, 0], [0, 0, a]))); return o; },
  oval: () => fatLeaf({ len: 0.84, half: 0.27, w: oval(0.72, 0.9), bend: 0.7, stalk: 0.1 }),
  round: () => fatLeaf({ len: 0.74, half: 0.36, w: oval(0.86, 0.66), bend: 0.8, stalk: 0.1, thick: 0.08 }),
  bamboo: () => { const one = fatLeaf({ len: 0.8, half: 0.12, w: oval(0.55, 0.85), rows: 5, nu: 4, thick: 0.05, bend: 0.7 }); return many([[one, mat([0, 0.05, 0], [0, 0, 0.1])], [one, mat([0, 0, 0], [0, 0.2, 0.85], 0.85)], [one, mat([0, 0.02, 0], [0, -0.2, -0.75], 0.9)]]); },
  bramble: () => { const one = fatLeaf({ len: 0.56, half: 0.25, w: rowsOf([0.03, 0.62, 0.8, [1.08, 0.05], 0.72, [0.74, 0.06], 0.36, 0]), rows: 7, even: true, bend: 0.5 }); return many([[rod([[0, -0.05, 0], [0, 0.34, 0]], 0.04, 0.034, 0, 5)], [one, mat([0, 0.3, 0.02])], [one, mat([0, 0.24, 0], [0, 0, 1.35], 0.84)], [one, mat([0, 0.24, 0], [0, 0, -1.35], 0.84)]]); },
  crown: () => { const o = new Bag(); for (const s of [1, -1]) for (const [l, a, z, t] of [[1.05, 0.72, 0.02, 0.1], [0.92, 1.35, 0.14, -0.04]]) { const f = finger(l, 0.13, 0.55, t, 6, 5); o.add(f, mat([s * 0.03, 0, z], [0, 0, -s * a]).multiply(mat([0, 0, 0], [0, s * 1.57, 0]))); } return o; }, // two pairs that sweep up
  skirt: () => lathe(16, [[0, 0.02, 0, -0.4], [0.3, -0.04, 0, -0.45], [0.8, -0.26, 0.13, 0.9], [0.66, -0.06, 0.1, 0.35], [0.36, 0.26, 0.02, -0.05], [0.1, 0.5, 0, -0.1], [0, 0.54, 0, 0]], (a) => Math.cos(a * 8)),
  hawthorn: () => fatLeaf({ len: 0.84, half: 0.42, w: rowsOf([0.06, 0.3, [0.95, -0.06], [0.9, 0], 0.46, [0.9, -0.05], [0.8, 0.02], 0.42, [0.44, 0], 0]), rows: 9, even: true, bend: 0.5, stalk: 0.12, thick: 0.08 }),
  comb: () => { const o = new Bag(), one = finger(0.8, 0.15, 0.3, 0, 6); for (let k = 0; k < 2; k++) for (const s of [1, -1]) o.add(one, mat([s * 0.04, (k + (s > 0 ? 0 : 0.45)) * 0.42 - 0.4, 0.02 + 0.05 * k], [0.1, 0, -s * 0.95]), (k % 2) * 0.14); return o; },
  thistle: () => fatLeaf({ len: 1, half: 0.36, w: rowsOf([0.2, 0.42, [0.95, -0.06], 0.5, [1, -0.06], 0.46, [0.62, -0.03], 0]), rows: 7, even: true, bend: 0.8, fold: 0.3, thick: 0.08 }),
  rowan: () => { const one = fatLeaf({ len: 0.4, half: 0.13, w: oval(0.8, 0.6), rows: 4, nu: 4, thick: 0.06, bend: 0.4 }), o = new Bag(), spine = []; let y = 0, z = 0; for (let i = 0; i <= 3; i++) { const a = 0.7 * i / 3; spine.push([0, y - 0.04, z, a]); y += Math.cos(a) * 0.29; z -= Math.sin(a) * 0.29; }
    o.add(rod(spine, 0.04, 0.03, 0, 4)); for (let i = 1; i <= 3; i++) for (const s of i === 3 ? [1, -1, 0] : [1, -1]) o.add(one, mat([0, spine[i][1], spine[i][2]], [-spine[i][3], 0, 0]).multiply(mat([0, 0, 0], [0, 0, -s * 1.15]))); return o; },
  heart: () => fatLeaf({ len: 0.74, half: 0.4, w: rowsOf([[0.3, 0.02], [0.86, 0.13], [1, 0.05], 0.94, 0.76, 0.5, 0.22, 0]), rows: 7, even: true, fold: 0.2, bend: 0.65, stalk: 0.22, thick: 0.08 }),
};
export const leafGeo = (sp) => { const o = LEAF[sp.leaf](), n = o.P.length / 3; return { P: o.P, N: o.N, I: o.I, extra: { aV: [Array.from({ length: n * 2 }, (_, i) => (i % 2 ? (o.B ? o.B[i >> 1] : 0) : o.S[i >> 1])), 2] } }; };

// ---------- stems: a unit tube along y (radius 1); rings and thorns stand out beyond 1 and take the ring colour ----------
export function tube(P, I, ys, m, thorns = []) { const b = P.length / 3; ys.forEach(([y, r]) => { for (let j = 0; j <= m; j++) { const a = j / m * TAU; P.push(Math.cos(a) * r, y, Math.sin(a) * r); } });
  for (let i = 0; i < ys.length - 1; i++) for (let j = 0; j < m; j++) { const q = b + i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
  for (const [y, a, h] of thorns) { const c = P.length / 3; for (const [da, dy] of [[-0.42, 0], [0, 0.05], [0.42, 0], [0, -0.05]]) P.push(Math.cos(a + da) * 0.95, y + dy, Math.sin(a + da) * 0.95); P.push(Math.cos(a) * h, y - 0.03, Math.sin(a) * h); for (let j = 0; j < 4; j++) I.push(c + j, c + (j + 1) % 4, c + 4); } }
export function bud(P, I, h, k) { const b = P.length / 3; for (let i = 0; i <= h; i++) for (let j = 0; j <= k; j++) { const a = (j % k) / k * TAU; P.push(Math.cos(a), 2 + i / h, Math.sin(a)); } // the bud on the tip: height above 2 tells the shader
  for (let i = 0; i < h; i++) for (let j = 0; j < k; j++) { const q = b + i * (k + 1) + j; I.push(q, q + k + 1, q + 1, q + 1, q + k + 1, q + k + 2); } }
export function stemGeo(sp) { const P = [], I = [], lo = [], n = 8, plain = (n) => Array.from({ length: n + 1 }, (_, i) => [i / n, 1]); let ys = plain(n);
  if (sp.rings) { const [list, r, h] = sp.rings; ys = ys.filter(([y]) => list.every((c) => Math.abs(y - c) > h * 1.6)); for (const c of list) ys.push([c - h, 1], [c - h * 0.7, r], [c + h * 0.7, r], [c + h, 1]); ys = ys.filter(([y]) => y > 0 && y < 1).sort((a, b) => a[0] - b[0]); ys.unshift([0, 1]); ys.push([1, 1]); }
  tube(P, I, ys, 8, sp.thorns); bud(P, I, 8, 10); tube(P, lo, plain(5), 6); bud(P, lo, 5, 8); return { P, N: P, I, lo }; }

// ---------- flowers ----------
// A flower is a list of parts: [body, t, angle, size, tint]. t runs from the outside (0) to the middle (1); the shader opens the parts by t.
// tint 0..1: from the dark to the light pink; 2: the yellow of the middle; 3: green like the young stem.
function bunch(parts) { const P = [], N = [], K = [], I = []; for (const [g, t, a, s, c] of parts) { const b = P.length / 3; P.push(...g.P); N.push(...g.N); for (let i = 0; i < g.P.length / 3; i++) K.push(t, a, g.C ? (g.C[i] > 1.2 ? g.C[i] : Math.min(1, Math.max(0, g.C[i]))) : c, s); for (const i of g.I) I.push(i + b); } return { P, N, K, I }; }
const tinted = (list) => { const o = { P: [], N: [], I: [], C: [] }; for (const [g, c] of list) { const b = o.P.length / 3; o.P.push(...g.P); o.N.push(...g.N); for (let i = 0; i < g.P.length / 3; i++) o.C.push(typeof c === 'function' ? c(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]) : c); for (const i of g.I) o.I.push(i + b); } return o; };
const shade = (g, d) => ({ ...g, C: g.C.map((c) => c + d) }), up = (g, y) => ({ ...g, P: g.P.map((v, i) => (i % 3 === 1 ? v + y : v)) });
const tuck = (g, x, y, z) => ({ ...g, P: g.P.map((v, i) => v + [x, y, z][i % 3]) });
const leafy = (q, rx, ry, rz, y) => { const o = ball(q ? 9 : 6, q ? 6 : 4, rx, ry, rz, y); o.C = o.P.filter((_, i) => i % 3 === 1).map((v) => 0.3 + 0.55 * Math.max(0, (v - y + ry) / (2 * ry))); return o; }; // a petal: a flat egg, lighter at its end
const FLOWER = { // big and simple. The part with t = 1 is the head: it carries the eyes. q: 1 for the full flower, 0 for a crowd of them
  cone: (q) => { const g = leafy(q, 0.185, 0.235, 0.1, 0.4), o = []; for (let k = 0; k < 8; k++) o.push([shade(g, k % 2 ? 0.04 : -0.06), 0, k / 8 * TAU, 1, 0]); o.push([ball(q ? 16 : 8, q ? 9 : 5, 0.28, 0.2, 0.28, 0.06), 1, 0, 1, 2]); return o; }, // a daisy with eight fat petals
  head: (q) => { const g = ball(q ? 8 : 6, q ? 5 : 4, 0.12, 0.13, 0.11, 0.3), o = []; for (let k = 0; k < 9; k++) o.push([g, 0, k / 9 * TAU, 1, k % 2 ? 0.45 : 0.62]); o.push([ball(q ? 14 : 8, q ? 8 : 5, 0.27, 0.24, 0.27, 0.02), 1, 0, 1, 0.72]); return o; }, // a pompon
  umbel: (q) => { const g = ball(q ? 9 : 6, q ? 6 : 4, 0.165, 0.15, 0.165, 0.27), o = []; for (let k = 0; k < 6; k++) o.push([g, 0, k / 6 * TAU, 1, k % 2 ? 0.52 : 0.7]); o.push([ball(q ? 12 : 8, q ? 7 : 4, 0.21, 0.2, 0.21, 0.05), 1, 0, 1, 0.85]); return o; }, // six round heads about a seventh
  five: (q) => { const g = leafy(q, 0.235, 0.25, 0.1, 0.4), o = []; for (let k = 0; k < 5; k++) o.push([shade(g, k % 2 ? -0.03 : 0.05), 0, k / 5 * TAU, 1, 0]); o.push([ball(q ? 14 : 8, q ? 8 : 5, 0.225, 0.16, 0.225, 0.06), 1, 0, 1, 2]); return o; },
  four: (q) => { const g = leafy(q, 0.3, 0.27, 0.1, 0.42), o = []; for (let k = 0; k < 4; k++) o.push([shade(g, k % 2 ? -0.03 : 0.05), 0, k / 4 * TAU + 0.78, 1, 0]); o.push([ball(q ? 14 : 8, q ? 8 : 5, 0.225, 0.16, 0.225, 0.06), 1, 0, 1, 2]); return o; },
  brush: (q) => { const n = q ? 28 : 14, prof = [[0, -0.08], [0.34, -0.08], [0.56, -0.02], [0.56, 0.06], [0.34, 0.12], [0, 0.12]], ruff = skin(n, 5, (a, v) => { const i = Math.round(v * 5), [r, y] = prof[i], w = i > 1 && i < 4 ? Math.cos(a * 7) : 0; return [Math.cos(a) * r * (1 + 0.16 * w), y, -Math.sin(a) * r * (1 + 0.16 * w)]; });
    ruff.C = ruff.P.filter((_, i) => i % 3 === 0).map((x, i) => 0.3 + 0.45 * Math.min(1, Math.hypot(x, ruff.P[i * 3 + 2]) / 0.6)); return [[ruff, 0.9, 0, 1, 0], [ball(q ? 14 : 8, q ? 8 : 5, 0.29, 0.22, 0.29, 0.08), 1, 0, 1, 3]]; }, // a round green face in one ruff with seven points
  plume: (q) => { const o = [], k0 = ball(q ? 14 : 8, q ? 9 : 5, 0.235, 0.34, 0.235, 0.3); k0.C = k0.P.filter((_, i) => i % 3 === 1).map((y) => 0.5 + 0.28 * Math.min(1, Math.floor((y + 0.04) / 0.14) % 2)); o.push([k0, 1, 0, 1, 0], [ball(8, 5, 0.09, 0.09, 0.09, 0.66), 1, 0, 0.999, 0.85]); for (let k = 0; k < 6; k++) o.push([up(ball(q ? 7 : 5, 4, 0.1, 0.17, 0.07), 0.3), 0, k / 6 * TAU + 0.3, 1, 3]); return o; }, // a fat spike in a collar
  spray: (q) => { const o = [], g = ball(q ? 8 : 5, q ? 6 : 4, 0.1, 0.17, 0.09); for (let k = 0; k < 7; k++) { const t = k / 7, l = 0.62 - t * 0.12; o.push([tinted([[rod([[0, -0.08, 0], [0, l, 0]], 0.028, 0.024, 0, 4), 3], [up(g, l), k % 2 ? 0.7 : 0.45]]), t * 0.9, k * 2.4, 1, 0]); } return o; }, // seven grains on stalks
  lantern: (q) => { const n = q ? 18 : 12, rib = (a) => Math.pow(Math.abs(Math.cos(a * 3)), 0.8), body = skin(n, q ? 9 : 6, (a, v) => { const y = 1 - v, r = 0.31 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.min(1, 0.02 + y * 0.98), 0.75))), 0.75) * (0.86 + 0.14 * rib(a + 0.52)); return [Math.cos(a) * r, -0.14 - 0.66 * y, 0.2 - Math.sin(a) * r]; });
    return [[body, 1, 0, 1, 0.5], [tinted([[rod([[0, -0.05, 0], [0, 0.1, 0.06], [0, 0.08, 0.17], [0, -0.16, 0.2]], 0.045, 0.045), 3], [tuck(ball(10, 4, 0.16, 0.055, 0.16), 0, -0.16, 0.2), 3]]), 0.5, 0, 1, 0]]; },
};
// how each shape opens: uTh = angle from the axis (outer part, change to the middle) when out of the bud, and when in full bloom; uFl = [height of the stack, size of the eyes (0: none), height of the head, lift]
const OPEN = { cone: [[1.0, 1.0, 1.42, 1.42], [0, 0.075, 0.1, 0.05]], head: [[1.1, 1.1, 1.45, 1.45], [0, 0.07, 0.07, 0.05]], umbel: [[1.05, 1.05, 1.35, 1.35], [0, 0.06, 0.09, 0.04]], five: [[0.95, 0.95, 1.4, 1.4], [0, 0.07, 0.1, 0.05]], four: [[0.95, 0.95, 1.42, 1.42], [0, 0.07, 0.1, 0.05]], brush: [[0.3, 0.3, 0.62, 0.62], [0, 0.075, 0.1, 0.05]], plume: [[1.0, 1.0, 1.4, 1.4], [0, 0.07, 0.3, 0.02]], spray: [[0.7, 0.6, 1.0, 0.85], [0, 0, 0, 0]], lantern: [[0, 0, 0, 0], [0, 0.085, -0.44, 0]] };
export function flowerGeo(sp) { const hi = bunch(FLOWER[sp.flower](1)), lo = bunch(FLOWER[sp.flower](0)), b = hi.P.length / 3; return { P: hi.P.concat(lo.P), N: hi.N.concat(lo.N), I: hi.I, lo: lo.I.map((i) => i + b), extra: { aK: [hi.K.concat(lo.K), 4] } }; }

// ---------- the table ----------
// leaf sites: at = places along a stem; put: 'turn' (round the stem), 'pair' (left and right), 'whorl' (all round, along the stem); lean = angle away from the stem; face = how much the upper side turns to the player
// wide = stem radius [young, added with weight]; from = the first stem is bare below this; bare = share of old leaves that have dropped; tip = how far a flat flower leans to the player
const base = { young: '#8bcf2e', old: '#9a5b34', ring: '#6b4a2a', core: '#ffc51f', wide: [0.072, 0.03], lean: 1.05, face: 1.2, put: 'turn', from: 0.5, bare: 0, bloom: 1, tip: 1.2, aside: 0.12, nod: 1.75, sparse: 0, front: 0.1, spread: 0 }; // spread: how far a leaf of several blades reaches to the side, kept clear of an empty drop; aside, nod: how far a flower moves and turns out from under a drop; sparse: of 5 stems, how many carry leaves (0: all); flat: its flowers look straight at the player, so two on one joint would lie in each other: one is drawn, and a gold ring lies over the petals
const HEAD = { plume: 1.15, brush: 0.8, four: 0.9, five: 0.85, cone: 0.82 }; // how far a flower at the top of a plant stands over its stem, in steps, for bloom 1
const S = (o) => { const s = Object.assign({}, base, o); [s.th, s.fl] = OPEN[s.flower]; s.head = s.hang ? 0.8 : Math.max(0.8, (HEAD[s.flower] || 0) * s.bloom + 0.08); return s; };
export const SPECIES = {
  larch: S({ leaf: 'puff', flower: 'cone', bloom: 1.2, pal: ['#1fa03a', '#34b935', '#5fd035', '#90e33c', '#bdf255'], at: [0.26, 0.66], lean: 1.1, face: 0.95, size: 0.84, from: 0.7, front: 0.1 }),
  reed: S({ leaf: 'strap', flower: 'plume', pal: ['#159a5a', '#27b25a', '#45c65a', '#6ed65c', '#9be668'], young: '#8fdc4a', old: '#3faa48', wide: [0.09, 0.008], at: [0.12, 0.62], lean: 0.42, face: 0.55, size: 1.6, from: 0, bloom: 1.25, tip: 0.35, aside: 0.3, nod: 0.75 }),
  arch: S({ leaf: 'grass', flower: 'spray', pal: ['#5aa83a', '#74bf3c', '#90d244', '#abe04e', '#c6ee62'], young: '#a5dc4c', old: '#6cab38', wide: [0.062, 0.012], at: [0.15, 0.6], lean: 0.5, face: 0.6, size: 1.3, from: 0, tip: 0.2 }),
  arms: S({ leaf: 'clover', flower: 'head', pal: ['#14964a', '#22ad4c', '#38c252', '#5ad25c', '#86e270'], young: '#8fdc5a', old: '#4fa83c', wide: [0.062, 0.014], at: [0.42], lean: 1.0, face: 1.6, size: 0.8, from: 0 }),
  fork: S({ leaf: 'oval', flower: 'umbel', pal: ['#128a4e', '#1ea452', '#34b956', '#55cb58', '#80dc62'], young: '#93c24a', old: '#a9764c', wide: [0.072, 0.03], at: [0.3, 0.78], put: 'pair', lean: 1.05, face: 1.1, size: 0.86, from: 0.55, bloom: 1.0 }),
  stair: S({ leaf: 'bamboo', flower: 'plume', pal: ['#2aa04a', '#44b848', '#66cc4a', '#8edc50', '#b4ea64'], young: '#a6e04a', old: '#62bd3c', ring: '#eaf29a', wide: [0.115, 0.014], rings: [[0.04, 0.5], 1.24, 0.045], at: [0.53], lean: 0.95, face: 1.0, size: 1.0, from: 0.3, bloom: 1.25, tip: 0.35, aside: 0.22, nod: 1.0, spread: 0.35 }),
  arches: S({ leaf: 'bramble', flower: 'five', pal: ['#17803e', '#259a42', '#3fb24a', '#64c652', '#90da62'], young: '#e8705a', old: '#b8323c', ring: '#ffb08a', wide: [0.072, 0.02], thorns: [[0.2, 0.1, 2.5], [0.5, 3.2, 2.5], [0.8, 0.2, 2.5]], at: [0.5], lean: 0.95, face: 1.3, size: 0.95, from: 0.3, bloom: 1.1 }),
  horsetail: S({ leaf: 'crown', flower: 'cone', pal: ['#0f9a68', '#1fb06a', '#3cc46c', '#66d674', '#96e684'], young: '#98e070', old: '#4cb55a', ring: '#1f5c40', wide: [0.092, 0.008], rings: [[0.46], 1.3, 0.07], at: [0.5], put: 'whorl', size: 0.62, from: 0 }),
  spruce: S({ leaf: 'skirt', flower: 'cone', pal: ['#0c7a62', '#12906a', '#1fa672', '#3cbc7a', '#6cd28c'], young: '#c08a4a', old: '#9a5836', wide: [0.072, 0.024], at: [0.12, 0.62], put: 'whorl', up: 1, size: 0.86, from: 0.2, front: 0 }),
  hawthorn: S({ leaf: 'hawthorn', flower: 'five', pal: ['#2f8f2c', '#46a634', '#62bc3e', '#84d04a', '#a8e25c'], young: '#c09a48', old: '#a06a50', ring: '#c9a184', wide: [0.07, 0.03], thorns: [[0.25, 0.1, 3.0], [0.7, 3.3, 3.0]], at: [0.25, 0.72], lean: 1.0, face: 1.4, size: 0.66, from: 0.5, bloom: 0.95 }),
  yew: S({ leaf: 'comb', flower: 'cone', pal: ['#14703a', '#1f883e', '#33a044', '#54b84c', '#86d058'], young: '#a4b04a', old: '#a8543a', wide: [0.068, 0.032], at: [0.25, 0.75], put: 'whorl', size: 0.62, from: 0.3, front: 0.05 }),
  dogwood: S({ leaf: 'round', flower: 'four', pal: ['#23984a', '#38b04c', '#54c452', '#78d65a', '#a0e66c'], young: '#ff6a4a', old: '#d8303c', wide: [0.072, 0.02], at: [0.3, 0.72], put: 'pair', lean: 1.05, face: 1.1, size: 0.84, from: 0.4, bloom: 1.05 }),
  thistle: S({ leaf: 'thistle', flower: 'brush', pal: ['#36a88c', '#4cba98', '#68cca4', '#8adcb0', '#aeeac0'], young: '#a4e47e', old: '#58b884', ring: '#d8f0c0', wide: [0.078, 0.022], at: [0.42], lean: 0.95, face: 1.1, size: 0.95, from: 0, tip: 1.2, sparse: 1, bloom: 0.95, aside: 0.16, flat: 1 }),
  rowan: S({ leaf: 'rowan', flower: 'umbel', pal: ['#1c9a68', '#2fb26c', '#4cc86e', '#74da76', '#a0ea84'], young: '#c0a05a', old: '#a5826e', wide: [0.07, 0.03], at: [0.3, 0.75], lean: 0.95, face: 1.2, size: 0.78, from: 0.5, bloom: 0.95 }),
  lantern: S({ leaf: 'heart', flower: 'lantern', pal: ['#279a3a', '#3eb23e', '#5cc646', '#82d850', '#aae864'], young: '#c8dc58', old: '#b08a4c', wide: [0.075, 0.024], at: [0.5], lean: 1.05, face: 1.5, size: 1.05, from: 0.3, sparse: 3, hang: 1, tip: 0, bloom: 1.4 }),
};
