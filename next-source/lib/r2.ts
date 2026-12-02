// R2 port: spaced repetition, badges, daily challenge (original lines 5451-5853).
'use client';
import { RF } from './features';
import { S, save, toast, tr, dkey, lvlOf, registerMerger, DB, weekKey } from './store';
import { getMeta, type Q, type Meta } from './data';
import { subjectsForYear } from './cfg';

export const R2: any = { DAY: 864e5, IV: [1, 3, 7, 14, 30], run: null as any };

R2.ensure = function () {
  if (!S.srs || typeof S.srs !== 'object' || Array.isArray(S.srs)) S.srs = {};
  if (!S.badges || typeof S.badges !== 'object' || Array.isArray(S.badges)) S.badges = {};
  if (!S.dchal || typeof S.dchal !== 'object' || Array.isArray(S.dchal)) S.dchal = {};
  if (typeof S.srsGrad !== 'number') S.srsGrad = 0;
  if (typeof S.maxStreak !== 'number') S.maxStreak = 0;
  if ((S.streak || 0) > S.maxStreak) S.maxStreak = S.streak;
};
R2.seed = function (byId: Record<string, Q>) {
  R2.ensure();
  let ch = false;
  const now = Date.now();
  Object.keys(S.q || {}).forEach((id) => {
    if (S.q[id] && S.q[id].ok === false && !S.srs[id] && byId[id]) { S.srs[id] = { b: 0, d: now, t: now }; ch = true; }
  });
  if (ch) save();
};
registerMerger('srs', (a: any, b: any) => { const o = Object.assign({}, a || {}); Object.keys(b || {}).forEach((k) => { if (!o[k] || (b[k].t || 0) > (o[k].t || 0)) o[k] = b[k]; }); return o; });
registerMerger('badges', (a: any, b: any) => { const o = Object.assign({}, a || {}); Object.keys(b || {}).forEach((k) => { if (!o[k] || (b[k] || 0) < (o[k] || 0)) o[k] = b[k]; }); return o; });
registerMerger('dchal', (a: any, b: any) => { const o = Object.assign({}, a || {}); Object.keys(b || {}).forEach((k) => { if (!o[k] || (b[k].ts || 0) < (o[k].ts || 0)) o[k] = b[k]; }); return o; });

R2.srsList = function (byId: Record<string, Q>) {
  R2.seed(byId);
  return Object.keys(S.srs).filter((id) => byId[id]).map((id) => Object.assign({ id, q: byId[id] }, S.srs[id]));
};
R2.dueList = function (byId: Record<string, Q>) { const n = Date.now(); return R2.srsList(byId).filter((x: any) => x.d <= n).sort((a: any, b: any) => a.d - b.d); };

R2.onAnswer = function (q: Q, ok: boolean, shown: boolean) {
  R2.ensure();
  const id = q.id, now = Date.now(), e = S.srs[id];
  if (!ok || shown) S.srs[id] = { b: 0, d: now + R2.DAY * R2.IV[0], t: now };
  else if (e && now >= e.d) {
    const b = (e.b || 0) + 1;
    if (b >= R2.IV.length) { delete S.srs[id]; S.srsGrad++; }
    else S.srs[id] = { b, d: now + R2.DAY * R2.IV[b], t: now };
  }
  if (S.maxStreak < (S.streak || 0)) S.maxStreak = S.streak;
  save();
  R2.checkBadges();
};

R2.masteredN = function () { let n = 0; Object.keys(S.q || {}).forEach((id) => { if (S.q[id] && S.q[id].streak >= 2) n++; }); return n; };
R2.dcDone = function () { return Object.keys(S.dchal || {}).length; };
R2.bimg = (id: string, cls?: string) => {
  const BI: any = {first:'f302799505b6',a100:'2afa02f47783',a500:'0108acdb58cb',a1000:'b20770091a52',c100:'53b70832aa62',c500:'3c1fef7d4151',st3:'6847353c880e',st7:'042cf355de49',st30:'66f945f1128d',goal1:'9d5b19726fa4',goal7:'3c37998646f2',lvl5:'f9387735474f',lvl10:'09804a4fd79a',mast50:'cb78b7295c8b',srs10:'26957ee85d5e',dc1:'74f3d1ff618c',dc7:'f23b7fdfffa1',dcp:'fa6d1981810d'};
  return '<img class="' + (cls || 'em') + '" alt="" src="/assets/' + (BI[id] || 'f302799505b6') + '.webp">';
};
R2.BADGES = [
  { id: 'first', em: '🌱', en: 'First step', ar: 'أول خطوة', de: 'Answer your first question', da: 'جاوب على أول سؤال', t: 1, v: () => S.ans || 0 },
  { id: 'a100', em: '📘', en: '100 answers', ar: '١٠٠ إجابة', de: 'Answer 100 questions', da: 'جاوب ١٠٠ سؤال', t: 100, v: () => S.ans || 0 },
  { id: 'a500', em: '📚', en: '500 answers', ar: '٥٠٠ إجابة', de: 'Answer 500 questions', da: 'جاوب ٥٠٠ سؤال', t: 500, v: () => S.ans || 0 },
  { id: 'a1000', em: '🏅', en: '1000 answers', ar: '١٠٠٠ إجابة', de: 'Answer 1000 questions', da: 'جاوب ١٠٠٠ سؤال', t: 1000, v: () => S.ans || 0 },
  { id: 'c100', em: '✅', en: '100 correct', ar: '١٠٠ إجابة صح', de: 'Get 100 correct answers', da: 'اجمع ١٠٠ إجابة صح', t: 100, v: () => S.cor || 0 },
  { id: 'c500', em: '🎯', en: '500 correct', ar: '٥٠٠ إجابة صح', de: 'Get 500 correct answers', da: 'اجمع ٥٠٠ إجابة صح', t: 500, v: () => S.cor || 0 },
  { id: 'st3', em: '🔥', en: '3-day streak', ar: 'سلسلة ٣ أيام', de: 'Study 3 days in a row', da: 'ذاكر ٣ أيام ورا بعض', t: 3, v: () => Math.max(S.streak || 0, S.maxStreak || 0) },
  { id: 'st7', em: '⚡', en: '7-day streak', ar: 'سلسلة ٧ أيام', de: 'Study 7 days in a row', da: 'ذاكر ٧ أيام ورا بعض', t: 7, v: () => Math.max(S.streak || 0, S.maxStreak || 0) },
  { id: 'st30', em: '👑', en: '30-day streak', ar: 'سلسلة ٣٠ يوم', de: 'Study 30 days in a row', da: 'ذاكر ٣٠ يوم ورا بعض', t: 30, v: () => Math.max(S.streak || 0, S.maxStreak || 0) },
  { id: 'goal1', em: '🎯', en: 'Goal reached', ar: 'حققت هدفك', de: 'Reach your daily goal once', da: 'حقق هدفك اليومي مرة', t: 1, v: () => Object.keys((S.dgoal && S.dgoal.achieved) || {}).length },
  { id: 'goal7', em: '🏆', en: 'Goal x7', ar: 'الهدف ٧ مرات', de: 'Reach your daily goal 7 times', da: 'حقق هدفك اليومي ٧ مرات', t: 7, v: () => Object.keys((S.dgoal && S.dgoal.achieved) || {}).length },
  { id: 'lvl5', em: '⭐', en: 'Level 5', ar: 'مستوى ٥', de: 'Reach level 5', da: 'وصل لمستوى ٥', t: 5, v: () => lvlOf(S.pts || 0) },
  { id: 'lvl10', em: '🌟', en: 'Level 10', ar: 'مستوى ١٠', de: 'Reach level 10', da: 'وصل لمستوى ١٠', t: 10, v: () => lvlOf(S.pts || 0) },
  { id: 'mast50', em: '🧠', en: 'Mastery 50', ar: 'أتقنت ٥٠ سؤال', de: 'Master 50 questions (2 correct in a row)', da: 'أتقن ٥٠ سؤال (إجابتين صح ورا بعض)', t: 50, v: () => R2.masteredN() },
  { id: 'srs10', em: '🛡️', en: 'Mistake slayer', ar: 'قاهر الأخطاء', de: 'Finish spaced review on 10 mistakes', da: 'خلّص المراجعة المتباعدة لـ ١٠ أخطاء', t: 10, v: () => S.srsGrad || 0 },
  { id: 'dc1', em: '⚔️', en: 'Challenger', ar: 'متحدّي', de: 'Finish a daily challenge', da: 'خلّص تحدي يومي', t: 1, v: () => R2.dcDone() },
  { id: 'dc7', em: '🗓️', en: 'Challenge x7', ar: 'التحدي ٧ مرات', de: 'Finish 7 daily challenges', da: 'خلّص ٧ تحديات يومية', t: 7, v: () => R2.dcDone() },
  { id: 'dcp', em: '💎', en: 'Perfect 5/5', ar: 'خمسة من خمسة', de: 'Score 5 out of 5 in a daily challenge', da: 'خد ٥ من ٥ في تحدي يومي', t: 1, v: () => Object.keys(S.dchal || {}).filter((k) => S.dchal[k].s >= 5).length },
];
R2.BI = { first: '/assets/f302799505b6.webp', a100: '/assets/2afa02f47783.webp', a500: '/assets/0108acdb58cb.webp', a1000: '/assets/b20770091a52.webp', c100: '/assets/53b70832aa62.webp', c500: '/assets/3c1fef7d4151.webp', st3: '/assets/6847353c880e.webp', st7: '/assets/042cf355de49.webp', st30: '/assets/66f945f1128d.webp', goal1: '/assets/9d5b19726fa4.webp', goal7: '/assets/3c37998646f2.webp', lvl5: '/assets/f9387735474f.webp', lvl10: '/assets/09804a4fd79a.webp', mast50: '/assets/cb78b7295c8b.webp', srs10: '/assets/26957ee85d5e.webp', dc1: '/assets/74f3d1ff618c.webp', dc7: '/assets/f23b7fdfffa1.webp', dcp: '/assets/fa6d1981810d.webp' };
R2.checkBadges = function () {
  R2.ensure();
  const fresh: any[] = [];
  R2.BADGES.forEach((b: any) => { if (!S.badges[b.id] && b.v() >= b.t) { S.badges[b.id] = Date.now(); fresh.push(b); } });
  if (fresh.length) {
    save();
    setTimeout(() => toast(fresh.slice(0, 2).map((b: any) => '<div style="display:flex;align-items:center;gap:8px"><img class="r2-ti" alt="" src="' + R2.BI[b.id] + '"> <b>' + tr('New badge: ', 'شارة جديدة: ') + (L2() === 'ar' ? b.ar : b.en) + '</b></div>').join('') + '<small>' + tr('See all in Badges', 'شوف كل الشارات من قسم الشارات') + '</small>', 6000), 1200);
  }
};
function L2() { return S.lang === 'en' ? 'en' : 'ar'; }

R2.today = function () { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()); } catch (e) { return dkey(); } };
R2.rng = function (str: string) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = (h = Math.imul(h ^ (h >>> 16), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) ^ (h >>> 16);
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
R2.dailyQs = async function (date: string): Promise<Q[]> {
  const meta: Meta = await getMeta();
  const { loadSubject } = await import('./bank');
  const subs = subjectsForYear(meta, S.year || 'y5');
  const pool: Q[] = [];
  for (const s of subs) pool.push(...(await loadSubject(meta, s)));
  const qs = pool.filter((q) => q.t === 'm' || q.t === 't').sort((a, b) => (String(a.id) < String(b.id) ? -1 : 1));
  const r = R2.rng(date + '|' + (S.year || 'y5')), idx = qs.map((_: any, i: number) => i), out: Q[] = [];
  for (let i = 0; i < 5 && idx.length; i++) { const j = Math.floor(r() * idx.length); out.push(qs[idx.splice(j, 1)[0]]); }
  return out;
};
R2.pushDaily = async function () {
  try {
    const d = R2.today(), v = S.dchal && S.dchal[d];
    if (!v || !S.accountKey || !S.uid || !DB.ok()) return false;
    await DB.patch('/players/' + S.uid, { dd: d, ds: v.s, dt: v.t, upd: { '.sv': 'timestamp' } });
    v.pushed = 1; save(true); return true;
  } catch (e) { return false; }
};
R2.loadDaily = async function () {
  const d = R2.today();
  const o = (await DB.get('/players')) || {};
  let l = Object.keys(o).map((k) => Object.assign({ uid: k }, o[k])).filter((p: any) => (p.year || 'y5') === (S.year || 'y5') && p.dd === d && typeof p.ds === 'number');
  l.sort((a: any, b: any) => (b.ds - a.ds) || ((a.dt || 999) - (b.dt || 999)));
  return l.slice(0, 20);
};

const originalRecordAnswer = RF.recordAnswer;
RF.recordAnswer = function(...args:any[]){ originalRecordAnswer.apply(this,args); try{R2.onAnswer(args[0],args[2],args[4]);}catch(e){} };
