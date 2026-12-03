// RF module port: saved questions, mistake snapshots, daily goal, global search.
'use client';
import { S, save, toast, tr, dkey, L, registerMerger } from './store';
import { getMeta, getChapterQuestions, findQuestionById, type Q, type Meta } from './data';
import { loadAllQuestionsP } from './datax';
import { LT } from './quiz';

export const RF: any = {
  sessionSnaps: [] as string[],
  searchIdx: null as any, searchBuilding: false, searchShown: 50,

  freshDgoal() {
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return { enabled: true, target: 20, tz, today: '', ids: [], streak: 0, achieved: {}, lastCelebrated: '', remindInApp: false, remindTime: '', remindedDate: '', updatedAt: 0 };
  },
  ensureState() {
    if (!S.saved || Array.isArray(S.saved)) {
      const o: any = {};
      if (Array.isArray(S.saved)) S.saved.forEach((id: any) => { if (id) o[String(id)] = Date.now(); });
      S.saved = o;
    }
    if (!Array.isArray(S.errSnaps)) S.errSnaps = [];
    if (!S.dgoal || typeof S.dgoal !== 'object') S.dgoal = RF.freshDgoal();
    const dg = S.dgoal;
    if (![10, 20, 30, 50].includes(dg.target)) dg.target = 20;
    if (dg.enabled === undefined) dg.enabled = true;
    if (!dg.tz) { try { dg.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {} }
    if (!Array.isArray(dg.ids)) dg.ids = [];
    if (!dg.achieved || typeof dg.achieved !== 'object') dg.achieved = {};
    if (typeof S.savedAutoRemove !== 'boolean') S.savedAutoRemove = false;
    if (!S.qidMig) S.qidMig = 1;
  },
  qid(q: any) { return (q && (q.qid || q.id)) || ''; },
  chapterOf(meta: Meta, tp: string) {
    for (const n of Object.keys(meta.CHAPTERS)) {
      if ((meta.CHAPTERS[n].topics || []).includes(tp)) return { ch: n, sub: meta.CHAPTERS[n].sub };
    }
    return null;
  },
  subName(meta: Meta, sub: string) { const s = meta.SUBJECTS[sub]; return s ? tr(s.en, s.ar) : sub; },
  chName(meta: Meta, tp: string) {
    const c = RF.chapterOf(meta, tp);
    if (!c) return '';
    const ch = meta.CHAPTERS[c.ch];
    return ch ? tr(ch.en, ch.ar) : '';
  },
  qText(q: any): string {
    if (!q) return '';
    if (q.t === 'x' && q.tbl) {
      return (q.tbl.title || '') + ' ' + (q.tbl.titleAr || '') + ' ' +
        (q.tbl.rows || []).map((r: any) => [r.l, r.la, r.en, r.ar, r.a, r.aa, r.b, r.bb].filter(Boolean).join(' ')).join(' ');
    }
    return [q.q, q.qa].filter(Boolean).join(' ');
  },
  correctText(q: any): string {
    if (!q) return '';
    if (q.t === 'm') return LT(q.c, q) + ') ' + (q.o[q.c] || '');
    if (q.t === 't') return q.v ? tr('True', 'صح') : tr('False', 'خطأ');
    if (q.t === 'x' && q.tbl) return (q.tbl.rows || []).map((r: any) => (r.l || '') + ' → ' + (r.c === 0 ? q.tbl.a.en : q.tbl.b.en)).join('؛ ');
    return String(q.a || '');
  },
  explText(q: any): string {
    if (!q) return '';
    if (q.t === 'm' || q.t === 't') return [q.e, q.ea].filter(Boolean).join(' — ');
    if (q.t === 'x' && q.tbl) return [q.tbl.title, q.tbl.titleAr].filter(Boolean).join(' — ');
    return [q.a, q.aa].filter(Boolean).join(' — ');
  },
  transOf(q: any) { if (!q) return { q: '', a: '', e: '' }; return { q: q.qa || '', a: q.aa || (q.oa && q.oa[q.c]) || '', e: q.ea || '' }; },

  isSaved(qid: string) { RF.ensureState(); return !!S.saved[String(qid)]; },
  toggleSave(qid: string) {
    RF.ensureState();
    qid = String(qid);
    if (S.saved[qid]) { delete S.saved[qid]; toast(tr('Removed from saved', 'اتشال من المحفوظات'), 1800); }
    else { S.saved[qid] = Date.now(); toast(tr('Saved ⭐', 'اتحفظ ⭐'), 1800); }
    save();
  },
  savedList(): { qid: string; at: number }[] {
    RF.ensureState();
    return Object.keys(S.saved).map((id) => ({ qid: id, at: S.saved[id] || 0 })).sort((a, b) => (b.at || 0) - (a.at || 0));
  },

  addErrSnap(q: any, r: any) {
    RF.ensureState();
    const qid = RF.qid(q);
    const meta = META_CACHED;
    const chOf = meta ? RF.chapterOf(meta, q.tp) : null;
    const snap = {
      sid: qid + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      qid, ts: Date.now(),
      q: RF.qText(q), qa: q.qa || '', yours: r && r.yours !== undefined && r.yours !== null ? String(r.yours) : '',
      correct: RF.correctText(q), expl: RF.explText(q), tr: RF.transOf(q),
      tp: q.tp || '', sub: (chOf || {}).sub || '', ch: (chOf || {}).ch || '', type: q.t || '',
    };
    S.errSnaps.unshift(snap);
    if (S.errSnaps.length > 200) S.errSnaps.length = 200;
    RF.sessionSnaps.push(snap.sid);
    return snap;
  },
  ensureDaily() {
    RF.ensureState();
    const dg = S.dgoal, today = dkey();
    if (dg.today !== today) {
      const y = new Date(Date.now() - 864e5), yk = dkey(y);
      if (!dg.achieved[yk]) dg.streak = 0;
      dg.today = today; dg.ids = []; dg.lastCelebrated = dg.lastCelebrated || '';
    }
    return dg;
  },
  dailyCount(qid: string, prevOk: any, prevN: number) {
    const dg = RF.ensureDaily();
    if (!dg.enabled) return;
    qid = String(qid);
    if (dg.ids.includes(qid)) return;
    const isNew = !prevN || prevN === 0;
    const wasWrong = prevOk === false;
    if (!isNew && !wasWrong) return;
    dg.ids.push(qid); dg.updatedAt = Date.now();
    if (dg.ids.length >= dg.target && !dg.achieved[dg.today]) {
      dg.achieved[dg.today] = 1;
      const y = new Date(Date.now() - 864e5);
      dg.streak = dg.achieved[dkey(y)] ? (dg.streak || 0) + 1 : 1;
      dg.updatedAt = Date.now();
      if (dg.lastCelebrated !== dg.today) {
        dg.lastCelebrated = dg.today;
        setTimeout(() => toast('<div>🎉 ' + tr('Daily goal reached! Great job.', 'حققت هدف النهارده! عاش 👏') + '</div>', 4500), 400);
      }
    }
    save();
  },
  recordAnswer(q: any, r: any, ok: boolean, earned: number, shown: boolean, prevOk: any, prevN: number) {
    RF.ensureState();
    if (!ok) RF.addErrSnap(q, r || {});
    if (!shown) RF.dailyCount(RF.qid(q), prevOk, prevN);
    if (ok && S.savedAutoRemove && RF.isSaved(RF.qid(q))) {
      delete S.saved[RF.qid(q)];
      save();
      setTimeout(() => toast(tr('Removed from saved after a correct answer', 'اتشال من المحفوظات بعد الإجابة الصح'), 2500), 600);
    }
  },

  normS(s: any) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[ً-ْٰ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^a-z0-9؀-ۿ\s]/g, ' ').replace(/\s+/g, ' ').trim();
  },
};

let META_CACHED: Meta | null = null;
getMeta().then((m) => { META_CACHED = m; });

// search across all shards (lazy-loaded once)
let ALLQS: Q[] | null = null;
export async function loadAllQuestions(): Promise<Q[]> {
  if (ALLQS) return ALLQS;
  const all = await loadAllQuestionsP();
  ALLQS=all;
  return all;
}
function searchIndex(all: Q[]): { q: Q; txt: string }[] {
  // Built once (was the dead RF.searchIdx plan): normalizing 23k questions on
  // every search froze low-end phones; indexOf over prebuilt strings is fast.
  if (!RF.searchIdx || RF.searchIdx.length !== all.length) {
    RF.searchIdx = all.map((q) => ({ q, txt: RF.normS(RF.qText(q) + ' ' + RF.correctText(q) + ' ' + RF.explText(q)) }));
  }
  return RF.searchIdx;
}
export async function doSearch(term: string): Promise<{ q: Q; score: number }[]> {
  const all = await loadAllQuestions();
  const toks = RF.normS(term).split(' ').filter((w: string) => w.length >= 2);
  if (!toks.length) return [];
  const idx = searchIndex(all);
  const out: { q: Q; score: number }[] = [];
  for (const row of idx) {
    let s = 0;
    for (const w of toks) if (row.txt.indexOf(w) > -1) s++;
    if (s >= Math.min(2, toks.length)) out.push({ q: row.q, score: s });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

registerMerger('saved', (cloud: any, local: any) => {
  const out = Object.assign({}, cloud || {});
  Object.keys(local || {}).forEach((k) => { if (!out[k] || (local[k] || 0) > (out[k] || 0)) out[k] = local[k]; });
  return out;
});
registerMerger('errSnaps', (cloud: any, local: any) => {
  const m: any = {};
  (cloud || []).concat(local || []).forEach((s: any) => { if (s && s.sid && (!m[s.sid] || (s.ts || 0) > (m[s.sid].ts || 0))) m[s.sid] = s; });
  return Object.values(m).sort((a: any, b: any) => (b.ts || 0) - (a.ts || 0)).slice(0, 200);
});
registerMerger('dgoal', (cloud: any, local: any) => {
  if (!cloud) return local; if (!local) return cloud;
  const newer = (local.updatedAt || 0) >= (cloud.updatedAt || 0) ? local : cloud;
  const out = Object.assign({}, cloud, newer);
  out.achieved = Object.assign({}, cloud.achieved || {}, local.achieved || {});
  out.streak = Math.max(cloud.streak || 0, local.streak || 0);
  if (cloud.today === local.today) out.ids = [...new Set([...(cloud.ids || []), ...(local.ids || [])])];
  out.today = local.today || cloud.today || '';
  return out;
});

export function maybeToast(meta: Meta, levelUp: boolean) {
  const parts: string[] = [];
  if (levelUp) parts.push(meta.CHEERS[Math.floor(Math.random() * meta.CHEERS.length)] + ' (مستوى ' + (Math.floor(S.pts / 150) + 1) + ')');
  if (S.duas && S.ans % 5 === 0) {
    const k = S.ans / 5 - 1;
    parts.push(meta.DUAS[k % meta.DUAS.length]);
    parts.push(meta.DEAD[k % meta.DEAD.length]);
    S.bell = 1;
  }
  if (parts.length) toast(parts.map((p) => '<div>' + p + '</div>').join('<div style="height:6px"></div>') + '<small>اضغط لإغلاق الإشعار</small>', 8000);
}
