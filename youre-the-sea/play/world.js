// You're the Sea: the rules. World px and seconds, y = 0 at the sea, 600 at the dunes. One edge for every strip. Ported from ../../work/idea-30/sea.py.
// create(i) takes the index in LEVELS (0 = level 1) or a level object. In 'ready' nothing moves until the first finger(y).
// moods: ball lying|riding|home, turtle waiting|digging|riding|paddling (slow water left it)|home, boat dry|rocking|riding|right, toddler playing|running|following|safe,
//        bather lying|feet|hopping|happy, castle whole|slumped|gone
(function (root) {
  const DT = 1 / 120, FAST = 160, SLOW = 145, REST = 40, TAU = .08, VMAX = 600, GRIP = 25, DEEP = 60, SLIDE = 60, LIMIT = 60, COLD = .6, MIN = 5, MAX = 600;
  const B = (kind, x, y, goal) => ({kind, x, y, goal: goal === undefined ? null : goal});
  const LEVELS = [
    {id: 1, name: 'The boy and his ball', hint: "You're the sea. Drag up and down. He wants his ball.", bodies: [B('ball', 195, 120, 380)]},
    {id: 2, name: 'Somebody small', hint: 'The turtle wants to go home to the water.', bodies: [B('turtle', 195, 220)]},
    {id: 3, name: 'Both at once', hint: 'He wants his ball. The turtle wants to go home.', bodies: [B('ball', 125, 110, 420), B('turtle', 265, 220)]},
    {id: 4, name: 'Low boat, high ball', hint: 'A boat needs deep, fast water. A sandcastle can take one wave.', bodies: [B('boat', 85, 90, 230), B('ball', 305, 150, 430), B('castle', 195, 350)]},
    {id: 5, name: 'First steps', hint: "The little one runs from the water. Don't touch him.", bodies: [B('toddler', 150, 130, 500), B('castle', 240, 350), B('ball', 330, 110, 440), B('boat', 60, 90, 240)]},
    {id: 6, name: 'Two of them', hint: '', bodies: [B('ball', 50, 110, 250), B('castle', 150, 212), B('turtle', 235, 330), B('ball', 320, 150, 460)]},
    {id: 7, name: 'Sunday sunbather', hint: '', bodies: [B('boat', 39, 80, 245), B('ball', 267, 110, 400), B('castle', 195, 250), B('turtle', 121, 225), B('bather', 351, 300, 380)]},
    {id: 8, name: 'Too good a throw', hint: '', bodies: [B('toddler', 60, 130, 490), B('ball', 330, 400, 200), B('castle', 150, 310), B('turtle', 240, 360)]},
    {id: 9, name: 'August', hint: '', bodies: [B('toddler', 117, 130, 510), B('ball', 273, 110, 380), B('castle', 195, 300), B('bather', 351, 330, 490), B('boat', 39, 80, 190)]},
    {id: 10, name: 'High and dry', hint: '', bodies: [B('boat', 60, 325, 200), B('turtle', 240, 330), B('ball', 330, 100, 420), B('castle', 150, 300)]},
    {id: 11, name: 'The low castle', hint: '', bodies: [B('boat', 39, 120, 320), B('toddler', 117, 130, 500), B('castle', 195, 250), B('turtle', 268, 200), B('ball', 335, 110, 430)]}
  ];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  function create(which) {
    const level = typeof which === 'object' ? which : LEVELS[which];
    const w = {level, edge: REST, v: 0, fast: false, wet: REST, t: 0, state: 'ready', why: '', who: -1, stuck: -1, events: [],
      bodies: level.bodies.map(b => ({kind: b.kind, x: b.x, y: b.y, vy: 0, goal: b.goal, ok: b.kind === 'castle', riding: false, held: false, wets: 0, near: 0,
        mood: {ball: 'lying', turtle: 'waiting', boat: 'dry', toddler: 'playing', bather: 'lying', castle: 'whole'}[b.kind], _slide: 0, _crept: 0, _af: false, _wet: false, _hop: 0, soak: 0, _run: -1, _back: -1}))};
    let want = null, f = REST, acc = 0, up = false, down = false;
    const say = (e, i) => w.events.push(i === undefined ? {e} : {e, i});
    const lose = (why, i) => { w.state = 'lost'; w.why = why; w.who = i; say('lost', i); };

    w.finger = y => {
      if (y === null || y === undefined) { if (want !== null) f = w.edge; want = null; return; }
      want = f = clamp(y, MIN, MAX);
      if (w.state === 'ready') w.state = 'play';
    };

    function sea() {
      if (want === null) f += clamp(REST - f, -SLIDE * DT, SLIDE * DT);
      w.v = clamp((f - w.edge) / TAU, -VMAX, VMAX); w.edge += w.v * DT;
      up = w.v > (up ? SLOW : FAST); down = -w.v > (down ? SLOW : FAST); w.fast = up || down;   // the rules use what is drawn
      w.wet = Math.max(w.edge, w.wet - 12 * DT);
    }

    function floater(b, i, E) {                                   // ball, turtle
      const ball = b.kind === 'ball';
      if (b.ok) return;
      if (E >= b.y) {
        if (!b._af) { b._af = true; say(ball ? 'float' : 'grip', i); }
        if (ball) { b.y = E; b.riding = true; } else b.riding = false;
      } else if (b._af && E < b.y - (ball && !down && Math.abs(b.y - b.goal) <= 40 ? 10 : GRIP)) {   // at the child's feet a small step back is enough
        if (down) { if (!ball && !b.riding) say('go', i); b.y = E + GRIP; b.riding = true; b._crept = 0; }
        else { b._af = b.riding = false; if (!ball) b._slide = 1.6; say('left', i); }
      }
      if (b._af) b._slide = 0; else if (b._slide > 0) { if (b._slide > 1 && b._crept < 14) { b.y -= 24 * DT; b._crept += 24 * DT; } b._slide -= DT; }   // it tries to follow the water: too slow, not too rough
      b.held = ball ? !b._af : b._af && !b.riding;
      if (ball ? !b._af && Math.abs(b.y - b.goal) <= 40 : b.y <= 75) { b.ok = true; b.riding = false; say('ok', i); }
      b.near = clamp(1 - (b.y - E) / 70, 0, 1);
      b.mood = b.ok ? 'home' : b.riding ? 'riding' : ball ? 'lying' : b._af ? 'digging' : b._slide > 0 ? 'paddling' : 'waiting';
    }

    function boat(b, i, E) {
      const was = b.riding;
      if (E >= b.y + DEEP) { b._af = true; b.riding = up; if (up) b.y = Math.min(E - DEEP, b.y + w.v * DT); }   // carried along, never jumps to the edge
      else if (b._af && E < b.y + DEEP - GRIP) { if (down) { b.y = E - DEEP + GRIP; b.riding = true; } else b._af = b.riding = false; }
      else if (!w.fast) b.riding = false;
      if (b.riding && !was) say('float', i); if (!b.riding && was) say('left', i);
      b.held = !b.riding;
      const ok = Math.abs(b.y - b.goal) <= 35 && E < b.y;
      if (ok !== b.ok) say(ok ? 'ok' : 'notok', i); b.ok = ok;
      b.near = clamp((E - b.y) / DEEP, 0, 1);
      b.mood = b.riding ? 'riding' : ok ? 'right' : E >= b.y ? 'rocking' : 'dry';
    }

    function toddler(b, i, E) {
      if (b.ok) return;
      b._run -= DT; b._back -= DT;                                // only so that events and poses don't flicker
      if (E > b.y - 90) { if (b._run <= -.4) say('run', i); b._run = .15; b.y += 120 * DT; }
      else if (E < b.y - 130 && b.y > 130) { if (b._back <= -.4) say('turn', i); b._back = .15; b.y -= 80 * DT; }
      if (E > b.y + 10) return lose('caught', i);
      if (b.y >= b.goal - 10) { b.ok = true; say('ok', i); }
      b.near = clamp(1 - (b.y - 90 - E) / 60, 0, 1);
      b.mood = b.ok ? 'safe' : b._run > 0 ? 'running' : b._back > 0 ? 'following' : 'playing';
    }

    function bather(b, i, E) {
      if (b._hop > 0) { b._hop -= DT; if (b._hop <= 0) { b.y += 80; say('hop', i); } }
      else if (E > b.y) {                                         // at her parasol a short touch is only cold feet
        if (Math.abs(b.y - b.goal) < 10 && b.soak < 1) { if (!b.soak) say('touch', i); b.soak = Math.min(1, b.soak + DT / COLD); }
        else { b._hop = .8; b.soak = 0; say('wet', i); }
      } else b.soak = 0;
      if (b.y > b.goal + 10) return lose('parasol', i);
      const ok = Math.abs(b.y - b.goal) < 10 && b._hop <= 0 && E < b.y;
      if (ok !== b.ok) say(ok ? 'ok' : 'notok', i); b.ok = ok;
      b.near = clamp(1 - (b.y - E) / 70, 0, 1);
      b.mood = b._hop > 0 ? 'hopping' : ok ? 'happy' : b.near > 0 ? 'feet' : 'lying';
    }

    function castle(b, i, E) {
      if (E > b.y && !b._wet) {
        b._wet = true; b.wets++; say('wet', i); b.mood = b.wets > 1 ? 'gone' : 'slumped';
        if (b.wets > 1) { b.ok = false; return lose('castle', i); }
      }
      if (E < b.y - 30) b._wet = false;
      b.near = clamp(1 - (b.y - E) / 70, 0, 1);
    }

    // the castle has had its one wave and the water has left it: from now on the edge can't go over it. Is there somebody who would need that?
    function lost(b, c) {
      if (b.kind === 'ball') return !b.ok && (b.goal - 40 > c || !b._af && b.y > c);
      if (b.kind === 'turtle') return !b.ok && !b._af && b.y > c && (b._slide <= 1 || b._crept >= 14);   // not while it still creeps
      if (b.kind === 'boat') return b.y < b.goal - 35 ? b.goal - 35 + DEEP > c : b.y > b.goal + 35 && !b._af && b.y + DEEP > c;
      if (b.kind === 'toddler') return !b.ok && b.goal - 10 > c + 92;
      if (b.kind === 'bather' && b._hop <= 0) for (let y = b.y; y < b.goal - 10; y += 80) if (y >= c) return true;
      return false;
    }
    function hopeless() {
      const k = w.bodies.find(b => b.kind === 'castle'); if (!k || !k.wets || k._wet) return;
      const i = w.bodies.findIndex(b => lost(b, k.y)); if (i >= 0) { w.stuck = i; say('stuck', i); }
    }

    const RULE = {ball: floater, turtle: floater, boat, toddler, bather, castle};
    function sub() {
      sea();
      if (w.state !== 'play') return;
      w.t += DT;
      for (let i = 0; i < w.bodies.length; i++) {
        const b = w.bodies[i], y = b.y; RULE[b.kind](b, i, w.edge); b.vy = (b.y - y) / DT;
        if (w.state === 'lost') return;
      }
      if (w.bodies.every(b => b.ok)) { w.state = 'won'; say('won'); }
      else if (w.t >= LIMIT) lose('time', -1);
      else if (w.stuck < 0) hopeless();
    }
    w.step = dt => { if (w.state === 'ready') return; acc += dt; while (acc >= DT - 1e-9) { acc -= DT; sub(); } };
    return w;
  }
  const World = {LEVELS, create, FAST, REST, LIMIT, DEEP, GRIP};
  if (typeof module !== 'undefined' && module.exports) module.exports = World; else root.World = World;
})(typeof window !== 'undefined' ? window : globalThis);
