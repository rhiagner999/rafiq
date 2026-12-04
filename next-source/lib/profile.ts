'use client';
import { S, DB, save, lvlOf, dkey, mastered, weekKey, L, nfmt } from './store';

export function fmtDur(sec: number) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  if (h) return nfmt(h) + (L() === 'ar' ? 'س ' : 'h ') + nfmt(m) + (L() === 'ar' ? 'د' : 'm');
  return nfmt(m) + (L() === 'ar' ? ' دقيقة' : ' min');
}
export function weekCounts() { const a = []; for (let k = 6; k >= 0; k--) { const d = new Date(Date.now() - k * 864e5); a.push((S.days[dkey(d)] || { a: 0 }).a || 0); } return a; }

/* Compact mastery source: {n:{topic:total}, q:{id:topic}} (scripts/build-data.mjs).
   Lets the profile compute mastery without downloading the whole question bank. */
let QMAP: { n: Record<string, number>; q: Record<string, string> } | null = null;
let QMAPP: Promise<any> | null = null;
export function getQMap(): Promise<{ n: Record<string, number>; q: Record<string, string> }> {
  if (QMAP) return Promise.resolve(QMAP);
  if (QMAPP) return QMAPP;
  QMAPP = fetch('/data/qmap.json')
    .then((r) => r.json())
    .then((j) => { QMAP = j; return j; })
    .catch((e) => { QMAPP = null; throw e; });
  return QMAPP;
}
export async function topicPcts() {
  const m = await getQMap();
  const got: Record<string, number> = {};
  for (const id in S.q) { const tp = m.q[id]; if (tp && mastered(id)) got[tp] = (got[tp] || 0) + 1; }
  const o: any = {};
  for (const tp in m.n) { const tot = m.n[tp]; o[tp] = tot ? Math.round((100 * (got[tp] || 0)) / tot) : 0; }
  return o;
}
export async function allMistakesCount() { const m = await getQMap(); let c = 0; for (const id in S.q) { const e = S.q[id]; if (e && e.ok === false && m.q[id]) c++; } return c; }
export async function overallAll() {
  // Mastery is measured against the questions he has actually answered. Dividing by
  // the whole bank (23,732 questions) made a 91%-accuracy student read 0%.
  const m = await getQMap();
  let tot = 0, got = 0;
  for (const id in S.q) { if (!m.q[id]) continue; const e = S.q[id]; if (!e || !e.n) continue; tot++; if (mastered(id)) got++; }
  return tot ? Math.round((100 * got) / tot) : 0;
}
/* Profile from local state only (no network), used while/if the mastery map is unavailable. */
export function profileLocal() {
  return {
    name: S.name || 'Player', lvl: lvlOf(S.pts), pts: S.pts, ans: S.ans, cor: S.cor,
    streak: S.streak || 0, secs: Math.round(S.secs || 0), mis: undefined as any, mast: undefined as any,
    year: S.year || 'y5', share: S.pshare !== false, tp: undefined as any, wk: weekCounts(),
    sess: S.sess.slice(0, 6).map((s: any) => ({ m: s.mode === 'exam' ? 'x' : 'r', a: s.acc || 0, c: s.c || 0, n: s.n || 0, d: s.date || 0 })),
    upd: { '.sv': 'timestamp' },
  };
}
export async function buildProfile() {
  const tpAll = await topicPcts();
  const tp: any = {};
  Object.keys(tpAll).forEach((k) => { if (tpAll[k] > 0) tp[k] = tpAll[k]; });
  return {
    name: S.name || 'Player', lvl: lvlOf(S.pts), pts: S.pts, ans: S.ans, cor: S.cor,
    streak: S.streak || 0, secs: Math.round(S.secs || 0), mis: await allMistakesCount(),
    mast: await overallAll(), year: S.year || 'y5', share: S.pshare !== false, tp,
    wk: weekCounts(),
    sess: S.sess.slice(0, 6).map((s: any) => ({ m: s.mode === 'exam' ? 'x' : 'r', a: s.acc || 0, c: s.c || 0, n: s.n || 0, d: s.date || 0 })),
    upd: { '.sv': 'timestamp' },
  };
}
export async function pushProfile(p?: any) {
  if (!S.accountKey || !S.uid || !DB.ok()) return;
  try { await DB.put('/profiles/' + S.uid, p || await buildProfile()); } catch (e) {}
}
export async function makeThumb() {
  try {
    if (!S.avatar) { S.avt = ''; return; }
    const im: any = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = S.avatar; });
    const c = document.createElement('canvas'); c.width = c.height = 56;
    const x = c.getContext('2d')!;
    const r = Math.max(56 / im.naturalWidth, 56 / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r;
    x.drawImage(im, (56 - w) / 2, (56 - h) / 2, w, h);
    let o = c.toDataURL('image/webp', 0.6);
    if (!/^data:image\/(webp|jpeg)/.test(o) || o.length > 5500) o = c.toDataURL('image/jpeg', 0.5);
    S.avt = o.length <= 5500 ? o : '';
  } catch (e) { S.avt = ''; }
}
export async function makeCoverThumb() {
  try {
    let src: any = null, w = 0, h = 0;
    if (S.cover) { src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = S.cover; }); w = src.naturalWidth; h = src.naturalHeight; }
    else if (S.coverM && /^data:video|\.(mp4|webm)/i.test(S.coverM)) {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = S.coverM;
      await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; }); src = v; w = v.videoWidth; h = v.videoHeight;
    }
    if (!src || !w || !h) { S.cvt = ''; return; }
    const W = 200, H = 62, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d')!; const r = Math.max(W / w, H / h);
    x.drawImage(src, (W - w * r) / 2, (H - h * r) / 2, w * r, h * r);
    let o = c.toDataURL('image/jpeg', 0.5);
    if (o.length > 3500) o = c.toDataURL('image/jpeg', 0.3);
    S.cvt = o.length <= 3500 ? o : '';
  } catch (e) { S.cvt = ''; }
}
export async function pushImages() {
  await makeThumb(); await makeCoverThumb(); save(true);
  if (S.accountKey && S.uid && DB.ok()) DB.patch('/players/' + S.uid, { av: S.avt || null, cvt: S.cvt || null }).catch(() => {});
  if (!S.accountKey || !S.uid || !DB.ok()) return;
  for (const k of ['avatar', 'cover']) { try { await DB.put('/pimg/' + S.uid + '/' + k, (S as any)[k] || null); } catch (e) {} }
}
export async function loadMyImages() {
  try {
    const o = await DB.get('/pimg/' + S.uid);
    if (o) {
      S.avatar = o.avatar || ''; S.cover = o.cover || ''; S.avatarM = o.avatarM || ''; S.coverM = o.coverM || '';
      if (S.avatar && !S.avt) { await makeThumb(); DB.patch('/players/' + S.uid, { av: S.avt || null }).catch(() => {}); }
      if ((S.cover || S.coverM) && !S.cvt) { await makeCoverThumb(); if (S.cvt) DB.patch('/players/' + S.uid, { cvt: S.cvt, cvm: S.coverM ? true : null }).catch(() => {}); }
      save(true);
    }
  } catch (e) {}
}
