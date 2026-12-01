// Hourly: decide which plan reminders are due in Africa/Cairo and send them
// through OneSignal, targeted by the tags the app sets on each device.
const KEY = process.env.ONESIGNAL_API_KEY;
const APP = '68ba20f5-20c1-4763-8470-60410ee992aa';
if (!KEY) { console.error('ONESIGNAL_API_KEY missing'); process.exit(1); }

const parts = Object.fromEntries(
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23', weekday: 'short'
  }).formatToParts(new Date()).map(p => [p.type, p.value])
);
const hour = +parts.hour;
const ymd = parts.year + parts.month + parts.day;
const isFri = parts.weekday === 'Fri';
console.log('Cairo hour:', hour, 'ymd:', ymd, 'friday:', isFri);

async function send(name, filters, headings, contents) {
  const res = await fetch('https://api.onesignal.com/notifications', {
    method: 'POST',
    headers: { 'Authorization': 'Key ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: APP,
      target_channel: 'push',
      filters,
      headings, contents,
      url: 'https://rafiq-nursing.com/plan',
      web_push_topic: name
    })
  });
  const body = await res.text();
  console.log(name, res.status, body);
  if (!res.ok) throw new Error(name + ' failed: ' + res.status);
}

const jobs = [];
// daily reminder at each user's chosen study hour (tag plan_hour, set by the app)
jobs.push(send('plan-daily',
  [
    { field: 'tag', key: 'plan_on', relation: '=', value: '1' },
    { operator: 'AND' },
    { field: 'tag', key: 'plan_hour', relation: '=', value: String(hour) }
  ],
  { en: 'Your plan for today is waiting 📚', ar: 'مهام خطتك للنهاردة مستنياك 📚' },
  { en: 'Open Rafiq and close today\'s tasks.', ar: 'افتح رفيق وخلّص مهام النهاردة.' }
));
// legacy devices without plan_hour keep the old 19:00 default
if (hour === 19) jobs.push(send('plan-daily',
  [
    { field: 'tag', key: 'plan_on', relation: '=', value: '1' },
    { operator: 'AND' },
    { field: 'tag', key: 'plan_hour', relation: 'not_exists' }
  ],
  { en: 'Your plan for today is waiting 📚', ar: 'مهام خطتك للنهاردة مستنياك 📚' },
  { en: 'Open Rafiq and close today\'s tasks.', ar: 'افتح رفيق وخلّص مهام النهاردة.' }
));
if (hour === 20) jobs.push(send('plan-exam-eve',
  [
    { field: 'tag', key: 'eve1', relation: '=', value: ymd },
    { operator: 'OR' }, { field: 'tag', key: 'eve2', relation: '=', value: ymd },
    { operator: 'OR' }, { field: 'tag', key: 'eve3', relation: '=', value: ymd }
  ],
  { en: 'Exam tomorrow! ⚡', ar: 'امتحانك بكرة! ⚡' },
  { en: 'A quick review tonight makes the difference.', ar: 'مراجعة سريعة النهاردة هتفرق معاك بكرة.' }
));
if (hour === 12 && isFri) jobs.push(send('plan-weekly',
  [{ field: 'tag', key: 'plan_on', relation: '=', value: '1' }],
  { en: 'Your weekly report is ready 📊', ar: 'تقريرك الأسبوعي جاهز 📊' },
  { en: 'See what you finished this week in My Plan.', ar: 'شوف أنجزت إيه الأسبوع ده في خطتي.' }
));

if (!jobs.length) console.log('nothing due this hour');
await Promise.all(jobs);
