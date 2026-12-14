# Tasks

Each task produces one file (or a tightly related pair) plus its `*.spec.ts`, and should be done in the order given. "Design" refers to `design.md`.

## 1. Setup

- [x] 1.1 Create the layer folders (`domain`, `generation`, `application`, `infrastructure`, `ui/components`) and `tools/check-deps.mjs`, which takes a root directory, enforces the dependency table from Design › Architecture, and exits non-zero on a violation. Add `"check:arch"` to `package.json`. Verify that `npm run check:arch` passes on `src/app` and fails on a temporary fixture with a `domain → ui` import.

## 2. Domain (pure, no imports outside `domain/`)

- [x] 2.1 Add `rules.ts` (`LIVES`, `RING_MAX`, `Status`, `Mode`, `Layout`) and `letters.ts` (`normalizeInput`, `isWord5`). Verify with unit tests for every diacritic, including the cedilla ş/ţ, uppercase input, and rejected shapes.
- [x] 2.2 Add `layout.ts` (`geometry(layout)`, memoised). Verify with unit tests:
  - the small layout has 21 letter cells, 4 blanks and 9 junctions, and slot 2 maps to row 3 / column 3;
  - the full layout has 25 cells;
  - `linesThrough` is correct for a blank, a non-junction and a junction cell.
- [x] 2.3 Add `puzzle.ts` (`Puzzle`, `answerAt`, `wordOf`, `assertValidPuzzle`, which checks crossings and distinct words). Verify with unit tests on valid and invalid fixtures for both layouts.
- [x] 2.4 Add `feedback.ts` (`judge`, per Design Decision 2). Verify with unit tests for every Cell status feedback and Direction arrows scenario (the `carte`/`radar` fixture, a double letter, a found letter, a small-board cell with no column word).
- [x] 2.5 Add `game.ts`: `newGame` and `applyGuess`, following Decision 1 steps 1–6. Verify with unit tests for:
  - one guess filling the row and the column;
  - locked cells being judged (flash and ring) while keeping their letter and lock;
  - locks carrying over to the crossing word;
  - completion through crossing locks;
  - every Lives scenario (10 → 9, 3 → 4, 10 → 11, the last life saved);
  - ring marks tagged with their guess number, and dropped once more than 12 guesses old;
  - the flashes map.
- [x] 2.6 Complete `game.ts` with turn advancement, win/loss, and `replay`. Verify with unit tests for the small-board rotation, a finished slot being skipped, the win, the loss, and `replay(p, g)` matching guesses applied one at a time.

## 3. Generation (pure, imports `domain` only)

- [x] 3.1 Add `config.ts` (`GEN_VERSION`, the windows, blocks and budgets) and `rng.ts` (`fnv1a`, `mulberry32`, `shuffle`). Verify with unit tests that the same seed gives the same sequence and shuffle.
- [x] 3.2 Add `word-index.ts` (`bySig`, `pairMask`, `byFirst` and the trie in typed arrays). Verify with unit tests on a 10-word fixture (expected masks and leaves), and that the real answer list gives 1,599 signatures and 6,346 nodes.
- [x] 3.3 Add `small-board.ts` (`generateSmall`, Decision 6, supporting `opts.allow`). Verify with unit tests over 200 seeds:
  - `assertValidPuzzle` passes, and no banned or disallowed words are used;
  - the anchor is present;
  - the same seed gives the same board;
  - `null` comes back with budget 0.
- [x] 3.4 Add `full-board.ts` (`generateFull`, Decision 7, supporting `opts.allow`). Verify with unit tests over 100 seeds: valid puzzles, the anchor as a row or a column, bans respected, determinism, and the budget honoured.
- [x] 3.5 Add `schedule.ts` (`Scheduler`, Decision 8, with an injected cache interface). Verify with unit tests:
  - 10 simulated years with no "drop bans" fallback;
  - no repeats within a window or block;
  - no Daily/Weekly overlap in the same week;
  - day n built directly equals day n built after n−1;
  - the results are the same in any evaluation order.
- [x] 3.6 Add `free-board.ts` (`generateFree`). Verify with a unit test that 100 boards per layout never contain a banned word.
- [x] 3.7 Add `schedule.bench.spec.ts` (skipped unless `BENCH=1`). It reports the uncached worst cases: the last Daily block day (including its Weekly blocks), the last Weekly block week, and a Free board per layout, at year 1 and at year 10. Verify that desktop results stay within 1/5 of the spec's phone budgets (Daily/Weekly ≤ 100 ms, Free ≤ 10 ms), and that year 10 is no slower than year 1. If not, record the numbers and move the Scheduler into a Web Worker.

## 4. Application (imports `domain` and `generation`; I/O only through ports)

- [x] 4.1 Add `ports.ts` (`KeyValueStore`, `Clock`, `WordSource`, `SeedSource`) and `calendar.ts` (`EPOCH`, `dayNumber`, `weekNumber`, `dayId`, `weekId`, `msUntilNext`). Verify with unit tests for Sunday 23:59 → Monday 00:00, ISO weeks 1 and 53, both DST days (n + 1 exactly), and `weekNumber` matching the ISO week boundaries.
- [x] 4.2 Add `save-repo.ts` (keys per Decision 4, Daily/Weekly and Free saves, `cleanup`, `boardCache`). Verify with unit tests using an in-memory store: round-trip, a Free board identical on "another day", stale keys removed, and corrupt JSON ignored.
- [x] 4.3 Add `game-session.ts` (`submit`: shape, dictionary and game-over checks, `applyGuess`, autosave). Verify with unit tests: "too short" and "not in the list" leave the state and lives unchanged, a valid guess saves, and a finished game returns `over`.
- [x] 4.4 Add `game-service.ts` (`init`, `open(mode)` with one game per period and replay, `startFree(layout)` with the spoiler bans, `periodLabel`). Verify with unit tests using fake ports:
  - reopening a finished Daily shows it as finished;
  - yesterday's save is ignored;
  - Free avoids today's answers;
  - Free resumes after a clock change.

## 5. Infrastructure (implements `application/ports`)

- [x] 5.1 Add `local-store.ts` (`KeyValueStore` over `localStorage`, switching to memory on any exception). Verify with unit tests where `localStorage` throws on `getItem` and on `setItem`.
- [x] 5.2 Add `browser.ts` (`fetchWords` from `/answers_five.txt` and `/all_words_five.txt`, `systemClock`, `cryptoSeed`). Verify with a unit test of `fetchWords` against a stubbed `fetch`, covering success and failure.

## 6. UI (Angular)

- [x] 6.1 Add `providers.ts` (InjectionTokens + `provideGame()`), wire them into `app.config.ts`, and add `strings.ro.ts` (all copy, the `TITLE`/`PREFIX` placeholders). Verify that `ng build` passes and that no component contains literal Romanian text (grep).
- [x] 6.2 Add `view-model.ts` (`toBoardView(state, draft, flash)`: centre letter, background, arrows, ring and highlight for each cell). Verify with pure unit tests:
  - the draft appears in the active row and column, while locked cells keep their letter;
  - the flash shows the status and arrows;
  - outside the active slot there is no centre letter;
  - green cells persist and keep their ring; a guess over one flashes, then joins its ring.
- [x] 6.3 Add `game.store.ts` (signals: `status`, `mode`, `draft`, `flash`, `message`; `type`/`back`/`enter`/`switchMode`/`newFree`; the 5 s flash timer). Verify with TestBed and fake timers:
  - the flash clears after 5 s and on the first `type`;
  - an invalid guess sets a message and keeps the lives;
  - Daily progress survives switching to Free and back.
- [x] 6.4 Add the `cell` component (background, centre letter, ◀▶▲▼ × count, a ring of up to 12 boxes; OnPush, input-only). Verify with a component test that orange with 2/1 counts renders 2 + 2 + 1 + 1 arrows, and that white and black boxes have borders.
- [x] 6.5 Add the `board` component (a 5×5 grid of `cell`s, blanks on the small layout). Verify with a component test that it renders 21 letter cells for small and 25 for full.
- [x] 6.6 Add the `keyboard` component (a–z, Enter, Backspace, black keys) and the document keydown in `app.ts` (ignored while a dialog is open or a modifier key is held). Verify with a component test that typing "ȚARĂȘ" then Enter submits "taras".
- [x] 6.7 Add `status-bar`, `mode-tabs` and `toast`. Verify with component tests that the lives and period label update after a guess and that tab switching emits the mode.
- [x] 6.8 Add `result-panel` (win/loss, guesses, lives; a countdown for Daily/Weekly, "New game" for Free), `help-dialog` and `new-game-dialog` (layout choice, confirmation before abandoning). Verify with component tests for the win and loss summaries and for the abandon confirmation.
- [x] 6.9 Add the `app` shell layout and global tokens in `styles.css` (six statuses, light and dark, `--cell`); set `<html lang="ro">` and the title from `TITLE`. Verify that `ng build` passes with no style-budget warnings, and that rings and arrows stay legible at 360 px and 1280 px.

## 7. Integration checks

- [x] 7.1 Run `ng test`, `ng build` and `npm run check:arch`. Verify that all three pass.
- [x] 7.2 Manual playthrough in `ng serve`:
  - finish a Daily game;
  - lose a Weekly game;
  - play, abandon and resume Free games in both layouts;
  - reload mid-game in every mode;
  - switch modes mid-game.

  Verify that every scenario in `specs/game-modes` behaves as specified.
- [x] 7.3 Check generation time with 4× CPU throttling in Chrome DevTools and an empty cache, on the last day of a Daily block. Verify that the board appears within 500 ms.
