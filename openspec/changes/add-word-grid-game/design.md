# Design: technical implementation plan

## Context

- The repo is a fresh Angular 22 scaffold: standalone components, signals, Vitest with jsdom, plain CSS, no router. Component style budget: 4 kB warning, 8 kB error.
- `public/all_words_five.txt` is the dictionary of accepted guesses: 11,502 unique lowercase a–z words, sorted: the original 4,169 plus the 7,384 five-letter words from listedecuvinte.com that were missing, minus 51 English words (`house`, `right`, `green`…). English loanwords in common Romanian use (`hobby`, `spray`, `poker`) stay.
- `public/answers_five.txt` is the answer list: the 3,000 most common dictionary words, by frequency in Romanian subtitles (hermitdave/FrequencyWords), minus `tools/answer-blocklist.txt` (vulgar words, names, English). `node tools/build-answers.mjs [size]` rebuilds it. Below about 2,500 words the uncached Weekly worst case passes 100 ms (1,500 words: about 1 s).
- Both lists are fetched at runtime. Boards are built from the answer list only.
- The specs fix the rules. This document fixes the code shape. The measured numbers that justify the generation choices are in the Appendix.

## Goals / Non-Goals

**Goals:**
- **Clean layers:** game rules and generation are plain TypeScript that never touch Angular, the DOM or storage.
- **Small units:** each file has one job and stays around 150 lines or less. Components are presentational; only one store holds UI state.
- **Testability:** every spec scenario is a plain Vitest unit test on a pure function. Angular tests cover only wiring and rendering.
- **Determinism:** the same (`GEN_VERSION`, list, mode, period) gives the same board on every device.

**Non-Goals:**
- No backend, router, state library, Web Worker or third-party dependency (unless benchmark task 3.7 forces a worker).
- No pre-built puzzle file; the owner chose runtime generation.

## Architecture

### Layers and dependency rule

```
 ui (Angular) ──▶ application ──▶ generation ──▶ domain
                     ▲  │
 infrastructure ─────┘  └──▶ domain
```

| Layer | Owns | May import |
|---|---|---|
| `domain/` | Rules: layout, puzzle, feedback, game reducer | nothing |
| `generation/` | Word index, board generators, schedule | `domain` |
| `application/` | Use cases, ports (interfaces), calendar, saves | `domain`, `generation` |
| `infrastructure/` | Port adapters (localStorage, fetch, clock, crypto) | `application/ports` |
| `ui/` | Angular store, view model, components, Romanian strings | `application`, `domain` types |

The rule is enforced by `tools/check-deps.mjs`, run as `npm run check:arch`, which fails on any import that points the wrong way. The top-level `app.ts` and `app.config.ts` are the composition root and may import any layer: `ui/providers.ts` only declares the port tokens and `provideGame(adapters)`, and `app.config.ts` passes in the infrastructure adapters, so `ui` never imports `infrastructure`.

### File map

```
src/app/
├─ domain/
│  ├─ rules.ts          constants (LIVES=10, RING_MAX=12) and shared types (Status, Mode, Layout)
│  ├─ letters.ts        normalizeInput(), isWord5()
│  ├─ layout.ts         geometry: slots, lines, cells, blanks per Layout
│  ├─ puzzle.ts         Puzzle type, answerAt(), wordOf(), assertValidPuzzle()
│  ├─ feedback.ts       judge(puzzle, cell, letter) → Feedback
│  └─ game.ts           newGame(), applyGuess(), replay()
├─ generation/
│  ├─ config.ts         GEN_VERSION, windows, blocks, budgets
│  ├─ rng.ts            fnv1a(), mulberry32(), shuffle()
│  ├─ word-index.ts     buildIndex(): signature maps + trie
│  ├─ small-board.ts    generateSmall()
│  ├─ full-board.ts     generateFull()
│  ├─ schedule.ts       Scheduler: deck, blocks, windows, overlap rule
│  └─ free-board.ts     generateFree()
├─ application/
│  ├─ ports.ts          KeyValueStore, Clock, WordSource, SeedSource
│  ├─ calendar.ts       EPOCH, dayNumber(), weekNumber(), ids, msUntilNext()
│  ├─ save-repo.ts      storage keys, save/load/cleanup, board cache
│  ├─ game-session.ts   one playable game: submit() + autosave
│  └─ game-service.ts   init(words), open(mode), startFree(layout)
├─ infrastructure/
│  ├─ local-store.ts    KeyValueStore over localStorage, memory fallback
│  └─ browser.ts        fetchWords (answers + dictionary), systemClock, cryptoSeed
├─ ui/
│  ├─ providers.ts      port InjectionTokens + provideGame(adapters)
│  ├─ strings.ro.ts     every Romanian string + TITLE ("Crucis")
│  ├─ view-model.ts     pure: (state, draft, flash) → BoardView
│  ├─ game.store.ts     signals: status, mode, draft, flash, message
│  └─ components/       board, cell, keyboard, status-bar, mode-tabs,
│                       result-panel, help-dialog, new-game-dialog, toast
├─ app.ts | app.html | app.css   shell: layout + document keydown → store
└─ app.config.ts                 composition root: provideGame({ LocalStore, fetchWords, systemClock, cryptoSeed })
tools/check-deps.mjs
```

### Core types (domain)

```ts
type Layout = 'small' | 'full';                 // small = Daily layout, full = Weekly layout
type Mode   = 'daily' | 'weekly' | 'free';
type Cell   = number;                           // r*5 + c, 0..24
type Status = 'green' | 'orange' | 'yellow' | 'red' | 'white' | 'black';

interface Puzzle   { layout: Layout; rows: readonly string[]; cols: readonly string[] } // 3+3 or 5+5
interface Feedback { letter: string; status: Status; rowCount: number; colCount: number }

interface GameState {
  puzzle: Puzzle;
  lives: number;
  slot: number;                                 // active slot index
  locked: readonly (string | null)[];           // 25
  rings: readonly (readonly RingMark[])[];      // 25; RingMark = Feedback & { round }, last RING_MAX guesses only
  solved: readonly boolean[];                   // per line: rows then cols
  guesses: readonly string[];
  outcome: 'playing' | 'won' | 'lost';
}
interface GuessOutcome { state: GameState; flashes: ReadonlyMap<Cell, Feedback> }
```

### Public APIs (one line each; everything else stays module-private)

| Module | API |
|---|---|
| `layout` | `geometry(layout) → { slots, lines, letterCells, linesThrough(cell) }`, memoised |
| `feedback` | `judge(puzzle, cell, letter): Feedback` |
| `game` | `newGame(puzzle)`, `applyGuess(state, word): GuessOutcome`, `replay(puzzle, words): GameState` |
| `word-index` | `buildIndex(words): WordIndex` |
| `small-board` / `full-board` | `generateSmall(ix, opts)`, `generateFull(ix, opts): Puzzle \| null`, where `opts = { anchor?, banned, rnd, budget }` |
| `schedule` | `new Scheduler(ix, cache).daily(n)`, `.weekly(w): Puzzle` |
| `free-board` | `generateFree(ix, layout, banned, seed): Puzzle` |
| `calendar` | `dayNumber(now)`, `weekNumber(n)`, `dayId(now)`, `weekId(now)`, `msUntilNext(mode, now)` |
| `save-repo` | `loadGuesses(key)`, `saveGuesses(key, g)`, `loadFree()`, `saveFree(p, g)`, `cleanup(mode, keepKey)`, `boardCache` |
| `game-session` | `state`, `submit(word): SubmitResult`, where `SubmitResult = { ok: true; outcome } \| { ok: false; reason: 'short' \| 'unknown' \| 'over' }` |
| `game-service` | `init(listText)`, `open(mode): GameSession`, `startFree(layout): GameSession`, `periodLabel(mode)` |

### Runtime flow

1. **Boot.** `GameStore.init()` calls `WordSource.load()`, then `GameService.init(text)`: parse, `buildIndex`, `new Scheduler(ix, boardCache)`. Then `open('daily')`. Store status: `loading → ready | error`.
2. **Typing.** The document keydown in `App` or a `Keyboard` output calls `store.type(l)`, `store.back()` or `store.enter()`. `type` normalises the letter, appends it to `draft` and clears `flash`.
3. **Guess.** `enter` calls `session.submit(draft)`.
   - If it fails, `message` gets the Romanian text for the reason.
   - If it succeeds, the session replaces its state and autosaves. The store sets `flash = outcome.flashes`, starts a 5 s timer and clears `draft`.
4. **Render.** `boardView = computed(() => toBoardView(state, draft, flash))`. The components are `OnPush` and input-only.

### UI responsibilities

| Unit | Responsibility | Not its job |
|---|---|---|
| `GameStore` | the only mutable UI state; sessions per mode; flash timer | rules, storage keys, strings |
| `view-model.ts` | centre letter, background, arrows, ring and highlight for each cell | timers, DI |
| `Board` | grid placement of 25 `Cell`s | deciding what a cell shows |
| `Cell` | draws the background, centre letter, arrows (◀▶▲▼ × count) and ring (≤ 12 boxes) | anything stateful |
| `Keyboard` | keys out; key colours in (`keyColors` from the view model: what the rings prove for the active row + column) | listening to the document |
| `ModeTabs`, `StatusBar`, `ResultPanel`, `Toast` | display + one output each | logic |
| `HelpDialog`, `NewGameDialog` | native `<dialog>`; `NewGameDialog` picks the layout and confirms abandoning | — |
| `strings.ro.ts` | all copy, `TITLE`, storage `PREFIX` | — |

## Decisions

1. **Reducer, not mutable objects.** `applyGuess` is a pure function. Replay, autosave and undo-free resume all come from it, and tests compare plain objects.
   - Steps, in order:
     1. target cells = all cells of the active slot's unsolved lines (the diagonal once), locked cells included;
     2. `judge` each one; lock the greens (a locked cell is only green for its own letter, so locks never change); push the others into the rings and flashes, tagged with `round` (the 0-based guess index), then drop marks older than the last 12 rounds; the view puts a mark in box `round mod 12`;
     3. recompute `solved`; `gained` = the lines newly solved;
     4. `lives = lives − 1 + gained`;
     5. won if all lines are solved, else lost at 0;
     6. advance to the next slot with an unsolved line.
   - Validation (shape, dictionary, game over) happens in `GameSession`, so the reducer stays dictionary-free.
2. **`judge` returns the counts, and the status is derived from them.** `rowCount`/`colCount` = occurrences of the letter in the cell's row/column word (0 if there is none), capped at its occurrences in the guess (`judge(p, cell, letter, guess)`; the cap is ≥ 1, so it never changes the status). The status is green if it's the answer; otherwise orange (both counts > 0), yellow (row only), red (column only), white (on the board), black. One function serves the colours, the arrows and the rings, so they cannot disagree.
3. **Ports isolate I/O.** `KeyValueStore`, `Clock`, `WordSource` and `SeedSource` are interfaces in `application/ports.ts`. Tests pass in-memory fakes, and the browser adapters are each under 30 lines.
4. **Saves hold the inputs, not the state.** Daily and Weekly save `{ guesses }` under `PREFIX:v1:GEN_VERSION:listHash:mode:periodId`, and loading rebuilds through `replay`. Free saves `{ puzzle, guesses }` under `PREFIX:v1:free`, because its spoiler bans change daily. Stale period keys are deleted on open, and storage errors fall back to memory.
5. **Search indexes.**
   - Small boards use a signature map on letters 1, 3 and 5 (`bySig`, 1,599 keys) plus `pairMask[(x,y)]`, a 26-bit mask of the valid third letters.
   - Full boards use a prefix trie (6,346 nodes) in typed arrays: `child`, `mask`, `leaf`.
   - Per-position letter maps were rejected for full boards: the constraints are prefixes, which the trie checks with one AND per letter.
6. **Small generator.**
   1. H1 = the anchor (or seeded words).
   2. V1 comes from `byFirst[a]` and V2 from `byFirst[b]`, in seeded order.
   3. `f ∈ pairMask[d,e]`, `i ∈ pairMask[g,h] & pairMask[c,f]`.
   4. Unbanned words from `bySig` for H2, H3 and V3; all 6 distinct.
   5. The budget is 400 V2 tries; transpose with probability ½.
7. **Full generator.**
   1. The anchor is fixed as row `fr`, with `fr` in seeded order.
   2. Fill the rows with a trie pointer per column; the next letter must be in `mask[row] & mask[col[k]]` (and equal the anchor's letter on row `fr`).
   3. Reject banned or repeated words.
   4. The budget is counted in completed rows per attempt, not timed, so the result is deterministic: 1,500 for scheduled Weekly boards, 3,000 for Free boards. There are always 5 attempts: the 5 anchor rows, or 5 restarts without an anchor. Search time is heavy-tailed: one 3,000-row attempt fails about 9% of the time (measured), five fail about 6 in a million. The scheduled budget of 1,500 was chosen by measurement (task 3.7): it cuts the Weekly cost by about 30% while 92.5% of weeks still get their deck word (800 would drop that to 79.6%). Transpose with probability ½.
8. **Scheduler.**
   - Period numbers: `n` = days since `EPOCH` (a Monday), `w = floor(n/7)`.
   - Deck per mode = a seeded shuffle of all words. Candidates for period n: `deck[n mod N]`, then 39 seeded picks. The first unbanned, placeable candidate becomes the anchor. If none, build with no anchor; as a last resort, drop the bans.
   - Blocks: Daily 64 days with a 60-day window; Weekly 26 weeks with the window covering the whole block. A period is built by replaying its block from the start.
   - Day n also bans Weekly(`floor(n/7)`).
   - Every random stream is seeded with `fnv1a(mode/GEN_VERSION/n/s)`, so the evaluation order doesn't matter.
   - Boards are cached in memory and via `boardCache`.
9. **Free board.** `generateSmall`/`generateFull` with no anchor, a seed from `SeedSource`, and banned = today's Daily + this week's Weekly words.
10. **Calendar on civil dates.** `dayNumber` uses `Date.UTC(y, m, d)` of the local date, so DST never shifts `n`. The ISO week is derived from the same date. `now` is always injected.
11. **Flash is UI state.** The store holds `flash: ReadonlyMap<Cell, Feedback> | null`, cleared by a 5 s timer or by `type()`. It is never saved, so after a reload the rings show the history and there is no flash.
12. **Styling.**
    - Global tokens in `styles.css`: the six status colours with light and dark values, and `--cell`.
    - Component CSS stays small, under the 4 kB budget.
    - Ring boxes and arrows are sized with `calc(var(--cell) * k)`.
    - White and black boxes always have a border.

## Testing strategy

| Layer | How | Example |
|---|---|---|
| domain | plain unit tests with fixture puzzles | the `carte`/`radar` board covers every status and arrow scenario |
| generation | property tests over many seeds + determinism | 200 seeds: crossings agree, words distinct, no bans broken |
| application | fakes for the ports | a Free save restored "the next day" gives an identical board |
| ui | `view-model` as pure tests; TestBed only for the store and components | flash expiry with fake timers; "ȚARĂȘ" then Enter submits "taras" |
| perf | `*.bench.spec.ts`, run only with `BENCH=1` | worst-case block rebuilds; year 1 vs year 10 |
| architecture | `npm run check:arch` | `domain/` imports nothing outside itself |

## Risks / Trade-offs

- **[Editing the list or the generator reshuffles all boards]**, which the owner accepted. → `GEN_VERSION` and `listHash` are part of the keys, so affected games restart cleanly.
- **[Hub words recur]**, e.g. `neant` 50 times in 10 years. → Raising the window is a one-constant change in `generation/config.ts`.
- **[Repeats at block boundaries]**: the owner accepted these.
- **[Slow phones]**: the uncached Daily worst case is about 105 ms on desktop. → Cache per period; task 3.7 measures it, and a Web Worker is the fallback.
- **[Obscure answers]**: resolved by the separate answer list of common words. → Frequency in subtitles also ranks some names and English words high; `tools/answer-blocklist.txt` removes those found, and more can be added.
- **[A 12-box ring and 4 arrow groups crowd small cells]** → Use proportional sizing, and check at 360 px (task 6.9).

## Open Questions

- ~~The public title~~: decided, "Crucis" (`TITLE`), storage prefix `crucis` (`PREFIX`).
- The `EPOCH` launch Monday: a constant in `application/calendar.ts`.
- The palette and typography: set during implementation.

## Appendix: measurements (Node, desktop, real list)

| | Daily (6 words) | Weekly (10 words) |
|---|---|---|
| Boards with distinct words † | 21.9 billion | 4,528,514 |
| Single random board † | p50 0.05 ms, max 2.6 ms | p50 0.16 ms, p99 2.6 ms |
| Opening a period, uncached worst case (implementation, task 3.7) | 39.9 ms (includes its Weekly blocks; was 37.6 ms †) | 33.3 ms (was 32.8 ms †) |
| Free board, worst of 200 | 0.3 ms | 3.1 ms |
| Browser, 4× CPU throttle, empty cache (task 7.3): word list received → board shown † | 433 ms worst (day 383, 93 boards built) | included (day 363 builds a whole Weekly block: 394 ms) |
| Same, page start → board (adds bundle + word-list download) † | 565 ms worst | — |
| Most frequent word over 10 years with the chosen rules † | `neant` 50× | 17× |

† Measured on the original 4,169-word list. The rows without † were re-run (`BENCH=1`) on the 3,000-word answer list; fewer words means fewer boards per anchor, so generation is slower but within budget.

Uniform sampling over boards was rejected: `arama` is in 5.4% of all Weekly boards, while the median word is in 0.1%.
