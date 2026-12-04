// @ts-nocheck
'use client';
import { L, nfmt } from './store';
const HAS_AR=/[؀-ۿ]/;
const I18N={"Sign in required": "مطلوب تسجيل الدخول", "Sign in with Google 🔐": "الدخول بجوجل 🔐", "The database is now protected. Sign in with Google once to keep saving your progress.": "قاعدة البيانات بقت محمية. سجّل بجوجل مرة واحدة عشان تقدمك يفضل يتحفظ.", "Welcome 👋": "أهلاً بيك 👋", "Do you already have an account with a name and password?": "عندك حساب قديم بالاسم وكلمة المرور؟", "Enter your old name and password once. Next time Google is enough.": "اكتب اسمك وكلمة المرور القديمة مرة واحدة، وبعدها جوجل بس هيكفي.", "Old name": "الاسم القديم", "Old password": "كلمة المرور القديمة", "Choose the name shown on the leaderboard.": "اختار الاسم اللي هيظهر في لوحة المتصدرين.", "Display name": "اسم العرض", "✓ Linked": "✓ تم الربط", "Soon sign-in will be with Google only. Link now to keep your points.": "قريبًا الدخول هيبقى بجوجل بس. اربط حسابك دلوقتي عشان نقاطك متضيعش.", "Confirm your current password, then choose your Google account.": "أكّد كلمة المرور الحالية، وبعدين اختار حساب جوجل.", "Password": "كلمة المرور", "Onboarding": "البداية", "Which academic year are you in? 🎓": "إنت في أنهي سنة دراسية؟ 🎓", "Compact progress": "التقدم المختصر", "Correct": "صح", "Wrong": "غلط", "Current": "الحالي", "Pending": "لسه", "✓ True": "✓ صح", "✗ False": "✗ غلط", "You": "إنت", "pts": "نقطة", "⚔ Challenge": "⚔ تحدّي", "Points": "النقاط", "Time": "الوقت", "Performance by subject": "الأداء حسب المادة", "🔁 Review Mistakes": "🔁 مراجعة الأخطاء", "Back to Dashboard": "الرجوع للرئيسية", "Questions for review": "أسئلة للمراجعة", "No mistakes 🎉": "مفيش أخطاء 🎉", "Friends Arena needs the online database.": "ساحة الأصدقاء محتاجة قاعدة البيانات أونلاين.", "Open Settings": "افتح الإعدادات", "Friends Arena": "ساحة الأصدقاء", "Compete with 1–3 friends in a private room": "نافس من ١ لـ ٣ أصحاب في روم خاص", "Compete with friends in a private room": "نافس أصحابك في روم خاص", "Create Room": "إنشاء روم", "Join Room": "دخول روم", "Join": "دخول", "Recent rooms": "آخر الرومات", "No rooms yet": "مفيش رومات لسه", "CODE": "الكود", "Create Competition": "إنشاء منافسة", "Question types": "أنواع الأسئلة", "Questions ·": "الأسئلة", "Questions": "الأسئلة", "Timer per question": "وقت كل سؤال", "Show Arabic translation": "إظهار الترجمة العربية", "Could not create room. Check database settings.": "تعذر إنشاء الروم. راجع إعدادات قاعدة البيانات.", "You are no longer in this room": "إنت مش في الروم ده بقى", "Room Lobby": "ردهة الروم", "Players": "اللاعبين", "Host": "المضيف", "Waiting for player…": "في انتظار لاعب…", "Room Code": "كود الروم", "Start Competition": "ابدأ المنافسة", "Leave room": "اترك الروم", "Get ready…": "استعد…", "Live Top": "الترتيب المباشر", "Standings": "الترتيب", "Back to Arena": "الرجوع للساحة", "Global Leaderboard": "المتصدرون", "Welcome back": "أهلاً بعودتك", "Sign in or create your account to keep your study progress and points synced across devices.": "سجّل الدخول أو أنشئ حسابك عشان تقدمك ونقاطك يتحفظوا على كل أجهزتك.", "Full name": "الاسم بالكامل", "If the name is new, an account will be created. If it already exists, enter its password to sign in.": "لو الاسم جديد هيتعمل حساب، ولو موجود اكتب كلمة المرور بتاعته.", "Continue": "متابعة", "10 pts": "١٠ نقاط", "Notifications": "الإشعارات", "Challenge not allowed: the player is offline, the ranking changed, or the gap is too big.": "التحدي مش مسموح: اللاعب أوفلاين أو الترتيب اتغير أو الفرق كبير.", "Could not send the challenge.": "تعذر إرسال التحدي.", "Connection error": "خطأ في الاتصال", "Cannot reach database": "تعذر الوصول لقاعدة البيانات", "Account record missing": "سجل الحساب مش موجود", "Choose a different name": "اختار اسم تاني", "Account missing": "الحساب مش موجود", "Answer shown": "تم عرض الإجابة", "View profile": "عرض الملف الشخصي", "Review mistakes": "مراجعة الأخطاء", "Nothing to review yet": "مفيش حاجة للمراجعة لسه", "No data yet": "مفيش بيانات لسه", "No sessions yet": "مفيش جلسات لسه", "Change background": "تغيير الخلفية", "Study time": "وقت المذاكرة", "Questions answered": "أسئلة اتحلت", "Weekly activity": "النشاط الأسبوعي", "Recent sessions": "آخر الجلسات", "Edit profile": "تعديل الملف الشخصي", "Let classmates view my profile": "اسمح لزمايلي يشوفوا ملفي الشخصي", "Only students in your academic year can open it from your link or the leaderboard.": "طلاب سنتك الدراسية بس هم اللي يقدروا يفتحوه من رابطك أو من المتصدرين.", "Remove background": "إزالة الخلفية", "This player has no profile yet.": "اللاعب ده معندوش ملف شخصي لسه.", "This profile is private.": "الملف الشخصي ده خاص.", "Could not load the profile. Check your connection.": "تعذر تحميل الملف. راجع الاتصال.", "Profile link copied. Only classmates in your year can open it.": "تم نسخ رابط الملف. زمايلك في سنتك بس هيقدروا يفتحوه.", "Upload image": "رفع صورة", "Only JPG, PNG or WebP images are allowed.": "مسموح بس بصور JPG أو PNG أو WebP.", "Could not read this image.": "تعذرت قراءة الصورة.", "The image is too heavy even after compression. Try another one.": "الصورة تقيلة حتى بعد الضغط. جرّب صورة تانية.", "Checking the image…": "جاري فحص الصورة…", "Inappropriate or explicit images are not allowed. Breaking this rule can get your profile removed.": "الصور غير اللائقة ممنوعة، ومخالفة القاعدة دي ممكن تؤدي لحذف ملفك الشخصي.", "Looks good. You can save it.": "الصورة تمام. تقدر تحفظها.", "Waiting for others…": "في انتظار الباقيين…", "Start Studying": "ابدأ المذاكرة", "Quick actions": "إجراءات سريعة", "Quick exam": "امتحان سريع", "Revise fast": "راجع بسرعة", "Play together": "العبوا مع بعض", "Edit": "تعديل", "Settings": "الإعدادات", "Profile": "الملف الشخصي", "Study & Practice": "المذاكرة والتدريب", "Review": "مراجعة", "Exam": "امتحان", "Session summary": "ملخص الجلسة", "Start Session": "ابدأ الجلسة", "Subjects": "المواد والمواضيع", "Flashcards": "البطاقات", "Comparison tables": "جداول المقارنة", "✗ Again": "✗ مرة تانية", "✓ I know it": "✓ عارفها", "All-time": "طول الوقت", "This week": "الأسبوع ده", "No players yet": "مفيش لاعبين لسه", "My Progress": "تقدمي", "Accuracy": "الدقة", "total": "الإجمالي", "Mistakes to review": "أخطاء للمراجعة", "Mastery by subject": "الإتقان حسب المادة", "Answer some questions first": "جاوب على شوية أسئلة الأول", "Mon": "الإثنين", "Tue": "الثلاثاء", "Wed": "الأربعاء", "Thu": "الخميس", "Fri": "الجمعة", "Sat": "السبت", "Sun": "الأحد", "Rank": "الترتيب", "Overall mastery": "الإتقان العام", "Day streak": "أيام متتالية", "days in a row": "يوم متتالي", "based on points": "حسب النقاط", "Online": "أونلاين", "Offline": "أوفلاين", "Next": "التالي", "Back": "رجوع", "Submit": "تأكيد", "Skip": "تخطي", "Finish": "إنهاء", "Retry": "إعادة", "Save": "حفظ", "Cancel": "إلغاء", "Close": "إغلاق", "Delete": "حذف", "Level": "المستوى", "Score": "النتيجة", "Streak": "السلسلة", "Best streak": "أفضل سلسلة", "Correct answers": "الإجابات الصحيحة", "Accuracy ": "الدقة", "Questions answered ": "أسئلة اتحلت", "Show answer": "عرض الإجابة", "Hint": "تلميح", "Explanation": "الشرح", "Correct!": "صح!", "Wrong!": "غلط!", "Results": "النتائج", "Play again": "العب تاني", "Weak topics": "المواضيع الضعيفة", "Reset all progress": "مسح كل التقدم", "SECURE ACCOUNT ACCESS": "دخول آمن للحساب", "Finished": "خلّص", "Playing…": "بيلعب…", "Final Results 🏆": "النتيجة النهائية 🏆", "Your score is saved ·": "نتيجتك اتحفظت ·", "Create Room": "إنشاء روم", "Rematch": "إعادة المباراة", "Share result": "شارك النتيجة"};
function i18nPick(s){
  if(typeof s!=='string'||s.indexOf(' · ')<0)return s;
  const want=L()==='ar';
  const parts=s.split(' · ');
  const isA=parts.map(p=>HAS_AR.test(p));
  if(!isA.some(x=>x)||isA.every(x=>x))return s;
  const keep=parts.filter((p,i)=>isA[i]===want);
  return keep.join(' · ');
}
function i18nStr(s){
  if(typeof s!=='string')return s;
  let x=i18nPick(s);
  if(L()==='ar'&&!HAS_AR.test(x)){const t=x.trim();if(t){const d=I18N[t];if(d!==undefined)x=x.replace(t,d);else x=i18nDyn(x);}}
  return x;
}
const I18N_RX=[
 [/^(\d+) questions?$/,n=>nfmt(n)+' سؤال'],
 [/^(\d+) questions available$/,n=>nfmt(n)+' سؤال متاح'],
 [/^≈ (\d+) min$/,n=>'≈ '+nfmt(n)+' دقيقة'],
 [/^Level (\d+)$/,n=>'المستوى '+nfmt(n)],
 [/^(\d+) min$/,n=>nfmt(n)+' دقيقة'],
 [/^Number of questions ·\s*(\d*)$/,n=>'عدد الأسئلة'+(n?' · '+nfmt(n):'')],
 [/^(\d+) days? in a row$/,n=>nfmt(n)+' يوم متتالي'],
 [/^(\d+) pts$/,n=>nfmt(n)+' نقطة'],
];
function i18nDyn(x){const t=x.trim();
  const em=t.match(/^((?:\p{Extended_Pictographic}\uFE0F?\s*)+)(.+)$/u);if(em&&I18N[em[2]]!==undefined)return x.replace(t,em[1]+I18N[em[2]]);for(const [re,fn] of I18N_RX){const m=t.match(re);if(m)return x.replace(t,fn(...m.slice(1)));}return x;}
function i18nUiPair(el){
  if(el.closest('.opt,.dua,.qen,.qar,.fc .e,.fc .a,.wb')||(el.closest('.fb')&&!el.closest('.head')))return false;
  if(el.classList.contains('note'))return true;
  if(/^\s*·/.test(el.textContent))return true;
  let p=el.previousSibling;
  while(p&&p.nodeType===3&&!p.nodeValue.trim())p=p.previousSibling;
  if(p&&p.nodeName==='BR')return true;
  if(p&&(p.nodeType===3||!(p.classList&&p.classList.contains('ar'))))return !!(p.nodeType===3?p.nodeValue.trim():p.textContent.trim());
  return false;
}
function i18nPairs(root){
  const ar=L()==='ar';
  root.querySelectorAll('.ar').forEach(el=>{
    if(el.dataset.i18n)return;
    if(!i18nUiPair(el))return;
    el.dataset.i18n='1';
    if(!ar){el.style.display='none';const p=el.previousSibling;if(p&&p.nodeName==='BR')p.remove();return;}
    el.classList.remove('ar-opt');el.style.display='';
    el.textContent=el.textContent.replace(/^\s*·\s*/,'');
    let p=el.previousSibling;
    while(p){const q=p.previousSibling;if(p.nodeType===3)p.nodeValue='';else if(p.nodeName==='BR'||(p.nodeType===1&&!p.classList.contains('ar')&&p.tagName!=='B'&&p.tagName!=='I'||false))p.style.display='none';else if(p.nodeType===1&&p.tagName!=='BR')p.style.display='none';p=q;}
  });
}
function i18nNode(root){
  if(!root||root.nodeType===8)return;
  if(root.nodeType===3){const v=root.nodeValue;const n=i18nStr(v);if(n!==v)root.nodeValue=n;return;}
  if(root.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(root.tagName)&&root.tagName!=='INPUT')return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const arr=[];
  while((n=w.nextNode())){if(n.parentNode&&/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName))continue;if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('.qen,.qar,.opt,.fcard,.flip,.cardface'))continue;arr.push(n);}
  arr.forEach(t=>{const v=t.nodeValue;const x=i18nStr(v);if(x!==v)t.nodeValue=x;});
  const els=root.querySelectorAll?[root,...root.querySelectorAll('[title],[placeholder],[aria-label],[alt]')]:[];
  els.forEach(e=>['title','placeholder','aria-label'].forEach(a=>{const v=e.getAttribute&&e.getAttribute(a);if(v){const x=i18nStr(v);if(x!==v)e.setAttribute(a,x);}}));
  i18nPairs(root.nodeType===1?root:document);
}

export function translateHtml(html,meta){
 const root=document.createElement('div'); root.innerHTML=html;
 if(meta)for(const obj of [meta.TOPICS,meta.TYPES,meta.SUBJECTS])for(const v of Object.values(obj||{}))if(v.en&&v.ar)I18N[v.en]=v.ar;
 i18nNode(root);return root.innerHTML;
}
