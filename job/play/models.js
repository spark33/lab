/* Where They Fall: every shape in the game, built from code. Vertex = position 3, normal 3, colour 3 (linear), part 1. Forward is +z, up is +y, one unit is one cell. */
(function () {
'use strict';
const TAU = Math.PI * 2;
function Mesh() { this.d = []; }
const P = Mesh.prototype;
P.tri = function (a, b, c, na, nb, nc, col, part) { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], part); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
P.flat = function (a, b, c, col, part) { const n = norm(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, n, n, n, col, part); };
P.quad = function (a, b, c, d, col, part) { this.flat(a, b, c, col, part); this.flat(a, c, d, col, part); };
/* rough > 0 makes a stone: vertices pushed about and faces flat */
P.ell = function (c, r, col, part, seg, rough, seed) {
  seg = seg || 8; const rows = Math.max(4, Math.round(seg * .7)), pt = []; let q = seed || 1; const rn = () => { q = (q * 16807) % 2147483647; return q / 2147483647 - .5; };
  for (let i = 0; i <= rows; i++) { const row = [], th = Math.PI * i / rows; for (let j = 0; j < seg; j++) { const ph = TAU * j / seg, k = 1 + (rough || 0) * rn() * ((i && i < rows) ? 1 : 0), n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; row.push([[c[0] + n[0] * r[0] * k, c[1] + n[1] * r[1] * k, c[2] + n[2] * r[2] * k], norm([n[0] / r[0], n[1] / r[1], n[2] / r[2]])]); } pt.push(row); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = pt[i][j], b = pt[i][(j + 1) % seg], d = pt[i + 1][j], e = pt[i + 1][(j + 1) % seg];
    if (rough) { if (i) this.flat(a[0], b[0], e[0], col, part); if (i < rows - 1) this.flat(a[0], e[0], d[0], col, part); } else { if (i) this.tri(a[0], b[0], e[0], a[1], b[1], e[1], col, part); if (i < rows - 1) this.tri(a[0], e[0], d[0], a[1], e[1], d[1], col, part); } }
  return this;
};
/* a round bar from a to b */
P.bar = function (a, b, r0, r1, col, part, n, cap) {
  n = n || 7; const ax = norm(sub(b, a)), u = norm(cross(Math.abs(ax[1]) > .9 ? [1, 0, 0] : [0, 1, 0], ax)), v = cross(ax, u);
  for (let i = 0; i < n; i++) { const f = t => { const A = TAU * t / n; return add([u[0] * Math.cos(A), u[1] * Math.cos(A), u[2] * Math.cos(A)], v, Math.sin(A)); }, n0 = f(i), n1 = f(i + 1), p0 = add(a, n0, r0), p1 = add(a, n1, r0), q0 = add(b, n0, r1), q1 = add(b, n1, r1);
    this.tri(p0, p1, q1, n0, n1, n1, col, part); this.tri(p0, q1, q0, n0, n1, n0, col, part);
    if (cap !== 0) { if (r1 > 0) this.tri(b, q0, q1, ax, ax, ax, col, part); const m = [-ax[0], -ax[1], -ax[2]]; if (r0 > 0) this.tri(a, p1, p0, m, m, m, col, part); } }
  return this;
};
/* a box, optionally turned about y and tapering at the top */
P.box = function (c, s, col, part, ry, top) {
  const h = [s[0] / 2, s[1] / 2, s[2] / 2], k = top === undefined ? 1 : top, co = Math.cos(ry || 0), si = Math.sin(ry || 0), p = (x, y, z) => { const f = y > 0 ? k : 1, X = x * h[0] * f, Z = z * h[2] * f; return [c[0] + X * co + Z * si, c[1] + y * h[1], c[2] - X * si + Z * co]; };
  const q = (a, b, d, e) => this.quad(p(...a), p(...b), p(...d), p(...e), col, part);
  q([-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]); q([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); q([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]);
  q([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); q([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]); return this;
};
/* parts: 0 still, 1 2 legs, 3 4 wings, 5 turning head, 6 eyes (shine at night), 7 fire, 8 9 arms, 20-29 house windows, 30 throwing arm, 31 drum skin, 32 flag */
const FLINT = [.085, .13, .36], EYE = [1, .92, .62], WOOD = [.23, .115, .05], DARK = [.1, .05, .025], LIME = [.46, .41, .32], IRON = [.09, .095, .11], STONE = [.3, .295, .27];
const ACC = { bow: [.62, .055, .04], sling: [.78, .4, .03], hook: [.05, .13, .5], frost: [.5, .76, .9], kiln: [.85, .2, .03], drum: [.27, .05, .12] };
const make = {
  pebble(m) { m.ell([0, .2, 0], [.175, .16, .185], FLINT, 0, 9, .16, 7); for (const s of [-1, 1]) { m.bar([s * .075, .1, 0], [s * .08, 0, .02], .045, .055, DARK, s < 0 ? 1 : 2, 5); m.ell([s * .07, .25, .155], [.036, .042, .025], EYE, 6, 6); } },
  boulder(m) { m.ell([0, .4, 0], [.36, .35, .34], [.27, .265, .235], 0, 9, .2, 11); m.ell([-.2, .62, -.08], [.16, .12, .15], [.12, .16, .05], 0, 7, .2, 4); m.box([0, .53, .27], [.4, .07, .14], [.17, .165, .15], 0); for (const s of [-1, 1]) { m.bar([s * .17, .2, 0], [s * .19, 0, .03], .1, .12, [.16, .155, .14], s < 0 ? 1 : 2, 6); m.ell([s * .12, .44, .315], [.05, .05, .03], EYE, 6, 6); m.bar([s * .33, .42, .02], [s * .43, .17, .12], .085, .1, [.2, .195, .175], s < 0 ? 8 : 9, 6); } },
  slime(m) { m.ell([0, .13, 0], [.25, .19, .27], [.27, .29, .03], 0, 12); m.ell([.03, .1, -.24], [.14, .08, .17], [.2, .22, .025], 0, 8); for (const s of [-1, 1]) { m.bar([s * .09, .26, .12], [s * .11, .39, .17], .022, .018, [.27, .29, .03], 0, 5); m.ell([s * .11, .4, .18], [.042, .042, .042], [.03, .03, .02], 0, 6); } },
  moth(m) { m.ell([0, .05, 0], [.06, .06, .16], [.3, .2, .12], 0, 7); m.ell([0, .08, .15], [.055, .055, .055], [.45, .33, .2], 0, 6); for (const s of [-1, 1]) { const w = s < 0 ? 3 : 4, a = [s * .04, .06, .1], b = [s * .36, .06, .2], c = [s * .33, .06, -.1], d = [s * .04, .06, -.08], e = [s * .22, .06, -.26], C = [.86, .78, .6], E = [.6, .3, .12]; const q = (x, y, z, col) => { m.flat(x, y, z, col, w); m.flat(x, z, y, col, w); }; q(a, b, c, C); q(a, c, d, C); q(d, c, e, E); m.bar([s * .02, .1, .19], [s * .1, .15, .3], .01, .008, DARK, 0, 4); m.ell([s * .22, .066, .06], [.05, .012, .05], [.12, .05, .03], w, 6); } },
  seed(m) { m.ell([0, .2, 0], [.15, .18, .15], [.72, .25, .035], 0, 9); m.ell([0, .3, 0], [.17, .09, .17], [.24, .12, .04], 0, 9); m.bar([0, .36, 0], [.02, .52, 0], .018, .012, [.2, .32, .04], 0, 5); for (const s of [-1, 1]) { const a = [.02, .5, 0], b = [s * .13, .58, .03], c = [s * .05, .62, -.03]; m.flat(a, b, c, [.3, .5, .06], 0); m.flat(a, c, b, [.3, .5, .06], 0); m.bar([s * .06, .08, 0], [s * .07, 0, .02], .035, .045, DARK, s < 0 ? 1 : 2, 5); m.ell([s * .055, .22, .135], [.03, .036, .02], [.98, .9, .7], 6, 6); } },
  mole(m) { m.ell([0, .16, -.02], [.17, .16, .26], [.095, .06, .085], 0, 10); m.ell([0, .14, .24], [.06, .05, .07], [.75, .3, .28], 0, 7); for (const s of [-1, 1]) { m.ell([s * .19, .07, .12], [.09, .035, .1], [.75, .33, .3], s < 0 ? 1 : 2, 6); m.ell([s * .065, .24, .16], [.02, .02, .02], EYE, 6, 5); } },
  /* the shell: a cap in three plates. The back one goes last, the front one first, and then you see its eyes */
  shell1(m) { plate(m, 1.05 * Math.PI, 1.95 * Math.PI); }, shell2(m) { plate(m, .34 * Math.PI, 1.0 * Math.PI, .015); }, shell3(m) { plate(m, 0 - .02 * Math.PI, .3 * Math.PI, .03); },
  hill(m) { m.ell([0, .02, 0], [.24, .15, .24], [.2, .095, .045], 0, 9, .3, 3); m.ell([.1, .1, .08], [.1, .08, .1], [.27, .14, .07], 0, 6, .3, 9); },
  giant(m) { const C = [.29, .265, .21], S = [.165, .15, .115]; for (const s of [-1, 1]) { m.bar([s * .2, .98, 0], [s * .24, .45, .05], .19, .16, C, s < 0 ? 1 : 2, 9); m.bar([s * .24, .47, .05], [s * .25, .05, -.02], .16, .14, C, s < 0 ? 1 : 2, 9); m.ell([s * .25, .07, .1], [.17, .09, .27], S, s < 0 ? 1 : 2, 8); }
    m.ell([0, 1.02, 0], [.38, .24, .26], S, 0, 10); m.ell([0, 1.42, 0], [.46, .5, .3], C, 0, 12); m.ell([0, 1.7, .02], [.5, .22, .27], C, 0, 10); m.bar([0, 1.8, .02], [0, 2, .05], .13, .13, C, 0, 8); m.ell([0, 2.17, .07], [.24, .27, .24], C, 0, 11); m.box([0, 2.24, .27], [.32, .05, .08], S, 0); for (const s of [-1, 1]) m.ell([s * .09, 2.17, .28], [.04, .04, .03], [.98, .55, .15], 6, 6); m.box([0, 2.04, .28], [.16, .035, .05], [.2, .17, .14], 0);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m.bar([s * .06, 1.52 - i * .13, .3], [s * .3, 1.49 - i * .13, .235], .022, .015, [.33, .36, .2], 0, 4);
    m.bar([-.48, 1.72, 0], [-.66, 1.25, .1], .13, .11, C, 8, 8); m.bar([-.66, 1.27, .1], [-.6, .86, .3], .11, .1, C, 8, 8); m.bar([.48, 1.72, 0], [.72, 1.4, .12], .13, .11, C, 9, 8); m.bar([.72, 1.42, .12], [.74, 1.55, .5], .11, .1, C, 9, 8); m.bar([.74, 1.3, .52], [.82, 2.5, .62], .055, .17, WOOD, 9, 8); m.ell([.82, 2.5, .62], [.18, .16, .18], WOOD, 9, 8, .2, 5); },
  /* towers: the foot stays still, part 5 turns to face the mark */
  bow(m) { leg4(m, .3, .2, .62); m.box([0, .64, 0], [.58, .07, .58], WOOD, 0); rail(m, .27, .67); m.bar([0, .66, 0], [0, .84, 0], .06, .05, DARK, 5, 7); m.box([0, .87, .06], [.1, .08, .62], WOOD, 5); m.bar([-.4, .9, .16], [0, .9, .32], .025, .035, ACC.bow, 5, 6); m.bar([.4, .9, .16], [0, .9, .32], .025, .035, ACC.bow, 5, 6); m.bar([-.4, .9, .16], [0, .9, -.1], .009, .009, LIME, 5, 4); m.bar([.4, .9, .16], [0, .9, -.1], .009, .009, LIME, 5, 4); m.bar([0, .93, -.1], [0, .93, .42], .016, .016, LIME, 5, 5); m.bar([0, .93, .4], [0, .93, .5], .035, 0, IRON, 5, 5); flag(m, ACC.bow, -.26, -.26); },
  sling(m) { m.box([0, .06, 0], [.66, .12, .7], DARK, 0); for (const s of [-1, 1]) { m.bar([s * .24, .1, .22], [s * .2, .62, 0], .045, .04, WOOD, 5, 6); m.bar([s * .24, .1, -.24], [s * .2, .62, 0], .045, .04, WOOD, 5, 6); } m.bar([-.27, .62, 0], [.27, .62, 0], .045, .045, IRON, 5, 7); m.bar([0, .62, 0], [0, 1.18, -.3], .045, .035, WOOD, 30, 6); m.bar([0, .62, 0], [0, .36, .14], .05, .05, WOOD, 30, 6); m.box([0, .32, .16], [.26, .24, .2], ACC.sling, 30); m.ell([0, 1.22, -.32], [.12, .11, .12], STONE, 30, 7, .2, 3); flag(m, ACC.sling, -.28, -.28); },
  hook(m) { m.bar([0, 0, 0], [0, .5, 0], .27, .2, STONE, 0, 8); m.bar([0, .5, 0], [0, .56, 0], .25, .25, DARK, 0, 8); m.bar([0, .55, -.1], [0, 1.0, .12], .06, .05, WOOD, 5, 6); m.bar([0, 1.0, .1], [0, 1.02, .56], .05, .035, WOOD, 5, 6); m.bar([0, .62, -.12], [0, 1.02, .5], .02, .02, LIME, 5, 4); m.bar([-.16, .66, -.08], [.16, .66, -.08], .1, .1, ACC.hook, 5, 9); m.bar([0, 1.0, .54], [0, .78, .56], .02, .02, IRON, 5, 5); m.bar([0, .78, .56], [0, .7, .64], .03, .02, IRON, 5, 5); m.bar([0, .7, .64], [0, .78, .7], .025, 0, IRON, 5, 5); flag(m, ACC.hook, -.24, -.2); },
  frost(m) { m.bar([0, 0, 0], [0, .34, 0], .3, .22, STONE, 0, 7); for (const [x, z, h, r, a] of [[0, 0, .82, .13, .02], [.14, .08, .5, .09, .1], [-.13, .1, .56, .085, -.1], [.03, -.15, .5, .08, .02]]) { const b = [x, .28, z], t = [x + a, .28 + h * .72, z]; m.bar(b, t, r, r * .85, ACC.frost, 0, 6); m.bar(t, [x + a * 1.3, .28 + h, z], r * .85, 0, [.75, .9, .97], 0, 6); } },
  kiln(m) { m.bar([0, 0, 0], [0, .3, 0], .34, .33, [.42, .13, .06], 0, 10); m.bar([0, .3, 0], [0, .62, 0], .33, .19, [.48, .16, .07], 0, 10); m.bar([0, .62, 0], [0, .86, 0], .13, .12, [.33, .1, .05], 0, 8); m.bar([0, .86, 0], [0, .9, 0], .15, .15, DARK, 0, 8); m.ell([0, .9, 0], [.1, .05, .1], [1, .45, .08], 7, 7); m.ell([0, .2, .3], [.13, .13, .06], [1, .38, .06], 7, 8); m.box([0, .36, .31], [.34, .06, .1], STONE, 0); m.box([-.3, .08, .24], [.16, .14, .3], WOOD, 0, .4); },
  drum(m) { m.box([0, .05, 0], [.6, .1, .6], DARK, 0); for (const s of [-1, 1]) for (const t of [-1, 1]) m.bar([s * .24, .08, t * .24], [s * .2, .4, t * .2], .035, .035, WOOD, 0, 5); m.bar([0, .3, 0], [0, .72, 0], .29, .33, ACC.drum, 0, 12); m.bar([0, .72, 0], [0, .75, 0], .35, .35, DARK, 0, 12); m.bar([0, .75, 0], [0, .77, 0], .31, .3, LIME, 31, 12); m.bar([0, .34, 0], [0, .37, 0], .32, .32, LIME, 0, 12); for (const s of [-1, 1]) { m.bar([s * .1, .86, .1], [s * .4, 1.02, .28], .016, .02, WOOD, 31, 5); m.ell([s * .1, .86, .1], [.045, .045, .045], LIME, 31, 6); } },
  arrow(m) { m.bar([0, 0, -.24], [0, 0, .2], .022, .022, LIME, 0, 5); m.bar([0, 0, .18], [0, 0, .32], .05, 0, IRON, 0, 5); m.box([0, 0, -.2], [.1, .012, .12], ACC.bow, 0); },
  rock(m) { m.ell([0, 0, 0], [.13, .12, .13], STONE, 0, 7, .25, 3); },
  ember(m) { m.ell([0, 0, 0], [.1, .1, .1], [1, .42, .06], 7, 7); },
  claw(m) { m.bar([0, 0, -.12], [0, 0, .1], .03, .03, IRON, 0, 5); for (const a of [0, 2.1, 4.2]) { const x = Math.cos(a) * .1, y = Math.sin(a) * .1; m.bar([0, 0, .08], [x, y, .2], .025, .02, IRON, 0, 5); m.bar([x, y, .2], [x * .5, y * .5, .3], .02, 0, IRON, 0, 5); } },
  flag(m) { m.bar([0, 0, 0], [0, .62, 0], .022, .016, LIME, 0, 5); for (const w of [0, 1]) { const a = [.01, .6, 0], b = [.3, .5, 0], c = [.01, .38, 0]; if (w) m.flat(a, c, b, [1, 1, 1], 32); else m.flat(a, b, c, [1, 1, 1], 32); } },
  stone(m) { m.ell([0, 0, 0], [.5, .5, .5], [1, 1, 1], 0, 6, .22, 5); },
  bush(m) { m.ell([0, .16, 0], [.26, .2, .24], [.06, .085, .025], 0, 7, .3, 5); m.ell([.18, .12, .1], [.17, .15, .17], [.075, .1, .03], 0, 6, .3, 8); m.ell([-.15, .1, .12], [.15, .12, .14], [.05, .075, .025], 0, 6, .3, 2); },
  tuft(m) { for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * .05, z = Math.sin(a) * .05, q = [x, 0, z], u = [x * 2.6, .12 + (i % 3) * .035, z * 2.6]; m.flat([q[0] - z * .4, 0, q[2] + x * .4], [q[0] + z * .4, 0, q[2] - x * .4], u, [1, 1, 1], 0); } },
  tree(m) { m.bar([0, 0, 0], [.03, .5, 0], .07, .045, DARK, 0, 6); m.ell([0, .82, 0], [.38, .36, .38], [.055, .08, .022], 0, 8, .28, 6); m.ell([.2, .66, .16], [.24, .2, .24], [.07, .1, .028], 0, 7, .28, 3); m.ell([-.2, .7, .08], [.22, .2, .24], [.045, .066, .02], 0, 7, .28, 12); },
  house(m) { const W = [.50, .45, .35], R = [.135, .055, .034], x = 1.62, z0 = -.62, z1 = .62; m.box([0, .06, 0], [3.4, .16, 1.4], STONE, 0); m.box([0, .78, 0], [3.24, 1.4, 1.24], W, 0);
    const e = 1.5, r = 2.0, o = 1.76; const A = [-o, e - .06, z1 + .16], B = [o, e - .06, z1 + .16], C = [o - .25, r, 0], D = [-o + .25, r, 0], E = [-o, e - .06, z0 - .16], F = [o, e - .06, z0 - .16]; m.quad(A, B, C, D, R, 0); m.quad(F, E, D, C, R, 0); m.flat(B, F, C, R, 0); m.flat(E, A, D, R, 0); m.quad(A, E, F, B, DARK, 0);
    for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, y = e - .06 + (r - e + .06) * t, z = (z1 + .16) * (1 - t); m.box([0, y + .012, z + .02], [2 * (o - .25 * t) - .02, .018, .05], [.12, .05, .03], 0); }
    for (const s of [-1, 1]) { m.box([s * 1.05, 2.02, -.05], [.26, .5, .26], [.36, .12, .07], 0); m.box([s * 1.05, 2.28, -.05], [.32, .05, .32], STONE, 0); }
    for (let i = 0; i < 10; i++) { const c = i % 5, wy = i < 5 ? 1.13 : .5, wx = (c - 2) * .6; m.box([wx, wy, z1 + .005], [.42, .5, .04], [.3, .16, .08], 0); m.box([wx, wy, z1 + .02], [.35, .43, .04], [1, .62, .2], 20 + i); m.box([wx, wy, z1 + .045], [.025, .43, .012], [.3, .16, .08], 0); m.box([wx, wy, z1 + .045], [.35, .025, .012], [.3, .16, .08], 0); }
    m.box([0, .4, z0 - .01], [.5, .72, .05], DARK, 0); }
};
/* a slab of the cap between two angles (0 is +x, half a turn is -x, 1.5 is the back) */
function plate(m, a0, a1, out) { const n = 5, k = 1 + (out || 0), R = [.262 * k, .27 * k, .272 * k], C = [.36, .315, .225], E = [.07, .055, .035], p = (a, t, q) => [Math.cos(a) * Math.sin(t) * R[0] * q, .125 + Math.cos(t) * R[1] * q, Math.sin(a) * Math.sin(t) * R[2] * q], rows = [.1, .75, 1.35, 1.85];
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; for (let j = 0; j < 3; j++) { const g = 1 - .07 * ((i + j) % 2); m.quad(p(a, rows[j], 1), p(b, rows[j], 1), p(b, rows[j + 1], 1), p(a, rows[j + 1], 1), C.map(v => v * g), 0); } m.quad(p(a, rows[3], 1), p(b, rows[3], 1), p(b, rows[3], .82), p(a, rows[3], .82), E, 0); }
  for (const a of [a0, a1]) for (let j = 0; j < 3; j++) m.quad(p(a, rows[j], 1.012), p(a, rows[j + 1], 1.012), p(a, rows[j + 1], .84), p(a, rows[j], .84), E, 0); }
function leg4(m, a, b, h) { for (const s of [-1, 1]) for (const t of [-1, 1]) m.bar([s * a, 0, t * a], [s * b, h, t * b], .045, .04, WOOD, 0, 5); for (const [x, z, w, d] of [[0, 1, 1, 0], [0, -1, 1, 0], [1, 0, 0, 1], [-1, 0, 0, 1]]) { m.bar([x * .27 - w * .27, .2, z * .27 - d * .27], [x * .23 + w * .23, .46, z * .23 + d * .23], .022, .022, DARK, 0, 4); } m.box([0, .3, 0], [.4, .5, .4], LIME, 0, 0, .8); }
function rail(m, a, y) { for (const s of [-1, 1]) for (const t of [-1, 1]) m.bar([s * a, y, t * a], [s * a, y + .16, t * a], .022, .022, WOOD, 0, 4); for (const s of [-1, 1]) { m.bar([-a, y + .14, s * a], [a, y + .14, s * a], .018, .018, WOOD, 0, 4); m.bar([s * a, y + .14, -a], [s * a, y + .14, a], .018, .018, WOOD, 0, 4); } }
function flag(m, c, x, z) { m.bar([x, 0, z], [x, 1.22, z], .018, .014, LIME, 0, 4); const a = [x + .01, 1.2, z], b = [x + .26, 1.12, z], d = [x + .01, 1.02, z]; m.flat(a, b, d, c, 32); m.flat(a, d, b, c, 32); }
const out = {}; for (const k in make) { const m = new Mesh(); make[k](m); out[k] = new Float32Array(m.d); }
window.MODELS = out; window.ACCENT = ACC;
})();
