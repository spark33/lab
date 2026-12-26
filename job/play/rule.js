// Big Shadow: what the wall says. An exact port of work/rule.py; work/rule-test.js compares the two on the whole floor.
(function (root) {
  'use strict';
  var WALL_W = 200, WALL_H = 150, NEAR = 4, NIGHT = 0.42;

  function V(sh) { this.sh = sh; this.d = {}; for (var i = 0; i < sh.length; i++) this.d[sh[i][0]] = { x: sh[i][1], w: sh[i][2], h: sh[i][3] }; }
  V.prototype = {
    // how many units of its width are on the wall
    vis: function (n) { var q = this.d[n]; return q ? Math.max(0, Math.min(WALL_W, q.x + q.w / 2) - Math.max(0, q.x - q.w / 2)) : 0; },
    // at least half of it is on the wall; a giant counts from 80 units
    has: function (n) { var q = this.d[n]; return !!q && this.vis(n) >= Math.min(q.w / 2, 80); },
    half: function (n, upto) { if (!this.d[n]) return false; var f = this.vis(n) / this.d[n].w; return 0.15 <= f && f < (upto || 0.5); },
    share: function () { return share(this.sh); },
    night: function () { return this.share() >= NIGHT; },
    H: function (n) { return this.d[n] ? this.d[n].h : 0; },
    big: function (a, b, r) { return this.has(a) && (!this.has(b) || this.d[a].h >= (r || 1.3) * this.d[b].h); },
    lap: function (a, b) {
      if (!(this.has(a) && this.has(b))) return -999;
      var p = this.d[a], q = this.d[b], o = Math.min(p.x + p.w / 2, q.x + q.w / 2) - Math.max(p.x - p.w / 2, q.x - q.w / 2);
      return o > 0 ? o / Math.min(p.w, q.w) : o;
    },
    touch: function (a, b) { return this.lap(a, b) >= 0.1; },
    over: function (a, b) { return this.has(a) && this.has(b) && Math.abs(this.d[a].x - this.d[b].x) <= 0.5 * Math.max(this.d[a].w, this.d[b].w); },
    r: function (a, b) { return this.d[a].h / this.d[b].h; },
    on: function (a, b, lo, hi) { return this.over(a, b) && lo <= this.r(a, b) && this.r(a, b) <= hi; },
    inside: function (a, b) {
      if (!(this.has(a) && this.has(b))) return false;
      var p = this.d[a], q = this.d[b];
      return Math.abs(p.x - q.x - -0.06 * q.w) + p.w / 2 <= 0.3 * q.w && p.h <= 0.75 * q.h;
    },
    right: function (a, b) { return this.has(a) && this.has(b) && this.d[a].x > this.d[b].x; },
    level: function (a, b, k) { return this.has(a) && this.has(b) && 1 / k <= this.r(a, b) && this.r(a, b) <= k; },
    // top of the shadow reaches the window
    atWindow: function (n) { var q = this.d[n]; return this.has(n) && q.x + q.w / 2 >= 144 && q.x - q.w / 2 <= 156 && q.h >= 72; }
  };

  // how much of the wall is black, looked up in 50 strips
  function share(sh) {
    var t = [], i, k, sum = 0;
    for (i = 0; i < 50; i++) t.push(0);
    for (k = 0; k < sh.length; k++) {
      var x = sh[k][1], w = sh[k][2], h = Math.min(WALL_H, sh[k][3]), to = Math.min(49, Math.floor((x + w / 2 - 2) / 4));
      for (i = Math.max(0, Math.ceil((x - w / 2 - 2) / 4)); i <= to; i++) if (h > t[i]) t[i] = h;
    }
    for (i = 0; i < 50; i++) sum += t[i];
    return sum / (WALL_H * 50);
  }

  function yes() { return true; }
  function night(v) { return v.night(); }
  // [picture id][state] = [[ending, test], ...]; the first true test counts
  var ENDS = {
    1: [[['night', night],
      ['bite', function (v) { return v.touch('mouse', 'cat'); }],
      ['win', function (v) { return v.big('mouse', 'cat', 1.4); }],
      ['small', yes]]],
    2: [[['night', night],
      ['goose', function (v) { return v.touch('goose', 'leo') || v.touch('goose', 'ada'); }],
      ['win', function (v) { return v.level('leo', 'ada', 1.35) && v.lap('leo', 'ada') >= -1; }],
      ['giant', function (v) { return v.big('ada', 'leo', 1.4); }],
      ['apart', yes]]],
    3: [[['night', night],
      ['arrest', function (v) { return v.touch('coat', 'burglar'); }],
      ['admirer', function (v) { return v.touch('coat', 'granny'); }],
      ['half', function (v) { return v.half('coat', 0.8) && v.H('coat') >= 1.3 * v.H('burglar'); }],
      ['win', function (v) { return v.big('coat', 'burglar'); }],
      ['proud', yes]]],
    4: [[['night', night],
      ['antlers', function (v) { return v.on('cactus', 'man', 1.05, 1.9); }],
      ['win', function (v) { return v.on('plant', 'man', 1.05, 2.3); }],
      ['chest', function (v) { return v.on('plant', 'man', 0, 1.05); }],
      ['bald', yes]]],
    5: [[['night', night],
      ['self', function (v) { return v.on('crown', 'king', 1.0, 1.7); }],
      ['win', function (v) { return v.on('crown', 'frog', 1.0, 1.75); }],
      ['kiss', function (v) { return v.touch('king', 'frog'); }],
      ['monster', function (v) { return v.big('frog', 'king', 0.85); }],
      ['step', yes]]],
    6: [[['night', night],
      ['win', function (v) { return v.inside('granny', 'wolf'); }],
      ['bite', function (v) { return v.touch('granny', 'wolf'); }],
      ['tail', function (v) { return v.touch('goose', 'wolf'); }],
      ['giantgoose', function (v) { return !v.has('wolf') && v.has('goose') && v.H('goose') >= 60; }],
      ['half', function (v) { return v.half('wolf'); }],
      ['bigdinner', function (v) { return !v.has('wolf') && v.has('granny') && v.H('granny') >= 42; }],
      ['nowolf', function (v) { return !v.has('wolf'); }],
      ['free', yes]]],
    7: [[['night', night],
      ['bite', function (v) { return v.touch('mouse', 'cat'); }],
      ['goosebite', function (v) { return v.touch('goose', 'cat'); }],
      ['claim', function (v) { return v.touch('mouse', 'cheese'); }],
      ['flee', function (v) { return v.big('mouse', 'cat', 1.4); }],
      ['guard', yes]],
    [['night2', night],
      ['goosecheese', function (v) { return v.touch('goose', 'cheese'); }],
      ['win', function (v) { return v.lap('mouse', 'cheese') >= 0.1; }],
      ['chick', function (v) { return v.touch('goose', 'mouse'); }],
      ['diet', yes]]],
    8: [[['night', night],
      ['giant', function (v) { return v.has('ada') && v.H('ada') >= 75; }],
      ['down', function (v) { return v.atWindow('ladder'); }],
      ['gooseup', function (v) { return v.touch('ladder', 'goose'); }],
      ['short', function (v) { var q = v.d.ladder; return v.has('ladder') && q.x + q.w / 2 >= 142 && q.x - q.w / 2 <= 158; }],
      ['wait', yes]],
    [['night2', night],
      ['win', function (v) { return v.touch('goose', 'leo') && v.right('goose', 'leo'); }],
      ['between', function (v) { return v.touch('goose', 'leo'); }],
      ['adabite', function (v) { return v.touch('goose', 'ada') && v.right('goose', 'ada'); }],
      ['tail', function (v) { return v.touch('goose', 'ada'); }],
      ['apart', yes]]],
    9: [[['night', night],
      ['bite', function (v) { return v.touch('mouse', 'cat'); }],
      ['chase', function (v) { return v.touch('dog', 'cat'); }],
      ['leave', function (v) { return v.big('mouse', 'cat', 1.4); }],
      ['watch', yes]],
    [['win', night],
      ['monster', function (v) { return v.has('mouse') && v.H('mouse') >= 36; }],
      ['pet', function (v) { return v.has('mouse'); }],
      ['ride', function (v) { return v.has('dog'); }],
      ['bright', yes]]]
  };

  // [[name, x of the middle of the foot, width, height], ...], uncut
  function shadows(pic, state, cx, cz) {
    var T = pic.states[state].things, out = [];
    for (var n in T) {
      var x = T[n][0], z = T[n][1], w = T[n][2], h = T[n][3];
      if (cz > z + NEAR) {
        var s = cz / (cz - z), X = cx + (x - cx) * s;
        if (X + w * s / 2 > 0 && X - w * s / 2 < WALL_W) out.push([n, X, w * s, h * s]);
      }
    }
    return out;
  }
  function counts(sh, name) { return new V(sh).has(name); }
  // Which pairs mean something, per picture and half: the rim must never promise what no ending keeps.
  // [a, b] = touching; [a, b, gap] = that near is enough; [a, b, lo, hi] = one worn by the other, at this ratio of heights
  var MATTER = {
    1: [[['mouse', 'cat']]], 2: [[['leo', 'ada', -1], ['goose', 'leo'], ['goose', 'ada']]], 3: [[['coat', 'burglar'], ['coat', 'granny']]],
    4: [[['plant', 'man', 0, 2.3], ['cactus', 'man', 1.05, 1.9]]], 5: [[['crown', 'king', 1, 1.7], ['crown', 'frog', 1, 1.75], ['king', 'frog']]],
    6: [[['granny', 'wolf'], ['goose', 'wolf']]], 7: [[['mouse', 'cat'], ['goose', 'cat'], ['mouse', 'cheese']], [['goose', 'cheese'], ['mouse', 'cheese'], ['goose', 'mouse']]],
    8: [[['ladder', 'goose']], [['goose', 'leo'], ['goose', 'ada']]], 9: [[['mouse', 'cat'], ['dog', 'cat']], []]
  };
  // whose shadows get the rim, by the same measure as the endings
  function touching(sh, pic, state) {
    var v = new V(sh), o = {};
    MATTER[pic.id][state].forEach(function (p) {
      if (p.length === 4 ? v.on(p[0], p[1], p[2], p[3]) : p.length === 3 ? v.lap(p[0], p[1]) >= p[2] : v.touch(p[0], p[1])) o[p[0]] = o[p[1]] = true;
    });
    return o;
  }
  function look(pic, state, cx, cz) {
    var v = new V(shadows(pic, state, cx, cz)), E = ENDS[pic.id][state], i = 0;
    while (!E[i][1](v)) i++;
    // last resort when the hero has no shadow to speak of
    if (i === E.length - 1 && !v.has(pic.hero) && pic.states[state].ends.blank) return 'blank';
    return E[i][0];
  }

  root.RULE = { NIGHT: NIGHT, shadows: shadows, share: share, counts: counts, touching: touching, look: look };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RULE;
})(typeof window !== 'undefined' ? window : globalThis);
