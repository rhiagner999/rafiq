// Builds two derived data files from the per-chapter shards:
//   public/data/all.json  - every question in one file (one request instead of ~250)
//   public/data/qmap.json - compact {id: topic} map + per-topic totals, so the profile
//                           can compute mastery without downloading the question bank.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dataDir = join(root, 'public/data');
const chDir = join(dataDir, 'chapters');

const files = readdirSync(chDir).filter((f) => f.endsWith('.json'));
const all = [];
const qmap = {};
const totals = {};

for (const f of files) {
  const ch = f.replace(/\.json$/, '');
  const rows = JSON.parse(readFileSync(join(chDir, f), 'utf8'));
  for (const q of rows) {
    q.ch = ch;
    all.push(q);
    if (q.id && q.tp) {
      qmap[q.id] = q.tp;
      totals[q.tp] = (totals[q.tp] || 0) + 1;
    }
  }
}

all.sort((a, b) => (a.ch === b.ch ? 0 : Number(a.ch) - Number(b.ch)));

writeFileSync(join(dataDir, 'all.json'), JSON.stringify(all));
writeFileSync(join(dataDir, 'qmap.json'), JSON.stringify({ n: totals, q: qmap }));

const kb = (p) => (statSync(p).size / 1024).toFixed(0) + 'KB';
console.log('chapters', files.length, 'questions', all.length, 'topics', Object.keys(totals).length);
console.log('all.json', kb(join(dataDir, 'all.json')), 'qmap.json', kb(join(dataDir, 'qmap.json')));
