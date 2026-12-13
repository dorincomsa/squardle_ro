# Spec Delta

## Purpose

Defines the 5×5 board layouts (which cells hold letters and which words cross where). Also defines how puzzles are generated in the browser from the Romanian word list: the same scheduled board for every player, fair word rotation, no-repeat windows, and random Free boards.

## ADDED Requirements

### Requirement: Board coordinates and slots
The board SHALL be a 5×5 grid addressed by row 1–5 (top to bottom) and column 1–5 (left to right). Words are grouped into numbered slots. Slot N pairs one horizontal word and one vertical word that cross on the main diagonal. Slots are numbered top-left to bottom-right.

#### Scenario: Slot pairs a row and a column on the diagonal
- **WHEN** a board has a slot whose horizontal word is on row r and whose vertical word is on column r
- **THEN** the two words of that slot SHALL share exactly the cell (r, r)

### Requirement: Daily board layout
A Daily board SHALL have 3 horizontal words on rows 1, 3, 5 and 3 vertical words on columns 1, 3, 5. Each crossing SHALL fall on the 1st, 3rd or 5th letter of both words. Slots 1, 2, 3 map to rows/columns 1, 3, 5. Cells (2,2), (2,4), (4,2), (4,4) SHALL be blank and never hold a letter.

#### Scenario: Daily cell inventory
- **WHEN** a Daily board is displayed
- **THEN** it SHALL show 21 letter cells and 4 blank cells, with 9 of the letter cells shared by a horizontal and a vertical word

#### Scenario: Daily junction letters agree
- **WHEN** the Daily puzzle has row word Rᵢ (i in 1..3) and column word Cⱼ (j in 1..3)
- **THEN** letter 2j−1 of Rᵢ SHALL equal letter 2i−1 of Cⱼ

#### Scenario: Daily slot mapping
- **WHEN** the active slot is 2 on a Daily board
- **THEN** the slot's words SHALL be the horizontal word on row 3 and the vertical word on column 3

### Requirement: Weekly board layout
A Weekly board SHALL have 5 horizontal words (rows 1–5) and 5 vertical words (columns 1–5) covering all 25 cells. Every cell belongs to exactly one horizontal and one vertical word. Slot N maps to row N and column N.

#### Scenario: Weekly cell inventory
- **WHEN** a Weekly board is displayed
- **THEN** it SHALL show 25 letter cells and no blank cells

#### Scenario: Weekly crossing letters agree
- **WHEN** the Weekly puzzle has row word Rᵢ and column word Cⱼ (i, j in 1..5)
- **THEN** letter j of Rᵢ SHALL equal letter i of Cⱼ

### Requirement: Puzzle words are valid and distinct
Every word in a puzzle SHALL be a 5-letter entry from the game's word list. The horizontal and vertical words of a slot SHALL be different words. No word SHALL appear more than once in a puzzle.

#### Scenario: No repeated answers
- **WHEN** a Daily puzzle (6 words) or Weekly puzzle (10 words) is generated
- **THEN** all its words SHALL be pairwise distinct and present in the word list

### Requirement: Word list
The game SHALL use two bundled lists of lowercase 5-letter Romanian words written without diacritics (letters a–z only): a dictionary of accepted guesses, and a smaller answer list of common words. Every puzzle word SHALL come from the answer list. A guess SHALL be accepted if it is in either list. In both lists, entries that are not exactly 5 letters a–z SHALL be ignored, and duplicates SHALL be removed.

#### Scenario: Malformed entries are ignored
- **WHEN** a list contains an empty line, a 4-letter entry or an entry with a diacritic
- **THEN** that entry SHALL NOT be used as an answer or accepted as a guess

#### Scenario: Rare words are guesses, never answers
- **WHEN** a word is in the dictionary but not in the answer list
- **THEN** it SHALL be accepted as a guess, and SHALL NOT appear in any Daily, Weekly or Free puzzle

### Requirement: Deterministic puzzle per period
The browser SHALL generate the Daily and Weekly puzzles itself, with no server and no pre-built puzzle file. Each puzzle SHALL be determined only by the mode, the period number (days or weeks since a fixed launch date), the word list and the generator version. Every player SHALL therefore get the same board for the same mode and period.

#### Scenario: Same day, same board
- **WHEN** two players open Daily mode on the same day
- **THEN** both SHALL be shown the identical puzzle

#### Scenario: Reload keeps the board
- **WHEN** a player reloads the page within the same period
- **THEN** the puzzle SHALL be unchanged

#### Scenario: New period, new board
- **WHEN** the period changes (the next day for Daily, the next week for Weekly)
- **THEN** a different puzzle SHALL be produced

### Requirement: Generation is fast
Building the current Daily or Weekly puzzle, including all the history it depends on, SHALL take no more than 500 ms on a mid-range phone the first time in a period. Later visits in the same period SHALL reuse the result. A Free board SHALL take no more than 50 ms. The cost SHALL NOT grow with the time since launch.

#### Scenario: Worst-case page load
- **WHEN** Daily is opened on the last day of its block, with nothing cached
- **THEN** its puzzle SHALL be ready within 500 ms on a mid-range phone

#### Scenario: Cost stays bounded over the years
- **WHEN** the date is 10 years after launch
- **THEN** generation SHALL cost no more than it did in the first year

### Requirement: Every word gets a turn
Each scheduled mode SHALL have a fixed, seeded ordering of the whole word list (its deck). Period n's puzzle SHALL contain deck word n (mod the list size) as one of its answers. If that word cannot be used, because it is banned by the rules below or no board containing it is found within the search budget, the next candidate from a seeded sequence SHALL be used instead.

#### Scenario: Anchor word appears
- **WHEN** Daily period n is generated and deck word n is not banned
- **THEN** the puzzle SHALL normally include deck word n, unless no board with it is found within the budget

#### Scenario: Unplaceable anchor is skipped
- **WHEN** no board containing the anchor word is found within the search budget
- **THEN** the next candidate SHALL be tried, and the period SHALL still get a puzzle

### Requirement: No-repeat window
Periods SHALL be grouped into fixed blocks counted from the launch date: 64 days for Daily, 26 weeks for Weekly. Within a block, a word SHALL NOT be an answer in two Daily puzzles 60 or fewer days apart, nor in two Weekly puzzles. History SHALL NOT carry over between blocks.

#### Scenario: Daily repeat blocked
- **WHEN** "carte" is an answer on day 10 of a Daily block
- **THEN** it SHALL NOT be an answer on days 11–70 of that block

#### Scenario: Weekly repeat blocked, including the transpose
- **WHEN** a Weekly puzzle has been used
- **THEN** none of its 10 words, and so neither the board nor its transpose, SHALL appear again in that Weekly block

#### Scenario: Boundary reset
- **WHEN** a new block starts
- **THEN** words from the previous block SHALL be allowed again, even if they were used in its last days

### Requirement: Daily avoids this week's Weekly answers
A Daily puzzle SHALL NOT use any answer of the Weekly puzzle for the same local ISO week.

#### Scenario: No overlap within a week
- **WHEN** "arama" is an answer in this week's Weekly puzzle
- **THEN** no Daily puzzle on a day of this week SHALL use "arama"

### Requirement: Free boards
A Free board SHALL be generated in the browser from a random seed, in the layout the player chooses: small (the Daily layout) or full (the Weekly layout). It SHALL follow the same validity rules as the scheduled puzzles. It SHALL NOT use any answer of today's Daily puzzle or of this week's Weekly puzzle.

#### Scenario: Free board avoids spoilers
- **WHEN** the player starts a Free game
- **THEN** none of its answers SHALL be an answer in today's Daily or this week's Weekly puzzle

#### Scenario: Free boards vary
- **WHEN** the player starts two Free games in a row with the same layout
- **THEN** the two boards SHALL differ (except by extreme chance)
