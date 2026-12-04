'use client';
import React, { useEffect, useRef, useState } from 'react';
import {
  S, save, loadLocal, subscribe, emit, setToast, tr, L, DB, syncNow, syncIdentity, pullCloud,
  pushNow, weekKey, esc, toast, isIdentityReady, setProfHook
} from '@/lib/store';
import { getMeta, type Meta } from '@/lib/data';
import { getAuthInstance } from '@/lib/fbauth';
import { Icon, ic } from './Icon';
import { Avatar } from './Avatar';
import AuthGate from './AuthGate';
import Tour from './Tour';
import { pushProfile } from '@/lib/profile';
import '@/lib/view-extras';
import { loadMyImages } from '@/lib/profile';
import { RF } from '@/lib/features';

import { NotesBell, pollInbox, installChallengeActs } from './Rooms';
const NAV: [string, string, string, string][] = [
  ['dashboard', 'Dashboard', 'لوحة التحكم', 'grid'],
  ['bebo', 'Bebo AI', 'بيبو', 'bebo'],
  ['study', 'Study & Practice', 'المذاكرة والتدريب', 'book'],
  ['subjects', 'Subjects', 'المواد والمواضيع', 'layers'],
  ['flash', 'Flashcards', 'البطاقات والجداول', 'cards'],
  ['podcast', 'Podcast', 'بودكاست', 'voice'],
  ['arena', 'Friends Arena', 'ساحة الأصدقاء', 'users'],
  ['board', 'Global Leaderboard', 'المتصدرون', 'trophy'],
  ['progress', 'My Progress', 'تقدمي', 'chart'],
  ['plan', 'My Plan', 'خطتي', 'calendar'],
  ['results', 'Session History', 'سجل النتائج', 'award'],
  ['saved', 'Saved Questions', 'أسئلتي المحفوظة', 'star'],
  ['profile', 'Profile', 'الملف الشخصي', 'user'],
];
const TITLE_X: Record<string, [string, string]> = {
  admin: ['Admin Panel', 'لوحة الإدارة'], settings: ['Settings', 'الإعدادات'],
  contact: ['Message the admins', 'راسل الإدارة'],
  pview: ['Profile', 'الملف الشخصي'], arena: ['Friends Arena', 'ساحة الأصدقاء'],
  results: ['Session History', 'سجل النتائج'],
  saved: ['Saved', 'المحفوظات'], progress: ['My Progress', 'تقدمي'],
  plan: ['My Plan', 'خطتي'],
};

/* Route map: every view has a real URL, and every URL opens its own view.
   Before this, only /plan/ was wired and every other link fell back to the last
   screen the visitor had open. */
export const VIEW_PATH: Record<string, string> = {
  dashboard: '', bebo: 'bebo', study: 'study', subjects: 'subjects', flash: 'flashcards',
  arena: 'arena', board: 'leaderboard', progress: 'progress', plan: 'plan', results: 'results',
  saved: 'saved', profile: 'profile', admin: 'admin', settings: 'settings', daily: 'daily', podcast: 'podcast',
  badges: 'badges', stats: 'stats', contact: 'message-admin', review: 'review', srs: 'progress',
};
const PATH_VIEW: Record<string, string> = {};
Object.keys(VIEW_PATH).forEach((k) => { if (VIEW_PATH[k]) PATH_VIEW[VIEW_PATH[k]] = k; });
export function viewFromPath(p: string) {
  const seg = String(p || '').replace(/^\/+|\/+$/g, '').split('/')[0];
  if (!seg) return 'dashboard';
  return PATH_VIEW[seg] || '';
}
export function pathFor(v: string, a?: any) {
  const s = VIEW_PATH[v];
  const base = s ? '/' + s + '/' : '/';
  return v === 'pview' && a ? '/profile/#p=' + a : base;
}

export const AppCtx = React.createContext<any>(null);

export default function App() {
  const [ready, setReady] = useState(false);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [authed, setAuthed] = useState(false);
  const [cur, setCur] = useState<{ v: string; a?: any }>({ v: 'dashboard' });
  const [subCtx, setSubCtx] = useState<string | null>(null);
  useEffect(() => { const h = (e: any) => setSubCtx(e.detail || null); window.addEventListener('rfq-subctx', h); return () => window.removeEventListener('rfq-subctx', h); }, []);
  const [toastState, setToastState] = useState<{ html: string; show: boolean }>({ html: '', show: false });
  const [modalHtml, setModalHtml] = useState<any>(null);
  const [tourOn, setTourOn] = useState(false);
  const [, bump] = useState(0);
  const toastTimer = useRef<any>(null);
  const navStk = useRef<any[]>([]);
  const navPos = useRef(0);
  const navIgn = useRef(0);
  useEffect(() => {
    installChallengeActs(null);
    pollInbox(null as any);
    const rem = setInterval(() => RF.checkReminder?.(),60000);
    const iv = setInterval(() => pollInbox(null as any), 6000);
    return () => { clearInterval(iv); clearInterval(rem); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Bebo loads lazily after sign-in so its code stays off the boot critical path.
  useEffect(() => { if (authed) { const t = setTimeout(() => { import('./Bebo').then((m) => { try { m.bootBebo((window as any).__rfctx); } catch (e) { } }).catch(() => { }); }, 300); return () => clearTimeout(t); } }, [authed]);
  /* PWA: register the service worker (offline + installable) and show the install bar */
  useEffect(() => {
    try {
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        const reg = () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); };
        if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg, { once: true });
        navigator.serviceWorker.addEventListener('message', (e: any) => {
          if (e.data && e.data.rq === 'updated') { try { toast('في نسخة جديدة هتشتغل في المرة الجاية · New version ready'); } catch (err) {} }
        });
      }
    } catch (e) {}
    try {
      let dp: any = null;
      const bar = document.createElement('div');
      bar.className = 'pwa-i';
      bar.innerHTML = '<b>ثبّت رفيق على جهازك 📲</b><button type="button" id="pwaGo">تثبيت</button><button type="button" class="x" id="pwaNo" aria-label="إغلاق">✕</button>';
      document.body.appendChild(bar);
      let hid = false; try { hid = sessionStorage.getItem('pwa_no') === '1'; } catch (e) {}
      window.addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); dp = e; if (!hid) bar.classList.add('on'); });
      window.addEventListener('appinstalled', () => { dp = null; bar.classList.remove('on'); });
      const go = bar.querySelector('#pwaGo'); const no = bar.querySelector('#pwaNo');
      if (go) go.addEventListener('click', async () => { if (!dp) return; try { dp.prompt(); await dp.userChoice; } catch (e) {} dp = null; bar.classList.remove('on'); });
      if (no) no.addEventListener('click', () => { hid = true; try { sessionStorage.setItem('pwa_no', '1'); } catch (e) {} bar.classList.remove('on'); });
    } catch (e) {}
  }, []);
  const guardRef = useRef<() => boolean>(() => false);
  const leaveRef = useRef<(() => void)[]>([]);
  const viewsRef = useRef<Record<string, any>>({});

  useEffect(() => {
    loadLocal();
    setToast((html: string, ms?: number) => {
      setToastState({ html, show: true });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToastState((t) => ({ ...t, show: false })), ms || 7000);
    });
    setProfHook(() => { try { profSoon(); } catch (e) {} });
    const unsub = subscribe(() => bump((x) => x + 1));
    (async () => {
      const m = await getMeta();
      setMeta(m);
      // Warm caches only when the browser is idle: the mastery index (profile)
      // and the question bank. Never on the boot critical path or on 2G/save-data.
      try {
        const conn: any = (navigator as any).connection;
        const light = !!(conn && (conn.saveData || /2g/.test(String(conn.effectiveType || ''))));
        if (!light) {
          const warm = () => {
            import('@/lib/profile').then((pm) => pm.getQMap()).catch(() => { });
            import('@/lib/datax').then((dx) => dx.loadAllQuestionsP()).catch(() => { });
          };
          const ric: any = (window as any).requestIdleCallback;
          if (ric) ric(warm, { timeout: 6000 }); else setTimeout(warm, 4000);
        }
      } catch (e) { }
      // sanitize current chapter/subject
      if (!m.CHAPTERS[S.ch]) S.ch = +Object.keys(m.CHAPTERS)[0];
      if (!m.SUBJECTS[S.sub]) S.sub = Object.keys(m.SUBJECTS)[0];
      if (m.CHAPTERS[S.ch].sub !== S.sub) S.sub = m.CHAPTERS[S.ch].sub;
      applyLangTheme();
      // restore last view
      try {
        const last = JSON.parse(localStorage.getItem('rhqb_last') || 'null');
        const ph=location.hash.match(/p=([A-Za-z0-9_-]+)/);
        const byPath=viewFromPath(location.pathname);
        if(ph)setCur({v:'pview',a:ph[1]});else if(location.hash.includes('join='))setCur({v:'arena'});else if(location.hash.includes('msg=')||location.pathname.indexOf('message-admin')>=0)setCur({v:'contact'});else if(byPath)setCur({v:byPath});else if (last && last.v) setCur({ v: last.v });
      } catch (e) {}
      // leave penalty from previous abrupt exit
      try {
        const mrk = JSON.parse(localStorage.getItem('rhqb_act') || 'null');
        if (mrk) applyLeavePenalty(mrk);
      } catch (e) {}
      setReady(true);
      // auth restore in the background: the shell and views render right away
      // with locally saved data; cloud sync updates them in place when it lands.
      if (S.accountKey) {
        (async () => {
          try { await syncIdentity(); await syncNow(); await loadMyImages(); } catch (e) {}
          setAuthed(true);
          emit();
        })();
      }
    })();
    return () => unsub();
  }, []);

  function applyLangTheme() {
    const ar = L() === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = S.theme === 'light' ? 'light' : 'dark';
  }
  useEffect(() => { applyLangTheme(); });

  /* Per-view document title + canonical, so a page keeps its own title after
     hydration (the static HTML already ships one per route). */
  useEffect(() => {
    const TITLES: Record<string, [string, string]> = {
      dashboard: ['رفيق | بنك أسئلة التمريض — ذاكر صح', ''],
      study: ['المذاكرة والتدريب — أسئلة تمريض بالعربي | رفيق', 'study'],
      subjects: ['مواد التمريض والشابترات | رفيق', 'subjects'],
      flashcards: ['بطاقات المراجعة (كروتي) | رفيق', 'flashcards'],
      arena: ['ساحة الأصدقاء — تحديات ومباريات | رفيق', 'arena'],
      leaderboard: ['المتصدرون — ترتيب النقاط | رفيق', 'leaderboard'],
      daily: ['تحدي اليوم — سلسلة المذاكرة | رفيق', 'daily'],
      badges: ['الأوسمة والإنجازات | رفيق', 'badges'],
      stats: ['إحصائياتك — دقة الإجابات والنقاط | رفيق', 'stats'],
      progress: ['تقدمك في المنهج | رفيق', 'progress'],
      saved: ['أسئلتي المحفوظة | رفيق', 'saved'],
      review: ['مراجعة الأخطاء | رفيق', 'review'],
      results: ['سجل النتائج | رفيق', 'results'],
      profile: ['الملف الشخصي | رفيق', 'profile'],
      settings: ['الإعدادات | رفيق', 'settings'],
      plan: ['خطتي — خطة المذاكرة اليومية | رفيق', 'plan'],
      bebo: ['بيبو — مساعد المذاكرة | رفيق', 'bebo'],
      admin: ['لوحة المشرفين | رفيق', 'admin'],
      contact: ['مراسلة الإدارة | رفيق', 'message-admin'],
    };
    // The URL path wins: a crawler (or a direct link) is not "navigating" inside the app,
    // so the static per-route title must survive hydration.
    const pth = location.pathname.replace(/^\/+|\/+$/g, '');
    const byPath: Record<string, [string, string]> = {};
    Object.keys(TITLES).forEach((k) => { const t = TITLES[k]; if (t[1]) byPath[t[1]] = t; });
    const hit = (pth && byPath[pth]) || (pth === '' ? TITLES.dashboard : TITLES[cur && cur.v ? cur.v : 'dashboard']);
    if (!hit) return;
    document.title = hit[0];
    const link = document.querySelector('link[rel="canonical"]');
    if (link) link.setAttribute('href', 'https://rafiq-nursing.com/' + (hit[1] ? hit[1] + '/' : ''));
  }, [cur && cur.v]);

  /* navigation (port of go/navPush/popstate) */
  function navPush(e: any) {
    const t = navStk.current[navPos.current - 1];
    if (t && !e.q && !t.q && t.v === e.v && t.a === e.a) return;
    navStk.current.length = navPos.current;
    navStk.current.push(e);
    navPos.current = navStk.current.length;
    // Keep the address bar in step with the screen, so a link, a bookmark or the
    // back button all point at the view the visitor is actually looking at.
    const url = pathFor(e.v, e.a);
    try {
      if (navPos.current === 1) history.replaceState({ rq: 1, v: e.v }, '', url);
      else history.pushState({ rq: navPos.current, v: e.v }, '', url);
    } catch (x) {}
  }
  function go(v: string, a?: any, fromPop?: boolean) {
    if (!fromPop && guardRef.current()) return false;
    leaveRef.current.forEach((f) => { try { f(); } catch (e) {} });
    leaveRef.current = [];
    document.getElementById('app')?.classList.remove('open');
    setCur({ v, a });
    try { localStorage.setItem('rhqb_last', JSON.stringify({ v })); } catch (e) {}
    if (!fromPop) navPush({ v, a });
    return true;
  }
  useEffect(() => {
    const onPop = (ev: PopStateEvent) => {
      if (navIgn.current > 0) { navIgn.current--; return; }
      const n = ev.state && ev.state.rq;
      if (!n) {
        // An entry we did not create (direct load, then Back): follow the URL.
        const byPath = viewFromPath(location.pathname);
        if (byPath) { navPos.current = 0; go(byPath, undefined, true); }
        return;
      }
      if (!navStk.current[n - 1] || n === navPos.current) return;
      const stay = () => { navIgn.current++; history.go(navPos.current - n); };
      if (guardRef.current()) { stay(); return; }
      navPos.current = n;
      const t = navStk.current[n - 1];
      go(t.v, t.a, true);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function applyLeavePenalty(m: any) {
    try { localStorage.removeItem('rhqb_act'); } catch (e) {}
    if (!m) return 0;
    const LEAVE_PEN = 10;
    const before = Number(S.pts) || 0;
    S.pts = Math.max(0, Math.min(before, Number(m.base) || 0) - LEAVE_PEN);
    const wk = weekKey();
    if (!S.week || S.week.k !== wk) S.week = { k: wk, p: 0 };
    S.week.p = Math.max(0, Math.min(Number(S.week.p) || 0, Number(m.wbase) || 0) - LEAVE_PEN);
    save();
    if (DB.ok() && S.uid && S.accountKey) { syncNow().then(() => pushNow()).catch(() => {}); }
    return before - S.pts;
  }

  let profT: any = null, profLast = 0;
  function profSoon() {
    if (!S.accountKey || !S.uid || !DB.ok()) return;
    clearTimeout(profT);
    const wait = Math.max(5000, 15000 - (Date.now() - profLast));
    profT = setTimeout(() => { profLast = Date.now(); pushProfile(); }, wait);
  }

  function titleOf(v: string) {
    const n = NAV.find((x) => x[0] === v);
    const t = n ? [n[1], n[2]] : TITLE_X[v] || ['', ''];
    return tr(t[0], t[1]);
  }

  function isAdmin() { return ['محمدعبدالله', 'محمدالشاذلي'].includes(S.accountKey) || !!(S as any).admFlag; }
  function adminList(): string[] { return (window as any).__admins || []; }

  useEffect(() => {
    if (authed && ready && meta && (S as any).tourPending && !(S as any).tourDone) setTourOn(true);
  }, [authed, ready, meta]);
  useEffect(() => {
    document.body.classList.toggle('touring', tourOn);
    if (!tourOn) setModalHtml(null);
    return () => document.body.classList.remove('touring');
  }, [tourOn]);
  function closeTour() {
    (S as any).tourDone = Date.now();
    delete (S as any).tourPending;
    save();
    setTourOn(false);
  }
  // Guests get the full-screen sign-in gate; keep its loading state as before.
  if (!authed && !S.accountKey && !meta) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="sk" style={{ width: 220, height: 24 }}></div></div>;
  }

  if (!authed && !S.accountKey) {
    return (
      <>
        <AuthGate meta={meta} onDone={() => { setAuthed(true); emit(); }} />
        <div id="toast" className={toastState.show ? 'show' : ''} dangerouslySetInnerHTML={{ __html: toastState.html }} onClick={() => setToastState((t) => ({ ...t, show: false }))}></div>
      </>
    );
  }

  const View = viewsRef.current[cur.v];
  const navItems = isAdmin() ? NAV.concat([['admin', 'Admin Panel', 'لوحة الإدارة', 'shield-check'] as [string, string, string, string]]) : NAV;

  const ctx = {
    meta, go, cur, setGuard: (f: any) => { guardRef.current = f || (() => false); },
    addLeave: (f: any) => leaveRef.current.push(f),
    registerView: (name: string, comp: any) => { viewsRef.current[name] = comp; },
    modal: setModalHtml,
    isOnlineNow: () => navigator.onLine !== false && DB.ok() && DB.st !== 'err',
  };

  (window as any).__rfctx = ctx;
  return (
    <AppCtx.Provider value={ctx}>
      <div className={'app' + (S.sbc ? ' sbc' : '')} id="app">
        <aside className="sidebar">
          <div className="brand"><Brand c="blogo" /></div>
          <nav className="nav" id="nav">
            {navItems.map((n) => (
              <button key={n[0]} data-nav={n[0]} className={cur.v === n[0] ? 'on' : ''} title={tr(n[1], n[2])} onClick={() => go(n[0])}>
                {ic(n[3])}<span>{tr(n[1], n[2])}</span>
              </button>
            ))}
          </nav>
        </aside>
        <div className="scrim" onClick={() => document.getElementById('app')?.classList.remove('open')}></div>
        <div className="content">
          <header className="topbar">
            <button className="icon-btn burger" aria-label="menu" onClick={() => {
              const app = document.getElementById('app')!;
              if (window.matchMedia && matchMedia('(max-width:860px)').matches) app.classList.toggle('open');
              else { app.classList.toggle('sbc'); S.sbc = app.classList.contains('sbc'); save(); }
            }}>{ic('menu')}</button>
            <Brand c="toplogo" />
            <b id="ptitle" style={{ fontSize: 16 }}>{titleOf(cur.v)}</b>
            <span className="sp"></span>
            <span id="dbp" title={DB.st === 'err' ? 'Cannot reach database' : DB.ok() ? 'Connected' : 'Local'}>
              <span className={'d ' + (DB.ok() && DB.st === 'on' ? 'on' : DB.st === 'err' ? 'off' : '')}></span>
              <span className="hide-m">{DB.ok() && DB.st === 'on' ? tr('Online', 'أونلاين') : DB.st === 'err' ? tr('Offline', 'أوفلاين') : tr('Local', 'محلي')}</span>
            </span>
            <button className="icon-btn langbtn" aria-label="language" title={tr('العربية', 'English')}
              onClick={() => { if (guardRef.current()) return; S.lang = L() === 'ar' ? 'en' : 'ar'; save(true); location.reload(); }}>
              {L() === 'ar' ? 'EN' : 'ع'}
            </button>
            <a className="dl-app" href="/rafiq.apk?v=52" download aria-label="تحميل التطبيق">{ic('download')}<span className="dl-txt">تحميل التطبيق</span></a>
            <NotesBell ctx={ctx} />
            <UserMenu go={go} />
          </header>
          <main id="main">
            {ready && meta ? <ViewHost ctx={ctx} /> : <ViewSkeleton />}
          </main>
        </div>
        <nav className={'bnav' + (subCtx ? ' subctx' : '')} id="bnav">
          {subCtx ? <>
            {[['study', 'Questions', 'الأسئلة', 'book'], ['flash', 'Cards', 'كروت', 'cards'], ['dashboard', 'Home', 'الرئيسية', 'grid'], ['podcast', 'Podcast', 'بودكاست', 'voice'], ['arena', 'Challenge', 'تحدي', 'swords']].map((n: any) => (
              <button key={n[0]} data-nav={n[0]} className={cur.v === n[0] ? 'on' : ''} onClick={() => { if (n[0] === 'dashboard') setSubCtx(null); go(n[0]); }}>
                <i>{ic(n[3])}</i><span>{tr(n[1], n[2])}</span>
              </button>
            ))}
            <button id="bsubs" onClick={() => { setSubCtx(null); go('subjects'); }}>
              <i>{ic('layers')}</i><span>{tr('Subjects', 'المواد')}</span>
            </button>
          </> : <>
          {[['study', 'Study', 'المذاكرة', 'book'], ['subjects', 'Subjects', 'المواد', 'layers'], ['dashboard', 'Home', 'الرئيسية', 'grid'], ['arena', 'Arena', 'الأصدقاء', 'users']].map((n: any) => (
            <button key={n[0]} data-nav={n[0]} className={cur.v === n[0] ? 'on' : ''} onClick={() => go(n[0])}>
              <i>{ic(n[3])}</i><span>{tr(n[1], n[2])}</span>
            </button>
          ))}
          <button id="bmore" onClick={() => document.getElementById('app')?.classList.toggle('open')}>
            <i>{ic('menu')}</i><span>{tr('More', 'المزيد')}</span>
          </button>
          </>}
        </nav>
      </div>
      <div id="toast" className={toastState.show ? 'show' : ''} dangerouslySetInnerHTML={{ __html: toastState.html }} onClick={() => setToastState((t) => ({ ...t, show: false }))}></div>
      <div id="modal" className={modalHtml && modalHtml.gate ? 'gate' : ''}>
        {modalHtml ? (modalHtml.gate ? <div className="gate-box fade">{modalHtml.node}</div> : <div className={'mbox fade' + (modalHtml.auth ? ' auth-mbox' : '')}>{modalHtml.node}</div>) : null}
      </div>
      {tourOn && <Tour onDone={closeTour} />}
    </AppCtx.Provider>
  );
}

export function Brand({ c }: { c?: string }) {
  return (
    <span className={'ba ' + (L() === 'ar' ? 'ar' : 'en') + (c ? ' ' + c : '')} role="img" aria-label="RAFIQ رفيق">
      <img className="bm" src="/assets/1cd050b227db.png" alt="" />
      <img className="bw" src="/assets/07d79007fe45.png" alt="" />
    </span>
  );
}

function Bell() {
  const has = (S.bell || 0) > 0;
  return (
    <button className="icon-btn" id="bell" aria-label="notifications" onClick={() => { S.bell = 0; save(true); emit(); toast(tr('No new notifications.', 'مفيش إشعارات جديدة.'), 2500); }}>
      {ic('bell')}{has ? <span className="dot"></span> : null}
    </button>
  );
}

function UserMenu({ go }: { go: any }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = (e: any) => { if (!e.target.closest || !e.target.closest('.uwrap')) setOpen(false); };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);
  const online = navigator.onLine !== false && DB.ok() && DB.st !== 'err';
  return (
    <div className="uwrap">
      <button className={'avbtn ' + (online ? 'ring-on' : 'ring-off')} id="tav" aria-label="account" aria-haspopup="true"
        title={online ? tr('Online', 'متصل') : tr('Offline', 'غير متصل')}
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}>
        <Avatar name={S.name || 'Me'} img={S.avatar} avm={S.avatarM ? S.uid : null} />
      </button>
      <div className="umenu" hidden={!open}>
        <button onClick={() => { setOpen(false); go('profile'); }}>{ic('user', 'sm')}<span>{tr('Profile', 'الملف الشخصي')}</span></button>
        <button onClick={() => { setOpen(false); go('settings'); }}>{ic('gear', 'sm')}<span>{tr('Settings', 'الإعدادات')}</span></button>
      </div>
    </div>
  );
}

// Skeleton shown only inside the content area while meta/view code loads;
// the shell (sidebar, topbar, bottom nav) is already interactive.
function ViewSkeleton() {
  return (
    <div style={{ padding: 20, display: 'grid', gap: 14 }}>
      <div className="sk" style={{ height: 26, width: '42%' }}></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 14 }}>
        {[0, 1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 96, borderRadius: 16 }}></div>)}
      </div>
      <div className="sk" style={{ height: 160, borderRadius: 16 }}></div>
    </div>
  );
}

function ViewHost({ ctx }: { ctx: any }) {
  const { cur } = ctx;
  const [Views, setViews] = useState<any>(null);
  useEffect(() => {
    (async () => {
      const mod = await import('./Views');
      setViews(mod.default);
    })();
  }, []);
  if (!Views) return <div className="sk" style={{ height: 200, margin: 20 }}></div>;
  const V = Views[cur.v] || Views.dashboard;
  return <V arg={cur.a} ctx={ctx} key={cur.v + '|' + (cur.a || '')} />;
}
