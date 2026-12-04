// Post-build: per-route HTML head (unique title/description/canonical) + sitemap with trailing slashes.
// The app is a client-side SPA, so every route serves the same shell; this script rewrites the
// <head> tags per route so search engines see distinct pages instead of 19 copies of the home page.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://rafiq-nursing.com';
const OUT = path.join(process.cwd(), 'out');
const BASE = path.join(OUT, 'index.html');

const ROUTES = [
  { p: '',           t: 'رفيق | بنك أسئلة التمريض — ذاكر صح', d: 'منصة رفيق المجانية لطلاب التمريض: بنك أسئلة بالعربي من منهجك، بطاقات مراجعة، تحديات مع أصحابك، نقاط وسلسلة يومية تخليك تذاكر كل يوم وتجهز للامتحان.', idx: true, pr: '1.0' },
  { p: 'study',      t: 'المذاكرة والتدريب — أسئلة تمريض بالعربي | رفيق', d: 'اختار السنة والمادة والشابتر ونوع الأسئلة وابدأ جلسة مذاكرة أو امتحان محاكاة، بأسئلة من منهج التمريض ومعاها الترجمة العربية.', idx: true, pr: '0.9' },
  { p: 'subjects',   t: 'مواد التمريض والشابترات | رفيق', d: 'كل مواد التمريض مقسّمة بالسنة والشابتر والموضوع، وانتقل لأي شابتر وابدأ مراجعة أسئلته على طول.', idx: true, pr: '0.9' },
  { p: 'flashcards', t: 'بطاقات المراجعة (كروتي) | رفيق', d: 'بطاقات مراجعة بمراجعة متباعدة تساعدك تحفظ التعريفات والمقارنات والجداول قبل الامتحان.', idx: true, pr: '0.8' },
  { p: 'arena',      t: 'ساحة الأصدقاء — تحديات ومباريات | رفيق', d: 'اعمل روم في ساحة الأصدقاء، ابعت كود الدعوة لأصحابك، واتنافسوا على نفس الأسئلة في ماتش مباشر.', idx: true, pr: '0.8' },
  { p: 'leaderboard',t: 'المتصدرون — ترتيب النقاط | رفيق', d: 'شوف ترتيبك وترتيب أصحابك بالنقاط على مستوى المنصة، وأعلى المتصدرين كل أسبوع.', idx: true, pr: '0.7' },
  { p: 'daily',      t: 'تحدي اليوم — سلسلة المذاكرة | رفيق', d: 'تحدي يومي من أسئلة المنهج وسلسلة أيام تحافظ على مذاكرتك كل يوم وتكسب نقاط.', idx: true, pr: '0.7' },
  { p: 'badges',     t: 'الأوسمة والإنجازات | رفيق', d: 'اجمع الأوسمة وإنجازات المستوى والتحديات والسلسلة اليومية وانت شايف تقدمك.', idx: true, pr: '0.6' },
  { p: 'stats',      t: 'إحصائياتك — دقة الإجابات والنقاط | رفيق', d: 'شوف دقة إجاباتك ووقت مذاكرتك ونقاطك على مدار الأسبوع في مكان واحد.', idx: true, pr: '0.6' },
  { p: 'progress',   t: 'تقدمك في المنهج | رفيق', d: 'نسبة إنجازك في كل مادة وشابتر، واعرف إيه اللي ناقص تراجعه قبل الامتحان.', idx: true, pr: '0.6' },
  { p: 'plan',       t: 'خطتي — خطة المذاكرة اليومية | رفيق', d: 'خطة مذاكرة يومية على المنهج بمتابعة تقدمك وتذكيرات عشان متتأخرش.', idx: true, pr: '0.6' },
  { p: 'podcast',   t: 'بودكاست رفيق — كل شابتر متشرح صوت | رفيق', d: 'اسمع شرح كل شابتر في حوار بصوتين من كتاب المنهج نفسه، مع استكمال من آخر مكان وقفت عنده.', idx: true, pr: '0.7' },
  { p: 'bebo',       t: 'بيبو — مساعد المذاكرة | رفيق', d: 'بيبو مساعد المذاكرة اللي بيجاوب من أسئلة المنصة ويساعدك تفهم المنهج وتذاكر بذكاء.', idx: true, pr: '0.6' },
  { p: 'saved',      t: 'أسئلتي المحفوظة | رفيق', d: 'كل سؤال عملت له حفظ في مكان واحد للمراجعة السريعة.', idx: false },
  { p: 'review',     t: 'مراجعة الأخطاء | رفيق', d: 'راجع الأسئلة اللي غلطت فيها بمراجعة متباعدة لحد ما تتثبت.', idx: false },
  { p: 'results',    t: 'سجل النتائج | رفيق', d: 'كل جلسة مذاكرة وامتحان ونتيجتها ونقاطها.', idx: false },
  { p: 'profile',    t: 'الملف الشخصي | رفيق', d: 'بياناتك ومستواك ونقاطك وأوسمتك.', idx: false },
  { p: 'settings',   t: 'الإعدادات | رفيق', d: 'اللغة والمظهر والصوت وتفضيلات الإشعارات.', idx: false },
  { p: 'admin',      t: 'لوحة المشرفين | رفيق', d: 'لوحة إدارة المنصة.', idx: false },
  { p: 'message-admin', t: 'مراسلة الإدارة | رفيق', d: 'تواصل مع إدارة المنصة.', idx: false },
  { p: 'onesignal',  t: 'رفيق', d: 'إشعارات رفيق.', idx: false },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const urlOf = (p) => SITE + '/' + (p ? p + '/' : '');

function patchHead(html, r) {
  const url = urlOf(r.p);
  let h = html;
  const titleTag = '<title>' + esc(r.t) + '</title>';
  if (/<title>[^<]*<\/title>/.test(h)) h = h.replace(/<title>[^<]*<\/title>/, titleTag);
  else h = h.replace('</head>', titleTag + '</head>');
  h = h.replace(/<meta name="description" content="[^"]*"\/>/, '<meta name="description" content="' + esc(r.d) + '"/>');
  const canonTag = '<link rel="canonical" href="' + url + '"/>';
  if (/<link rel="canonical" href="[^"]*"\/>/.test(h)) h = h.replace(/<link rel="canonical" href="[^"]*"\/>/, canonTag);
  else h = h.replace('</head>', canonTag + '</head>');
  h = h.replace(/<meta property="og:title" content="[^"]*"\/>/, '<meta property="og:title" content="' + esc(r.t) + '"/>');
  h = h.replace(/<meta property="og:description" content="[^"]*"\/>/, '<meta property="og:description" content="' + esc(r.d) + '"/>');
  h = h.replace(/<meta property="og:url" content="[^"]*"\/>/, '<meta property="og:url" content="' + url + '"/>');
  h = h.replace(/<meta name="twitter:title" content="[^"]*"\/>/, '<meta name="twitter:title" content="' + esc(r.t) + '"/>');
  h = h.replace(/<meta name="twitter:description" content="[^"]*"\/>/, '<meta name="twitter:description" content="' + esc(r.d) + '"/>');
  if (!r.idx) {
    h = h.replace(/<meta name="robots" content="[^"]*"\/>/, '<meta name="robots" content="noindex, follow"/>');
  }
  return h;
}

// The app renders on the client, so the HTML itself used to carry no words at all.
// Give every route a real <noscript> fallback: the page's own heading, description and
// links, so a crawler or a browser with JS off still sees what the page is about.
const NAVLINKS = [
  ['study', 'المذاكرة والتدريب'], ['subjects', 'المواد والمواضيع'], ['flashcards', 'البطاقات والجداول'],
  ['arena', 'ساحة الأصدقاء'], ['leaderboard', 'المتصدرون'], ['daily', 'التحدي اليومي'],
  ['bebo', 'بيبو'], ['plan', 'خطتي'], ['progress', 'تقدمي'],
];
function patchBody(html, r) {
  const links = NAVLINKS.filter((l) => l[0] !== r.p)
    .map((l) => '<a href="' + urlOf(l[0]) + '" style="color:#7aa2ff">' + l[1] + '</a>').join(' · ');
  const block = '<noscript><div style="max-width:720px;margin:40px auto;padding:0 20px;font-family:system-ui,-apple-system,Segoe UI,Tahoma,sans-serif;line-height:1.9;color:#e9eefb;background:#0b1020;min-height:100vh">'
    + '<h1 style="font-size:26px;margin:0 0 12px">' + esc(r.t) + '</h1>'
    + '<p style="margin:0 0 16px;color:#b9c6e6">' + esc(r.d) + '</p>'
    + '<p style="margin:0 0 16px">' + links + '</p>'
    + '<p style="color:#8f9dbd;font-size:14px">رفيق — بنك أسئلة التمريض بالعربي مجانًا. <a href="' + SITE + '/" style="color:#7aa2ff">rafiq-nursing.com</a></p>'
    + '</div></noscript>';
  if (html.indexOf('<noscript>') >= 0) return html;
  return html.replace(/<body([^>]*)>/, '<body$1>' + block);
}

const base = fs.readFileSync(BASE, 'utf8');

for (const r of ROUTES) {
  const html = patchBody(patchHead(base, r), r);
  if (!r.p) { fs.writeFileSync(BASE, html); continue; }
  const dir = path.join(OUT, r.p);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

// 404 page: same shell, noindex, correct title
const nf = { p: '404', t: 'الصفحة غير موجودة | رفيق', d: 'الصفحة اللي بتدور عليها مش موجودة على رفيق.', idx: false };
const nfHtml = patchBody(patchHead(base, nf), nf);
fs.writeFileSync(path.join(OUT, '404.html'), nfHtml);
fs.mkdirSync(path.join(OUT, '404'), { recursive: true });
fs.writeFileSync(path.join(OUT, '404', 'index.html'), nfHtml);

// sitemap with trailing slashes (GitHub Pages serves /x/ and 301s /x)
const today = new Date().toISOString().slice(0, 10);
const urls = ROUTES.filter((r) => r.idx)
  .map((r) => '  <url>\n    <loc>' + urlOf(r.p) + '</loc>\n    <lastmod>' + today + '</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>' + r.pr + '</priority>\n  </url>')
  .join('\n');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n');

console.log('routes written:', ROUTES.length + 1, '| sitemap urls:', ROUTES.filter((r) => r.idx).length);
