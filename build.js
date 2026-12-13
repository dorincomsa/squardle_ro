#!/usr/bin/env node
/*
 * Builds the playable game from game.html + all_words_five.txt.
 *
 *   node build.js                     -> index.html (open it in a browser, works offline)
 *   node build.js --fragment out.html -> page body only (no <html>/<head> wrapper)
 *
 * The word list is embedded in the page, so re-run this after editing the list.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const words = [...new Set(
  fs.readFileSync(path.join(__dirname, 'all_words_five.txt'), 'utf8')
    .split(/\r?\n/).map(s => s.trim().toLowerCase()).filter(w => /^[a-z]{5}$/.test(w))
)].sort();

const tpl = fs.readFileSync(path.join(__dirname, 'game.html'), 'utf8');
if (!tpl.includes('__WORDS__')) throw new Error('game.html is missing the __WORDS__ placeholder');
const page = tpl.replace('__WORDS__', () => words.join(' '));

const i = process.argv.indexOf('--fragment');
if (i > 0) {
  fs.writeFileSync(process.argv[i + 1], page);
  console.log(`wrote ${process.argv[i + 1]} (${words.length} words)`);
} else {
  const out = path.join(__dirname, 'index.html');
  fs.writeFileSync(out, '<!doctype html>\n<html lang="ro">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body>\n' +
    page + '\n</body>\n</html>\n');
  console.log(`wrote ${out} (${words.length} words)`);
}
