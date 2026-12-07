'use client';
// Port of the original Rafiq view layer (index.html lines 3711-4814, 4896-4960, 5593-5861).
// Views render the original HTML templates via dangerouslySetInnerHTML; a delegated
// click handler maps data-act / data-go / data-rf-save exactly like the original ACT map.
import React, { useEffect, useRef, useState } from 'react';
import { S, save, toast, tr, esc, L, nfmt, lvlOf, dkey, weekKey, fmt, ago, mastered, cleanName, DB, syncNow, pushNow, defState, replaceS, passwordDigest, accountKeyOf } from '@/lib/store';
import { findQuestionById } from '@/lib/data';
import type { Q, Meta } from '@/lib/data';
import { loadAllQuestionsP } from '@/lib/datax';
import { YEARS, curYear, yearLocked, setYear, cfg, saveCfg, initCfg } from '@/lib/cfg';
import { RF, doSearch } from '@/lib/features';
import { R2 } from '@/lib/r2';
import { buildProfile, profileLocal, pushProfile, pushImages, makeThumb, fmtDur } from '@/lib/profile';
import { icH } from './Icon';
import { PL, PLdash, bindPlanActs, initPlan } from '@/lib/plan-legacy';
const QuizRunner = React.lazy(() => import('./QuizRunner'));
import { ACTREG, mwrap, setCurrentBump } from './modalx';
import { injectExtras } from '@/lib/view-extras';
import { installProfileTools } from '@/lib/profile-tools';
import { translateHtml } from '@/lib/i18n';
import { signInWithGoogle } from '@/lib/fbauth';
import { celebrate } from '@/lib/celebrate';

/* ---------- shared data ---------- */
let ALL: Q[] = [];
let METAR: Meta | null = null;
let BYID: Record<string, Q> = {};
const FOUND: Record<string, Q> = {};
async function ensureAll(): Promise<Q[]> {
  if (!ALL.length) {
    ALL = await loadAllQuestionsP();
    BYID = {}; ALL.forEach((q) => { BYID[q.id] = q; });
  }
  return ALL;
}
export async function warmBank(meta: Meta) { METAR = meta; await ensureAll(); }

const T = (k: string) => (METAR!.TOPICS[k] || { en: k, ar: k, ic: '' });
const TYPES = () => METAR!.TYPES;
const CHAPTERS = () => METAR!.CHAPTERS;
const SUBJECTS = () => METAR!.SUBJECTS;

function applyTheme() {
  document.documentElement.dataset.theme = S.theme === 'light' ? 'light' : 'dark';
  const a = document.getElementById('app'); if (a) a.classList.toggle('noar', !S.ar);
}
function subjectsForL(y?: string) { return Object.keys(SUBJECTS()).filter((s) => SUBJECTS()[s].yr === (y || curYear())); }
function subChaptersL(s: string) { return Object.keys(CHAPTERS()).filter((n) => CHAPTERS()[n].sub === s); }
function chTopics() { const c = CHAPTERS()[S.ch] || CHAPTERS()[1]; if (!c || !subjectsForL().includes(c.sub)) return []; return c.topics.filter((k) => ALL.some((q) => q.tp === k)); }
function chPool() { const t = chTopics(); return ALL.filter((q) => t.includes(q.tp)); }
function chCount(n: string) { return ALL.filter((q) => CHAPTERS()[n].topics.includes(q.tp)).length; }
function topicMastery(tp: string) { const l = ALL.filter((q) => q.tp === tp); return l.length ? Math.round((100 * l.filter((q) => mastered(q.id)).length) / l.length) : 0; }
function topicAcc(tp: string): number | null { let c = 0, w = 0; ALL.forEach((q) => { if (q.tp === tp && S.q[q.id]) { c += S.q[q.id].c; w += S.q[q.id].w; } }); return c + w ? Math.round((100 * c) / (c + w)) : null; }
function mistakes() { return ALL.filter((q) => S.q[q.id] && S.q[q.id].ok === false); }
function poolNow() { return ALL.filter((q) => cfg.topics.has(q.tp) && cfg.types.has(q.t)); }
function chLabel(n: string) { const same = subChaptersL(CHAPTERS()[n].sub); const i = same.indexOf(String(n)) + 1; const en = CHAPTERS()[n].en.replace(/Chapter \d+/, 'Chapter ' + i), ar = CHAPTERS()[n].ar.replace(/الشابتر \d+/, 'الشابتر ' + i); return (L() === 'ar' ? ar + ' — ' + en : en + ' — ' + ar) + ' (' + chCount(n) + ')'; }
function chLabelAr(n: string) { const same = subChaptersL(CHAPTERS()[n].sub); const i = same.indexOf(String(n)) + 1; return CHAPTERS()[n].ar.replace(/الشابتر \d+/, 'الشابتر ' + i) + ' (' + chCount(n) + ')'; }
function chSelect() {
  const y = curYear(), subs = subjectsForL(y);
  const yo = YEARS.find((x) => x.k === y) || YEARS[4];
  const yr = '<label>🎓 Year · السنة</label><span class="chip on" style="font-weight:800">' + (L() === 'ar' ? yo.ar + ' — ' + yo.en : yo.en + ' — ' + yo.ar) + (yearLocked() ? ' 🔒' : '') + '</span>' + (!yearLocked() ? '<button class="btn ghost sm" data-act="yearchg">Change year · غيّر السنة</button>' : '');
  if (!subs.length) return '<div class="chbar">' + yr + '<div class="sub" style="flex-basis:100%">No subjects for this year yet — coming soon. · لسه مفيش مواد للسنة دي، قريبًا.</div></div>';
  const eff = subs.includes(S.sub) ? S.sub : subs[0];
  return '<div class="chbar">' + yr + '<label for="subsel">📖 Subject · المادة</label><select id="subsel" data-subsel>' + subs.map((s) => '<option value="' + s + '"' + (eff === s ? ' selected' : '') + '>' + ((SUBJECTS()[s] as any).ice || SUBJECTS()[s].ic) + ' ' + (L() === 'ar' ? SUBJECTS()[s].ar : SUBJECTS()[s].en + ' — ' + SUBJECTS()[s].ar) + '</option>').join('') + '</select><label for="chsel">📚 Chapter · الشابتر</label><select id="chsel" data-chsel>' + subChaptersL(eff).map((n) => '<option value="' + n + '"' + (+S.ch === +n ? ' selected' : '') + '>' + esc(L() === 'ar' ? chLabelAr(n) : chLabel(n)) + '</option>').join('') + '</select></div>';
}
function copyText(t: string) { try { navigator.clipboard.writeText(t).then(() => toast('<div>Copied ✓ · تم النسخ</div>', 1800)); } catch (e) { toast('<div>Copied ✓ · تم النسخ</div>', 1800); } }
function glinkBanner() { return (!S.accountKey || S.glinked) ? '' : '<div class="card mt2" style="border-color:rgba(245,165,36,.6)"><div class="row sb wrap"><div><b>⚠ Link your account with Google · اربط حسابك بجوجل</b><div class="sub">Sign-in will move to Google only soon. · الدخول قريبًا بجوجل بس.</div></div><button class="btn sm" data-act="glink">Link now · اربط الآن</button></div></div>'; }
function glinkCard() {
  if (!S.accountKey) return '';
  if (S.glinked) return '<div class="li"><div class="t"><b>Google account · حساب جوجل</b><span>Linked — you can sign in with Google · الحساب مربوط</span></div><span class="badge ok">✓ Linked</span></div>';
  return '<div class="note" style="border-color:var(--warn,#f5a524)"><b>⚠ Link your account with Google · اربط حسابك بجوجل</b><br>Soon sign-in will be with Google only. Link now to keep your points.<br><span class="ar">قريبًا الدخول هيبقى بجوجل بس. اربط حسابك دلوقتي عشان نقاطك ما تضيعش.</span></div><button class="gbtn mt" data-act="glink" type="button">Link my account with Google · اربط حسابك بجوجل</button>';
}
/* avatar as HTML string (matches components/Avatar markup; avm patched after mount) */
const AMC2: Record<string, string> = {};
export function avatarH(name: string, cls?: string, on?: boolean, img?: string, avm?: string | null) {
  const n = String(name || '?').trim();
  const ini = (Array.from(n.split(/\s+/).map((w) => Array.from(w)[0] || '').join('')).slice(0, 2).join('') || '?').toUpperCase();
  const h = (function (s: string) { let x = 0; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) % 360; return x; })(n);
  const hasM = !!(avm && AMC2[avm]);
  const inner = hasM ? avmHTML(AMC2[avm]) : (img ? (isVidU(img) ? avmHTML(img) : '<img class="avi" src="' + img + '" alt="">') : ini);
  return '<span class="av ' + (cls || '') + '"' + (avm ? ' data-avm="' + avm + '"' : '') + ' style="background:linear-gradient(135deg,hsl(' + h + ' 70% 55%),hsl(' + ((h + 45) % 360) + ' 70% 42%))"><span class="avw">' + inner + '</span>' + (on === undefined ? '' : '<span class="on' + (on ? '' : ' off') + '"></span>') + '</span>';
}
function isVidU(u: any) { const s = String(u || ''); return /^data:video\//.test(s) || (/^https?:/i.test(s) && /\.(mp4|webm)(\?|$)/i.test(s)); }
function avmHTML(url: string) { return isVidU(url) ? '<video class="avi" src="' + url + '" autoplay muted loop playsinline></video>' : '<img class="avi" src="' + url + '" alt="">'; }
function loadAvm(uid: string) {
  if (!uid || uid in AMC2) return;
  AMC2[uid] = '';
  DB.get('/pimg/' + uid + '/avatarM').then((v) => {
    AMC2[uid] = typeof v === 'string' ? v : '';
    if (AMC2[uid]) document.querySelectorAll('[data-avm="' + uid + '"] .avw').forEach((el) => { el.innerHTML = avmHTML(AMC2[uid]); });
  }).catch(() => {});
}

/* ---------- session infra (solo quiz) ---------- */
let LAST: any = null;
let setSessionFn: ((x: any) => void) | null = null;
function startSession(pool: Q[], mode: string, n: number, daily?: { date: string; ids: string[] }) {
  if (!pool.length) { toast('<div>مفيش أسئلة بالاختيارات دي. جرّب تغيّر الفلاتر.</div>', 3500); return; }
  try { RF.sessionSnaps = []; } catch (e) {}
  R2.run = daily || null;
  if (setSessionFn) setSessionFn({ pool, mode, n });
}
function sessionFinish(sum: any, results: any[], ctx: any) {
  LAST = { sum, results, bad: results.filter((r) => !r.ok && !r.retry).map((r) => BYID[r.q.id] || r.q) };
  try {
    const run = R2.run;
    if (run && sum.mode === 'exam') {
      const ids = results.map((r) => r.q.id);
      if (ids.length === run.ids.length && run.ids.every((i: string) => ids.includes(i))) {
        R2.run = null; R2.ensure();
        if (!S.dchal[run.date]) {
          const score = results.filter((r) => r.ok).length;
          S.dchal[run.date] = { s: score, t: sum.secs, ts: Date.now() };
          save(); R2.pushDaily(); R2.checkBadges();
          celebrate();
        }
      }
    }
  } catch (e) {}
  ctx.go('results');
}
function useSession(ctx: any) {
  const [sess, setSess] = useState<any>(null);
  useEffect(() => { setSessionFn = setSess; return () => { if ((setSessionFn as any) === setSess) setSessionFn = null; }; }, []);
  if (!sess) return null;
  return (
    <React.Suspense fallback={<div className="sk" style={{ height: 220, margin: 20 }} />}>
      <QuizRunner meta={ctx.meta} pool={sess.pool} all={ALL} mode={sess.mode} n={sess.n}
        onFinish={(sum, results) => { setSess(null); sessionFinish(sum, results, ctx); }}
        onExit={() => setSess(null)} />
    </React.Suspense>
  );
}

/* ---------- HTML shell with delegated events ---------- */
function morphKids(oldP: Node, newP: Node) {
  const tagged = (n: Node) => n.nodeType === 1 && (n as Element).hasAttribute('data-rfx');
  const oks = Array.from(oldP.childNodes).filter((n) => !tagged(n));
  const nks = Array.from(newP.childNodes);
  const sameKind = (a: Node, b: Node) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a as Element).tagName === (b as Element).tagName);
  if (oks.length !== nks.length || !oks.every((o, i) => sameKind(o, nks[i]))) {
    (oldP as Element).replaceChildren(...nks);
    return;
  }
  oks.forEach((o, i) => {
    const n = nks[i];
    if (o.nodeType === 3) { if (o.textContent !== n.textContent) o.textContent = n.textContent; return; }
    const oe = o as Element;
    if (/^(INPUT|TEXTAREA|SELECT|OPTION)$/.test(oe.tagName)) return;
    const ne = n as Element;
    oe.getAttributeNames().forEach((a) => { if (!ne.hasAttribute(a)) oe.removeAttribute(a); });
    ne.getAttributeNames().forEach((a) => { const v = ne.getAttribute(a); if (oe.getAttribute(a) !== v) oe.setAttribute(a, v as string); });
    morphKids(oe, ne);
  });
}
function morphHtml(root: HTMLElement, html: string) {
  const tpl = document.createElement('div');
  tpl.innerHTML = html;
  morphKids(root, tpl);
}
function HtmlShell({ ctx, html, bind, bump }: { ctx: any; html: string; bind?: (root: HTMLElement) => void; bump: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef<string | null>(null);
  const initObj = useRef<{ __html: string } | null>(null);
  const want = translateHtml(html, ctx.meta);
  if (initObj.current === null) initObj.current = { __html: want };
  useEffect(() => { setCurrentBump(bump); installProfileTools(ACT,ctx,bump); Object.assign(ACTREG,ACT); });
  useEffect(() => {
    const root = ref.current; if (!root) return;
    if (shown.current !== null && shown.current !== want) morphHtml(root, want);
    shown.current = want;
    root.querySelectorAll('[data-avm]').forEach((el) => loadAvm(el.getAttribute('data-avm')!));
    bindCvm(root);
    if (bind) bind(root);
    if (ALL.length) { injectExtras(ctx,bump,ctx.meta,ALL); }
  });
  function onClick(e: React.MouseEvent) {
    const t = e.target as HTMLElement;
    const sv = t.closest && t.closest('[data-rf-save]') as HTMLElement | null;
    if (sv) { RF.toggleSave(sv.getAttribute('data-rf-save')!); return; }
    const op = t.closest && t.closest('[data-rf-open]') as HTMLElement | null;
    if (op) { const q=BYID[op.dataset.rfOpen!] || FOUND[op.dataset.rfOpen!]; if(q)startSession([q],'review',1);return; }
    const ml = t.closest && t.closest('[data-mlall]') as HTMLElement | null;
    if (ml) { mlAllToggle(ml); return; }
    const av = t.closest && t.closest('[data-act]') as HTMLElement | null;
    if (av) { const fn = (ACT as any)[av.getAttribute('data-act')!]; if (fn) { fn(av, ctx, bump); } return; }
    const gv = t.closest && t.closest('[data-go]') as HTMLElement | null;
    if (gv) { ctx.go(gv.getAttribute('data-go'), gv.getAttribute('data-arg') || undefined); }
  }
  function onChange(e: React.ChangeEvent) {
    const t = e.target as HTMLElement;
    if (t.hasAttribute('data-plb')) {
      try { const k = t.getAttribute('data-plb')!.split(':'); PL.blockSet(k[0], k[1], (t as HTMLInputElement).value); } catch (err) {}
      return;
    }
    if (t.hasAttribute('data-pl')) {
      try { const f = PL.st.form; if (f) { f[t.getAttribute('data-pl')!] = (t as HTMLInputElement).value; if (t.hasAttribute('data-plre')) { f.chs = []; bump(); } } } catch (err) {}
      return;
    }
    if (t.hasAttribute('data-subsel') || t.hasAttribute('data-chsel')) return;
  }
  useEffect(() => {
    const root = ref.current; if (!root) return;
    const h = (e: Event) => {
      const t = e.target as HTMLElement;
      if (t.hasAttribute('data-subsel')) {
        S.sub = (t as HTMLSelectElement).value; S.ch = +subChaptersL(S.sub)[0];
        cfg.topics = new Set(chTopics()); saveCfg(); save();
        const cs = document.getElementById('chsel') as HTMLSelectElement | null;
        if (cs) cs.innerHTML = subChaptersL(S.sub).map((n) => '<option value="' + n + '"' + (+S.ch === +n ? ' selected' : '') + '>' + esc(chLabel(n)) + '</option>').join('');
        bump();
      } else if (t.hasAttribute('data-chsel')) {
        S.ch = +(t as HTMLSelectElement).value;
        cfg.topics = new Set(chTopics()); saveCfg(); save(); bump();
      }
    };
    root.addEventListener('change', h);
    const pf = (e: Event) => {
      const t = e.target as HTMLElement; if (!t || !t.hasAttribute) return;
      try {
        if (t.hasAttribute('data-plb')) { const k = t.getAttribute('data-plb')!.split(':'); PL.blockSet(k[0], k[1], (t as HTMLInputElement).value); return; }
        if (t.hasAttribute('data-pl')) { const f = PL.st.form; if (f) { f[t.getAttribute('data-pl')!] = (t as HTMLInputElement).value; if (t.hasAttribute('data-plre') && e.type === 'change') { f.chs = []; bump(); } } }
      } catch (err) {}
    };
    root.addEventListener('input', pf); root.addEventListener('change', pf);
    return () => { root.removeEventListener('change', h); root.removeEventListener('input', pf); root.removeEventListener('change', pf); };
  }, []);
  return <div ref={ref} onClick={onClick} onChange={onChange} dangerouslySetInnerHTML={initObj.current} />;
}
let MLLAST: any = null;
function mlAllToggle(b: HTMLElement) {
  const m = b.closest('.ml'); const r = m && m.querySelector('.ml-rest'); if (!r || !MLLAST) return;
  if ((b as any).dataset.open) { r.innerHTML = ''; delete (b as any).dataset.open; b.textContent = tr('Show all (' + MLLAST.ks.length + ')', 'عرض الكل (' + nfmt(MLLAST.ks.length) + ')'); }
  else { r.innerHTML = MLLAST.ks.slice(6).map((k: string) => mlRow(k, MLLAST.tp)).join(''); (b as any).dataset.open = '1'; b.textContent = tr('Show less', 'عرض أقل'); }
}

/* ---------- small template helpers ---------- */
function statCard(k: string, v: any, i: string, sub?: string) { return '<div class="card stat"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="sm-row" style="margin:2px 0 0;font-weight:500;color:var(--muted)">' + (sub || '') + '</div><span class="i">' + icH(i) + '</span></div>'; }
function mastCard(k: string) { const m = topicMastery(k), a = topicAcc(k), n = ALL.filter((q) => q.tp === k).length; return '<button class="mast" data-act="subj" data-k="' + k + '"><div class="row sb"><b>' + T(k).ic + ' ' + T(k).en + '</b><b>' + m + '%</b></div><div class="a ar ar-opt">' + T(k).ar + '</div><div class="bar mt"><i style="width:' + m + '%"></i></div><div class="a" style="margin-top:6px">' + n + ' questions' + (a === null ? '' : ' · ' + a + '% accuracy') + '</div></button>'; }
const CH_GAP = 150;
function lbRows(list: any[], meUid: string, key: string, ch?: boolean) {
  const mi = list.findIndex((x) => x.uid === meUid);
  return list.map((p, i) => '<div class="lrow' + (p.uid === meUid ? ' me' : '') + (i === 0 ? ' top' : '') + '" data-act="pv" data-u="' + esc(p.uid) + '" title="' + esc(tr('View profile', 'عرض البروفايل')) + '"><span class="rank r' + (i < 3 ? i + 1 : '') + '">' + (i + 1) + '</span>' + avatarH(cleanName(p.name), '', p.on === undefined ? undefined : !!p.on, p.av, p.avm ? p.uid : null) + '<div class="n">' + esc(cleanName(p.name)) + (i === 0 ? icH('crown', 'crown') : '') + (p.uid === meUid ? ' <span class="tag">You</span>' : '') + '<small>Level ' + (p.lvl || lvlOf(p[key] || 0)) + '</small></div><div class="p">' + (p[key] || 0) + '<small>pts</small></div>' + (ch && mi > 0 && i === mi - 1 && p.on && (p.pts || 0) - (list[mi].pts || 0) <= CH_GAP ? '<button class="btn sm" data-act="chal" data-u="' + esc(p.uid) + '" data-n="' + esc(p.name) + '">⚔ Challenge</button>' : '') + '</div>').join('');
}

/* ---- profile background inside leaderboard rows (subtle, blended) ---- */
const CVM: Record<string, string> = {};
function cvOk(u: any) { return typeof u === 'string' && u.length < 9000 && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(u); }
function cvVar(p: any) { return cvOk(p.cvt) ? ';--cv:url(' + p.cvt + ')' : ''; }
function cvAttr(p: any) { return (cvOk(p.cvt) || p.cvm) ? ' class="hascv"' : ''; }
function cvVid(p: any) { return p.cvm ? '<video class="cvv" data-cvm="' + esc(p.uid) + '" muted loop playsinline preload="none"></video>' : ''; }
function cvStill() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as any).connection?.saveData; } catch (e) { return false; } }
function cvPlay(v: HTMLVideoElement, on: boolean) {
  const uid = v.getAttribute('data-cvm')!;
  if (!on) { try { v.pause(); } catch (e) {} return; }
  if (cvStill()) { v.remove(); return; }
  const go = () => { const src = CVM[uid]; if (!src) return; if (v.getAttribute('src') !== src) v.src = src; v.play().catch(() => {}); };
  if (uid in CVM) { go(); return; }
  CVM[uid] = '';
  DB.get('/pimg/' + uid + '/coverM').then((x) => { CVM[uid] = (typeof x === 'string' && isVidU(x)) ? x : ''; document.querySelectorAll('video[data-cvm="' + uid + '"]').forEach((el: any) => { if (CVM[uid]) { el.src = CVM[uid]; el.play().catch(() => {}); } else el.remove(); }); }).catch(() => {});
}
let CVIO2: IntersectionObserver | null = null;
function bindCvm(root: HTMLElement) {
  const vs = root.querySelectorAll('video[data-cvm]'); if (!vs.length) return;
  if (!CVIO2 && 'IntersectionObserver' in window) CVIO2 = new IntersectionObserver((es) => es.forEach((e) => cvPlay(e.target as HTMLVideoElement, e.isIntersecting && !document.hidden)), { threshold: 0.2 });
  vs.forEach((v) => { if (CVIO2) CVIO2.observe(v); else cvPlay(v as HTMLVideoElement, true); });
}
function lbV(n: number, list: any[], meUid: string, wk: boolean) {
  const mx = Math.max(1, ...list.map((p) => p.pts || 0));
  const av = (p: any, sz?: string) => '<span class="lbav ' + (sz || '') + '">' + avatarH(p.name, '', p.on === undefined ? undefined : !!p.on, p.av, p.avm ? p.uid : null) + '</span>';
  const nm = (p: any) => esc(p.name) + (p.uid === meUid ? ' <span class="tag">You</span>' : '');
  const go = (p: any) => ' data-act="pv" data-u="' + esc(p.uid) + '"';
  const mi = list.findIndex((x) => x.uid === meUid);
  const me = mi >= 0 ? list[mi] : null;
  const medal = ['🥇', '🥈', '🥉'];
  if (n === 1) {
    const o = [1, 0, 2].filter((i) => list[i]);
    const pod = '<div class="lb1-pod">' + o.map((i) => { const p = list[i]; return '<div class="lb1-col c' + (i + 1) + (p.uid === meUid ? ' me' : '') + '"' + go(p) + '>' + (i === 0 ? '<i class="lb1-crown">' + icH('crown', 'crown') + '</i>' : '') + av(p, i === 0 ? 'xl' : 'lg') + '<b>' + nm(p) + '</b><em>' + (p.pts || 0) + ' pts</em><div class="lb1-bar"><span>' + (i + 1) + '</span></div></div>'; }).join('') + '</div>';
    const rest = list.slice(3).map((p, k) => '<div class="lb1-row' + (p.uid === meUid ? ' me' : '') + '"' + go(p) + '><span class="rk">' + (k + 4) + '</span>' + av(p) + '<b>' + nm(p) + '</b><em>' + (p.pts || 0) + '</em></div>').join('');
    return '<div class="lbv lbv1">' + pod + '<div class="lb1-list">' + rest + '</div></div>';
  }
  if (n === 2) {
    const hero = me ? '<div class="lb2-me"><div class="rk">#' + (mi + 1) + '</div><div class="tx"><small>' + tr('Your rank', 'ترتيبك') + '</small><b>' + (me.pts || 0) + ' <span>pts</span></b>' + (mi > 0 ? '<i>' + ((list[mi - 1].pts || 0) - (me.pts || 0)) + ' ' + tr('pts to reach #' + mi, 'نقطة للوصول للمركز ' + mi) + '</i>' : '<i>' + tr('You are leading', 'انت في الصدارة') + '</i>') + '</div>' + av(me, 'lg') + '</div>' : '';
    const rows = list.map((p, i) => '<div class="lb2-row' + (p.uid === meUid ? ' me' : '') + '"' + go(p) + '><span class="rk">' + (i + 1) + '</span>' + av(p) + '<div class="m"><b>' + nm(p) + '</b><div class="tr"><i style="width:' + Math.max(6, Math.round(((p.pts || 0) / mx) * 100)) + '%"></i></div></div><em>' + (p.pts || 0) + '</em></div>').join('');
    return '<div class="lbv lbv2">' + hero + '<div class="lb2-list">' + rows + '</div></div>';
  }
  if (n === 3) {
    const t = list[0];
    const spot = t ? '<div class="lb3-spot"' + go(t) + '><div class="gl"></div><i class="lb3-tag">👑 ' + tr('Champion', 'البطل') + '</i>' + av(t, 'xl') + '<b>' + nm(t) + '</b><div class="pp">' + (t.pts || 0) + '<small>pts</small></div></div>' : '';
    const two = [1, 2].filter((i) => list[i]).map((i) => { const p = list[i]; return '<div class="lb3-mini' + (p.uid === meUid ? ' me' : '') + '"' + go(p) + '><span class="md">' + medal[i] + '</span>' + av(p, 'lg') + '<b>' + nm(p) + '</b><em>' + (p.pts || 0) + ' pts</em></div>'; }).join('');
    const rest = list.slice(3).map((p, k) => '<div class="lb3-row' + (p.uid === meUid ? ' me' : '') + '"' + go(p) + '><span class="rk">' + (k + 4) + '</span>' + av(p) + '<b>' + nm(p) + '</b><em>' + (p.pts || 0) + '</em></div>').join('');
    return '<div class="lbv lbv3">' + spot + '<div class="lb3-two">' + two + '</div><div class="lb3-rest">' + rest + '</div></div>';
  }
  const rows = list.map((p, i) => '<div class="lb4-row' + (p.uid === meUid ? ' me' : '') + (i === 0 ? ' top' : '') + '"' + go(p) + '><span class="rk">' + (i < 3 ? medal[i] : i + 1) + '</span><div class="trk"><i' + cvAttr(p) + ' style="width:' + Math.max(64, Math.round(((p.pts || 0) / mx) * 100)) + '%' + cvVar(p) + '"><b>' + nm(p) + '</b><span class="end">' + av(p) + '</span>' + cvVid(p) + '</i></div><em>' + (p.pts || 0) + '</em></div>' + (!wk && mi > 0 && i === mi - 1 && p.on && (p.pts || 0) - (list[mi].pts || 0) <= CH_GAP ? '<div class="lb4-ch"><button class="btn sm" data-act="chal" data-u="' + esc(p.uid) + '" data-n="' + esc(p.name) + '">⚔ Challenge</button></div>' : '')).join('');
  return '<div class="lbv lbv4"><div class="lb4-head"><span>' + tr('The race', 'السباق') + '</span><span>' + (wk ? tr('This week', 'الأسبوع') : tr('All-time', 'كل الوقت')) + '</span></div>' + rows + '</div>';
}
async function loadBoardRaw(weekly: boolean) {
  const o = (await DB.get('/players')) || {};
  let l = Object.keys(o).map((k) => Object.assign({ uid: k }, o[k])).filter((p: any) => (p.year || 'y5') === curYear());
  const mx = Math.max(0, ...l.map((p: any) => Number(p.seen) || 0));
  l.forEach((p: any) => { p.on = p.uid === S.uid || (mx - (Number(p.seen) || 0) < 45000 && (Number(p.seen) || 0) > 0); });
  if (weekly) { const wk = weekKey(); l = l.map((p: any) => Object.assign(p, { v: p.wk === wk ? Number(p.wp) || 0 : 0 })); } else l.forEach((p: any) => (p.v = p.pts || 0));
  l.sort((a: any, b: any) => (b.v - a.v) || (a.uid === S.uid ? -1 : b.uid === S.uid ? 1 : (Number(b.upd) || 0) - (Number(a.upd) || 0)));
  return l.slice(0, 10).map((p: any) => Object.assign(p, { pts: p.v }));
}
export async function rankOf(uid: string) {
  const ck = 'rhqb_rk_' + curYear() + '_' + uid;
  try {
    const o: any = (await DB.get('/players')) || {};
    const l = Object.keys(o).map((k) => Object.assign({ uid: k }, o[k])).filter((x: any) => (x.year || 'y5') === curYear());
    l.sort((a: any, b: any) => (Number(b.pts) || 0) - (Number(a.pts) || 0));
    const i = l.findIndex((x: any) => x.uid === uid);
    if (i < 0 || !l.length) return null;
    const res = { r: i + 1, n: l.length };
    try { localStorage.setItem(ck, JSON.stringify(res)); } catch (e) {}
    return res;
  } catch (e) {
    try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); return c && c.r ? c : null; } catch (e2) { return null; }
  }
}
export async function loadBoard(weekly: boolean) {
  const ck = 'rhqb_lb_' + (weekly ? 'w' : 'a') + curYear();
  try { const r = await loadBoardRaw(weekly); try { localStorage.setItem(ck, JSON.stringify(r)); } catch (e) {} return r; }
  catch (e) { let c: any = null; try { c = JSON.parse(localStorage.getItem(ck) || 'null'); } catch (e2) {} if (c && c.length) return c; throw e; }
}
function mlRow(k: string, tp: any) { return '<div class="ml-r" style="margin-bottom:12px"><div class="sm-row"><span>' + T(k).ic + ' ' + esc((T(k) as any)[L()]) + '</span><span>' + nfmt(tp[k]) + '%</span></div><div class="bar ok"><i style="width:' + tp[k] + '%"></i></div></div>'; }
function masteryList(tp: any) {
  if (!tp) return '<div class="empty">' + tr('Loading mastery…', 'بيتحمّل الإتقان…') + '</div>';
  const ks = Object.keys(tp).filter((k) => METAR!.TOPICS[k] && tp[k] > 0).sort((a, b) => tp[b] - tp[a]);
  if (!ks.length) return '<div class="empty">' + tr('No data yet', 'لسه مفيش بيانات') + '</div>';
  const LIM = 6; MLLAST = { ks, tp };
  return '<div class="ml">' + ks.slice(0, LIM).map((k) => mlRow(k, tp)).join('') + '<div class="ml-rest"></div>' + (ks.length > LIM ? '<button type="button" class="btn ghost ml-btn" data-mlall="1">' + tr('Show all (' + ks.length + ')', 'عرض الكل (' + nfmt(ks.length) + ')') + '</button>' : '') + '</div>';
}
function sessList(sess: any[]) {
  if (!sess || !sess.length) return '<div class="empty">' + tr('No sessions yet', 'لسه ما بدأتش أي جلسة') + '</div>';
  return sess.map((s) => {
    const when = s.d !== undefined ? s.d : s.date;
    const d = new Date(Number(when) || 0);
    const day = isNaN(d.getTime()) || !when ? '' : d.toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString(L() === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    const subs = Object.keys((s && s.per) || {}).map((k) => { const t: any = SUBJECTS()[k] || METAR?.TOPICS?.[k]; return t ? (L() === 'ar' ? (t.ar || t.en) : t.en) : ''; }).filter(Boolean).slice(0, 2).join(' · ');
    const acc = s.a !== undefined ? s.a : s.acc;
    return '<div class="li"><div class="t"><b>' + (s.m === 'x' || s.mode === 'exam' ? tr('Exam', 'امتحان') : tr('Review', 'مراجعة')) + ' · ' + nfmt(acc) + '%</b><span>' + (day ? day + ' · ' : '') + (subs ? esc(subs) + ' · ' : '') + nfmt(s.c) + '/' + nfmt(s.n) + '</span></div></div>';
  }).join('');
}
function weekBarsC(counts: number[]) {
  const mx = Math.max(1, ...counts);
  return '<div class="wbars">' + counts.map((a, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return '<div class="wb"><div class="wbar" style="height:' + Math.max(4, (a / mx) * 110) + 'px"></div><div class="note">' + d.toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en', { weekday: 'short' }) + '<br><b>' + nfmt(a) + '</b></div></div>'; }).join('') + '</div>';
}
function ringCls(on: boolean) { return on ? 'ring-on' : 'ring-off'; }
function pfStat(label: string, val: any, icon: string, sub?: string) { return '<div class="card stat"><div class="k">' + label + '</div><div class="v">' + val + '</div>' + (sub ? '<div class="sm-row" style="margin:2px 0 0;font-weight:500;color:var(--muted)">' + sub + '</div>' : '') + '<span class="si">' + icH(icon) + '</span></div>'; }
let PF4TAB = 'ov';
function pf4Ring(pct: number, size: number, stroke: number, color: string) {
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - p / 100);
  const gid = 'pf4g' + color.replace(/[^a-z0-9]/gi, '');
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + color + '"/><stop offset="1" stop-color="' + color + '" stop-opacity=".55"/></linearGradient></defs>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="' + color + '" fill-opacity=".07"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(148,163,210,.22)" stroke-width="' + stroke + '"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')" style="filter:drop-shadow(0 0 6px ' + color + '66)"/></svg>';
}
function pf4Circle(val: string, label: string, pct: number, color: string) {
  return '<div class="pf4-c"><div class="pf4-ring">' + pf4Ring(pct, 80, 8, color) + '<b>' + val + '</b></div><span>' + label + '</span></div>';
}
function pf4Sess(sess: any[]) {
  if (!sess || !sess.length) return '<div class="empty">' + tr('No sessions yet', 'لسه ما بدأتش أي جلسة') + '</div>';
  return '<div class="pf4-tl">' + sess.map((s) => {
    const when = s.d !== undefined ? s.d : s.date;
    const d = new Date(Number(when) || 0);
    const day = isNaN(d.getTime()) || !when ? '' : d.toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(L() === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    const subs = Object.keys((s && s.per) || {}).map((k) => { const t: any = SUBJECTS()[k] || METAR?.TOPICS?.[k]; return t ? (L() === 'ar' ? (t.ar || t.en) : t.en) : ''; }).filter(Boolean).slice(0, 2).join(' · ');
    const acc = s.a !== undefined ? s.a : s.acc;
    return '<div class="pf4-it"><div class="p"><i></i><u></u></div><div class="tx"><b>' + (s.m === 'x' || s.mode === 'exam' ? tr('Exam', 'امتحان') : tr('Review', 'مراجعة')) + (subs ? ' · ' + esc(subs) : '') + '</b><span>' + (day ? day + ' · ' : '') + nfmt(s.c) + '/' + nfmt(s.n) + '</span></div><span class="g">' + nfmt(acc) + '%</span></div>';
  }).join('') + '</div>';
}
function profileView(P: any, I: any, opts: any) {
  const own = !!opts.own, yo = YEARS.find((x) => x.k === (P.year || 'y5')) || YEARS[4];
  const cm = I && I.coverM, isCv = !!cm && isVidU(cm);
  const cover = (cm && !isCv) ? 'background-image:url(' + cm + ')' : (I && I.cover ? 'background-image:url(' + I.cover + ')' : '');
  const cvid = isCv ? '<video class="pf4-cv" src="' + cm + '" autoplay muted loop playsinline></video>' : '';
  const acc = P.ans ? Math.round((100 * P.cor) / P.ans) : 0;
  const tab = PF4TAB;
  const tabBtn = (k: string, label: string) => '<button type="button" data-act="pftab" data-k="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + label + '</button>';
  const body =
    tab === 'act' ? '<div class="card pf4-card"><h3>' + tr('Mastery by topic', 'الإتقان حسب الموضوع') + '</h3><div class="mt">' + masteryList(P.tp || {}) + '</div></div>'
      : tab === 'ses' ? '<div class="card pf4-card"><h3>' + tr('Recent sessions', 'آخر الجلسات') + '</h3>' + pf4Sess(P.sess) + '</div>'
        : '<div class="card pf4-card"><div class="pf4-tiles">' +
          '<div class="pf4-tile"><b>' + nfmt(P.pts || 0) + '</b><span>' + tr('Points', 'النقاط') + '</span></div>' +
          '<div class="pf4-tile"><b>' + fmtDur(P.secs) + '</b><span>' + tr('Study time', 'وقت المذاكرة') + '</span></div>' +
          '<div class="pf4-tile"><b>' + nfmt(P.ans || 0) + '</b><span>' + tr('Questions answered', 'أسئلة محلولة') + '</span></div>' +
          '<div class="pf4-tile"><b>' + (P.mis == null ? '—' : nfmt(P.mis)) + '</b><span>' + tr('Mistakes to review', 'أسئلة للمراجعة') + '</span></div>' +
          '</div></div>' +
          '<div class="card pf4-card"><h3>' + tr('Weekly activity', 'النشاط الأسبوعي') + '</h3>' + weekBarsC(P.wk || [0, 0, 0, 0, 0, 0, 0]) + '</div>';
  return '<div class="fade pf4">' +
    '<div class="pf4-hero' + (cover || cvid ? ' has' : '') + '" style="' + cover + '">' + cvid +
    '<div class="pf4-tools">' + (own ? '' : '<button class="icon-btn glass" data-go="board" aria-label="back" title="' + esc(tr('Back', 'رجوع')) + '">' + icH(L() === 'ar' ? 'arrR' : 'arrL') + '</button>') + '<span class="sp"></span>' +
    (own && isAdminL() ? '<button class="icon-btn glass" data-act="pmedia" data-k="cover" title="' + esc(tr('Live background (admins)', 'باكجراوند متحرك (للمشرفين)')) + '">' + icH('film') + '</button>' : '') +
    (own ? '<button class="icon-btn glass" data-act="pimg" data-k="cover" title="' + esc(tr('Change background', 'تغيير الخلفية')) + '">' + icH('image') + '</button><button class="icon-btn glass" data-act="pshare" title="' + esc(tr('Share profile', 'مشاركة البروفايل')) + '">' + icH('share') + '</button><button class="icon-btn glass" data-go="settings" title="' + esc(tr('Settings', 'الإعدادات')) + '">' + icH('gear') + '</button>' : '') +
    '</div></div>' +
    '<div class="pf4-body">' +
    '<div class="pf4-who"><div class="pf4-avwrap"><div class="pf-av ' + ringCls(opts.online) + '">' + avatarH(P.name || '?', 'xl', undefined, I && (I.avatarM || I.avatar)) +
    (own ? '<button class="pf-cam" data-act="pimg" data-k="avatar" title="' + esc(tr('Change photo', 'تغيير الصورة')) + '">' + icH('camera', 'sm') + '</button>' : '') +
    (own && isAdminL() ? '<button class="pf-cam pf-cam-m" data-act="pmedia" data-k="avatar" title="' + esc(tr('Live photo (admins)', 'صورة متحركة (للمشرفين)')) + '">' + icH('film', 'sm') + '</button>' : '') +
    '</div></div>' +
    '<h1>' + esc(P.name || 'Player') + '</h1><div class="pf4-sub">' + esc(tr(yo.en, yo.ar)) + '</div>' +
    '<div class="pf4-chips"><span class="chip on">' + tr('Level', 'المستوى') + ' ' + nfmt(P.lvl) + '</span>' + (opts.rank ? '<span class="chip' + (opts.rank.r === 1 ? ' gold' : '') + '">' + icH('trophy', 'sm') + ' ' + tr('Rank', 'المركز') + ' ' + nfmt(opts.rank.r) + ' ' + tr('of', 'من') + ' ' + nfmt(opts.rank.n) + '</span>' : (opts.rankPending ? '<span class="chip pfp-load" title="' + esc(tr('Working out your rank…', 'بيتحسب مركزك…')) + '"><i class="pf4-spin"></i></span>' : '')) + '<span class="chip ' + (opts.online ? 'okc' : '') + '">' + (opts.online ? tr('Online', 'متصل') : tr('Offline', 'غير متصل')) + '</span></div></div>' +
    '<div class="pf4-glass"><div class="pf4-circles">' +
    pf4Circle(P.ans ? nfmt(acc) + '%' : '—', tr('Accuracy', 'الدقة'), acc, '#4b86ff') +
    pf4Circle(P.mast == null ? '—' : nfmt(P.mast) + '%', tr('Mastery', 'الإتقان'), P.mast || 0, '#38bdf8') +
    pf4Circle(nfmt(P.streak || 0), tr('Day streak', 'السلسلة'), Math.min(100, ((P.streak || 0) / 7) * 100), '#22c55e') +
    '</div><div class="pf4-tabs">' + tabBtn('ov', tr('Overview', 'نظرة عامة')) + tabBtn('act', tr('Activity', 'النشاط')) + tabBtn('ses', tr('Sessions', 'الجلسات')) + '</div></div>' +
    body +
    (own ? '<div class="card mt2"><h3>' + tr('Edit profile', 'تعديل البروفايل') + '</h3>'
      + '<label class="f mt">' + tr('Display name', 'الاسم المعروض') + '</label><input type="text" id="pname" maxlength="20" value="' + esc(S.name) + '"><div class="li mt"><div class="t"><b>' + tr('Let classmates view my profile', 'اسمح لزمايلي بمشاهدة بروفايلي') + '</b><span>' + tr('Only students in your academic year can open it from your link or the leaderboard.', 'بس طلاب نفس سنتك الدراسية يقدروا يفتحوه من اللينك أو من المتصدرين.') + '</span></div><button class="toggle' + (S.pshare !== false ? ' on' : '') + '" data-act="pshtog" aria-label="share"></button></div><div class="row wrap mt"><button class="btn ghost sm" data-act="pimgdel" data-k="avatar">' + tr('Remove photo', 'حذف الصورة') + '</button><button class="btn ghost sm" data-act="pimgdel" data-k="cover">' + tr('Remove background', 'حذف الخلفية') + '</button></div></div>' : '') +
    '</div></div>';
}

/* ================= ACT map ================= */
const ACT: Record<string, (el: HTMLElement, ctx: any, bump: () => void) => any> = {};
ACT.subj = (el, ctx) => { cfg.topics = new Set([el.dataset.k!]); cfg.types = new Set(Object.keys(TYPES())); saveCfg(); ctx.go('study'); };
ACT.tp = (el, ctx, bump) => { const k = el.dataset.k!; cfg.topics.has(k) ? cfg.topics.delete(k) : cfg.topics.add(k); saveCfg(); bump(); };
ACT.ty = (el, ctx, bump) => { const k = el.dataset.k!; cfg.types.has(k) ? cfg.types.delete(k) : cfg.types.add(k); saveCfg(); bump(); };
ACT.md = (el, ctx, bump) => { cfg.mode = el.dataset.k!; saveCfg(); bump(); };
ACT.go = () => { const p = poolNow(); saveCfg(); startSession(p, cfg.mode, Math.min(cfg.n, p.length)); };
ACT.qmis = () => { const m = mistakes(); if (!m.length) { toast('<div>مفيش أخطاء محفوظة 🎉</div>', 2500); return; } startSession(m, 'review', Math.min(20, m.length)); };
ACT.qexam = () => { cfg.mode = 'exam'; startSession(chPool(), 'exam', 20); };
ACT.rmis = () => { const m = LAST && LAST.bad.length ? LAST.bad : mistakes(); if (!m.length) { toast('<div>مفيش أخطاء 🎉</div>', 2500); return; } startSession(m, 'review', m.length); };
ACT.rretry = () => { const p = poolNow(); startSession(p, cfg.mode, Math.min(cfg.n, p.length)); };
ACT.yearchg = (el, ctx) => { if (!yearLocked()) ctx.modal(mwrap(ctx, yearModalHtml())); };
ACT.ypick = (el, ctx) => { if (yearLocked()) return; ctx.modal(''); setYear(el.dataset.k!); toast('Saved. Welcome! · تم الحفظ، أهلاً بيك', 2500); };
function yearModalHtml() {
  return '<div class="auth-panel gate-page"><div class="gate-head"><h2 class="auth-title">Which academic year are you in? 🎓</h2><p class="auth-description"><span class="ar">اختار سنتك الدراسية. لو غيّرتها، نقاطك وتقدمك بيفضلوا زي ما هما.</span></p></div><svg class="ecg" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true"><path class="ecg-base" d="M0 20 H118 l6-12 8 22 7-16 5 6 H300" fill="none" stroke="#3d7bff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path class="ecg-pulse" d="M0 20 H118 l6-12 8 22 7-16 5 6 H300" fill="none" stroke="#3d7bff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="yeargrid">' + YEARS.map((y, i) => '<button data-act="ypick" data-k="' + y.k + '"><b class="ybadge">' + (i + 1) + '</b>' + y.en + '<small class="ar" data-i18n="1">' + y.ar + '</small></button>').join('') + '</div></div>';
}
ACT.mclose = (el, ctx) => ctx.modal('');
ACT.pv = (el, ctx) => { if (el.dataset.u === S.uid) ctx.go('profile'); else ctx.go('pview', el.dataset.u); };
ACT.pftab = (el, ctx, bump) => { PF4TAB = el.dataset.k || 'ov'; bump(); };
ACT.pshare = async () => {
  const link = location.href.split('#')[0] + '#p=' + S.uid;
  const txt = tr('My RAFIQ profile: ', 'بروفايلي على رفيق: ') + link;
  try { if (navigator.share) { await navigator.share({ title: 'RAFIQ', text: txt, url: link }); return; } } catch (e: any) { if (e && e.name === 'AbortError') return; }
  copyText(link); toast(tr('Profile link copied. Only classmates in your year can open it.', 'اتنسخ لينك البروفايل. بس زمايلك في نفس السنة يقدروا يفتحوه.'), 3500);
};
ACT.pshtog = (el, ctx, bump) => { S.pshare = S.pshare === false; save(); pushProfile(); bump(); };
ACT.pimgdel = (el, ctx, bump) => { const k = el.dataset.k!; S[k] = ''; save(true); pushImages(); bump(); };
ACT.lang = () => { S.lang = L() === 'ar' ? 'en' : 'ar'; save(true); location.reload(); };
ACT.setlang = (el) => { if (el.dataset.k === L()) return; ACT.lang(el, null, () => {}); };
ACT.th = (el, ctx, bump) => { S.theme = S.theme === 'light' ? 'dark' : 'light'; save(); applyTheme(); bump(); };
ACT.ar = (el, ctx, bump) => { S.ar = !S.ar; save(); applyTheme(); bump(); };
ACT.du = (el, ctx, bump) => { S.duas = !S.duas; save(); bump(); };
ACT.reset = (el, ctx, bump) => {
  if (confirm('مسح كل التقدم؟ مش هينفع ترجعه.')) {
    const keep = { name: S.name, uid: S.uid, db: S.db, theme: S.theme, accountKey: S.accountKey, glinked: S.glinked, gauth: S.gauth, year: S.year, yearAt: S.yearAt };
    replaceS(Object.assign(defState(), keep)); S.resetAt = Date.now(); save();
    if (DB.ok() && S.accountKey && S.uid) { DB.patch('/players/' + S.uid, { pts: 0, ans: 0, cor: 0, lvl: lvlOf(0), wp: 0, upd: { '.sv': 'timestamp' } }).catch(() => {}); pushNow(); }
    bump();
  }
};
ACT.msgsend = async () => {
  const x = document.getElementById('msgtxt') as HTMLTextAreaElement | null;
  const v = String((x && x.value) || '').trim();
  if (v.length < 3) { toast('<div>' + tr('Write your message first', 'اكتب رسالتك الأول') + '</div>', 2500); return; }
  if (!DB.ok() || !S.uid) { toast('<div>' + tr('Sign in first', 'سجّل دخولك الأول') + '</div>', 3000); return; }
  let l = 0; try { l = +localStorage.getItem('rhq_msgts') || 0; } catch (e) {}
  if (Date.now() - l < 60000) { toast('<div>' + tr('Wait a minute before sending another message', 'استنى دقيقة قبل ما تبعت رسالة تانية') + '</div>', 3000); return; }
  const mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const mo: any = { t: v.slice(0, 600), ts: Date.now() };
  mo.u = S.uid; mo.n = S.name || ''; mo.y = S.year || '';
  try {
    await DB.put('/msgs/' + mid, mo);
    try { localStorage.setItem('rhq_msgts', String(Date.now())); } catch (e) {}
    if (x) x.value = '';
    toast('<div>' + tr('Sent to the admins', 'وصلت للمشرفين') + '</div>', 3000);
  } catch (e) { toast('<div>' + tr('Could not send, try again later', 'مقدرناش نبعت، جرّب تاني بعد شوية') + '</div>', 4000); }
};
ACT.pushOn = () => {
  const w = window as any;
  w.OneSignalDeferred = w.OneSignalDeferred || [];
  w.OneSignalDeferred.push(async (OS: any) => {
    try {
      if (OS.Notifications && OS.Notifications.requestPermission) await OS.Notifications.requestPermission();
      else await OS.Slidedown.promptPush();
      try { if (S.uid && OS.login) await OS.login(S.uid); } catch (e) {}
      toast('<div>' + tr('Notifications enabled on this device', 'الإشعارات اتفعلت على الجهاز ده') + '</div>', 3000);
    } catch (e) { toast('<div>' + tr('Could not enable notifications here', 'مقدرناش نفعّل الإشعارات هنا') + '</div>', 3000); }
  });
};
ACT.glink = (el,ctx)=>{ctx.modal(mwrap(ctx,'<div class="auth-panel"><h2>'+tr('Link with Google','اربط بجوجل')+'</h2><p>'+tr('Confirm your current password, then choose your Google account.','أكد كلمة المرور الحالية وبعدها اختار حساب جوجل.')+'</p><input type="password" id="gpPass" autocomplete="current-password"><button class="btn mt" data-act="glinkgo">'+tr('Continue','متابعة')+'</button><button class="btn ghost" data-act="mclose">'+tr('Cancel','إلغاء')+'</button></div>'));};
ACT.glinkgo = async (el,ctx,bump)=>{
 const pass=(document.getElementById('gpPass') as HTMLInputElement)?.value||'';
 if(!pass)return; (el as HTMLButtonElement).disabled=true;
 try{
 const proof=await passwordDigest(pass);const r=await signInWithGoogle();const uid=r.user.uid;const gEmail=r.user.email||'';
 const rec=await DB.get('/google/'+uid);if(rec?.accountKey&&rec.accountKey!==S.accountKey)throw new Error(tr('This Google account is linked to another account','حساب جوجل ده مربوط بحساب تاني'));
 if(rec?.accountKey!==S.accountKey){let acc:any=null,readable=true;try{acc=await DB.get('/accounts/'+S.accountKey)}catch(e){readable=false}
 if(readable){if(!acc||acc.passHash!==proof)throw new Error(tr('Wrong password','كلمة المرور غلط'));if(acc.google&&acc.google!==uid)throw new Error(tr('Already linked to another Google account','مربوط بحساب جوجل تاني'));}
 await DB.patch('',{['google/'+uid]:{accountKey:S.accountKey,t:Date.now(),proof,email:gEmail},['accounts/'+S.accountKey+'/google']:uid});
 await DB.req('DELETE','/google/'+uid+'/proof').catch(()=>{});}
 S.glinked=true;S.gauth=true;save(true);ctx.modal('');await syncNow();bump();toast(tr('Linked','تم الربط'),2500);
 }catch(e:any){toast(esc(e.message||'Failed'),4500);(el as HTMLButtonElement).disabled=false;}
};
ACT.r2SrsStart = () => { const qs = R2.dueList(BYID).slice(0, 20).map((x: any) => x.q); if (!qs.length) { toast('<div>' + tr('Nothing due now', 'مفيش مراجعة مستحقة دلوقتي') + '</div>', 2500); return; } startSession(qs, 'review', qs.length); };
ACT.r2Prac = (el, ctx) => {
  const n = el.dataset.ch!, c = CHAPTERS()[n]; if (!c) return;
  S.ch = +n; S.sub = c.sub;
  cfg.topics = new Set((c.topics || []).filter((k: string) => ALL.some((q) => q.tp === k)));
  cfg.types = new Set(Object.keys(TYPES()));
  saveCfg(); ctx.go('study');
};
ACT.r2Daily = async () => {
  R2.ensure(); const d = R2.today();
  if (S.dchal[d]) { toast('<div>' + tr("You already did today's challenge", 'إنت خلصت تحدي النهارده') + '</div>', 2500); return; }
  const qs = await R2.dailyQs(d);
  if (qs.length < 5) return;
  startSession(qs, 'exam', 5, { date: d, ids: qs.map((q: Q) => q.id) });
};
ACT.r2Share = (el) => {
  const b = R2.BADGES.find((x: any) => x.id === el.dataset.b); if (!b) return;
  const txt = b.em + ' ' + tr('I earned the "' + b.en + '" badge on Rafiq!', 'خدت شارة "' + b.ar + '" على منصة رفيق!') + '\nhttps://rafiq-nursing.com/';
  if ((navigator as any).share) { (navigator as any).share({ text: txt }).catch(() => {}); }
  else if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(() => toast('<div>' + tr('Copied, paste it anywhere', 'اتنسخ، الصقه في أي مكان') + '</div>', 2500)).catch(() => {}); }
};
ACT.rfSavedStart = () => { const qs = rfSavedList().filter((x) => x.q).map((x) => x.q); if (!qs.length) { toast(tr('No saved questions available', 'مفيش أسئلة محفوظة متاحة'), 2500); return; } startSession(qs, 'review', qs.length); };
ACT.rfSavedOpen = async (el) => {
  let q = BYID[el.dataset.q!] || null;
  if (!q) { try { q = await findQuestionById(el.dataset.q!); } catch (e) { q = null; } }
  if (!q) { toast(tr('This question is no longer available', 'السؤال ده مبقاش متاح'), 2500); return; }
  startSession([q], 'review', 1);
};
ACT.rfShareResult = (el, ctx) => openShare(ctx);
ACT.rfExportErr = (el, ctx) => { exportSelection=null; showExportMenu(ctx); };
ACT.rfExportProfile = (el,ctx)=>{RF.ensureState();const sub=(document.getElementById('rfExpSub') as HTMLSelectElement)?.value||'all';const ch=(document.getElementById('rfExpCh') as HTMLSelectElement)?.value||'all';exportSelection=S.errSnaps.filter((s:any)=>(sub==='all'||s.sub===sub)&&(ch==='all'||String(s.ch)===ch));showExportMenu(ctx);};
ACT.rfExpPrint = (el, ctx) => { ctx.modal(''); openPrint(); };
ACT.rfExpDl = () => downloadErrHTML();
ACT.rfExpShare = async (el, ctx) => {
  const snaps = rfSessionSnapsList(); if (!snaps.length) return;
  const html = errHTML(snaps, tr('Session mistakes', 'أخطاء الجلسة'));
  const file = new File([html], 'rafiq-mistakes.html', { type: 'text/html' });
  try { if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) { await (navigator as any).share({ files: [file], title: 'RAFIQ' }); return; } } catch (e: any) { if (e && e.name === 'AbortError') return; }
  downloadErrHTML();
};
/* results share */
let shareCanvas: HTMLCanvasElement | null = null;
ACT.rfShareGo = async () => {
  const d = shareDataSolo(); if (!d || !shareCanvas) return;
  const blob: any = await new Promise((r) => shareCanvas!.toBlob(r, 'image/png'));
  const file = new File([blob], 'rafiq-result.png', { type: 'image/png' });
  const url = location.href.split('#')[0];
  try {
    if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) { await (navigator as any).share({ files: [file], title: 'RAFIQ', text: tr('My RAFIQ result', 'نتيجتي على رفيق') + ': ' + d.acc + '%', url }); return; }
    if ((navigator as any).share) { await (navigator as any).share({ title: 'RAFIQ', text: tr('My RAFIQ result', 'نتيجتي على رفيق') + ': ' + d.acc + '%', url }); return; }
  } catch (e: any) { if (e && e.name === 'AbortError') return; }
  shareDl(); toast(tr('Sharing is not supported here — the image was downloaded instead.', 'المشاركة مش مدعومة هنا — نزّلنا الصورة بدلها.'), 4000);
};
ACT.rfShareDl = () => shareDl();
ACT.rfShareCopy = () => copyText(location.href.split('#')[0]);
function shareDl() {
  if (!shareCanvas) return;
  shareCanvas.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'rafiq-result.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');
}
function shareDataSolo() {
  const sum = LAST ? LAST.sum : null; if (!sum) return null;
  const subs = Object.keys(sum.per || {});
  const top = subs.sort((a, b) => (sum.per[b][1] || 0) - (sum.per[a][1] || 0))[0];
  return { mode: sum.mode === 'exam' ? tr('Quick exam', 'امتحان سريع') : tr('Review', 'مراجعة'), sub: subs.length > 1 ? tr('Mixed subjects', 'مواد متعددة') : top ? T(top).en : tr('Review', 'مراجعة'), acc: sum.acc, cor: sum.c || 0, tot: sum.n || 0, pts: sum.pts || 0, date: Date.now() };
}
async function drawShareCard(d: any, includeName: boolean): Promise<HTMLCanvasElement> {
  try { if (document.fonts && (document.fonts as any).ready) await Promise.race([(document.fonts as any).ready, new Promise((r) => setTimeout(r, 800))]); } catch (e) {}
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b16'); g.addColorStop(0.5, '#0f1f4d'); g.addColorStop(1, '#1f56e0');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; x.textAlign = 'center'; (x as any).direction = 'rtl';
  x.font = '800 54px system-ui,"Segoe UI",Tahoma,Arial,sans-serif'; x.fillText('RAFIQ · رفيق للتمريض', W / 2, 210);
  x.fillStyle = '#a9c1ff'; x.font = '600 40px system-ui,"Segoe UI",Tahoma,Arial,sans-serif'; x.fillText(d.sub, W / 2, 285);
  x.fillStyle = '#c7d6ff'; x.font = '500 36px system-ui,"Segoe UI",Tahoma,Arial,sans-serif'; x.fillText(d.mode, W / 2, 345);
  x.fillStyle = '#ffffff'; x.font = '800 240px system-ui,"Segoe UI",Tahoma,Arial,sans-serif'; x.fillText((d.acc || 0) + '%', W / 2, 640);
  x.fillStyle = '#fff'; x.font = '700 64px system-ui,"Segoe UI",Tahoma,Arial,sans-serif';
  x.fillText('✓ ' + (d.cor || 0) + '/' + (d.tot || 0) + '   ·   +' + (d.pts || 0) + ' pts', W / 2, 790);
  if (includeName && S.name) { x.font = '700 46px system-ui,"Segoe UI",Tahoma,Arial,sans-serif'; x.fillText(S.name, W / 2, 900); }
  x.fillStyle = '#a9c1ff'; x.font = '600 34px system-ui,"Segoe UI",Tahoma,Arial,sans-serif';
  x.fillText('rafiq-nursing.com', W / 2, H - 120);
  return c;
}
async function openShare(ctx: any) {
  const d = shareDataSolo();
  if (!d) { toast(tr('No result to share yet', 'لسه مفيش نتيجة للمشاركة'), 2500); return; }
  ctx.modal(mwrap(ctx, '<div class="row sb"><h3>📤 ' + tr('Share result', 'شارك النتيجة') + '</h3><button class="icon-btn" data-act="mclose">' + icH('x') + '</button></div><p class="mt rf-mini">' + tr('Your name and photo appear only if you choose to show them. No email or IDs are included.', 'اسمك وصورتك يظهروا بس لو اخترت ده. مفيش إيميل أو معرّفات.') + '</p><div class="mt" style="text-align:center"><img id="rfSharePrev" class="rf-share-prev" alt=""></div><label class="rf-mini mt" style="display:block"><input type="checkbox" id="rfShareName"> ' + tr('Show my name and photo', 'أظهر اسمي وصورتي') + '</label><div class="row wrap mt"><button class="btn" data-act="rfShareGo">' + tr('Share', 'مشاركة') + '</button><button class="btn ghost" data-act="rfShareDl">' + tr('Download', 'تحميل') + '</button><button class="btn ghost" data-act="rfShareCopy">' + tr('Copy link', 'نسخ اللينك') + '</button></div>'));
  const render = async () => { const inc = !!((document.getElementById('rfShareName') as HTMLInputElement) || {}).checked; const cv = await drawShareCard(d, inc); shareCanvas = cv; const prev = document.getElementById('rfSharePrev') as HTMLImageElement | null; if (prev) prev.src = cv.toDataURL('image/png'); };
  await render();
  const nm = document.getElementById('rfShareName'); if (nm) nm.onchange = render;
}
/* mistakes export */
let exportSelection:any[] | null=null;
function rfSessionSnapsList() {
  if(exportSelection)return exportSelection;
  RF.ensureState();
  const ids = new Set(RF.sessionSnaps);
  const out = (S.errSnaps || []).filter((s: any) => ids.has(s.sid));
  const seen = new Set(), ded: any[] = [];
  out.forEach((s: any) => { if (!seen.has(s.qid)) { seen.add(s.qid); ded.push(s); } });
  return ded;
}
function errHTML(snaps: any[], title: string) {
  const date = new Date().toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en-GB');
  const split = (t: any) => { t = String(t == null ? '' : t).trim(); const i = t.search(/[؀-ۿ]/); if (i < 0) return { en: t, ar: '' }; if (i === 0) return { en: '', ar: t }; return { en: t.slice(0, i).replace(/[\s—\-:]+$/, ''), ar: t.slice(i) }; };
  const bi = (t: any, cls: string) => { const p = split(t); let h = ''; if (p.en) h += '<div class="en ' + cls + '" dir="ltr">' + esc(p.en) + '</div>'; if (p.ar) h += '<div class="ar ' + cls + '" dir="rtl">' + esc(p.ar) + '</div>'; return h; };
  const row = (lbl: string, lblAr: string, val: any, cls?: string) => '<div class="row"><div class="lbl"><span class="le">' + esc(lbl) + '</span><span class="la">' + esc(lblAr) + '</span></div><div class="val">' + bi(val, cls || '') + '</div></div>';
  const rows = snaps.map((s, i) => {
    const cur = BYID[s.qid]; const updated = cur && RF.qText(cur) && RF.qText(cur) !== s.q;
    const qa = s.qa && String(s.q || '').indexOf(s.qa) < 0 ? s.qa : '';
    const trn = s.tr && (s.tr.a || s.tr.e) ? [s.tr.a, s.tr.e].filter(Boolean).join(' — ') : '';
    return '<section class="err"><div class="qh"><span class="num">' + (i + 1) + '</span><div class="qt">' + bi(s.q, 'q') + (qa ? '<div class="ar q" dir="rtl">' + esc(qa) + '</div>' : '') + '</div></div><div class="body">' +
      row('Your answer', 'إجابتك', s.yours || '—', 'wrong') + row('Correct answer', 'الإجابة الصحيحة', s.correct, 'right') + row('Explanation', 'الشرح', s.expl) + (trn ? row('Translation', 'الترجمة', trn, 'trn') : '') + '</div>' +
      '<div class="meta">' + esc(RF.subName(METAR, s.sub)) + ' · ' + esc(s.ch ? (CHAPTERS()[s.ch] ? tr(CHAPTERS()[s.ch].en, CHAPTERS()[s.ch].ar) : s.ch) : '') + ' · ' + new Date(s.ts).toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en-GB') + '</div>' +
      (updated ? '<div class="upd">⚠️ ' + tr('There is an updated version of this question. The text above is the version recorded when you made the mistake.', 'في نسخة محدّثة من السؤال ده. النص اللي فوق هو النسخة المسجلة وقت ما غلطت فيه.') + '</div>' : '') + '</section>';
  }).join('');
  const css = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Tahoma,Arial,sans-serif;color:#0f1729;line-height:1.55;margin:0;background:#fff;font-size:13px}.hd{background:linear-gradient(135deg,#070b16,#0f1f4d 55%,#1f56e0);color:#fff;padding:18px 22px;border-radius:14px;margin:0 0 14px}.hd h1{margin:0;font-size:20px;font-weight:800}.hd p{margin:4px 0 0;color:#c7d6ff;font-size:12.5px}.noprint{margin:0 0 12px;color:#475569;font-size:12px}.noprint button{font:inherit;background:#2f6bff;color:#fff;border:0;border-radius:8px;padding:6px 14px;cursor:pointer}.err{border:1px solid #d6e0f5;border-left:5px solid #2f6bff;border-radius:12px;padding:12px 14px;margin:0 0 12px;break-inside:avoid;page-break-inside:avoid;background:#fff}.qh{display:flex;gap:10px;align-items:flex-start;direction:ltr;margin-bottom:8px}.num{flex:none;width:26px;height:26px;border-radius:50%;background:#2f6bff;color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center}.qt{flex:1;min-width:0}.q{font-weight:700;font-size:14px}.en{text-align:left;direction:ltr}.ar{text-align:right;direction:rtl}.row{display:flex;gap:10px;padding:5px 0;border-top:1px dashed #e2e8f5;direction:ltr}.lbl{flex:none;width:92px;font-size:11px;font-weight:700;color:#1f56e0;display:flex;flex-direction:column}.la{color:#64748b;font-weight:600}.val{flex:1;min-width:0}.wrong{color:#b42318}.right{color:#067647;font-weight:700}.trn{color:#334155}.meta{margin-top:6px;color:#64748b;font-size:11px;direction:ltr;text-align:left}.upd{margin-top:8px;background:#eef3ff;border:1px solid #b9ccff;padding:8px;border-radius:8px;font-size:12px}@page{size:A4;margin:12mm}@media print{.noprint{display:none}}';
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + css + '</style></head><body>' +
    '<div class="hd" dir="ltr"><h1>RAFIQ · ' + esc(tr('Mistakes export', 'تصدير الأخطاء')) + ' — ' + esc(title) + '</h1><p>' + esc(date) + ' · ' + nfmt(snaps.length) + ' ' + esc(tr('mistakes', 'أخطاء')) + '</p></div>' +
    '<p class="noprint"><button onclick="window.print()">' + esc(tr('Print / Save as PDF', 'طباعة / حفظ كـ PDF')) + '</button></p>' + rows + '</body></html>';
}
function openPrint() {
  const snaps = rfSessionSnapsList(); const title = tr('Session mistakes', 'أخطاء الجلسة');
  if (!snaps.length) { toast(tr('No recorded mistakes to export for this selection.', 'مفيش أخطاء مسجلة للتصدير في الاختيار ده.'), 4000); return; }
  const w = window.open('', '_blank');
  if (!w) { downloadErrHTML(); toast(tr('Popup blocked — the file was downloaded instead.', 'النافذة اتمنعت — نزّلنا الملف بدلها.'), 4000); return; }
  w.document.write(errHTML(snaps, title)); w.document.close(); w.focus();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 700);
}
function downloadErrHTML() {
  const snaps = rfSessionSnapsList(); const title = tr('Session mistakes', 'أخطاء الجلسة');
  if (!snaps.length) { toast(tr('No recorded mistakes to export for this selection.', 'مفيش أخطاء مسجلة للتصدير في الاختيار ده.'), 4000); return; }
  const blob = new Blob([errHTML(snaps, title)], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rafiq-mistakes.html';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function showExportMenu(ctx: any) {
  const snaps = rfSessionSnapsList();
  if (!snaps.length) { ctx.modal(mwrap(ctx, '<div class="row sb"><h3>🖨️ ' + tr('Export mistakes', 'تصدير الأخطاء') + '</h3><button class="icon-btn" data-act="mclose">' + icH('x') + '</button></div><p class="mt">' + tr('No recorded mistakes to export for this selection.', 'مفيش أخطاء مسجلة للتصدير في الاختيار ده.') + '</p>') ); return; }
  ctx.modal(mwrap(ctx, '<div class="row sb"><h3>🖨️ ' + tr('Export mistakes', 'تصدير الأخطاء') + ' (' + nfmt(snaps.length) + ')</h3><button class="icon-btn" data-act="mclose">' + icH('x') + '</button></div><p class="mt rf-mini">' + tr('The print window lets you choose "Save as PDF" depending on your browser and device.', 'من نافذة الطباعة تقدر تختار «حفظ كـ PDF» حسب متصفحك وجهازك.') + '</p><div class="row wrap mt"><button class="btn" data-act="rfExpPrint">' + tr('Print', 'طباعة') + '</button><button class="btn ghost" data-act="rfExpDl">' + tr('Download HTML', 'تحميل HTML') + '</button><button class="btn ghost" data-act="rfExpShare">' + tr('Share', 'مشاركة') + '</button></div>'));
}
/* saved list helper (BYID-backed) */
function rfSavedList(): { qid: string; at: number; q: Q | null }[] {
  RF.ensureState();
  return Object.keys(S.saved).map((id) => ({ qid: id, at: S.saved[id] || 0, q: BYID[id] || null })).sort((a, b) => (b.at || 0) - (a.at || 0));
}
RF.starBtn = (qid: string) => { const on = RF.isSaved(qid); return '<button type="button" class="rf-star' + (on ? ' on' : '') + '" data-rf-save="' + esc(String(qid)) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(tr('Save question', 'حفظ السؤال')) + '">' + (on ? '★' : '☆') + '</button>'; };

/* ================= view helpers ================= */
function useBank(ctx: any): Q[] | null {
  const [all, setAll] = useState<Q[] | null>(ALL.length ? ALL : null);
  if (!METAR) METAR = ctx.meta;
  useEffect(() => { let active = true; ensureAll().then((a) => { initCfg(ctx.meta); if (active) setAll(a); }); return () => { active = false; }; }, []);
  return all;
}
function useBump(): [number, () => void] { const [n, setN] = useState(0); return [n, () => setN((x) => x + 1)]; }
const Skel = () => <div className="sk" style={{ height: 220, margin: 20 }} />;

/* ================= dashboard ================= */
function Dashboard({ ctx }: { ctx: any }) {
  const sess = useSession(ctx);
  const all = useBank(ctx);
  const [, bump] = useBump();
  useEffect(() => { try { R2.ensure(); R2.checkBadges(); } catch (e) {} }, [all]);
  if (sess) return sess;
  // Render immediately; only the two bank-derived counts wait for the bank.
  const mis = all ? mistakes().length : -1;
  const due = all ? R2.dueList(BYID).length : -1;
  const d = R2.today(), mine = S.dchal && S.dchal[d], got = R2.BADGES.filter((b: any) => S.badges[b.id]).length;
  const qa = [
    ['act', 'qmis', 'refresh', tr('Review mistakes', 'راجع أخطاءك'), tr('Go back over the questions you got wrong and repeat them until you master each one.', 'ارجع للأسئلة اللي غلطت فيها وكرّرها لحد ما تتقنها.'), mis < 0 ? '…' : mis ? tr(nfmt(mis) + ' to review', nfmt(mis) + ' سؤال للمراجعة') : tr('Nothing to review yet', 'لسه مفيش حاجة للمراجعة')],
    ['act', 'qexam', 'clock', tr('Quick exam', 'امتحان سريع'), tr('20 timed questions with no hints, to measure your real level before the exam.', '٢٠ سؤال بوقت ومن غير تلميحات، تقيس بيهم مستواك الحقيقي قبل الامتحان.'), tr('20 questions', '٢٠ سؤال')],
    ['go', 'flash', 'cards', tr('Flashcards', 'البطاقات والجداول'), tr('Quick revision cards and comparison tables for last-minute study.', 'بطاقات وجداول مقارنة للمراجعة السريعة قبل الامتحان.'), tr('Revise fast', 'مراجعة سريعة')],
    ['go', 'arena', 'users', tr('Friends Arena', 'ساحة الأصدقاء'), tr('Create a room or join one with a code and compete with friends on the same questions.', 'اعمل روم أو ادخل بكود وتنافس مع صحابك على نفس الأسئلة.'), tr('Play together', 'العبوا سوا')],
  ];
  const html = '<div class="fade rfd"><div class="card hero2"><div class="h2txt"><h1>' + esc(tr('Welcome back, ' + (S.name || 'Player'), 'أهلاً بيك يا ' + (S.name || 'بطل'))) + ' 👋</h1><p class="sub">' + tr("Ready for today's session? Pick up right where you left off.", 'جاهز لمذاكرة النهارده؟ كمّل من حيث وقفت.') + '</p></div><button class="btn big xl" data-go="study">' + icH('play', 'sm') + ' ' + tr('Start Studying', 'ابدأ المذاكرة') + '</button></div>' +
    glinkBanner() +
    '<div class="r2-dbig"><div class="tx"><h3>⚔️ ' + tr('Daily challenge', 'التحدي اليومي') + '</h3><div class="sb">' + (mine ? tr('Your score today: ' + mine.s + '/5. See the leaderboard.', 'نتيجتك النهارده: ' + nfmt(mine.s) + '/٥. شوف لوحة المتصدرين.') : tr('5 questions, one attempt, compete with everyone today.', '٥ أسئلة، محاولة واحدة، نافس الكل النهارده.')) + '</div></div><button class="btn" data-go="daily">' + (mine ? tr('Leaderboard', 'المتصدرين') : tr('Start now', 'ابدأ دلوقتي')) + '</button></div>' +
    '<h2 class="sec">' + tr('Quick actions', 'اختصارات سريعة') + '</h2><div class="grid g2 qgrid">' + qa.map((a) => '<button class="card qa" ' + (a[0] === 'act' ? 'data-act="' + a[1] + '"' : 'data-go="' + a[1] + '"') + '><span class="qi">' + icH(a[2]) + '</span><span class="qt"><b>' + a[3] + '</b><span class="qd">' + a[4] + '</span><em>' + a[5] + '</em></span><span class="qgo">' + icH(L() === 'ar' ? 'arrL' : 'arrR') + '</span></button>').join('') + '</div>' +
    '<div class="r2-mini3"><div class="r2-dcard"><b>🔁 ' + tr('Spaced review', 'مراجعة الأخطاء') + '</b><div class="rf-mini">' + (due < 0 ? '…' : due ? tr(nfmt(due) + ' due now', nfmt(due) + ' مستحق دلوقتي') : tr('Nothing due now', 'مفيش مراجعة مستحقة')) + '</div><button class="btn" data-go="srs">' + tr('Open', 'افتح') + '</button></div>' +
    '<div class="r2-dcard"><b>📊 ' + tr('My stats', 'إحصائياتي') + '</b><div class="rf-mini">' + tr('Strongest and weakest chapters', 'أقوى وأضعف الشابترات') + '</div><button class="btn" data-go="stats">' + tr('Open', 'افتح') + '</button></div>' +
    '<div class="r2-dcard"><b>🏅 ' + tr('Badges', 'الشارات') + '</b><div class="rf-mini">' + nfmt(got) + ' / ' + nfmt(R2.BADGES.length) + '</div><button class="btn" data-go="badges">' + tr('Open', 'افتح') + '</button></div></div>' +
    '<div class="card mt2" style="border-color:rgba(251,191,36,.35)"><div class="row"><span style="font-size:22px">🤲</span><div class="grow"><b>' + tr("Du'a reminder", 'تذكير بالدعاء') + '</b><div class="dua" style="margin-top:4px">اللهم ارحم <b>أحمد بغدادي</b> و<b>عبد الله محمد</b> واغفر لهما، واجعل قبرهما روضة من رياض الجنة. وجزى الله خيرًا <b>محمد عبد الله</b> صاحب هذا الموقع.</div></div></div></div></div>';
  return <HtmlShell ctx={ctx} html={html + PLdash()} bump={bump} />;
}

/* ================= study ================= */
function Study({ ctx, arg }: { ctx: any; arg?: any }) {
  const sess = useSession(ctx);
  const all = useBank(ctx);
  const [, bump] = useBump();
  const [n, setN] = useState(cfg.n);
  useEffect(()=>{if(all&&arg?.q&&BYID[arg.q])startSession([BYID[arg.q]],'review',1);},[all,arg?.q]);
  if (sess) return sess;
  if (!all) return <Skel />;
  const tk = chTopics(), yk = Object.keys(TYPES());
  const pool = poolNow(); const nn = Math.min(n, pool.length || 1);
  const html = '<div class="fade"><h1>Study & Practice</h1><div class="sub">Configure your session<span class="ar ar-opt"> · جهّز جلسة المذاكرة</span></div>' + chSelect() + '<div class="grid g21 mt2"><div class="card"><h3>Subjects · المواضيع</h3><div class="grid g2 mt tpv tpv4">' + tk.map((k) => '<button class="check' + (cfg.topics.has(k) ? ' on' : '') + '" data-act="tp" data-k="' + k + '"><i>' + icH('check') + '</i><span>' + T(k).ic + ' ' + T(k).en + '<small class="ar ar-opt" style="display:block;color:var(--muted)">' + T(k).ar + '</small></span></button>').join('') + '</div>' +
    '<h3 style="margin-top:18px">Question types · نوع الأسئلة</h3><div class="row wrap mt">' + yk.map((k) => '<button class="chip' + (cfg.types.has(k) ? ' on' : '') + '" data-act="ty" data-k="' + k + '">' + (TYPES() as any)[k].en + '</button>').join('') + '</div>' +
    '<h3 style="margin-top:18px">Number of questions · <span id="nv">' + nn + '</span></h3><input type="range" id="nr" min="5" max="' + Math.max(5, Math.min(60, pool.length)) + '" value="' + nn + '" style="margin-top:10px"></div>' +
    '<div class="card"><h3>Mode · الوضع</h3><div class="seg mt"><button class="' + (cfg.mode === 'review' ? 'on' : '') + '" data-act="md" data-k="review">Review</button><button class="' + (cfg.mode === 'exam' ? 'on' : '') + '" data-act="md" data-k="exam">Exam</button></div><div class="note mt">' + (cfg.mode === 'review' ? 'Review: hints, show answer, instant feedback, mistakes repeat. · مراجعة: تلميحات وتصحيح فوري.' : 'Exam: timed, no hints, results at the end. · امتحان: بوقت ومن غير تلميحات.') + '</div>' +
    '<div class="li" style="margin-top:14px"><div class="t"><b>Session summary</b><span>' + pool.length + ' questions available</span></div></div><div class="li"><div class="t"><b>' + nn + ' questions</b><span>≈ ' + Math.round((pool.slice(0, nn).reduce((a, q) => a + (TYPES() as any)[q.t].sec, 0) / 60) * 0.6) + ' min</span></div></div><button class="btn big block mt2" data-act="go"' + (pool.length ? '' : ' disabled') + '>' + icH('play', 'sm') + ' Start Session</button></div></div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} bind={(root) => {
    const r = root.querySelector('#nr') as HTMLInputElement | null;
    if (r) r.oninput = () => { cfg.n = +r.value; setN(+r.value); saveCfg(); const nv = root.querySelector('#nv'); if (nv) nv.textContent = r.value; };
  }} />;
}

/* ================= subjects ================= */
function SearchCard({ ctx }: { ctx: any }) {
  const [term, setTerm] = useState('');
  const [list, setList] = useState<{ q: Q; score: number }[] | null>(null);
  const [shown, setShown] = useState(50);
  const [busy, setBusy] = useState(false);
  const tRef = useRef<any>(null);
  const seq = useRef(0);
  const run = (v: string) => {
    setTerm(v);
    clearTimeout(tRef.current);
    const t = v.trim();
    if (t.length < 2) { seq.current++; setList(null); setBusy(false); return; }
    tRef.current = setTimeout(async () => {
      const my = ++seq.current;
      setBusy(true);
      let out: { q: Q; score: number }[] = [];
      try { out = await doSearch(t); } catch (e) { out = []; }
      if (my !== seq.current) return;
      out.forEach(({ q }) => { FOUND[q.id] = q; });
      setList(out); setShown(50); setBusy(false);
    }, 260);
  };
  const rows = list ? list.slice(0, shown) : [];
  return (
    <div className="card mt2 rf-searchcard">
      <h3>{tr('Search all questions', 'ابحث في كل الأسئلة')}</h3>
      <div className={'rf-searchwrap' + (term ? ' has' : '')}>
        <span className="rf-sicon" dangerouslySetInnerHTML={{ __html: icH('search') }} />
        <input type="search" id="rfSearch" className="rf-search" autoComplete="off" enterKeyHint="search"
          placeholder={tr('Type a word from the question or the answer…', 'اكتب كلمة من السؤال أو الإجابة…')}
          value={term} onFocus={() => { if (!ALL.length) loadAllQuestionsP().catch(() => { }); }}
          onChange={(e) => run(e.target.value)} />
        {term ? <button type="button" className="rf-sclear" aria-label={tr('Clear', 'مسح')}
          onClick={() => { setTerm(''); setList(null); setBusy(false); seq.current++; }}
          dangerouslySetInnerHTML={{ __html: icH('x') }} /> : null}
      </div>
      <div className="rf-searchres">
        {busy ? <div className="rf-loading"><i></i><span>{tr('Searching…', 'بيدوّر…')}</span></div>
          : list === null ? <div className="rf-hint">{tr('Type at least 2 letters to search every question.', 'اكتب حرفين على الأقل للبحث في كل الأسئلة.')}</div>
            : list.length === 0 ? <div className="rf-empty">{tr('No question matches that word.', 'مفيش سؤال فيه الكلمة دي.')}</div>
              : <>
                <div className="rf-count">{nfmt(list.length)} {tr('results', 'نتيجة')}</div>
                {rows.map(({ q }) => (
                  <button key={q.id} className="rf-res" onClick={() => { const f = BYID[q.id] || FOUND[q.id] || q; startSession([f], 'review', 1); }}>
                    <b>{RF.qText(q)}</b>
                    <div className="rf-mini">{RF.chName(ctx.meta, q.tp)}</div>
                  </button>
                ))}
                {list.length > shown ? <button className="btn ghost mt" onClick={() => setShown(shown + 50)}>{tr('Show more', 'عرض المزيد')}</button> : null}
              </>}
      </div>
    </div>
  );
}
function Subjects({ ctx }: { ctx: any }) {
  const sess = useSession(ctx);
  const all = useBank(ctx);
  const [, bump] = useBump();
  if (sess) return sess;
  if (!all) return <Skel />;
  const html = '<div class="fade"><h1>Subjects</h1><div class="sub">Pick a subject and start<span class="ar ar-opt"> · اختار موضوع وابدأ</span></div>' + subCovers() + chSelect() + '<div class="grid g3 mt2">' + chTopics().map(mastCard).join('') + '</div></div>';
  return <><SearchCard ctx={ctx} /><HtmlShell ctx={ctx} html={html} bump={bump} /></>;
}


const COVFILE: Record<string, string> = {"ob": "ob", "ped": "ped", "he5": "he5", "rm5": "rm5", "en5": "en5", "pedp": "pedp", "obp": "obp", "ob3": "ob", "obp3": "obp", "ped3": "ped", "pedp3": "pedp", "en3": "en5", "fn4": "fn", "fn1": "fn", "hu4": "hu4", "ps4": "ps4", "mi4": "mi4", "ph4": "ph4", "an4": "anat", "anat": "anat", "psy3": "psy3", "ar1": "ar", "ar2": "ar", "ar3": "ar", "dv3": "dv3", "st2": "st", "stat2": "st", "st3": "st", "cp1": "cp", "cp2": "cp", "cp3": "cp", "isl1": "isl", "isl2": "isl", "isl3": "isl", "chr1": "chr", "chr2": "chr", "chr3": "chr", "app3": "app3", "lsk3": "lsk3", "msn": "msn", "sg2": "sg2", "im2": "im2", "pc1": "pc", "pc2": "pc", "chn": "chn", "msp": "msp", "en2": "en2", "bio2": "bio", "bi1": "bio", "en1": "en1", "math1": "math1", "st1": "st1"};
const COVG = ['#0b3b8f,#2f6bff', '#6a1b9a,#e040fb', '#00695c,#1de9b6', '#b3541e,#ffb74d', '#1a237e,#5c6bc0', '#ad1457,#ff6090', '#37474f,#78909c'];
function subCovers() {
  const subs = subjectsForL(); if (!subs.length) return '';
  const eff = subs.includes(S.sub) ? S.sub : subs[0];
  const cards = subs.map((k, i) => {
    const sm: any = SUBJECTS()[k], n = subChaptersL(k).length;
    return '<button class="cov' + (k === eff ? ' sel' : '') + '" data-act="subcover" data-sub="' + k + '" style="--cg:linear-gradient(160deg,' + COVG[i % COVG.length] + ')' + (COVFILE[k] ? ';--ci:url(/assets/covers/' + COVFILE[k] + '.webp)' : '') + '"' + (COVFILE[k] ? '' : ' data-nocov="1"') + '>' + (COVFILE[k] ? '' : '<span class="cov-ic">' + sm.ic + '</span><b class="cov-t">' + esc(tr(sm.en, sm.ar)) + '</b><small class="cov-s">' + esc(L() === 'ar' ? sm.en : sm.ar) + '</small>') + '<em class="cov-n">' + n + ' ' + tr('chapters', 'شابتر') + '</em></button>';
  }).join('');
  return '<div class="covs">' + cards + '</div><div class="covdots">' + subs.map((k) => '<i class="' + (k === eff ? 'on' : '') + '"></i>').join('') + '</div>';
}
ACT.subcover = (el, ctx, bump) => {
  const k = el.dataset.sub!; S.sub = k; S.ch = +subChaptersL(k)[0]; cfg.topics = new Set(chTopics()); saveCfg(); save();
  window.dispatchEvent(new CustomEvent('rfq-subctx', { detail: k }));
  bump();
};
/* ================= results ================= */
function Results({ ctx }: { ctx: any }) {
  const sess = useSession(ctx);
  const all = useBank(ctx);
  const [, bump] = useBump();
  if (sess) return sess;
  if (!all) return <Skel />;
  if (!LAST) { return <HtmlShell ctx={ctx} html={'<div class="fade"><h1>'+tr('Session History','سجل النتائج')+'</h1><div class="card mt2">'+sessList(S.sess)+'</div></div>'} bump={bump} />; }
  const sum = LAST.sum;
  const ok = sum.results ? 0 : 0;
  const res = LAST.results || [];
  const okN = res.filter((r: any) => !r.retry && r.ok).length, tot = res.filter((r: any) => !r.retry).length;
  const C = 2 * Math.PI * 54, off = C * (1 - sum.acc / 100);
  const bad = LAST.bad || [];
  const html = '<div class="fade"><div class="row sb wrap"><div><h1>' + (sum.timeUp ? 'Time is up ⏰' : 'Session Complete 🎉') + '</h1><div class="sub">' + (sum.acc >= 80 ? 'Excellent work! · شغل ممتاز' : sum.acc >= 60 ? 'Good job, keep going · كويس كمّل' : 'Keep practicing · محتاج مراجعة أكتر') + '</div></div></div>' +
    '<div class="grid g21 mt2"><div class="card"><div class="row wrap" style="gap:24px"><div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="54" fill="none" stroke="var(--surface-3)" stroke-width="12"/><circle cx="66" cy="66" r="54" fill="none" stroke="var(--primary)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + off + '"/></svg><div class="c">' + sum.acc + '%</div></div><div class="grid g3 grow"><div><div class="note">Correct</div><b style="font-size:24px;color:var(--ok)">' + okN + '/' + tot + '</b></div><div><div class="note">Points</div><b style="font-size:24px">+' + sum.pts + '</b></div><div><div class="note">Time</div><b style="font-size:24px">' + fmt(sum.secs) + '</b></div></div></div>' +
    '<h3 style="margin-top:20px">Performance by subject</h3><div class="mt">' + Object.keys(sum.per).map((k) => { const p = sum.per[k], pc = Math.round((100 * p[0]) / p[1]); return '<div style="margin-bottom:12px"><div class="sm-row"><span>' + T(k).ic + ' ' + T(k).en + '</span><span>' + p[0] + '/' + p[1] + '</span></div><div class="bar' + (pc >= 60 ? ' ok' : '') + '"><i style="width:' + pc + '%"></i></div></div>'; }).join('') + '</div>' +
    '<div class="row wrap mt2"><button class="btn" data-act="rfShareResult">📤 ' + tr('Share result', 'شارك النتيجة') + '</button><button class="btn ghost" data-act="rfExportErr">🖨️ ' + tr('Export mistakes', 'تصدير الأخطاء') + '</button><button class="btn" data-act="rmis">🔁 Review Mistakes</button><button class="btn ghost" data-act="rretry">' + icH('refresh', 'sm') + ' Try Again</button><button class="btn ghost" data-go="dashboard">Back to Dashboard</button></div></div>' +
    '<div class="card"><h3>Questions for review</h3><div class="mt">' + (res.filter((r: any) => !r.ok && !r.retry).length ? res.filter((r: any) => !r.ok && !r.retry).slice(0, 8).map((r: any) => '<div class="li"><div class="t"><b style="font-weight:600">' + esc(r.q.t === 'x' ? r.q.tbl.title : r.q.q).slice(0, 90) + '</b><span>' + T(r.q.tp).en + '</span></div>' + RF.starBtn(r.q.id) + '</div>').join('') : '<div class="empty">No mistakes 🎉</div>') + '</div></div></div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

/* ================= board ================= */
function Board({ ctx, arg }: { ctx: any; arg?: string }) {
  const sess = useSession(ctx);
  const all = useBank(ctx);
  const [, bump] = useBump();
  const [list, setList] = useState<any[] | null>(null);
  const [err, setErr] = useState(false);
  const wk = arg === 'week';
  useEffect(() => {
    let alive = true;
    if (!DB.ok()) { setErr(true); return; }
    const load = () => syncNow().then(() => loadBoard(wk)).then((l) => { if (alive) setList(l); }).catch(() => { if (alive) setErr(true); });
    load();
    const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, [wk]);
  if (sess) return sess;
  if (!all) return <Skel />;
  let body: string;
  if (err && !list) {
    body = '<div class="empty"><p>' + tr('The shared leaderboard is temporarily unavailable. Check your connection and try again.', 'لوحة المتصدرين المشتركة غير متاحة مؤقتًا. تأكد من اتصال الإنترنت وحاول مرة أخرى.') + '</p><button class="btn" data-go="settings">' + tr('Open Settings', 'افتح الإعدادات') + '</button></div>' + lbV(4, [{ uid: S.uid, name: S.name || 'You', pts: wk ? S.week.p : S.pts, lvl: lvlOf(S.pts) }], S.uid, wk);
  } else if (!list) body = '<div class="sk" style="height:260px"></div>';
  else body = (list.length ? (lbV(4, list, S.uid, wk)) : '<div class="empty">No players yet</div>') + (wk ? '' : '<div class="note mt">⚔ ' + tr('You can challenge only the player directly above you, if he is Online and within ' + CH_GAP + ' pts. Declining a challenge costs 10 pts.', 'تقدر تتحدى اللي فوقك مباشرة لو الفرق ≤ ' + CH_GAP + ' نقطة. رفض التحدي = خصم 10 نقاط.') + '</div>');
  const html = '<div class="fade"><h1>Global Leaderboard</h1><div class="sub">Top 10 players<span class="ar ar-opt"> · أعلى ١٠ لاعبين</span></div><div class="seg mt" style="max-width:300px"><button class="' + (wk ? '' : 'on') + '" data-go="board" data-arg="all">All-time</button><button class="' + (wk ? 'on' : '') + '" data-go="board" data-arg="week">This week</button></div><div class="card mt2" id="lb">' + body + '</div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

/* ================= settings ================= */
function Settings({ ctx }: { ctx: any }) {
  const [, bump] = useBump();
  const row = (t: string, s: string, id: string, on: boolean) => '<div class="li"><div class="t"><b>' + t + '</b><span>' + s + '</span></div><button class="toggle' + (on ? ' on' : '') + '" data-act="' + id + '" aria-label="' + esc(t) + '"></button></div>';
  const html = '<div class="fade"><h1>' + tr('Settings', 'الإعدادات') + '</h1>' +
    '<div class="card mt2"><h3>' + tr('Google account', 'حساب جوجل') + '</h3>' + glinkCard() + '</div>' +
    '<div class="grid g2 mt2"><div class="card"><h3>' + tr('Preferences', 'التفضيلات') + '</h3>' +
    '<div class="li"><div class="t"><b>' + tr('Language', 'اللغة') + '</b><span>' + tr('Interface language', 'لغة الواجهة') + '</span></div><div class="seg" style="width:170px"><button class="' + (L() === 'ar' ? 'on' : '') + '" data-act="setlang" data-k="ar">العربية</button><button class="' + (L() === 'en' ? 'on' : '') + '" data-act="setlang" data-k="en">English</button></div></div>' +
    row(tr('Dark mode', 'الوضع الداكن'), tr('Switch between dark and light themes', 'بدّل بين الوضع الداكن والفاتح'), 'th', S.theme !== 'light') +
    row(tr('Arabic translation in questions', 'الترجمة العربية في الأسئلة'), tr('Show the Arabic translation under each question and answer', 'اعرض الترجمة العربية تحت كل سؤال وإجابة'), 'ar', S.ar) +
    row(tr("Du'a reminders", 'تذكير بالدعاء'), tr('A short reminder every 5 answered questions', 'تذكير قصير كل ٥ أسئلة بتحلها'), 'du', S.duas) + '</div>' +
    '<div class="card"><h3>' + tr('Cloud sync', 'المزامنة السحابية') + '</h3><div class="note">' + tr('Your account, points and progress sync automatically across your devices when you sign in with Google.', 'حسابك ونقاطك وتقدمك بيتزامنوا تلقائيًا بين أجهزتك لما تسجّل دخولك بجوجل.') + '</div><div class="li mt"><div class="t"><b>' + tr('Shared sync', 'المزامنة') + '</b><span>' + tr('Automatic connection', 'اتصال تلقائي') + '</span></div><span class="badge ok">' + tr('Enabled', 'مفعّلة') + '</span></div></div></div>' +
    '<div class="card mt2"><h3>' + tr('Notifications', 'الإشعارات') + '</h3><div class="note">' + tr('Get updates and reminders from RAFIQ on this device.', 'استقبل التحديثات والتذكيرات من رفيق على الجهاز ده.') + '</div><div class="row mt wrap"><button class="btn" data-act="pushOn">' + tr('Enable notifications', 'فعّل الإشعارات') + '</button></div></div>' +
    '<div class="card mt2"><h3>' + tr('Message the admins', 'راسل الإدارة') + '</h3><div class="note">' + tr('Have a suggestion, a problem or a question? Your message goes to the platform admins only.', 'عندك اقتراح أو مشكلة أو سؤال؟ رسالتك بتوصل للمشرفين بس.') + '</div><textarea id="msgtxt" maxlength="600" rows="4" class="inp mt" style="width:100%;resize:vertical" placeholder="' + tr('Write your message…', 'اكتب رسالتك…') + '"></textarea><div class="row mt wrap"><button class="btn" data-act="msgsend">' + tr('Send', 'إرسال') + '</button></div></div>' +
    '<div class="card mt2"><h3>' + tr('Danger zone', 'منطقة الخطر') + '</h3><div class="row mt wrap"><button class="btn danger" data-act="reset">' + tr('Reset all progress', 'مسح كل التقدم') + '</button></div></div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

/* ================= contact (message the admins) ================= */
function Contact({ ctx }: { ctx: any }) {
  const [, bump] = useBump();
  const html = '<div class="fade"><h1>' + tr('Message the admins', 'راسل الإدارة') + '</h1>' +
    '<div class="card mt2"><div class="note">' + tr('Have a suggestion, a problem or a question? Your message goes to the platform admins only.', 'عندك اقتراح أو مشكلة أو سؤال؟ رسالتك بتوصل للمشرفين بس.') + '</div><textarea id="msgtxt" maxlength="600" rows="4" class="inp mt" style="width:100%;resize:vertical" placeholder="' + tr('Write your message…', 'اكتب رسالتك…') + '"></textarea><div class="row mt wrap"><button class="btn" data-act="msgsend">' + tr('Send', 'إرسال') + '</button></div></div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

/* ================= profile / pview ================= */
function Profile({ ctx }: { ctx: any }) {
  const [, bump] = useBump();
  const [P, setP] = useState<any>(null);
  const [RK, setRK] = useState<any>(() => { try { return JSON.parse(localStorage.getItem('rhqb_rk_' + curYear() + '_' + S.uid) || 'null'); } catch (e) { return null; } });
  const [RKD, setRKD] = useState<boolean>(!!RK);
  useEffect(() => { let on = true; rankOf(S.uid).then((r) => { if (!on) return; if (r) setRK(r); setRKD(true); }).catch(() => { if (on) setRKD(true); }); return () => { on = false; }; }, []);
  useEffect(() => {
    if (!METAR) METAR = ctx.meta;
    initCfg(ctx.meta);
    let on = true;
    // Profile no longer waits for the question bank: mastery comes from the small qmap index.
    buildProfile().then((p) => { if (!on) return; setP(p); pushProfile(p); }).catch(() => { if (on) setP(profileLocal()); });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!P) return <Skel />;
  const I = { avatar: S.avatar, cover: S.cover, avatarM: S.avatarM, coverM: S.coverM };
  const html = profileView(P, I, { own: true, online: ctx.isOnlineNow(), rank: RK, rankPending: !RKD });
  return <HtmlShell ctx={ctx} html={html} bump={bump} bind={(root) => {
    const n = root.querySelector('#pname') as HTMLInputElement | null;
    if (n) n.onchange = (e: any) => { const v = e.target.value.trim().slice(0, 20); if (v.length < 2) { e.target.value = S.name; return; } S.name = v; save(); pushProfile(); syncNow(); toast(tr('Saved', 'تم الحفظ'), 1800); };
  }} />;
}
function PView({ ctx, arg }: { ctx: any; arg?: string }) {
  const [, bump] = useBump();
  const [st, setSt] = useState<any>({ loading: true });
  useEffect(() => {
    if (!METAR) METAR = ctx.meta;
    const uid = arg!;
    if (uid === S.uid) { ctx.go('profile'); return; }
    (async () => {
      try {
        const [P, I, pl] = await Promise.all([DB.get('/profiles/' + uid), DB.get('/pimg/' + uid), DB.get('/players/' + uid)]);
        if (!P) return setSt({ deny: tr('This player has no profile yet.', 'اللاعب ده لسه معندوش بروفايل.') });
        if ((P.year || 'y5') !== curYear()) return setSt({ deny: tr('Profiles are only visible to students in the same academic year.', 'البروفايلات ظاهرة بس لطلاب نفس السنة الدراسية.') });
        if (P.share === false) return setSt({ deny: tr('This profile is private.', 'البروفايل ده خاص.') });
        const on = pl && Number(pl.seen) > 0 && Date.now() - Number(pl.seen) < 60000;
        const rk = await rankOf(uid).catch(() => null);
        setSt({ P, I: I || {}, on: !!on, rk });
      } catch (e: any) {
        setSt({ deny: e && e.perm ? tr("You can't view this profile. It may be private or from a different year.", 'مش مسموحلك تشوف البروفايل ده. ممكن يكون خاص أو من سنة دراسية تانية.') : tr('Could not load the profile. Check your connection.', 'تعذر تحميل البروفايل. تأكد من الاتصال.') });
      }
    })();
  }, [arg]);
  if (st.loading) return <Skel />;
  if (st.deny) return <HtmlShell ctx={ctx} html={'<div class="fade"><button class="btn ghost sm" data-go="board">' + tr('Back', 'رجوع') + '</button><div class="card mt2 empty"><p>' + st.deny + '</p></div></div>'} bump={bump} />;
  return <HtmlShell ctx={ctx} html={profileView(st.P, st.I, { own: false, online: st.on, rank: st.rk })} bump={bump} />;
}

/* ================= progress tabs (srs / stats / badges / saved) ================= */
const R2TABS: [string, string, string][] = [['srs', 'Spaced review', 'المراجعة المتباعدة'], ['stats', 'My stats', 'إحصائياتي'], ['badges', 'Badges', 'الشارات'], ['saved', 'Saved', 'المحفوظات']];
function r2Tabs(cur: string) { return '<div class="r2-tabs">' + R2TABS.map((x) => '<button data-go="' + x[0] + '" class="' + (x[0] === cur ? 'on' : '') + '">' + esc(tr(x[1], x[2])) + '</button>').join('') + '</div>'; }

function Srs({ ctx }: { ctx: any }) {
  const sess = useSession(ctx); const all = useBank(ctx); const [, bump] = useBump();
  if (sess) return sess; if (!all) return <Skel />;
  const lst = R2.srsList(BYID), due = R2.dueList(BYID), now = Date.now();
  const labels = R2.IV.map((d: number) => d === 1 ? tr('1 day', 'يوم') : d === 7 ? tr('1 week', 'أسبوع') : tr(d + ' days', d + ' يوم'));
  const stage = labels.map((l: string, i: number) => ({ l, n: lst.filter((x: any) => (x.b || 0) === i).length }));
  const mx = Math.max(1, ...stage.map((s: any) => s.n));
  const soon = lst.filter((x: any) => x.d > now && x.d <= now + R2.DAY).length;
  const week = lst.filter((x: any) => x.d > now + R2.DAY && x.d <= now + 7 * R2.DAY).length;
  const html = '<div class="fade">' + r2Tabs('srs') + '<div class="r2-hero"><div class="r2-row"><div><h1>🔁 ' + tr('Spaced mistake review', 'مراجعة الأخطاء بالتكرار المتباعد') + '</h1>' +
    '<div class="rf-mini">' + tr('A wrong answer comes back after 1 day, then 3 days, 1 week, 2 weeks and a month. Get it right each time and it graduates.', 'السؤال الغلط بيرجعلك بعد يوم، بعدين ٣ أيام، أسبوع، أسبوعين وشهر. لما تجاوبه صح كل مرة بيتخرّج.') + '</div></div>' +
    '<div class="r2-big">' + nfmt(due.length) + '<small> ' + tr('due now', 'مستحق دلوقتي') + '</small></div></div>' +
    '<div class="row wrap mt"><button class="btn big" data-act="r2SrsStart"' + (due.length ? '' : ' disabled') + '>▶ ' + tr('Review now', 'راجع دلوقتي') + ' (' + nfmt(Math.min(20, due.length)) + ')</button></div></div>' +
    '<div class="r2-grid mt2"><div class="r2-kpi"><div class="v">' + nfmt(lst.length) + '</div><div class="k">' + tr('Tracked mistakes', 'أخطاء متابَعة') + '</div></div>' +
    '<div class="r2-kpi"><div class="v">' + nfmt(soon) + '</div><div class="k">' + tr('Becoming due in 24h', 'هتستحق خلال ٢٤ ساعة') + '</div></div>' +
    '<div class="r2-kpi"><div class="v">' + nfmt(week) + '</div><div class="k">' + tr('Becoming due this week', 'هتستحق الأسبوع ده') + '</div></div>' +
    '<div class="r2-kpi"><div class="v">' + nfmt(S.srsGrad || 0) + '</div><div class="k">' + tr('Graduated', 'اتخرّجت') + '</div></div></div>' +
    '<div class="card mt2"><h3>' + tr('Review stages', 'مراحل المراجعة') + '</h3>' + stage.map((s: any) => '<div class="r2-stage"><span class="n">' + esc(s.l) + '</span><div class="bar"><i style="width:' + Math.round((100 * s.n) / mx) + '%"></i></div><b>' + nfmt(s.n) + '</b></div>').join('') + '</div>' +
    '<div class="card mt2"><h3>' + tr('Due now', 'المستحقة دلوقتي') + '</h3>' + (due.length ? '<div class="mt">' + due.slice(0, 10).map((x: any) => '<div class="li"><div class="t"><b style="font-weight:600">' + esc(RF.qText(x.q)).slice(0, 110) + '</b><span>' + esc(RF.chName(METAR, x.q.tp)) + '</span></div></div>').join('') + '</div>' : '<div class="empty">' + (lst.length ? tr('Nothing due. Come back later.', 'مفيش حاجة مستحقة. ارجع بعدين.') : tr('No mistakes yet. Wrong answers will show up here.', 'مفيش أخطاء لسه. الأسئلة الغلط هتظهر هنا.')) + '</div>') + '</div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

function r2StatsCalc() {
  const tpCh: Record<string, string> = {};
  Object.keys(CHAPTERS()).forEach((n) => (CHAPTERS()[n].topics || []).forEach((t) => { tpCh[t] = n; }));
  const subs = subjectsForL(), chs: Record<string, any> = {};
  ALL.forEach((q) => {
    const n = tpCh[q.tp]; if (!n || !subs.includes(CHAPTERS()[n].sub)) return;
    const c = chs[n] || (chs[n] = { n, sub: CHAPTERS()[n].sub, tot: 0, seen: 0, c: 0, w: 0, m: 0 });
    c.tot++;
    const s = S.q[q.id];
    if (s && (s.n || 0) > 0) { c.seen++; c.c += s.c || 0; c.w += s.w || 0; if (s.streak >= 2) c.m++; }
  });
  return { chs, subs };
}
function Stats({ ctx }: { ctx: any }) {
  const sess = useSession(ctx); const all = useBank(ctx); const [, bump] = useBump();
  if (sess) return sess; if (!all) return <Skel />;
  const st = r2StatsCalc();
  const acc = (o: any) => (o.c + o.w) ? Math.round((100 * o.c) / (o.c + o.w)) : null;
  const subRows = st.subs.map((sub) => {
    const l = Object.values(st.chs).filter((c: any) => c.sub === sub) as any[];
    const o = l.reduce((a, c) => ({ tot: a.tot + c.tot, seen: a.seen + c.seen, c: a.c + c.c, w: a.w + c.w, m: a.m + c.m }), { tot: 0, seen: 0, c: 0, w: 0, m: 0 });
    return Object.assign({ sub }, o);
  });
  const weak = (Object.values(st.chs) as any[]).filter((c) => c.c + c.w >= 5).sort((a, b) => (acc(a) || 0) - (acc(b) || 0)).slice(0, 4);
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * R2.DAY), k = dkey(d), v: any = (S.days && S.days[k]) || {}; days.push({ k, a: v.a || 0, p: v.p || 0, w: d.toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en', { weekday: 'short' }) }); }
  const mxd = Math.max(1, ...days.map((d) => d.a));
  const wa = days.reduce((a, d) => a + d.a, 0);
  const accAll = S.ans ? Math.round((100 * (S.cor || 0)) / S.ans) : 0;
  const html = '<div class="fade">' + r2Tabs('stats') + '<div class="r2-hero"><h1>📊 ' + tr('My stats', 'إحصائياتي') + '</h1><div class="rf-mini">' + tr('Your level in each subject and your weakest chapters.', 'مستواك في كل مادة وأضعف الشابترات عندك.') + '</div></div>' +
    '<div class="r2-grid mt2"><div class="r2-kpi"><div class="v">' + nfmt(wa) + '</div><div class="k">' + tr('Answers, last 7 days', 'إجابات آخر ٧ أيام') + '</div></div>' +
    '<div class="r2-kpi"><div class="v">' + nfmt(accAll) + '%</div><div class="k">' + tr('Overall accuracy', 'الدقة الإجمالية') + '</div></div>' +
    '<div class="r2-kpi"><div class="v">' + nfmt(R2.masteredN()) + '</div><div class="k">' + tr('Mastered questions', 'أسئلة متقنة') + '</div></div>' +
    '<div class="r2-kpi"><div class="v">🔥 ' + nfmt(S.streak || 0) + '</div><div class="k">' + tr('Day streak', 'أيام متتالية') + '</div></div></div>' +
    '<div class="card mt2"><h3>' + tr('This week', 'الأسبوع ده') + '</h3><div class="r2-bars">' + days.map((d) => '<div class="r2-bar"><em>' + nfmt(d.a) + '</em><i style="height:' + Math.max(3, Math.round((100 * d.a) / mxd)) + '%"></i><span>' + esc(d.w) + '</span></div>').join('') + '</div></div>' +
    '<div class="card mt2"><h3>' + tr('By subject', 'حسب المادة') + '</h3>' + subRows.map((r) => { const a = acc(r), cov = r.tot ? Math.round((100 * r.seen) / r.tot) : 0; return '<div class="mt"><div class="row sb"><b>' + (SUBJECTS()[r.sub].ic || '') + ' ' + esc(RF.subName(METAR, r.sub)) + '</b><b>' + (a === null ? '—' : nfmt(a) + '%') + '</b></div><div class="bar mt"><i style="width:' + (a || 0) + '%"></i></div><div class="rf-mini mt">' + tr('Covered', 'غطيت') + ' ' + nfmt(cov) + '% · ' + nfmt(r.seen) + '/' + nfmt(r.tot) + ' · ' + tr('Mastered', 'متقن') + ' ' + nfmt(r.m) + '</div></div>'; }).join('') + '</div>' +
    '<div class="card mt2"><h3>🎯 ' + tr('Weakest chapters', 'أضعف الشابترات') + '</h3>' + (weak.length ? weak.map((c) => '<div class="r2-row mt"><div><b style="font-weight:600">' + esc(tr(CHAPTERS()[c.n].en, CHAPTERS()[c.n].ar)) + '</b><div class="rf-mini">' + esc(RF.subName(METAR, c.sub)) + ' · ' + nfmt(acc(c)) + '%</div></div><button class="btn sm" data-act="r2Prac" data-ch="' + c.n + '">' + tr('Practice', 'تدرّب') + '</button></div>').join('') : '<div class="empty">' + tr('Answer at least 5 questions in a chapter to see it here.', 'جاوب ٥ أسئلة على الأقل في شابتر عشان يظهر هنا.') + '</div>') + '</div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

function Badges({ ctx }: { ctx: any }) {
  // Badges are computed from local/cloud state only (S) - no need to wait
  // for the multi-MB question bank. Render instantly; bank warms in background.
  const [, bump] = useBump();
  useEffect(() => { R2.ensure(); R2.checkBadges(); }, []);
  const got = R2.BADGES.filter((b: any) => S.badges[b.id]).length;
  const html = '<div class="fade">' + r2Tabs('badges') + '<div class="r2-hero"><div class="r2-row"><div><h1>🏅 ' + tr('Badges', 'الشارات والإنجازات') + '</h1><div class="rf-mini">' + tr('Earn badges as you study and share them with friends.', 'اكسب شارات وإنت بتذاكر وشاركها مع صحابك.') + '</div></div><div class="r2-big">' + nfmt(got) + '<small>/' + nfmt(R2.BADGES.length) + '</small></div></div></div>' +
    '<div class="r2-bd mt2">' + R2.BADGES.map((b: any) => {
      const on = !!S.badges[b.id], v = Math.min(b.v(), b.t), pct = Math.round((100 * v) / b.t);
      return '<div class="r2-b' + (on ? ' on' : '') + '">' + R2.bimg(b.id) + '<b>' + esc(tr(b.en, b.ar)) + '</b><small>' + esc(tr(b.de, b.da)) + '</small>' +
        (on ? '<button class="btn sm" data-act="r2Share" data-b="' + b.id + '">' + tr('Share', 'شارك') + '</button>' : '<div class="bar"><i style="width:' + pct + '%"></i></div><small>' + nfmt(v) + ' / ' + nfmt(b.t) + '</small>') + '</div>';
    }).join('') + '</div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

function dcRows(list: any[]) {
  return list.map((p, i) => '<div class="lrow' + (p.uid === S.uid ? ' me' : '') + (i === 0 ? ' top' : '') + '" data-act="pv" data-u="' + esc(p.uid) + '"><span class="rank r' + (i < 3 ? i + 1 : '') + '">' + nfmt(i + 1) + '</span>' + avatarH(cleanName(p.name), '', undefined, p.av, p.avm ? p.uid : null) + '<div class="n">' + esc(cleanName(p.name)) + (p.uid === S.uid ? ' <span class="tag">' + tr('You', 'أنت') + '</span>' : '') + '<small>' + fmt(p.dt || 0) + '</small></div><div class="p">' + nfmt(p.ds) + '<small>/5</small></div></div>').join('');
}
function Daily({ ctx }: { ctx: any }) {
  const sess = useSession(ctx); const all = useBank(ctx); const [, bump] = useBump();
  const [board, setBoard] = useState<string | null>(null);
  const d = R2.today(), mine = S.dchal && S.dchal[d];
  useEffect(() => {
    if (!all) return;
    (async () => {
      try {
        if (mine && !mine.pushed) await R2.pushDaily();
        const l = await R2.loadDaily();
        setBoard(l.length ? '<div class="lb">' + dcRows(l) + '</div>' : '<div class="empty">' + tr('No one has finished today yet. Be the first!', 'محدش خلّص النهارده لسه. كون أول واحد!') + '</div>');
      } catch (e) { setBoard('<div class="empty">' + tr('Could not load the leaderboard. Check your connection.', 'مقدرناش نحمّل اللوحة. اتأكد من النت.') + '</div>'); }
    })();
  }, [all]);
  if (sess) return sess; if (!all) return <Skel />;
  R2.ensure();
  const sum = Object.keys(S.dchal || {}).length;
  const html = '<div class="fade"><div class="r2-hero"><div class="r2-row"><div><h1>⚔️ ' + tr('Daily challenge', 'التحدي اليومي') + '</h1><div class="rf-mini">' + tr('The same 5 questions for everyone today. One attempt. Resets at midnight Cairo time.', 'نفس الـ٥ أسئلة للكل النهارده. محاولة واحدة. بيتجدد منتصف الليل بتوقيت القاهرة.') + '</div></div>' +
    (mine ? '<div class="r2-big">' + nfmt(mine.s) + '/5<small> · ' + fmt(mine.t) + '</small></div>' : '<span class="r2-pill">' + (() => { const dt = new Date(d + 'T00:00:00'); return isNaN(dt.getTime()) ? d : dt.toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' }); })() + '</span>') + '</div>' +
    '<div class="row wrap mt">' + (mine ? '<span class="chip">✅ ' + tr('Done for today', 'خلصت النهارده') + '</span>' : '<button class="btn big" data-act="r2Daily">▶ ' + tr('Start the challenge', 'ابدأ التحدي') + '</button>') + '<span class="chip">' + tr('Days completed', 'أيام كمّلتها') + ': ' + nfmt(sum) + '</span></div></div>' +
    (!S.accountKey ? '<div class="card mt2"><div class="rf-mini">ℹ️ ' + tr('Sign in with Google to appear on the leaderboard.', 'سجّل دخول بجوجل عشان تظهر في لوحة المتصدرين.') + '</div></div>' : '') +
    '<div class="card mt2"><h3>🏆 ' + tr("Today's leaderboard", 'متصدرين النهارده') + '</h3><div id="r2Board" class="mt">' + (board || '<div class="empty">' + tr('Loading…', 'جاري التحميل…') + '</div>') + '</div></div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

function SavedView({ ctx }: { ctx: any }) {
  const sess = useSession(ctx); const all = useBank(ctx); const [n, bumpN] = useBump();
  const [filt, setFilt] = useState({ sub: 'all', ch: 'all' });
  if (sess) return sess; if (!all) return <Skel />;
  RF.ensureState();
  const allS = rfSavedList();
  const subs = [...new Set(allS.filter((x) => x.q).map((x) => (RF.chapterOf(METAR, x.q!.tp) || {}).sub).filter(Boolean))] as string[];
  let list = allS;
  if (filt.sub !== 'all') list = list.filter((x) => x.q && (RF.chapterOf(METAR, x.q.tp) || {}).sub === filt.sub);
  if (filt.ch !== 'all') list = list.filter((x) => x.q && String((RF.chapterOf(METAR, x.q.tp) || {}).ch) === String(filt.ch));
  const avail = list.filter((x) => x.q), gone = list.filter((x) => !x.q);
  const chOpts = filt.sub === 'all' ? [] : subChaptersL(filt.sub);
  const item = (x: any) => {
    if (!x.q) return '<div class="li"><div class="t"><b>' + tr('Not loaded yet', 'لسه مش متحمّل') + '</b><span>' + tr('Tap Open to load it. If it was removed from the bank you will see a note.', 'اضغط فتح عشان يتحمّل. لو كان اتشال من البنك هتظهرلك ملاحظة.') + '</span></div><div class="row"><button class="btn sm" data-act="rfSavedOpen" data-q="' + esc(x.qid) + '">' + tr('Open', 'فتح') + '</button><button class="btn ghost sm" data-rf-save="' + esc(x.qid) + '">' + tr('Delete', 'حذف') + '</button></div></div>';
    const q = x.q;
    return '<div class="li"><div class="t"><b style="font-weight:600">' + esc(RF.qText(q)).slice(0, 110) + '</b><span>' + esc(RF.subName(METAR, (RF.chapterOf(METAR, q.tp) || {}).sub)) + ' · ' + esc(RF.chName(METAR, q.tp)) + ' · ' + esc((TYPES() as any)[q.t] ? (TYPES() as any)[q.t].en : q.t) + ' · ' + new Date(x.at).toLocaleDateString(L() === 'ar' ? 'ar-EG' : 'en-GB') + '</span></div><div class="row"><button class="btn sm" data-act="rfSavedOpen" data-q="' + esc(x.qid) + '">' + tr('Open', 'فتح') + '</button>' + RF.starBtn(x.qid) + '</div></div>';
  };
  const body =
    '<div class="row wrap"><label class="rf-mini">' + tr('Subject', 'المادة') + '</label><select id="rfSvSub"><option value="all">' + tr('All subjects', 'كل المواد') + '</option>' + subs.map((s) => '<option value="' + s + '"' + (filt.sub === s ? ' selected' : '') + '>' + esc(RF.subName(METAR, s)) + '</option>').join('') + '</select>' +
    (chOpts.length ? '<label class="rf-mini">' + tr('Chapter', 'الشابتر') + '</label><select id="rfSvCh"><option value="all">' + tr('All chapters', 'كل الشابترات') + '</option>' + chOpts.map((n2) => '<option value="' + n2 + '"' + (String(filt.ch) === String(n2) ? ' selected' : '') + '>' + esc(chLabel(n2)) + '</option>').join('') + '</select>' : '') + '</div>' +
    '<div class="row wrap mt"><label class="rf-mini"><input type="checkbox" id="rfSvAuto"' + (S.savedAutoRemove ? ' checked' : '') + '> ' + tr('Remove a question from saved after I answer it correctly', 'شيل السؤال من المحفوظات بعد ما أحله صح') + '</label></div>' +
    (allS.length === 0
      ? '<div class="card mt2 empty"><h3>⭐ ' + tr('No saved questions yet', 'لسه محفظتش أي سؤال') + '</h3><p>' + tr('While reviewing, tap the star ☆ next to any question to save it here.', 'وأنت بتراجع، اضغط على النجمة ☆ جنب أي سؤال عشان يتحفظ هنا.') + '</p><button class="btn mt" data-go="study">' + tr('Go to Study', 'روح للمذاكرة') + '</button></div>'
      : '<div class="mt">' + avail.map(item).join('') + gone.map(item).join('') + '</div>');
  const html = '<div class="fade">' + r2Tabs('saved') + '<h1>⭐ ' + tr('My saved questions', 'أسئلتي المحفوظة') + '</h1><div class="sub">' + tr('Saved questions', 'الأسئلة المحفوظة') + ' · <b>' + allS.length + '</b></div>' +
    '<div class="row wrap mt2"><button class="btn big" data-act="rfSavedStart"' + (allS.filter((x) => x.q).length ? '' : ' disabled') + '>▶ ' + tr('Start a session from saved', 'ابدأ جلسة من المحفوظات') + ' (' + allS.filter((x) => x.q).length + ')</button><button class="btn ghost" data-go="study">' + tr('Study', 'المذاكرة') + '</button></div>' +
    '<div class="mt2">' + body + '</div></div>';
  return <HtmlShell ctx={ctx} html={html} bump={bumpN} bind={(root) => {
    const ss = root.querySelector('#rfSvSub') as HTMLSelectElement | null;
    if (ss) ss.onchange = (e: any) => setFilt({ sub: e.target.value, ch: 'all' });
    const sc = root.querySelector('#rfSvCh') as HTMLSelectElement | null;
    if (sc) sc.onchange = (e: any) => setFilt((f) => ({ ...f, ch: e.target.value }));
    const au = root.querySelector('#rfSvAuto') as HTMLInputElement | null;
    if (au) au.onchange = (e: any) => { S.savedAutoRemove = !!e.target.checked; save(); };
  }} />;
}
function ProgressTab({ ctx, arg }: { ctx: any; arg?: string }) {
  const t = arg && ['srs', 'stats', 'badges', 'saved'].includes(arg) ? arg : 'srs';
  if (t === 'stats') return <Stats ctx={ctx} />;
  if (t === 'badges') return <Badges ctx={ctx} />;
  if (t === 'saved') return <SavedView ctx={ctx} />;
  return <Srs ctx={ctx} />;
}

/* ================= admin ================= */
const ADMIN_KEYS = ['محمدعبدالله', 'محمدالشاذلي'];
const isOwner = () => ADMIN_KEYS.includes(S.accountKey);
const isAdminL = () => isOwner() || !!S.admFlag;
const YCOL: any = { y1: '#1e50d8', y2: '#2f6bff', y3: '#5b8cff', y4: '#8fb0ff', y5: '#c3d3ff' };
const QTYPE: any = { d: ['Definitions', 'تعريفات'], c: ['Complete', 'أكمل'], m: ['MCQ', 'اختيار'], t: ['True/False', 'صح/خطأ'], s: ['Short', 'مقالي'], x: ['Compare', 'مقارنة'] };
function admPlayers(ADM: any) { return Object.keys(ADM.players || {}).map((k) => Object.assign({ uid: k }, ADM.players[k], { year: ADM.players[k].year || 'y5' })); }
function admOn(p: any) { return Number(p.seen) > 0 && Date.now() - Number(p.seen) < 60000; }
function admYName(k: string) { const y = YEARS.find((x) => x.k === k); return y ? tr(y.en, y.ar) : k; }
function admSubStats() {
  return Object.keys(SUBJECTS()).map((s) => {
    const chs = subChaptersL(s); const tops = new Set<string>();
    chs.forEach((n) => CHAPTERS()[n].topics.forEach((k) => tops.add(k)));
    const qs = ALL.filter((q) => tops.has(q.tp)); const by: any = {};
    qs.forEach((q) => (by[q.t] = (by[q.t] || 0) + 1));
    return { key: s, yr: SUBJECTS()[s].yr, en: SUBJECTS()[s].en, ar: SUBJECTS()[s].ar, ic: SUBJECTS()[s].ic, chs, n: qs.length, by };
  });
}
function hbars(items: any[], max?: number) { const m = max || Math.max(1, ...items.map((i) => i.v)); return items.map((i) => '<div style="margin:10px 0"><div class="row sb" style="font-size:13px;gap:8px"><span>' + i.l + '</span><b>' + nfmt(i.v) + '</b></div><div class="bar" style="margin-top:5px"><i style="display:block;height:100%;width:' + Math.max(2, Math.round((100 * i.v) / m)) + '%;background:' + (i.c || 'var(--primary)') + ';border-radius:99px"></i></div></div>').join(''); }
function vbars(items: any[]) { const m = Math.max(1, ...items.map((i) => i.v)); return '<div style="display:flex;align-items:flex-end;gap:10px;height:170px;padding-top:10px">' + items.map((i) => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0"><b style="font-size:13px;margin-bottom:4px">' + nfmt(i.v) + '</b><div style="width:100%;max-width:56px;height:' + Math.max(3, Math.round((120 * i.v) / m)) + 'px;border-radius:10px 10px 4px 4px;background:linear-gradient(180deg,' + (i.c || 'var(--primary)') + ',color-mix(in srgb,' + (i.c || 'var(--primary)') + ' 45%,transparent))"></div><span class="sub" style="font-size:11px;margin-top:6px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">' + i.l + '</span></div>').join('') + '</div>'; }
function donut(items: any[], center: string[]) {
  const tot = items.reduce((a, b) => a + b.v, 0) || 1; let off = 0; const R = 52, C = 2 * Math.PI * R;
  const arcs = items.map((i) => { const len = (C * i.v) / tot; const s = '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + i.c + '" stroke-width="18" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + -off + '" transform="rotate(-90 70 70)"/>'; off += len; return s; }).join('');
  return '<div class="row" style="gap:18px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 140 140" width="150" height="150"><circle cx="70" cy="70" r="' + R + '" fill="none" stroke="var(--surface-3)" stroke-width="18"/>' + arcs + '<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">' + center[0] + '</text><text x="70" y="86" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">' + center[1] + '</text></svg><div style="flex:1;min-width:140px">' + items.map((i) => '<div class="row sb" style="font-size:13px;margin:6px 0"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + i.c + ';margin-inline-end:7px"></i>' + i.l + '</span><b>' + nfmt(i.v) + '</b></div>').join('') + '</div></div>';
}
function kpi(label: string, val: any, sub?: string) { return '<div class="card stat"><div class="k">' + label + '</div><div class="v">' + val + '</div>' + (sub ? '<div class="sub" style="margin-top:2px">' + sub + '</div>' : '') + '</div>'; }
function admRow(ADM: any, p: any, i?: number, key?: string) { const acc = p.ans ? Math.round((100 * p.cor) / p.ans) : 0; return '<div class="lrow' + (i === 0 ? ' top' : '') + '" data-act="admu" data-u="' + esc(p.uid) + '">' + (i === undefined ? '' : '<span class="rank r' + (i < 3 ? i + 1 : '') + '">' + (i + 1) + '</span>') + avatarH(p.name, '', admOn(p), p.av, p.avm ? p.uid : null) + '<div class="n">' + esc(p.name || '?') + (ADM.admins[p.uid] ? ' <span class="tag">' + tr('Admin', 'مشرف') + '</span>' : '') + '<small>' + esc(admYName(p.year)) + ' · ' + tr('Level', 'المستوى') + ' ' + (p.lvl || lvlOf(p.pts || 0)) + ' · ' + acc + '%</small></div><div class="p">' + nfmt(key === 'v' ? p.v : p.pts || 0) + '<small>pts</small></div></div>'; }
function admTabs(ADM: any) { const Ts = [['overview', 'Overview', 'نظرة عامة'], ['members', 'Members', 'الأعضاء'], ['boards', 'Leaderboards', 'المتصدرون'], ['content', 'Content', 'المحتوى'], ['notify', 'Notifications', 'الإشعارات'], ['inbox', 'Messages', 'الرسائل']]; const unread = Object.values(ADM.msgs || {}).filter((m: any) => !m.r).length; return '<div class="seg" style="overflow:auto;max-width:100%">' + Ts.map((t) => '<button class="' + (ADM.tab === t[0] ? 'on' : '') + '" data-act="adtab" data-v="' + t[0] + '">' + tr(t[1], t[2]) + (t[0] === 'inbox' && unread ? ' (' + unread + ')' : '') + '</button>').join('') + '</div>'; }
function admInboxH(A: any) {
  const list = Object.keys(A.msgs || {}).map((k) => Object.assign({ id: k }, (A.msgs || {})[k])).sort((a: any, b: any) => (b.ts || 0) - (a.ts || 0));
  if (!list.length) return '<div class="card empty mt2"><p>' + tr('No messages yet', 'مفيش رسائل لسه') + '</p></div>';
  return '<div class="mt2">' + list.map((m: any) => '<div class="card mt" style="' + (m.r ? '' : 'border-inline-start:3px solid var(--primary);') + '"><div class="row sb" style="gap:8px;flex-wrap:wrap"><div><b>' + (m.u ? esc(m.n || '?') + (m.y ? ' <small>· ' + esc(admYName(m.y)) + '</small>' : '') : '<span class="tag">' + tr('Anonymous', 'مجهول') + '</span>') + '</b> <small class="sub">' + new Date(m.ts || 0).toLocaleString() + '</small></div>' + (m.r ? '' : '<span class="tag">' + tr('New', 'جديدة') + '</span>') + '</div><p style="white-space:pre-wrap;margin:10px 0">' + esc(String(m.t || '')) + '</p><div class="row" style="gap:8px;flex-wrap:wrap">' + (m.r ? '' : '<button class="btn sm" data-act="msgrd" data-id="' + m.id + '">' + tr('Mark read', 'تمت القراءة') + '</button>') + (m.u ? '<button class="btn sm" data-act="admnote" data-u="' + esc(m.u) + '">' + tr('Reply by notification', 'رد بإشعار') + '</button>' : '') + '<button class="btn sm danger" data-act="msgdel" data-id="' + m.id + '">' + tr('Delete', 'حذف') + '</button></div></div>').join('') + '</div>';
}
function admYearSeg(cur: string, act: string, all?: boolean) { return '<div class="seg" style="overflow:auto;max-width:100%">' + (all ? '<button class="' + (cur === 'all' ? 'on' : '') + '" data-act="' + act + '" data-v="all">' + tr('All', 'الكل') + '</button>' : '') + YEARS.map((y) => '<button class="' + (cur === y.k ? 'on' : '') + '" data-act="' + act + '" data-v="' + y.k + '">' + esc(tr(y.en, y.ar)) + '</button>').join('') + '</div>'; }
function admOverview(ADM: any) {
  const P = admPlayers(ADM), subs = admSubStats(), now = Date.now();
  const on = P.filter(admOn).length, d1 = P.filter((p: any) => now - Number(p.seen || 0) < 864e5).length, d7 = P.filter((p: any) => now - Number(p.seen || 0) < 7 * 864e5).length;
  const ans = P.reduce((a: number, p: any) => a + (p.ans || 0), 0), cor = P.reduce((a: number, p: any) => a + (p.cor || 0), 0), pts = P.reduce((a: number, p: any) => a + (p.pts || 0), 0);
  const wk = weekKey(), wkAct = P.filter((p: any) => p.wk === wk && p.wp > 0).length;
  const nch = Object.keys(CHAPTERS()).length, nq = ALL.length;
  const YSH: any = { y1: ['Sec 1', 'أولى ثانوي'], y2: ['Sec 2', 'ثانية ثانوي'], y3: ['Sec 3', 'ثالثة ثانوي'], y4: ['Inst 1', 'أولى معهد'], y5: ['Inst 2', 'ثانية معهد'] };
  const byYear = YEARS.map((y) => ({ k: y.k, l: tr(YSH[y.k][0], YSH[y.k][1]), v: P.filter((p: any) => p.year === y.k).length, c: YCOL[y.k] }));
  const types: any = {}; ALL.forEach((q) => (types[q.t] = (types[q.t] || 0) + 1));
  const tcol = ['#1e50d8', '#2f6bff', '#5b8cff', '#8fb0ff', '#c3d3ff', '#6b7fb0'];
  const tItems = Object.keys(QTYPE).filter((k) => types[k]).map((k, i) => ({ l: tr(QTYPE[k][0], QTYPE[k][1]), v: types[k], c: tcol[i % 6] }));
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(now - i * 864e5); const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); days.push({ l: d.toLocaleDateString(S.ar ? 'ar-EG' : 'en-GB', { weekday: 'short' }), v: P.filter((p: any) => Number(p.seen) >= a && Number(p.seen) < a + 864e5).length, c: 'var(--primary)' }); }
  const top = P.slice().sort((a: any, b: any) => (b.pts || 0) - (a.pts || 0)).slice(0, 5);
  return '<div class="grid g4 mt2">' + kpi(tr('Members', 'الأعضاء'), nfmt(P.length), tr('registered', 'مسجل')) + kpi(tr('Online now', 'متصل الآن'), nfmt(on), nfmt(d1) + ' ' + tr('in 24h', 'في ٢٤ ساعة')) + kpi(tr('Active 7 days', 'نشط ٧ أيام'), nfmt(d7), nfmt(wkAct) + ' ' + tr('scored this week', 'حققوا نقاط الأسبوع')) + kpi(tr('Total points', 'إجمالي النقاط'), nfmt(pts)) + '</div>' +
    '<div class="card mt2 admon"><h3><span class="dot"></span>' + tr('Online now', 'متصل الآن') + ' · ' + nfmt(on) + '</h3>' + (on ? P.filter(admOn).sort((x: any, y: any) => (y.pts || 0) - (x.pts || 0)).map((x: any) => admRow(ADM, x)).join('') : '<div class="sub">' + tr('Nobody is online right now', 'مفيش حد أونلاين دلوقتي') + '</div>') + '</div>' +
    '<div class="grid g4 mt">' + kpi(tr('Years', 'السنوات'), YEARS.length) + kpi(tr('Subjects', 'المواد'), Object.keys(SUBJECTS()).length, nfmt(nch) + ' ' + tr('chapters', 'شابتر')) + kpi(tr('Questions', 'الأسئلة'), nfmt(nq)) + kpi(tr('Answers / accuracy', 'الإجابات / الدقة'), nfmt(ans), (ans ? Math.round((100 * cor) / ans) : 0) + '% ' + tr('correct', 'صحيحة')) + '</div>' +
    '<div class="grid g2 mt2"><div class="card"><h3>' + tr('Members per year', 'الأعضاء في كل سنة') + '</h3>' + vbars(byYear) + '</div><div class="card"><h3>' + tr('Last seen — last 7 days', 'آخر ظهور — آخر ٧ أيام') + '</h3>' + vbars(days) + '</div></div>' +
    '<div class="grid g2 mt"><div class="card"><h3>' + tr('Questions by type', 'الأسئلة حسب النوع') + '</h3>' + donut(tItems, [nfmt(nq), tr('questions', 'سؤال')]) + '</div><div class="card"><h3>' + tr('Questions per subject', 'الأسئلة في كل مادة') + '</h3>' + hbars(subs.slice().sort((a, b) => b.n - a.n).map((s) => ({ l: s.ic + ' ' + esc(tr(s.en, s.ar)), v: s.n, c: YCOL[s.yr] }))) + '</div></div>' +
    '<div class="card mt"><h3>' + tr('Top 5 overall', 'أفضل ٥ لاعبين') + '</h3><div class="mt">' + top.map((p: any, i: number) => admRow(ADM, p, i)).join('') + '</div></div>';
}
function admMembersH(ADM: any) {
  let P = admPlayers(ADM); const q = ADM.q.trim().toLowerCase();
  if (ADM.fy !== 'all') P = P.filter((p: any) => p.year === ADM.fy);
  if (q) P = P.filter((p: any) => String(p.name || '').toLowerCase().includes(q));
  P.sort((a: any, b: any) => (b.pts || 0) - (a.pts || 0));
  return '<div class="row mt2" style="gap:10px;flex-wrap:wrap">' + admYearSeg(ADM.fy, 'admfy', true) + '<input type="text" id="admq" placeholder="' + esc(tr('Search by name…', 'ابحث بالاسم…')) + '" value="' + esc(ADM.q) + '" style="flex:1;min-width:160px"></div><div class="sub mt">' + P.length + ' ' + tr('members', 'عضو') + '</div><div class="card mt">' + (P.length ? P.slice(0, 200).map((p: any, i: number) => admRow(ADM, p, i)).join('') : '<div class="empty">' + tr('No members', 'لا يوجد أعضاء') + '</div>') + '</div>';
}
function admBoardsH(ADM: any) {
  const wk = weekKey();
  let l = admPlayers(ADM).filter((p: any) => p.year === ADM.year).map((p: any) => Object.assign(p, { v: ADM.wk ? (p.wk === wk ? Number(p.wp) || 0 : 0) : p.pts || 0 }));
  l.sort((a: any, b: any) => b.v - a.v);
  return '<div class="row mt2" style="gap:10px;flex-wrap:wrap">' + admYearSeg(ADM.year, 'admby') + '<div class="seg"><button class="' + (ADM.wk ? '' : 'on') + '" data-act="admwk" data-v="0">' + tr('All-time', 'الكل') + '</button><button class="' + (ADM.wk ? 'on' : '') + '" data-act="admwk" data-v="1">' + tr('This week', 'الأسبوع') + '</button></div></div><div class="sub mt">' + l.length + ' ' + tr('players', 'لاعب') + '</div><div class="card mt">' + (l.length ? l.slice(0, 100).map((p: any, i: number) => admRow(ADM, p, i, 'v')).join('') : '<div class="empty">' + tr('No players in this year yet', 'لا يوجد لاعبون في هذه السنة بعد') + '</div>') + '</div>';
}
function admContentH(ADM: any) {
  const subs = admSubStats();
  return '<div class="grid g4 mt2">' + kpi(tr('Years', 'السنوات'), YEARS.length) + kpi(tr('Subjects', 'المواد'), subs.length) + kpi(tr('Chapters', 'الشباتر'), Object.keys(CHAPTERS()).length) + kpi(tr('Questions', 'الأسئلة'), nfmt(ALL.length)) + '</div>' +
    YEARS.map((y) => {
      const ss = subs.filter((s) => s.yr === y.k); const tot = ss.reduce((a, s) => a + s.n, 0); const mem = admPlayers(ADM).filter((p: any) => p.year === y.k).length;
      return '<div class="card mt2"><div class="row sb" style="flex-wrap:wrap;gap:8px"><h3 style="margin:0"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + YCOL[y.k] + ';margin-inline-end:8px"></i>' + esc(tr(y.en, y.ar)) + '</h3><span class="sub">' + ss.length + ' ' + tr('subjects', 'مواد') + ' · ' + nfmt(tot) + ' ' + tr('questions', 'سؤال') + ' · ' + mem + ' ' + tr('members', 'عضو') + '</span></div>' +
        (ss.length ? ss.map((s) => '<div class="card mt" style="background:var(--surface-2)"><div class="row sb" style="flex-wrap:wrap;gap:6px"><b>' + s.ic + ' ' + esc(tr(s.en, s.ar)) + '</b><span class="sub">' + s.chs.length + ' ' + tr('chapters', 'شابتر') + ' · ' + nfmt(s.n) + ' ' + tr('questions', 'سؤال') + '</span></div><div class="row mt" style="gap:6px;flex-wrap:wrap">' + Object.keys(s.by).map((k) => '<span class="tag">' + esc(tr((QTYPE[k] || [k, k])[0], (QTYPE[k] || [k, k])[1])) + ' ' + s.by[k] + '</span>').join('') + '</div><div class="mt">' + s.chs.map((n) => '<div class="row sb" style="font-size:13px;padding:5px 0;border-top:1px solid var(--border)"><span>' + esc(tr(CHAPTERS()[n].en, CHAPTERS()[n].ar)) + '</span><b>' + chCount(n) + '</b></div>').join('') + '</div></div>').join('') : '<div class="empty">' + tr('No subjects', 'لا توجد مواد') + '</div>') + '</div>';
    }).join('');
}
function admNotifyH(ADM: any) {
  const A = ADM.anns ? Object.keys(ADM.anns).map((k) => Object.assign({ id: k }, ADM.anns[k])).sort((a: any, b: any) => (b.ts || 0) - (a.ts || 0)) : [];
  const tgt = (a: any) => a.to === 'all' ? tr('All years', 'كل السنوات') : /^y\d$/.test(a.to) ? admYName(a.to) : ((ADM.players && ADM.players[a.to] && ADM.players[a.to].name) || a.to);
  return '<div class="card mt2"><h3>' + tr('Send a notification', 'إرسال إشعار') + '</h3><label class="sub mt">' + tr('To', 'إلى') + '</label><select id="annto"><option value="all">' + tr('All years', 'كل السنوات') + '</option>' + YEARS.map((y) => '<option value="' + y.k + '">' + esc(tr(y.en, y.ar)) + '</option>').join('') + (ADM.nuid ? '<option value="' + esc(ADM.nuid) + '" selected>' + esc(((ADM.players || {})[ADM.nuid] || {}).name || ADM.nuid) + '</option>' : '') + '</select><label class="sub mt">' + tr('Title', 'العنوان') + '</label><input type="text" id="anntitle" maxlength="80"><label class="sub mt">' + tr('Message', 'الرسالة') + '</label><textarea id="annbody" rows="4" maxlength="500"></textarea><button class="btn mt" data-act="annsend">' + icH('bell') + ' ' + tr('Send', 'إرسال') + '</button></div>' +
    '<div class="card mt2"><h3>' + tr('Sent notifications', 'الإشعارات المرسلة') + '</h3>' + (A.length ? A.map((a: any) => '<div class="li" style="align-items:flex-start"><div class="t"><b>' + esc(a.title || '') + '</b><span>' + esc(a.body || '') + '</span><span class="sub">→ ' + esc(tgt(a)) + ' · ' + new Date(a.ts || 0).toLocaleString(S.ar ? 'ar-EG' : 'en-GB') + '</span></div><button class="btn sm danger" data-act="anndel" data-id="' + esc(a.id) + '">' + icH('x') + '</button></div>').join('') : '<div class="empty">' + tr('Nothing sent yet', 'لم يتم إرسال شيء بعد') + '</div>') + '</div>';
}
function flatAnns(t: any) { const o: any = {}; Object.keys(t).forEach((g) => { if (g === 'u') { Object.keys(t.u).forEach((u) => Object.keys(t.u[u]).forEach((id) => (o['u/' + u + '/' + id] = t.u[u][id]))); } else Object.keys(t[g]).forEach((id) => (o[g + '/' + id] = t[g][id])); }); return o; }

function admAcctH(A: any, uid: string) {
  if (!A.accts) return '<div class="mt2" style="border-top:1px solid var(--border);padding-top:12px"><b>' + tr('Account & email', 'الحساب والإيميل') + '</b><div class="sub mt">' + tr('Unavailable until the database rules update is published.', 'غير متاح لحد ما يتنشر تحديث قواعد قاعدة البيانات.') + '</div></div>';
  const ks = Object.keys(A.accts).filter((k) => A.accts[k] && A.accts[k].uid === uid);
  const rows = ks.length ? ks.map((k) => {
    const a = A.accts[k]; const g = a.google && A.gmap ? A.gmap[a.google] : null;
    const email = g && g.email ? g.email : (a.google ? tr('Google linked, email not recorded yet', 'مربوط بجوجل، الإيميل مش متسجل بعد') : tr('Password only, no Google', 'باسورد فقط، مفيش جوجل'));
    return '<div class="li"><div class="t"><b>' + esc(a.name || k) + '</b><span class="sub" dir="ltr">' + esc(email) + '</span></div>' + (a.google ? '<span class="badge ok">Google ✓</span>' : '') + '</div>';
  }).join('') : '<div class="empty">' + tr('Guest account (not registered)', 'حساب ضيف (مش مسجل)') + '</div>';
  return '<div class="mt2" style="border-top:1px solid var(--border);padding-top:12px"><b>' + tr('Account & email', 'الحساب والإيميل') + '</b>' + rows +
    '<div class="row mt" style="gap:8px;flex-wrap:wrap;align-items:center"><input id="mgname" type="text" maxlength="20" placeholder="' + esc(tr('Name of the other account', 'اسم الحساب التاني')) + '" style="flex:1;min-width:140px"><button class="btn sm" data-act="admmerge" data-u="' + esc(uid) + '">' + tr('Merge into this member', 'دمج في العضو ده') + '</button></div><div class="sub mt">' + tr('The other account must be empty (0 points). Its Google/email will open this member account; its empty record is removed.', 'الحساب التاني لازم يكون فاضي (٠ نقطة). جوجل/الإيميل بتاعه هيفتح حساب العضو ده، وسجله الفاضي هيتمسح.') + '</div></div>';
}
function Admin({ ctx }: { ctx: any }) {
  const all = useBank(ctx); const [n, bump] = useBump();
  const ADM = useRef<any>({ admins: {}, tab: 'overview', year: 'y1', wk: false, q: '', fy: 'all', uid: null, players: null, anns: null, nuid: null, msgs: {} });
  const [member, setMember] = useState<any>(null);
  const refresh = async () => {
    if (!DB.ok()) return;
    try {
      const [pl, an, ad, ms] = await Promise.all([DB.get('/players'), DB.get('/anns').catch(() => null), DB.get('/admins').catch(() => null), DB.get('/msgs').catch(() => null)]);
      ADM.current.players = pl || {}; ADM.current.admins = ad || {}; ADM.current.anns = an ? flatAnns(an) : {}; ADM.current.msgs = ms || {};
    } catch (e) { ADM.current.players = ADM.current.players || {}; toast('<div>' + tr('Could not load data', 'تعذر تحميل البيانات') + '</div>', 3000); }
    bump();
  };
  useEffect(() => { if (isAdminL() && !ADM.current.players) refresh(); }, [all]);
  useEffect(() => {
    const uid = ADM.current.uid; if (!uid) { setMember(null); return; }
    (async () => {
      const p = (ADM.current.players || {})[uid] || {};
      const A2 = ADM.current;
      if (A2.accts === null || A2.accts === undefined) { try { const [ac, gm] = await Promise.all([DB.get('/accounts'), DB.get('/google')]); A2.accts = ac || {}; A2.gmap = gm || {}; } catch (e) { A2.accts = false; } }
      let P: any = null, I: any = null;
      try { [P, I] = await Promise.all([DB.get('/profiles/' + uid), DB.get('/pimg/' + uid)]); } catch (e) {}
      if (!P) P = { name: p.name || '?', lvl: p.lvl || 1, pts: p.pts || 0, ans: p.ans || 0, cor: p.cor || 0, year: p.year || 'y5', share: true };
      P = Object.assign({}, P, { name: P.name || p.name, pts: p.pts != null ? p.pts : P.pts, year: p.year || P.year });
      setMember({ uid, P, I: I || {}, p });
    })();
  }, [ADM.current.uid, n]);
  if (!isAdminL()) {
    return <HtmlShell ctx={ctx} html={'<div class="fade"><div class="card empty mt2"><h2>' + icH('shield') + '</h2><p>' + tr('This area is for administrators only.', 'هذه المنطقة للمشرفين فقط.') + '</p><p class="sub">' + tr('Your account key', 'مفتاح حسابك') + ': <code>' + esc(S.accountKey || '—') + '</code></p></div></div>'} bump={bump} />;
  }
  const A = ADM.current;
  (ACT as any).adtab = (el: HTMLElement) => { A.tab = el.dataset.v; A.uid = null; bump(); };
  (ACT as any).admfy = (el: HTMLElement) => { A.fy = el.dataset.v; bump(); };
  (ACT as any).admby = (el: HTMLElement) => { A.year = el.dataset.v; bump(); };
  (ACT as any).admwk = (el: HTMLElement) => { A.wk = el.dataset.v === '1'; bump(); };
  (ACT as any).admu = (el: HTMLElement) => { A.uid = el.dataset.u; bump(); };
  (ACT as any).admback = () => { A.uid = null; bump(); };
  (ACT as any).admref = () => { A.players = null; A.uid = null; refresh(); };
  (ACT as any).admnote = (el: HTMLElement) => { A.nuid = el.dataset.u; A.tab = 'notify'; A.uid = null; bump(); };
  (ACT as any).admadj = async (el: HTMLElement) => {
    if (!isAdminL()) return;
    const n2 = Math.floor(Number((document.getElementById('adjn') as HTMLInputElement).value));
    if (!(n2 > 0 && n2 <= 100000)) return toast('<div>' + tr('Enter a valid number of points', 'أدخل عدد نقاط صحيح') + '</div>', 2500);
    const d = n2 * Number(el.dataset.s), uid = el.dataset.u!;
    if (!confirm((d > 0 ? tr('Add ', 'إضافة ') + n2 : tr('Remove ', 'خصم ') + n2) + ' ' + tr('points?', 'نقطة؟'))) return;
    try { await DB.put('/adj/' + uid + '/a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), { d, r: String((document.getElementById('adjr') as HTMLInputElement).value || '').slice(0, 60), by: S.name || 'Admin', ts: Date.now() }); toast('<div>' + tr('Saved. It will apply when the member opens the app.', 'تم الحفظ. سيُطبَّق عند فتح العضو للتطبيق.') + '</div>', 3500); (document.getElementById('adjn') as HTMLInputElement).value = ''; } catch (e) { toast('<div>' + tr('Failed — check the rules were published', 'فشل — تأكد من نشر القواعد') + '</div>', 4000); }
  };
  (ACT as any).admmove = async (el: HTMLElement) => {
    if (!isAdminL()) return;
    const uid = el.dataset.u!, y = (document.getElementById('mvy') as HTMLSelectElement).value, p = (A.players || {})[uid] || {};
    if (y === (p.year || 'y5')) return toast('<div>' + tr('Already in this year', 'العضو في هذه السنة بالفعل') + '</div>', 2000);
    if (!confirm(tr('Move ', 'نقل ') + (p.name || '') + ' → ' + admYName(y) + '?')) return;
    try { const t = Date.now(); await DB.patch('/players/' + uid, { year: y, yearAt: t }); p.year = y; p.yearAt = t; toast('<div>' + tr('Moved', 'تم النقل') + '</div>', 2500); bump(); } catch (e) { toast('<div>' + tr('Failed — check the rules were published', 'فشل — تأكد من نشر القواعد') + '</div>', 4000); }
  };
  (ACT as any).admrole = async (el: HTMLElement) => {
    if (!isOwner()) return;
    const uid = el.dataset.u!, on = el.dataset.v === '1', p = (A.players || {})[uid] || {};
    if (!confirm((on ? tr('Make ', 'ترقية ') + (p.name || '') + tr(' an admin?', ' لمشرف؟') : tr('Remove admin access from ', 'إزالة الإشراف من ') + (p.name || '') + '?'))) return;
    try { if (on) { await DB.put('/admins/' + uid, { name: p.name || '', by: S.name || '', ts: Date.now() }); A.admins[uid] = { name: p.name }; } else { await DB.req('DELETE', '/admins/' + uid); delete A.admins[uid]; } toast('<div>' + tr('Saved', 'تم الحفظ') + '</div>', 2000); bump(); } catch (e) { toast('<div>' + tr('Failed — check the rules were published', 'فشل — تأكد من نشر القواعد') + '</div>', 4000); }
  };
  (ACT as any).admmerge = async (el: HTMLElement) => {
    if (!isAdminL()) return;
    const uid = el.dataset.u!;
    const nm = ((document.getElementById('mgname') as HTMLInputElement).value || '').trim();
    const key = accountKeyOf(nm);
    if (!key) return toast('<div>' + tr('Enter the other account name', 'اكتب اسم الحساب التاني') + '</div>', 2500);
    let acc: any = null;
    try { acc = await DB.get('/accounts/' + key); } catch (e) { return toast('<div>' + tr('Failed — check the rules were published', 'فشل — تأكد من نشر القواعد') + '</div>', 4000); }
    if (!acc) return toast('<div>' + tr('No account with this name', 'مفيش حساب بالاسم ده') + '</div>', 2500);
    if (acc.uid === uid) return toast('<div>' + tr('That is the same account', 'ده نفس الحساب') + '</div>', 2500);
    const op = (A.players || {})[acc.uid] || {};
    if ((op.pts || 0) > 0) return toast('<div>' + tr('That account has points — merging is only allowed into an empty account', 'الحساب ده فيه نقاط — الدمج مسموح بس لحساب فاضي') + '</div>', 4000);
    const me = (A.players || {})[uid] || {};
    if (!confirm(tr('Merge "', 'دمج "') + (acc.name || key) + tr('" into "', '" في "') + (me.name || uid) + '"?')) return;
    try {
      const t = Date.now();
      await DB.patch('/accounts/' + key, { uid });
      await DB.patch('/users/' + uid + '/state', { rev: t });
      await DB.patch('/users/' + uid + '/state/data', { resetAt: t });
      if (A.players && A.players[acc.uid]) { await DB.req('DELETE', '/players/' + acc.uid); delete A.players[acc.uid]; }
      if (A.accts && A.accts[key]) A.accts[key].uid = uid;
      toast('<div>' + tr('Merged. The member sees their full account on next app open.', 'تم الدمج. العضو هيشوف حسابه الكامل أول ما يفتح التطبيق.') + '</div>', 3500); bump();
    } catch (e) { toast('<div>' + tr('Failed — check the rules were published', 'فشل — تأكد من نشر القواعد') + '</div>', 4000); }
  };
  (ACT as any).msgrd = async (el: HTMLElement) => { if (!isAdminL()) return; const id = el.dataset.id!; try { await DB.patch('/msgs/' + id, { r: 1 }); if (A.msgs[id]) A.msgs[id].r = 1; bump(); } catch (e) {} };
  (ACT as any).msgdel = async (el: HTMLElement) => { if (!isAdminL() || !confirm(tr('Delete this message?', 'حذف الرسالة دي؟'))) return; const id = el.dataset.id!; try { await DB.req('DELETE', '/msgs/' + id); delete A.msgs[id]; bump(); } catch (e) {} };
  (ACT as any).annsend = async () => {
    if (!isAdminL()) return;
    const to = (document.getElementById('annto') as HTMLSelectElement).value, title = (document.getElementById('anntitle') as HTMLInputElement).value.trim(), body = (document.getElementById('annbody') as HTMLTextAreaElement).value.trim();
    if (!title || !body) return toast('<div>' + tr('Write a title and a message', 'اكتب عنوانًا ورسالة') + '</div>', 2500);
    const id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const path = /^u/.test(to) && to !== 'all' ? '/anns/u/' + to + '/' + id : '/anns/' + to + '/' + id;
    try { await DB.put(path, { to, title: title.slice(0, 80), body: body.slice(0, 500), by: S.name || 'Admin', ts: Date.now() }); A.nuid = null; A.anns = flatAnns((await DB.get('/anns')) || {}); toast('<div>' + tr('Notification sent', 'تم إرسال الإشعار') + '</div>', 2500); bump(); } catch (e) { toast('<div>' + tr('Failed — check the rules were published', 'فشل — تأكد من نشر القواعد') + '</div>', 4000); }
  };
  (ACT as any).anndel = async (el: HTMLElement) => { if (!isAdminL() || !confirm(tr('Delete this notification?', 'حذف هذا الإشعار؟'))) return; try { await DB.req('DELETE', '/anns/' + el.dataset.id); delete A.anns[el.dataset.id!]; bump(); } catch (e) {} };

  if (A.uid && member) {
    const uid = A.uid, p = member.p;
    const head = '<div class="fade"><button class="btn ghost sm" data-act="admback">' + tr('Back', 'رجوع') + '</button><div class="card mt2"><div class="row sb" style="flex-wrap:wrap;gap:10px"><div><h3 style="margin:0">' + tr('Manage member', 'إدارة العضو') + ': ' + esc(member.P.name || '?') + '</h3><div class="sub">' + esc(admYName(member.P.year)) + ' · <b>' + nfmt(p.pts || 0) + '</b> ' + tr('points', 'نقطة') + ' · ' + (admOn(p) ? tr('Online', 'متصل') : tr('Offline', 'غير متصل')) + '</div></div><button class="btn sm" data-act="admnote" data-u="' + esc(uid) + '">' + icH('bell') + ' ' + tr('Notify', 'إشعار') + '</button></div>' +
      '<div class="row mt" style="gap:8px;flex-wrap:wrap"><input id="adjn" type="number" min="1" max="100000" placeholder="' + esc(tr('Points', 'النقاط')) + '" style="width:120px;flex:none"><input type="text" id="adjr" maxlength="60" placeholder="' + esc(tr('Reason (optional)', 'السبب (اختياري)')) + '" style="flex:1;min-width:140px"><button class="btn sm" data-act="admadj" data-s="1" data-u="' + esc(uid) + '">+ ' + tr('Add', 'إضافة') + '</button><button class="btn sm danger" data-act="admadj" data-s="-1" data-u="' + esc(uid) + '">− ' + tr('Remove', 'خصم') + '</button></div><div class="sub mt">' + tr('Applied the next time the member opens the app.', 'يُطبَّق عند فتح العضو للتطبيق في المرة القادمة.') + '</div>' +
      '<div class="row mt2" style="gap:8px;flex-wrap:wrap;align-items:center"><b>' + tr('Academic year', 'السنة الدراسية') + ':</b><select id="mvy" style="width:auto;min-width:160px">' + YEARS.map((y) => '<option value="' + y.k + '"' + (y.k === (p.year || 'y5') ? ' selected' : '') + '>' + esc(tr(y.en, y.ar)) + '</option>').join('') + '</select><button class="btn sm" data-act="admmove" data-u="' + esc(uid) + '">' + tr('Move', 'نقل') + '</button></div>' +
      (isOwner() ? '<div class="row mt2" style="gap:8px;align-items:center"><b>' + tr('Admin access', 'صلاحية المشرف') + ':</b>' + (A.admins[uid] ? '<span class="tag">' + tr('Admin', 'مشرف') + '</span><button class="btn sm danger" data-act="admrole" data-u="' + esc(uid) + '" data-v="0">' + tr('Remove admin', 'إزالة الإشراف') + '</button>' : '<button class="btn sm" data-act="admrole" data-u="' + esc(uid) + '" data-v="1">' + icH('shield-check') + ' ' + tr('Make admin', 'ترقية لمشرف') + '</button>') + '</div>' : '') + admAcctH(A, uid) + '</div></div>';
    return <HtmlShell ctx={ctx} html={head + profileView(member.P, member.I, { own: false, online: admOn(p) }).replace('<div class="fade pf">', '<div class="fade pf mt2">')} bump={bump} />;
  }
  if (A.uid) return <Skel />;
  const body = !A.players || (!all && (A.tab === 'overview' || A.tab === 'content')) ? '<div class="sk mt2" style="height:260px"></div>' :
    A.tab === 'overview' ? admOverview(A) : A.tab === 'members' ? admMembersH(A) : A.tab === 'boards' ? admBoardsH(A) : A.tab === 'content' ? admContentH(A) : A.tab === 'inbox' ? admInboxH(A) : admNotifyH(A);
  const html = '<div class="fade adm"><div class="row sb" style="flex-wrap:wrap;gap:10px"><div><h1>' + icH('shield-check') + ' ' + tr('Admin Panel', 'لوحة الإدارة') + '</h1><div class="sub">' + tr('Platform overview and member management', 'نظرة شاملة على المنصة وإدارة الأعضاء') + '</div></div><button class="btn ghost sm" data-act="admref">' + tr('Refresh', 'تحديث') + '</button></div><div class="mt">' + admTabs(A) + '</div>' + body + '</div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} bind={(root) => {
    const q = root.querySelector('#admq') as HTMLInputElement | null;
    if (q) q.oninput = (e: any) => { A.q = e.target.value; const pos = e.target.selectionStart; bump(); setTimeout(() => { const nq = document.getElementById('admq') as HTMLInputElement | null; if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (x) {} } }, 0); };
  }} />;
}

/* ================= flashcards v2 ================= */
const FC_MIN = 60000, FC_DAY = 864e5, FC_NEW = 10, FC_MAXS = 40;
let FLASHD: { FLASH: any[]; CMP: any[] } | null = null;
async function loadFlashData() { if (!FLASHD) { const r = await fetch('/data/flash.json'); FLASHD = await r.json(); } return FLASHD!; }
function fcSchedule(rec: any, rating: string, now: number) {
  const r = rec ? Object.assign({}, rec) : { reps: 0, lapses: 0, ivl: 0, due: 0, last: 0, rating: '', first: now };
  r.reps = (r.reps || 0) + 1; r.last = now; r.rating = rating;
  if (rating === 'again') { r.lapses = (r.lapses || 0) + 1; r.ivl = 0; r.due = now + 10 * FC_MIN; }
  else if (rating === 'hard') { r.ivl = r.ivl < 1 ? 1 : Math.round(Math.max(1, r.ivl * 1.2) * 10) / 10; r.due = now + r.ivl * FC_DAY; }
  else { r.ivl = r.ivl < 1 ? (r.reps <= 1 ? 3 : 2) : Math.min(365, Math.max(r.ivl + 1, Math.round(r.ivl * 2.5))); r.due = now + r.ivl * FC_DAY; }
  return r;
}
const fcMasteredR = (r: any) => !!r && r.reps >= 3 && r.ivl >= 21 && r.rating !== 'again';
const fcEndDay = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d.getTime(); };
let FCS: any = null, FCK = '';
const fcUid = () => { try { const a = (window as any).__fbauth; return a && a.currentUser ? a.currentUser.uid : ''; } catch (e) { return ''; } };
function fcLoad() {
  const k = 'rhfc_v1_' + (fcUid() || 'local'); if (FCS && FCK === k) return FCS; FCK = k; FCS = null;
  try { FCS = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
  FCS = FCS || {}; FCS.cards = FCS.cards || {}; FCS.prog = FCS.prog || {}; FCS.prog.r = FCS.prog.r || {}; FCS.prog.m = FCS.prog.m || {}; FCS.days = FCS.days || {}; FCS.dirty = FCS.dirty || {};
  if (fcUid()) {
    try {
      const lo = JSON.parse(localStorage.getItem('rhfc_v1_local') || 'null');
      if (lo && !FCS.migrated) {
        Object.keys(lo.cards || {}).forEach((id) => { if (!FCS.cards[id]) { FCS.cards[id] = lo.cards[id]; FCS.dirty['cards/' + id] = 1; } });
        ['r', 'm'].forEach((s) => Object.keys((lo.prog || {})[s] || {}).forEach((id) => { const a = lo.prog[s][id], b = FCS.prog[s][id]; if (!b || a.last > b.last) { FCS.prog[s][id] = a; FCS.dirty['prog/' + s + '/' + id] = 1; } }));
        Object.keys(lo.days || {}).forEach((d) => { if (!FCS.days[d] || lo.days[d].n > FCS.days[d].n) { FCS.days[d] = lo.days[d]; FCS.dirty['days/' + d] = 1; } });
        FCS.migrated = 1; fcSave();
      }
    } catch (e) {}
  }
  return FCS;
}
function fcSave() { try { localStorage.setItem(FCK, JSON.stringify(FCS)); } catch (e) {} }
function fcVal(p: string) { const a = p.split('/'); if (a[0] === 'cards') { const c = FCS.cards[a[1]]; if (!c) return null; const o = Object.assign({}, c); delete o._s; o.owner = fcUid(); return o; } if (a[0] === 'prog') return FCS.prog[a[1]][a[2]] || null; if (a[0] === 'days') return FCS.days[a[1]] || null; return null; }
let fcPT: any = null, fcWarned = false, fcPulled = 0;
function fcPushSoon() { clearTimeout(fcPT); fcPT = setTimeout(fcPush, 1500); }
async function fcPush() {
  const u = fcUid(); if (!u || !DB.ok()) return; fcLoad(); const ks = Object.keys(FCS.dirty); if (!ks.length) return;
  const up: any = {}; ks.forEach((p) => { up[p] = fcVal(p); });
  try { await DB.patch('/flashcards/' + u, up); ks.forEach((p) => { delete FCS.dirty[p]; if (p.startsWith('cards/') && FCS.cards[p.slice(6)]) FCS.cards[p.slice(6)]._s = 1; }); fcSave(); }
  catch (e: any) { if (e && e.perm && !fcWarned) { fcWarned = true; toast(tr('Flashcards saved on this device only — cloud rules not enabled yet.', 'الكروت اتحفظت على الجهاز بس — قواعد السحابة لسه ما اتفعلتش.'), 6000); } }
}
async function fcPull(force?: boolean) {
  const u = fcUid(); if (!u || !DB.ok()) return false; if (!force && Date.now() - fcPulled < 60000) return false; fcPulled = Date.now();
  let r: any; try { r = await DB.get('/flashcards/' + u); } catch (e) { return false; }
  fcLoad(); r = r || {}; let ch = false;
  const rc = r.cards || {};
  Object.keys(rc).forEach((id) => { const l = FCS.cards[id]; if (!l || (rc[id].upd || 0) > (l.upd || 0)) { if (!FCS.dirty['cards/' + id]) { FCS.cards[id] = Object.assign({}, rc[id], { _s: 1 }); ch = true; } } });
  Object.keys(FCS.cards).forEach((id) => { if (!rc[id] && FCS.cards[id]._s && !FCS.dirty['cards/' + id]) { delete FCS.cards[id]; ch = true; } });
  ['r', 'm'].forEach((s) => { const rp = (r.prog || {})[s] || {}; Object.keys(rp).forEach((id) => { const l = FCS.prog[s][id]; if (!l || (rp[id].last || 0) > (l.last || 0)) { if (!FCS.dirty['prog/' + s + '/' + id]) { FCS.prog[s][id] = rp[id]; ch = true; } } }); });
  const rd = r.days || {}; Object.keys(rd).forEach((d) => { if (!FCS.days[d] || rd[d].n > FCS.days[d].n) { if (!FCS.dirty['days/' + d]) { FCS.days[d] = rd[d]; ch = true; } } });
  fcSave(); fcPush(); return ch;
}
let FCR: any = { y: '', n: 0, list: [] };
function fcReady() {
  const y = curYear(); if (FCR.y === y && FCR.n === ALL.length) return FCR.list;
  const tpc: any = {}; const subs = subjectsForL(y);
  subs.forEach((s) => subChaptersL(s).forEach((n) => CHAPTERS()[n].topics.forEach((t) => { tpc[t] = { s, n: +n }; })));
  const hasDS: any = {}; ALL.forEach((q) => { if ((q.t === 'd' || q.t === 's') && tpc[q.tp]) hasDS[tpc[q.tp].s] = 1; });
  const list: any[] = [];
  ALL.forEach((q) => { const m = tpc[q.tp]; if (!m || !q.a) return; if (q.t === 'd' || q.t === 's' || (q.t === 'c' && !hasDS[m.s])) list.push({ id: q.id, src: 'r', sub: m.s, ch: m.n, tp: q.tp, q: q.q, qa: q.qa || '', a: q.a, aa: q.aa || '' }); });
  FCR = { y, n: ALL.length, list }; return list;
}
const fcMine = () => { fcLoad(); return Object.keys(FCS.cards).map((id) => Object.assign({ id, src: 'm' }, FCS.cards[id])); };
const fcRec = (c: any) => { fcLoad(); return FCS.prog[c.src][c.id] || null; };
function fcStatus(c: any, now?: number) { const r = fcRec(c); if (!r) return 'new'; return r.due <= (now || fcEndDay()) ? 'due' : 'done'; }
function fcStats(list: any[]) { const now = fcEndDay(); let due = 0, nw = 0, ms = 0; list.forEach((c) => { const s = fcStatus(c, now); if (s === 'due') due++; else if (s === 'new') nw++; if (fcMasteredR(fcRec(c))) ms++; }); return { n: list.length, due, nw, ms }; }
function fcToday() { fcLoad(); return FCS.days[dkey()] || { n: 0, nw: 0 }; }
function fcStreak() { fcLoad(); let n = 0; const d = new Date(); if (!(FCS.days[dkey(d)] || {}).n) d.setDate(d.getDate() - 1); while ((FCS.days[dkey(d)] || {}).n > 0) { n++; d.setDate(d.getDate() - 1); } return n; }
function fcNewLeft() { return Math.max(0, FC_NEW - (fcToday().nw || 0)); }
function fcSmartPool(list: any[]) {
  const end = fcEndDay(); const due: any[] = [], nw: any[] = [];
  list.forEach((c) => { const r = fcRec(c); if (!r) nw.push(c); else if (r.due <= end) due.push(c); });
  due.sort((a, b) => fcRec(a).due - fcRec(b).due);
  return due.concat(nw.slice(0, fcNewLeft())).slice(0, FC_MAXS);
}
const fcSub = (s: string) => SUBJECTS()[s] ? SUBJECTS()[s].ic + ' ' + tr(SUBJECTS()[s].en, SUBJECTS()[s].ar) : tr('General', 'عام');
const fcSubT = (s: string) => SUBJECTS()[s] ? ((SUBJECTS()[s] as any).ice || SUBJECTS()[s].ic) + ' ' + tr(SUBJECTS()[s].en, SUBJECTS()[s].ar) : tr('General', 'عام');
function fcFace(t: string, ta: string) { return '<div class="e">' + esc(t) + '</div>' + (ta && ta !== t ? '<div class="a ar-opt">' + esc(ta) + '</div>' : ''); }
function fcTabsH(tab: string) { const t = (k: string, en: string, ar: string) => '<button class="' + (tab === k ? 'on' : '') + '" data-go="flash" data-arg="' + k + '">' + tr(en, ar) + '</button>'; return '<div class="seg mt fcseg">' + t('ready', 'Rafiq cards', 'كروت رفيق') + t('mine', 'My cards', 'كروتي') + t('cards', 'Quick deck', 'مراجعة سريعة') + t('tables', 'Tables', 'جداول') + '</div>'; }
function fcBack(arg: string, label?: string) { return '<button class="btn ghost sm" data-go="flash" data-arg="' + arg + '">← ' + (label || tr('Back', 'رجوع')) + '</button>'; }
function fcSyncBanner() { return fcUid() ? '' : '<div class="note mt2">' + tr('Sign in with Google to save your flashcards and progress in the cloud and on your other devices. For now they are saved on this device only.', 'سجّل دخولك بجوجل عشان كروتك وتقدمك يتحفظوا على السحابة ويظهروا على أجهزتك التانية. دلوقتي محفوظين على الجهاز ده بس.') + '</div>'; }

function Flash({ ctx, arg }: { ctx: any; arg?: string }) {
  const all = useBank(ctx); const [n, bump] = useBump();
  const FSES = useRef<any>(null);
  const FQ = useRef({ q: '', sub: '', st: '' });
  const [fd, setFd] = useState<any>(null);
  useEffect(() => { loadFlashData().then(setFd); }, []);
  useEffect(() => { if (all) fcPull().then((ch) => { if (ch) bump(); }).catch(() => {}); }, [all]);
  if (!all || !fd) return <Skel />;
  const a = arg || 'ready'; const p = String(a).split('|'), tab = p[0];

  function fcStart(list: any[], mode: string, shuf: boolean, back: string) {
    fcLoad(); let cards = list.slice();
    if (mode === 'smart') cards = fcSmartPool(cards); else if (shuf) cards = cards.slice().sort(() => Math.random() - 0.5);
    if (!cards.length) { toast(tr('No cards to review here.', 'مفيش كروت للمراجعة هنا.'), 2500); return; }
    FSES.current = { cards, i: 0, mode, back, total: cards.length, done: 0, shown: false, busy: false, res: { again: 0, hard: 0, good: 0 } };
    bump();
  }
  (ACT as any).fcshow = () => { const S2 = FSES.current; if (!S2 || S2.shown) return; S2.shown = true; bump(); };
  (ACT as any).fcprev = () => { const S2 = FSES.current; if (S2 && S2.i > 0) { S2.i--; S2.shown = false; bump(); } };
  (ACT as any).fcnext = () => { const S2 = FSES.current; if (S2) { S2.i++; S2.shown = false; bump(); } };
  (ACT as any).fcend = () => { const b = FSES.current ? FSES.current.back : 'ready'; FSES.current = null; ctx.go('flash', b || 'ready'); };
  (ACT as any).fcrate = (el: HTMLElement) => {
    const S2 = FSES.current; if (!S2 || S2.busy || !S2.shown || S2.mode !== 'smart') return; S2.busy = true;
    const c = S2.cards[S2.i], k = el.dataset.k!;
    if (!['again', 'hard', 'good'].includes(k)) { S2.busy = false; return; }
    fcLoad(); const old = FCS.prog[c.src][c.id] || null, now = Date.now();
    const nr = fcSchedule(old, k, now); (nr as any).synced = 0; FCS.prog[c.src][c.id] = nr; FCS.dirty['prog/' + c.src + '/' + c.id] = 1;
    const d = dkey(), dd = FCS.days[d] || { n: 0, nw: 0 }; dd.n++; if (!old) dd.nw = (dd.nw || 0) + 1; FCS.days[d] = dd; FCS.dirty['days/' + d] = 1;
    fcSave(); fcPushSoon(); S2.res[k]++;
    if (k === 'again') S2.cards.push(c); else S2.done++;
    S2.i++; S2.shown = false; S2.busy = false; bump();
  };
  (ACT as any).fcgo = (el: HTMLElement, c2: any, bp: () => void, root?: HTMLElement) => {
    const sub = el.dataset.sub!, ch = el.dataset.ch!;
    let l = fcReady(); if (sub) l = l.filter((c: any) => c.sub === sub); if (ch) l = l.filter((c: any) => c.ch === +ch);
    const shEl = document.getElementById('fcsh') as HTMLInputElement | null;
    fcStart(l, el.dataset.m!, !!(shEl && shEl.checked), 'ready' + (sub ? '|' + sub : ''));
  };
  (ACT as any).fcmgo = (el: HTMLElement) => { fcStart(fcFilterL(), el.dataset.m!, false, 'mine'); };
  (ACT as any).fcsave = (el: HTMLElement) => {
    fcLoad();
    const q = (document.getElementById('fcq') as HTMLTextAreaElement).value.trim(), av = (document.getElementById('fca2') as HTMLTextAreaElement).value.trim(), s = (document.getElementById('fcs') as HTMLSelectElement).value, t = (document.getElementById('fct') as HTMLInputElement).value.trim(), err = document.getElementById('fcerr')!, id = el.dataset.k!;
    if (!q || !av) { err.textContent = tr('Question and answer cannot be empty.', 'السؤال والإجابة لازم يتكتبوا.'); return; }
    if (!s || !SUBJECTS()[s] || SUBJECTS()[s].yr !== curYear()) { err.textContent = tr('Choose a subject.', 'اختار المادة.'); return; }
    const now = Date.now();
    if (id && FCS.cards[id]) { const o = FCS.cards[id]; if (o.q !== q && FCS.prog.m[id]) { delete FCS.prog.m[id]; FCS.dirty['prog/m/' + id] = 1; } Object.assign(o, { q, a: av, sub: s, tp: t, upd: now }); o._s = 0; FCS.dirty['cards/' + id] = 1; }
    else { const nid = 'c' + now.toString(36) + Math.random().toString(36).slice(2, 6); FCS.cards[nid] = { q, a: av, sub: s, tp: t, cr: now, upd: now, _s: 0 }; FCS.dirty['cards/' + nid] = 1; }
    fcSave(); fcPushSoon(); toast(tr('Saved ✓', 'تم الحفظ ✓'), 1800); ctx.go('flash', 'mine');
  };
  (ACT as any).fcedit = (el: HTMLElement) => ctx.go('flash', 'mine|form|' + el.dataset.k);
  (ACT as any).fcdel = (el: HTMLElement) => {
    const id = el.dataset.k!; if (!confirm(tr('Delete this card?', 'تحذف الكارت ده؟'))) return;
    fcLoad(); delete FCS.cards[id]; FCS.dirty['cards/' + id] = 1; if (FCS.prog.m[id]) { delete FCS.prog.m[id]; FCS.dirty['prog/m/' + id] = 1; }
    fcSave(); fcPushSoon(); toast(tr('Deleted', 'تم الحذف'), 1500); bump();
  };
  function fcFilterL() {
    const now = fcEndDay(); const qq = FQ.current.q.trim().toLowerCase();
    return fcMine().filter((c: any) => (!FQ.current.sub || c.sub === FQ.current.sub) && (!FQ.current.st || fcStatus(c, now) === FQ.current.st) && (!qq || (c.q + ' ' + c.a + ' ' + (c.tp || '')).toLowerCase().includes(qq))).sort((a: any, b: any) => (b.upd || 0) - (a.upd || 0));
  }
  function fcListHtml() {
    const l = fcFilterL(), now = fcEndDay();
    if (!fcMine().length) return '<div class="card mt2 empty"><p>' + tr('You have no personal cards yet. Create your first one!', 'لسه معندكش كروت خاصة. اعمل أول كارت!') + '</p></div>';
    if (!l.length) return '<div class="card mt2 empty"><p>' + tr('No cards match your search.', 'مفيش كروت مطابقة للبحث.') + '</p></div>';
    return l.map((c: any) => { const s = fcStatus(c, now); return '<div class="card mt fcc st-' + s + '"><div class="row sb wrap"><div style="flex:1;min-width:200px"><div class="row wrap" style="gap:6px;margin-bottom:6px"><span class="tag ' + (s === 'new' ? 'g' : s === 'due' ? 'w' : '') + '">' + (s === 'new' ? tr('New', 'جديد') : s === 'due' ? tr('Due', 'مستحق') : tr('Reviewed', 'اتراجع')) + '</span><span class="tag">' + fcSub(c.sub) + '</span>' + (c.tp ? '<span class="tag">' + esc(c.tp) + '</span>' : '') + '</div><b class="fcq2" dir="auto">' + esc(c.q) + '</b><div class="sub fca2" dir="auto">' + esc(c.a) + '</div></div><div class="row fcca" style="gap:6px"><button class="btn ghost sm" data-act="fcedit" data-k="' + c.id + '">' + tr('Edit', 'تعديل') + '</button><button class="btn danger sm" data-act="fcdel" data-k="' + c.id + '">' + tr('Delete', 'حذف') + '</button></div></div></div>'; }).join('');
  }
  /* active session screen */
  const S2 = FSES.current;
  if (S2) {
    let html: string;
    if (S2.i >= S2.cards.length) {
      html = '<div class="fade"><div class="card mt2 empty"><h2>🎉 ' + tr('Session finished', 'خلصت الجلسة') + '</h2><p>' + (S2.mode === 'smart' ? tr('Reviewed', 'راجعت') + ' ' + S2.done + ' · ' + tr('Again', 'مش فاكر') + ' ' + S2.res.again + ' · ' + tr('Hard', 'بصعوبة') + ' ' + S2.res.hard + ' · ' + tr('Good', 'كويس') + ' ' + S2.res.good : tr('You went through all cards.', 'عديت على كل الكروت.')) + '</p><button class="btn mt" data-act="fcend">' + tr('Back to subject', 'رجوع للمادة') + '</button></div></div>';
    } else {
      const c = S2.cards[S2.i], pos = S2.mode === 'smart' ? S2.done + 1 : S2.i + 1, tot = S2.mode === 'smart' ? S2.total : S2.cards.length;
      const r = fcRec(c);
      const rateBtns = S2.mode === 'normal'
        ? '<div class="note">' + tr('Free review — does not change your smart schedule.', 'مراجعة حرة — مبتغيرش جدول المراجعة الذكية.') + '</div>'
        : '<div class="fcrate"><button class="btn danger" data-act="fcrate" data-k="again">' + tr('Again', 'مش فاكر') + '</button><button class="btn warn" data-act="fcrate" data-k="hard">' + tr('Hard', 'فاكر بصعوبة') + '</button><button class="btn" data-act="fcrate" data-k="good">' + tr('Good', 'فاكر كويس') + '</button></div>';
      html = '<div class="fade"><div class="row sb mt2"><b>' + Math.min(pos, tot) + ' / ' + tot + '</b><span class="row" style="gap:8px"><span class="tag ' + (r ? '' : 'g') + '">' + (r ? tr('Review', 'مراجعة') : tr('New', 'جديد')) + '</span><span class="tag">' + (c.src === 'r' ? tr('Rafiq', 'رفيق') : tr('Mine', 'كروتي')) + '</span></span></div><div class="bar mt"><i style="width:' + ((pos - 1) / tot) * 100 + '%"></i></div>' +
        '<div class="card fcard mt2" id="fcc"><div class="sub">' + fcSub(c.sub) + '</div><div class="fcq mt">' + fcFace(c.q, c.qa) + '</div><div id="fca" class="fcans" ' + (S2.shown ? '' : 'hidden') + '><hr><div class="fcl">' + tr('Answer', 'الإجابة') + '</div>' + fcFace(c.a, c.aa) + '</div></div>' +
        '<div id="fcacts" class="mt2">' + (S2.shown ? rateBtns : '<button class="btn block" data-act="fcshow">' + icH('eye') + ' ' + tr('Show answer', 'إظهار الإجابة') + '</button>') + '</div>' +
        (S2.mode === 'normal' ? '<div class="row sb mt"><button class="btn ghost sm" data-act="fcprev" ' + (S2.i ? '' : 'disabled') + '>← ' + tr('Prev', 'السابق') + '</button><button class="btn ghost sm" data-act="fcnext">' + tr('Next', 'التالي') + ' →</button></div>' : '') +
        '<div class="mt2"><button class="btn ghost sm" data-act="fcend">' + tr('End session', 'إنهاء الجلسة') + '</button></div></div>';
    }
    return <HtmlShell ctx={ctx} html={html} bump={bump} bind={(root) => {
      const cc = root.querySelector('#fcc'); if (cc) (cc as HTMLElement).onclick = (e: any) => { if (!S2.shown && !e.target.closest('button')) (ACT as any).fcshow(); };
    }} />;
  }
  /* quick deck / tables (classic) */
  if (tab === 'cards' || tab === 'tables') {
    return <ClassicFlash ctx={ctx} tab={tab} fd={fd} bump={bump} />;
  }
  if (tab === 'mine' && p[1] === 'form') {
    fcLoad();
    const id = p[2], c = id && FCS.cards[id] ? FCS.cards[id] : null, subs = subjectsForL();
    const html = '<div class="fade"><h1>' + (c ? tr('Edit card', 'تعديل الكارت') : tr('New card', 'كارت جديد')) + '</h1><div class="mt2">' + fcBack('mine') + '</div><div class="card mt2"><label class="sub">' + tr('Front — question', 'الوجه الأمامي — السؤال') + '</label><textarea id="fcq" maxlength="1000">' + esc(c ? c.q : '') + '</textarea><label class="sub mt">' + tr('Back — answer', 'الوجه الخلفي — الإجابة') + '</label><textarea id="fca2" maxlength="2000">' + esc(c ? c.a : '') + '</textarea><label class="sub mt">' + tr('Subject', 'المادة') + '</label><select id="fcs">' + subs.map((s) => '<option value="' + s + '"' + ((c ? c.sub : S.sub) === s ? ' selected' : '') + '>' + esc(fcSubT(s)) + '</option>').join('') + '</select><label class="sub mt">' + tr('Chapter / topic (optional)', 'الفصل أو الموضوع (اختياري)') + '</label><input type="text" id="fct" maxlength="80" value="' + esc(c ? c.tp || '' : '') + '"><div id="fcerr" class="sub mt" style="color:var(--bad)"></div><button class="btn block mt2" data-act="fcsave" data-k="' + (c ? id : '') + '">' + tr('Save', 'حفظ') + '</button></div></div>';
    return <HtmlShell ctx={ctx} html={html} bump={bump} />;
  }
  if (tab === 'mine') {
    fcLoad();
    const l = fcMine(), st = fcStats(l), td = fcToday(), subs = subjectsForL();
    const html = '<div class="fade fcmine"><h1>' + tr('My Flashcards', 'كروتي الخاصة') + '</h1>' + fcTabsH('mine') + fcSyncBanner() +
      '<div class="grid g4 mt2 fcstats"><div class="li"><div class="t"><b>' + st.n + '</b><span>' + tr('Total cards', 'إجمالي الكروت') + '</span></div></div><div class="li"><div class="t"><b>' + st.due + '</b><span>' + tr('Due', 'مستحق') + '</span></div></div><div class="li"><div class="t"><b>' + (td.n || 0) + '</b><span>' + tr('Reviewed today', 'اتراجع اليوم') + '</span></div></div><div class="li"><div class="t"><b>' + st.ms + '</b><span>' + tr('Mastered', 'متقن') + '</span></div></div></div><div class="sub mt fcnote">🔥 ' + tr('Streak', 'سلسلة الأيام') + ': ' + fcStreak() + ' · ' + tr('Mastered = 3+ reviews and interval ≥ 21 days', 'متقن = 3 مراجعات أو أكتر وفاصل ٢١ يوم أو أكتر') + '</div>' +
      '<div class="row wrap mt2 fcacts" style="gap:8px"><button class="btn" data-go="flash" data-arg="mine|form">+ ' + tr('New card', 'كارت جديد') + '</button><button class="btn ghost" data-act="fcmgo" data-m="smart">' + tr('Smart review', 'مراجعة ذكية') + '</button><button class="btn ghost" data-act="fcmgo" data-m="normal">' + tr('Normal review', 'مراجعة عادية') + '</button></div>' +
      '<div class="grid g3 mt2 fcfilt"><input type="text" id="fqs" placeholder="' + tr('Search question or answer…', 'ابحث في السؤال أو الإجابة…') + '" value="' + esc(FQ.current.q) + '"><select id="fqsub"><option value="">' + tr('All subjects', 'كل المواد') + '</option>' + subs.map((s) => '<option value="' + s + '"' + (FQ.current.sub === s ? ' selected' : '') + '>' + esc(fcSubT(s)) + '</option>').join('') + '</select><select id="fqst"><option value="">' + tr('All statuses', 'كل الحالات') + '</option><option value="new"' + (FQ.current.st === 'new' ? ' selected' : '') + '>' + tr('New', 'جديد') + '</option><option value="due"' + (FQ.current.st === 'due' ? ' selected' : '') + '>' + tr('Due', 'مستحق') + '</option><option value="done"' + (FQ.current.st === 'done' ? ' selected' : '') + '>' + tr('Reviewed', 'سبق مراجعته') + '</option></select></div>' +
      '<div id="fclist">' + fcListHtml() + '</div></div>';
    return <HtmlShell ctx={ctx} html={html} bump={bump} bind={(root) => {
      const fqs = root.querySelector('#fqs') as HTMLInputElement | null; if (fqs) fqs.oninput = (e: any) => { FQ.current.q = e.target.value; const fl = root.querySelector('#fclist'); if (fl) fl.innerHTML = fcListHtml(); };
      const fs = root.querySelector('#fqsub') as HTMLSelectElement | null; if (fs) fs.onchange = (e: any) => { FQ.current.sub = e.target.value; const fl = root.querySelector('#fclist'); if (fl) fl.innerHTML = fcListHtml(); };
      const ft = root.querySelector('#fqst') as HTMLSelectElement | null; if (ft) ft.onchange = (e: any) => { FQ.current.st = e.target.value; const fl = root.querySelector('#fclist'); if (fl) fl.innerHTML = fcListHtml(); };
    }} />;
  }
  /* ready tab */
  const list = fcReady(), sub = p[1], y = YEARS.find((x) => x.k === curYear()) || YEARS[4];
  if (sub && SUBJECTS()[sub] && SUBJECTS()[sub].yr === curYear()) {
    const sl = list.filter((c: any) => c.sub === sub), st = fcStats(sl);
    const html = '<div class="fade"><h1>' + tr('Rafiq cards', 'كروت رفيق') + '</h1>' + fcTabsH('ready') + '<div class="mt2">' + fcBack('ready', tr('Subjects', 'المواد')) + '</div><div class="card mt2"><h3>' + fcSub(sub) + '</h3><div class="row wrap mt" style="gap:8px"><span class="tag">' + st.n + ' ' + tr('cards', 'كارت') + '</span><span class="tag w">' + st.due + ' ' + tr('due', 'مستحق') + '</span><span class="tag g">' + st.nw + ' ' + tr('new', 'جديد') + '</span></div><div class="row wrap mt2" style="gap:8px"><button class="btn" data-act="fcgo" data-sub="' + sub + '" data-ch="" data-m="smart">' + tr('Smart review', 'مراجعة ذكية') + '</button><button class="btn ghost" data-act="fcgo" data-sub="' + sub + '" data-ch="" data-m="normal">' + tr('Normal review', 'مراجعة عادية') + '</button></div><label class="row mt" style="gap:8px"><input type="checkbox" id="fcsh"> ' + tr('Shuffle (normal review)', 'ترتيب عشوائي (للمراجعة العادية)') + '</label></div>' +
      '<div class="mt2">' + subChaptersL(sub).map((n2) => { const cl = sl.filter((c: any) => c.ch === +n2), s2 = fcStats(cl); if (!cl.length) return ''; return '<div class="card mt"><div class="row sb wrap"><div><b>' + esc(tr(CHAPTERS()[n2].en, CHAPTERS()[n2].ar)) + '</b><div class="row wrap" style="gap:6px;margin-top:6px"><span class="tag">' + s2.n + '</span><span class="tag w">' + s2.due + ' ' + tr('due', 'مستحق') + '</span><span class="tag g">' + s2.nw + ' ' + tr('new', 'جديد') + '</span></div></div><div class="row" style="gap:6px"><button class="btn sm" data-act="fcgo" data-sub="' + sub + '" data-ch="' + n2 + '" data-m="smart">' + tr('Smart', 'ذكية') + '</button><button class="btn ghost sm" data-act="fcgo" data-sub="' + sub + '" data-ch="' + n2 + '" data-m="normal">' + tr('Normal', 'عادية') + '</button></div></div></div>'; }).join('') + '</div></div>';
    return <HtmlShell ctx={ctx} html={html} bump={bump} />;
  }
  const allSt = fcStats(list), td = fcToday(), subs2 = subjectsForL();
  const html = '<div class="fade"><h1>' + tr('Rafiq cards', 'كروت رفيق') + '</h1><div class="sub">' + esc(tr(y.en, y.ar)) + '</div>' + fcTabsH('ready') + fcSyncBanner() +
    '<div class="card mt2"><h3>' + tr("Today's review", 'مراجعة النهاردة') + '</h3><div class="grid g3 mt"><div class="li"><div class="t"><b>' + allSt.due + '</b><span>' + tr('Due today', 'مستحق اليوم') + '</span></div></div><div class="li"><div class="t"><b>' + Math.min(allSt.nw, fcNewLeft()) + '</b><span>' + tr('New available', 'جديد متاح') + '</span></div></div><div class="li"><div class="t"><b>' + (td.n || 0) + '</b><span>' + tr('Reviewed today', 'اتراجع اليوم') + '</span></div></div></div>' +
    (allSt.due + Math.min(allSt.nw, fcNewLeft()) ? '<button class="btn block mt2" data-act="fcgo" data-sub="" data-ch="" data-m="smart">' + tr('Start smart review', 'ابدأ المراجعة الذكية') + '</button>' : '<div class="note mt2">' + tr('Nothing due today 🎉 You can practice with normal review.', 'مفيش كروت مستحقة النهاردة 🎉 تقدر تراجع مراجعة عادية.') + '</div>') + (allSt.due > FC_MAXS ? '<div class="sub mt">' + tr('You have many overdue cards — each session shows ' + FC_MAXS + '.', 'عندك كروت متأخرة كتير — كل جلسة بتعرض ' + FC_MAXS + '.') + '</div>' : '') + '</div>' +
    (subs2.length ? '<div class="grid g3 mt2">' + subs2.map((s) => { const sl = list.filter((c: any) => c.sub === s), st = fcStats(sl); return '<div class="card lrow" data-go="flash" data-arg="ready|' + s + '" style="cursor:pointer"><h3>' + fcSub(s) + '</h3><div class="row wrap mt" style="gap:6px"><span class="tag">' + st.n + ' ' + tr('cards', 'كارت') + '</span><span class="tag w">' + st.due + ' ' + tr('due', 'مستحق') + '</span><span class="tag g">' + st.nw + ' ' + tr('new', 'جديد') + '</span></div></div>'; }).join('') + '</div>' : '<div class="card mt2 empty"><p>' + tr('No subjects for this year yet.', 'لسه مفيش مواد للسنة دي.') + '</p></div>') + '</div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

function ClassicFlash({ ctx, tab, fd, bump }: any) {
  const deckRef = useRef<any>(null);
  if (!deckRef.current) deckRef.current = { deck: [], i: 0, known: 0, init: false };
  const DK = deckRef.current;
  if (tab === 'tables') {
    const html = '<div class="fade"><h1>Flashcards</h1>' + fcTabsH('tables') + '<div>' + fd.CMP.map((t: any) => '<div class="card mt2"><h3>' + esc(t.title) + '</h3><div class="sub ar ar-opt">' + esc(t.titleAr) + '</div><div style="overflow:auto;margin-top:10px"><table class="cmp"><tr><th></th><th>' + esc(t.a.en) + '<div class="a2 ar-opt">' + esc(t.a.ar) + '</div></th><th>' + esc(t.b.en) + '<div class="a2 ar-opt">' + esc(t.b.ar) + '</div></th></tr>' + t.rows.map((r: any) => '<tr><td class="l">' + esc(r.l) + '<div class="a2 ar-opt">' + esc(r.la) + '</div></td><td>' + esc(r.a || '—') + '<div class="a2 ar-opt">' + esc(r.aa || '') + '</div></td><td>' + esc(r.b || '—') + '<div class="a2 ar-opt">' + esc(r.bb || '') + '</div></td></tr>').join('') + '</table></div></div>').join('') + '</div></div>';
    return <HtmlShell ctx={ctx} html={html} bump={bump} />;
  }
  if (!DK.init) { DK.deck = fd.FLASH.slice().sort(() => Math.random() - 0.5); DK.i = 0; DK.known = 0; DK.init = true; }
  let html: string;
  if (DK.i >= DK.deck.length) {
    html = '<div class="card mt2 empty"><h2>Done 🎉</h2><p>You knew ' + DK.known + ' of ' + DK.deck.length + '</p><button class="btn mt" id="fr">' + icH('refresh', 'sm') + ' Again</button></div>';
  } else {
    const c = DK.deck[DK.i];
    html = '<div class="row sb mt2"><b>' + (DK.i + 1) + ' / ' + DK.deck.length + '</b><span class="tag g">' + T(c[4]).en + '</span></div><div class="bar mt"><i style="width:' + (DK.i / DK.deck.length) * 100 + '%"></i></div><div class="fc" id="fc"><div class="fcin"><div class="face"><div class="e">' + esc(c[0]) + '</div><div class="a ar ar-opt">' + esc(c[1]) + '</div><div class="note mt">Tap to flip · اضغط للقلب</div></div><div class="face back"><div class="e">' + esc(c[2]) + '</div><div class="a ar ar-opt">' + esc(c[3]) + '</div></div></div></div><div class="row" style="justify-content:center;gap:12px"><button class="btn warn" id="fno">✗ Again</button><button class="btn" id="fyes">✓ I know it</button></div>';
  }
  return <HtmlShell ctx={ctx} html={'<div class="fade"><h1>Flashcards</h1>' + fcTabsH('cards') + '<div>' + html + '</div></div>'} bump={bump} bind={(root) => {
    const fr = root.querySelector('#fr'); if (fr) (fr as HTMLElement).onclick = () => { DK.deck = fd.FLASH.slice().sort(() => Math.random() - 0.5); DK.i = 0; DK.known = 0; bump(); };
    const fc = root.querySelector('#fc'); if (fc) (fc as HTMLElement).onclick = () => fc.classList.toggle('flip');
    const fno = root.querySelector('#fno'); if (fno) (fno as HTMLElement).onclick = () => { DK.deck.push(DK.deck[DK.i]); DK.i++; bump(); };
    const fyes = root.querySelector('#fyes'); if (fyes) (fyes as HTMLElement).onclick = () => { DK.known++; DK.i++; bump(); };
  }} />;
}

/* ================= bebo / arena (separate modules) ================= */
function BeboView({ ctx }: { ctx: any }) {
  const [C, setC] = useState<any>(null);
  useEffect(() => { import('./Bebo').then((m) => setC(() => m.default)); }, []);
  if (!C) return <Skel />;
  return <C ctx={ctx} />;
}
function ArenaView({ ctx, arg }: { ctx: any; arg?: string }) {
  const [C, setC] = useState<any>(null);
  useEffect(() => { import('./Rooms').then((m) => setC(() => m.default)); }, []);
  if (!C) return <Skel />;
  return <C ctx={ctx} arg={arg} startSession={startSession} />;
}

/* ================= podcast ================= */
let PODMAN: any = null;
const POD: any = { ep: null, speed: 1 };
let PODA: HTMLAudioElement | null = null;
const PODPOSK = 'rfq_pod_pos';
const podSaved = (): any => { try { return JSON.parse(localStorage.getItem(PODPOSK) || '{}'); } catch (e) { return {}; } };
function podSavePos() { try { const o = podSaved(); if (POD.ep && PODA && PODA.currentTime > 1) o[POD.ep.id] = { pos: Math.floor(PODA.currentTime), dur: Math.floor(PODA.duration || 0), done: !!PODA.duration && PODA.currentTime > PODA.duration * 0.92 }; localStorage.setItem(PODPOSK, JSON.stringify(o)); } catch (e) {} }
const podFmt = (s: number) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const podEps = (): any[] => (PODMAN && PODMAN.episodes) || [];
const POD_PAUSE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.5"/></svg>';
const POD_PLAY = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.54.84l10-6.5a1 1 0 0 0 0-1.68l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>';
function podAudio(): HTMLAudioElement {
  if (!PODA) {
    PODA = new Audio(); PODA.preload = 'auto';
    PODA.addEventListener('timeupdate', () => { podSync(); });
    PODA.addEventListener('loadedmetadata', () => { podSync(); });
    PODA.addEventListener('play', () => { podSync(); });
    PODA.addEventListener('pause', () => { podSavePos(); podSync(); });
    PODA.addEventListener('ended', () => { podSavePos(); podSync(); });
  }
  return PODA;
}
function podChrome() {
  if (document.getElementById('podov')) return;
  const ov = document.createElement('div'); ov.id = 'podov'; ov.className = 'podov'; ov.style.display = 'none';
  ov.innerHTML = '<div class="podbg" id="podbg"></div><div class="podov-in">' +
    '<div class="podtop"><button id="podx" class="podx" aria-label="close"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span class="podtl">' + tr('Now playing', 'بيشتغل دلوقتي') + '</span><i class="podtsp"></i></div>' +
    '<div class="podart" id="podart"><span class="podcover-ic" id="podic"></span><i class="podpulse"></i></div>' +
    '<div class="podmeta"><b class="podt" id="podt"></b><span class="pods" id="pods"></span></div>' +
    '<div class="podseekw"><input type="range" id="podseek" min="0" max="1000" value="0">' +
    '<div class="podtimes"><span id="podcur">0:00</span><span id="poddur">0:00</span></div></div>' +
    '<div class="podctl">' +
    '<button id="podspeed" class="podspd">1x</button>' +
    '<button id="podb15" class="podc pod15" aria-label="back 15">15−</button>' +
    '<button id="podprev" class="podc" aria-label="previous">' + icH(L() === 'ar' ? 'arrR' : 'arrL') + '</button>' +
    '<button id="podtoggle" class="podbig">' + POD_PLAY + '</button>' +
    '<button id="podnext" class="podc" aria-label="next">' + icH(L() === 'ar' ? 'arrL' : 'arrR') + '</button>' +
    '<button id="podf15" class="podc pod15" aria-label="forward 15">15+</button>' +
    '</div></div>';
  document.body.appendChild(ov);
  const mini = document.createElement('div'); mini.id = 'podmini'; mini.className = 'podmini'; mini.style.display = 'none';
  mini.innerHTML = '<i class="podmini-p" id="podmini-p"></i><i class="podmini-art" id="podmini-art"></i><span class="podmini-t" id="podmini-t"></span><button class="podmini-b" id="podmini-play"></button><button class="podmini-x" id="podmini-x">' + icH('x', 'sm') + '</button>';
  document.body.appendChild(mini);
  const $ = (id: string) => document.getElementById(id)!;
  $('podx').onclick = () => { ov.style.display = 'none'; podSync(); };
  $('podtoggle').onclick = () => podToggle();
  $('podf15').onclick = () => podSkip(15);
  $('podb15').onclick = () => podSkip(-15);
  $('podspeed').onclick = () => { POD.speed = POD.speed >= 2 ? 0.75 : POD.speed + 0.25; podAudio().playbackRate = POD.speed; podSync(); };
  $('podprev').onclick = () => podStep(-1);
  $('podnext').onclick = () => podStep(1);
  $('podseek').addEventListener('input', (e: any) => { const a = podAudio(); if (a.duration) a.currentTime = (+e.target.value / 1000) * a.duration; });
  $('podmini-play').onclick = (e) => { e.stopPropagation(); podToggle(); };
  $('podmini-x').onclick = (e) => { e.stopPropagation(); podQuit(); };
  $('podmini-t').onclick = () => { if (POD.ep) { ov.style.display = 'flex'; podSync(); } };
}
function podToggle() { const a = podAudio(); if (!POD.ep) return; if (a.paused) a.play().catch(() => {}); else a.pause(); }
function podSkip(d: number) { const a = podAudio(); if (!POD.ep) return; a.currentTime = Math.max(0, Math.min(a.duration || 0, a.currentTime + d)); }
function podStep(dir: number) { const eps = podEps(); const i = eps.findIndex((e) => POD.ep && e.id === POD.ep.id); const n = eps[i + dir]; if (n) podPlayEp(n.id); }
function podQuit() { const a = podAudio(); podSavePos(); a.pause(); POD.ep = null; a.removeAttribute('src'); const m = document.getElementById('podmini'); if (m) m.style.display = 'none'; const o = document.getElementById('podov'); if (o) o.style.display = 'none'; }
function podSync() {
  const a = podAudio(); if (!POD.ep) return;
  const $ = (id: string) => document.getElementById(id);
  const playing = !a.paused && !a.ended;
  const dur = a.duration || 0, cur = a.currentTime || 0;
  if ($('podtoggle')) $('podtoggle')!.innerHTML = playing ? POD_PAUSE : POD_PLAY;
  if ($('podcur')) $('podcur')!.textContent = podFmt(cur);
  if ($('poddur')) $('poddur')!.textContent = dur ? podFmt(dur) : '—';
  const sk = $('podseek') as HTMLInputElement | null; if (sk && dur) sk.value = String(Math.round((cur / dur) * 1000));
  const ov = document.getElementById('podov'); if (ov) ov.classList.toggle('playing', playing);
  const mini = document.getElementById('podmini');
  if (mini) {
    const ovShown = ov && ov.style.display !== 'none';
    mini.style.display = ovShown ? 'none' : 'flex';
    const mp = $('podmini-p'); if (mp && dur) mp.style.width = Math.round((cur / dur) * 100) + '%';
    const mb = $('podmini-play'); if (mb) mb.innerHTML = playing ? POD_PAUSE : POD_PLAY;
  }
  const sp = $('podspeed'); if (sp) sp.textContent = (POD.speed + 'x').replace('1x', '1x');
}
function podPlayEp(id: string) {
  const ep = podEps().find((e) => e.id === id); if (!ep) return;
  podChrome();
  const a = podAudio();
  const ch = CHAPTERS()[ep.ch];
  if (!POD.ep || POD.ep.id !== id) {
    podSavePos();
    POD.ep = ep;
    a.src = ep.src;
    const sv = podSaved()[id];
    if (sv && sv.pos && !sv.done) { const onM = () => { try { a.currentTime = Math.min(sv.pos, a.duration || sv.pos); } catch (e) {} a.removeEventListener('loadedmetadata', onM); }; a.addEventListener('loadedmetadata', onM); }
  }
  a.playbackRate = POD.speed;
  a.play().catch(() => {});
  try { const subj = SUBJECTS()[ep.sub]; (navigator as any).mediaSession && ((navigator as any).mediaSession.metadata = new (window as any).MediaMetadata({ title: ch ? tr(ch.en, ch.ar) : ep.id, artist: tr('Rafiq Podcast', 'بودكاست رفيق'), album: subj ? tr(subj.en, subj.ar) : '' })); } catch (e) {}
  const $ = (i: string) => document.getElementById(i);
  if ($('podt')) $('podt')!.textContent = ch ? tr(ch.en, ch.ar) : ep.id;
  if ($('podmini-t')) $('podmini-t')!.textContent = ch ? tr(ch.en, ch.ar) : ep.id;
  if ($('pods')) $('pods')!.textContent = SUBJECTS()[ep.sub] ? tr(SUBJECTS()[ep.sub].en, SUBJECTS()[ep.sub].ar) : ep.sub;
  if ($('podic')) $('podic')!.innerHTML = (SUBJECTS()[ep.sub] && SUBJECTS()[ep.sub].ic) || '🎧';
  const cf = COVFILE[ep.sub]; const cu = cf ? 'url(/assets/covers/' + cf + '.webp)' : '';
  const art = $('podart'); if (art) { art.style.backgroundImage = cu; art.classList.toggle('nocv', !cf); }
  const pbg = $('podbg'); if (pbg) pbg.style.backgroundImage = cu;
  const ma = $('podmini-art'); if (ma) ma.style.backgroundImage = cu;
  const ov = document.getElementById('podov'); if (ov) ov.style.display = 'flex';
  podSync();
}
ACT.podplay = (el) => { podPlayEp(el.dataset.id!); };
let PODSEL = '';
ACT.podsub = (el, ctx, bump) => { PODSEL = el.dataset.sub!; bump(); };
function PodcastView({ ctx }: { ctx: any }) {
  if (!METAR) METAR = ctx.meta;
  const sess = useSession(ctx);
  const [man, setMan] = useState<any>(null);
  useEffect(() => { fetch('/data/podcast/index.json').then((r) => (r.ok ? r.json() : { episodes: [] })).then((j) => { PODMAN = j && j.episodes ? j : { episodes: [] }; setMan(PODMAN); }).catch(() => { PODMAN = { episodes: [] }; setMan(PODMAN); }); }, []);
  const [, bump] = useBump();
  if (sess) return sess;
  if (!man) return <Skel />;
  const saved = podSaved();
  const subs = subjectsForL();
  const bySub: Record<string, any[]> = {};
  podEps().forEach((e) => { if (subs.includes(e.sub) && CHAPTERS()[e.ch]) (bySub[e.sub] = bySub[e.sub] || []).push(e); });
  const keys = Object.keys(bySub);
  const eff = keys.includes(PODSEL) ? PODSEL : keys[0];
  const cards = keys.map((k, i) => {
    const sm: any = SUBJECTS()[k], n = bySub[k].length;
    return '<button class="cov' + (k === eff ? ' sel' : '') + '" data-act="podsub" data-sub="' + k + '" style="--cg:linear-gradient(160deg,' + COVG[subs.indexOf(k) % COVG.length] + ')' + (COVFILE[k] ? ';--ci:url(/assets/covers/' + COVFILE[k] + '.webp)' : '') + '"' + (COVFILE[k] ? '' : ' data-nocov="1"') + '>' + (COVFILE[k] ? '' : '<span class="cov-ic">' + sm.ic + '</span><b class="cov-t">' + esc(tr(sm.en, sm.ar)) + '</b>') + '<em class="cov-n">' + n + ' ' + tr('episodes', 'حلقة') + '</em></button>';
  }).join('');
  let body = '<div class="empty">' + tr('No episodes yet for your year. Coming soon.', 'لسه مفيش حلقات لسنتك. قريب.') + '</div>';
  if (keys.length) {
    const sm: any = SUBJECTS()[eff];
    const rows = bySub[eff].map((e) => {
      const ch = CHAPTERS()[e.ch];
      const sv = saved[e.id] || {};
      const pct = sv.dur ? Math.min(100, Math.round((100 * (sv.pos || 0)) / sv.dur)) : 0;
      const st = sv.done ? '<span class="tag g">✓ ' + tr('Listened', 'اتسمع') + '</span>' : (sv.pos ? '<span class="tag w">' + tr('Resume', 'كمّل') + ' · ' + podFmt(sv.pos) + '</span>' : '');
      return '<button class="podrow" data-act="podplay" data-id="' + e.id + '"><span class="podic2">' + icH('play', 'sm') + '</span><span class="podrn"><b>' + esc(tr(ch.en, ch.ar)) + '</b></span>' + st + (e.dur ? '<span class="podrt">' + podFmt(e.dur) + '</span>' : '') + (pct ? '<i class="podrp" style="width:' + pct + '%"></i>' : '') + '</button>';
    }).join('');
    body = '<div class="covs">' + cards + '</div><div class="covdots">' + keys.map((k) => '<i class="' + (k === eff ? 'on' : '') + '"></i>').join('') + '</div><div class="card podch"><h3>' + sm.ic + ' ' + esc(tr(sm.en, sm.ar)) + '</h3>' + rows + '</div>';
  }
  const html = '<div class="fade"><h1>' + tr('Podcast', 'بودكاست') + '</h1><div class="sub">' + tr('Every chapter explained in a two-voice conversation, straight from the book', 'كل شابتر متشرح في حوار بصوتين، من الكتاب على طول') + '</div>' + body + '</div>';
  return <HtmlShell ctx={ctx} html={html} bump={bump} />;
}

/* ================= export map ================= */
function PlanView({ ctx }: { ctx: any }) {
  const sess = useSession(ctx);
  const all = useBank(ctx);
  const [, bump] = useBump();
  if (sess) return sess;
  if (!all) return <Skel />;
  return <HtmlShell ctx={ctx} html={PL.html()} bump={bump} />;
}

const Views: Record<string, any> = {
  dashboard: Dashboard, study: Study, subjects: Subjects, flash: Flash, podcast: PodcastView,
  arena: ArenaView, board: Board, profile: Profile, pview: PView,
  plan: PlanView, settings: Settings, admin: Admin, results: Results, bebo: BeboView, contact: Contact,
  progress: ProgressTab, srs: Srs, stats: Stats, badges: Badges, saved: SavedView, daily: Daily,
};
export default Views;
export { BYID as _BYID, ensureAll, startSession, chSelect, chTopics, loadAvm };
export function startDailyChallenge() { return (ACT as any).r2Daily(); }

bindPlanActs(ACT);
initPlan({ startSession, meta: () => METAR, bank: () => Object.values(BYID) });
