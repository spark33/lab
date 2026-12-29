// Every Bud: which day it is. #day=2027-01-04 stands in for the player's own date (for tests, and for looking before the start); #today opens the current day.
//   Today.level() -> the level of the day (the same object as long as the date is the same), or null before the first day
//   Today.wanted() -> the same, but only when the address asks for the day's level and not for the shelf or one of the fifteen
(function (root) {
  let kept = null;
  const hash = () => new URLSearchParams(location.hash.slice(1));
  const date = () => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(hash().get('day') || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(); };
  function level() { const lv = DailyLevel.forDate(date()); if (!lv) return null; if (kept && kept.date === lv.date) return kept;
    const [day, n, month] = lv.name.split(' '); lv.name = `${day} ${n} ${month.slice(0, 3)}`; return (kept = lv); } // "Wed 30 Sep": the long form doesn't fit beside the signs
  function wanted() { const h = hash(); return !h.has('shelf') && !h.has('level') && (h.has('day') || h.has('today')) ? level() : null; }
  root.Today = { level, wanted };
})(window);
