'use client';
import React, { useEffect, useRef, useState } from 'react';
import { S, save, toast, tr, fmt, lvlOf, addPoints, qstat, shuffle, weekKey } from '@/lib/store';
import type { Q, Meta } from '@/lib/data';
import { AR, ARQ, LT, norm, altHit, grade, prepare, pick, segs, toks, chunks, wbPool, wbNz } from '@/lib/quiz';
import { RF, maybeToast } from '@/lib/features';
import { AppCtx } from './App';
import { ic } from './Icon';

interface GState {
  mode: string; queue: Q[]; i: number; st: string[]; res: any[];
  start: number; pts: number; retried: Record<string, number>;
  deadline: number; hints: number; finished: boolean; cur: any; pendingToast?: any;
}

export default function QuizRunner({ meta, pool, all, mode, n, onFinish, onExit }: {
  meta: Meta; pool: Q[]; all: Q[]; mode: string; n: number;
  onFinish: (sum: any, results: any[]) => void; onExit: () => void;
}) {
  const ctx=React.useContext(AppCtx);
  useEffect(()=>{
    const guard=()=>{
      const g=G.current;if(!g||g.finished)return false;
      if(!confirm('Leaving now costs the points earned in this session plus 10 points. Leave? · الخروج دلوقتي هيخصم نقاط الجلسة و١٠ نقاط كمان. متأكد؟'))return true;
      let mark:any=null;try{mark=JSON.parse(localStorage.getItem('rhqb_act')||'null');localStorage.removeItem('rhqb_act');}catch(e){}
      if(mark){S.pts=Math.max(0,Math.min(Number(S.pts)||0,Number(mark.base)||0)-10);if(S.week?.k===weekKey())S.week.p=Math.max(0,Math.min(Number(S.week.p)||0,Number(mark.wbase)||0)-10);save();}
      g.finished=true;return false;
    };
    ctx?.setGuard(guard);
    const unload=(e:BeforeUnloadEvent)=>{if(G.current&&!G.current.finished){e.preventDefault();e.returnValue='';}};
    window.addEventListener('beforeunload',unload);
    return()=>{ctx?.setGuard(null);window.removeEventListener('beforeunload',unload);};
  },[]);
  const [, bump] = useState(0);
  const rerender = () => bump((x) => x + 1);
  const origMap = useRef<Record<string, Q>>({});
  const G = useRef<GState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [micOn, setMicOn] = useState(false);
  const micRef = useRef<any>(null);
  const [wbSeq, setWbSeq] = useState<any>(null);
  const [wbGrp, setWbGrp] = useState<any>(null);
  const [taVal, setTaVal] = useState('');
  const inited = useRef(false);

  if (!inited.current) {
    inited.current = true;
    const picks = n >= pool.length ? shuffle(pool) : pick(pool, n);
    picks.forEach((q) => { origMap.current[q.id] = q; });
    const queue = picks.map((q) => prepare(q));
    let secs = 0; queue.forEach((q) => (secs += meta.TYPES[q.t].sec));
    G.current = { mode, queue, i: 0, st: queue.map(() => 'p'), res: [], start: Date.now(), pts: 0, retried: {}, deadline: mode === 'exam' ? Date.now() + secs * 1000 : 0, hints: 0, finished: false, cur: null };
    RF.sessionSnaps = [];
    try { localStorage.setItem('rhqb_act', JSON.stringify({ k: 'solo', base: Number(S.pts) || 0, wbase: (S.week && Number(S.week.p)) || 0, t: Date.now() })); } catch (e) {}
    initCur();
  }

  function initCur() {
    const g = G.current!;
    const q = g.queue[g.i];
    g.cur = { q, hint: 0, hcost: 0, done: false, sel: null, xs: {}, wb: false, grp: null, hints: [] };
    setTaVal('');
    if (q.t === 'c') {
      const sg = segs(q);
      if (sg) {
        const mem = [{ q, idx: g.i, sg }];
        for (let j = g.i + 1; j < g.queue.length && mem.length < 4; j++) {
          const x = g.queue[j];
          if (x.t !== 'c' || mem.some((m) => m.q.id === x.id)) continue;
          const s2 = segs(x); if (!s2) continue;
          const pos = g.i + mem.length;
          if (j !== pos) { g.queue.splice(pos, 0, g.queue.splice(j, 1)[0]); g.st.splice(pos, 0, g.st.splice(j, 1)[0]); }
          mem.push({ q: g.queue[pos], idx: pos, sg: s2 });
        }
        g.cur.grp = mem;
      }
    }
    buildWB();
  }

  function buildWB() {
    const g = G.current!;
    const q = g.queue[g.i];
    setWbSeq(null); setWbGrp(null);
    if (!(q.t === 'd' || q.t === 'c' || q.t === 's')) return;
    g.cur.wb = true;
    if (q.t === 'c' && g.cur.grp) {
      const mem = g.cur.grp;
      const ans: string[] = []; mem.forEach((m: any) => m.sg.forEach((s: string) => ans.push(s)));
      const have = new Set(ans.map(wbNz));
      const want = Math.min(8, Math.max(3, Math.round(ans.length * 0.5)));
      const ds: string[] = [], ids = new Set(mem.map((m: any) => m.q.id));
      for (const x of wbPool(all, q, (x) => x.t === 'c' && !ids.has(x.id) && ARQ(x) === ARQ(q) && !!segs(x))) {
        for (const s of segs(x)!) {
          if (ds.length >= want) break;
          if (have.has(wbNz(s)) || ds.some((y) => wbNz(y) === wbNz(s))) continue;
          ds.push(s);
        }
        if (ds.length >= want) break;
      }
      const bank = shuffle(ans.map((c) => ({ c })).concat(ds.map((c) => ({ c }))));
      setWbGrp({ mem, ans, bank, done: {} as Record<number, boolean>, used: {} as Record<number, boolean>, act: null as number | null, left: ans.length, bad: null });
      return;
    }
    const { out, k, t } = chunks(q);
    const have = new Set(t.map(wbNz));
    const want = Math.min(8, Math.max(3, Math.round(out.length * 0.3)));
    const ds: string[] = [];
    const ar = ARQ(q);
    for (const x of wbPool(all, q, (x) => (x.t === 'd' || x.t === 'c' || x.t === 's') && x.a && ARQ(x) === ar)) {
      if (ds.length >= want) break;
      const w = toks(x.a); if (w.length < k) continue;
      const st = Math.floor(Math.random() * (w.length - k + 1));
      const c = w.slice(st, st + k);
      if (c.some((y) => have.has(wbNz(y)))) continue;
      const s = c.join(' ');
      if (ds.includes(s) || out.includes(s)) continue;
      ds.push(s);
    }
    const bank = shuffle(out.map((c) => ({ c, d: 0 })).concat(ds.map((c) => ({ c, d: 1 }))));
    setWbSeq({ out, bank, pos: 0, chosen: [] as string[], used: {} as Record<number, boolean>, bad: null });
  }

  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      const g = G.current;
      if (g && g.mode === 'exam' && !g.finished && (g.deadline - Date.now()) / 1000 <= 0) finish(true);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  function stopMic() {
    if (micRef.current) { const m = micRef.current; micRef.current = null; try { m.onend = null; m.stop(); } catch (e) {} setMicOn(false); }
  }
  useEffect(() => () => stopMic(), []);

  function evalQ(q: Q, c: any, ans?: string) {
    if (q.t === 'm') return { ratio: c.sel === q.c ? 1 : 0, yours: q.o![c.sel] };
    if (q.t === 't') return { ratio: c.sel === q.v ? 1 : 0, yours: c.sel ? 'True' : 'False' };
    if (q.t === 'x') { let ok = 0; (q as any).rows.forEach((r: any, i: number) => { if (c.xs[i] === r.c) ok++; }); return { ratio: ok / (q as any).rows.length, yours: '' }; }
    const inp = ans !== undefined ? ans : taVal;
    const g2 = grade(inp, q.kw as any);
    return { ratio: g2.ratio, g: g2, yours: inp };
  }

  function finalizeQ(q: Q, r: any, ok: boolean, earned: number, shown: boolean) {
    const g = G.current!;
    const _prevOk = S.q[q.id] ? S.q[q.id].ok : null, _prevN = S.q[q.id] ? S.q[q.id].n : 0;
    const st = qstat(q.id);
    st.n++; if (ok) { st.c++; st.streak++; } else { st.w++; st.streak = 0; } st.ok = ok;
    const before = lvlOf(S.pts);
    addPoints(earned, ok); g.pts += earned;
    g.st[g.i] = ok ? 'ok' : 'no';
    g.res.push({ id: q.id, q, ok, ratio: r.ratio, pts: earned, yours: r.yours, shown, retry: !!g.retried[q.id] });
    const rc = g.retried[q.id] || 0;
    if (!ok && q.t !== 's' && g.mode === 'review' && rc < 2) {
      g.retried[q.id] = rc + 1;
      const at = Math.min(g.queue.length, g.i + 4);
      g.queue.splice(at, 0, prepare(origMap.current[q.id] || q));
      g.st.splice(at, 0, 'p');
    }
    try { RF.recordAnswer(q, r, ok, earned, shown, _prevOk, _prevN); } catch (e) {}
    save();
    g.pendingToast = () => maybeToast(meta, lvlOf(S.pts) > before);
  }

  function check(valOverride?: any) {
    stopMic();
    const g = G.current!; const c = g.cur; const q = c.q;
    if (c.done) return;
    const exam = g.mode === 'exam';
    const ans = typeof valOverride === 'string' ? valOverride : taVal;
    if ((q.t === 'd' || q.t === 'c' || q.t === 's') && ans.trim().length < 3) return;
    const r = evalQ(q, c, ans);
    const ok = r.ratio >= 0.6;
    const base = meta.TYPES[q.t].pts;
    let earned: number;
    if (q.t === 'm' || q.t === 't') earned = ok ? base : 0; else earned = r.ratio >= 0.3 ? Math.round(base * r.ratio) : 0;
    if (earned > 0) earned = Math.max(0, earned - c.hcost);
    if (g.retried[q.id]) earned = Math.floor(earned / 2);
    finalizeQ(q, r, ok, earned, false);
    c.done = true; c.r = r; c.ok = ok; c.earned = earned; c.shown = false;
    if (exam) { setTimeout(() => { g.pendingToast && g.pendingToast(); next(); }, 350); rerender(); return; }
    if (g.pendingToast) { const f = g.pendingToast; g.pendingToast = null; setTimeout(f, 500); }
    rerender();
  }

  function showAns() {
    const g = G.current!; const c = g.cur; const q = c.q;
    if (c.done) return;
    if (!confirm('تعرض الإجابة؟ السؤال هيتحسب غلط (0 نقطة)' + (q.t === 's' ? ' وهيتضاف لأسئلة الأخطاء بس.' : ' وهيرجع لك تاني.'))) return;
    if (c.grp) { finishGroup(c.grp, true); return; }
    finalizeQ(q, { ratio: 0, yours: '(shown)' }, false, 0, true);
    c.done = true; c.r = { ratio: 0, g: null }; c.ok = false; c.earned = 0; c.shown = true;
    if (g.pendingToast) { const f = g.pendingToast; g.pendingToast = null; setTimeout(f, 500); }
    rerender();
  }

  function skipQ() {
    const g = G.current!; const c = g.cur; const q = c.q;
    if (c.done) return;
    const exam = g.mode === 'exam';
    if (c.grp) { finishGroup(c.grp, true, true); return; }
    finalizeQ(q, { ratio: 0, yours: '(skipped)' }, false, 0, false);
    c.done = true; c.r = { ratio: 0, g: null }; c.ok = false; c.earned = 0; c.shown = false; c.skipped = true;
    if (exam) { setTimeout(() => { g.pendingToast && g.pendingToast(); next(); }, 350); rerender(); return; }
    if (g.pendingToast) { const f = g.pendingToast; g.pendingToast = null; setTimeout(f, 500); }
    rerender();
  }

  function finishGroup(mem: any[], shown: boolean, skipped?: boolean) {
    const g = G.current!; const c = g.cur;
    const exam = g.mode === 'exam', base = meta.TYPES.c.pts;
    let tot = 0;
    mem.forEach((m, k) => {
      g.i = m.idx;
      let e = shown ? 0 : k === 0 ? Math.max(0, base - c.hcost) : base;
      if (e > 0 && g.retried[m.q.id]) e = Math.floor(e / 2);
      tot += e;
      finalizeQ(m.q, { ratio: shown ? 0 : 1, yours: shown ? '(shown)' : m.sg.join(' ') }, !shown, e, shown);
    });
    g.i = mem[mem.length - 1].idx;
    c.done = true; c.grpShown = shown; c.grpSkipped = !!skipped; c.grpEarned = tot;
    if (exam) { setTimeout(() => { g.pendingToast && g.pendingToast(); next(); }, 350); rerender(); return; }
    if (g.pendingToast) { const f = g.pendingToast; g.pendingToast = null; setTimeout(f, 500); }
    rerender();
  }

  function hint() {
    const g = G.current!; const c = g.cur; const q = c.q;
    if (c.done) return;
    let msg = '', cost = 2;
    if (q.t === 'm') {
      if (c.hint >= 1) return;
      const wrong = q.o!.map((_, i) => i).filter((i) => i !== q.c);
      const kill = shuffle(wrong).slice(0, wrong.length >= 3 ? 2 : 1);
      c.killed = kill;
      if (kill.includes(c.sel)) c.sel = null;
      msg = '🧹 شلنا ' + kill.length + ' اختيارات غلط.';
    } else if (q.t === 't') {
      if (c.hint >= 1) return; cost = 1;
      msg = '💡 Think about: ' + meta.TOPICS[q.tp].en + ' · ' + meta.TOPICS[q.tp].ar + '. ركّز على الأرقام وكلمات زي (only / end / inside / outer).';
    } else if (q.t === 'x') {
      if (c.hint >= 1) return;
      msg = '💡 ' + q.tbl.title + ' — ' + q.tbl.titleAr + '. فكّر في الموضع والوظيفة لكل واحد.';
    } else {
      if (c.hint === 0) { msg = '💡 ' + (q.h || 'Think about the key terms.'); }
      else {
        const nt = norm(taVal), tk = nt.trim().split(' ');
        const miss = (q.kw as any as string[][]).filter((gp) => !gp.some((a) => altHit(nt, tk, a))).slice(0, 2);
        if (!miss.length) msg = '✅ كل الكلمات الأساسية موجودة، حاول تكمل بالتفاصيل.';
        else msg = '🔤 كلمات ناقصة: ' + miss.map((m) => { const w = m[0]; return w.slice(0, 2) + '•'.repeat(Math.max(2, w.length - 2)); }).join(' ، ');
      }
    }
    c.hint++; c.hcost += cost; g.hints++;
    c.hints = (c.hints || []).concat([{ msg, cost }]);
    rerender();
  }

  function next() {
    stopMic();
    const g = G.current!;
    g.i++;
    if (g.i >= g.queue.length) finish(false);
    else { initCur(); rerender(); }
  }

  function finish(timeUp: boolean) {
    stopMic();
    const g = G.current!;
    if (g.finished) return;
    g.finished = true;
    try { localStorage.removeItem('rhqb_act'); } catch (e) {}
    const res = g.res;
    const first = res.filter((r) => !r.retry);
    const nn = first.length, cc = first.filter((r) => r.ok).length;
    const per: any = {};
    first.forEach((r) => { const k = r.q.tp; per[k] = per[k] || [0, 0]; per[k][1]++; if (r.ok) per[k][0]++; });
    const secs = Math.round((Date.now() - g.start) / 1000);
    const sum = { date: Date.now(), mode: g.mode, n: nn, c: cc, acc: nn ? Math.round((100 * cc) / nn) : 0, pts: g.pts, secs, per, hints: g.hints, timeUp: !!timeUp };
    if (nn) {
      S.sess.unshift(sum); S.sess = S.sess.slice(0, 20); S.secs = (S.secs || 0) + secs;
      const dk = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
      const d = S.days[dk] || (S.days[dk] = { p: 0, a: 0, s: 0 });
      d.s += secs; save();
    }
    onFinish(sum, res.slice());
  }

  const SR: any = false; // mic removed per user request (ported from chunk 6f964e7)
  function toggleMic() {
    const g = G.current!;
    if (g.cur.done) return;
    if (micRef.current) { stopMic(); return; }
    const rec = new SR();
    rec.lang = ARQ(g.cur.q) ? 'ar-EG' : S.mlang || 'en-US';
    rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    const base = taVal.replace(/\s+$/, '');
    rec.onresult = (e: any) => {
      const t = Array.from(e.results).map((r: any) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
      setTaVal((base ? base + ' ' : '') + t);
    };
    rec.onerror = (e: any) => {
      stopMic();
      const c2 = e.error;
      if (c2 === 'not-allowed' || c2 === 'service-not-allowed') toast('Microphone permission is blocked. Allow it from the browser site settings. · الميكروفون متقفل، اسمح بيه من إعدادات المتصفح', 5000);
      else if (c2 === 'network') toast('Voice needs an internet connection. · الصوت محتاج إنترنت', 4000);
      else if (c2 === 'audio-capture') toast('No microphone found. · مفيش ميكروفون', 4000);
    };
    rec.onend = () => { if (micRef.current === rec) stopMic(); };
    try { rec.start(); micRef.current = rec; setMicOn(true); } catch (err) { micRef.current = null; }
  }

  /* ================= render ================= */
  const g = G.current!;
  const q = g.queue[g.i];
  const c = g.cur;
  const t = meta.TYPES[q.t];
  const tp = meta.TOPICS[q.tp];
  const exam = g.mode === 'exam';
  const saved = RF.isSaved(RF.qid(q));
  const dirOf = (s: any) => (AR(s) ? 'rtl' : 'ltr');

  const seqChip = (x: any, k: number) => {
    if (c.done || wbSeq!.used[k]) return;
    if (x.c === wbSeq!.out[wbSeq!.pos]) {
      const used = { ...wbSeq!.used, [k]: true };
      const chosen = wbSeq!.chosen.concat([x.c]);
      const pos = wbSeq!.pos + 1;
      const doneAll = pos === wbSeq!.out.length;
      setWbSeq({ ...wbSeq, used, chosen, pos });
      if (doneAll) {
        setTaVal(wbSeq!.out.join(' '));
        setTimeout(() => { setTaVal(wbSeq!.out.join(' ')); checkWithVal(wbSeq!.out.join(' ')); }, 60);
      }
    } else {
      setWbSeq({ ...wbSeq, bad: k });
      setTimeout(() => setWbSeq((w: any) => (w ? { ...w, bad: null } : w)), 450);
    }
  };
  function checkWithVal(val: string) {
    const g2 = G.current!; const c2 = g2.cur;
    if (c2.done) return;
    setTaVal(val);
    setTimeout(() => check(val), 30);
  }
  const grpChip = (x: any, k: number) => {
    if (c.done || (wbGrp!.used || {})[k]) return;
    let tgt: number | null = wbGrp!.act;
    if (tgt === null || wbGrp!.done[tgt]) {
      tgt = null;
      for (let i = 0; i < wbGrp!.ans.length; i++) if (!wbGrp!.done[i]) { tgt = i; break; }
    }
    if (tgt === null) return;
    if (x.c === wbGrp!.ans[tgt]) {
      const done = { ...wbGrp!.done, [tgt]: true };
      const used = { ...(wbGrp!.used || {}), [k]: true };
      const left = wbGrp!.left - 1;
      const mem = wbGrp!.mem;
      setWbGrp({ ...wbGrp, done, used, left, act: null });
      if (!left) setTimeout(() => finishGroup(mem, false), 60);
    } else {
      setWbGrp({ ...wbGrp, bad: k });
      setTimeout(() => setWbGrp((w: any) => (w ? { ...w, bad: null } : w)), 450);
    }
  };

  let biCounter = 0;

  return (
    <div className="fade">
      <div className="row sb">
        <div>
          <h2><span dangerouslySetInnerHTML={{ __html: tp.ic }} /> {tp.en}</h2>
          <div className="sub ar ar-opt">{tp.ar}</div>
        </div>
        <div className="row">
          <span className="pill" id="timer" style={exam && (g.deadline - now) / 1000 < 60 ? { color: 'var(--bad)' } : {}}>
            {ic('clock', 'sm')} {exam ? fmt((g.deadline - now) / 1000) : fmt((now - g.start) / 1000)}
          </span>
          <b>{g.i + 1}/{g.queue.length}</b>
        </div>
      </div>
      <div className="bar mt2"><i style={{ width: (g.i / g.queue.length) * 100 + '%' }}></i></div>
      <div className="card qcard mt2">
        <div className="row wrap">
          <span className="tag">{t.en} · {t.ar}</span>
          <span className="tag w">{t.pts} pts</span>
          <button type="button" className={'rf-star' + (saved ? ' on' : '')} aria-pressed={saved}
            title={tr('Save question', 'حفظ السؤال')}
            onClick={() => { RF.toggleSave(RF.qid(q)); rerender(); }}>{saved ? '★' : '☆'}</button>
          {g.retried[q.id] ? <span className="tag r">↻ retry · إعادة</span> : null}
        </div>
        {wbGrp ? (
          <div className="qen">{ARQ(q) ? 'أكمل الفراغات في الجمل التالية' : 'Fill in the blanks in the sentences below'}</div>
        ) : (
          <>
            <div className="qen">{q.q}</div>
            <div className="qar ar ar-opt" lang="ar">{q.qa}</div>
          </>
        )}

        <div id="body">
          {(q.t === 'd' || q.t === 'c' || q.t === 's') && !wbGrp && wbSeq && (
            <div className="wb">
              <div className="wnote ar">{ARQ(q) ? 'اختار الكلمات بالترتيب لتكوين الإجابة الصحيحة' : 'Tap the words in order to build the correct answer · اختار الكلمات بالترتيب'}</div>
              <div className="wans" dir={dirOf(q.a)}>
                {wbSeq.chosen.map((w: string, i: number) => <span key={i} className="wchip ok" dir={dirOf(w)}>{w}</span>)}
              </div>
              <div className="wbank">
                {wbSeq.bank.map((x: any, k: number) => (
                  <button key={k} type="button" dir={dirOf(x.c)}
                    className={'wchip' + (wbSeq.used[k] ? ' used' : '') + (wbSeq.bad === k ? ' wbad shake' : '')}
                    disabled={c.done || !!wbSeq.used[k]} onClick={() => seqChip(x, k)}>{x.c}</button>
                ))}
              </div>
            </div>
          )}
          {(q.t === 'd' || q.t === 'c' || q.t === 's') && wbGrp && (() => {
            biCounter = 0;
            return (
              <div className="wb">
                <div className="wnote ar">اختار الكلمة المناسبة لكل فراغ · Pick the right word for each blank</div>
                <div className="wsents">
                  {wbGrp.mem.map((m: any, mi: number) => {
                    const parts = String(m.q.q).replace(/^\s*(أكمل|Complete)\s*[:：]\s*/i, '').split(/_{2,}|\.{4,}|…{2,}/g);
                    return (
                      <div key={mi} className="wsent" dir={dirOf(m.q.q)}>
                        {parts.map((p: string, pi: number) => {
                          const idx = biCounter;
                          if (pi < m.sg.length) biCounter++;
                          return (
                            <React.Fragment key={pi}>
                              {p}
                              {pi < m.sg.length && (
                                <span
                                  className={'wblank' + (wbGrp.done[idx] ? ' ok' : '') + (wbGrp.act === idx ? ' act' : '') + (c.done && !wbGrp.done[idx] ? ' no' : '')}
                                  dir={dirOf(m.sg[pi])}
                                  onClick={() => { if (!wbGrp.done[idx] && !c.done) setWbGrp({ ...wbGrp, act: idx }); }}
                                >{wbGrp.done[idx] ? wbGrp.ans[idx] : ' '}</span>
                              )}
                            </React.Fragment>
                          );
                        })}
                        {m.q.qa ? <div className="wsa ar">{String(m.q.qa).replace(/^\s*أكمل\s*[:：]\s*/, '')}</div> : null}
                      </div>
                    );
                  })}
                </div>
                <div className="wbank">
                  {wbGrp.bank.map((x: any, k: number) => (
                    <button key={k} type="button" dir={dirOf(x.c)}
                      className={'wchip' + ((wbGrp.used || {})[k] ? ' used' : '') + (wbGrp.bad === k ? ' wbad shake' : '')}
                      disabled={c.done || !!(wbGrp.used || {})[k]} onClick={() => grpChip(x, k)}>{x.c}</button>
                  ))}
                </div>
              </div>
            );
          })()}
          {q.t === 'm' && q.o!.map((o, i) => (
            <button key={i} className={'opt' + (c.sel === i ? ' sel' : '') + (c.killed && c.killed.includes(i) ? ' gone' : '') +
              (c.done ? (i === q.c ? ' good' : c.sel === i ? ' badc' : '') : '')}
              onClick={() => { if (c.done) return; c.sel = i; rerender(); }}>
              <span className="rd"></span>
              <span className="tx"><b>{LT(i, q)}) {o}</b><span className="ar ar-opt">{q.oa![i]}</span></span>
            </button>
          ))}
          {q.t === 't' && (
            <div className="tfgrid">
              <button className={'opt' + (c.sel === true ? ' sel' : '') + (c.done ? (q.v ? ' good' : c.sel === true ? ' badc' : '') : '')}
                onClick={() => { if (c.done) return; c.sel = true; rerender(); if (g.mode !== 'exam') setTimeout(check, 30); }}>
                {ARQ(q) ? '✓ صح' : <>✓ True<span className="ar ar-opt" style={{ color: 'var(--muted)', fontSize: 14, fontWeight: 600 }}> صح</span></>}
              </button>
              <button className={'opt' + (c.sel === false ? ' sel' : '') + (c.done ? (!q.v ? ' good' : c.sel === false ? ' badc' : '') : '')}
                onClick={() => { if (c.done) return; c.sel = false; rerender(); if (g.mode !== 'exam') setTimeout(check, 30); }}>
                {ARQ(q) ? '✗ خطأ' : <>✗ False<span className="ar ar-opt" style={{ color: 'var(--muted)', fontSize: 14, fontWeight: 600 }}> خطأ</span></>}
              </button>
            </div>
          )}
          {q.t === 'x' && (q as any).rows.map((r: any, i: number) => (
            <div className="xrow" key={i}>
              <div className="lab">{r.l} · {r.la}</div>
              <div className="st">{r.en}</div>
              <div className="sa ar ar-opt">{r.ar}</div>
              <div className="two">
                {[0, 1].map((s) => (
                  <button key={s} className={'opt' + (c.xs[i] === s ? ' sel' : '') + (c.done ? (s === r.c ? ' good' : c.xs[i] === s ? ' badc' : '') : '')}
                    onClick={() => { if (c.done) return; c.xs = { ...c.xs, [i]: s }; rerender(); }}>
                    {s === 0 ? q.tbl.a.en : q.tbl.b.en}
                    <span className="ar ar-opt" style={{ color: 'var(--muted)', fontWeight: 500 }}> {s === 0 ? q.tbl.a.ar : q.tbl.b.ar}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div id="hint">
          {(c.hints || []).map((h: any, i: number) => (
            <div key={i} className="hintbox">{h.msg} <b>(−{h.cost} pts)</b></div>
          ))}
        </div>

        <div id="fb">
          {c.done && !exam && (() => {
            const r = c.r || { ratio: 0, g: null };
            const ok = c.ok, earned = c.earned, shown = c.shown;
            if (wbGrp && c.grpEarned !== undefined) {
              return (
                <div className={'fb ' + (c.grpShown ? 'no' : 'ok') + ' fade'}>
                  <div className="head"><span>{c.grpSkipped ? <>⏭ Skipped <span className="ar" style={{ fontSize: 14, fontWeight: 600 }}>· متخطي</span></> : !c.grpShown ? <>✅ Excellent! <span className="ar" style={{ fontSize: 14, fontWeight: 600 }}>· ممتاز! إجابة كاملة</span></> : <>Answer shown <span className="ar" style={{ fontSize: 14, fontWeight: 600 }}>· تم عرض الإجابة</span></>}</span><span style={{ fontSize: 14 }}>+{c.grpEarned} pts</span></div>
                  <div className="model"><div className="lbl">Model answer · الإجابة النموذجية</div>
                    {wbGrp.mem.map((m: any, i: number) => (
                      <div key={i}><p dir="auto">{m.q.q}</p><p dir="auto"><b>{m.q.a}</b></p></div>
                    ))}
                  </div>
                </div>
              );
            }
            let cls = ok ? 'ok' : r.ratio >= 0.3 ? 'part' : 'no';
            let title: any, tAr: string;
            if ((c as any).skipped) { title = '⏭ Skipped'; tAr = 'متخطي'; cls = 'no'; }
            else if (shown) { title = 'Answer shown'; tAr = 'تم عرض الإجابة'; cls = 'no'; }
            else if (ok && r.ratio >= 0.99) { title = '✅ Excellent!'; tAr = 'ممتاز! إجابة كاملة'; }
            else if (ok) { title = '✅ Correct'; tAr = 'إجابة صحيحة'; }
            else if (r.ratio >= 0.3) { title = '⚠️ Partly correct'; tAr = 'إجابة جزئية — ناقصها شوية'; }
            else { title = '❌ Wrong'; tAr = 'إجابة غلط'; }
            return (
              <div className={'fb ' + cls + ' fade'}>
                <div className="head"><span>{title} <span className="ar" style={{ fontSize: 14, fontWeight: 600 }}>· {tAr}</span></span><span style={{ fontSize: 14 }}>+{earned} pts</span></div>
                {!shown && r.g && (
                  <>
                    <div className="kwl">
                      {r.g.found.map((x: string) => <span key={x} className="kw f">✓ {x}</span>)}
                      {r.g.missing.map((x: string) => <span key={x} className="kw m">✗ {x}</span>)}
                    </div>
                    <div className="note">Keywords matched: {r.g.found.length}/{r.g.found.length + r.g.missing.length} · الكلمات المفتاحية اللي ظهرت في إجابتك</div>
                  </>
                )}
                {q.t === 'm' && (
                  <div className="model"><div className="lbl">Correct answer · الإجابة الصحيحة</div>
                    <p><b>{LT(q.c!, q)}) {q.o![q.c!]}</b></p><p className="ar">{q.oa![q.c!]}</p>{q.e ? <p>{q.e}</p> : null}{q.ea ? <p className="ar">{q.ea}</p> : null}
                  </div>
                )}
                {q.t === 't' && (
                  <div className="model"><div className="lbl">{q.v ? 'This statement is TRUE · العبارة صحيحة' : 'This statement is FALSE · العبارة خطأ'}</div>{q.e ? <p>{q.e}</p> : null}{q.ea ? <p className="ar">{q.ea}</p> : null}</div>
                )}
                {q.t === 'x' && (
                  <div className="model"><div className="lbl">Full table in Flashcards → Tables · الجدول الكامل</div><p><b>{q.tbl.title}</b></p><p className="ar">{q.tbl.titleAr}</p></div>
                )}
                {(q.t === 'd' || q.t === 'c' || q.t === 's') && (
                  <div className="model"><div className="lbl">Model answer · الإجابة النموذجية</div><p>{q.a}</p><p className="ar">{q.aa}</p></div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="acts" id="acts">
          {!c.done && (
            <>
              {!exam && (
                <>
                  <button className="btn ghost" onClick={hint}>{ic('bulb', 'sm')} Hint · تلميح</button>
                  <button className="btn ghost" onClick={showAns}>{ic('eye', 'sm')} Show · الإجابة</button>
                </>
              )}
              {!g.cur.wb && (
                <button className="btn big" id="chk"
                  disabled={(q.t === 'm' && c.sel === null) || (q.t === 't' && c.sel === null) || (q.t === 'x' && Object.keys(c.xs).length < (q as any).rows.length)}
                  onClick={check}>{exam ? 'Next · التالي' : 'Check · تحقق'}</button>
              )}
              <button className="btn ghost" id="skip" onClick={skipQ}>⏭ Skip · تخطي</button>
              {!g.cur.wb && SR && (
                <div className="micbar">
                  <button className={'mic' + (micOn ? ' on' : '')} type="button" aria-pressed={micOn} onClick={toggleMic}>
                    <span className="micico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v4" /></svg></span>
                    <span className="micgo">Speak your answer · قول إجابتك</span>
                    <span className="micstop">Listening… · بسمعك (اضغط للإيقاف)</span>
                    <span className="wave"><i></i><i></i><i></i><i></i><i></i></span>
                  </button>
                  <div className="micseg" role="group" aria-label="Language">
                    <button type="button" className={S.mlang === 'ar-EG' ? '' : 'on'} onClick={() => { stopMic(); S.mlang = 'en-US'; save(); rerender(); }}>EN</button>
                    <button type="button" className={S.mlang === 'ar-EG' ? 'on' : ''} onClick={() => { stopMic(); S.mlang = 'ar-EG'; save(); rerender(); }}>عربي</button>
                  </div>
                </div>
              )}
            </>
          )}
          {c.done && (
            <button className="btn big" onClick={next} autoFocus>{g.i + 1 >= g.queue.length ? 'Finish · إنهاء' : 'Next · التالي'} →</button>
          )}
        </div>
      </div>
      <div className="card mt2">
        <h3>Compact progress</h3>
        <div className="dots">
          {g.queue.map((_, i) => (
            <i key={i} className={i === g.i ? 'cur' : g.st[i] === 'ok' ? 'ok' : g.st[i] === 'no' ? 'no' : ''}>{i + 1}</i>
          ))}
        </div>
        <div className="legend">
          <span><b style={{ background: 'var(--ok)' }}></b>Correct</span>
          <span><b style={{ background: 'var(--bad)' }}></b>Wrong</span>
          <span><b style={{ background: 'var(--primary)' }}></b>Current</span>
          <span><b style={{ background: 'var(--surface-3)' }}></b>Pending</span>
        </div>
      </div>
    </div>
  );
}
