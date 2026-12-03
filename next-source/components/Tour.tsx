'use client';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { AppCtx } from './App';
import { S, save, addPoints } from '@/lib/store';
import { loadChapter } from '@/lib/bank';
import { ic } from './Icon';
import type { Q } from '@/lib/data';

type Step = { key?: string; v?: string; sel?: string; icn?: string; title?: string; body?: string };

const STEPS: Step[] = [
  { key: 'welcome' },
  { v: 'study', sel: '.chbar', icn: 'book', title: 'منطقة المذاكرة 📚', body: 'من هنا بتختار المادة والشابتر اللي عايز تذاكره، وتحتهم أزرار تبدأ بيها مذاكرة أو امتحان تجريبي.' },
  { key: 'question' },
  { v: 'dashboard', sel: '.hero2', icn: 'grid', title: 'الرئيسية 🏠', body: 'هنا بتلاقي سلسلة أيامك 🔥 والتحدي اليومي، وزرار يكمّلك مذاكرتك من حيث وقفت. كل يوم تدخل فيه بتزود السلسلة.' },
  { v: 'subjects', sel: '#main .card', icn: 'layers', title: 'المواد والمواضيع 📖', body: 'كل مواد سنتك ومواضيعها من هنا، ونسبة إتقانك في كل موضوع ظاهرة قدامك.' },
  { v: 'flash', sel: '#main .card', icn: 'cards', title: 'البطاقات والجداول 🃏', body: 'مراجعة سريعة بالكروت: اقلب الكارت وشوف الإجابة. والجداول المهمة في المنهج متجمعة هنا.' },
  { v: 'arena', sel: '#main .card', icn: 'users', title: 'ساحة الأصدقاء ⚔️', body: 'اعمل روم مع أصحابك: نفس الأسئلة لايف، ومين أسرع وأدق يكسب الجولة.' },
  { v: 'board', sel: '#main .card', icn: 'trophy', title: 'المتصدرون 🏆', body: 'كل نقطة بتكسبها بترفعك في الترتيب — نافس طلبة دفعتك وشوف اسمك بيطلع.' },
  { v: 'progress', sel: '#main .card', icn: 'chart', title: 'تقدمك وخطتك 📈', body: 'إحصائياتك ودقتك ووقت مذاكرتك من هنا. ومن «خطتي» و«السجل» تتابع خطة المراجعة ونتايج كل جلسة.' },
  { v: 'saved', sel: '#main .card', icn: 'star', title: 'أسئلتك المحفوظة ⭐', body: 'أي سؤال مهم يقابلك احفظه بنجمة، وهتلاقيه مستنيك هنا وقت المراجعة.' },
  { v: 'bebo', icn: 'bebo', title: 'بيبو 🤖', body: 'مساعدك الذكي: اسأله أي حاجة في المنهج أو في استخدام المنصة وهو يرد عليك.' },
  { v: 'profile', sel: '#main .card', icn: 'user', title: 'ملفك الشخصي 👤', body: 'اسمك وصورتك وإعداداتك من هنا — وتقدر تغير سنتك الدراسية لما تعدي سنة.' },
  { key: 'finish' },
];

function pickMcq(qs: Q[]): Q | null {
  return qs.find((q) => q.t === 'm' && q.o && q.o.length >= 2 && typeof q.c === 'number') || null;
}

export default function Tour({ onDone }: { onDone: () => void }) {
  const ctx = useContext(AppCtx);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<{ t: number; l: number; w: number; h: number } | null>(null);
  const [qq, setQq] = useState<Q | null | 'loading' | 'none'>('loading');
  const [wrong, setWrong] = useState<number | null>(null);
  const [earned, setEarned] = useState(0);
  const [won, setWon] = useState(false);
  const wrongT = useRef<any>(null);
  const st = STEPS[i], N = STEPS.length;

  useEffect(() => {
    if (ctx) ctx.modal(null);
    if (st.v && ctx) ctx.go(st.v);
    if (st.key === 'question' && qq === 'loading') {
      (async () => {
        const meta = ctx.meta;
        let found: Q | null = null;
        try { found = pickMcq(await loadChapter((S as any).ch)); } catch (e) {}
        if (!found) {
          const chs = Object.keys(meta.CHAPTERS).filter((n) => { const sub = meta.CHAPTERS[n].sub; return meta.SUBJECTS[sub] && (meta.SUBJECTS[sub] as any).yr === (S as any).year; });
          for (const n of chs) { try { found = pickMcq(await loadChapter(n)); } catch (e) {} if (found) break; }
        }
        setQq(found || 'none');
      })();
    }
    setRect(null);
    if (!st.sel) return;
    const measure = () => {
      const el = document.querySelector(st.sel!);
      if (el) { const r = el.getBoundingClientRect(); setRect({ t: r.top, l: r.left, w: r.width, h: r.height }); }
    };
    const t1 = setTimeout(measure, 550);
    const t2 = setTimeout(measure, 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [i]);

  function close() { onDone(); }
  function next() { setI((x) => Math.min(N - 1, x + 1)); }

  function answer(idx: number) {
    const q = qq as Q;
    if (!q || typeof q !== 'object') return;
    if (idx === q.c) {
      if (won) return;
      const base = (ctx.meta.TYPES as any)[q.t].pts || 10;
      addPoints(base, true);
      setEarned(base);
      setWon(true);
      setTimeout(next, 1900);
    } else {
      setWrong(idx);
      clearTimeout(wrongT.current);
      wrongT.current = setTimeout(() => setWrong(null), 900);
    }
  }

  const below = rect ? rect.t + rect.h + 14 : 0;
  const placeAbove = rect ? rect.t + rect.h + 260 > window.innerHeight && rect.t > 300 : false;

  let card: any = null;
  if (st.key === 'welcome') {
    card = (
      <div className="tour-card tour-center" key="w">
        <div className="tour-ic big">{ic('bebo')}</div>
        <h3>يلا ناخد جولة في رفيق 🎓</h3>
        <p>دقيقة واحدة هتعرف فيها كل حتة في المنصة — وفي النص هتجاوب أول سؤال حقيقي من منهجك وتكسب أول نقاطك.</p>
        <button className="btn big tour-btn" onClick={next}>يلا بينا 🚀</button>
        <button className="tour-skip" onClick={close}>تخطي الجولة</button>
      </div>
    );
  } else if (st.key === 'question') {
    const q = qq as Q;
    card = (
      <div className="tour-card tour-center tour-quiz" key="q">
        <h3>{won ? 'صح عليك! 🎉' : 'يلا نجرب بإيدك ✍️'}</h3>
        {won && <p className="tour-win">أول <b className="tour-pts">+{earned} نقطة</b> في حسابك! 🔥 سلسلة يومك الأولى بدأت</p>}
        {qq === 'loading' && <p>بنجهزلك سؤال من منهجك…</p>}
        {qq === 'none' && (<><p>مفيش سؤال متاح دلوقتي، كمّل الجولة وهتلاقي الأسئلة في المذاكرة.</p><button className="btn big tour-btn" onClick={next}>التالي</button></>)}
        {!won && qq !== 'loading' && qq !== 'none' && q && (
          <>
            <p className="tour-hint">ده سؤال حقيقي من منهجك — الإجابة الصحيحة بتلمعلك ✨ دوس عليها واكسب أول نقاطك!</p>
            <div className="tour-q">
              <div className="tour-qtext">{q.qa || q.q}{q.qa && q.q ? <small>{q.q}</small> : null}</div>
              {(q.o || []).map((o: string, idx: number) => {
                const label = (q.oa && q.oa[idx]) || o;
                const okOne = idx === q.c;
                return (
                  <button key={idx} className={'tour-opt' + (okOne ? ' glow' : '') + (wrong === idx ? ' nope' : '')} onClick={() => answer(idx)}>
                    <b>{String.fromCharCode(65 + idx)}</b><span>{label}{q.oa && q.oa[idx] && o ? <small>{o}</small> : null}</span>
                    {okOne && <i className="tour-spark">✨</i>}
                  </button>
                );
              })}
              {wrong !== null && <div className="tour-nope-msg">مش دي يا بطل 😉 دوس على اللي بتلمع ✨</div>}
            </div>
          </>
        )}
        <button className="tour-skip" onClick={close}>تخطي الجولة</button>
      </div>
    );
  } else if (st.key === 'finish') {
    card = (
      <div className="tour-card tour-center" key="f">
        <div className="tour-ic big gold">{ic('trophy')}</div>
        <h3>كده إنت جاهز 🎓</h3>
        <p>{earned ? <>أول <b className="tour-pts">+{earned} نقطة</b> وصلوا حسابك 🎉 </> : null}من هنا ورايح: ذاكر كل يوم، حافظ على سلسلتك 🔥 وشوف اسمك في المتصدرين. بالتوفيق يا بطل 💙</p>
        <button className="btn big tour-btn" onClick={() => { ctx.go('study'); close(); }}>ابدأ المذاكرة 🚀</button>
      </div>
    );
  } else {
    card = (
      <div className={'tour-card' + (rect ? (placeAbove ? ' above' : ' below') : ' tour-center')} style={rect ? (placeAbove ? { top: Math.max(12, rect.t - 236) } : { top: below }) : undefined} key={'s' + i}>
        <div className="tour-ic">{ic(st.icn || 'info')}</div>
        <h3>{st.title}</h3>
        <p>{st.body}</p>
        <div className="tour-foot">
          <button className="tour-skip" onClick={close}>تخطي</button>
          <button className="btn tour-btn" onClick={next}>التالي</button>
        </div>
      </div>
    );
  }

  return (
    <div className="tour-ovl" dir="rtl">
      {rect && !st.key && <div className="tour-spot" style={{ top: rect.t - 8, left: rect.l - 8, width: rect.w + 16, height: rect.h + 16 }} />}
      <div className="tour-prog">جولة رفيق • الخطوة {i + 1} من {N}</div>
      {card}
    </div>
  );
}
