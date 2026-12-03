// Data fix (item 4): repair keyword groups that made correct answers fail.
//  1) stray backslash escapes inside keywords (e.g. "k\+") never match normalised text
//  2) "complete" questions with ONE blank but keyword groups split per language
//     ([["الشرائح"],["Slides"]]) required the student to hit BOTH to pass; merge them into one group
// Nothing else is touched: no question text, no answers, no ids.
import fs from 'node:fs';
import path from 'node:path';

const DATA = '/tmp/rafiq/next-source/public/data';
const isAr = (s) => /[\u0600-\u06FF]/.test(s);
const blanks = (q) => (String(q.q).match(/_{2,}|\.{4,}|…{2,}/g) || []).length;
const short = (g) => g.join(' ').split(/\s+/).length <= 4;

let bs = 0, merged = 0, flat = 0;
const mergedIds = [];
const fix = (q) => {
  if (!Array.isArray(q.kw) || !q.kw.length) return false;
  if (!Array.isArray(q.kw[0])) { flat++; return false; }
  let changed = false;
  q.kw = q.kw.map((g) => g.map((w) => {
    if (typeof w === 'string' && w.indexOf('\\') >= 0) { bs++; changed = true; return w.replace(/\\/g, ''); }
    return w;
  }));
  if (q.t === 'c' && q.kw.length > 1 && blanks(q) === 1) {
    const groups = q.kw;
    const arG = groups.filter((g) => g.every(isAr));
    const laG = groups.filter((g) => g.every((w) => !isAr(w)));
    if (arG.length === 1 && laG.length === groups.length - 1 && groups.every(short)) {
      q.kw = [[...new Set(groups.flat().map((s) => String(s).trim()).filter(Boolean))]];
      merged++; mergedIds.push(q.id); changed = true;
    }
  }
  return changed;
};

// all.json
const all = JSON.parse(fs.readFileSync(path.join(DATA, 'all.json'), 'utf8'));
let changedQ = 0;
for (const q of all) if (fix(q)) changedQ++;
fs.writeFileSync(path.join(DATA, 'all.json'), JSON.stringify(all));

// chapter shards
const chDir = path.join(DATA, 'chapters');
let chFiles = 0;
for (const f of fs.readdirSync(chDir)) {
  if (!f.endsWith('.json')) continue;
  const p = path.join(chDir, f);
  const raw = fs.readFileSync(p, 'utf8');
  const shard = JSON.parse(raw);
  const list = Array.isArray(shard) ? shard : Object.values(shard).flat();
  let c = 0;
  for (const q of list) if (fix(q)) c++;
  if (c) { fs.writeFileSync(p, JSON.stringify(shard)); chFiles++; }
}
console.log(JSON.stringify({ flatKwSkipped: flat, changedQuestions: changedQ, backslashFixes: bs, languagePairMerges: merged, chapterFilesUpdated: chFiles, mergedSample: mergedIds.slice(0, 8) }, null, 1));
