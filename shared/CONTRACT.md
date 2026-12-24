# The GameHub contract

What GameHub gives every game, and what a game must do to plug in. Every game in GameHub follows
it, and every change to the toolbox keeps it. If a game needs something the contract doesn't
allow, change the contract first (and the toolbox with it), not just the game.

Contract version: **7** (2026-12-18), for toolbox `shared/v1/`.

## 1. What GameHub gives every game

| Piece | Where | What it does |
|---|---|---|
| The app | `/manifest.json`, `/sw.js` | The one installable app and its offline helper. A game is saved for offline the first time it's played (cache `game-<id>`); `warmOffline(list)` saves the rest in the background. "Free up space" deletes only `game-<id>`, never saves. |
| The frame | `shared/v1/kit.js` `gameFrame()`, `kit.css` | Hub (launch page) or Home (playing) top left; the Settings gear top right, never moving. A page that scrolls puts `hub-scrolls` on `<body>` so content fades out before the buttons. |
| The launch page | `kit.css` `.hub-launch`, `.hub-play`, `.hub-levels` | Title at the top, the game's own choices in the middle, Play and Levels pinned in the same spot in every game. |
| Tap to Start | `kit.js` `tapToStart()` | The first tap, which lets sound play on iPhone. With `choices` it asks a question instead (one button per answer, e.g. Quiet Numbers' Finger / Stylus), asked every time the game opens. |
| Phone layout | `kit.js` `setupPage()` | iPhone home-screen sizing (`html.ios-app`, `html.ios-solid-bar`, `--app-height`). |
| Saves | `shared/v1/save.js` `gameStore(id)` | Small saved values under `<id>:<key>`; transfer codes and backup files. |
| Settings | `shared/v1/settings.js` `SettingsPanel` | The one Settings panel: Light (Day/Night/Auto), sounds, music style, sleep timer, nature sounds, the game's own sections, Move your progress, Credits, Reset to GameHub settings, hidden grown-up tools. Its sliders and checkboxes are drawn in the game's colours, so Night has no blue. |
| GameHub settings | the gear on the start page | Every game's starting point for the shared settings (below). A game saves only what the player changed in that game; Reset goes back to GameHub's. |
| Sound | `shared/v1/sound/` `Sound` | Game sounds, nature sounds, music, the sleep timer's fade. The Music style list comes from the toolbox (Quiet Words' music, Momahjong's Jade Sanctuary, every Melody Garden style), so new music reaches every game at once. Music made for one game goes here for all. A game may keep its own effect sounds if it plays them into `sound.buses.notes` (Momahjong). |
| Hidden tools | `shared/v1/secret.js` | 5 taps on the Settings heading + the family code reveal set-progress-by-hand. |
| Coins | `kit.css` `.hub-coin` | The one coin look for any game with an in-game currency (each game keeps its own wallet), shown next to the level name. |
| Pan and zoom | `shared/v1/panzoom.js` | Pinch, drag and wheel zoom for a board on a canvas. |
| The book | `shared/v1/book.js`, `book.css` | Levels as pages of a puzzle book: six a page, arrows, Start in Play's spot (see `PATTERNS.md`). |
| Rules button | `kit.js` `gameFrame({ onHelp })` | A ? under the gear while playing, for the game's rules. |
| 3D | `shared/vendor/three-0.147.0/` | Three.js, unchanged (MIT, see `CREDITS.md`). Map `three` to it with an import map. |
| Patterns | `shared/PATTERNS.md` | Game designs worth reusing, with where their code is. Look here before designing something new. |

**Shared settings** (set on GameHub, changeable per game): `light`, `nightStart`, `nightEnd`,
`volumes` (`notes`, `nature`, `music`), `muted`, `music`, `nature`. Layers, last one wins:
toolbox defaults → the game's defaults → changed on GameHub → changed in this game.

## 2. What a game must do

1. **Sit in the frame.** Use `gameFrame()`: Hub on the launch page, Home while playing, the gear
   top right on every page. Game information goes beside the gear, never in its place. A game
   with a launch page uses the `.hub-launch` layout; Play and Levels, when the game has them,
   are the toolbox's buttons in the toolbox's spot.
2. **Tap to Start** before any sound.
3. **Use the shared Settings panel.** Never build its own music, sound or light controls. Its
   own settings go in `sections`; choices that aren't settings (saved colors, the open tab) go in
   `keepOnReset`. Changes made outside the panel are saved with `panel.saveOwn()`. A game whose
   music or nature sounds *are* the game (Melody Garden) says so with `owns: ['music', 'nature']`;
   the panel then only sets how loud they are. A game whose nature sounds follow its places
   (Quiet Words) gives `placeNature` and `defaults: { nature: null }`; the player's own mix,
   or GameHub's, still wins.
4. **Have a warm night look.** Night uses warm light only (no blue), set through `data-theme` and
   the `--hub-*` colours, and follows `panel.night` (Night, or Auto at night). A game with
   one look (The Wandering Box, always at night; Sort It, always black) may instead honour
   `panel.night` by laying a warm amber filter that cancels blue light over the whole screen
   (canvas and 3D scene included); the Settings panel, drawn above it, turns warm on its own.
   **Colour-true games** (Hue Flow in Sort It, where the colours *are* the puzzle; the cloth and floss in Stitch by Stitch) never filter
   or change the board's colours at night; only the frame around it (words, buttons, lines,
   panel) turns warm.
5. **Keep saved data under its own name.** All games share one web address, so they share one
   storage area. A game:
   - saves small values only through `gameStore('<id>')` (keys start with `<id>:`);
   - names any IndexedDB database after itself (`<id>`), never a library's default database;
   - never reads, changes or clears another game's data, and never clears all storage;
   - uses an id from the table below; a new game adds its row first. `hub` is reserved.
6. **No manifest or service worker of its own.** GameHub's offline helper does this. A game that
   once had its own must replace it with one that removes itself and its caches.
7. **Let progress move.** Transfer code and backup file (in the panel), and hidden
   set-progress-by-hand tools if it has progress.
8. **Phones first.** Works from 360 px wide to 430×932, in the iPhone home-screen app and on
   Android; tap targets at least 44 px; plain words.
9. **Calm by design, not boring.** No ads, purchases, timers that push, fake urgency,
   random-prize rewards, or flashing. Stakes inside a level are welcome (a mistake may cost
   time, a mark on the result or a restart of that level), but never saves, levels reached or
   anything already earned. Sound goes through the toolbox `Sound` and pauses when the app is
   hidden. **Every game says its kind** in its brief:
   - **Cozy:** nothing to lose, no way to fail (Calm Bubbles, Melody Garden, Love To Color).
   - **Challenge:** challenging but never hard and frustrating. A level can be lost or get
     stuck and must be started again; help can be limited or left out (Pour: 5 undos, no
     hints); a clock may count the time played. A fresh start of the level is always free,
     so there's always a way forward. A countdown that ends a level only if the user puts it
     in the brief.
   Both kinds keep everything else in this rule. **The kind sets the default music** (user,
   2026-11-13): a Cozy game starts with Quiet Words' music (the toolbox default, nothing to
   set); a Challenge game starts with livelier music, **Island Breeze** (`defaults: { music:
   'island' }`), "not so sleepy". A game whose music belongs to it (The Wandering Box's
   Clockmaker's Study) keeps its own. GameHub's Music choice and the player's own still win.
10. **Sends nothing anywhere** and loads nothing from other servers while playing. Borrowed code,
    art and sounds are copied in, permissively licensed, and listed in `CREDITS.md`.
11. **Has tests** that `npm test` runs, against a local copy of the toolbox (`HUB_DIR` or
    `SHARED_DIR` pointing at the hub folder), covering: it starts, the frame, settings, saves.
12. **Lists its art.** Every icon, button, tile, sprite and picture is in `ART.md` with its size,
    what it's made of and its day/night colours, and on a sprite sheet: the game adds its section
    to `tools/art/art-kit.mjs` before it launches. New art may replace any piece one at a time.
13. **The user plays it in the phone preview first.** Every new game, and every change to a
    game, is played by the user on this computer in the phone preview (`hub/tools/phone.html`,
    opened through the game's local server, e.g. `npm run serve`) before it is published or put
    on any phone. Nothing reaches a phone that hasn't been tried there.

14. **Records its scores** (user, 2026-12-18: "always be recording scores for all games in the
    capacity that makes sense for that game"). Scores are saved from the game's first build, in
    `records.js` (`<id>:records`), and shown on the Records page (**Records ›** right under the
    launch page's title). The brief says what a score is for this game. Games whose brief says
    "no scores" (Calm Bubbles, Melody Garden) are left out. Quiet Words has the same page in its
    own code (Preact), saving in its progress.

## 3. How the toolbox changes

- **Fixes and additions** go in `shared/v1/`, as long as no game looks, sounds or saves
  differently because of them.
- **A change that alters games** goes in a new folder (`shared/v2/`). Each game moves over on its
  own, after it has been tested there. `v1` keeps working for games that haven't moved.
- **Before every push of the hub**, run `tools/test-all.sh` in the hub folder: it runs every
  game's tests against the toolbox on this computer. Push only when every game passes.
- A game that **bundles** the toolbox into its build (Quiet Words) only gets toolbox changes when
  it is rebuilt and published; test-all builds it too.
- A change to this contract gets a new contract version and a line in the log below.

## 4. Game ids and where they save

| Id | Game | Repo / path | Saves |
|---|---|---|---|
| `hub` | GameHub start page | `standan3126.github.io` | `hub:my-settings` (GameHub settings) |
| `bubbles` | Calm Bubbles | hub repo, `/games/bubbles/` | `bubbles:*` |
| `melody-garden` | Melody Garden | hub repo, `/games/melody-garden/` | `melody-garden:*` (the page's styles and songs in `garden`) |
| `arrowhead` | Arrowhead | `arrowhead` | `arrowhead:*` |
| `love-to-color` | Love To Color | `love-to-color` | `love-to-color:*` |
| `quiet-words` | Quiet Words | `quiet_words` | `quiet-words:*` (settings) and its own IndexedDB database `quiet-words` (progress, albums, photos). Saves in the shared default database were moved there on 2026-10-28. |
| `quiet-numbers` | Quiet Numbers (Sudoku, Sum Cross) | `quiet_numbers` | `quiet-numbers:*` (`save`, Sudoku's `book-easy` … `book-expert`, Sum Cross's `book-sumcross-easy` …, `my-settings`). No hidden set-progress tools: every puzzle is open to play, so nothing needs setting by hand |
| `escape` | The Wandering Box (workshop, not launched) | `escape` (to be made) | `escape:*` |
| `sort-it` | Sort It (Pour) | `sort-it` | `sort-it:*` (`pour`: level reached, best result per level, the level being played; `seen-rules`; `my-settings`) |
| `momahjong` | Momahjong | `momahjong` | `momahjong:*` (since 2026-10-28; everyone started over). The old `momajong` site's `jadeSanctuary_*` saves are left alone. |
| `stitch-by-stitch` | Stitch by Stitch (cross stitch) | `stitchbystitch` | `stitch-by-stitch:*` (`wip:<pattern>:<way>`, `done:<time>`, `mine:<pattern>` photo and blank-cloth patterns, `records`, `my-settings`, `seen-help`) |

## 5. Log

- 2026-12-22: id `stitch-by-stitch` added (cross stitch, Cozy, Quiet Words' music). A colour-true game
  (rule 4): its cloth and floss keep their colours at night, everything around them turns warm.
- 2026-12-18, version 7 (user): rule 14, every game records its scores. v1 addition:
  `records.js` + `records.css` (no game changes until it imports them). First users: Arrowhead,
  Sort It, Quiet Numbers, Love To Color, Momahjong.
- 2026-11-25, version 6 (user): rule 4 lets colour-true games keep the board's colours at night
  (Hue Flow). v1 additions (no game sounds different): instruments `glass`, `vibes`,
  `feltPiano`; styles `prism` (Prism) and `watercolor` (Watercolor), offered for Hue Flow, so
  every game's Music list now shows them.

- 2026-11-13, version 5 (user): the kind sets the default music (rule 9): Cozy = Quiet Words'
  music, Challenge = Island Breeze. Sort It (Challenge) uses Island Breeze.
- 2026-11-13, version 4 (user): rule 9 says every game is **Cozy** or **Challenge** ("challenging
  but not hard and frustrating"); rule 13: every game and change is played in the phone preview
  on the computer before any phone; rule 4 names Sort It (always black) as a one-look game that
  may use the warm filter. Id `sort-it` reserved (Sort It, sorting games; Pour first).
- 2026-11-13 (v1 additions, no game changes; test-all passed, Quiet Words' timing tests pass
  alone): instruments `pizzicato`, `celesta`, `clarinet` and the style `clockmaker` ("Clockmaker's
  Study", The Wandering Box's box 1 music), so every game's Music list now offers it.
- 2026-11-13, version 3: rule 4 lets a game with one look (always at night) honour night with a
  warm amber blue-light filter instead of a second look. Id `escape` reserved (The Wandering
  Box). Three.js 0.147.0 vendored, unchanged, at `shared/vendor/three-0.147.0/` (MIT, credited in
  `CREDITS.md`) for 3D games.
- 2026-10-30, version 2: rule 9 allows stakes inside a level (user: calm is not boring).
  Toolbox additions (v1, games without them unchanged; test-all passed): `tapToStart({ choices })`,
  `gameFrame({ onHelp })`, `book.js`/`book.css`, and `PATTERNS.md`. `tools/test-all.sh` now runs
  Quiet Numbers too.
- 2026-10-30, rule 12: every game lists its art (`ART.md`, `tools/art/art-kit.mjs`) so the user can
  replace it with their own.
- 2026-10-30: Quiet Numbers joins GameHub (Sudoku and Sum Cross); `PanZoom` noted for boards of HTML boxes.
- 2026-10-30: id `quiet-numbers` reserved (number puzzles; workshop, not launched).
- 2026-10-28: Momahjong joins (fresh saves under `momahjong:`, browser tests); `.hub-coin`;
  Jade Sanctuary music (`ZEN_MUSIC`, `sound/zen.js`).
- 2026-10-28: Quiet Words joins (own database); the panel gets the sleep timer, `placeNature`,
  and drawn sliders/checkboxes (the phone's own were grey and white at night).
- 2026-10-28, version 1: first written down (the frame, the launch page, GameHub settings and
  Reset, saving under the game's name, test every game before a hub push).
