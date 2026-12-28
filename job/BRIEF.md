# Round 5b: today's pot, and the shelf's faults (decisions, 2026-12-29 08:20)

Built on the shelf preview (round 4 branch + round 5a), in a copy. pot/play/ is not touched.

## A. The shelf's faults
1. 360x640: every button at least 44 px and on screen (part `sizes`).
2. Growing a plant must not be slower than without the shelf. Find the cause by measuring, don't guess.
3. The way in: the boards above fade out, so nothing covers a tall plant.
4. A phone turned sideways: names at least 10 px, or show them another way.

## B. Today's pot
1. A bigger pot stands on the counter of the shelf, with the day on the counter's edge ("Today", and the date small: "Mon 4 Jan"). It opens for a player who has solved level 5 (my change: it was level 10. A daily that opens on day three of playing can't bring anyone back on day two. The week starts with an easy one, and the hint is there). Before that, and before 4 January 2027, there is no pot and no empty hole.
2. In the level: the same game. The name is the day ("Mon 4 Jan"). No "n of 15". Already painted stems are a second paint (dark cobalt, clearly different from the pink) and can't be wiped off; a tap on one shakes it.
3. A Hint button, only here. It shows Hint.next(): light = the wrong stem blinks and one line says "This stem is in the way."; swap and stem = it paints; bud = that bud wiggles, the second time it turns. Undo takes a hint back. The line under the title says what happened in plain words. No limit, no penalty, no count shown.
4. Won: the usual replay, then Again, play and "The shelf". Line: "4 stems, the fewest possible." as in the levels, and "A new one tomorrow." The pot on the counter then shows the player's own plant. Gold rim for the fewest stems, hint or not.
5. Saved per date in save.days[date] = {cards, won, hints}. A day that was missed is gone from the counter; nothing nags. No streak, no number of days.
6. The page left open over midnight: the shelf shows the new day the next time it is opened or the page comes back to the front; a level being played is never pulled away.
7. `#day=2027-01-04` opens that date (for tests and for looking before the start), `#today` opens the current one. `#shelf&day=…` shows the shelf as on that date.
8. Later, not now: the calendar of pressed twigs, the payment page.
