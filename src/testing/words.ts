import { parseWordList } from '../app/domain/letters';
import answersText from '../../public/answers_five.txt' with { loader: 'text' };
import text from '../../public/all_words_five.txt' with { loader: 'text' };

/** The real dictionary (every accepted guess), for tests that need production-scale data. */
export const WORDS: readonly string[] = parseWordList(text);

/** The real answer list: the common words boards are built from. */
export const ANSWERS: readonly string[] = parseWordList(answersText);
