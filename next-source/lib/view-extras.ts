// @ts-nocheck
'use client';
import { S, save, toast, tr, esc, nfmt, dkey, L } from './store';
import { RF } from './features';
RF.goalCardHTML = function () {
  const dg = RF.ensureDaily();
  if (!dg.enabled) {
    return '<div class="card mt2 rfg"><div class="rfg-top"><div class="rfg-ttl"><span class="rfg-ico">🎯</span><div><b>' + tr('Daily goal', 'الهدف اليومي') + '</b><small>' + tr('Build your streak', 'ابني سلسلة أيامك') + '</small></div></div></div><div class="rfg-off"><div class="rf-mini">' + tr('Set a daily questions goal and track your streak.', 'حدّد هدف يومي لعدد الأسئلة وتابع سلسلة أيامك.') + '</div><button class="btn ghost sm" data-rf-goal-on="1">' + tr('Turn on', 'تشغيل') + '</button></div></div>';
  }
  const done = dg.ids.length, target = dg.target, pct = Math.min(100, Math.round(100 * done / target));
  const C = 2 * Math.PI * 40, off = (C * (1 - pct / 100)).toFixed(1);
  const left = Math.max(0, target - done);
  return '<div class="card mt2 rf-goal rfg' + (done >= target ? ' done' : '') + '"><div class="rfg-top"><div class="rfg-ttl"><span class="rfg-ico">🎯</span><div><b>' + tr('Daily goal', 'الهدف اليومي') + '</b><small>' + tr('Today', 'النهارده') + '</small></div></div><span class="rfg-badge">' + (done >= target ? '🎉 ' + tr('Reached!', 'اتحقق!') : '<span dir="ltr">' + nfmt(pct) + '%</span>') + '</span></div>' +
    '<div class="rfg-main"><div class="rfg-ring"><svg viewBox="0 0 96 96"><defs><linearGradient id="rfgGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fc0ff"/></linearGradient></defs><circle class="tk" cx="48" cy="48" r="40" fill="none" stroke-width="9"/><circle class="pg" cx="48" cy="48" r="40" fill="none" stroke="url(#rfgGrad)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off + '"/></svg><div class="ct"><div>' + nfmt(done) + '/' + nfmt(target) + '<span>' + tr('questions', 'سؤال') + '</span></div></div></div>' +
    '<div class="rfg-txt"><div class="rfg-big">' + (done >= target ? tr('Goal done. Great work!', 'خلصت هدف النهارده، عاش!') : tr('You solved', 'حليت') + ' ' + nfmt(done) + ' ' + tr('of', 'من') + ' ' + nfmt(target) + ' ' + tr('questions', 'سؤال') + ' · ' + (L() === 'ar' ? tr('to go', 'فاضل') + ' ' + nfmt(left) : nfmt(left) + ' ' + tr('to go', 'فاضل'))) + '</div>' +
    '<div class="rfg-streak">🔥 ' + tr('Goal streak', 'سلسلة تحقيق الهدف') + ': <b>' + nfmt(dg.streak || 0) + '</b> ' + tr('days', 'يوم') + '</div></div></div>' +
    '<div class="rfg-foot"><div class="rf-chiprow"><label class="rf-mini">' + tr('Goal', 'الهدف') + '</label><select id="rfGoalTarget">' + [10, 20, 30, 50].map(n => '<option value="' + n + '"' + (target === n ? ' selected' : '') + '>' + nfmt(n) + '</option>').join('') + '</select>' +
    '<button class="btn ghost sm" data-rf-goal-off="1">' + tr('Turn off', 'إيقاف الميزة') + '</button></div>' +
    '<div class="rf-chiprow"><label class="rf-mini"><input type="checkbox" id="rfGoalRemind"' + (dg.remindInApp ? ' checked' : '') + '> ' + tr('Remind me in the app', 'فكّرني داخل التطبيق') + '</label><input type="time" id="rfGoalTime" value="' + esc(dg.remindTime || '') + '" aria-label="' + esc(tr('Reminder time', 'وقت التذكير')) + '"></div></div>' +
    '</div>';
};
RF.checkReminder = function () {
  try {
    const dg = RF.ensureDaily();
    if (!dg.enabled || !dg.remindInApp || !dg.remindTime) return;
    if (dg.ids.length >= dg.target) return;
    const today = dkey();
    if (dg.remindedDate === today) return;
    const now = new Date(), hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (hhmm >= dg.remindTime) {
      dg.remindedDate = today; save();
      toast('<div>🎯 ' + tr('Daily goal reminder', 'تذكير بالهدف اليومي') + ' · ' + tr('You solved', 'حليت') + ' ' + nfmt(dg.ids.length) + '/' + nfmt(dg.target) + '</div>', 6000);
    }
  } catch (e) {}
};


export function injectExtras(ctx,bump,meta,all){
 const rr=()=>bump(),VIEWS={dashboard:1},ALL=all;
 const SUBJECTS=meta.SUBJECTS,CHAPTERS=meta.CHAPTERS;
 const subjectsFor=()=>Object.keys(SUBJECTS).filter(k=>SUBJECTS[k].yr===(S.year||'y5'));
 const subChapters=s=>Object.keys(CHAPTERS).filter(k=>CHAPTERS[k].sub===s);
 const chLabel=n=>tr(CHAPTERS[n].en,CHAPTERS[n].ar);
RF.injectDashboard = function () {
  const hero = document.querySelector('#main .hero2');
  if (!hero) return;
  const savedN = RF.savedList().length;
  hero.insertAdjacentHTML('afterend',
    RF.goalCardHTML() +
    '<div class="card mt2"><div class="row sb"><b>⭐ ' + tr('My saved questions', 'أسئلتي المحفوظة') + '</b><span class="chip">' + nfmt(savedN) + '</span></div><div class="rf-mini mt">' + tr('Questions you starred while reviewing.', 'الأسئلة اللي حفظتها بالنجمة وأنت بتراجع.') + '</div><div class="row mt"><button class="btn" data-go="saved">' + tr('Open saved', 'افتح المحفوظات') + '</button></div></div>');
  let nx = hero.nextElementSibling, tc = 0;
  while (nx && tc < 2) { nx.setAttribute('data-rfx', '1'); nx = nx.nextElementSibling; tc++; }
  const tg = document.querySelector('#rfGoalTarget');
  if (tg) tg.onchange = e => { const dg = RF.ensureDaily(); dg.target = +e.target.value; dg.updatedAt = Date.now(); save(); rr(VIEWS.dashboard); };
  const off = document.querySelector('[data-rf-goal-off]');
  if (off) off.onclick = () => { const dg = RF.ensureDaily(); dg.enabled = false; dg.updatedAt = Date.now(); save(); rr(VIEWS.dashboard); };
  const on = document.querySelector('[data-rf-goal-on]');
  if (on) on.onclick = () => { const dg = RF.ensureDaily(); dg.enabled = true; dg.updatedAt = Date.now(); save(); rr(VIEWS.dashboard); };
  const rm = document.querySelector('#rfGoalRemind');
  if (rm) rm.onchange = e => { const dg = RF.ensureDaily(); dg.remindInApp = !!e.target.checked; dg.updatedAt = Date.now(); save(); };
  const tm = document.querySelector('#rfGoalTime');
  if (tm) tm.onchange = e => { const dg = RF.ensureDaily(); dg.remindTime = e.target.value || ''; dg.remindedDate = ''; dg.updatedAt = Date.now(); save(); };
};
RF.injectProfileExport = function () {
  const pf = document.querySelector('#main .pf');
  if (!pf || document.querySelector('#rfExpSub')) return;
  const hasOld = ALL.some(q => S.q[q.id] && S.q[q.id].ok === false) && S.errSnaps.length === 0;
  pf.insertAdjacentHTML('beforeend',
    '<div class="card mt2"><h3>🖨️ ' + tr('Export mistakes', 'تصدير الأخطاء') + '</h3>' +
    '<p class="rf-mini mt">' + tr('Only mistakes recorded as snapshots from now on can be exported.', 'بس الأخطاء المسجلة بنسخة ثابتة من دلوقتي هي اللي ينفع تتصدّر.') + '</p>' +
    (hasOld ? '<p class="rf-mini">⚠️ ' + tr('Older mistakes from before this update were not recorded as snapshots, so they are not available for export.', 'الأخطاء القديمة اللي قبل التحديث ده متسجلتش بنسخة ثابتة، فمش متاحة للتصدير.') + '</p>' : '') +
    '<div class="rf-chiprow mt"><label class="rf-mini">' + tr('Subject', 'المادة') + '</label><select id="rfExpSub"><option value="all">' + tr('All subjects', 'كل المواد') + '</option>' + Object.keys(SUBJECTS).map(s => '<option value="' + s + '">' + esc(RF.subName(meta,s)) + '</option>').join('') + '</select>' +
    '<label class="rf-mini">' + tr('Chapter', 'الشابتر') + '</label><select id="rfExpCh"><option value="all">' + tr('All chapters', 'كل الشابترات') + '</option></select></div>' +
    '<div class="row wrap mt"><button class="btn" data-act="rfExportProfile">' + tr('Export mistakes', 'تصدير الأخطاء') + '</button></div>' +
    '<p class="rf-mini mt">ℹ️ ' + tr('Recorded mistakes: ', 'الأخطاء المسجلة: ') + '<b>' + nfmt(S.errSnaps.length) + '</b></p></div>');
  if (pf.lastElementChild) pf.lastElementChild.setAttribute('data-rfx', '1');
  const ss = document.querySelector('#rfExpSub');
  const sc = document.querySelector('#rfExpCh');
  if (ss && sc) ss.onchange = () => {
    const v = ss.value;
    sc.innerHTML = '<option value="all">' + tr('All chapters', 'كل الشابترات') + '</option>' +
      (v === 'all' ? '' : subChapters(v).map(n => '<option value="' + n + '">' + esc(chLabel(n)) + '</option>').join(''));
  };
};


 if(ctx.cur.v==='dashboard'&&!document.querySelector('#main .rfg'))RF.injectDashboard();
 if(ctx.cur.v==='profile')RF.injectProfileExport();
}
