// @ts-nocheck
/* My Plan (خطتي) — vendored from the Dec-1 2026 chunk patches (631641c + 91aea4c) and
   ported into source so rebuilds keep it. Dep map: r -> lib/store, M -> ctx.meta, J -> startSession. */
import { S, save, esc, toast, tr } from './store';
import { RF } from './features';

const r: any = { get S() { return S; }, UN: save, UQ: esc, oR: toast, tr };
let J: any = null;
let MREF: any = null;
let BANKREF: any = null;
const M: any = new Proxy({}, { get: (_t, k) => (MREF ? (MREF() || {})[k] : undefined) });

export const PL=(()=>{
/* deps the Dec-1 chunk had in scope: j = the question bank, R(sub) = chapter keys of a subject, D() = subjects of the user's year */
const j:any={filter:(f:any)=>(BANKREF?BANKREF():[]).filter(f)};
const R=(k:any)=>Object.keys(M.CHAPTERS||{}).filter(c=>M.CHAPTERS[c].sub===k);
const D=()=>Object.keys(M.SUBJECTS||{}).filter(k=>M.SUBJECTS[k].yr===r.S.year);
const AD='٠١٢٣٤٥٦٧٨٩';
const isAr=()=>r.tr("a","b")==="b";
const nz=x=>{x=String(x);return isAr()?x.replace(/\d/g,q=>AD[q]):x};
const esc=x=>r.UQ(String(x==null?"":x));
const T2=(en,ar)=>r.tr(en,ar);
const DNA=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const DNE=['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DSA=['س','ح','ن','ث','ر','خ','ج'];
const DSE=['Sa','Su','Mo','Tu','We','Th','Fr'];
const MNA=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const MNE=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dn=i=>isAr()?DNA[i]:DNE[i];
const dsh=i=>isAr()?DSA[i]:DSE[i];
const mn=i=>isAr()?MNA[i]:MNE[i];
const pad=x=>(x<10?'0':'')+x;
const ds=d0=>d0.getFullYear()+'-'+pad(d0.getMonth()+1)+'-'+pad(d0.getDate());
const pd=s0=>{const a=String(s0).split('-');return new Date(+a[0],+a[1]-1,+a[2])};
const add=(s0,k)=>{const d0=pd(s0);d0.setDate(d0.getDate()+k);return ds(d0)};
const today=()=>ds(new Date());
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const sidx=s0=>(pd(s0).getDay()+1)%7;
const wstart=s0=>add(s0,-sidx(s0));
const tmin=s0=>{const a=String(s0||'0:0').split(':');return (+a[0]||0)*60+(+a[1]||0)};
const hm=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const f12=s0=>{const m=tmin(s0),h=Math.floor(m/60),mi=m%60;const ap=h>=12?T2('PM','م'):T2('AM','ص');return nz((h%12||12)+':'+pad(mi))+' '+ap};
const dlabel=s0=>{const d0=pd(s0);return dn(sidx(s0))+' '+nz(d0.getDate())+' '+mn(d0.getMonth())};
const uid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const st={sel:null,wk:null,sheet:null,form:null,more:0,edit:0};
const P0=()=>{let p=r.S.plan;if(!p||typeof p!=='object'||Array.isArray(p)){p=r.S.plan={v:1}}
 if(!Array.isArray(p.ex))p.ex=[];if(!Array.isArray(p.tk))p.tk=[];if(!Array.isArray(p.ins))p.ins=[];if(!Array.isArray(p.blocks))p.blocks=[];if(!p.set||typeof p.set!=='object')p.set={st:'17:00'};return p};
const COL={study:'#2f6bff',inst:'#7b8aa8',exam:'#ef4444',rev:'#f59e0b',done:'#22c55e'};
let tagT=null;
const save=()=>{try{r.UN()}catch(e){}clearTimeout(tagT);tagT=setTimeout(()=>{try{PL.tags()}catch(e){}},1200)};
/* ---- chapters / mastery ---- */
let t2c=null;
const topicMap=()=>{if(t2c)return t2c;t2c={};Object.keys(M.CHAPTERS).forEach(c=>{M.CHAPTERS[c].topics.forEach(t=>{t2c[t]=c})});return t2c};
const subOf=c=>M.CHAPTERS[c]&&M.CHAPTERS[c].sub;
const subName=k=>M.SUBJECTS[k]?(isAr()?M.SUBJECTS[k].ar:M.SUBJECTS[k].en):k;
const chNum=c=>{const k=subOf(c);const a=R(k);return a.indexOf(String(c))+1};
const chShort=c=>{const ch=M.CHAPTERS[c];if(!ch)return'?';const nm=(isAr()?ch.ar:ch.en).split('·')[1];return T2('Ch ','ش ')+nz(chNum(c))+(nm?' · '+nm.trim():'')};
const chTag=c=>T2('Ch','ف')+nz(chNum(c));
let _pj=null;const _pc={};
const poolOf=c=>{if(!M.CHAPTERS[c])return[];if(_pj!==j){_pj=j;for(const k in _pc)delete _pc[k]}if(_pc[c])return _pc[c];const tp=M.CHAPTERS[c].topics;return _pc[c]=j.filter(q=>tp.includes(q.tp))};
const stat=c=>{let seen=0,cc=0,ww=0;const pl=poolOf(c);pl.forEach(q=>{const x=r.S.q[q.id];if(x&&(x.n||0)>0){seen++;cc+=x.c||0;ww+=x.w||0}});return{tot:pl.length,seen,acc:(cc+ww)?cc/(cc+ww):null,n:cc+ww}};
const dueIn=c=>{const sr=r.S.srs||{},n=Date.now();return poolOf(c).filter(q=>sr[q.id]&&sr[q.id].d<=n).length};
const ready=c=>{const s0=stat(c);if(!s0.tot)return 0;const cov=s0.seen/s0.tot;const acc=s0.acc==null?0:s0.acc;const base=100*(cov*0.5+acc*0.4+0.1*Math.max(0,1-dueIn(c)/Math.max(1,s0.seen)));return Math.max(0,Math.round(base))};
const dueAll=()=>{const sr=r.S.srs||{},n=Date.now();return j.filter(q=>sr[q.id]&&sr[q.id].d<=n)};
const weakest=(k)=>{const L=[];Object.keys(M.CHAPTERS||{}).forEach(c=>{const s0=stat(c);if(s0.n>=5&&s0.acc!=null)L.push({c,acc:s0.acc,rd:ready(c)})});return L.sort((a,b)=>a.rd-b.rd).slice(0,k||3)};
const weight=c=>{const s0=stat(c);if(s0.acc==null||s0.n<5)return 1.6;return 1+(1-s0.acc)*2.2};
const exReady=e=>{const a=(e.chs||[]);return a.length?Math.round(a.reduce((z,c)=>z+ready(c),0)/a.length):0};
/* ---- tasks ---- */
const busy=(p,date,from,to)=>{const dow=sidx(date);const a=tmin(from),b=tmin(to);
 const L=[];p.ins.forEach(i=>{if(i.dow===dow)L.push([tmin(i.from),tmin(i.to)])});
 p.ex.forEach(e=>{if(e.date===date)L.push([tmin(e.from),tmin(e.to)])});
 p.tk.forEach(t=>{if(t.date===date&&t.from&&t.to)L.push([tmin(t.from),tmin(t.to)])});
 return L.some(z=>a<z[1]&&b>z[0])};
const slot=(p,date,dur)=>{let s0=tmin(p.set.st||'17:00');for(let k=0;k<20;k++){const e=s0+dur;if(e<=23*60+30&&!busy(p,date,hm(s0),hm(e)))return[hm(s0),hm(e)];s0+=30;if(s0+dur>23*60+30)break}
 const e=tmin(p.set.st||'17:00');return[hm(e),hm(e+dur)]};
const minsFor=g=>Math.max(30,Math.round(g*1.5/15)*15);
function plan(ex){const p=P0();
 p.tk=p.tk.filter(t=>!(t.ex===ex.id&&!t.ok));
 const t0=today();const eve=add(ex.date,-1);const chs=(ex.chs||[]).filter(c=>M.CHAPTERS[c]);
 if(!chs.length)return 0;
 const last=add(ex.date,-2);let n=diff(t0,last)+1;if(n<0)n=0;
 const made=[];
 const mk=(o)=>{const t={id:uid(),ex:ex.id,sub:ex.sub,ok:0,done:0};Object.assign(t,o);p.tk.push(t);made.push(t);return t};
 if(n>0){const W=chs.map(c=>({c,w:weight(c),k:1}));const S=Math.min(n*2,Math.max(chs.length,n));
  for(let z=chs.length;z<S;z++){let b=W[0],bv=-1;W.forEach(x=>{const v=x.w/(x.k+0.5);if(v>bv){bv=v;b=x}});b.k++}
  const first=W.slice().sort((a,b)=>b.w-a.w);const seq=[];first.forEach(x=>seq.push({c:x.c,rv:0,w:x.w}));
  for(let pass=2;pass<=3;pass++){first.forEach(x=>{if(x.k>=pass)seq.push({c:x.c,rv:1,w:x.w})})}
  seq.forEach((q,idx)=>{const day=add(t0,Math.min(n-1,Math.floor(idx*n/seq.length)));
   const tot=poolOf(q.c).length||20;const g=q.rv?Math.min(10,tot):Math.max(10,Math.min(tot,Math.round(14+4*(q.w-1)*2),30));
   const sl=slot(p,day,minsFor(g));
   mk({type:q.rv?'rev':'study',ch:q.c,date:day,from:sl[0],to:sl[1],goal:g})})}
 if(diff(t0,eve)>=0){const sl=slot(p,eve,30);mk({type:'eve',chs:chs.slice(),date:eve,from:sl[0],to:sl[1],goal:15})}
 return made.length}
/* ---- progress hook ---- */
function onAns(q){try{const p=r.S.plan;if(!p||!Array.isArray(p.tk)||!p.tk.length)return;const ch=topicMap()[q.tp];if(!ch)return;const t0=today();let ch2=0;
 p.tk.forEach(t=>{if(t.ok||t.date>t0)return;if(t.date<t0&&!t.late)return;if(!(t.ch==ch||(t.chs&&t.chs.includes(ch))))return;t.done=(t.done||0)+1;if(t.done>=t.goal){t.ok=1;t.at=Date.now();ch2=1}});
 if(ch2){try{r.oR("<div>"+T2("Plan task done ✓","خلصت مهمة من خطتك ✓")+"</div>",3500)}catch(e){}}
 if(ch2&&p.set&&p.set.pd!==t0){const td=p.tk.filter(t=>t.date===t0);if(td.length&&td.every(t=>t.ok)){p.set.pd=t0;r.S.pts=(r.S.pts||0)+20;try{r.oR("<div>"+T2("Day plan finished: +20 points 🎉","خلصت خطة النهارده: +٢٠ نقطة 🎉")+"</div>",4500)}catch(e){}}}
 r.UN()}catch(e){}}
/* ---- push ---- */
function ymd(s0){return +s0.replace(/-/g,'')}
function tags(){const p=r.S.plan;if(!p)return;const t0=today();const up=p.ex.filter(e=>e.date>t0).sort((a,b)=>a.date<b.date?-1:1);
 const o={plan_end:0,eve1:0,eve2:0,eve3:0};let end=0;p.tk.forEach(t=>{if(!t.ok&&t.date>=t0)end=Math.max(end,ymd(t.date))});up.forEach(e=>{end=Math.max(end,ymd(e.date))});o.plan_end=end;
 up.slice(0,3).forEach((e,i)=>{o['eve'+(i+1)]=ymd(add(e.date,-1))});
 o.lang=isAr()?'ar':'en';o.remind_h=(p.set&&p.set.rem)?parseInt(p.set.st||'17:00',10):-1;
 const w=window;w.OneSignalDeferred=w.OneSignalDeferred||[];w.OneSignalDeferred.push(async function(O){try{if(r.S.uid&&O.login&&(!O.User||O.User.externalId!==r.S.uid))await O.login(r.S.uid);O.User&&O.User.addTags&&O.User.addTags(Object.assign({},o,{plan_on:end>=ymd(t0)?'1':'0'}))}catch(e){}})}
function pushAsk(){const w=window;w.OneSignalDeferred=w.OneSignalDeferred||[];w.OneSignalDeferred.push(async function(O){try{if(O.Notifications&&O.Notifications.requestPermission)await O.Notifications.requestPermission();else await O.Slidedown.promptPush();try{r.S.uid&&O.login&&await O.login(r.S.uid)}catch(e){}tags();r.oR("<div>"+T2("Reminders enabled on this device","التذكيرات اتفعلت على الجهاز ده")+"</div>",3e3)}catch(e){r.oR("<div>"+T2("Could not enable notifications here","مقدرناش نفعّل الإشعارات هنا")+"</div>",3e3)}})}
/* ---- helpers for UI ---- */
const startQ=(pool,goal,mode)=>{const wrong=[],unseen=[],rest=[];pool.forEach(q=>{const x=r.S.q[q.id];if(x&&x.ok===false)wrong.push(q);else if(!x||!(x.n>0))unseen.push(q);else rest.push(q)});
 const sh=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const z=Math.floor(Math.random()*(k+1));[a[k],a[z]]=[a[z],a[k]]}return a};
 const out=sh(wrong).concat(sh(unseen)).concat(sh(rest)).slice(0,goal);J(sh(out),mode||'review',out.length)};
const taskTitle=t=>{if(t.type==='eve')return T2('Pre-exam review & quiz','مراجعة وكويز قبل الامتحان');
 if(t.type==='rev')return T2('Review: ','مراجعة: ')+chShort(t.ch);return T2('Study: ','مذاكرة: ')+chShort(t.ch)};
const kind=t=>t.ok?'done':(t.type==='rev'?'rev':'study');
const css=`.pl{max-width:760px;margin:0 auto;padding-bottom:90px}
.pl .plbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:14px 0 8px}
.pl .plnav{width:36px;height:36px;border-radius:11px;background:var(--surface-2);border:1px solid var(--border);display:grid;place-items:center;font-size:17px;cursor:pointer;color:var(--text)}
.pl .plcard{background:linear-gradient(160deg,var(--surface-2),var(--surface));border:1px solid var(--border);border-radius:18px;padding:14px;box-shadow:var(--sh)}
.pl .plgrid{display:flex;gap:2px;align-items:flex-start}
.pl .plhrs{width:22px;flex:none}.pl .plhrs div{font-size:10px;color:var(--faint);text-align:center;box-sizing:border-box}
.pl .plcol{flex:1;min-width:0}
.pl .plhead{text-align:center;margin-bottom:6px;cursor:pointer}.pl .plhead small{display:block;font-size:11px;color:var(--muted)}
.pl .plhead b{display:block;font-size:15px;padding:2px 0;border-radius:10px}
.pl .plhead.today b{background:var(--primary);color:#fff;box-shadow:0 6px 14px -4px var(--primary-glow)}.pl .plhead.sel b{outline:2px solid var(--primary)}
.pl .plbody{position:relative;border-radius:9px;background-image:repeating-linear-gradient(var(--border) 0 1px,transparent 1px var(--plh))}
.pl .plbody.today{background-color:var(--primary-soft)}
.pl .plblk{position:absolute;left:2px;right:2px;border-radius:8px;font-size:9.5px;font-weight:700;line-height:1.15;padding:2px;overflow:hidden;color:#fff;text-align:center;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 14px -8px rgba(0,0,0,.6)}
.pl .plnow{position:absolute;left:0;right:0;height:2px;background:#ff5a5a;z-index:3}.pl .plnow:before{content:"";position:absolute;right:-3px;top:-4px;width:9px;height:9px;border-radius:50%;background:#ff5a5a}
.pl .pllg{display:flex;gap:6px;flex-wrap:wrap;margin:10px 2px 0}.pl .pllg span{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);background:var(--surface-2);border:1px solid var(--border);border-radius:99px;padding:4px 10px}.pl .pllg i{width:9px;height:9px;border-radius:3px;display:inline-block}
.pl h2.plh{font-size:15px;font-weight:800;margin:20px 2px 10px;display:flex;justify-content:space-between;align-items:center}.pl h2.plh span{font-size:12px;color:var(--muted);font-weight:500}
.pl .pltk{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--border)}.pl .pltk:first-child{border-top:0}
.pl .plck{width:22px;height:22px;border-radius:7px;border:2px solid var(--border-2);flex:none;display:grid;place-items:center;font-size:13px;font-weight:900}.pl .plck.on{background:var(--ok);border-color:var(--ok);color:#04210f}
.pl .plchip{font-size:11px;padding:3px 9px;border-radius:99px;background:var(--primary-soft);color:var(--primary);border:1px solid var(--primary-soft);white-space:nowrap;cursor:pointer}.pl .plchip.g{background:var(--ok-soft);color:var(--ok)}.pl .plchip.r{background:var(--bad-soft);color:var(--bad)}.pl .plchip.y{background:var(--warn-soft);color:var(--warn)}
.pl .plbtn{background:var(--rf-grad-btn,var(--primary));color:#fff;border-radius:14px;padding:12px;text-align:center;font-weight:700;cursor:pointer;border:0;width:100%;font-size:14px}
.pl .plbtn.gh{background:transparent;border:1px solid var(--border-2);color:var(--text)}.pl .plbtn.rd{background:transparent;border:1px solid rgba(239,68,68,.4);color:var(--bad)}
.pl .plbar2{height:6px;background:var(--surface-3);border-radius:9px;overflow:hidden}.pl .plbar2 u{display:block;height:100%;background:var(--primary);border-radius:9px}
.pl .pleve{background:linear-gradient(135deg,rgba(245,158,11,.22),rgba(239,68,68,.16));border:1px solid rgba(245,158,11,.4);border-radius:18px;padding:13px;margin-bottom:12px}
.pl .plring{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;margin:0 auto}.pl .plring b{width:44px;height:44px;border-radius:50%;background:var(--surface);display:grid;place-items:center;font-size:17px;font-weight:800}
.pl .pltiles{display:flex;gap:8px}.pl .pltile{flex:1;min-width:0;text-align:center;padding:12px 4px;cursor:pointer}
.pl .plfab{position:fixed;bottom:84px;inset-inline-start:18px;width:54px;height:54px;border-radius:18px;background:var(--rf-grad-btn,var(--primary));display:grid;place-items:center;font-size:28px;color:#fff;box-shadow:0 14px 28px -8px var(--primary-glow);cursor:pointer;z-index:40;border:0}
.pl .pldim{position:fixed;inset:0;background:rgba(4,7,15,.62);backdrop-filter:blur(3px);z-index:90}
.pl .plsheet{position:fixed;left:0;right:0;bottom:0;margin:0 auto;max-width:560px;max-height:92vh;overflow:auto;background:var(--surface);border-radius:26px 26px 0 0;border:1px solid var(--border-2);padding:12px 16px 22px;z-index:91;box-shadow:0 -30px 60px rgba(0,0,0,.6)}
.pl .plsheet:before{content:"";display:block;width:42px;height:4px;border-radius:9px;background:var(--border-2);margin:0 auto 12px}
.pl .plseg{display:flex;background:var(--surface-2);border-radius:12px;padding:3px;gap:3px}.pl .plseg i{flex:1;text-align:center;padding:8px;border-radius:9px;font-style:normal;color:var(--muted);font-size:13px;cursor:pointer}.pl .plseg i.on{background:var(--primary);color:#fff;font-weight:700}
.pl .plf{margin-top:10px}.pl .plf label{display:block;font-size:11px;color:var(--faint);margin:0 2px 4px}
.pl .plf input,.pl .plf select{width:100%;background:var(--surface-2);border:1px solid var(--border-2);border-radius:12px;padding:11px 12px;color:var(--text);font:inherit;font-size:14px;min-height:44px}
.pl .plr2{display:flex;gap:8px}.pl .plr2>*{flex:1}
.pl .plopt{display:flex;gap:6px;flex-wrap:wrap}.pl .plopt i{font-style:normal;padding:7px 12px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border);font-size:12.5px;color:var(--muted);cursor:pointer}.pl .plopt i.on{background:var(--primary-soft);border-color:var(--primary);color:var(--text);font-weight:700}
.pl .plsw{width:44px;height:26px;border-radius:99px;background:var(--surface-3);position:relative;flex:none;cursor:pointer}.pl .plsw.on{background:var(--primary)}.pl .plsw i{position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.15s}.pl .plsw.on i{inset-inline-start:21px}
.pl .plrow{display:flex;align-items:center;gap:10px}.pl .plsb{justify-content:space-between}.pl .plmu{color:var(--muted);font-size:12px}.pl .plmt{margin-top:12px}
.pl .plkv{display:flex;justify-content:space-between;gap:10px;padding:5px 0}.pl .plkv span{color:var(--muted);font-size:12.5px}
.pl .plx{cursor:pointer;color:var(--muted);font-size:18px;padding:4px 8px}
.pl .plblk.dg,.pl .pltk[data-drag]{cursor:grab;touch-action:pan-y}
.pl .plblk.dg:active{cursor:grabbing}
.pl .plbody.drop,.pl .plhead.drop{outline:2px dashed var(--primary);outline-offset:-2px;background-color:var(--primary-soft)}
.pl .plhead.drop b{background:var(--primary);color:#fff}
.pl .plghost{position:fixed;z-index:9999;pointer-events:none;transform:translate(-50%,-50%);background:var(--primary);color:#fff;font-size:11px;font-weight:700;padding:7px 11px;border-radius:10px;box-shadow:0 12px 24px -8px rgba(0,0,0,.65);max-width:150px;text-align:center}
.pl .plmore{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;margin:0 0 12px;border:1px dashed var(--border-2);border-radius:16px;cursor:pointer;color:var(--muted)}.pl .plmore b{display:flex;flex-direction:column;gap:2px;font-size:13px;font-weight:700;color:var(--text)}
.pl .plmod{margin-bottom:12px;border:1.5px dashed var(--primary);border-radius:20px;padding:4px 6px 0;background:var(--primary-soft)}.pl .plmod .plcard,.pl .plmod .pleve,.pl .plmod .plmore{margin-bottom:8px!important}.pl .plmodh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 8px 8px;font-size:12.5px;font-weight:800}.pl .plmodh i{font-style:normal;display:inline-block;margin-inline-start:6px;padding:6px 11px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border-2);font-size:12px;font-weight:700;cursor:pointer}
.pl .plbin,.pl .plbta{width:100%;box-sizing:border-box;background:var(--surface-2);border:1px solid var(--border-2);border-radius:12px;padding:10px 12px;color:var(--text);font:inherit;font-size:14px;min-height:42px}.pl .plbta{resize:vertical;line-height:1.7}.pl .plnote{background:linear-gradient(160deg,rgba(245,158,11,.2),rgba(245,158,11,.08));border-color:rgba(245,158,11,.4)}
.pl .plhint{font-size:11.5px;color:var(--faint);margin:8px 2px 0}`;
function ensureCss(){if(document.getElementById('plcss'))return;const el=document.createElement('style');el.id='plcss';el.textContent=css;document.head.appendChild(el)}
/* ---- render ---- */
function weekView(p,ws){const t0=today();let lo=8,hi=20;
 const items=[];
 for(let k=0;k<7;k++){const dt=add(ws,k);const dow=k;
  p.ins.forEach(i=>{if(i.dow===dow)items.push({k,from:i.from,to:i.to,kind:'inst',lab:i.title,ref:'i:'+i.id})});
  p.ex.forEach(e=>{if(e.date===dt)items.push({k,from:e.from,to:e.to,kind:'exam',lab:T2('Exam ','امتحان ')+subName(e.sub),ref:'e:'+e.id})});
  p.tk.forEach(t=>{if(t.date===dt&&t.from)items.push({k,from:t.from,to:t.to,kind:kind(t),lab:t.type==='eve'?T2('Review','مراجعة'):(t.type==='rev'?T2('Rev ','مر ')+chTag(t.ch):chTag(t.ch)),ref:'t:'+t.id})})}
 items.forEach(x=>{lo=Math.min(lo,Math.floor(tmin(x.from)/60));hi=Math.max(hi,Math.ceil(tmin(x.to)/60))});
 hi=Math.min(24,Math.max(hi,lo+6));const H=30,rows=hi-lo,tot=rows*H;
 let hrs='';for(let h=lo;h<hi;h++)hrs+='<div style="height:'+H+'px">'+nz(h%12||12)+'</div>';
 let cols='';
 for(let k=0;k<7;k++){const dt=add(ws,k);const isT=dt===t0,isS=dt===st.sel;
  let body='';
  items.filter(x=>x.k===k).forEach(x=>{const top=(tmin(x.from)-lo*60)/60*H,hh=Math.max(18,(tmin(x.to)-tmin(x.from))/60*H-2);
   const dg=x.ref[0]==='t'?' dg" data-drag="'+x.ref.slice(2):'';
   body+='<div class="plblk'+dg+'" data-act="plopen" data-k="'+x.ref+'" style="top:'+top+'px;height:'+hh+'px;background:linear-gradient(160deg,'+COL[x.kind]+','+COL[x.kind]+'cc)'+(x.kind==='exam'?';border:1px solid rgba(255,255,255,.4)':'')+'">'+esc(x.lab)+'</div>'});
  if(isT){const nm=new Date().getHours()*60+new Date().getMinutes();if(nm>=lo*60&&nm<=hi*60)body+='<div class="plnow" style="top:'+((nm-lo*60)/60*H)+'px"></div>'}
  cols+='<div class="plcol"><div class="plhead'+(isT?' today':'')+(isS?' sel':'')+'" data-act="plday" data-k="'+dt+'"><small>'+dsh(k)+'</small><b>'+nz(pd(dt).getDate())+'</b></div><div class="plbody'+(isT?' today':'')+'" data-d="'+dt+'" style="height:'+tot+'px;--plh:'+H+'px">'+body+'</div></div>'}
 return '<div class="plcard" style="padding:12px 6px"><div class="plgrid"><div class="plhrs" style="margin-top:50px">'+hrs+'</div>'+cols+'</div></div>'}
function dayItems(p,dt){const L=[];const dow=sidx(dt);
 p.ins.forEach(i=>{if(i.dow===dow)L.push({from:i.from,html:rowHtml({ck:null,title:i.title,sub:T2('Institute','المعهد')+' · '+f12(i.from)+' – '+f12(i.to),ref:'i:'+i.id})})});
 p.ex.forEach(e=>{if(e.date===dt)L.push({from:e.from,html:rowHtml({ck:null,title:T2('Exam: ','امتحان: ')+subName(e.sub),sub:f12(e.from)+' – '+f12(e.to),chip:'<span class="plchip r">'+T2('Exam','امتحان')+'</span>',ref:'e:'+e.id})})});
 p.tk.forEach(t=>{const here=t.date===dt;const late=!t.ok&&t.date<dt&&dt===today();if(!here&&!late)return;
  const late2=late;
  L.push({from:late2?'00:00':(t.from||'00:00'),html:rowHtml({ck:t.ok?1:0,title:taskTitle(t),sub:(late2?T2('Late · ','متأخرة · '):'')+(t.from?f12(t.from)+' · ':'')+nz(Math.min(t.done||0,t.goal))+'/'+nz(t.goal)+' '+T2('questions','سؤال'),
   chip:t.ok?'<span class="plchip g">'+T2('Done','تم')+'</span>':'<span class="plchip" data-act="plgo" data-k="'+t.id+'">'+T2('Start','ابدأ')+'</span>',ref:'t:'+t.id,bar:t.ok?0:Math.round(100*(t.done||0)/t.goal)})})});
 L.sort((a,b)=>a.from<b.from?-1:1);return L.map(x=>x.html).join('')}
function rowHtml(o){return '<div class="pltk"'+(o.ref&&o.ref[0]==='t'?' data-drag="'+o.ref.slice(2)+'"':'')+'><div class="plck'+(o.ck?' on':'')+'" style="'+(o.ck===null?'visibility:hidden':'')+'">'+(o.ck?'✓':'')+'</div><div style="flex:1;min-width:0" data-act="plopen" data-k="'+o.ref+'"><b style="'+(o.ck?'opacity:.55;text-decoration:line-through':'')+'">'+esc(o.title)+'</b><div class="plmu">'+esc(o.sub)+'</div>'+(o.bar?'<div class="plbar2" style="margin-top:6px"><u style="width:'+o.bar+'%"></u></div>':'')+'</div>'+(o.chip||'')+'</div>'}
function ring(pc,col,txt){return '<div class="plring" style="background:conic-gradient('+col+' '+(pc*3.6)+'deg,var(--surface-3) 0)"><b>'+txt+'</b></div>'}
function weekly(p){const t0=today();const ws=wstart(t0);let tot=0,dn2=0;p.tk.forEach(t=>{if(t.date>=ws&&t.date<=add(ws,6)&&t.date<=t0){tot++;if(t.ok)dn2++}});
 let weak=null,wv=2;Object.keys(M.CHAPTERS).forEach(c=>{const s0=stat(c);if(s0.n>=5&&s0.acc<wv){wv=s0.acc;weak=c}});
 let ans=0;try{for(let k=0;k<7;k++){const dd=r.S.days&&r.S.days[add(ws,k)];if(dd)ans+=dd.a||0}}catch(e){}
 if(!tot&&!ans&&!weak)return'';
 return '<h2 class="plh">'+T2('Weekly report','تقريرك الأسبوعي')+'</h2><div class="plcard"><div class="plrow plsb"><div><b>'+(tot?T2(nz(dn2)+' of '+nz(tot)+' tasks done',nz(dn2)+' من '+nz(tot)+' مهام اتعملت'):T2('No tasks this week yet','مفيش مهام الأسبوع ده لسه'))+'</b>'+(ans?'<div class="plmu">'+T2(nz(ans)+' questions answered this week','حليت '+nz(ans)+' سؤال الأسبوع ده')+'</div>':'')+'</div>'+(tot?'<span class="plchip '+(dn2>=tot?'g':'')+'">'+nz(Math.round(100*dn2/tot))+'٪</span>':'')+'</div>'+(weak?'<div class="plrow plsb plmt"><div class="plmu">'+T2('Focus on: ','ركّز على: ')+esc(chShort(weak))+' ('+T2('accuracy ','دقتك ')+nz(Math.round(wv*100))+'٪)</div><span class="plchip y" data-act="plqz" data-k="'+weak+'">'+T2('Practice','تدرّب')+'</span></div>':'')+'</div>'}
function addSheet(p){const f=st.form;const subs=D();const chs=R(f.sub);
 const tab=(k,l)=>'<i class="'+(f.type===k?'on':'')+'" data-act="pltab" data-k="'+k+'">'+l+'</i>';
 let h='<div class="pldim" data-act="plclose"></div><div class="plsheet"><div class="plrow plsb"><b style="font-size:17px">'+(f.edit?T2('Edit','تعديل'):T2('Add new','إضافة جديدة'))+'</b><span class="plx" data-act="plclose">✕</span></div>';
 if(!f.edit)h+='<div class="plseg plmt">'+tab('exam',T2('Exam','امتحان'))+tab('study',T2('Study','مذاكرة'))+tab('inst',T2('Institute','المعهد'))+'</div>';
 if(f.type==='inst'){h+='<div class="plf"><label>'+T2('Title','العنوان')+'</label><input data-pl="title" value="'+esc(f.title)+'" placeholder="'+T2('e.g. Pharmacology lecture','مثلاً: محاضرة الأدوية')+'"></div>';
  h+='<div class="plf"><label>'+T2('Day (repeats weekly)','اليوم (بيتكرر كل أسبوع)')+'</label><select data-pl="dow">'+[0,1,2,3,4,5,6].map(i=>'<option value="'+i+'"'+(+f.dow===i?' selected':'')+'>'+dn(i)+'</option>').join('')+'</select></div>'}
 else{h+='<div class="plf"><label>'+T2('Subject','المادة')+'</label><select data-pl="sub" data-plre="1">'+subs.map(k=>'<option value="'+k+'"'+(f.sub===k?' selected':'')+'>'+esc(subName(k))+'</option>').join('')+'</select></div>';
  h+='<div class="plf"><label>'+(f.type==='exam'?T2('Date','تاريخ الامتحان'):T2('Date','اليوم'))+'</label><input type="date" data-pl="date" value="'+esc(f.date)+'"></div>'}
 if(f.type==='inst')h+='';
 h+='<div class="plf plr2"><div><label>'+T2('From','من')+'</label><input type="time" data-pl="from" value="'+esc(f.from)+'"></div><div><label>'+T2('To','إلى')+'</label><input type="time" data-pl="to" value="'+esc(f.to)+'"></div></div>';
 if(f.type==='exam'||f.type==='study'){h+='<div class="plf"><label>'+(f.type==='exam'?T2('Chapters in the exam','الشابترز اللي هتدخل'):T2('Chapter','الشابتر'))+'</label><div class="plopt">'+chs.map(c=>'<i class="'+(f.chs.includes(String(c))?'on':'')+'" data-act="plch" data-k="'+c+'">'+nz(chNum(c))+'</i>').join('')+'</div></div>'}
 if(f.type==='study')h+='<div class="plf"><label>'+T2('Goal (questions)','الهدف (عدد الأسئلة)')+'</label><div class="plopt">'+[10,15,20,30].map(g=>'<i class="'+(+f.goal===g?'on':'')+'" data-act="plgoal" data-k="'+g+'">'+nz(g)+'</i>').join('')+'</div></div>';
 if(f.type==='exam'){const n=Math.max(0,diff(today(),f.date||today())-1);
  h+='<div class="plcard plmt" style="background:var(--primary-soft)"><div class="plrow"><div style="flex:1"><b>'+T2('Auto study plan','خطة مذاكرة تلقائية')+'</b><div class="plmu">'+T2('Spreads the chapters over the days before the exam, more time for chapters you get wrong','بتوزّع الفصول على الأيام قبل الامتحان، وبتدّي وقت أكتر للفصول اللي بتغلط فيها')+'</div></div><div class="plsw'+(f.auto?' on':'')+'" data-act="plauto"><i></i></div></div>'+(f.auto?'<div class="plmu plmt">'+T2('Preview: ','معاينة: ')+nz(n)+T2(' days · ',' يوم · ')+nz(f.chs.length)+T2(' chapters',' فصل')+'</div>':'')+'</div>'}
 if(f.type==='exam'||f.type==='study')h+='<div class="plrow plsb plmt"><div class="plmu">'+T2('Remind me (phone notification)','فكّرني (إشعار على الموبايل)')+'</div><div class="plsw'+(f.rem?' on':'')+'" data-act="plrem"><i></i></div></div>';
 h+='<button class="plbtn plmt" data-act="plsave">'+(f.type==='exam'&&f.auto&&!f.edit?T2('Save & build plan','حفظ وتوليد الخطة'):T2('Save','حفظ'))+'</button></div>';return h}
function detailSheet(p){const [k,id]=st.sheet.split(':');let h='<div class="pldim" data-act="plclose"></div><div class="plsheet"><div class="plrow plsb"><div style="min-width:0">';
 if(k==='t'){const t=p.tk.find(x=>x.id===id);if(!t){return''}
  const s0=t.ch?stat(t.ch):null;
  h+='<b style="font-size:17px">'+esc(taskTitle(t))+'</b><div class="plmu">'+dlabel(t.date)+(t.from?' · '+f12(t.from)+' – '+f12(t.to):'')+'</div></div><span class="plx" data-act="plclose">✕</span></div>';
  h+='<div class="plcard plmt"><div class="plkv"><span>'+T2('Subject','المادة')+'</span><b>'+esc(subName(t.sub))+'</b></div>';
  const ex=p.ex.find(x=>x.id===t.ex);if(ex)h+='<div class="plkv"><span>'+T2('Exam','الامتحان')+'</span><b>'+dlabel(ex.date)+' · '+T2('in ','باقي ')+nz(Math.max(0,diff(today(),ex.date)))+T2(' days',' يوم')+'</b></div>';
  if(s0)h+='<div class="plkv"><span>'+T2('Your accuracy here','دقتك في الفصل')+'</span><b>'+(s0.acc==null?T2('no data yet','لسه مفيش بيانات'):nz(Math.round(s0.acc*100))+'٪')+'</b></div>';
  h+='</div><div class="plcard plmt"><div class="plrow plsb"><b>'+T2('Task goal: ','هدف المهمة: ')+nz(t.goal)+T2(' questions',' سؤال')+'</b><span class="plmu">'+nz(Math.min(t.done||0,t.goal))+' / '+nz(t.goal)+'</span></div><div class="plbar2 plmt"><u style="width:'+Math.round(100*Math.min(t.done||0,t.goal)/t.goal)+'%"></u></div></div>';
  if(!t.ok)h+='<button class="plbtn plmt" data-act="plgo" data-k="'+t.id+'">▶ '+(t.done?T2('Continue','كمّل الأسئلة'):T2('Start','ابدأ الأسئلة'))+'</button>';
  h+='<div class="plr2 plmt"><button class="plbtn gh" data-act="pledit" data-k="t:'+t.id+'">'+T2('Edit','تعديل')+'</button>'+(t.ok?'':'<button class="plbtn gh" data-act="plpost" data-k="'+t.id+'">'+T2('Move to tomorrow','أجّل لبكرة')+'</button>')+'<button class="plbtn rd" data-act="pldel" data-k="t:'+t.id+'">'+T2('Delete','حذف')+'</button></div></div>';return h}
 if(k==='e'){const e=p.ex.find(x=>x.id===id);if(!e)return'';
  h+='<b style="font-size:17px">'+T2('Exam: ','امتحان: ')+esc(subName(e.sub))+'</b><div class="plmu">'+dlabel(e.date)+' · '+f12(e.from)+' – '+f12(e.to)+'</div></div><span class="plx" data-act="plclose">✕</span></div>';
  h+='<div class="plcard plmt"><div class="plkv"><span>'+T2('Days left','الأيام المتبقية')+'</span><b>'+nz(Math.max(0,diff(today(),e.date)))+'</b></div><div class="plkv"><span>'+T2('Readiness','جاهزيتك')+'</span><b>'+nz(exReady(e))+'٪</b></div></div>';
  h+='<div class="plcard plmt"><b>'+T2('Chapters','الشابترز')+'</b>'+(e.chs||[]).map(c=>'<div class="plrow plsb" style="padding:6px 0"><span>'+esc(chShort(c))+'</span><span class="plchip '+(ready(c)>=70?'g':(ready(c)>=40?'y':'r'))+'">'+nz(ready(c))+'٪</span></div>').join('')+'</div>';
  h+='<button class="plbtn plmt" data-act="pleveq" data-k="'+e.id+'">'+T2('Quick quiz on these chapters','كويز سريع على فصول الامتحان')+'</button>';
  h+='<div class="plr2 plmt"><button class="plbtn gh" data-act="plre" data-k="'+e.id+'">'+T2('Rebuild plan','اعمل الخطة تاني')+'</button><button class="plbtn gh" data-act="pledit" data-k="e:'+e.id+'">'+T2('Edit','تعديل')+'</button><button class="plbtn rd" data-act="pldel" data-k="e:'+e.id+'">'+T2('Delete','حذف')+'</button></div></div>';return h}
 if(k==='i'){const i=p.ins.find(x=>x.id===id);if(!i)return'';
  h+='<b style="font-size:17px">'+esc(i.title)+'</b><div class="plmu">'+T2('Every ','كل ')+dn(i.dow)+' · '+f12(i.from)+' – '+f12(i.to)+'</div></div><span class="plx" data-act="plclose">✕</span></div>';
  h+='<div class="plr2 plmt"><button class="plbtn gh" data-act="pledit" data-k="i:'+i.id+'">'+T2('Edit','تعديل')+'</button><button class="plbtn rd" data-act="pldel" data-k="i:'+i.id+'">'+T2('Delete','حذف')+'</button></div></div>';return h}
 return''}

/* ---- v2 (1,2,3): today-first card, daily auto re-plan, realistic load ---- */
const avgDay=()=>{let tot=0;for(let k=0;k<7;k++){const d=r.S.days&&r.S.days[add(today(),-k)];if(d)tot+=d.a||0}return Math.round(tot/7)};
const loadInfo=()=>{const p=P0(),t0=today();const ups=p.ex.filter(e=>e.date>t0);if(!ups.length)return null;
 let rem=0,behind=0,lastEx=ups[0].date;
 p.tk.forEach(t=>{if(t.ok)return;const ex=p.ex.find(e=>e.id===t.ex);if(!ex||ex.date<=t0)return;const left=Math.max(0,(t.goal||0)-(t.done||0));rem+=left;if(t.date<t0)behind+=left;if(ex.date>lastEx)lastEx=ex.date});
 const days=Math.max(1,diff(t0,lastEx));return{rem,behind,days,need:Math.ceil(rem/days),avg:avgDay()}};
function rebalance(force){const p=P0(),t0=today();
 const od=p.tk.filter(t=>!t.ok&&t.date<t0&&t.ex);let n=0;
 p.ex.filter(e=>e.date>t0&&p.tk.some(t=>t.ex===e.id)).forEach(e=>{
  if(!force&&!od.some(t=>t.ex===e.id))return;
  const key=t=>t.ch||(t.chs||[]).join(',');
  const keep=p.tk.filter(t=>t.ex===e.id&&!t.ok&&t.date===t0&&(t.done||0)>0);
  p.tk=p.tk.filter(t=>!keep.includes(t));
  n+=plan(e);
  const kc=new Set(keep.map(key));
  p.tk=p.tk.filter(t=>!(t.ex===e.id&&!t.ok&&t.date===t0&&kc.has(key(t))));
  keep.forEach(k=>p.tk.push(k))});
 p.tk.forEach(t=>{if(!t.ok&&!t.ex&&t.date<t0)t.date=t0});
 return n}

/* ---- v3 (7,8,9): study hour + reminder tag, no-exam routine, weekly goal + points ---- */
const studyHour=()=>{const H={};let n=0;(r.S.sess||[]).forEach(x=>{if(x&&x.date){const h=new Date(x.date).getHours();H[h]=(H[h]||0)+1;n++}});if(n<5)return null;let b=-1,bv=0;Object.keys(H).forEach(h=>{if(H[h]>bv){bv=H[h];b=+h}});return b<0?null:b};
const hourTxt=h=>f12(pad(h)+':00');
const routineCard=(p)=>{const t0=today();const tgt=(r.S.dgoal&&r.S.dgoal.target)||20;const dd=r.S.days&&r.S.days[t0];const done=dd?dd.a||0:0;const pc=Math.min(100,Math.round(100*done/tgt));
 let wk=null;try{wk=weakest(1)[0]}catch(e){}
 return '<div class="plcard" style="margin-bottom:12px"><div class="plrow plsb"><div><b>'+T2('Daily routine (no exam)','روتينك اليومي (من غير امتحان)')+'</b><div class="plmu">'+T2(done+' of '+tgt+' questions today','حليت '+nz(done)+' من '+nz(tgt)+' سؤال النهارده')+'</div></div>'+ring(pc,'var(--primary)',nz(pc)+'٪')+'</div><div class="plbar2" style="margin-top:8px"><u style="width:'+pc+'%"></u></div>'
 +(wk?'<button class="plbtn" style="margin-top:10px" data-act="plqz" data-k="'+wk.c+'">▶ '+T2('Drill your weakest chapter','دريّب أضعف فصل عندك')+' · '+esc(chShort(wk.c))+'</button>':'<div class="plmu" style="margin-top:8px">'+T2('Solve some questions and I will pick your weakest chapter.','حل شوية أسئلة وأنا أختارلك أضعف فصل.')+'</div>')+'</div>'};
const weekGoal=(p)=>{const t0=today(),ws=wstart(t0);let tot=0,dn2=0;p.tk.forEach(t=>{if(t.date>=ws&&t.date<=add(ws,6)){tot++;if(t.ok)dn2++}});if(!tot)return'';const pc=Math.round(100*dn2/tot);
 return '<div class="plcard" style="margin-bottom:12px"><div class="plrow plsb"><b>'+T2('Weekly goal','هدف الأسبوع')+'</b><span class="plmu">'+T2(dn2+' of '+tot+' tasks','تمت '+nz(dn2)+' من '+nz(tot)+' مهمة')+'</span></div><div class="plbar2" style="margin-top:8px"><u style="width:'+pc+'%"></u></div><div class="plmu" style="margin-top:6px">'+T2('Finish all of today\'s tasks to earn 20 points.','خلّص كل مهام النهارده وخد ٢٠ نقطة.')+'</div></div>'};
const timeCard=(p)=>{const h=studyHour();const on=!!p.set.rem;let x='';
 if(h!==null){x+='<div class="plmu">'+T2('You study most around '+hourTxt(h),'بتذاكر أكتر حوالي '+hourTxt(h))+'</div>';if(p.set.st!==pad(h)+':00')x+='<button class="plbtn gh" style="margin-top:8px" data-act="plsth" data-k="'+h+'">'+T2('Use it as my study time','خليه وقت مذاكرتي')+'</button>'}
 else x+='<div class="plmu">'+T2('Study a few sessions and I will learn your best hour.','ذاكر كام جلسة وأنا أعرف أنسب ساعة ليك.')+'</div>';
 x+='<div class="plrow plsb plmt"><div class="plmu">'+T2('Daily reminder at my study time','فكّرني كل يوم في وقت مذاكرتي')+'</div><div class="plsw'+(on?' on':'')+'" data-act="plremd"><i></i></div></div>';
 return '<div class="plcard" style="margin-bottom:12px"><b>'+T2('Study time','وقت المذاكرة')+' · '+hourTxt(parseInt((p.set.st||'17:00'),10))+'</b>'+x+'</div>'};
/* ---- v4 (10): drag a task to another day, 30-minute mode, .ics export ---- */
const paceMin=()=>{const s=[];P0().tk.forEach(t=>{const m=tmin(t.to)-tmin(t.from),g=+t.goal||0;if(m>0&&g>0)s.push(m/g)});if(!s.length)return 1.25;s.sort((a,b)=>a-b);return Math.max(.5,Math.min(4,s[Math.floor(s.length/2)]))};
function fit30(){const p=P0(),t0=today();const L=p.tk.filter(t=>!t.ok&&t.date<=t0);if(!L.length)return 0;
 const cap=Math.max(5,Math.round(30/paceMin()));let rem=0;L.forEach(t=>{rem+=Math.max(0,(t.goal||0)-(t.done||0))});
 if(rem<=cap)return -1;
 L.forEach(t=>{const left=Math.max(0,(t.goal||0)-(t.done||0));t.goal=(t.done||0)+Math.max(3,Math.round(left*cap/rem));t.q30=1;if((t.done||0)>=t.goal){t.ok=1;t.at=Date.now()}});
 return L.length}
const icsD=(d0,t0)=>String(d0).replace(/-/g,'')+'T'+String(t0||'09:00').replace(/:/g,'')+'00';
const icsEsc=s0=>String(s0==null?'':s0).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
const DAYC=['SA','SU','MO','TU','WE','TH','FR'];
function icsTxt(){const p=P0(),t0=today();const n0=new Date();const stp=n0.getUTCFullYear()+pad(n0.getUTCMonth()+1)+pad(n0.getUTCDate())+'T'+pad(n0.getUTCHours())+pad(n0.getUTCMinutes())+'00Z';
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rafiq//Study Plan//AR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:'+icsEsc(T2('Rafiq plan','خطة رفيق'))];
 const ev=(uid,s0,e0,sum,des)=>L.push('BEGIN:VEVENT','UID:'+uid+'@rafiq-nursing.com','DTSTAMP:'+stp,'DTSTART:'+s0,'DTEND:'+e0,'SUMMARY:'+icsEsc(sum),'DESCRIPTION:'+icsEsc(des),'END:VEVENT');
 p.tk.filter(t=>!t.ok&&t.date>=t0&&t.from).sort((a,b)=>a.date<b.date?-1:1).forEach(t=>{ev('t'+t.id,icsD(t.date,t.from),icsD(t.date,t.to||hm(tmin(t.from)+45)),taskTitle(t),subName(t.sub)+' · '+nz(t.goal||15)+T2(' questions',' سؤال'))});
 p.ex.filter(e=>e.date>=t0).sort((a,b)=>a.date<b.date?-1:1).forEach(e=>{ev('e'+e.id,icsD(e.date,e.from),icsD(e.date,e.to||hm(tmin(e.from)+120)),T2('Exam: ','امتحان: ')+subName(e.sub),T2('Chapters: ','الفصول: ')+(e.chs||[]).map(c=>chShort(c)).join(' / '))});
 p.ins.forEach(i=>{L.push('BEGIN:VEVENT','UID:i'+i.id+'@rafiq-nursing.com','DTSTAMP:'+stp,'DTSTART:'+icsD(t0,i.from),'DTEND:'+icsD(t0,i.to||hm(tmin(i.from)+60)),'RRULE:FREQ=WEEKLY;COUNT=12;BYDAY='+(DAYC[+i.dow]||'SA'),'SUMMARY:'+icsEsc(i.title),'END:VEVENT')});
 L.push('END:VCALENDAR');return L.join('\r\n')+'\r\n'}
function dlFile(name,txt){const b=new Blob([txt],{type:'text/calendar;charset=utf-8'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{try{URL.revokeObjectURL(u);a.remove()}catch(e){}},1500)}
function icsSave(){dlFile('rafiq-plan-'+String(today()).replace(/-/g,'')+'.ics',icsTxt())}
let dnd=null;
function dndInit(){if(typeof document==='undefined'||window.__plDnd)return;window.__plDnd=1;
 const clr=()=>{try{document.querySelectorAll('.plbody.drop,.plhead.drop').forEach(x=>x.classList.remove('drop'))}catch(e){}};
 const tgt=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('.plbody[data-d],.plhead[data-k]'):null};
 const tgtD=c=>c?((c.dataset&&c.dataset.d)||(c.dataset&&c.dataset.k)||null):null;
 window.addEventListener('pointerdown',e=>{try{const b=e.target&&e.target.closest?e.target.closest('[data-drag]'):null;if(!b)return;if(e.button&&e.button!==0)return;dnd={id:b.dataset.drag,x:e.clientX,y:e.clientY,el:b,lab:(b.textContent||'').trim().slice(0,40),on:0}}catch(x){}},{passive:true});
 window.addEventListener('pointermove',e=>{if(!dnd)return;try{
  if(!dnd.on){if(Math.abs(e.clientX-dnd.x)+Math.abs(e.clientY-dnd.y)<12)return;dnd.on=1;const g=document.createElement('div');g.className='plghost';g.textContent=dnd.lab;document.body.appendChild(g);dnd.g=g;dnd.el.style.opacity='.35'}
  dnd.g.style.left=e.clientX+'px';dnd.g.style.top=e.clientY+'px';
  const c=tgt(e.clientX,e.clientY);document.querySelectorAll('.plbody.drop,.plhead.drop').forEach(x=>{if(x!==c)x.classList.remove('drop')});if(c)c.classList.add('drop');
  if(e.cancelable)e.preventDefault();}catch(x){}},{passive:false});
 const end=e=>{if(!dnd)return;const s=dnd;dnd=null;try{clr();if(s.g)s.g.remove();s.el.style.opacity=''}catch(x){}
  if(!s.on)return;window.__plNoClick=Date.now()+700;
  try{const c=tgt(e.clientX,e.clientY),dt=tgtD(c);if(!dt)return;const p=P0(),x=p.tk.find(z=>z.id===s.id);if(!x||x.date===dt)return;x.date=dt;if(!x.ok&&x.late&&dt>=today())x.late=0;save();
   try{r.oR('<div>'+T2('Moved to ','اتنقلت لـ ')+dlabel(dt)+'</div>',2500)}catch(y){}
   const hd=document.querySelector('.plhead[data-k="'+dt+'"]');if(hd)hd.click();}catch(x){}};
 window.addEventListener('pointerup',end,{passive:true});
 window.addEventListener('pointercancel',()=>{if(dnd){try{if(dnd.g)dnd.g.remove();dnd.el.style.opacity=''}catch(e){}dnd=null}clr()},{passive:true});
}
/* ---- v6: free blocks (text, note, checklist, tasks, timer) ---- */
const dsave=(()=>{let t=null;return()=>{clearTimeout(t);t=setTimeout(()=>{try{save()}catch(e){}},800)}})();
const getB=id=>P0().blocks.find(x=>x.id===id);
function blockSet(id,f,v){const b=getB(id);if(!b||(f!=='text'&&f!=='title'))return;b[f]=String(v).slice(0,f==='title'?60:4000);dsave()}
const tmS=()=>st.tm||(st.tm={});
const fmtT=s0=>pad(Math.floor(s0/60))+':'+pad(s0%60);
function tmInit(){if(typeof window==='undefined'||window.__plTm)return;window.__plTm=1;setInterval(()=>{try{const S0=tmS();Object.keys(S0).forEach(id=>{const T=S0[id];if(!T||!T.run)return;const left=Math.max(0,Math.ceil((T.end-Date.now())/1000));document.querySelectorAll('[data-tm="'+id+'"]').forEach(el=>{el.textContent=fmtT(left)});if(left<=0){delete S0[id];try{r.oR('<div>'+T2('Timer finished ✓','التايمر خلص ✓')+'</div>',4000)}catch(e){}try{st.bump&&st.bump()}catch(e){}}})}catch(e){}},1000)}
function blockHtml(b,ed){const id=b.id;
 const ttl=ed?'<input class="plbin" data-plb="'+id+':title" value="'+esc(b.title||'')+'" placeholder="'+T2('Title','العنوان')+'" style="margin-bottom:8px">':(b.title?'<b style="display:block;margin-bottom:6px">'+esc(b.title)+'</b>':'');
 let x='';
 if(b.type==='text'||b.type==='note')x='<textarea class="plbta" rows="4" data-plb="'+id+':text" placeholder="'+T2('Write here…','اكتب هنا…')+'">'+esc(b.text||'')+'</textarea>';
 else if(b.type==='check'||b.type==='task'){const it=Array.isArray(b.items)?b.items:[];const dn=it.filter(i=>i.ok).length;
  x=(it.length?'<div class="plmu" style="margin-bottom:4px">'+T2(dn+' of '+it.length+' done',nz(dn)+' من '+nz(it.length)+' تمت')+'</div>':'')
  +it.map(i=>'<div class="pltk"><div class="plck'+(i.ok?' on':'')+'" data-act="plbck" data-k="'+id+':'+i.id+'">'+(i.ok?'✓':'')+'</div><div style="flex:1;min-width:0;'+(i.ok?'opacity:.55;text-decoration:line-through':'')+'">'+esc(i.t)+(i.date?'<div class="plmu" style="'+(!i.ok&&i.date<=today()?'color:var(--bad)':'')+'">'+dlabel(i.date)+'</div>':'')+'</div><span class="plx" data-act="plbit" data-k="'+id+':'+i.id+'">✕</span></div>').join('')
  +'<div class="plrow plmt" style="gap:6px"><input class="plbin" data-plbadd="1" maxlength="120" placeholder="'+T2('Add an item','ضيف عنصر')+'">'+(b.type==='task'?'<input type="date" class="plbin" data-plbdate="1" style="max-width:138px">':'')+'<button class="plbtn" style="width:auto;padding:10px 16px;flex:none" data-act="plbadd" data-k="'+id+'">＋</button></div>'}
 else if(b.type==='timer'){const T=tmS()[id];const mn=b.min||25;const left=T?(T.run?Math.max(0,Math.ceil((T.end-Date.now())/1000)):T.left):mn*60;
  x='<div style="text-align:center;margin:6px 0 10px"><b data-tm="'+id+'" style="font-size:40px;letter-spacing:1px">'+fmtT(left)+'</b></div><div class="plr2"><button class="plbtn" data-act="pltm" data-k="'+id+':go">'+(T&&T.run?'⏸ '+T2('Pause','إيقاف مؤقت'):'▶ '+T2('Start','ابدأ'))+'</button><button class="plbtn gh" data-act="pltm" data-k="'+id+':rs">↺ '+T2('Reset','من الأول')+'</button></div><div class="plopt plmt">'+[15,25,45,60].map(m=>'<i class="'+(mn===m?'on':'')+'" data-act="pltm" data-k="'+id+':m'+m+'">'+nz(m)+' '+T2('min','دقيقة')+'</i>').join('')+'</div>'}
 return '<div class="plcard'+(b.type==='note'?' plnote':'')+'" style="margin-bottom:12px">'+ttl+x+'</div>'}
function blkSheet(p){const f=st.form||{bt:'note',btitle:''};
 return '<div class="pldim" data-act="plclose"></div><div class="plsheet"><div class="plrow plsb"><b style="font-size:17px">'+T2('New block','بلوك جديد')+'</b><span class="plx" data-act="plclose">✕</span></div><div class="plf"><label>'+T2('Type','النوع')+'</label><div class="plopt">'+Object.keys(BT).map(k=>'<i class="'+(f.bt===k?'on':'')+'" data-act="plbt" data-k="'+k+'">'+T2(BT[k][0],BT[k][1])+'</i>').join('')+'</div></div><div class="plf"><label>'+T2('Title (optional)','العنوان (اختياري)')+'</label><input data-pl="btitle" maxlength="60" value="'+esc(f.btitle||'')+'"></div><button class="plbtn plmt" data-act="plbsave">'+T2('Add','أضف')+'</button></div>'}
function bAdd(id,t,date){const b=getB(id);if(!b)return;t=String(t||'').trim();if(!t)return;if(!Array.isArray(b.items))b.items=[];b.items.push({id:uid(),t:t.slice(0,120),ok:0,date:date||''});save()}
function bToggle(id,iid){const b=getB(id),i=b&&(b.items||[]).find(x=>x.id===iid);if(!i)return;i.ok=i.ok?0:1;save()}
function bItDel(id,iid){const b=getB(id);if(!b)return;b.items=(b.items||[]).filter(x=>x.id!==iid);save()}
function bNew(type,title){const p=P0();const b={id:uid(),type:BT[type]?type:'note',title:String(title||'').trim().slice(0,60),text:'',items:[],min:25};p.blocks.push(b);layGet(p);save();return b}
function bDel(id){const p=P0();p.blocks=p.blocks.filter(x=>x.id!==id);const L=layGet(p);L.ord=L.ord.filter(x=>x!=='b:'+id);L.hid=L.hid.filter(x=>x!=='b:'+id);save()}
function bTimer(id,cmd){const b=getB(id);if(!b)return;const S0=tmS(),T=S0[id];
 if(cmd==='go'){if(T&&T.run){T.left=Math.max(0,Math.ceil((T.end-Date.now())/1000));T.run=false}else{let left=T&&T.left>0?T.left:(b.min||25)*60;S0[id]={run:true,end:Date.now()+left*1000,left}}}
 else if(cmd==='rs'){delete S0[id]}
 else if(cmd[0]==='m'){b.min=+cmd.slice(1)||25;delete S0[id];save()}}
/* ---- v5: customizable layout (order + hide) ---- */
const MODS=[['now','Next task','مهمتك دلوقتي'],['exam','Exam status','حالة الامتحان'],['load','Load warning','تحذير الحمل'],['mode','Exam mode','وضع الامتحان'],['routine','Daily routine','الروتين اليومي'],['more','More','المزيد'],['cal','Week calendar','جدول الأسبوع'],['day','Day tasks','مهام اليوم'],['cd','Countdown','العد التنازلي'],['wr','Weekly report','تقريرك الأسبوعي']];
const SUBS=[['srs','Spaced review','مراجعة متباعدة'],['wk','Weakest 3 chapters','أضعف ٣ فصول'],['goal','Weekly goal','هدف الأسبوع'],['time','Study time','وقت المذاكرة']];
const normL=(arr,defs,extra)=>{const ids=defs.map(x=>x[0]).concat(extra||[]);const a=(Array.isArray(arr)?arr:[]).filter(x=>ids.includes(x));ids.forEach(x=>{if(!a.includes(x))a.push(x)});return a};
function layGet(p){let L=p.set.lay;if(!L||typeof L!=='object'||Array.isArray(L))L=p.set.lay={};L.ord=normL(L.ord,MODS,p.blocks.map(b=>'b:'+b.id));L.mo=normL(L.mo,SUBS);if(!Array.isArray(L.hid))L.hid=[];return L}
const BT={text:['Text','نص'],note:['Note','ملاحظة'],check:['Checklist','قائمة تشيك'],task:['My tasks','مهامي'],timer:['Timer','تايمر']};
const modName=id=>{if(id.slice(0,2)==='b:'){const b=P0().blocks.find(x=>'b:'+x.id===id);return b?(b.title||T2(BT[b.type][0],BT[b.type][1])):id}const d=MODS.concat(SUBS).find(x=>x[0]===id);return d?T2(d[1],d[2]):id};
const modWrap=(id,list,inner)=>'<div class="plmod"><div class="plmodh"><span>⠿ '+esc(modName(id))+'</span><span><i data-act="plmv" data-k="'+list+':'+id+':-1">▲</i><i data-act="plmv" data-k="'+list+':'+id+':1">▼</i><i data-act="plhd" data-k="'+id+'">'+T2('Hide','إخفاء')+'</i>'+(id.slice(0,2)==='b:'?'<i data-act="plbdel" data-k="'+id.slice(2)+'" style="color:var(--bad)">'+T2('Delete','حذف')+'</i>':'')+'</span></div>'+inner+'</div>';
function layout(p,M0){const M=Object.assign({},M0);p.blocks.forEach(b=>{M['b:'+b.id]=blockHtml(b,!!st.edit)});const L=layGet(p),ed=!!st.edit;st.vis=[];st.visS=[];let out=ed?'<button class="plbtn" style="margin-bottom:12px" data-act="plbnew">＋ '+T2('Add a block (text, checklist, note, tasks, timer)','أضف بلوك (نص، قائمة تشيك، ملاحظة، مهام، تايمر)')+'</button>':'';
 const subHtml=()=>{let h='',n=0;L.mo.forEach(id=>{const c=M[id];if(!c||(L.hid.includes(id)&&!ed))return;if(L.hid.includes(id))return;n++;st.visS.push(id);h+=ed?modWrap(id,'m',c):c});return{h,n}};
 L.ord.forEach(id=>{if(L.hid.includes(id))return;let c;
  if(id==='more'){const sb=subHtml();if(!sb.n)return;c=ed?sb.h:'<div class="plmore" data-act="plmore"><b>'+T2('More','المزيد')+' <span class="plmu">'+T2('review · weak chapters · weekly goal','مراجعة · أضعف الفصول · هدف الأسبوع')+'</span></b><span class="plchip">'+(st.more?T2('Hide','إخفاء'):nz(sb.n)+' '+T2('cards','كروت'))+' '+(st.more?'▴':'▾')+'</span></div>'+(st.more?sb.h:'');
   st.vis.push(id);out+=ed?modWrap(id,'o','<div class="plmu" style="padding:0 8px 8px">'+T2('Cards inside More','الكروت اللي جوه المزيد')+'</div>'+c):c;return}
  c=M[id];if(!c)return;st.vis.push(id);out+=ed?modWrap(id,'o',c):c});
 if(ed){const hid=MODS.concat(SUBS).concat(p.blocks.map(b=>['b:'+b.id,BT[b.type][0],BT[b.type][1]])).filter(x=>L.hid.includes(x[0]));
  out+='<div class="plcard" style="margin-bottom:12px"><b>'+T2('Hidden cards','كروت مخفية')+'</b>'+(hid.length?'<div class="plopt" style="margin-top:8px">'+hid.map(x=>'<i data-act="plhd" data-k="'+x[0]+'">＋ '+esc(x[0].slice(0,2)==='b:'?modName(x[0]):T2(x[1],x[2]))+'</i>').join('')+'</div>':'<div class="plmu" style="margin-top:4px">'+T2('Nothing hidden','مفيش حاجة مخفية')+'</div>')+'<button class="plbtn gh" style="margin-top:10px" data-act="plrst">'+T2('Reset to default layout','رجّع الترتيب الافتراضي')+'</button></div>'}
 return out}
function layMv(list,id,dir){const p=P0(),L=layGet(p);const vis=(list==='m'?st.visS:st.vis)||[];const vi=vis.indexOf(id),nb=vis[vi+dir];if(vi<0||!nb)return;const arr=(list==='m'?L.mo:L.ord).filter(x=>x!==id);const ni=arr.indexOf(nb);arr.splice(dir<0?ni:ni+1,0,id);if(list==='m')L.mo=arr;else L.ord=arr;save()}
function layHide(id){const p=P0(),L=layGet(p),i=L.hid.indexOf(id);if(i>=0)L.hid.splice(i,1);else L.hid.push(id);save()}
function layReset(){const p=P0();delete p.set.lay;save()}
function nextTask(p){const t0=today();
 const L=p.tk.filter(t=>!t.ok&&t.date<=t0).sort((a,b)=>a.date===b.date?(a.from<b.from?-1:1):(a.date<b.date?-1:1));
 if(L.length)return L[0];
 const U=p.tk.filter(t=>!t.ok&&t.date>t0).sort((a,b)=>a.date<b.date?-1:1);return U[0]||null}
function todayCard(p){const t0=today();const t=nextTask(p);let h='';const M={};
 if(t){const late=t.date<t0,fut=t.date>t0;const pc=Math.round(100*Math.min(t.done||0,t.goal)/(t.goal||1));
  h+='<div class="plcard" style="margin-bottom:12px;border-color:rgba(245,158,11,.45)"><div style="font-size:11px;font-weight:700;color:#f59e0b">'+(fut?T2('⏭ Next task','⏭ مهمتك الجاية'):T2('⚡ Do this now','⚡ اللي يتعمل دلوقتي'))+'</div>'
  +'<div class="plrow plsb plmt" style="margin-top:8px"><div style="min-width:0;flex:1"><b style="font-size:16px">'+esc(taskTitle(t))+'</b><div class="plmu">'+esc(subName(t.sub))+' · '+nz(Math.min(t.done||0,t.goal))+'/'+nz(t.goal)+' '+T2('questions','سؤال')+(t.from?' · '+f12(t.from):'')+(late?' · '+T2('late','متأخرة'):'')+(fut?' · '+dlabel(t.date):'')+'</div></div>'+ring(pc,'var(--primary)',nz(pc)+'٪')+'</div>'
  +'<div class="plbar2" style="margin-top:8px"><u style="width:'+pc+'%"></u></div><button class="plbtn" style="margin-top:10px" data-act="plgo" data-k="'+t.id+'">▶ '+((t.done||0)?T2('Continue','كمّل الأسئلة'):T2('Start','ابدأ الأسئلة'))+'</button><div class="plrow plsb" style="margin-top:8px"><div class="plmu">'+T2('Short on time?','معاك وقت قليل؟')+'</div><span class="plchip" data-act="plq30">⏱ '+T2('I have 30 minutes','معايا ٣٠ دقيقة')+'</span></div></div>'}
 M.now=h;h='';
 const up=p.ex.filter(e=>e.date>=t0).sort((a,b)=>a.date<b.date?-1:1)[0];const li=loadInfo();
 if(up){const dd=diff(t0,up.date),rd=exReady(up);
  let chip,col;if(li&&li.behind>0){chip=T2('Behind by '+li.behind+' q','متأخر '+nz(li.behind)+' سؤال');col='y'}else{chip=T2('On track','ماشي صح');col='g'}
  h+='<div class="plcard" style="margin-bottom:12px"><div class="plrow plsb"><b>'+(dd===0?T2('Exam today: ','الامتحان النهارده: '):T2('Exam in '+dd+' days: ','الامتحان بعد '+nz(dd)+' يوم: '))+esc(subName(up.sub))+'</b><span class="plchip '+col+'">'+chip+'</span></div>'
  +'<div class="plmu" style="margin-top:4px">'+T2('Readiness ','جاهزيتك ')+nz(rd)+'٪</div><div class="plbar2" style="margin-top:6px"><u style="width:'+rd+'%;background:linear-gradient(90deg,#f59e0b,#3b82f6)"></u></div>'
  +(li?'<div class="plmu" style="margin-top:8px">'+T2('Left: '+li.rem+' questions in '+li.days+' days = '+li.need+'/day. You solve about '+li.avg+'/day.','فاضل '+nz(li.rem)+' سؤال في '+nz(li.days)+' يوم = '+nz(li.need)+' في اليوم. وانت بتحل تقريباً '+nz(li.avg)+' في اليوم.')+'</div>':'')+'</div>'}
 M.exam=h;h='';
 if(li&&li.need>Math.max(10,li.avg*1.15)&&p.set.ld!==t0){
  h+='<div class="plcard" style="margin-bottom:12px;border-color:rgba(239,68,68,.4)"><b>'+T2('The plan is heavier than your pace','الخطة أتقل من سرعتك الحالية')+'</b><div class="plmu" style="margin-top:4px">'+T2('It needs '+li.need+'/day, you do ~'+li.avg+'/day. Pick one:','محتاجة '+nz(li.need)+' سؤال في اليوم وانت بتحل حوالي '+nz(li.avg)+'. اختار:')+'</div>'
  +'<div class="plr2 plmt"><button class="plbtn gh" data-act="plfit">'+T2('Fit to my pace','ظبّطها على سرعتي')+'</button><button class="plbtn gh" data-act="plpush">'+T2('I will push harder','هزوّد سرعتي')+'</button></div><div class="plmu" style="margin-top:6px">'+T2('Fitting lowers goals, so readiness at the exam will be lower.','لو ظبطتها على سرعتك الأهداف بتقل، فجاهزيتك يوم الامتحان هتبقى أقل.')+'</div></div>'}
 M.load=h;h='';
 const exs=p.ex.filter(e=>e.date>=t0&&diff(t0,e.date)<=3).sort((a,b)=>a.date<b.date?-1:1)[0];
 if(exs){const dd=diff(t0,exs.date);h+='<div class="pleve"><div class="plrow"><div style="flex:1"><b>'+T2('Exam mode · '+dd+' days left','وضع الامتحان · باقي '+nz(dd)+' يوم')+'</b><div class="plmu">'+esc(subName(exs.sub))+' · '+T2('weak-chapter drills and a timed mock','تدريب على الضعيف وامتحان تجريبي بتوقيت')+'</div></div></div><div class="plr2 plmt"><button class="plbtn gh" data-act="plmis" data-k="'+exs.id+'">'+T2('My mistakes','أخطائي')+'</button><button class="plbtn" data-act="plmock" data-k="'+exs.id+'">'+T2('Mock exam','امتحان تجريبي')+'</button></div></div>'}
 M.mode=h;h='';
 const dq=dueAll();
 if(dq.length){M.srs='<div class="plcard" style="margin-bottom:12px"><div class="plrow plsb"><div><b>'+T2('🔁 Spaced review','🔁 مراجعة متباعدة')+'</b><div class="plmu">'+T2(dq.length+' questions about to be forgotten','عندك '+nz(dq.length)+' سؤال قربت تنساهم')+'</div></div><span class="plchip" data-act="plsrs">'+T2('Start','ابدأ')+'</span></div></div>'}
 const wk=weakest(3);
 if(wk.length){M.wk='<div class="plcard" style="margin-bottom:12px"><b>'+T2('Weakest 3 chapters','أضعف ٣ فصول عندك')+'</b>'+wk.map(x=>'<div class="plrow plsb" style="padding:6px 0"><span>'+esc(subName(subOf(x.c)))+' · '+esc(chShort(x.c))+'</span><span class="plchip '+(x.rd>=70?'g':(x.rd>=40?'y':'r'))+'" data-act="plqz" data-k="'+x.c+'">'+nz(x.rd)+'٪ · '+T2('Drill','دريّب')+'</span></div>').join('')+'</div>'}
 M.routine=p.ex.some(e=>e.date>=t0)?'':routineCard(p);
 M.goal=weekGoal(p);M.time=timeCard(p);
 return M}
function html(){ensureCss();try{dndInit();tmInit()}catch(e){}const p=P0();const t0=today();if(!st.sel)st.sel=t0;if(!st.wk)st.wk=wstart(t0);
 const ws=st.wk;const a=pd(ws),b=pd(add(ws,6));
 const rng=nz(a.getDate())+(a.getMonth()!==b.getMonth()?' '+mn(a.getMonth()):'')+' – '+nz(b.getDate())+' '+mn(b.getMonth());
 if(p.set.rb!==t0){p.set.rb=t0;const nb=rebalance();if(nb){setTimeout(()=>{save();try{r.oR('<div>'+T2('Plan re-balanced for what you finished','الخطة اتظبطت على اللي خلصته')+'</div>',3500)}catch(e){}},0)}}
 const has=p.ex.length||p.tk.length||p.ins.length;
 let h='<div class="pl fade"><div class="plbar"><div><h1 style="margin:0">'+T2('My Plan','خطتي')+'</h1><div class="plmu">'+T2('Your study companion','رفيقك في المذاكرة')+'</div></div>'+((p.ex.length||p.tk.length)?'<span class="plchip" data-act="pledt" style="margin-inline-end:6px">'+(st.edit?'✓ '+T2('Done','تم'):'✏️ '+T2('Customize','تخصيص'))+'</span><span class="plchip" data-act="plice">📅 '+T2('Export .ics','تصدير .ics')+'</span>':'')+'</div>';
 if(!has){h+='<div class="plcard" style="text-align:center;padding:26px 18px"><div class="plring" style="background:var(--primary-soft);width:64px;height:64px;border-radius:20px"><b style="background:transparent;font-size:30px;width:auto;height:auto">＋</b></div><div style="font-size:18px;font-weight:800;margin-top:10px">'+T2('Start your plan in 30 seconds','ابدأ خطتك في ٣٠ ثانية')+'</div><div class="plmu" style="margin-top:6px">'+T2('Add your exam and I will spread the study over the days, and remind you the day before','ضيف امتحانك وأنا أوزّع المذاكرة على الأيام، وأفكّرك قبلها بيوم')+'</div><button class="plbtn" style="margin-top:16px" data-act="plnew" data-k="exam">＋ '+T2('Add your first exam','أضف أول امتحان')+'</button><div style="margin-top:12px;color:var(--primary);font-size:13px;cursor:pointer" data-act="plnew" data-k="inst">'+T2('or add your institute timetable','أو أضف جدول المعهد')+'</div></div>';
  h+='<h2 class="plh">'+T2('How it works','إزاي بتشتغل؟')+'</h2><div class="plcard">'+[['1',T2('Add the exam','ضيف الامتحان'),T2('Subject, date and chapters','المادة والتاريخ والشابترز')],['2',T2('The plan builds itself','الخطة بتتعمل لوحدها'),T2('A task every day, weak chapters first','مهمة كل يوم، والأضعف أولاً')],['3',T2('Close tasks by solving questions','تقفل المهمة بحل الأسئلة'),T2('And a quiz the day before the exam','ويجيلك كويز قبل الامتحان بيوم')]].map(x=>'<div class="plrow" style="padding:7px 0"><div class="plnav" style="flex:none;cursor:default">'+nz(x[0])+'</div><div><b>'+x[1]+'</b><div class="plmu">'+x[2]+'</div></div></div>').join('')+'</div>';
  h+='<button class="plfab" data-act="plnew" data-k="exam" aria-label="add">＋</button>';
  if(st.sheet==='add')h+=addSheet(p);return h+'</div>'}
 /* banners */
 const eves=p.ex.filter(e=>e.date===add(t0,1));
 eves.forEach(e=>{h+='<div class="pleve"><div class="plrow"><div class="plnav" style="flex:none;background:rgba(245,158,11,.25);color:#fcd34d;cursor:default">!</div><div style="flex:1"><b>'+T2('You have an exam tomorrow: ','عندك امتحان بكرة: ')+esc(subName(e.sub))+'</b><div class="plmu">'+T2('A quick quiz on the same chapters','كويز سريع على نفس الفصول')+'</div></div></div><div class="plr2 plmt"><button class="plbtn" data-act="pleveq" data-k="'+e.id+'">'+T2('Start 10-question quiz','ابدأ كويز ١٠ أسئلة')+'</button><button class="plbtn gh" data-act="plmis" data-k="'+e.id+'">'+T2('Review my mistakes','راجع أخطائي')+'</button></div></div>'});
 const late=p.tk.filter(t=>!t.ok&&t.date<t0&&!t.late).length;
 if(late)h+='<div class="plcard" style="margin-bottom:12px;border-color:rgba(245,158,11,.4)"><div class="plrow plsb"><div><b>'+T2(nz(late)+' missed task(s)',nz(late)+' مهمة فاتتك')+'</b><div class="plmu">'+T2('Move them to today?','تنقلهم لليوم؟')+'</div></div><span class="plchip y" data-act="plcatch">'+T2('Move to today','انقلها لليوم')+'</span></div></div>';
 const MD=todayCard(p);const SEC={};const base=h;h='';
 h+='<div class="plrow plsb" style="margin-bottom:10px"><div class="plnav" data-act="plwk" data-k="1">›</div><div style="text-align:center"><b>'+rng+'</b><div class="plmu" data-act="plwk" data-k="0" style="cursor:pointer">'+(ws===wstart(t0)?T2('This week','هذا الأسبوع'):T2('Back to this week','ارجع لهذا الأسبوع'))+'</div></div><div class="plnav" data-act="plwk" data-k="-1">‹</div></div>';
 h+=weekView(p,ws);
 h+='<div class="plhint">'+T2('Drag a task onto another day to move it','اسحب أي مهمة وارميها على يوم تاني عشان تنقلها')+'</div>';
 h+='<div class="pllg"><span><i style="background:'+COL.study+'"></i>'+T2('Study','مذاكرة')+'</span><span><i style="background:'+COL.inst+'"></i>'+T2('Institute','المعهد')+'</span><span><i style="background:'+COL.exam+'"></i>'+T2('Exam','امتحان')+'</span><span><i style="background:'+COL.rev+'"></i>'+T2('Review','مراجعة')+'</span><span><i style="background:'+COL.done+'"></i>'+T2('Done','تم')+'</span><span><i style="background:#ff5a5a;height:3px;width:12px"></i>'+T2('Now','الآن')+'</span></div>';
 SEC.cal=h;h='';
 const di=dayItems(p,st.sel);const cnt=p.tk.filter(t=>t.date===st.sel);
 h+='<h2 class="plh">'+(st.sel===t0?T2('Today · ','النهارده · '):'')+dlabel(st.sel)+'<span>'+(cnt.length?T2(nz(cnt.filter(t=>t.ok).length)+' of '+nz(cnt.length)+' done',nz(cnt.filter(t=>t.ok).length)+' من '+nz(cnt.length)+' تمت'):'')+'</span></h2><div class="plcard">'+(di||'<div class="plmu" style="text-align:center;padding:10px">'+T2('Nothing planned for this day','مفيش حاجة مخططة في اليوم ده')+'</div>')+'<div class="plmu" style="margin-top:8px">'+T2('A task closes when you solve its questions','المهمة بتتقفل لما تحل أسئلتها')+'</div></div>';
 SEC.day=h;h='';
 const up=p.ex.filter(e=>e.date>=t0).sort((x,y)=>x.date<y.date?-1:1).slice(0,3);
 if(up.length){h+='<h2 class="plh">'+T2('Countdown','العد التنازلي')+'<span>'+T2('Readiness per exam','جاهزيتك لكل امتحان')+'</span></h2><div class="pltiles">'+up.map((e,i)=>{const dd=diff(t0,e.date),rd=exReady(e),c=dd<=3?'#ef4444':(dd<=10?'#f59e0b':'#22c55e');return '<div class="plcard pltile" data-act="plopen" data-k="e:'+e.id+'">'+ring(rd,c,nz(dd))+'<div style="font-weight:700;font-size:12px;margin-top:7px">'+esc(subName(e.sub))+'</div><div class="plmu" style="font-size:10.5px">'+T2('ready ','جاهز ')+nz(rd)+'٪</div></div>'}).join('')+'</div>'}
 SEC.cd=h;h='';SEC.wr=weekly(p);h=base+layout(p,Object.assign({},MD,SEC));
 h+='<button class="plfab" data-act="plnew" data-k="exam" aria-label="add">＋</button>';
 if(st.sheet==='add')h+=addSheet(p);else if(st.sheet==='blk')h+=blkSheet(p);else if(st.sheet)h+=detailSheet(p);
 return h+'</div>'}
function newForm(type){const t0=today();const subs=D();const p=P0();return{type:type||'exam',sub:(r.S.sub&&subs.includes(r.S.sub))?r.S.sub:subs[0],date:type==='exam'?add(t0,7):t0,from:type==='exam'?'09:00':(p.set.st||'17:00'),to:type==='exam'?'11:00':hm(tmin(p.set.st||'17:00')+60),chs:[],goal:15,title:'',dow:sidx(t0),auto:true,rem:true}}
function fillForm(kind0,id){const p=P0();
 if(kind0==='e'){const e=p.ex.find(x=>x.id===id);return Object.assign(newForm('exam'),{edit:id,sub:e.sub,date:e.date,from:e.from,to:e.to,chs:(e.chs||[]).map(String),auto:false,rem:true})}
 if(kind0==='t'){const t=p.tk.find(x=>x.id===id);return Object.assign(newForm('study'),{edit:id,sub:t.sub,date:t.date,from:t.from,to:t.to,chs:t.ch?[String(t.ch)]:[],goal:t.goal})}
 const i=p.ins.find(x=>x.id===id);return Object.assign(newForm('inst'),{edit:id,title:i.title,dow:i.dow,from:i.from,to:i.to})}
return{blockSet,bAdd,bToggle,bItDel,bNew,bDel,bTimer,layMv,layHide,layReset,dueList:dueAll,rebalance,loadInfo,st,html,nz,P0,save,tags,pushAsk,onAns,today,add,diff,wstart,plan,poolOf,startQ,newForm,fillForm,uid,tmin,hm,exReady,topicMap,taskTitle,dlabel,subName,chShort,pd,ds,stat,ready,fit30,paceMin,icsSave,icsTxt,dndInit,css:ensureCss,isAr,T2}})();

export function PLdash(){try{let p=PL.P0(),t0=PL.today(),nx=p.ex.filter(x=>x.date>=t0).sort((a,b)=>a.date<b.date?-1:1)[0],td=p.tk.filter(x=>!x.ok&&x.date<=t0);if(!nx&&!td.length)return'';let tn=td.length,tt=tn===1?'مهمة واحدة':tn===2?'مهمتين':tn<=10?PL.nz(tn)+' مهام':PL.nz(tn)+' مهمة';return '<div class="card mt2" data-go="plan" style="cursor:pointer"><div class="row sb"><b>📅 '+r.tr('My Plan','خطتي')+'</b><span class="chip">'+(nx?PL.nz(PL.diff(t0,nx.date))+r.tr(' d left',' يوم'):r.tr('today','النهارده'))+'</span></div><div class="rf-mini mt">'+(nx?r.tr('Next exam: ','أقرب امتحان: ')+PL.subName(nx.sub)+' · ':'')+(tn?r.tr(tn+' task(s) open','فاضل '+tt):r.tr('All tasks done ✓','كل المهام تمام ✓'))+'</div></div>'}catch(e){return''}}

export function bindPlanActs(el: any) {
el.plnew=(e,t,a)=>{PL.st.sheet='add';PL.st.form=PL.newForm(e.dataset.k);a()},el.pltab=(e,t,a)=>{PL.st.form.type=e.dataset.k;a()},el.plch=(e,t,a)=>{let f=PL.st.form,c=String(e.dataset.k),i=f.chs.indexOf(c);i>=0?f.chs.splice(i,1):f.chs.push(c);a()},el.plgoal=(e,t,a)=>{PL.st.form.goal=+e.dataset.k;a()},el.plauto=(e,t,a)=>{PL.st.form.auto=!PL.st.form.auto;a()},el.plrem=(e,t,a)=>{PL.st.form.rem=!PL.st.form.rem;a()},el.plclose=(e,t,a)=>{PL.st.sheet=null;PL.st.form=null;a()},el.plday=(e,t,a)=>{PL.st.sel=e.dataset.k;a()},el.plwk=(e,t,a)=>{let k=+e.dataset.k;PL.st.wk=k===0?PL.wstart(PL.today()):PL.add(PL.st.wk||PL.wstart(PL.today()),7*k);a()},el.plopen=(e,t,a)=>{if(Date.now()<((window as any).__plNoClick||0))return;PL.st.sheet=e.dataset.k;a()},el.plsave=(e,t,a)=>{let f=PL.st.form;if(!f)return;let p=PL.P0(),id=f.edit||PL.uid();if(f.type==='inst'){if(!f.title||!f.title.trim()){r.oR('<div>'+r.tr('Add a title first','اكتب العنوان الأول')+'</div>',2500);return}let o=f.edit?p.ins.find(x=>x.id===f.edit):null;if(!o){o={id};p.ins.push(o)}Object.assign(o,{title:f.title.trim(),dow:+f.dow,from:f.from,to:f.to})}else if(f.type==='study'){if(!f.chs.length){r.oR('<div>'+r.tr('Pick a chapter first','اختار الشابتر الأول')+'</div>',2500);return}let o=f.edit?p.tk.find(x=>x.id===f.edit):null;if(!o){o={id,ok:0,done:0};p.tk.push(o)}Object.assign(o,{type:'study',sub:f.sub,ch:String(f.chs[0]),date:f.date,from:f.from,to:f.to,goal:+f.goal||15})}else{let o=f.edit?p.ex.find(x=>x.id===f.edit):null;if(!o){o={id};p.ex.push(o)}Object.assign(o,{sub:f.sub,date:f.date,from:f.from,to:f.to,chs:f.chs.map(String)});if(f.auto&&!f.edit){let n=PL.plan(o);r.oR('<div>'+r.tr(n+' study tasks added to your plan','اتضافت '+n+' مهمة مذاكرة لخطتك')+'</div>',3e3)}}if(f.rem){try{PL.pushAsk()}catch(e){}}PL.save();PL.st.sheet=null;PL.st.form=null;a()},el.plgo=(e,t,a)=>{let p=PL.P0(),x=p.tk.find(z=>z.id===e.dataset.k);if(!x)return;let pool=[];((x.chs&&x.chs.length)?x.chs:[x.ch]).forEach(c=>{pool=pool.concat(PL.poolOf(c))});PL.startQ(pool,Math.max(5,(x.goal||15)-(x.done||0)),'review')},el.plqz=(e,t,a)=>{PL.startQ(PL.poolOf(e.dataset.k),10,'review')},el.pleveq=(e,t,a)=>{let p=PL.P0(),x=p.ex.find(z=>z.id===e.dataset.k);if(!x)return;let pool=[];(x.chs||[]).forEach(c=>{pool=pool.concat(PL.poolOf(c))});PL.startQ(pool,10,'review')},el.plmis=(e,t,a)=>{let p=PL.P0(),x=p.ex.find(z=>z.id===e.dataset.k),pool=[];((x&&x.chs)||[]).forEach(c=>{pool=pool.concat(PL.poolOf(c))});let wr=pool.filter(q=>{let z=r.S.q[q.id];return z&&(z.w||0)>0});if(!wr.length){r.oR('<div>'+r.tr('No mistakes on these chapters yet','مفيش أخطاء على الفصول دي لسه')+'</div>',2500);return}PL.startQ(wr,Math.min(15,wr.length),'review')},el.plpost=(e,t,a)=>{let p=PL.P0(),x=p.tk.find(z=>z.id===e.dataset.k);if(!x)return;x.date=PL.add(PL.today(),1);PL.save();a()},el.plre=(e,t,a)=>{let p=PL.P0(),x=p.ex.find(z=>z.id===e.dataset.k);if(!x)return;let n=PL.plan(x);r.oR('<div>'+r.tr('Plan rebuilt: '+n+' tasks','اتعملت الخطة تاني: '+n+' مهمة')+'</div>',3e3);PL.save();a()},el.plcatch=(e,t,a)=>{PL.rebalance(false);PL.save();a()},el.plsrs=(e,t,a)=>{let q=PL.dueList();if(q.length)PL.startQ(q,Math.min(20,q.length),'review')},el.plmock=(e,t,a)=>{let p=PL.P0(),x=p.ex.find(z=>z.id===e.dataset.k);if(!x)return;let pool=[];(x.chs||[]).forEach(c=>{pool=pool.concat(PL.poolOf(c))});if(pool.length)PL.startQ(pool,Math.min(30,pool.length),'exam')},el.plsth=(e,t,a)=>{PL.P0().set.st=PL.hm(+e.dataset.k*60);PL.save();a()},el.plremd=(e,t,a)=>{let p=PL.P0();p.set.rem=!p.set.rem;if(p.set.rem){try{PL.pushAsk()}catch(x){}}PL.save();a()},el.plpush=(e,t,a)=>{PL.P0().set.ld=PL.today();PL.save();a()},el.plfit=(e,t,a)=>{let p=PL.P0(),t0=PL.today(),li=PL.loadInfo();if(!li||!li.need)return;let f=Math.max(.3,Math.min(1,Math.max(10,li.avg)/li.need));p.tk.forEach(x=>{if(!x.ok&&x.date>=t0){x.goal=Math.max(5,Math.floor((x.goal||10)*f));if((x.done||0)>=x.goal){x.ok=1;x.at=Date.now()}}});PL.save();a()},el.plbnew=(e,t,a)=>{PL.st.sheet='blk';PL.st.form={bt:'note',btitle:''};a()},el.plbt=(e,t,a)=>{if(PL.st.form)PL.st.form.bt=e.dataset.k;a()},el.plbsave=(e,t,a)=>{let f=PL.st.form||{};PL.bNew(f.bt||'note',f.btitle);PL.st.sheet=null;PL.st.form=null;a()},el.plbdel=(e,t,a)=>{if(!confirm(r.tr('Delete this block?','متأكد إنك عايز تمسح البلوك؟')))return;PL.bDel(e.dataset.k);a()},el.plbck=(e,t,a)=>{let k=e.dataset.k.split(':');PL.bToggle(k[0],k[1]);a()},el.plbit=(e,t,a)=>{let k=e.dataset.k.split(':');PL.bItDel(k[0],k[1]);a()},el.plbadd=(e,t,a)=>{let row=e.parentElement,i=row&&row.querySelector('[data-plbadd]'),d=row&&row.querySelector('[data-plbdate]');if(!i||!i.value.trim())return;PL.bAdd(e.dataset.k,i.value,d?d.value:'');a()},el.pltm=(e,t,a)=>{let k=e.dataset.k.split(':');PL.st.bump=a;PL.bTimer(k[0],k[1]);a()},el.pledt=(e,t,a)=>{PL.st.edit=!PL.st.edit;a()},el.plmv=(e,t,a)=>{let k=e.dataset.k.split(':');PL.layMv(k[0],k[1],+k[2]);a()},el.plhd=(e,t,a)=>{PL.layHide(e.dataset.k);a()},el.plrst=(e,t,a)=>{PL.layReset();a()},el.plmore=(e,t,a)=>{PL.st.more=PL.st.more?0:1;a()},el.plq30=(e,t,a)=>{let n=PL.fit30();if(n===0){r.oR('<div>'+r.tr('Nothing open for today','مفيش حاجة مفتوحة النهارده')+'</div>',2500);return}if(n<0){r.oR('<div>'+r.tr('Today already fits in 30 minutes','النهارده أصلاً في حدود ٣٠ دقيقة')+'</div>',2500);return}r.oR('<div>'+r.tr('Today now fits 30 minutes: '+n+' task(s)','ظبطت النهارده على ٣٠ دقيقة · '+PL.nz(n)+' مهمة')+'</div>',3000);PL.save();a()},el.plice=(e,t,a)=>{try{PL.icsSave()}catch(x){}try{r.oR('<div>'+r.tr('Calendar file downloaded','ملف التقويم نزل')+'</div>',2500)}catch(x){}a()},el.pledit=(e,t,a)=>{let kv=e.dataset.k.split(':');PL.st.form=PL.fillForm(kv[0],kv[1]);PL.st.sheet='add';a()},el.pldel=(e,t,a)=>{if(!confirm(r.tr('Delete this?','متأكد من الحذف؟')))return;let kv=e.dataset.k.split(':'),p=PL.P0(),arr=kv[0]==='e'?p.ex:kv[0]==='t'?p.tk:p.ins,i=arr.findIndex(x=>x.id===kv[1]);if(i>=0)arr.splice(i,1);PL.save();PL.st.sheet=null;a()}
}

export function initPlan(deps: { startSession: any; meta: () => any; bank: () => any[] }) {
  J = deps.startSession;
  BANKREF = deps.bank;
  MREF = deps.meta;
  if (!(RF as any).__planHooked) {
    (RF as any).__planHooked = true;
    const orig = RF.recordAnswer;
    RF.recordAnswer = function (...a: any[]) { orig.apply(this, a); try { PL.onAns(a[0]); } catch (e) {} };
  }
}
