// On-demand question bank: loads chapter shards for a subject and caches them.
'use client';
import { getChapterQuestions, getMeta, type Q, type Meta } from './data';

const chapterCache: Record<string, Q[]> = {};
const subjectCache: Record<string, Q[]> = {};

export async function loadChapter(n: string | number): Promise<Q[]> {
  const k = String(n);
  if (!chapterCache[k]) chapterCache[k] = (await getChapterQuestions(k)).map((q: any) => ({ ...q, qid: q.qid || q.id }));
  return chapterCache[k];
}
export async function loadSubject(meta: Meta, sub: string): Promise<Q[]> {
  if (!subjectCache[sub]) {
    const chs = Object.keys(meta.CHAPTERS).filter((n) => meta.CHAPTERS[n].sub === sub);
    const all: Q[] = [];
    for (const n of chs) all.push(...(await loadChapter(n)));
    subjectCache[sub] = all;
  }
  return subjectCache[sub];
}
export function subjectLoaded(sub: string): Q[] | null { return subjectCache[sub] || null; }
export async function loadAll(meta: Meta): Promise<Q[]> {
  const subs = Object.keys(meta.SUBJECTS);
  const all: Q[] = [];
  for (const s of subs) all.push(...(await loadSubject(meta, s)));
  return all;
}
export function allLoaded(): Q[] | null {
  const subs = Object.keys(subjectCache);
  if (!subs.length) return null;
  const all: Q[] = [];
  for (const s of subs) all.push(...subjectCache[s]);
  return all;
}
