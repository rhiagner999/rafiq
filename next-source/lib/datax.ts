// shared loader that avoids a circular import between features and profile
'use client';
import { getMeta, getChapterQuestions, type Q } from './data';
let ALLQS: Q[] | null = null;
let loading:Promise<Q[]>|null=null;
export { getMeta };
export async function loadAllQuestionsP(): Promise<Q[]> {
  if (ALLQS) return ALLQS;
  if(loading)return loading;
  loading=loadBank();return loading;
}
async function loadBank():Promise<Q[]>{
  const meta = await getMeta();
  const all: Q[] = [];
  const chapters = Object.keys(meta.CHAPTERS);
  const batches: Q[][] = new Array(chapters.length);
  let next = 0;
  await Promise.all(Array.from({length: Math.min(8, chapters.length)}, async () => {
    while (next < chapters.length) { const i = next++; batches[i] = await getChapterQuestions(chapters[i]); }
  }));
  batches.forEach(qs => all.push(...qs));
  all.forEach((q: any) => { if (!q.qid) q.qid = q.id; });
  ALLQS = all;
  return all;
}
