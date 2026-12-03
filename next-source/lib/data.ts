import subjectIcons from './subject-icons.json';
// Data layer: meta + per-chapter question shards, loaded on demand and cached.
export type QType = 'd' | 'c' | 'm' | 't' | 's' | 'x';
export interface Q {
  id: string; t: QType; tp: string;
  q?: string; qa?: string; a?: string; aa?: string; kw?: string[]; h?: string;
  o?: string[]; oa?: string[]; c?: number; e?: string; ea?: string;
  v?: boolean; tbl?: any;
}
export interface Meta {
  TOPICS: Record<string, { en: string; ar: string; ic: string }>;
  SUBJECTS: Record<string, { yr: string; en: string; ar: string; ic: string }>;
  CHAPTERS: Record<string, { sub: string; en: string; ar: string; topics: string[] }>;
  TYPES: Record<QType, { en: string; ar: string; pts: number; sec: number }>;
  YEARS: { k: string; en: string; ar: string }[];
  DUAS: string[]; CHEERS: string[]; DEAD: string[];
}
let META: Meta | null = null;
export function metaNow() { return META; }
export async function getMeta(): Promise<Meta> {
  if (META) return META;
  const r = await fetch('/data/meta.json');
  META = await r.json();
  const icons = subjectIcons as Record<string,string>;
  for (const item of [...Object.values(META!.SUBJECTS), ...Object.values(META!.TOPICS)] as any[]) {
    if (icons[item.ic] && !item.ice) { item.ice = item.ic; item.ic = '<img class="eic" alt="" src="' + icons[item.ice] + '">'; }
  }
  return META!;
}
const shardCache: Record<string, Q[]> = {};
// Whole bank in one request (built by scripts/build-data.mjs). Falls back to shards.
let ALLQ: Q[] | null = null;
let ALLP: Promise<Q[]> | null = null;
export function getAllQuestions(): Promise<Q[]> {
  if (ALLQ) return Promise.resolve(ALLQ);
  if (ALLP) return ALLP;
  ALLP = fetch('/data/all.json')
    .then((r) => r.json())
    .then((qs: Q[]) => {
      const build: Record<string, Q[]> = {};
      for (const q of qs) {
        const k = String((q as any).ch || '');
        if (!k) continue;
        (build[k] || (build[k] = [])).push(q);
      }
      for (const k in build) if (!shardCache[k]) shardCache[k] = build[k];
      ALLQ = qs;
      return qs;
    })
    .catch((e) => { ALLP = null; throw e; });
  return ALLP;
}
export async function getChapterQuestions(ch: string | number): Promise<Q[]> {
  const k = String(ch);
  if (shardCache[k]) return shardCache[k];
  const r = await fetch('/data/chapters/' + k + '.json');
  const qs = (await r.json()) as Q[];
  shardCache[k] = qs;
  return qs;
}
export async function getSubjectQuestions(meta: Meta, sub: string): Promise<Q[]> {
  const chs = Object.keys(meta.CHAPTERS).filter((c) => meta.CHAPTERS[c].sub === sub);
  const all: Q[] = [];
  for (const c of chs) all.push(...(await getChapterQuestions(c)));
  return all;
}
export async function getTopicQuestions(meta: Meta, tp: string): Promise<Q[]> {
  const ch = Object.keys(meta.CHAPTERS).find((c) => (meta.CHAPTERS[c].topics || []).includes(tp));
  if (!ch) return [];
  return (await getChapterQuestions(ch)).filter((q) => q.tp === tp);
}
// id -> chapter index for global lookups (BYID equivalent)
let idIdx: Record<string, string> | null = null;
export async function findQuestionById(id: string): Promise<Q | null> {
  const meta = await getMeta();
  if (!idIdx) {
    const r = await fetch('/data/ididx.json');
    idIdx = await r.json();
  }
  const ch = idIdx![id];
  if (!ch) return null;
  return (await getChapterQuestions(ch)).find((q) => q.id === id) || null;
}
export function subjectsFor(meta: Meta, year: string): string[] {
  return Object.keys(meta.SUBJECTS).filter((s) => meta.SUBJECTS[s].yr === year);
}
export function subChapters(meta: Meta, sub: string): string[] {
  return Object.keys(meta.CHAPTERS).filter((c) => meta.CHAPTERS[c].sub === sub);
}
export function chTopics(meta: Meta, ch: string | number): string[] {
  const c = meta.CHAPTERS[String(ch)];
  return c ? c.topics || [] : [];
}
