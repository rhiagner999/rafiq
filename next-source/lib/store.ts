// Global app state (S) + persistence + Firebase Realtime DB REST sync.
// Faithful port of the original rafiq state/DB layer.
'use client';
import { getAuthInstance } from './fbauth';

export const DEFAULT_DB = 'https://qabank-6f97a-default-rtdb.firebaseio.com';
const K2 = 'rhqb_v2', K1 = 'rhqb_v1';

export const defState = (): any => ({
  pts: 0, streak: 0, last: '', ans: 0, cor: 0, secs: 0, q: {}, sess: [],
  theme: 'dark', cfg: null, name: '', uid: '', accountKey: '', glinked: false,
  gauth: false, rev: 0, resetAt: 0,
  lang: (typeof navigator !== 'undefined' && (navigator.language || 'ar').toLowerCase().startsWith('en') ? 'en' : 'ar'),
  avatar: '', cover: '', cvt: '', pshare: true, sbc: false, year: '', yearAt: 0,
  db: DEFAULT_DB, days: {}, week: { k: '', p: 0 }, ar: true, duas: true,
  rooms: [], bell: 0, ch: 1, sub: 'ob', saved: {}, savedAutoRemove: false,
  errSnaps: [],
  dgoal: { enabled: true, target: 20, tz: '', today: '', ids: [], streak: 0, achieved: {}, lastCelebrated: '', remindInApp: false, remindTime: '', remindedDate: '', updatedAt: 0 },
  qidMig: 0, srs: {}, badges: {}, dchal: {}, srsGrad: 0, maxStreak: 0,
});

export let S: any = defState();
const subs = new Set<() => void>();
export function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
export function emit() { subs.forEach((f) => f()); }
export function replaceS(next: any) { S = next; emit(); }

export function loadLocal() {
  try {
    const raw = localStorage.getItem(K2) || localStorage.getItem(K1);
    if (raw) S = Object.assign(defState(), JSON.parse(raw));
  } catch (e) {}
  S.db = DEFAULT_DB;
  if (!S.uid) S.uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

let toastFn: (html: string, ms?: number) => void = () => {};
export function setToast(fn: any) { toastFn = fn; }
export function toast(html: string, ms?: number) { toastFn(html, ms); }

export function save(keepRev?: boolean) {
  if (!keepRev) S.rev = Date.now();
  try {
    const o: any = Object.assign({}, S);
    if ((o.avatarM || '').length > 1e6) delete o.avatarM;
    if ((o.coverM || '').length > 1e6) delete o.coverM;
    localStorage.setItem(K2, JSON.stringify(o));
  } catch (e: any) {
    try { toast('<div>Could not save on this device, storage may be full. · مش قادر يحفظ على الجهاز، المساحة ممكن تكون ممتلئة</div>', 6000); } catch (x) {}
  }
  pushSoon();
  emit();
}

/* ---- utils ---- */
export const esc = (s: any) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
export function shuffle<T>(a: T[]): T[] { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const lvlOf = (p: number) => Math.floor(p / 150) + 1;
export const dkey = (d?: Date) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export function weekKey(d?: any) { d = new Date(d || Date.now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const w1 = new Date(d.getFullYear(), 0, 4); return d.getFullYear() + '-W' + String(1 + Math.round(((d.getTime() - w1.getTime()) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2, '0'); }
export function fmt(sec: number) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
export function hue(s: any) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
export function ago(ts: number) { const s = (Date.now() - Number(ts)) / 1000; if (!isFinite(s) || s < 0) return ''; if (s < 60) return tr('just now', 'دلوقتي'); if (s < 3600) return nfmt(Math.floor(s / 60)) + ' ' + tr('min ago', 'دقيقة'); if (s < 86400) return nfmt(Math.floor(s / 3600)) + ' ' + tr('h ago', 'ساعة'); return nfmt(Math.floor(s / 86400)) + ' ' + tr('d ago', 'يوم'); }
/* Leaderboard names can arrive with a broken character (a lone surrogate from an
   emoji that got cut). Drop those instead of painting a black diamond. */
export function cleanName(n: any) { return String(n == null ? '' : n).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '').trim(); }
export function qstat(id: string) { return S.q[id] || (S.q[id] = { n: 0, c: 0, w: 0, streak: 0, ok: null }); }
export const mastered = (id: string) => S.q[id] && S.q[id].streak >= 2;
export function L() { return S.lang === 'en' ? 'en' : 'ar'; }
export const tr = (en: string, ar: string) => (L() === 'ar' ? ar : en);
export const nfmt = (n: any) => (L() === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : String(n));

/* ---- auth readiness (Firebase JS SDK) ---- */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let AUTHREADY: Promise<void> | null = null;
let AUTHDEF = false;
export function authReady(): Promise<void> | null {
  if (AUTHREADY) return AUTHREADY;
  AUTHREADY = (async () => {
    if (!S.gauth && !S.accountKey && !S.glinked) return;
    for (let t = 0; t < 3; t++) {
      try {
        const a: any = await Promise.race([getAuthInstance(), sleep(25000).then(() => null)]);
        if (!a || !a.onAuthStateChanged) continue;
        const u = await Promise.race([new Promise((res) => { const un = a.onAuthStateChanged(() => { un(); res({ u: true }); }); }), sleep(20000).then(() => null)]);
        if (u) { AUTHDEF = true; return; }
      } catch (e) {}
    }
    AUTHREADY = null;
  })();
  return AUTHREADY;
}

/* ---- DB (Firebase Realtime DB over REST) ---- */
export const DB = {
  st: 'off',
  url() { let u = (S.db || '').trim(); if (!u) return ''; if (!/^https?:\/\//.test(u)) u = 'https://' + u; return u.replace(/\/+$/, ''); },
  ok() { return !!this.url(); },
  async req(m: string, p?: string, b?: any, o?: any): Promise<any> {
    let last: any, force = false;
    for (let i = 0; i < 4; i++) {
      try {
        if (authReady()) await AUTHREADY;
        let q = '';
        const FBA: any = await getAuthInstance().catch(() => null);
        if (FBA && FBA.currentUser) { try { q = '?auth=' + encodeURIComponent(await FBA.currentUser.getIdToken(force)); } catch (e) {} }
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), (o && o.timeoutMs) || 20000); let r: Response;
        try { r = await fetch(this.url() + (p || '/') + '.json' + q, { method: m, headers: { 'Content-Type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b), signal: ctl.signal }); } finally { clearTimeout(tm); }
        if (r.status === 401 || r.status === 403) {
          if (FBA && FBA.currentUser && !force) { force = true; continue; }
          if (!AUTHDEF && !(FBA && FBA.currentUser) && i < 3) { AUTHREADY = null; await sleep(1500); continue; }
          const er: any = new Error('Permission denied — sign in with Google · غير مصرّح، سجّل الدخول بجوجل'); er.perm = true; throw er;
        }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json(); this.set('on'); return j;
      } catch (e: any) { last = e; if (e.perm) break; if (i < 3) await sleep(500 * (i + 1)); }
    }
    if (last && !last.perm) this.set('err'); throw last;
  },
  get(p: string) { return this.req('GET', p); },
  put(p: string, v: any, o?: any) { return this.req('PUT', p, v, o); },
  patch(p: string, v: any) { return this.req('PATCH', p, v); },
  set(s: string) { if (this.st !== s) { this.st = s; emit(); } },
};

/* ---- identity + cloud sync ---- */
let syncT: any = null;
export function syncSoon() { clearTimeout(syncT); syncT = setTimeout(syncNow, 2500); }
export function nameKey(name: string) { return String(name || '').trim().toLowerCase().replace(/[.#$\[\]\/]/g, '').replace(/\s+/g, '-').slice(0, 80) || 'player'; }
let identityReady = false, identityBusy = false;
export function isIdentityReady() { return identityReady; }
export async function syncIdentity() {
  if (!DB.ok() || !S.name || identityBusy) return;
  identityBusy = true;
  try {
    let remoteUid = '';
    if (S.accountKey) {
      const account = await DB.get('/accounts/' + S.accountKey);
      if (account && account.uid) { remoteUid = account.uid; S.glinked = !!account.google; }
      else throw new Error('Account record missing');
    } else {
      const key = nameKey(S.name), indexed = await DB.get('/nameIndex/' + key);
      remoteUid = indexed && indexed.uid;
      if (!remoteUid) {
        const players = (await DB.get('/players')) || {};
        const match = Object.keys(players).find((k) => String(players[k]?.name || '').trim().toLowerCase() === S.name.trim().toLowerCase());
        remoteUid = match || S.uid;
        await DB.put('/nameIndex/' + key, { uid: remoteUid, name: S.name });
      }
    }
    if (remoteUid !== S.uid) S.uid = remoteUid;
    const remote = await DB.get('/players/' + S.uid);
    if (remote) {
      if (remote.year) { S.year = remote.year; S.yearAt = Number(remote.yearAt) || S.yearAt || Date.now(); }
      S.pts = Math.max(Number(S.pts) || 0, Number(remote.pts) || 0);
      S.ans = Math.max(Number(S.ans) || 0, Number(remote.ans) || 0);
      S.cor = Math.max(Number(S.cor) || 0, Number(remote.cor) || 0);
      const wk = weekKey();
      if (remote.wk === wk) S.week = { k: wk, p: Math.max(Number(S.week?.k === wk ? S.week.p : 0) || 0, Number(remote.wp) || 0) };
      else if (S.week?.k !== wk) S.week = { k: wk, p: 0 };
    }
    if (S.year && !(remote && remote.year)) DB.patch('/players/' + S.uid, { year: S.year, yearAt: S.yearAt || Date.now() }).catch(() => {});
    try { await pullCloud(); } catch (e) {}
    identityReady = true; save(true);
  } catch (e) { identityReady = false; } finally { identityBusy = false; }
}
export function accountKeyOf(name: string) { return String(name || '').normalize('NFKC').trim().toLowerCase().replace(/[^a-z0-9_\-؀-ۿ]/g, '').replace(/\s+/g, '-').slice(0, 64); }
export async function passwordDigest(password: string) {
  const bytes = new TextEncoder().encode('rhqb-account-v1:' + password);
  if (globalThis.crypto && crypto.subtle) { const hash = await crypto.subtle.digest('SHA-256', bytes); return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join(''); }
  let h = 2166136261; for (const b of bytes) { h ^= b; h = Math.imul(h, 16777619); } return 'local-' + (h >>> 0).toString(16);
}
export function resetProgressForAccount() {
  cloudReady = false; S.rev = 0; S.resetAt = 0; S.year = ''; S.yearAt = 0; S.pts = 0; S.streak = 0; S.last = ''; S.ans = 0; S.cor = 0; S.secs = 0; S.q = {}; S.sess = []; S.days = {}; S.week = { k: weekKey(), p: 0 }; S.saved = {}; S.errSnaps = [];
  S.dgoal = { enabled: true, target: 20, tz: '', today: '', ids: [], streak: 0, achieved: {}, lastCelebrated: '', remindInApp: false, remindTime: '', remindedDate: '', updatedAt: 0 };
}

const NOCLOUD = ['uid', 'accountKey', 'db', 'glinked', 'gauth', 'year', 'yearAt', 'name', 'rev', 'avatar', 'cover', 'avt', 'cvt'];
let cloudReady = false, pushT: any = null;
const badKey = (k: string) => /[.#$\[\]\/]/.test(k);
function cleanObj(o: any): any { if (Array.isArray(o)) return o.map(cleanObj); if (o && typeof o === 'object') { const r: any = {}; for (const k of Object.keys(o)) { if (badKey(k)) continue; r[k] = cleanObj(o[k]); } return r; } return o; }
let profHook: () => void = () => {};
export function setProfHook(fn: () => void) { profHook = fn; }
export function pushSoon() { try { profHook(); } catch (e) {} if (!cloudReady) return; clearTimeout(pushT); pushT = setTimeout(pushNow, 1500); }
export async function pushNow() {
  if (!cloudReady || !S.uid || !S.accountKey || !DB.ok()) return;
  const d: any = {}; for (const k of Object.keys(S)) { if (!NOCLOUD.includes(k)) d[k] = S[k]; }
  try { await DB.put('/users/' + S.uid + '/state', { rev: S.rev || Date.now(), data: cleanObj(d) }); } catch (e) {}
}
// merge helpers registered by feature modules (RF/R2 equivalents)
const mergers: Record<string, (a: any, b: any) => any> = {};
export function registerMerger(k: string, fn: any) { mergers[k] = fn; }
export async function pullCloud() {
  cloudReady = false;
  const c = await DB.get('/users/' + S.uid + '/state');
  if (!c || !c.data) { cloudReady = true; await pushNow(); return; }
  const def = defState(), d = c.data, cr = Number(c.rev) || 0, lr = Number(S.rev) || 0, cReset = Number(d.resetAt) || 0, lReset = Number(S.resetAt) || 0;
  const cf: any = {}; for (const k of Object.keys(def)) { if (NOCLOUD.includes(k)) continue; cf[k] = k in d ? d[k] : def[k]; }
  if (cReset > lReset) { for (const k of Object.keys(cf)) S[k] = cf[k]; S.rev = cr; cloudReady = true; return; }
  if (lReset > cReset) {
    // Local was reset more recently than the cloud copy. Only let the local
    // reset overwrite the cloud when the cloud has no writes this device has
    // never seen; otherwise a restored/merged cloud state (newer rev) would be
    // silently wiped by a possibly-empty local state.
    if (cr > lr) { for (const k of Object.keys(cf)) S[k] = cf[k]; S.rev = cr; cloudReady = true; save(true); return; }
    cloudReady = true; await pushNow(); return;
  }
  const L = { pts: S.pts, ans: S.ans, cor: S.cor, secs: S.secs, q: S.q || {}, days: S.days || {}, week: S.week, saved: S.saved || {}, errSnaps: S.errSnaps || [], dgoal: S.dgoal || null, srs: S.srs || {}, badges: S.badges || {}, dchal: S.dchal || {}, srsGrad: S.srsGrad || 0, maxStreak: S.maxStreak || 0 };
  if (cr > lr) { for (const k of Object.keys(cf)) S[k] = cf[k]; }
  const mx = (a: any, b: any) => Math.max(Number(a) || 0, Number(b) || 0);
  S.pts = mx(L.pts, cf.pts); S.ans = mx(L.ans, cf.ans); S.cor = mx(L.cor, cf.cor); S.secs = mx(L.secs, cf.secs);
  const q: any = {}, qa = cf.q || {}, qb = L.q;
  for (const id of new Set([...Object.keys(qa), ...Object.keys(qb)])) { const a = qa[id], b = qb[id]; q[id] = !a ? b : !b ? a : (Number(b.n) || 0) > (Number(a.n) || 0) ? b : a; }
  S.q = q;
  const days: any = {}, da = cf.days || {}, db = L.days;
  for (const k of new Set([...Object.keys(da), ...Object.keys(db)])) { const a = da[k] || {}, b = db[k] || {}; days[k] = { p: mx(a.p, b.p), a: mx(a.a, b.a), s: mx(a.s, b.s) }; }
  S.days = days;
  if (L.week && cf.week && L.week.k === cf.week.k) S.week = { k: L.week.k, p: mx(L.week.p, cf.week.p) };
  const mg = (k: string, a: any, b: any) => (mergers[k] ? mergers[k](a, b) : b ?? a);
  S.saved = mg('saved', cf.saved || {}, L.saved || {});
  S.errSnaps = mg('errSnaps', cf.errSnaps || [], L.errSnaps || []);
  S.dgoal = mg('dgoal', cf.dgoal || null, L.dgoal || null);
  S.srs = mg('srs', cf.srs, L.srs); S.badges = mg('badges', cf.badges, L.badges); S.dchal = mg('dchal', cf.dchal, L.dchal);
  S.srsGrad = Math.max(Number(cf.srsGrad) || 0, Number(L.srsGrad) || 0); S.maxStreak = Math.max(Number(cf.maxStreak) || 0, Number(L.maxStreak) || 0);
  S.rev = Math.max(cr, lr); cloudReady = true;
  save(true); await pushNow();
}
export async function syncNow() {
  if (!DB.ok()) return;
  try {
    const wk = weekKey(); if (!S.week || S.week.k !== wk) S.week = { k: wk, p: 0 };
    if (S.name && !identityReady) await syncIdentity();
    await DB.patch('/players/' + S.uid, { name: S.name || 'Player', pts: S.pts, lvl: lvlOf(S.pts), ans: S.ans, cor: S.cor, wk: S.week.k, wp: S.week.p, av: S.avt || null, avm: (S as any).avatarM ? true : null, cvt: S.cvt || null, cvm: (S as any).coverM ? true : null, upd: { '.sv': 'timestamp' }, seen: { '.sv': 'timestamp' } });
    if (S.name) await DB.put('/nameIndex/' + nameKey(S.name), { uid: S.uid, name: S.name });
  } catch (e) {}
}
export function addPoints(n: number, ok?: boolean) {
  S.pts += n; S.ans++; if (ok) S.cor++;
  const wk = weekKey(); if (S.week.k !== wk) S.week = { k: wk, p: 0 }; S.week.p += n;
  const d = dkey(); const day = S.days[d] || (S.days[d] = { p: 0, a: 0, s: 0 }); day.p += n; day.a++;
  const t = dkey(), y = dkey(new Date(Date.now() - 864e5));
  if (S.last !== t) { S.streak = S.last === y ? S.streak + 1 : 1; S.last = t; }
  syncSoon();
  emit();
}
