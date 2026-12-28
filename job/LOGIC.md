# Hint and daily level: logic only, no drawing

Scripts in this order: engine.js, ../first14/daily.js, hint.js, daily-level.js. Job folder for the tests: see "Tested".

## Calling them
- `DailyLevel.forDate(new Date())` gives a level like those in levels.js, or null before the first day (`START` in daily.js, now 4 January 2027). Extra fields: `species` (plant), `given` (painted stems), `start` ({A: drawing to begin with}), `all` (every answer), `puzzle`, `date`. The id is `day-2027-01-04`, the name `Mon 4 January`. The plants are in the table `PLANT` at the top of the file, one line per puzzle.
- `Hint.next(level, drawing, asked)`: drawing is the game's `cards` (locked twigs may stay in) or a single card. `asked` is how many hints were already given at this same drawing; set it to 0 when the drawing changes. Steps: see the top of hint.js. To apply one, push a snapshot on `past`, put `step.cards` in place (locked twigs stay), then edited() and settle(). `step.twig` says which twig it is about. Undo then takes a hint back too.
- Two twigs (Rowan) work: pass both cards.

## Choices made here
- A bud on a joint of an answer doesn't count when looking for the nearest one, and a bud counts only together with its stem. Otherwise a tip where the brush just stopped pulls towards the odd answers.
- If a right stem stands on a wrong one, the swap paints the answer's whole way to it, so sometimes two new stems at once. Wrong stems that hung on the wrong one go with it.
- A new stem gets a bud on its tip, as in the game, also where the answer wants none (Horsetail, Spruce). The last hints then point at that bud, which is what the level teaches.

## Tested
On a runner, last run all green (23 s, and 42 s for the faults).
- Hint, 14 dailies and 15 main levels: 29029 random drawings, 1001 a level (small levels have fewer different ones, Reed 67), and on the 19 levels with one free twig, no white buds and at most 4 stems every drawing there is (61244). Plus 12001 drawings on 300 made-up levels with up to 8 stems. Always a win, never over the budget, no right stem lost, same answer to the end, no drawing twice, at most (budget + buds of the answer) x 2 asks. Most asks: 9 on a daily, 13 on Rowan; about 3 to 5.5 on average on a daily, 8 on Spruce, Thistle and Rowan.
- Daily: 420 days in 7 time zones (Seoul, New York, Amsterdam, Santiago, Lord Howe, Kiritimati, UTC), 7 times a day, through the clock changes; all 14 pass Engine.check with every stored answer; none is solved before it starts.
- 13 faults planted on purpose, 13 caught.

Again: put these three files with daily.js, engine.js, levels.js and species.js in one folder, `node test.js 1000`, then `node test.js faults`, on the runner.

## What the game still has to add (game.js knows no fixed stems on the player's own twig)
1. Start: in open(), clear() and again(), use `level.start && level.start[c] ? copy(level.start[c]) : E.emptyCard()` instead of `E.emptyCard()`.
2. cutStem(k): return at once if the stem found is in `level.given` (compare q, r, dir). Nothing else can take one away, because painted stems only hang on painted stems.
3. drawTiles(): Clear is off when the drawing equals the start, not when it is empty.
4. tapJoint(j): turning buds is allowed from level 8 on by `num`; allow it for a daily too, or a hint can ask for something the player can't do.
5. open() picks a level by its number; it needs a way in for a daily, with no Next button and no "n of 15".
6. scene.js: `species(lv.id)` must be `species(lv.species || lv.id)`, and drawPot should paint given stems in another colour.

## Weak points
- The main levels have one stored answer each, so there the hint can lead away from another good twig. An `all` list per level (count.js in internal_work/shelf-base makes them) fixes that without a change here.
- Long names ("Wed 30 September") were not tried in the game's title.
- The plants were picked from the line drawings in sheet.png, nobody has seen them in the game.
- If START moves, daily.js is the only place to change; test.js expects 4 January 2027.
- Nothing here was tried by a player or inside the game.
