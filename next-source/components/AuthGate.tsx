'use client';
import React, { useState, useEffect, useRef } from 'react';
import { S, save, toast, tr, esc, DB, syncIdentity, syncNow, accountKeyOf, passwordDigest, resetProgressForAccount, isIdentityReady, lvlOf, nameKey } from '@/lib/store';
import { getAuthInstance, signInWithGoogle } from '@/lib/fbauth';
import { YEARS, setYear } from '@/lib/cfg';
import { Brand } from './App';
import { ic } from './Icon';
import type { Meta } from '@/lib/data';

const GOOGLE_ONLY = true;

// Press-and-hold confirm. It runs exactly the same handler as the old click button;
// the gesture only gates it, nothing about the sign-in flow changes.
function Hold({ children, onHold, disabled, className }: { children: React.ReactNode; onHold: () => void; disabled?: boolean; className?: string }) {
  const [p, setP] = useState(0);
  const timer = useRef<any>(null);
  const t0 = useRef(0);
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } setP(0); };
  const start = () => {
    if (disabled) return;
    t0.current = Date.now();
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0.current) / 650);
      setP(k);
      if (k >= 1) { stop(); onHold(); }
    }, 40);
  };
  useEffect(() => () => stop(), []);
  return (
    <button type="button" className={'hold-btn ' + (className || '')} disabled={disabled}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      <i style={{ width: p * 100 + '%' }} />
      <span>{children}</span>
    </button>
  );
}
function gErr(e: any) {
  const c = (e && e.code) || '';
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return '';
  if (c === 'auth/unauthorized-domain') return 'This site domain is not authorized in Firebase (Authentication > Settings > Authorized domains). · الدومين مش مضاف في Firebase';
  if (c === 'auth/operation-not-allowed') return 'Google sign-in is not enabled in Firebase yet. · لازم تفعّل Google من Firebase';
  if (c === 'auth/popup-blocked') return 'Popup blocked. Allow popups and try again. · المتصفح منع النافذة';
  if (c === 'auth/network-request-failed' || (e && e.message === 'script-load')) return 'Network problem. Check your connection. · مشكلة في الاتصال';
  return (e && e.message) || 'Google sign-in failed · فشل الدخول بجوجل';
}
function inAppBrowser() { return /FBAN|FBAV|FB_IAB|Instagram|Telegram|MicroMessenger|Snapchat|TikTok|; wv\)/i.test(navigator.userAgent); }

export default function AuthGate({ meta, onDone }: { meta: Meta; onDone: () => void }) {
  const [step, setStep] = useState<'login' | 'choose' | 'old' | 'new' | 'year'>('login');
  const [gu, setGu] = useState<any>(null);
  const [name, setName] = useState(S.name || '');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);

  async function finishLogin(key: string, isNew?: boolean) {
    const account = await DB.get('/accounts/' + key);
    if (!account) throw new Error('Account missing');
    if (S.accountKey && S.accountKey !== key) resetProgressForAccount();
    else if (!S.accountKey && S.name && S.name.trim().toLowerCase() !== String(account.name).trim().toLowerCase()) resetProgressForAccount();
    S.name = account.name; S.uid = account.uid; S.accountKey = key; save();
    await syncIdentity();
    if (!isIdentityReady()) throw new Error('Could not load this account · تعذر تحميل الحساب');
    await syncNow();
    if (!S.year) { if (isNew) { setStep('year'); return; } else setYear('y5'); }
    toast('Signed in with Google — your points are synced. · تم الدخول وحسابك جاهز', 4000);
    onDone();
  }

  async function googleLogin() {
    if (inAppBrowser()) { toast('Google sign-in does not work inside this app browser. Open the link in Chrome or Safari. · افتح الرابط في Chrome أو Safari', 6000); return; }
    if (!DB.ok()) { toast('Cannot connect to the shared database. · تعذر الاتصال بقاعدة البيانات'); return; }
    setBusy(true);
    try {
      const r = await signInWithGoogle();
      const g = { uid: r.user.uid, name: r.user.displayName || '', email: r.user.email || '' };
      setGu(g); S.gauth = true; save(true);
      const rec = await DB.get('/google/' + g.uid);
      if (rec && rec.accountKey) { if (g.email && !rec.email) DB.patch('/google/' + g.uid, { email: g.email }).catch(() => {}); await finishLogin(rec.accountKey); return; }
      setName(g.name.slice(0, 20));
      setStep('choose');
    } catch (e: any) { const m = gErr(e); if (m) toast(esc(m), 5000); }
    setBusy(false);
  }

  async function enterAccount() {
    const nm = name.trim().slice(0, 20);
    if (nm.length < 2) { toast('Enter a name with at least 2 characters · اكتب اسم من حرفين على الأقل'); return; }
    if (pass.length < 4) { toast('Password must be at least 4 characters · كلمة المرور 4 أحرف على الأقل'); return; }
    if (!DB.ok()) { toast('Cannot connect to the shared database. Check your connection. · تعذر الاتصال بقاعدة البيانات'); return; }
    setBusy(true);
    try {
      const previousName = S.name || '', previousAccount = S.accountKey || '';
      const key = accountKeyOf(nm); if (!key) throw new Error('Choose a different name');
      const digest = await passwordDigest(pass);
      let account = await DB.get('/accounts/' + key), created = false;
      if (account) { if (account.passHash !== digest) throw new Error('Wrong password for this name · كلمة المرور غير صحيحة للاسم ده'); }
      else {
        created = true;
        let uid = '';
        const idx = await DB.get('/nameIndex/' + nameKey(nm));
        if (idx && idx.uid) uid = idx.uid;
        if (!uid) { const players = (await DB.get('/players')) || {}; uid = Object.keys(players).find((k) => String(players[k]?.name || '').trim().toLowerCase() === nm.toLowerCase()) || ''; }
        if (!uid) uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        account = { name: nm, uid, passHash: digest, createdAt: Date.now() };
        await DB.put('/accounts/' + key, account);
      }
      if ((previousAccount && previousAccount !== key) || (previousName && previousName.trim().toLowerCase() !== nm.trim().toLowerCase()) || (created && !previousName)) resetProgressForAccount();
      S.name = account.name || nm; S.uid = account.uid; S.accountKey = key; save();
      await syncIdentity();
      if (!isIdentityReady()) throw new Error('Could not load this account. Try again. · تعذر تحميل الحساب');
      await syncNow();
      toast('Account ready — your points are synced across devices. · الحساب جاهز ونقاطك محفوظة', 4000);
      if (!S.year) { if (created) { setStep('year'); return; } else setYear('y5'); }
      onDone();
    } catch (e: any) { toast(esc(e.message || 'Connection failed · فشل الاتصال')); }
    setBusy(false);
  }

  async function lkgo() {
    const nm = name.trim().slice(0, 20);
    if (nm.length < 2 || !pass) { toast('Enter your old name and password · اكتب الاسم والباسورد'); return; }
    setBusy(true);
    try {
      const key = accountKeyOf(nm), proof = await passwordDigest(pass);
      let acc: any = null, readable = true;
      try { acc = await DB.get('/accounts/' + key); } catch (e) { readable = false; }
      if (readable) {
        if (!acc) throw new Error('No account with this name · مفيش حساب بالاسم ده');
        if (acc.passHash !== proof) throw new Error('Wrong password · كلمة المرور غلط');
        if (acc.google && acc.google !== gu.uid) throw new Error('This account is already linked to another Google account · الحساب ده مربوط بجوجل تاني');
      }
      if (!(acc && acc.google === gu.uid)) {
        try { await DB.patch('', { ['google/' + gu.uid]: { accountKey: key, t: Date.now(), proof, email: (gu as any).email || '' }, ['accounts/' + key + '/google']: gu.uid }); }
        catch (e: any) { if (e.perm) throw new Error('Wrong name or password, or the account is already linked · الاسم أو الباسورد غلط أو الحساب مربوط بجوجل تاني'); throw e; }
        DB.req('DELETE', '/google/' + gu.uid + '/proof').catch(() => {});
      }
      S.glinked = true; await finishLogin(key);
    } catch (e: any) { toast(esc(e.message || 'Failed'), 4500); }
    setBusy(false);
  }

  async function lkcreate() {
    const nm = name.trim().slice(0, 20);
    if (nm.length < 2) { toast('Name must be at least 2 characters · الاسم حرفين على الأقل'); return; }
    setBusy(true);
    const taken = 'This name is taken. If it is your old account, go back and link it. · الاسم مستخدم، لو ده حسابك القديم ارجع واربطه';
    try {
      const key = accountKeyOf(nm); if (!key) throw new Error('Choose a different name');
      try { if (await DB.get('/accounts/' + key)) throw new Error(taken); } catch (e: any) { if (e.message === taken) throw e; }
      const uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      const up: any = { ['accounts/' + key]: { name: nm, uid, google: gu.uid, createdAt: Date.now() }, ['google/' + gu.uid]: { accountKey: key, t: Date.now(), email: (gu as any).email || '' }, ['nameIndex/' + nameKey(nm)]: { uid, name: nm }, ['players/' + uid]: { name: nm, pts: 0, ans: 0, cor: 0, lvl: lvlOf(0), upd: { '.sv': 'timestamp' }, seen: { '.sv': 'timestamp' } } };
      try { await DB.patch('', up); } catch (e: any) { if (e.perm) throw new Error(taken); throw e; }
      resetProgressForAccount(); S.glinked = true; await finishLogin(key, true);
    } catch (e: any) { toast(esc(e.message || 'Failed'), 4500); }
    setBusy(false);
  }

  function pickYear(k: string) {
    if (S.year) return;
    (S as any).tourPending = true;
    setYear(k);
    toast('Saved. Welcome! · تم الحفظ، أهلاً بيك', 2500);
    onDone();
  }

  const head = (
    <>
      <div className="auth-logo"><Brand /></div>
      {gu && <div className="auth-brand-sub" style={{ textAlign: 'center', margin: '-8px 0 16px' }}>{gu.name}</div>}
    </>
  );

  let body: any = null;
  if (step === 'year') {
    body = (
      <div className="auth-panel gate-page">
        <div className="gate-hero">
          <span className="gate-ring" aria-hidden="true" />
          <span className="gate-orb o1" aria-hidden="true">{ic('book')}</span>
          <span className="gate-orb o2" aria-hidden="true">{ic('trophy')}</span>
          <span className="gate-orb o3" aria-hidden="true">{ic('flame')}</span>
          <div className="auth-logo"><Brand /></div>
        </div>
        <div className="gate-head">
          <h2 className="auth-title">Which academic year are you in? 🎓</h2>
          <p className="auth-description"><span className="ar">اختار سنتك الدراسية.</span></p>
        </div>
        <svg className="ecg" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ecgg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3d7bff" /><stop offset="1" stopColor="#2dd4bf" /></linearGradient></defs><path className="ecg-base" d="M0 20 H118 l6-12 8 22 7-16 5 6 H300" fill="none" stroke="url(#ecgg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path className="ecg-pulse" d="M0 20 H118 l6-12 8 22 7-16 5 6 H300" fill="none" stroke="url(#ecgg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div className="yeargrid">{YEARS.map((y, i) => <button key={y.k} onClick={() => pickYear(y.k)}><span className="ybadge">{i + 1}</span>{y.en}<small className="ar">{y.ar}</small></button>)}</div>
      </div>
    );
  } else if (step === 'choose') {
    body = (
      <div className="auth-panel gate-page">{head}
        <h2 className="auth-title">Welcome 👋</h2>
        <p className="auth-description">Do you already have an account with a name and password?<br /><span className="ar">عندك حساب قديم بالاسم وكلمة المرور؟ اربطه بجوجل عشان نقاطك تفضل.</span></p>
        <button className="btn auth-submit" onClick={() => { setPass(''); setName(''); setStep('old'); }}>Yes, link my old account · عندي حساب قديم</button>
        <div className="auth-or">or · أو</div>
        <button className="btn ghost auth-submit" onClick={() => setStep('new')}>No, create a new account · حساب جديد</button>
      </div>
    );
  } else if (step === 'old') {
    body = (
      <div className="auth-panel gate-page">{head}
        <h2 className="auth-title">Link old account · ربط الحساب القديم</h2>
        <p className="auth-description">Enter your old name and password once. Next time Google is enough.<br /><span className="ar">اكتب اسمك وكلمة المرور القديمة مرة واحدة بس، وبعدها جوجل كفاية.</span></p>
        <label className="auth-field"><span className="auth-label"><span>Old name</span><span className="ar">الاسم القديم</span></span><span className="auth-input-wrap">{ic('user', 'auth-field-icon')}<input type="text" maxLength={20} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} /></span></label>
        <label className="auth-field"><span className="auth-label"><span>Old password</span><span className="ar">كلمة المرور القديمة</span></span><span className="auth-input-wrap">{ic('lock', 'auth-field-icon')}<input type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} /></span></label>
        <Hold disabled={busy} onHold={lkgo}>{tr('Press and hold to link the account', 'اضغط مطولاً لربط الحساب')}</Hold>
        <button className="btn ghost auth-submit" style={{ marginTop: 8 }} onClick={() => setStep('choose')}>Back · رجوع</button>
      </div>
    );
  } else if (step === 'new') {
    body = (
      <div className="auth-panel gate-page">{head}
        <h2 className="auth-title">New account · حساب جديد</h2>
        <p className="auth-description">Choose the name shown on the leaderboard.<br /><span className="ar">اختار الاسم اللي هيظهر في لوحة المتصدرين.</span></p>
        <label className="auth-field"><span className="auth-label"><span>Display name</span><span className="ar">الاسم</span></span><span className="auth-input-wrap">{ic('user', 'auth-field-icon')}<input type="text" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} /></span></label>
        <Hold disabled={busy} onHold={lkcreate}>{tr('Press and hold to create the account', 'اضغط مطولاً لإنشاء الحساب')}</Hold>
        <button className="btn ghost auth-submit" style={{ marginTop: 8 }} onClick={() => setStep('choose')}>Back · رجوع</button>
      </div>
    );
  } else {
    body = (
      <div className="auth-panel gate-page">
        <div className="gate-hero">
          <span className="gate-ring" aria-hidden="true" />
          <span className="gate-orb o1" aria-hidden="true">{ic('book')}</span>
          <span className="gate-orb o2" aria-hidden="true">{ic('trophy')}</span>
          <span className="gate-orb o3" aria-hidden="true">{ic('flame')}</span>
          <div className="auth-logo"><Brand /></div>
        </div>
        <div className="gate-head">
          <h2 className="auth-title">{tr('Welcome to Rafiq', 'أهلاً بيك في رفيق')}</h2>
          <p className="auth-description">{tr('Sign in to keep your progress and points synced on every device.', 'سجّل دخولك عشان تقدمك ونقاطك يفضلوا معاك على كل أجهزتك.')}</p>
        </div>
        <svg className="ecg" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ecgg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3d7bff" /><stop offset="1" stopColor="#2dd4bf" /></linearGradient></defs><path className="ecg-base" d="M0 20 H118 l6-12 8 22 7-16 5 6 H300" fill="none" stroke="url(#ecgg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path className="ecg-pulse" d="M0 20 H118 l6-12 8 22 7-16 5 6 H300" fill="none" stroke="url(#ecgg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <Hold className="gbtn" disabled={busy} onHold={googleLogin}>
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" /><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
          <span>{tr('Press and hold to continue with Google', 'اضغط مطولاً للدخول بجوجل')}</span>
        </Hold>
        {!GOOGLE_ONLY && (
          <div className="auth-alt">
            <div className="auth-divider"><span>{tr('or with name and password', 'أو بالاسم وكلمة المرور')}</span></div>
            <label className="auth-field"><span className="auth-label">{tr('Name', 'الاسم')}</span><span className="auth-input-wrap">{ic('user', 'auth-field-icon')}<input type="text" maxLength={20} autoComplete="username" placeholder={tr('Your name', 'اكتب اسمك')} value={name} onChange={(e) => setName(e.target.value)} /></span></label>
            <label className="auth-field"><span className="auth-label">{tr('Password', 'كلمة المرور')}</span><span className="auth-input-wrap">{ic('lock', 'auth-field-icon')}<input type={showPass ? 'text' : 'password'} minLength={4} autoComplete="current-password" placeholder={tr('At least 4 characters', '4 حروف على الأقل')} value={pass} onChange={(e) => setPass(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') enterAccount(); }} /><button className="auth-eye" type="button" aria-label={tr('Show password', 'إظهار كلمة المرور')} aria-pressed={showPass} onClick={() => setShowPass(!showPass)}>{ic('eye')}</button></span></label>
            <p className="auth-hint">{ic('info')}<span>{tr('New name? We will create your account. Existing name? Enter its password.', 'اسم جديد؟ هنعمل حساب. اسم مسجّل قبل كده؟ اكتب كلمة مروره.')}</span></p>
            <button className="btn auth-submit" type="button" disabled={busy} onClick={enterAccount}>{tr('Continue', 'متابعة')}</button>
          </div>
        )}
        <div className="gate-feats">
          <span>{ic('book')}{tr('Question bank', 'بنك أسئلة')}</span>
          <span>{ic('trophy')}{tr('Points & leaderboard', 'نقاط ومتصدرين')}</span>
          <span>{ic('refresh')}{tr('Syncs across devices', 'تزامن بين أجهزتك')}</span>
        </div>
        <div className="auth-footer">{ic('shield-check')}<span>{tr('Your progress syncs automatically across devices', 'تقدمك بيتزامن تلقائياً على كل أجهزتك')}</span></div>
      </div>
    );
  }
  return <div id="modal" className="gate"><div className="gate-fx" aria-hidden="true"><i /><i /><i /><i /><i /></div><div className="gate-box fade">{body}</div></div>;
}
