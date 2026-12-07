'use client';
// Daily challenge card for the Bebo page. Reads only state the app already keeps:
//   S.days[dkey()].a  answers answered today (written by addPoints in lib/store)
//   S.dgoal.target    the user's daily answer goal (lib/features)
//   S.dchal[date]     today's challenge result { s: score, t: secs, ts } (Views sessionFinish)
// The button runs the app's own daily-challenge action, unchanged.
import React, { useEffect, useState } from 'react';
import { S, subscribe, tr, nfmt } from '@/lib/store';
import { R2 } from '@/lib/r2';
import { startDailyChallenge } from './Views';

export default function BeboDaily() {
  const [, tick] = useState(0);
  useEffect(() => subscribe(() => tick((n) => n + 1)), []);
  const d = R2.today();
  const done = (S.dchal && S.dchal[d]) || null;
  const answered = Number((S.days && S.days[d] && S.days[d].a) || 0);
  const target = Number((S.dgoal && S.dgoal.target) || 20) || 20;
  const pct = Math.max(0, Math.min(100, Math.round((answered * 100) / target)));
  return (
    <div className="bbday">
      <h4>
        {tr("Today's challenge", 'تحدي اليوم')}
        <em>{tr('5 questions', '٥ أسئلة')}</em>
      </h4>
      <div className="bar"><span style={{ width: pct + '%' }} /></div>
      <small>{nfmt(answered)} {tr('of', 'من')} {nfmt(target)} {tr('questions today', 'سؤال النهاردة')}</small>
      {done ? (
        <div className="okline">
          {tr('Challenge done · ' + done.s + '/5', 'خلصت التحدي · نتيجتك ' + nfmt(done.s) + ' من ٥')}
        </div>
      ) : (
        <button type="button" onClick={() => { startDailyChallenge(); }}>
          {tr('Start the challenge', 'ابدأ التحدي')}
        </button>
      )}
    </div>
  );
}
