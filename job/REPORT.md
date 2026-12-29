# Round 9, H: a Hint that teaches (builder's report, 2026-12-29)

## What changed
- `play/hint.js`: a tipped nest always comes first. `nest` now says how often the way uses the wrong stem, on which day, and whether that copy lands in the nest. `drop` compares with the answer the hint leads to (`far`): the longest shared beginning, both ways round on the grid. New fields: `dry` (drops a step empties), `last` and `apart` on the second press. Header lists all of it.
- `play/game.js`: the new lines, the player's turn (`turn`, saved with the day, so a reload doesn't reset it), no mark at the last move, "That was the last one.", a short goals line (`SHORT`).
- `play/scene.js`: on a nest's way the copies of the stem are blue and fat, the rest pale and thin; on the pot only that stem lights.
- `hint-check.js`, `daily-test.js`, `wk-day.js`: adapted; the player makes own moves between painted steps.

## New lines
- Nest: The way to the nest takes this stem twice. / ... 3 times. | On day 3 this stem lands in the nest. | On day 2 this stem leads to the nest. (used once, but not the last stem of the way) | This way leads to the nest. (old: no wrong stem on it)
- Drop: Day 2 gets this far. + A stem is missing. / A bud is missing. / Then the days run out. | This drop needs another first stem. | Buds copy your twig. This can fill on day 3. (empty pot)
- Second press: Not the nest yet. + the old line, when the step isn't about the nest | One stem is missing. | One bud is missing. | One bud is too many.
- Cost: Painted. A drop is empty again for now. | Painted. A nest tips, a drop is empty. (also Two went. / Done. and Two drops are ...)
- Turn: Your turn: try a stem yourself. / take this stem away. / tap the bud. / put the bud there.
- Win, last puzzle: That was the last one.
- Goals, short: Fill drops, spare nests.
- Gone: "This stem leads to the nest." and "Nothing reaches this drop yet."

## Decisions
- The cost line starts with "Painted.", not "A new stem in its place.": that wording took 3 to 4 rows at 360 wide.
- "This drop needs another first stem" and "Day N gets this far" are measured against the nearest answer only. Another answer may go another way.
- On an empty pot the ring is on the drop that fills last, so the line is about repeating.
- With a wrong stem the player's turn asks to take it away, so a full budget can't get anyone stuck. Any stroke or tap that changes the drawing counts.
- The plant is not set to the day named: after a painted step the game stays on the day shown, so it isn't put back by itself. Skipped.
- Tall screens (700 px and up) may use 3 rows, so the goals stay beside a hint.

## Tests
On the FINAL game code:
- hint-check 400: ok ALL, 14 puzzles, random drawings plus (nearly) every drawing on the 3 and 4 stem ones. No planted faults this time.
- Passed: dlast, dlast2, dday1, dgiven, dkeys, dsize360, wk (Safari's engine, levels only).
- FAILED: dhints1 (40 ok, 3 failed) and dhints2 (40 ok, 3 failed), all six on "at most two rows" at 360x640. Their other checks passed: turns, count, Undo, Clear, last move by hand.
- dsmall: ran out of its 280 s (exit 124) after 5 ok, so NOT passed on the final code; it passed whole (7 ok) before the lines were shortened. The part got longer with the new drop picture; split it.
- dlight: 15 ok, 1 failed on a mistake in the test (one stem counted twice). Test corrected, rerun not back yet (internal_work/h9b.json).
- wk-day.js (Safari, pot of the day) adapted; "wk" doesn't run it. Started on its own, result not back (internal_work/h9w/out/day.txt).
- Not run: dnight, dearn, dmove, dgate, dsize390/844/1440, test.js, shelf tests, and H merged with the other builder's copy.

## Still weak
- 360x640, hint lines over two rows: 4, 9, 10, 12, 13, 14 January (3 rows, 4 on 13 and 14). Nothing overlaps (0 clashes), but it breaks the two-row limit. Shorter: "This stem, twice, reaches the nest." and the empty-pot and "days run out" lines.
- The goals still give way at 360x640 whenever a hint needs two rows. The short goals line only helps with one-row hints; I haven't seen it in a picture.
- "Day 2 gets this far." is short rather than pretty. A fresh player should read it.
- "Then the days run out" and "This drop needs another first stem" are not seen in a picture.
- Colour of a bud (two twigs) isn't covered by the lines; no daily has it.

## Pictures
- internal_work/res/h9-dlight/nest-1.png (nest, 390x844)
- internal_work/res/h9-dsmall/small-far.png (drop, 360x640)
