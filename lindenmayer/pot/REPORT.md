# Every Bud, the pot version: round 4 report

Branch `claude/every-bud-round-4`, from main. Only files in `lindenmayer/pot/` changed. Not merged, not pushed to main.

All seven points are in. Point 6 gives much less on a phone than the brief hoped (7 to 15%), because the pot fills a phone's width; details below. WebKit was not tested. One old test part (`skip`) is unreliable on this machine, on the old build as well.

## The seven points

**1. The first touch gets an answer.** On an empty pot a stroke counts from the bud wherever the finger comes down, on the pot or on the wall: the stroke is shifted to the bud, so its direction is kept. A touch that paints nothing plays the ghost stroke (a tap on an empty drop is still answered by the drop alone). A player who has never painted is shown the ghost about 2 s after the first picture, then every 6 s until the first stem. Touching the bud in the soil, or the painted one, shakes both. First words: "Paint a stem on the pot. Fill the drops." (on a level without drops the second sentence is that level's goal).
Checked: new test part `first` (20 checks, real touches): ghost by itself 2.1 s after the first picture; taps in the middle of the pot and on the wall; strokes that start in the middle of the pot and on the wall paint the right stem at the bud; with a twig on the pot nothing changes.

**2. Lessons that need their lesson.** Budget 2 on Horsetail, 3 on Hawthorn. The budget alone does it, nothing else changed. `count.js` (new, uses `engine.js`) counts every twig that fits on the pot's dots with every way to set its buds:

| level | budget before | answers before | of them without the lesson | budget now | answers now | without the lesson |
|---|---|---|---|---|---|---|
| 8 Horsetail | 3 | 29 | 4 | 2 | 2 | 0 |
| 10 Hawthorn | 4 | 61 | 3 | 3 | 1 | 0 |

Checked: test part `count` (8 checks): the counts, and by touch that the third and fourth stem are refused, that the twig without the lesson does not win, and that the tap wins.

**3. The second twig answers (Rowan).** When the white twig has stems and no bud of the pink one is white, the level's own line is replaced by "No white bud uses this twig yet." and the pink buds shake their heads, on the tile if the pink twig is there, on the pot after a swap. The screen reader hears the line too. A tile that can be swapped carries two small arrows; Dogwood's and Thistle's fixed tiles do not.
Checked: test part `rowan` (12 checks) at 390x844, 360x640 and 1440x900.

**4. "6 of 15" beside the name; the day row waits.** The count sits small beside the name. The play tile and the days stay below the picture until there is a stem, and go again after Clear.
Checked: in `first`; all 15 levels looked at in three sizes. One thing found and fixed that way: on Spruce a drop's pin touched the new count, so the count now sits a little higher and is part of the keep-clear check.

**5. Say why a plant stopped.** A stem that would go underground is now drawn as a stub whose tip goes into the soil; a few crumbs fly up and there is a low thud. Tapping any stem of the plant lights that stem and the painted stem it copies (on the tile too, on levels with two twigs). A tipped nest still lights the whole way from the soil.
Checked: test part `stop` (18 checks), and the old `why` part still passes.
Limits: crumbs fly only where there is soil under the stem. A stem stopped beside the pot gets the stub and the thud but no crumbs, because there is nothing there to throw; at most 8 puffs at once. With reduced motion there are no crumbs and no thud.

**6. Use the empty wall.** The root now stands where the level has the most room, and a wide window gives the wall beside the phone's column. Screen pixels per step, measured between two goals:

| level | 390x844 | 360x640 | 1440x900 |
|---|---|---|---|
| 2 Bent Grass | 34.4 → 37.1 (+8%) | 31.8 → 36.7 (+15%) | 38.8 → 54.0 (+39%) |
| 6 Bramble | 24.2 → 26.0 (+7%) | 22.3 → 25.7 (+15%) | 27.2 → 54.0 (+99%) |
| 10 Hawthorn | 28.4 → 30.5 (+7%) | 26.2 → 30.3 (+16%) | 31.9 → 54.0 (+69%) |

On a phone the gain is small and I did not force it. The pot is 258 to 281 px wide of 390, with Undo and Clear on its left, so the root can move only 10 to 22 px. These three levels are short of width, not height; the empty wall is above them. A real gain on phones would need either the tool column on the other side of the pot for plants that lean right, or a narrower pot on such levels. Both change things the brief did not ask for, so they are left for a decision.
Also found here: the pass that keeps the words clear of the goals during play had been lost inside a comment in `scene.js`. It runs again. That is why the old `lines` part now passes, and why Larch is drawn 6% smaller on 390x844 (44.0 → 41.4): its words lay on a drop before.
Checked: test part `wall` (51 checks): size, every goal on screen, pot clear of tiles and edge, strokes and taps land on the moved pot, Bramble solved on it.

**7. A win must not look like a broken rule.** A flower whose head would lie within 0.8 of a step of a nest's middle turns away from it (it stays small where two nests leave no room; no level needs that today), and nests stand a little forward so they are drawn in front. Nearest head to a nest: Larch 0.51 → 0.83 of a step, Yew 0.52 → 0.85, Thistle 0.67 → 0.80. Bramble, Spruce, Rowan and Seed Pod were already clear and are unchanged.
Checked: test part `keep` (11 checks) and the won pictures of all seven levels with nests.

## Tests

Before (main): 22 old parts. 21 pass when run alone; `lines` fails 3 of 4 checks (words on goals at all three sizes).
After: the same 22 parts plus 7 new ones (`count`, `first`, `rowan`, `stop`, `wall`, `keep`; 120 new checks). All pass, `lines` included, with one exception:

- `skip` is unreliable on this machine and I could not make it pass reliably. Its "touch 0.5 s into the replay" lands on the Skip tile, which becomes live after 6 s here (the part runs 4 times slower), and this machine needs about 0.23 s per frame, so the touch often arrives too late. Old build: failed 2 of 3 runs alone. New build: failed 4 of 5. Frame time in the replay is the same on both (233 and 237 ms). I did not change what the test checks, only made it print the state it found.
- `play` passes alone (3 of 3) but can fail one wiggle check when other parts run beside it; the old build does the same.
- `why` passed in 2 of 3 runs alone on the new build (once on the old one). Its last block photographs a light that is on for about 6 s here, and three photographs sometimes take longer. A trace of that light on the new build shows the right order and length.
- The new parts `first` and `rowan` have checks that must be made within 0.65 s; they pass alone and can fail when other parts run beside them.

Old tests changed, because this round changes what they check: the first words (in `hand`, `next`), and `play` now waits for the ghost stroke before it checks that nothing moves.

All 15 levels were solved from an empty pot with real strokes and taps (`all1`, `all2`, `all3`), no console errors in any part.

One mistake of mine on the way, found by the old `play` and `skip` parts and fixed: a comment added with point 5 swallowed the rest of its line and the win replay ended early.

Not tested: **WebKit** (`wk-test.js`). It is not installed here and this environment forbids installing browsers. Sound was not listened to; the thud is counted by the tests, not heard.

## Speed

`speed` part, 4x slower CPU, software graphics (no graphics chip, so these are not a phone's numbers). Three runs each.

| | script per frame while growing, median | p95 | an edit |
|---|---|---|---|
| before | 7.4, 9.0, 8.7 ms | 56, 62, 56 ms | 4.5 to 16 ms |
| after | 5.9, 6.4, 6.8 ms | 46, 50, 54 ms | 5.4 to 11 ms |

Not worse; the difference is within this machine's noise. Draw calls 89 before and after, triangles 285,806 → 287,366. The part's own "p95 under 12 ms" check fails before and after, because script time here includes software drawing.

## The fresh player

A subagent got only a simulated phone (tap, drag, wait, pictures back), no code and no words about the game. It finished the first three levels in about 6 minutes and 17 touches. Nothing stopped it, so nothing was fixed after it.

Good:
- "The first drag is instantly rewarding: one stroke and a whole reed shoots up while the camera pulls back."
- On the first screen: "I guessed the pot's dots were a drawing grid and the red seed was the start."
- "The plant curls over and dives into the soil", "with crumbs of soil flying."
- "The stage buttons, once discovered, are a clever way to understand the growth."

Bad:
- "Nothing explains that the twig repeats with rotation. 'Every bud grows your twig again.' meant nothing to me until I had seen it happen twice."
- "I cannot predict where the plant will land." Level 3 "was half luck".
- "The '0 1 2 3 (4)' buttons and the play triangle have no label. I had to tap to find out."
- "Extra segments are silently dropped at the stem limit." (The count does shake; it did not see it.)
- "Level 1 ends with '2 stems. The fewest is 1.' That is a mild telling-off on the tutorial level."
- "Undo removes a whole stroke, not one segment."
- Level 1 result: the words and "1 of 15" "are overlapped by the plant stem". Level 3 win: "the upper drops are blue but visibly not touched by the plant."

It went straight for the painted bud, so it never tried the wall or the middle of the pot; point 1 was not put to the test by it.

## Still open

- Point 6 on phones (above): needs a decision about the tool column or the pot's width.
- The win view is sized for the level's own answer. A longer winning twig (two stems on Reed) grows off the top and over the words. Old behaviour, now also over the new count.
- On Clover's win view filled drops hang above the plant and look untouched (old).
- From the fresh player, not in this round's brief: the day tiles have no label, level 1 scolds a two-stem win, the turning of each copy is not explained before it is seen.
- `skip` needs a touch that does not depend on the machine's speed.
- WebKit.

## Pictures

In `shots/round-4/`, each before | after:

1. `1-first-touch.jpg`: Reed, a new player's first screen; the ghost stroke is playing on the right.
2. `2-rowan-second-twig.jpg`: Rowan with an unused white twig: the line and the arrows on the tile.
3. `3-soil-crumbs.jpg`: Bent Grass, a stem pushed into the soil.
4. `4-bramble-360x640.jpg`: Bramble on a small phone.
5. `5-bramble-1440x900.jpg`: Bramble on a wide window.
6. `6-yew-nests.jpg`: Yew's win.
