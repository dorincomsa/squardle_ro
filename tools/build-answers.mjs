#!/usr/bin/env node
// Builds public/answers_five.txt: the most common words of public/all_words_five.txt.
//   node tools/build-answers.mjs [size=3000] [frequency-list path or URL]
// Frequency comes from Romanian subtitles (hermitdave/FrequencyWords, "word count" per line).
// Diacritics are stripped and counts of the same stripped form are summed. Words in
// tools/answer-blocklist.txt (vulgar, names, English) are skipped. The output is sorted.
// Below ~2,500 words the Weekly boards get too slow to generate (schedule.bench.spec.ts).
import { readFileSync, writeFileSync } from 'node:fs';

const FREQUENCY_URL = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ro/ro_full.txt';
const size = Number(process.argv[2] ?? 3000);
const source = process.argv[3] ?? FREQUENCY_URL;

const lines = (text) => text.split(/\r?\n/);
const strip = (w) => w.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const dictionary = new Set(lines(readFileSync('public/all_words_five.txt', 'utf8')).filter((w) => /^[a-z]{5}$/.test(w)));
const blocked = new Set(
  lines(readFileSync('tools/answer-blocklist.txt', 'utf8'))
    .map((l) => l.replace(/#.*/, ''))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean),
);

const text = /^https?:/.test(source)
  ? await fetch(source).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`frequency list: HTTP ${r.status}`))))
  : readFileSync(source, 'utf8');

const counts = new Map();
for (const line of lines(text)) {
  const [word, count] = line.trim().split(' ');
  const w = strip(word ?? '');
  if (dictionary.has(w) && !blocked.has(w)) counts.set(w, (counts.get(w) ?? 0) + Number(count));
}

const ranked = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
if (ranked.length < size) throw new Error(`only ${ranked.length} words have a frequency`);
const answers = ranked.slice(0, size).map(([w]) => w).sort();
writeFileSync('public/answers_five.txt', answers.join('\n') + '\n');
console.log(`answers_five.txt: ${answers.length} words (least common kept: ${ranked[size - 1][0]}, count ${ranked[size - 1][1]})`);
