import { parseWordList } from '../app/domain/letters';
import text from '../../public/all_words_five.txt' with { loader: 'text' };

/** The real word list, for tests that need production-scale data. */
export const WORDS: readonly string[] = parseWordList(text);
