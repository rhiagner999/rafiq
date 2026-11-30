// shared loader that avoids a circular import between features and profile
'use client';
import { getMeta, getAllQuestions, type Q } from './data';
let ALLQS: Q[] | null = null;
let loading:Promise<Q[]>|null=null;
export { getMeta };
export async function loadAllQuestionsP(): Promise<Q[]> {
  if (ALLQS) return ALLQS;
  if(loading)return loading;
  loading=loadBank().catch((e)=>{loading=null;throw e;});return loading;
}
async function loadBank():Promise<Q[]>{
  await getMeta();
  const all = await getAllQuestions();
  all.forEach((q: any) => { if (!q.qid) q.qid = q.id; });
  ALLQS = all;
  return all;
}
