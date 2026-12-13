# Spec Delta

## Purpose

Defines the three ways to play: Daily, Weekly and Free. Covers when each scheduled period starts, the rule of one game per period, unlimited Free games, saving and resuming progress in the browser, and what the player sees when a game ends.

## ADDED Requirements

### Requirement: Mode selection
The game SHALL offer three modes, Daily, Weekly and Free, and let the player switch between them at any time. Each mode SHALL keep its own game state, and switching SHALL NOT affect another mode's game. On first load, Daily SHALL be selected.

#### Scenario: Switching keeps progress
- **WHEN** the player makes two guesses in Daily, switches to Free, then switches back
- **THEN** the Daily game SHALL show the same board, lives, active slot and cell rings as before the switch

### Requirement: Free mode games
Free mode SHALL let the player start a new game at any time, choosing the small or full layout each time. The rules (lives, turns, feedback) are the same as in the other modes. Only one Free game exists at a time. Starting a new one abandons the current one, after a confirmation if it is unfinished. Free boards are not shareable.

#### Scenario: Unlimited games
- **WHEN** the player finishes a Free game
- **THEN** the result SHALL offer "New game" with a layout choice, with no waiting period

#### Scenario: Abandon needs confirmation
- **WHEN** a Free game is in progress and the player chooses "New game"
- **THEN** the game SHALL ask for confirmation before discarding the current game

### Requirement: Free game persistence
The current Free game SHALL be saved after every accepted guess, and restored on reload, together with its answer words. That way it resumes on the identical board even if a reload happens on another day, when the spoiler rules would produce a different board.

#### Scenario: Resume across midnight
- **WHEN** the player makes guesses in a Free game, closes the tab, and reopens it the next day
- **THEN** the same Free board SHALL be restored, with its lives, rings and active slot

### Requirement: Period boundaries
Periods SHALL follow the player's device clock and time zone. The Daily period is one local calendar day starting at 00:00. The Weekly period runs from Monday 00:00 to the end of Sunday, local time. Each period SHALL have a human-readable identifier, shown to the player: the date for Daily, the ISO week for Weekly.

#### Scenario: Daily rollover
- **WHEN** the device's local time passes 00:00
- **THEN** the next page load in Daily mode SHALL start the new day's puzzle

#### Scenario: Weekly rollover
- **WHEN** the device's local time passes Monday 00:00
- **THEN** the next page load in Weekly mode SHALL start the new week's puzzle

#### Scenario: Same local date, same puzzle
- **WHEN** a player in Bucharest and a player in New York each open Daily mode on their own 14 March
- **THEN** both SHALL get the puzzle for 14 March, even though they play it at different moments

### Requirement: One game per period
Daily and Weekly SHALL each allow one game per period. After a game in a period ends, reopening that mode in the same period SHALL show the finished board and result instead of a new game.

#### Scenario: Revisit after finishing
- **WHEN** the player finished today's Daily game and reloads the page
- **THEN** the finished board and result SHALL be shown, and no guesses SHALL be accepted

### Requirement: Progress persistence
Daily and Weekly progress SHALL be saved in the browser after every accepted guess and restored on reload within the same period. Saved progress SHALL be tied to its mode and period, and SHALL NOT be applied to a different period. A rejected guess or an unsubmitted partial word does not need to be saved.

#### Scenario: Resume mid-game
- **WHEN** the player makes 3 accepted guesses in Weekly mode and closes the tab, then reopens it in the same week
- **THEN** the board, lives, completed words, cell rings and active slot SHALL match the state after the 3rd guess

#### Scenario: Stale progress ignored
- **WHEN** saved Daily progress exists for yesterday and the player opens Daily mode today
- **THEN** today's puzzle SHALL start fresh with 10 lives

#### Scenario: Storage unavailable
- **WHEN** browser storage cannot be read or written
- **THEN** the game SHALL still be playable for the session, without persistence

### Requirement: End-of-game result
When a game ends, the player SHALL see whether they won or lost, the number of accepted guesses, the lives remaining, and, for Daily and Weekly, the time until that mode's next puzzle. After a loss, the full solution SHALL be shown on the board.

#### Scenario: Win summary
- **WHEN** the player completes the Daily board after 7 accepted guesses with 2 lives left
- **THEN** the result SHALL report a win, 7 guesses, 2 lives left, and a countdown to the next Daily puzzle

#### Scenario: Loss reveals answers
- **WHEN** the player loses a Weekly game
- **THEN** every cell on the board SHALL show its correct letter, and the result SHALL report a loss

### Requirement: Romanian interface
All interface text, including mode names, messages, help and results, SHALL be in Romanian. A "how to play" explanation SHALL be available from the main screen.

#### Scenario: Help available
- **WHEN** the player opens the "how to play" panel
- **THEN** it SHALL explain the three modes, the layouts, turn order, the six cell colours (green, orange, yellow, red, white, black), the ring of earlier letters, lives and input without diacritics, in Romanian
