# GameHub patterns

Game ideas that worked in one game and are worth reusing. The **code** lives in the toolbox
(`v1/`, listed in `v1/README.md`); this page keeps the **why and the rules**, so a new game can borrow
the idea without working it out again. Before designing something new, look here first. When a
game finds a new pattern, add it here and point to its code.

## The book

*From Quiet Numbers' Sudoku (2026-10-30). Code: `v1/book.js` + `v1/book.css`.*

A game's levels are the pages of a puzzle book. It fits any game with many separate levels
(puzzles, boards, pictures, rounds).

- **One book per kind or difficulty** (Easy book, Medium book...). A fixed number of levels for
  version 1; updates add more at the end, never change existing ones.
- **Six levels a page** (3 across, 2 down), each a small picture of that level as it stands plus
  its state: fresh, in progress (time so far), or finished (time and how it was done).
- **Arrows** to the first, previous, next and last page, with "Page 3 of 100" between them.
- **Start sits in Play's spot**, greyed until a level on this page is picked; its words say what
  happens ("Start puzzle 9", "Continue puzzle 4", "Look at puzzle 1"). Flipping away from the
  picked level lets go of it.
- **Any page can be played**, like a real book. Play on the launch page opens the book at the level
  last played, already picked.
- **Finished levels are final**: kept exactly as they ended, open to look at, never redone.
  Finishing a whole book moves the player on to the next one.
- **Home goes up one step**: from a level to its book, from the book to the launch page.
- Save each book under its own key (`<game>:book-<name>`), and a level only once something is done
  on it, so untouched pages cost nothing.

## The back of the book (an honest record, not a penalty)

*From Quiet Numbers (2026-10-30).*

Paper puzzle books keep the answers in the back: you can always look, and it's up to you. The game
does the same: help is always there, and it's **recorded**, not forbidden.

- Nothing is checked while you play; when the level is complete it says solved, or **only how
  many** things are wrong.
- Help tools (Hint: circles wrong answers, then a wait; Look: the answer key after one "are you
  sure?") are always available, counted on that level for good.
- The score is the honest record: "Solved on your own" (no help) or "Solved with 2 hints, looked".
  Best times count only levels done on your own.
- Anything that reacts differently to a right and a wrong answer (sounds, notes clearing, colours)
  is a hidden check: make it the same for both.

## Tap = pencil, drag = ink

*From Quiet Numbers (2026-10-30). Code: in `quiet-numbers/js/main.js` (move to the toolbox when a
second game needs it).*

The touch itself says how sure you are, so there are no mode buttons.

- **Tap** = a light, safe mark (a note, a maybe): never checked, easy to remove.
- **Drag** = a committed answer (ink): deliberate, so a stray tap can never commit anything.
- A held number and a picked square never go together, so a tap never does something hidden.

## Dragging you can see (the number floats above)

*From Quiet Numbers (2026-10-30). Code: the drag in `quiet-numbers/js/main.js` (`FINGER_LIFT`,
`dropPoint`).*

A finger hides what it drags (the "fat finger" problem). The dragged thing floats about 72 px
above the fingertip and lands where *it* is, with a ring on the target. Use the same for a
stylus: the first version asked Finger or Stylus (a stylus put it right at the tip), but the user
tried both and liked the floating one best with a stylus too, so there's no question. The
toolbox's `tapToStart({ choices })` is still there for a game that needs to ask something.

## The rules page and the play-time clock

*From Quiet Numbers (2026-10-30). Code: `gameFrame({ onHelp })` in `v1/kit.js` (the ? under the
gear); the rules sheet and clock in the game.*

- A **?** under the gear while playing opens the rules over the board; it opens by itself the
  first time. Tap anywhere to close.
- A stopwatch counts **only while the board is in full view**: not while the rules, Settings, an
  answer key or a done card cover it, nor when the app is hidden.

## Bonus words: the dictionary as a score

*From Quiet Words' Word Search (2026-11-28). Code: `quiet-words/src/modes/search-rules.ts`,
`search-game.tsx`.*

A puzzle with a fixed answer list gets a second, open-ended goal: **any other real word counts as
a bonus word**, checked against the game's dictionary. The answer list finishes the level; the
bonus count is the high score.

- **One gesture does everything:** no mode buttons. On release: a listed word → marked in colour;
  any other dictionary word → marked differently (a plain ring, nothing filled); anything else →
  nothing happens at all.
- Words inside words count (TALL is listed, TALLER is a bonus too).
- The word shows briefly the right way round, even if it was swiped backwards.
- Finding something again only shows it again: never a penalty.
- **Records:** the most bonus words in one level is the high score, with the longest bonus word
  and totals beside it.

## Records: every game keeps score (2026-12-18)

The user: "always be recording scores for all games in the capacity that makes sense for that
game." Every game has a **Records ›** button right under its launch page's title, opening the same
page: one box per game or card, a big **high score** at the top (the one number that matters most
for that game) and a few plain rows under it (totals, bests). Home closes it.
- **Count what the save already knows, from the start.** Levels reached, puzzles in the book,
  pictures finished: shown back to day one (`atLeast` on first open). New counts start the day
  they're added, and the page says so in one line.
- **Honest, not pushy:** "on your own" (no help) counts beside the total, like the back of the
  book; no streaks, no daily nudges, no leaderboards.
- Pick high scores that reward skill: perfect levels (fewest moves), solved on your own, A grades,
  most bonus words. Totals (arrows cleared, matches made) are for the pleasure of the number.
- Code: `shared/v1/records.js` (`recordBook`, `recordsButton`, `showRecords`); Quiet Words'
  Preact copy is `src/ui/records.tsx`.
