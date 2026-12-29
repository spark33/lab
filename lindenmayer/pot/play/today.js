// Every Bud: which day it is. #day=2027-01-04 stands in for the player's own date (for tests, and for looking before the start); #today opens the current day, #past=2027-01-05 an earlier one.
//   Today.level() -> the level of the day (the same object as long as the date is the same), or null before the first day and after the last
//   Today.week() -> the levels of the last seven days that had a twig, today's last; after the last puzzle the last seven stay
//   Today.before(ok) -> the newest level before today that ok() takes, however old, or null; Today.next() -> tomorrow's level, or null
//   Today.wanted() -> the level the address asks for, today's or an earlier one (level.past), and null for the shelf and the fifteen
(function (root) {
  const kept = {}, WEEK = 7;
  const hash = () => new URLSearchParams(location.hash.slice(1)), read = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m && new Date(+m[1], m[2] - 1, +m[3]); };
  const date = () => read(hash().get('day')) || new Date(), back = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n), num = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  function get(d, past) { const lv = DailyLevel.forDate(d); if (!lv) return null; const id = lv.date + (past ? ' past' : ''); if (kept[id]) return kept[id]; if (past) lv.past = true;
    const [day, n, month] = lv.name.split(' '); lv.name = `${day} ${n} ${month.slice(0, 3)}`; return (kept[id] = lv); } // "Wed 30 Sep": the long form doesn't fit beside the signs
  const level = () => get(date());
  function week() { const d = date(), last = DailyLevel.lastDate(), end = num(d) > num(last) ? last : d, out = []; for (let i = WEEK - 1; i >= 0; i--) { const x = back(end, i), lv = get(x, num(x) < num(d)); if (lv) out.push(lv); } return out; }
  function before(ok) { const d = date(), last = DailyLevel.lastDate(); for (let x = num(d) > num(last) ? last : back(d, 1), lv; (lv = get(x, true)); x = back(x, 1)) if (ok(lv)) return lv; return null; }
  const next = () => get(back(date(), -1));
  function wanted() { const h = hash(); if (h.has('shelf') || h.has('level')) return null; const p = read(h.get('past')); if (p && num(p) < num(date())) return get(p, true); return h.has('day') || h.has('today') || p ? level() : null; }
  root.Today = { level, wanted, week, before, next };
})(window);
