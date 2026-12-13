# Proposal

## Why

The repo used to hold a single-file Romanian word-grid game ("Careu") built from hand-written HTML and JS. It has been replaced by an empty Angular scaffold. We want to rebuild the game in Angular with a new ruleset: one typed word fills a row and a column at once, the turn order is fixed, there is a life economy (10 to start, no cap), there are two scheduled cadences (daily and weekly), and there is an unlimited Free mode. The specs need to be clear enough that the rules can be implemented and tested without guesswork.

## What Changes

- Add a 5×5 word-grid puzzle with two board layouts:
  - **Daily**: 3 horizontal words (rows 1, 3, 5) and 3 vertical words (columns 1, 3, 5), crossing at their 1st, 3rd and 5th letters (9 junction cells, 4 blank cells).
  - **Weekly**: 5 horizontal and 5 vertical words filling all 25 cells.
- Generate every puzzle in the browser, with no server and no puzzle file, from the Romanian 5-letter word list already in `public/all_words_five.txt`:
  - Daily and Weekly boards are determined by the period, so every player gets the same board.
  - Fair word rotation: each period is anchored on the next word of a seeded deck.
  - No-repeat windows: 60 days for Daily, in 64-day blocks; 26 weeks for Weekly, in 26-week blocks.
  - Daily never reuses this week's Weekly answers.
  - Measured on the real answer list: opening a period uncached takes at most 40 ms for Daily and 33 ms for Weekly on desktop.
- Add the turn loop: the player types one 5-letter word, and it is written into row N and column N of the active slot. Slots advance 1 → 2 → … → last, then wrap, skipping finished slots.
- Add per-cell colour feedback judged against the whole board:
  - green: right cell;
  - orange: in this cell's row word and column word;
  - yellow: row word only;
  - red: column word only;
  - white: elsewhere on the board;
  - black: not on the board.

  Green letters lock and also count toward crossing words.
- Show each cell with a large centre letter, a status flash after each guess (5 seconds, or until typing resumes), and a ring of earlier letters in their status colours.
- Accept input from the on-screen and physical keyboards, with diacritics normalised (ă/â → a, î → i, ș → s, ț → t).
- Add the life economy: start with 10 lives, each valid guess costs 1, and each word completed by that guess gives 1 back, with no upper limit. The game is won when every word is complete and lost at 0 lives.
- Add Daily and Weekly modes, with periods following the player's local midnight (weeks start Monday). Each mode is playable once per period, saves progress in the browser, restores it on reload, and shows an end-of-game result.
- Add a Free mode: unlimited random boards in the small or full layout, chosen per game. Free boards avoid today's Daily and this week's Weekly answers. One Free game exists at a time and resumes on reload. Free boards are not shareable.
- Write the UI in Romanian. The game is called "Crucis".

## Capabilities

### New Capabilities
- `puzzle-board`: Board layouts, which cells belong to which words, and in-browser puzzle generation: deterministic per-period boards, the anchor deck, no-repeat windows, the Daily/Weekly overlap rule, and Free boards.
- `gameplay`: Turn order, guess entry and validation, applying a guess to a row and column, per-cell colour feedback, the cell display, locked letters, word completion, lives, and win/loss.
- `game-modes`: Daily, Weekly and Free modes, period boundaries, one game per scheduled period, Free games, saving and restoring progress, and the end-of-game result.

### Modified Capabilities
None. There are no existing specs.

## Impact

- **Code**: New Angular feature code under `src/app/`, made of pure game-logic modules (board, generator, rules engine) plus components (board, keyboard, status, result). The default `app.html` welcome page is replaced.
- **Assets**: `public/all_words_five.txt` (11,502 lowercase a–z words: the original 4,169 plus the five-letter words from listedecuvinte.com, without English words), the dictionary of accepted guesses, and `public/answers_five.txt` (its 3,000 most common words, built by `tools/build-answers.mjs`), the answer list. Both are fetched at runtime.
- **Storage**: The browser's `localStorage` holds per-period progress and the current Free game. There is no backend.
- **Dependencies**: None beyond the Angular scaffold.
- **Trade-off accepted**: Editing the word list or the generator changes every Daily and Weekly board, including the current one. Saves are keyed by a hash of the list, so an affected in-progress game restarts instead of breaking.
- **Out of scope**: accounts, server sync, stats and streak history, a share-result feature, shareable Free boards, a hard mode.
