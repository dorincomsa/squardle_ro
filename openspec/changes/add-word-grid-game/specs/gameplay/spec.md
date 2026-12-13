# Spec Delta

## Purpose

Defines how a game is played: the fixed turn order across slots, entering and validating a guess, applying one guess to a row and a column, per-cell colour feedback, the cell display (centre letter, status flash, ring of earlier letters), locked letters, word completion, the life economy, and win/loss.

## ADDED Requirements

### Requirement: Fixed turn order across slots
A game SHALL start with slot 1 active. After each accepted guess, the next slot in ascending order SHALL become active, wrapping from the last slot back to slot 1. A slot whose two words are both complete SHALL be skipped. The player SHALL NOT choose the active slot.

#### Scenario: Daily rotation
- **WHEN** a Daily game has no completed words and the player makes three accepted guesses
- **THEN** the active slot SHALL go 1 → 2 → 3, and then back to 1

#### Scenario: Finished slot is skipped
- **WHEN** slot 2 has both words complete and slot 1 is active
- **THEN** after the next accepted guess, slot 3 SHALL become active

#### Scenario: Active slot is visible
- **WHEN** a slot is active
- **THEN** the board SHALL highlight that slot's row and column

### Requirement: Guess entry
The player SHALL enter a guess as 5 letters, using either the on-screen keyboard (a–z, Enter, Backspace) or a physical keyboard. Letters with diacritics SHALL be normalised before use: ă and â become a, î becomes i, ș/ş becomes s, ț/ţ becomes t. Uppercase input is treated as lowercase.

#### Scenario: Diacritics are normalised
- **WHEN** the player types "ȚARĂȘ"
- **THEN** the guess SHALL be read as "taras"

#### Scenario: Physical and on-screen keyboards are equivalent
- **WHEN** the player types the same letters using either keyboard and presses Enter
- **THEN** the result SHALL be identical

### Requirement: Guess validation
A guess SHALL be accepted only if it has exactly 5 letters and is in the word list. A rejected guess SHALL show a message saying why. It SHALL NOT cost a life, change the board or advance the turn.

#### Scenario: Too short
- **WHEN** the player presses Enter after typing 4 letters
- **THEN** the guess SHALL be rejected with a "too short" message, and lives SHALL be unchanged

#### Scenario: Unknown word
- **WHEN** the player submits a 5-letter string that is not in the word list
- **THEN** the guess SHALL be rejected with a "not in the word list" message, and lives SHALL be unchanged

### Requirement: One guess fills the slot's row and column
An accepted guess SHALL be applied to both words of the active slot: letter k goes into the kth cell of the horizontal word (left to right) and into the kth cell of the vertical word (top to bottom). Because the two words cross on the diagonal, the shared cell receives the same letter from both. If one of the two words is already complete, the guess SHALL be applied only to the other word.

#### Scenario: Guess applied to row and column
- **WHEN** slot 1 is active on a Weekly board and the player submits "carte"
- **THEN** "carte" SHALL be written into row 1 left to right and into column 1 top to bottom, and each of those cells SHALL get a status

#### Scenario: Daily slot maps to the outer lines
- **WHEN** slot 3 is active on a Daily board
- **THEN** the guess SHALL be written into row 5 and column 5, which share cell (5,5)

#### Scenario: One word already complete
- **WHEN** row 3 is complete, column 3 is not, and slot 3 is active on a Weekly board
- **THEN** the guess SHALL be written into column 3 only

#### Scenario: Locked cells are skipped
- **WHEN** a guess position falls on a locked cell
- **THEN** that cell SHALL keep its letter and get no new status or ring entry

### Requirement: Cell status feedback
Each letter of an accepted guess SHALL get one status for its cell, against the board's answers. The first match applies:
- **Green**: it is the cell's answer.
- **Orange**: it is in both the cell's row word and its column word, elsewhere.
- **Yellow**: row word only.
- **Red**: column word only.
- **White**: on the board, outside that row and column.
- **Black**: on no answer.

A cell with no column or row word (Daily) checks only the line it has.

#### Scenario: Example board for the scenarios below
- **GIVEN** a Daily board where row 1 is "carte", column 3 is "radar", and cell (1,3)'s answer is "r"
- **WHEN** the guess letter for cell (1,3) is evaluated
- **THEN** the statuses in the following scenarios SHALL apply

#### Scenario: Green
- **WHEN** the guess letter at (1,3) is "r"
- **THEN** cell (1,3) SHALL be green

#### Scenario: Orange
- **WHEN** the guess letter at (1,3) is "a", which is in "carte" (row) and in "radar" (column)
- **THEN** cell (1,3) SHALL be orange

#### Scenario: Yellow
- **WHEN** the guess letter at (1,3) is "e", which is in "carte" only
- **THEN** cell (1,3) SHALL be yellow

#### Scenario: Red
- **WHEN** the guess letter at (1,3) is "d", which is in "radar" only
- **THEN** cell (1,3) SHALL be red

#### Scenario: White
- **WHEN** the guess letter at (1,3) is in neither "carte" nor "radar" but is in another answer on the board
- **THEN** cell (1,3) SHALL be white

#### Scenario: Black
- **WHEN** the guess letter at (1,3) is in no answer on the board
- **THEN** cell (1,3) SHALL be black

#### Scenario: Cell crossed by the guessed column, judged against its own row
- **WHEN** slot 1 is active on a Weekly board and the guess puts a letter into cell (3,1), which belongs to column 1 and row 3
- **THEN** that letter SHALL be judged against row 3's word and column 1's word as described above

#### Scenario: Found and repeated letters still count
- **WHEN** row 1 is "carte", cell (1,1) is already locked as "c", and a guess puts "c" into unlocked cell (1,4)
- **THEN** cell (1,4) SHALL be yellow (or orange, if column 4's word also contains "c"), because existence ignores locks and repeats

#### Scenario: Daily cell outside a crossing
- **WHEN** a Daily guess for row 1 puts a letter into cell (1,2), which has no column word
- **THEN** its status SHALL be green, yellow, white or black only

#### Scenario: Shared diagonal cell gets one status
- **WHEN** a guess puts a letter into the diagonal cell of the active slot
- **THEN** that cell SHALL get exactly one status, even though both of the slot's words pass through it

### Requirement: Locked letters
A green letter SHALL lock its cell. A locked cell shows its letter permanently and counts toward every word that passes through it, including the crossing word. Later guesses SHALL NOT change a locked cell.

#### Scenario: Lock carries over to the crossing word
- **WHEN** on a Daily board a guess for row 1 locks cell (1,3)
- **THEN** cell (1,3) SHALL also show as locked within column 3

#### Scenario: Locked cell keeps its letter
- **WHEN** a later guess puts a different letter in an already locked cell's position
- **THEN** the board SHALL keep the locked letter

### Requirement: Cell centre letter
Each letter cell SHALL have a large centre letter. A locked cell SHALL show its answer there permanently, on a green background. While the player types, the active slot's unlocked cells SHALL show the draft letters. Unlocked cells outside the active slot SHALL show no centre letter.

#### Scenario: Draft shown in the active row and column
- **WHEN** the player has typed "car" with slot 1 active
- **THEN** "c", "a", "r" SHALL appear as centre letters in cells 1–3 of row 1 and of column 1, except that locked cells keep showing their own letter

#### Scenario: Locked letter persists
- **WHEN** a cell turns green
- **THEN** it SHALL keep its letter and green background for the rest of the game

### Requirement: Status flash after a guess
After an accepted guess, each cell that received a letter and is not green SHALL show the letter in its centre on its status colour. This lasts 5 seconds, or until the player types the first letter of the next guess, whichever comes first. The cell then returns to its neutral look.

#### Scenario: Flash ends after 5 seconds
- **WHEN** an accepted guess leaves cell (1,2) yellow and the player does nothing
- **THEN** after 5 seconds cell (1,2) SHALL no longer show the guess letter or the yellow background in its centre

#### Scenario: Typing ends the flash early
- **WHEN** a status flash is showing and the player types a letter
- **THEN** every flash SHALL end immediately

### Requirement: Direction arrows on a flashing cell
While a yellow, red or orange cell is flashing, it SHALL show arrows next to its centre letter. Let k be the number of times the letter occurs in the cell's row word. The cell shows k arrows pointing left and k pointing right, whichever side the letters are on. Likewise, m occurrences in the column word give m arrows up and m down. All occurrences count, including already-locked ones. Green, white and black cells show no arrows.

#### Scenario: Yellow shows sideways arrows
- **WHEN** a cell flashes yellow for "e", and its row word contains one "e"
- **THEN** it SHALL show 1 left and 1 right arrow, and no vertical arrows

#### Scenario: Red shows vertical arrows
- **WHEN** a cell flashes red for "d", and its column word contains one "d"
- **THEN** it SHALL show 1 up and 1 down arrow, and no sideways arrows

#### Scenario: Orange with a double letter in the row
- **WHEN** a cell flashes orange for "a", its row word contains "a" twice, and its column word contains "a" once
- **THEN** it SHALL show 2 left, 2 right, 1 up and 1 down arrow

#### Scenario: Count includes found letters
- **WHEN** a cell flashes yellow for "c", and the row word's only "c" is already locked green elsewhere in the row
- **THEN** it SHALL still show 1 left and 1 right arrow

#### Scenario: Arrows end with the flash
- **WHEN** the flash ends, after 5 seconds or when typing starts
- **THEN** the arrows SHALL disappear, and the letter's ring entry SHALL show only its colour

### Requirement: Ring of previous letters
Each unlocked letter cell SHALL show, around its border, a ring of the letters previously guessed in that cell. Each letter sits in a small box with that guess's status colour, in the order guessed, repeats included. The ring SHALL show the 12 most recent entries; older ones drop off. A letter joins the ring when its guess is accepted. Green letters never join the ring, because they lock the cell.

#### Scenario: Ring records every miss
- **WHEN** cell (1,2) received "e" (yellow), then "s" (black), then "e" (yellow) in three guesses
- **THEN** its ring SHALL show e, s, e in that order, on yellow, black and yellow boxes

#### Scenario: Ring is capped
- **WHEN** a cell has received 13 non-green letters
- **THEN** its ring SHALL show only the 12 most recent

#### Scenario: Locked cell hides its ring
- **WHEN** a cell turns green
- **THEN** its ring SHALL no longer be shown

#### Scenario: Ring is restored on reload
- **WHEN** the player reloads mid-game
- **THEN** every cell's ring SHALL be the same as before the reload

### Requirement: Word completion
A word SHALL become complete when all 5 of its cells are locked, whether those locks came from guesses on that word, from crossing words, or both. A completed word SHALL be shown as solved.

#### Scenario: Exact guess completes a word
- **WHEN** the guess exactly matches the row word of the active slot
- **THEN** the row word SHALL be complete

#### Scenario: Completion through crossing locks
- **WHEN** on a Weekly board the last unlocked cell of column 4 is locked by a guess on row 2
- **THEN** column 4 SHALL become complete during that guess

### Requirement: Lives
A game SHALL start with 10 lives, shown at all times. Each accepted guess SHALL cost 1 life and give back 1 life for every word that became complete during that guess. Lives have no upper limit. Cost and refund are settled together before the game checks for a win or loss.

#### Scenario: Plain miss
- **WHEN** the player has 10 lives and an accepted guess completes no word
- **THEN** the player SHALL have 9 lives

#### Scenario: Guess completes two words
- **WHEN** the player has 3 lives and an accepted guess completes two words
- **THEN** the player SHALL have 4 lives (3 − 1 + 2)

#### Scenario: No upper limit
- **WHEN** the player has 10 lives and an accepted guess completes two words
- **THEN** the player SHALL have 11 lives

#### Scenario: Last life saved by completing a word
- **WHEN** the player has 1 life and an accepted guess completes one word that is not the last one
- **THEN** the player SHALL have 1 life and the game SHALL continue

### Requirement: Win and loss
The game SHALL be won as soon as every word on the board is complete. Otherwise it SHALL be lost when lives reach 0. Once the game is over, it SHALL accept no more guesses.

#### Scenario: Win
- **WHEN** an accepted guess completes the last incomplete words
- **THEN** the game SHALL be won and show the lives remaining

#### Scenario: Loss
- **WHEN** the player has 1 life and an accepted guess completes no word while incomplete words remain
- **THEN** lives SHALL be 0, the game SHALL be lost, and all answers SHALL be revealed

#### Scenario: No input after the game ends
- **WHEN** the game is won or lost
- **THEN** typing and submitting SHALL have no effect on the game
