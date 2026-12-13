import { replay } from '../domain/game';
import { parseWordList } from '../domain/letters';
import { allWords, type Puzzle } from '../domain/puzzle';
import type { Layout } from '../domain/rules';
import { DAILY, WEEKLY } from '../generation/config';
import { generateFree } from '../generation/free-board';
import { fnv1a } from '../generation/rng';
import { Scheduler } from '../generation/schedule';
import { banWords, buildIndex, type WordIndex } from '../generation/word-index';
import { dayId, dayNumber, weekId, weekNumber } from './calendar';
import { GameSession } from './game-session';
import type { Clock, KeyValueStore, SeedSource } from './ports';
import { SaveRepo } from './save-repo';

export interface GameServiceDeps {
  readonly store: KeyValueStore;
  readonly clock: Clock;
  readonly seeds: SeedSource;
  /** Storage key prefix (set with the game title). */
  readonly prefix: string;
}

type Scheduled = 'daily' | 'weekly';

/** Use cases: open today's Daily/Weekly game, resume or start a Free game. Call init() first. */
export class GameService {
  private ix!: WordIndex;
  private dictionary!: ReadonlySet<string>;
  private scheduler!: Scheduler;
  private repo!: SaveRepo;

  constructor(private readonly deps: GameServiceDeps) {}

  /** answers: the common words boards are built from; dictionary: every accepted guess (answers always are). */
  init(answers: string, dictionary = ''): void {
    const words = parseWordList(answers);
    if (!words.length) throw new Error('empty word list');
    this.ix = buildIndex(words);
    this.dictionary = new Set([...words, ...parseWordList(dictionary)]);
    this.repo = new SaveRepo(this.deps.store, this.deps.prefix, fnv1a(words.join('\n')).toString(36));
    this.scheduler = new Scheduler(this.ix, this.repo.boardCache);
  }

  /** Today's Daily or this week's Weekly game, restored from its save (finished games stay finished). */
  open(mode: Scheduled): GameSession {
    const now = this.deps.clock.now();
    const key = this.repo.key(mode, this.periodId(mode));
    this.repo.cleanup(mode, key);
    this.pruneCache(dayNumber(now));
    const state = replay(this.puzzle(mode), this.repo.loadGuesses(key));
    return new GameSession(mode, state, this.dictionary, (s) => this.repo.saveGuesses(key, s.guesses));
  }

  /** The saved Free game, or null if there is none. */
  resumeFree(): GameSession | null {
    const save = this.repo.loadFree();
    return save ? this.freeSession(save.puzzle, save.guesses) : null;
  }

  /** A new random Free board that avoids today's Daily and this week's Weekly answers. */
  startFree(layout: Layout): GameSession {
    const banned = banWords(this.ix, [...allWords(this.puzzle('daily')), ...allWords(this.puzzle('weekly'))]);
    const puzzle = generateFree(this.ix, layout, banned, this.deps.seeds.next());
    this.repo.saveFree({ puzzle, guesses: [] });
    return this.freeSession(puzzle, []);
  }

  /** Display id of the current period: "2026-12-13" or "2026-W50". */
  periodId(mode: Scheduled): string {
    const now = this.deps.clock.now();
    return mode === 'daily' ? dayId(now) : weekId(now);
  }

  private puzzle(mode: Scheduled): Puzzle {
    const n = dayNumber(this.deps.clock.now());
    return mode === 'daily' ? this.scheduler.daily(n) : this.scheduler.weekly(weekNumber(n));
  }

  private freeSession(puzzle: Puzzle, guesses: readonly string[]): GameSession {
    const save = (s: { guesses: readonly string[] }) => this.repo.saveFree({ puzzle, guesses: s.guesses });
    return new GameSession('free', replay(puzzle, guesses), this.dictionary, save);
  }

  /** Drops cached boards older than any block today's boards can depend on. */
  private pruneCache(day: number): void {
    const dailyStart = Math.floor(day / DAILY.block) * DAILY.block;
    const blockOf = (w: number) => Math.floor(w / WEEKLY.block) * WEEKLY.block;
    this.repo.pruneCache('daily', dailyStart);
    this.repo.pruneCache('weekly', Math.min(blockOf(weekNumber(dailyStart)), blockOf(weekNumber(day))));
  }
}
