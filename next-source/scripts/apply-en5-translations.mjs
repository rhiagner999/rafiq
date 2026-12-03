import fs from 'node:fs';
const MAP = JSON.parse(fs.readFileSync('/tmp/qa/en5-aa.json', 'utf8'));
const DATA = '/tmp/rafiq/data';
let applied = 0, missingIds = [];
const apply = (q) => {
  if (MAP[q.id] && (!q.aa || !q.aa.trim())) { q.aa = MAP[q.id]; applied++; return true; }
  return false;
};
const all = JSON.parse(fs.readFileSync(DATA + '/all.json', 'utf8'));
let n = 0; for (const q of all) if (apply(q)) n++;
fs.writeFileSync(DATA + '/all.json', JSON.stringify(all));
let files = 0;
for (const f of fs.readdirSync(DATA + '/chapters')) {
  if (!f.endsWith('.json')) continue;
  const p = DATA + '/chapters/' + f;
  const shard = JSON.parse(fs.readFileSync(p, 'utf8'));
  const list = Array.isArray(shard) ? shard : Object.values(shard).flat();
  let c = 0; for (const q of list) if (apply(q)) c++;
  if (c) { fs.writeFileSync(p, JSON.stringify(shard)); files++; }
}
for (const id of Object.keys(MAP)) if (!all.some((q) => q.id === id)) missingIds.push(id);
const stillMissing = all.filter((q) => q.id && MAP[q.id] === undefined && !q.aa).length;
console.log(JSON.stringify({ appliedInAllJson: n, chapterFiles: files, idsNotInBank: missingIds, en5Left: all.filter(q=>/^Ec\d+$/.test(q.id)&&(!q.aa||!q.aa.trim())).length }));
