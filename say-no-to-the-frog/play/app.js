(function () {
"use strict";
var BG = "#e2a07c", FLOOR = "#cf7f5b", SHADE = "#b96a49", CREAM = "#fff3dc", FOLD = "#ead3ae", INK = "#2d2430", SKIN = "#f6cfa8", GOLD = "#ffd76a", RED = "#c2352b", MINT = "#bfe0d2";
var FROG = ["#3f8f4a", "#2c6fb0", "#ee7d1c", "#8a4fa3"], HAIR = ["#2d2430", "#c2352b", "#f2bd2e", "#8f9aa6"];
var FN = ["Bo", "Cy", "Gus", "Ned"], LN = ["Ada", "Fay", "Joy", "Mimi"];
var $ = function (id) { return document.getElementById(id); }, svg = $("floor"), still = matchMedia("(prefers-reduced-motion:reduce)");
function r1(v) { return Math.round(v * 10) / 10; }

// ---- drawing, ported shape for shape from work/idea-17/dance.py
function poly(p, c, x) { return '<polygon points="' + p.map(function (q) { return r1(q[0]) + "," + r1(q[1]); }).join(" ") + '" fill="' + c + '"' + (x || "") + "/>"; }
function dot(x, y, r, c, ry) { return '<ellipse cx="' + r1(x) + '" cy="' + r1(y) + '" rx="' + r1(r) + '" ry="' + r1(ry || r) + '" fill="' + c + '"/>'; }
function line(p, w, c) { return '<polyline points="' + p.map(function (q) { return r1(q[0]) + "," + r1(q[1]); }).join(" ") + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
function curve(a, b, c, w, k) { return '<path d="M' + a + "Q" + b + " " + c + '" fill="none" stroke="' + k + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
function at(x, y, k, s, more) { return '<g transform="translate(' + r1(x) + " " + r1(y) + ")" + (k !== 1 ? " scale(" + k + ")" : "") + '"' + (more || "") + ">" + s + "</g>"; }
function text(x, y, size, t) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '">' + t + "</text>"; }

function frogHead(n) {
  var c = FROG[n], s = "", eyes, r;
  if (n === 0) { s = dot(0, 3, 19, c, 15); eyes = [[-10, -11], [10, -11]]; r = 8; }
  if (n === 1) { s = dot(0, 5, 25, c, 11); eyes = [[-17, -5], [17, -5]]; r = 7; }
  if (n === 2) { s = dot(0, 0, 14, c, 20); eyes = [[-9, -8], [9, -8]]; r = 7.5; }
  if (n === 3) { s = poly([[-27, -23], [-13, -11], [13, -11], [27, -23], [20, 7], [8, 18], [-8, 18], [-20, 7]], c); eyes = [[-9, -1], [9, -1]]; r = 6.5; }
  eyes.forEach(function (e) { s += dot(e[0], e[1], r, c) + dot(e[0], e[1], r * .72, CREAM) + dot(e[0] + 1, e[1] + .5, r * .38, INK); });
  var y = [8, 7, 9, 11][n], w = [10, 15, 7, 8][n];
  return s + curve([-w, y], [0, y + 6], [w, y], 2.2, INK);
}
function ladyHead(n) {
  var c = HAIR[n], s = "", t, a;
  if (n === 0) s = dot(0, -17, 8.5, c) + dot(0, 0, 14.5, c);
  if (n === 1) { s = dot(0, -2, 14.5, c); [-1, 1].forEach(function (k) { s += line([[k * 12, 0], [k * 18, 7], [k * 19, 15]], 8, c) + dot(k * 19, 16, 3.4, CREAM); }); }
  if (n === 2) s = poly([[-19, 15], [-18, -8], [-10, -17], [10, -17], [18, -8], [19, 15]], c);
  if (n === 3) { for (t = 0; t < 9; t++) { a = Math.PI * (.88 + t * 1.24 / 8); s += dot(17 * Math.cos(a) * .95, 1 + 15 * Math.sin(a), 7.5, c); } s += dot(0, -4, 14, c); }
  s += dot(0, 4, 11, SKIN, 11.5);
  if (n === 0 || n === 3) s += poly([[-11, 0], [-8, -8], [8, -8], [11, 0], [0, -4]], c);
  if (n === 1) s += poly([[-11, 2], [-8, -8], [8, -8], [11, 2], [0, -7]], c);
  if (n === 2) s += poly([[-12, 1], [-12, -9], [12, -9], [12, 1]], c);
  return s + dot(-4.3, 5, 1.7, INK) + dot(4.3, 5, 1.7, INK) + curve([-3.5, 10], [0, 12.5], [3.5, 10], 1.6, RED);
}
function card(l, o, ring) {
  return poly([[-17 + o, 1], [17 + o, 1], [18 + o, -29], [-18 + o, -29]], ring ? GOLD : CREAM) + poly([[-17 + o, 0], [17 + o, 0], [17 + o, -2.5], [-17 + o, -2.5]], INK) +
    at(o, -14.5, .62, ladyHead(l)) + (ring ? poly([[-19 + o, 1], [19 + o, 1], [20 + o, -30], [-20 + o, -30]], "none", ' stroke="' + RED + '" stroke-width="3" stroke-linejoin="round"') : "");
}
function brim(n) { return [-81, -74, -80, -74][n] - 5; }
function wob(i) { return [-1, 1.5, -1][i % 3]; }
function frogBody(n, hat, kick, ring) {
  var c = FROG[n], s = "", y = [-81, -74, -80, -74][n], w = n === 3 ? 20 : 25;
  [-1, 1].forEach(function (k) {
    if (kick && k < 0) s += line([[-9, -26], [-25, -27], [-31, -14]], 7, c) + dot(-35, -13, 9, c, 3.6);
    else s += line([[k * 9, -26], [k * 17, -14], [k * 11, -3]], 7, c) + dot(k * 15, -2, 9, c, 3.6);
  });
  s += dot(0, -34, 17, c, 19) + poly([[-15, -44], [15, -44], [17, -28], [10, -17], [0, -22], [-10, -17], [-17, -28]], INK) + poly([[-6, -47], [6, -47], [0, -26]], CREAM) +
    poly([[0, -45], [-8, -50], [-8, -40]], RED) + poly([[0, -45], [8, -50], [8, -40]], RED) + at(0, -65, 1, frogHead(n)) + poly([[-w, y - 5], [w, y - 5], [w - 2, y], [2 - w, y]], INK);
  y -= 5; var top = "";
  hat.slice().reverse().forEach(function (l, i) { var last = i === hat.length - 1, q = at(0, y, 1, card(l, wob(i), last && ring)); if (last && ring) top = q; else s += q; y -= 28; });
  return s + poly([[-20, y], [18, y], [17, y - 4], [-19, y - 4]], INK) + top;
}
function ladyBody(n, likes, lit) {
  var s = dot(-9, -4, 7, INK, 4) + dot(9, -4, 7, INK, 4), i, j, y, a, b, k, h, c;
  for (i = 3; i >= 0; i--) {
    y = -118 + i * 28; a = 15 + i * 7; b = 24 + i * 7; k = 4 + i; h = b * 2 / k; c = lit.indexOf(likes[i]) >= 0 ? GOLD : i % 2 ? FOLD : CREAM;
    for (j = 0; j < k; j++) s += dot(-b + h * (j + .5), y + 27, h / 2, c, 4.5);
    s += poly([[-a, y], [a, y], [b, y + 27], [-b, y + 27]], c) + at(0, y + 15, [.6, .66, .6, .53][likes[i]], frogHead(likes[i]));
  }
  return s + poly([[-9, -128], [9, -128], [15, -117], [-15, -117]], INK) + poly([[-4, -134], [4, -134], [4, -126], [-4, -126]], SKIN) + at(0, -147, 1, '<g class="head">' + ladyHead(n) + "</g>");
}
function tag(who, L) {
  var c = null; L.want.forEach(function (w, i) { if (w.indexOf(who) >= 0) c = [GOLD, MINT][i]; });
  var n = 9 + 4.6 * who.length, y = 16;
  return (c ? poly([[-n - 9, y - 10], [n + 9, y - 10], [n + 3, y], [n + 9, y + 10], [-n - 9, y + 10], [-n - 3, y]], c) : "") + text(0, 21, 15, who);
}

// The picture is redrawn often; the rect that takes touches stays put, so a touch never loses what it started on.

// ---- state
var L, no = 0, now, left, busy = false, over = null, run = 0, speed = 1, downBusy = false, ending = false;
var F = {}, D = {}, K = 1, H = 494, ROW = [262, 467], saved = { done: 0 }, sound = false, ac = null;
try { saved = JSON.parse(localStorage.getItem("say-no-to-the-frog")) || saved; } catch (e) {}
function save() { try { localStorage.setItem("say-no-to-the-frog", JSON.stringify(saved)); } catch (e) {} }

function seatOf(l) { for (var i = 0; i < 4; i++) if (L.start[i][0] === l) return i; }
function seat(i) { var x = [98, 290, 100, 292][i], y = ROW[i >> 1] - (i % 2 ? 12 : 0); return { frog: [x - 47, y], lady: [x + 38, y - 3], y: y }; }
function put(o, x, y, turn) { o.x = x; o.y = y; o.g.setAttribute("transform", "translate(" + r1(x) + " " + r1(y) + ")" + (turn ? " rotate(" + r1(turn) + ")" : "")); }
function drawFrog(f) {
  var o = F[f], n = FN.indexOf(f), c = FROG[n];
  o.art.innerHTML = dot(0, -2, 38, SHADE, 11) + "<g" + (o.dance ? ' class="dance" style="transform-origin:43px 0"' : "") + ">" + (o.hold ? line([[13, -43], [34, -60]], 6, c) : "") +
    '<g transform="rotate(' + o.lean + ')">' + frogBody(n, o.hat.map(function (l) { return LN.indexOf(l); }), o.kick, o.ring) + "</g></g>" + (o.walk ? "" : tag(f, L));
}
function drawLady(l) {
  var o = D[l], i = o.seat;
  o.art.innerHTML = dot(0, -2, 38, SHADE, 11) + "<g" + (o.dance ? ' class="dance" style="transform-origin:-42px 0"' : "") + ">" + (o.hold ? line([[-11, -119], [-51, -57]], 5.5, SKIN) : line([[-11, -119], [-32, -100], [-42, -81]], 5.5, SKIN)) +
    line([[10, -122], [31, -103], [43, i % 3 ? -118 : -84]], 5.5, SKIN) + '<g transform="rotate(' + [2.9, -2.3, -2.3, 2.9][i] + ')">' +
    ladyBody(LN.indexOf(l), L.ladies[l].map(function (f) { return FN.indexOf(f); }), o.lit.map(function (f) { return FN.indexOf(f); })) + "</g></g>" + tag(l, L);
  if (!ending) o.g.setAttribute("aria-label", l + (now[l] ? ", dancing with " + now[l] : ", on her own") + ". Tap to say no.");
}
// Put everyone where the floor says they are.
function settle() {
  var g = $("folk");
  L.start.forEach(function (p, i) {
    var l = p[0], f = now[l], s = seat(i), d = D[l]; d.hold = !!f; d.lit = [];
    if (f) { var o = F[f]; o.hat = ending ? [] : Rule.hat(L, f, l); o.hold = true; o.walk = false; o.kick = i === 1 || i === 2; o.lean = [-4, 2, 2, -4][i]; o.ring = false; o.g.style.display = ""; g.appendChild(o.g); put(o, s.frog[0], s.frog[1]); drawFrog(f); }
    if (document.activeElement !== d.g) g.appendChild(d.g); put(d, s.lady[0], s.lady[1]); drawLady(l);
  });
  FN.forEach(function (f) { if (!LN.some(function (l) { return now[l] === f; })) F[f].g.style.display = "none"; });
}
function header() {
  var w = L.want, s = "", x, i, k, y, b;
  for (k = -4; k <= 4; k++) { // the bunting, hung again and again so a wide window has some too
    b = k * 390; for (i = 0; i < 13; i++) { x = b + 15 + i * 30; y = 66 + 12 * Math.sin(i / 12 * Math.PI); s += poly([[x - 13, y], [x + 13, y], [x, y + 23]], [RED, CREAM, GOLD][i % 3]); }
    var p = []; for (i = 0; i <= 26; i++) p.push([b + i * 15, 66 + 12 * Math.sin(i / 26 * Math.PI)]); s += line(p, 1.5, INK);
  }
  if (ending) s += text(195, 38, 21, "The last dance");
  else if (w.length === 1) s += at(36, 34, 1.05, ladyHead(LN.indexOf(w[0][0]))) + at(354, 34, 1.05, frogHead(FN.indexOf(w[0][1]))) + text(195, 30, 21, "Get " + w[0][0] + " dancing with " + w[0][1] + ".");
  else s += w.map(function (p, i) { var q = i ? 306 : 28; return at(q, 32, .85, ladyHead(LN.indexOf(p[0]))) + at(q + 46, 32, .85, frogHead(FN.indexOf(p[1]))); }).join("") + text(191, 20, 15, "Get " + w[0][0] + " with " + w[0][1]) + text(191, 38, 15, "and " + w[1][0] + " with " + w[1][1] + ".");
  if (!ending) { // one red paper for every tap
    var t = left ? left + (left === 1 ? " tap left" : " taps left") : over === "won" ? "" : "No taps left", x0 = 195 - (L.taps * 34 + (over === "won" ? 0 : 82)) / 2; y = w.length === 1 ? 40 : 45;
    for (i = 0; i < L.taps && over !== "won"; i++) { x = x0 + i * 34; s += i < left ? poly([[x, y], [x + 29, y - 1], [x + 30, y + 17], [x + 1, y + 18]], RED) : poly([[x, y], [x + 29, y - 1], [x + 30, y + 17], [x + 1, y + 18]], "none", ' stroke="' + SHADE + '" stroke-width="1.5" stroke-dasharray="3 3"'); }
    s += '<text x="' + (x0 + L.taps * 34 + 4) + '" y="' + (y + 13.5) + '" font-size="13.5" style="text-anchor:start">' + t + "</text>";
  }
  $("top").innerHTML = s;
  if (w.length) { var x1 = $("top").querySelectorAll("text"), room = w.length === 1 ? 250 : 168, f = w.length === 1 ? 21 : 15, m = w.length === 1 ? 1 : 2; for (i = 0; i < m; i++) { var wide = x1[i].getComputedTextLength(); if (wide > room) x1[i].setAttribute("font-size", r1(f * room / wide)); } }
}
function fit() {
  var foot = $("foot").offsetHeight, w = innerWidth, h = innerHeight - foot; K = Math.min(w / 390, h / 494, 1.3); H = Math.max(494, Math.min(620, h / K));
  var e = H - 494; ROW = [262 + e * .4, 467 + e * .8];
  svg.setAttribute("viewBox", "0 0 390 " + r1(H)); svg.setAttribute("width", r1(390 * K)); svg.setAttribute("height", r1(H * K));
  $("room").innerHTML = '<rect x="-3000" y="-3000" width="7000" height="3200" fill="' + BG + '"/>' + poly([[-3000, 178 + e * .4 + 138], [4000, 160 + e * .4 - 166], [4000, 4000], [-3000, 4000]], FLOOR);
}

// ---- time. Everything waits on tw(), so one speed and one stop reach the whole chain.
function tw(ms, step, my) {
  return new Promise(function (ok) {
    var t = 0, was = performance.now(); if (still.matches && step) step(1);
    (function go(n) {
      if (my !== run) return; // the level was restarted: this chain just stops
      t += Math.max(0, n - was) * speed; was = n; var k = Math.min(1, t / ms);
      if (step && !still.matches) step(k); if (k < 1) requestAnimationFrame(go); else ok();
    })(was);
  });
}
function ease(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2; }
function out(k) { return 1 - Math.pow(1 - k, 3); }
function move(o, x, y, ms, my, hop) {
  var a = o.x, b = o.y;
  return tw(ms, function (k) { var e = ease(k); put(o, a + (x - a) * e, b + (y - b) * e - (hop ? Math.abs(Math.sin(k * Math.PI * 2)) * 9 : 0), hop ? Math.sin(k * Math.PI * 4) * 3 : 0); }, my);
}
function shake(l, my) { var h = D[l].g.querySelector(".head"); return tw(340, function (k) { h.setAttribute("transform", "translate(" + r1(Math.sin(k * Math.PI * 4) * 5 * (1 - k)) + " 0)"); }, my); }
function flyCard(o, l, my) {
  var g = document.createElementNS("http://www.w3.org/2000/svg", "g"), n = o.hat.length, x = o.x, y = o.y + brim(FN.indexOf(o.name)) - 28 * n;
  g.innerHTML = card(LN.indexOf(l), 0, true); $("fly").appendChild(g);
  return tw(430, function (k) { var e = out(k); g.setAttribute("transform", "translate(" + r1(x + (x > 300 ? 8 : 26) * e) + " " + r1(y - 46 * e) + ") rotate(" + r1(38 * e) + ")"); g.setAttribute("opacity", k < .6 ? 1 : r1((1 - k) / .4)); }, my).then(function () { g.remove(); });
}
function beep(yes) {
  if (!sound || !ac) return; var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle";
  o.frequency.setValueAtTime(yes ? 440 : 262, t); o.frequency.setValueAtTime(yes ? 587 : 208, t + .08);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24);
}
// How long a lady's answer stays up: longer while the rule is new, when it also gives her reason. A touch still hurries everything along.
function pace() { return no < 3 ? 1000 : 600; }
function why(up, l, rest) { return no < 3 ? up + " is higher on " + l + "'s dress, so she " + rest : l + " " + rest; }
function say(t) { // a caption too long for a narrow phone gets smaller, never cut
  var e = $("say"), z = 15; e.style.fontSize = ""; e.textContent = t; while (e.scrollHeight > e.clientHeight && z > 11) e.style.fontSize = (z -= .5) + "px";
}

var RULES = ["Tap a lady and she turns her frog down. He asks the ladies on his hat, top first. A lady keeps the frog higher on her dress.",
  "On her own, a lady says yes to anyone. Touch a frog to find him on every dress.",
  "A frog never asks the same lady twice. With none left to ask, he goes home.",
  "Who dances with whom only counts once everyone has stopped.",
  "You can tap any lady again, even the same one."];
function outcome() {
  var w = L.want.filter(function (p) { return now[p[0]] !== p[1]; })[0], l = w[0], f = w[1], home = !LN.some(function (x) { return now[x] === f; });
  return now[l] ? l + " is with " + now[l] + ", not " + f + "." : home ? f + " went home and " + l + " is on her own." : l + " is on her own.";
}

// ---- one tap and everything that follows from it
async function tapLady(l) {
  var my = run;
  if (over) { shake(l, my); var b = over === "won" ? $("next") : $("again"); b.classList.remove("nudge"); void b.offsetWidth; b.classList.add("nudge"); return; }
  if (!now[l]) { say(l + " is on her own. There is nobody to turn down."); beep(false); shake(l, my); return; }
  busy = true; speed = 1; clearLook(); left--; header();
  var r = Rule.tap(L, now, l), him = now[l], o = F[him], d = D[l];
  now = Object.assign({}, now); now[l] = null; d.hold = false; drawLady(l); say(l + " turns " + him + " down."); beep(false);
  await shake(l, my); o.hold = false; o.kick = false; drawFrog(him);
  for (var i = 0; i < r.steps.length; i++) {
    var s = r.steps[i], n = seatOf(s.lady), p = seat(n), slide = n % 2 ? 38 : 24; him = s.frog; o = F[him]; d = D[s.lady]; o.hold = o.kick = false; o.lean = 0; o.walk = true; drawFrog(him);
    $("folk").appendChild(o.g); say(him + " asks " + s.lady + ".");
    if (s.had) { F[s.had].kick = false; drawFrog(s.had); move(F[s.had], p.frog[0] - slide, p.frog[1], 300, my); move(d, p.lady[0] - slide, p.lady[1], 300, my); }
    await move(o, s.had ? p.lady[0] - slide + 66 : p.frog[0], p.y, 320, my, true);
    var c = o.hat[0]; o.hat = o.hat.slice(1); o.walk = false; flyCard({ name: him, hat: o.hat, x: o.x, y: o.y }, c, my); drawFrog(him);
    d.lit = s.had ? [him, s.had] : [him]; drawLady(s.lady);
    await tw(s.had ? 380 : 160, null, my);
    now[s.lady] = s.keep; d.lit = [s.keep]; beep(s.keep === him);
    if (!s.had) { say(s.lady + " is on her own, so she says yes to " + him + "."); o.hold = d.hold = true; drawFrog(him); drawLady(s.lady); await tw(pace(), null, my); }
    else if (s.keep === him) {
      say(why(him, s.lady, "drops " + s.had + (no < 3 ? "." : " for " + him + "."))); var x = F[s.had]; x.hold = false; x.kick = false; drawFrog(s.had); d.hold = false; drawLady(s.lady);
      await tw(pace(), null, my); (function (o, d, him, l, p) { move(d, p.lady[0], p.lady[1], 240, my); move(o, p.frog[0], p.frog[1], 240, my).then(function () { o.hold = d.hold = true; d.lit = []; drawFrog(him); drawLady(l); }); })(o, d, him, s.lady, p);
    } else {
      say(why(s.had, s.lady, "keeps " + (no < 3 ? "him." : s.had + "."))); drawLady(s.lady); shake(s.lady, my); await tw(pace(), null, my);
      move(F[s.had], p.frog[0], p.frog[1], 240, my); await move(d, p.lady[0], p.lady[1], 240, my); d.lit = []; drawLady(s.lady);
    }
  }
  if (r.home) { o = F[r.home]; o.hold = o.kick = false; drawFrog(r.home); $("folk").appendChild(o.g); say("No ladies left to ask. " + r.home + " goes home."); await tw(260, null, my); await move(o, o.x < 195 ? -60 : 450, o.y, 520, my, true); }
  await tw(260, null, my);
  now = r.now; busy = false; speed = 1; settle();
  if (Rule.won(L, now)) win(my);
  else if (!left) { over = "lost"; say(outcome()); $("again").classList.add("main"); }
  else { // a pair that can no longer happen is said out loud, not left to be found out
    var lost = L.want.filter(function (w) { return now[w[0]] !== w[1] && !LN.some(function (x) { return now[x] === w[1] && F[w[1]].hat.indexOf(w[0]) >= 0; }); })[0];
    if (lost) { say(LN.some(function (x) { return now[x] === lost[1]; }) ? lost[1] + " has already asked " + lost[0] + ". He can't ask her again." : outcome()); $("again").classList.add("main"); }
    else say(outcome() + " " + (left === 1 ? "One tap left." : left + " taps left."));
  }
}
async function win(my) {
  over = "won"; header(); saved.done = Math.max(saved.done, no + 1); save(); dots(); beep(true);
  say(L.want.map(function (w) { return w[0] + " is dancing with " + w[1]; }).join(" and ") + ".");
  $("next").hidden = false; $("sound").hidden = true;
  L.want.forEach(function (w) { dance(w[0]); }); await tw(1000, null, my); LN.forEach(dance);
}
function dance(l) { if (D[l].dance) return; D[l].dance = true; drawLady(l); var f = now[l]; if (f) { F[f].dance = true; F[f].kick = true; drawFrog(f); } }

// ---- looking a frog up: his tier on every dress, and who he asks next
var look = null, lookAt = 0;
function lookUp(f) { clearLook(); look = f; lookAt = performance.now(); F[f].ring = true; drawFrog(f); LN.forEach(function (l) { D[l].lit = [f]; drawLady(l); }); }
function clearLook() { if (!look) return; F[look].ring = false; drawFrog(look); look = null; LN.forEach(function (l) { D[l].lit = []; drawLady(l); }); }

// ---- levels
function build() {
  svg.innerHTML = '<g id="room"></g><g id="top"></g><g id="folk"></g><g id="fly"></g>'; F = {}; D = {}; look = null; fit(); header();
  FN.forEach(function (f) { var g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "frog"); g.dataset.f = f; g.innerHTML = '<g></g><rect class="hit" x="-31" y="-176" width="62" height="204"/>'; F[f] = { name: f, g: g, art: g.firstChild, hat: [], lean: 0, dance: ending }; $("folk").appendChild(g); });
  L.start.forEach(function (p, i) { var g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "lady"); g.dataset.l = p[0]; g.innerHTML = '<g></g><rect class="hit" x="-46" y="-172" width="92" height="202"/>'; if (!ending) { g.setAttribute("role", "button"); g.setAttribute("tabindex", "0"); } D[p[0]] = { g: g, art: g.firstChild, seat: i, lit: [], dance: ending }; $("folk").appendChild(g); });
  settle();
}
function open(n) {
  run++; no = n; ending = false; L = LEVELS[n]; now = Rule.start(L); left = L.taps; busy = false; over = null; speed = 1;
  $("next").hidden = true; $("sound").hidden = false; $("again").textContent = "Start again"; $("again").classList.remove("main"); $("say").classList.toggle("long", !n); say(RULES[n] || ""); dots(); build();
}
function finish() {
  run++; ending = true; busy = false; over = "end"; L = { want: [], taps: 0, frogs: {}, ladies: LEVELS[10].ladies, start: [["Ada", "Ned"], ["Joy", "Cy"], ["Mimi", "Gus"], ["Fay", "Bo"]] }; now = Rule.start(L);
  $("next").hidden = true; $("sound").hidden = false; $("again").textContent = "Back to the first level"; $("again").classList.remove("main"); no = -1; $("say").classList.remove("long"); saved.end = 1; save(); dots(); build(); say("Everyone is dancing. That was all eleven levels, and the game is over.");
}
function dots() {
  $("dots").innerHTML = LEVELS.map(function (_, i) { var d = i < saved.done; return '<button type="button" data-n="' + i + '" class="' + (d ? "done" : "") + (i === no ? " here" : "") + '"' + (i > saved.done ? " disabled" : "") + (i === no ? ' aria-current="true"' : "") + ' aria-label="Level ' + (i + 1) + (d ? ", solved" : "") + '"><i></i></button>'; }).join("");
}

// ---- hands. A touch that starts while frogs are asking only hurries them; it never becomes a tap on whoever is there afterwards.
document.addEventListener("pointerdown", function (e) {
  downBusy = busy; var inFoot = e.target.closest("button"); if (busy) { if (!inFoot) speed = 3; return; }
  var f = e.target.closest(".frog"), same = look; if (look) clearLook(); if (f && !ending && over !== "won" && same !== f.dataset.f) lookUp(f.dataset.f);
});
["pointerup", "pointercancel"].forEach(function (t) { document.addEventListener(t, function () { if (look && performance.now() - lookAt > 350) clearLook(); }); }); // a quick touch stays lit until the next one
svg.addEventListener("click", function (e) { if (busy || downBusy || ending) return; var g = e.target.closest(".lady"); if (g) tapLady(g.dataset.l); });
svg.addEventListener("keydown", function (e) { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (busy) { speed = 3; return; } var g = e.target.closest(".lady"); if (g && !ending && !e.repeat) tapLady(g.dataset.l); });
$("again").onclick = function () { open(ending ? 0 : no); };
$("next").onclick = function () { if (no + 1 < LEVELS.length) open(no + 1); else finish(); };
$("sound").onclick = function () { sound = !sound; if (sound) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } this.textContent = sound ? "Sound is on" : "Sound is off"; this.setAttribute("aria-pressed", sound); if (sound) beep(true); };
$("dots").onclick = function (e) { var b = e.target.closest("button"); if (b && !b.disabled) open(+b.dataset.n); };
addEventListener("resize", function () { say($("say").textContent); fit(); if (!busy) settle(); });
window.__frog = function () { return { no: no, now: now, left: left, busy: busy, over: over, ending: ending, look: look, speed: speed, say: $("say").textContent }; };
if (saved.end) finish(); else open(Math.min(saved.done, LEVELS.length - 1));
})();
