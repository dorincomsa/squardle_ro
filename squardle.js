#!/usr/bin/env node
/*
 * Squardle board finder.
 *
 * Board: 5x5 grid, 3 horizontal words (rows 1,3,5) and 3 vertical words
 * (columns 1,3,5). They cross at 9 joints: letter 1/3/5 of row word i equals
 * letter 1/3/5 of column word j.
 *
 *      V0    V1    V2
 *   H0 a  .  b  .  c
 *      .     .     .
 *   H1 d  .  e  .  f
 *      .     .     .
 *   H2 g  .  h  .  i
 *
 * Only letters 1,3,5 of a word matter for the joints, so every word is reduced
 * to a "signature" (w[0], w[2], w[4]). The search runs on the ~2.3k distinct
 * signatures instead of the ~4.2k words, and only at the end expands each
 * signature-level 3x3 letter matrix into the actual words (by index).
 *
 * Search order (each step is an index lookup, the last two are bitmask ANDs):
 *   H0 = (a,b,c)           any signature
 *   V0 = (a,d,g)           signatures starting with a
 *   V1 = (b,e,h)           signatures starting with b
 *   f  in mask[d,e]        H1 = (d,e,f) exists
 *   i  in mask[g,h] & mask[c,f]   H2 = (g,h,i) and V2 = (c,f,i) exist
 *
 * Rules applied to the results:
 *   - the 6 words of a board are all different;
 *   - a board and its transpose (rows <-> columns) count once. The kept form
 *     is the one where H0's index is smaller than V0's.
 *
 * Usage:
 *   node squardle.js                      count all boards (exact, fast)
 *   node squardle.js --list -n 20         print the first 20 boards
 *   node squardle.js --list --word aroma  only boards that contain "aroma"
 *   node squardle.js --list --format idx  --out boards.txt   (indices only)
 *   node squardle.js --list --format bin  --out boards.bin   (6 x uint16 per board)
 *
 * Options:
 *   --file F       word list (default: all_words_five.txt next to this script)
 *   --list         enumerate boards (otherwise only count)
 *   -n, --limit N  stop after N boards
 *   --word W       require word W (can be repeated: all must be present)
 *   --format X     text (default) | grid | idx | bin
 *   --out F        write to file F instead of stdout
 *   --words-out F  write the word list in index order (to decode idx/bin)
 *
 * Output record order is always: H0 H1 H2 V0 V1 V2 (rows top->bottom,
 * columns left->right).
 */
'use strict';
const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------- args
const argv = process.argv.slice(2);
const opt = { file: path.join(__dirname, 'all_words_five.txt'), list: false, limit: Infinity,
  words: [], format: 'text', out: null, wordsOut: null };
for (let k = 0; k < argv.length; k++) {
  const a = argv[k], next = () => { if (k + 1 >= argv.length) die(`missing value for ${a}`); return argv[++k]; };
  switch (a) {
    case '--file': opt.file = next(); break;
    case '--list': opt.list = true; break;
    case '-n': case '--limit': opt.limit = Number(next()); opt.list = true; break;
    case '--word': opt.words.push(next().toLowerCase()); break;
    case '--format': opt.format = next(); opt.list = true; break;
    case '--out': opt.out = next(); break;
    case '--words-out': opt.wordsOut = next(); break;
    case '-h': case '--help':
      process.stdout.write(fs.readFileSync(__filename, 'utf8').split('*/')[0] + '*/\n'); process.exit(0);
    default: die(`unknown option ${a}`);
  }
}
if (!['text', 'grid', 'idx', 'bin'].includes(opt.format)) die(`bad --format ${opt.format}`);
function die(m) { process.stderr.write(m + '\n'); process.exit(1); }

// ---------------------------------------------------------------- load
const raw = fs.readFileSync(opt.file, 'utf8').split(/\r?\n/).map(s => s.trim().toLowerCase());
const uniq = [...new Set(raw.filter(w => /^[a-z]{5}$/.test(w)))];
const sigOf = w => (w.charCodeAt(0) - 97) * 676 + (w.charCodeAt(2) - 97) * 26 + (w.charCodeAt(4) - 97);
// Index words sorted by (signature, word): then a word's index order follows
// its signature order, which lets the transpose rule prune whole signatures.
uniq.sort((x, y) => (sigOf(x) - sigOf(y)) || (x < y ? -1 : x > y ? 1 : 0));
const WORDS = uniq, N = WORDS.length;
if (N > 65535) die('too many words for uint16 indices');

const NS = 17576;                       // 26^3 possible signatures
const gStart = new Int32Array(NS + 1);  // words of sig s = indices gStart[s] .. gStart[s+1]-1
for (const w of WORDS) gStart[sigOf(w) + 1]++;
for (let s = 0; s < NS; s++) gStart[s + 1] += gStart[s];
const CNT = new Int32Array(NS);         // words per signature
for (let s = 0; s < NS; s++) CNT[s] = gStart[s + 1] - gStart[s];
const gCnt = s => CNT[s];

const mask2 = new Int32Array(676);      // mask2[x*26+y] bit z set <=> sig (x,y,z) exists
const by1 = [];                         // by1[x] = existing sigs starting with x, ascending
for (let x = 0; x < 26; x++) by1.push([]);
let nSig = 0;
for (let s = 0; s < NS; s++) if (gCnt(s)) { nSig++; mask2[(s / 26) | 0] |= 1 << (s % 26); by1[(s / 676) | 0].push(s); }
const by1Arr = by1.map(l => Int32Array.from(l));

// required words -> their indices and signatures
const reqIdx = opt.words.map(w => { const i = WORDS.indexOf(w); if (i < 0) die(`word not in list: ${w}`); return i; });
const reqSig = reqIdx.map(i => sigOf(WORDS[i]));

if (opt.wordsOut) fs.writeFileSync(opt.wordsOut, WORDS.map((w, i) => `${i}\t${w}`).join('\n') + '\n');
process.stderr.write(`${N} words, ${nSig} signatures\n`);

// ---------------------------------------------------------------- output
const fd = opt.out ? fs.openSync(opt.out, 'w') : 1;
const BUF = Buffer.allocUnsafe(1 << 20); let bp = 0;
const flush = () => { if (bp) { fs.writeSync(fd, BUF, 0, bp); bp = 0; } };
const putStr = s => { if (bp + s.length * 3 > BUF.length) flush(); bp += BUF.write(s, bp); };
let emitted = 0;
const countOnly = !opt.list;             // count mode with --word: expand but don't write
function emit(r0, r1, r2, c0, c1, c2) {
  emitted++;
  if (countOnly) return;
  switch (opt.format) {
    case 'bin':
      if (bp + 12 > BUF.length) flush();
      BUF.writeUInt16LE(r0, bp); BUF.writeUInt16LE(r1, bp + 2); BUF.writeUInt16LE(r2, bp + 4);
      BUF.writeUInt16LE(c0, bp + 6); BUF.writeUInt16LE(c1, bp + 8); BUF.writeUInt16LE(c2, bp + 10); bp += 12; break;
    case 'idx': putStr(`${r0} ${r1} ${r2} ${c0} ${c1} ${c2}\n`); break;
    case 'text': putStr(`${WORDS[r0]} ${WORDS[r1]} ${WORDS[r2]} | ${WORDS[c0]} ${WORDS[c1]} ${WORDS[c2]}\n`); break;
    case 'grid': putStr(gridOf(r0, r1, r2, c0, c1, c2) + '\n'); break;
  }
  if (emitted >= opt.limit) { finish(); process.exit(0); }
}
function gridOf(r0, r1, r2, c0, c1, c2) {
  const g = Array.from({ length: 5 }, () => Array(5).fill(' '));
  [r0, r1, r2].forEach((w, i) => { for (let k = 0; k < 5; k++) g[2 * i][k] = WORDS[w][k]; });
  [c0, c1, c2].forEach((w, j) => { for (let k = 0; k < 5; k++) g[k][2 * j] = WORDS[w][k]; });
  return g.map(r => r.join(' ')).join('\n') + '\n';
}

// number of ways to pick distinct words for 6 slots with the given sigs
// (words of different sigs are always different, so only equal sigs collide)
const sl = new Int32Array(6);
function injective(s0, s1, s2, s3, s4, s5) {
  sl[0] = s0; sl[1] = s1; sl[2] = s2; sl[3] = s3; sl[4] = s4; sl[5] = s5;
  let p = 1;
  for (let x = 0; x < 6; x++) {
    let before = 0;                          // earlier slots with the same sig
    for (let y = 0; y < x; y++) if (sl[y] === sl[x]) before++;
    const avail = gCnt(sl[x]) - before;
    if (avail <= 0) return 0;
    p *= avail;
  }
  return p;
}

// expand one signature matrix into word boards (distinct words, H0 < V0)
function expand(sH0, sH1, sH2, sV0, sV1, sV2) {
  const e0 = gStart[sH0 + 1], e1 = gStart[sH1 + 1], e2 = gStart[sH2 + 1];
  const e3 = gStart[sV0 + 1], e4 = gStart[sV1 + 1], e5 = gStart[sV2 + 1];
  for (let r0 = gStart[sH0]; r0 < e0; r0++)
  for (let c0 = Math.max(gStart[sV0], r0 + 1); c0 < e3; c0++)
  for (let r1 = gStart[sH1]; r1 < e1; r1++) { if (r1 === r0 || r1 === c0) continue;
  for (let r2 = gStart[sH2]; r2 < e2; r2++) { if (r2 === r0 || r2 === c0 || r2 === r1) continue;
  for (let c1 = gStart[sV1]; c1 < e4; c1++) { if (c1 === r0 || c1 === c0 || c1 === r1 || c1 === r2) continue;
  for (let c2 = gStart[sV2]; c2 < e5; c2++) { if (c2 === r0 || c2 === c0 || c2 === r1 || c2 === r2 || c2 === c1) continue;
    if (reqIdx.length) {
      let ok = true;
      for (const q of reqIdx) if (q !== r0 && q !== r1 && q !== r2 && q !== c0 && q !== c1 && q !== c2) { ok = false; break; }
      if (!ok) continue;
    }
    emit(r0, r1, r2, c0, c1, c2);
  }}}}
}

// ---------------------------------------------------------------- search
let sigMatrices = 0, boards = 0;
const t0 = Date.now();
let lastLog = t0;
const listing = opt.list;
const needReq = reqSig.length > 0;

for (let a = 0; a < 26; a++) {
  const L = by1Arr[a];
  for (let ia = 0; ia < L.length; ia++) {
    const sH0 = L[ia], b = ((sH0 / 26) | 0) % 26, c = sH0 % 26;
    const Lb = by1Arr[b];
    // V0 also starts with a; transpose rule => sig(V0) >= sig(H0)
    for (let ja = ia; ja < L.length; ja++) {
      const sV0 = L[ja], d = ((sV0 / 26) | 0) % 26, g = sV0 % 26;
      const sameCorner = sV0 === sH0;
      for (let jb = 0; jb < Lb.length; jb++) {
        const sV1 = Lb[jb], e = ((sV1 / 26) | 0) % 26, h = sV1 % 26;
        const mGH = mask2[g * 26 + h]; if (!mGH) continue;
        let mF = mask2[d * 26 + e];
        while (mF) {
          const f = 31 - Math.clz32(mF & -mF); mF &= mF - 1;
          let mI = mGH & mask2[c * 26 + f];
          if (!mI) continue;
          const sH1 = d * 676 + e * 26 + f;
          while (mI) {
            const i = 31 - Math.clz32(mI & -mI); mI &= mI - 1;
            const sH2 = g * 676 + h * 26 + i, sV2 = c * 676 + f * 26 + i;
            if (needReq) {
              let ok = true;
              for (const q of reqSig) if (q !== sH0 && q !== sH1 && q !== sH2 && q !== sV0 && q !== sV1 && q !== sV2) { ok = false; break; }
              if (!ok) continue;
            }
            sigMatrices++;
            // listing, or counting with --word (needs the word-level check): expand
            if (listing || needReq) { expand(sH0, sH1, sH2, sV0, sV1, sV2); continue; }
            // fast path: all 6 sigs differ -> plain product of group sizes
            const inj = (sH0 !== sH1 && sH0 !== sH2 && sH0 !== sV0 && sH0 !== sV1 && sH0 !== sV2 &&
                         sH1 !== sH2 && sH1 !== sV0 && sH1 !== sV1 && sH1 !== sV2 &&
                         sH2 !== sV0 && sH2 !== sV1 && sH2 !== sV2 &&
                         sV0 !== sV1 && sV0 !== sV2 && sV1 !== sV2)
              ? CNT[sH0] * CNT[sH1] * CNT[sH2] * CNT[sV0] * CNT[sV1] * CNT[sV2]
              : injective(sH0, sH1, sH2, sV0, sV1, sV2);
            // same sig for H0 and V0: exactly half of the assignments have idx(H0) < idx(V0)
            boards += sameCorner ? inj / 2 : inj;
          }
        }
      }
    }
    const now = Date.now();
    if (now - lastLog > 2000) {
      lastLog = now;
      process.stderr.write(`  ${String.fromCharCode(97 + a)}..  sig-matrices ${sigMatrices}  ` +
        `${listing ? 'written ' + emitted : 'boards ' + (needReq ? emitted : boards)}  ${((now - t0) / 1000).toFixed(1)}s\r`);
    }
  }
}
finish();

function finish() {
  flush();
  if (opt.out) fs.closeSync(fd);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (listing) process.stderr.write(`\nwrote ${emitted} boards (${sigMatrices} sig-matrices visited) in ${secs}s\n`);
  else process.stderr.write(`\n`), process.stdout.write(
    `signature matrices: ${sigMatrices}\nboards (distinct words, transpose counted once): ${needReq ? emitted : boards}\ntime: ${secs}s\n`);
}
