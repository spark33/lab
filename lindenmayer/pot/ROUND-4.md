# Every Bud, the pot version: round 4, the first minute and clear answers

The game is in `lindenmayer/pot/play/` (three.js, no build step, relative paths only, no network). You paint a twig on a clay pot; every bud of the plant copies it. Fill the drops, spare the nests, use few stems. `#level=n` opens a level (1 to 15), `#fps` shows speed. `../play/` is the older flat version: don't touch it.

A fresh critic gave this version fun 5.5 and look 7.5 out of 10. Main complaint: "A stranger who strokes the middle of the pot gets no answer at all." This round fixes that and makes wrong answers explain themselves.

## Do
Input and words (`game.js`, `levels.js`)
1. **The first touch gets an answer, wherever it lands.** On an empty pot, a stroke that starts anywhere starts at the bud. A touch that paints nothing plays the ghost stroke (`S.ghostStroke`), and it plays by itself after about 2 s without a touch. Touching the bud in the soil wiggles it together with the painted one. First words: "Paint a stem on the pot. Fill the drops." Causes found: `startAt` gives null away from the bud and `drag` then returns silently; `down` ignores anything off the pot.
2. **Lessons that need their lesson.** Budget 2 on Horsetail (8) and 3 on Hawthorn (10). First count all answers with `engine.js`: every answer left has to need the lesson (removing a bud on 8, a joint bud on 10). If a budget alone doesn't do that, say so in the report and change as little as possible.
3. **The second twig answers (Rowan, 14).** If the white twig has stems and no bud on the pink one is white, the buds on the tile wiggle and one line says "No white bud uses this twig yet." A small swap arrow on Rowan's tile only.
4. "6 of 15" beside the level's name. The day row stays hidden until the first stem.

Picture (`scene.js`)
5. **Say why a plant stopped.** Stems that would go underground push their tip into the soil, puff a few crumbs, with a dull thud. (`engine.js` counts them as blocked, but `plantOn` in `game.js` passes on only the ones that hit stones.) Tapping any stem of the plant lights the painted stem it copies: extend the `why` light that nests already have.
6. **Use the empty wall.** The root moves per level during play, as it already does in the win view (`F.wx`). Bramble (6), Hawthorn (10) and Bent Grass (2) are too small today.
7. **A win must not look like a broken rule.** Flowers within about 0.8 of a step of a nest shrink or turn away (`keepOff` does this for leaves), and nests are drawn in front. Seen on Larch (7), Yew (11) and Thistle (13).

## Leave alone
The yellow wall, cobalt shelf, glazed pot, brush letters and painted twig. One short stroke makes a plant. The nest accident. Drops turning blue, rings turning gold. Pink and white buds carry the rule. The replay that shows the plant only after the win, with Skip. No level list, no daily puzzle, no new levels and no payment page: those are later rounds.

## Check
- `test.js` (`PART=play node test.js`, parts are listed on its first line) and `wk-test.js`, WebKit if you can install it. They need Playwright, and `test.js` asks for Chrome. Keep every old part passing, change a test only when this round changes what it checks, and add tests for each point above. Real touch events only, never internal calls, to play.
- Solve all 15 levels from an empty pot with real strokes. No console errors.
- Pictures at 390x844, 360x640 and 1440x900 of every level you changed. Look at each one yourself: nothing cut off, covered or out of style.
- Keep script time per frame while growing no worse than before (`speed` part, before and after). This machine has no graphics chip, so never report frames per second as a phone's speed.
- At the end, give a fresh subagent only the running game, no code and no explanation. It plays the first three levels by touch and writes down what it understood, minute by minute. Fix what stops it, once. Quote it in the report, good and bad.
