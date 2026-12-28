# Every Bud: check of 28 Dec 2026

Headless Chromium (Playwright), served from `python3 -m http.server`, viewport 390x844, touch on, device scale 2.
Strokes and taps were sent as real touch events (CDP `Input.dispatchTouchEvent`). The game's test hook `EveryBud`
was only read: to find where a pad dot is on screen and to see the card and result. Nothing was solved by calling code.

## Levels completed

All 15, in order, from a fresh save, each by drawing the twig stem by stem and tapping buds, then tapping Next:

1 Reed, 2 Bent Grass, 3 Clover, 4 Elder, 5 Bamboo, 6 Bramble, 7 Larch, 8 Horsetail, 9 Spruce, 10 Hawthorn,
11 Yew, 12 Dogwood, 13 Thistle, 14 Rowan, 15 Seed Pod.

Every one ended on "Solved with N stems, the fewest possible", bloomed and showed Next. The plant on screen matched
the engine's growth on every level. The whole run was repeated after the fix, and once more with reduced motion.

## Other things checked, all fine

- First load: plot 1, the finger hint on the pad, nothing cut off, no console messages.
- Reload in the middle of a level (Bamboo, Spruce, Rowan with one card half drawn): same plot, same twig, same tally.
  Reload on a solved plot (Larch): still solved, Next still there. Reload in the free plot and after the ending: fine.
- Ending: Next on plot 15 opens the sheet, all 15 plants grow together, "Every plant pressed, each with the fewest
  stems." A second Next opens the sheet without replaying. Finishing plot 15 first gives "This is what you grew.
  14 plots are not grown yet."
- Free plot: opens after plot 4, locked before. Drew on both cards, turned buds white, play button and day buttons,
  the 6-stem limit, "Full grown on day 4" on a heavy plant, Press, the note when the sheet holds 12, then on the
  sheet: grow one, Remove, Undo, Open (and Undo brings back the twig that was there).
- Landscape (844x390): rotated on plots 1, 5, 9, 12, 14, 15 and the free plot, cleared and redrew the answer on its
  side, rotated back. Rotated during a stroke. Fresh load in landscape. The sheet in landscape. Nothing was cut off
  or overlapped, and no sideways scroll.
- Over-par solve and Try again, the refused extra stem, tapping a stem to cut it, drawing back over a stem, Undo,
  Clear, Undo after Clear, dragging off the pad, a second finger during a stroke.
- Tapping a nest or an unreached drop in the garden, Hint and Skip after 12 edits (also Skip on plot 15), the sheet
  with one plant, opening a plot from the sheet, the browser's back button, mute kept across reload, notes playing.
- `#level=99`, `#level=0`, and `#free` on a fresh save all open a sensible plot.
- The repo's own `tests/ui-test.js` (pointed at `play/`, with the bundled Chromium instead of Chrome): 220 passes,
  0 fails, before and after the fix.
- Console: no errors, warnings, failed requests or page errors in any run.

## Bug fixed

**A helper link could write progress into the save.**

- Reproduce: fresh save, open `#level=3&solve`, tap the bud at the right tip twice (off and on again), wait for the
  flowers, tap Next. Local storage now holds Clover as solved with 2 stems, and the sheet says "1 of 15 plants
  pressed", though the player never solved it. Same with `#level=2&twig=1` after drawing the last stem.
- Cause: a helper link sets `dry` so nothing is written to storage, but `settle()` and `judge()` still put the
  twig, the best count and the pressed plant into the in-memory save. The next ordinary `store()` (Next, or any
  plot opened without a helper) wrote all of it. The comment in the code says "URL helpers don't write progress".
- Fix (`play/app.js`): while `dry`, `settle()` and `judge()` no longer change the save. Nothing else changes.
- Replayed: the steps above now leave the save empty and the sheet at "0 of 15"; mute toggled under a helper link is
  still kept; an ordinary solve still saves. Then all 15 levels, the ending and the repo's test file again.

## Seen but not changed

- Small layout jump at 390 wide: on a plot solved over par (Try again and Next both showing), drawing a stem past
  the limit shows "Only 2 stems here" in the narrow space left, on three lines. The button row grows by about 7px
  for the 1.6 s the note is up, so the pad and garden shift. Cosmetic; any fix changes the look, so left alone.
- The ending plays once. If plot 15 is finished before the others, it plays then and not again when the last plot is
  done. The existing tests expect the text for that case, so it looks intended.

## Could not test

- **Daily puzzles: there are none.** No code in `lindenmayer/` mentions a daily puzzle or reads the date, and there
  is no such button in the game. Nothing was added.
- Only headless Chromium on Linux. No iOS Safari, no real phone, no real finger. Safe-area insets, the iOS audio
  session, and real device rotation (only the viewport size was swapped) were not exercised.
- Sound was checked by counting notes scheduled, not by listening.
- Only the local copy was tested, not the deployed site.
- The game's serif fonts are not on this machine, so text widths in the screenshots differ a little from a phone.
- Each level was solved with its stored answer. Other answers were only tried on plots 1 and 6.

## Time in the browser

About 12 minutes in total: 15 levels and ending 100 s per run (run twice), free plot, landscape and odd inputs
160 s, reduced-motion run and helper checks 60 s, the repo's test file about 2.5 minutes per run (run twice).

No network limits got in the way: everything was served locally and the game makes no outside requests.
