// The rule and nothing else. A floor is {lady: frog or null}.
var Rule = {
  start: function (L) { var now = {}; L.start.forEach(function (p) { now[p[0]] = p[1]; }); return now; },
  // The ladies a frog hasn't asked yet, next one first. `last` is the lady he asked or danced with last.
  hat: function (L, frog, last) { var h = L.frogs[frog]; return h.slice(h.indexOf(last) + 1); },
  // One tap: the new floor, every asking in order, and the frog who went home (or null). null if she has no partner.
  tap: function (L, floor, lady) {
    if (!floor[lady]) return null;
    var now = Object.assign({}, floor), him = now[lady], last = lady, steps = []; now[lady] = null;
    while (him) {
      var hat = Rule.hat(L, him, last); if (!hat.length) return { now: now, steps: steps, home: him };
      var l = hat[0], had = now[l], likes = L.ladies[l], keep = !had || likes.indexOf(him) < likes.indexOf(had) ? him : had;
      steps.push({ frog: him, lady: l, had: had, keep: keep }); now[l] = keep; last = l; him = keep === him ? had : him;
    }
    return { now: now, steps: steps, home: null };
  },
  won: function (L, now) { return L.want.every(function (w) { return now[w[0]] === w[1]; }); }
};
if (typeof module !== "undefined") module.exports = Rule;
