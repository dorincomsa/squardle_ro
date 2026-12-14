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
- **THEN** the board SHALL highlight that slot's row and column with a slightly lighter cell background (no border), and show an arrow left of the row and above the column, pointing at them (only at a word that is not yet complete)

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

#### Scenario: Locked cells are judged too
- **WHEN** a guess position falls on a locked cell and puts a different letter there
- **THEN** that letter SHALL get a status, flash and join the ring like in any other cell, and the cell SHALL keep its letter and lock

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
A green letter SHALL lock its cell. A locked cell keeps its answer and its green background for the rest of the game, and counts toward every word that passes through it, including the crossing word. Later guesses SHALL NOT change a locked cell's letter or lock. They are still judged in it (see "Status flash after a guess" and "Ring of previous letters"), and the draft may be shown over it while typing (see "Cell centre letter"), but that is display only.

#### Scenario: Lock carries over to the crossing word
- **WHEN** on a Daily board a guess for row 1 locks cell (1,3)
- **THEN** cell (1,3) SHALL also show as locked within column 3

#### Scenario: Locked cell keeps its letter
- **WHEN** a later guess puts a different letter in an already locked cell's position
- **THEN** the board SHALL keep the locked letter

### Requirement: Cell centre letter
Each letter cell SHALL have a large centre letter. A locked cell SHALL show its answer there on a green background, a bit smaller than other centre letters and at half opacity, so it reads as green too; draft letters over it are drawn normally. While the player types, every cell of the word(s) the guess will be written to SHALL show the draft letters, locked cells included: a locked cell keeps its green background and shows its answer again as soon as the draft no longer covers it. Unlocked cells outside the active slot SHALL show no centre letter.

#### Scenario: Draft shown in the active row and column
- **WHEN** the player has typed "car" with slot 1 active
- **THEN** "c", "a", "r" SHALL appear as centre letters in cells 1–3 of row 1 and of column 1

#### Scenario: Draft shown over a locked letter
- **WHEN** cell (1,2) is locked as "a", slot 1 is active, and the player types "co"
- **THEN** cell (1,2) SHALL show "o" on its green background; after Backspace leaves "c", it SHALL show "a" again
- **AND** submitting the guess SHALL NOT change the cell's letter or lock

#### Scenario: Solved word is not overwritten
- **WHEN** row 3 is complete, column 3 is not, slot 3 is active, and the player types
- **THEN** the draft SHALL appear in column 3 only, and row 3 SHALL keep showing its letters

#### Scenario: Locked letter persists
- **WHEN** a cell turns green
- **THEN** it SHALL keep its green background for the rest of the game, and show its letter whenever the draft does not cover it

### Requirement: Status flash after a guess
After an accepted guess, each cell that received a letter and is not green SHALL show the letter in its centre on its status colour, locked cells included. This lasts 5 seconds, or until the player types the first letter of the next guess, whichever comes first. The cell then returns to its neutral look, or to its green letter if it is locked.

#### Scenario: Flash over a locked cell
- **WHEN** cell (1,2) is locked as "a" and an accepted guess puts "z" there
- **THEN** the cell SHALL show "z" on z's status colour, then "a" on green again when the flash ends

#### Scenario: Flash ends after 5 seconds
- **WHEN** an accepted guess leaves cell (1,2) yellow and the player does nothing
- **THEN** after 5 seconds cell (1,2) SHALL no longer show the guess letter or the yellow background in its centre

#### Scenario: Typing ends the flash early
- **WHEN** a status flash is showing and the player types a letter
- **THEN** every flash SHALL end immediately

### Requirement: Direction arrows on a flashing cell
While a yellow, red or orange cell is flashing, it SHALL show k arrows left and k right, and m arrows up and m down, whichever side the letters are on. k is the number of times the letter occurs in the cell's row word and m in its column word (locked occurrences included), each capped at the letter's count in the guess. Green, white and black cells show no arrows.

#### Scenario: Yellow shows sideways arrows
- **WHEN** a cell flashes yellow for "e", and its row word contains one "e"
- **THEN** it SHALL show 1 left and 1 right arrow, and no vertical arrows

#### Scenario: Red shows vertical arrows
- **WHEN** a cell flashes red for "d", and its column word contains one "d"
- **THEN** it SHALL show 1 up and 1 down arrow, and no sideways arrows

#### Scenario: Orange with a double letter in the row
- **WHEN** a cell flashes orange for "a", its row word contains "a" twice, its column word contains "a" once, and the guess contains "a" at least twice
- **THEN** it SHALL show 2 left, 2 right, 1 up and 1 down arrow

#### Scenario: Arrows capped by the guess
- **WHEN** the row word is "acasa" (three "a") and the guess "scara" (two "a") makes a cell of that row flash yellow for "a"
- **THEN** it SHALL show 2 left and 2 right arrows, not 3

#### Scenario: Count includes found letters
- **WHEN** a cell flashes yellow for "c", and the row word's only "c" is already locked green elsewhere in the row
- **THEN** it SHALL still show 1 left and 1 right arrow

#### Scenario: Arrows end with the flash
- **WHEN** the flash ends, after 5 seconds or when typing starts
- **THEN** the centre arrows SHALL disappear, and the letter's ring entry SHALL keep its colour and the same arrows, drawn small against the box's edges

### Requirement: Ring of previous letters
Each letter cell SHALL show, around its border, a ring of 12 boxes holding the letters previously guessed in that cell, each on its guess's status colour, with that guess's direction arrows (see "Direction arrows on a flashing cell") drawn small against the box's edges. The nth accepted guess uses box ((n − 1) mod 12) + 1, counted clockwise from the top-left; boxes of guesses that did not reach the cell stay empty. Only the last 12 accepted guesses are shown. Green letters never join the ring. A locked cell keeps its ring, and later guesses that reach it keep adding to it like in any other cell.

#### Scenario: Ring records every miss
- **WHEN** cell (1,2) received "e" (yellow), then "s" (black), then "e" (yellow) in three guesses
- **THEN** its ring SHALL show e, s, e on yellow, black and yellow boxes, each in the box of its guess number

#### Scenario: Box follows the guess number
- **WHEN** on a Daily board the 2nd guess (slot 2) puts a non-green letter into cell (2,3), which only column 3 passes through
- **THEN** that letter SHALL appear in box 2 of the cell's ring, and box 1 SHALL be empty

#### Scenario: Ring wraps after 12 guesses
- **WHEN** a cell got letters from guesses 1, 2 and 14
- **THEN** guess 14's letter SHALL appear in box 2, and guesses 1 and 2's letters SHALL no longer be shown

#### Scenario: Locked cell keeps its ring
- **WHEN** a cell turns green, and a later guess puts a different letter into it
- **THEN** its ring SHALL still show its earlier letters, and the new letter SHALL join it in the box of its guess number

#### Scenario: Ring is restored on reload
- **WHEN** the player reloads mid-game
- **THEN** every cell's ring SHALL be the same as before the reload

### Requirement: Keyboard colours for the active slot
The on-screen keyboard SHALL colour each letter key by what the rings prove for the active slot's row word R and column word C: orange if in both, yellow if in R, red if in C, white if in neither, black if on no answer (from any ring). A cell of R proves "in R" with a yellow or orange entry and "not in R" with any other; a cell of C proves "in C" with red or orange. Unproven keys stay neutral.

#### Scenario: Yellow key from the active row
- **WHEN** slot 1 is active and a cell of row 1 has "e" as yellow in its ring
- **THEN** the "e" key SHALL be yellow

#### Scenario: Orange from two cells
- **WHEN** a cell of the active row has "e" as yellow and a cell of the active column has "e" as red
- **THEN** the "e" key SHALL be orange

#### Scenario: Keys follow the active slot
- **WHEN** the active slot changes to one whose cells have no ring entry for "e"
- **THEN** the "e" key SHALL be neutral, unless "e" is known to be on no answer, in which case it SHALL stay black

#### Scenario: White key
- **WHEN** a cell of the active row has "o" as red and a cell of the active column has "o" as yellow
- **THEN** the "o" key SHALL be white

### Requirement: Highlight a letter in the rings
A right-click (or long press) on a letter key of the on-screen keyboard SHALL highlight that key and every ring entry of that letter on the board, without opening the browser menu and without typing the letter. Any other action SHALL clear the highlight: a click anywhere, a right-click anywhere but a letter key, or any key press.

#### Scenario: Right-click highlights the letter's ring entries
- **WHEN** rings hold "e" in three boxes and the player right-clicks the "e" key
- **THEN** those three boxes and the "e" key SHALL be highlighted, no other box SHALL be, and the draft SHALL be unchanged

#### Scenario: Another action clears the highlight
- **WHEN** a letter is highlighted and the player clicks anywhere, right-clicks outside the letter keys, or presses a key
- **THEN** no box or key SHALL be highlighted

### Requirement: Word completion
A word SHALL become complete when all 5 of its cells are locked, whether those locks came from guesses on that word, from crossing words, or both. A completed word SHALL be shown as solved.

#### Scenario: Exact guess completes a word
- **WHEN** the guess exactly matches the row word of the active slot
- **THEN** the row word SHALL be complete

#### Scenario: Completion through crossing locks
- **WHEN** on a Weekly board the last unlocked cell of column 4 is locked by a guess on row 2
- **THEN** column 4 SHALL become complete during that guess

### Requirement: Lives
A game SHALL start with 10 lives, shown at all times in large type under the board, level with its left edge. Each accepted guess SHALL cost 1 life and give back 1 life for every word that became complete during that guess. Lives have no upper limit. Cost and refund are settled together before the game checks for a win or loss.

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
