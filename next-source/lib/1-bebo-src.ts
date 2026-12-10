// Auto-extracted from the original site. Do not edit by hand.
export const BEBO_HTML = `<button id="bebo-fab" aria-label="Bebo"><span class="bb-tip"></span></button>
<aside id="bebo-panel" aria-label="Bebo">
  <nav class="bb-side" id="bb-side"><div class="bb-sh"><div class="bb-sav"></div><b></b></div><button class="bb-newc" id="bb-newc"></button><div class="bb-sl" id="bb-sl"></div><div class="bb-sf"></div></nav><div class="bb-scrim" id="bb-scrim"></div>
  <section class="bb-main">
  <div class="bb-glow"></div>
  <div class="bb-top">
    <button class="bb-back" id="bb-back" type="button" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><button class="bb-menu" id="bb-menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><div class="bb-av" id="bb-av"></div>
    <div class="bb-nm" id="bb-nm"><b></b><span><i></i><em></em></span></div>
    <div class="bb-btn"><button id="bb-new" title="">＋</button><button id="bb-x" title="">✕</button></div>
  </div>
  <div class="bb-body" id="bb-body"></div>
  <div class="bb-chips" id="bb-chips"></div>
  <div class="bb-in"><div class="bb-slp" id="bb-slp"></div><div class="bb-mbar" id="bb-mbar"></div><button id="bb-att" class="bb-icobtn" title=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg></button><input type="file" id="bb-file" accept="image/*" hidden><button id="bb-mic" class="bb-icobtn" title=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg></button><textarea id="bb-txt" rows="1"></textarea><button id="bb-send" aria-label="send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg></button></div>
  <div class="bb-foot" id="bb-foot"></div>
  </section>
</aside>`;
export const BEBO_JS = `
(function(){
'use strict';
var EP='https://rafiq-ai.rafiq-ai.workers.dev';
var IMG={idle:'/assets/8be01ee510bb.jpg',think:'/assets/f7921adc7247.jpg',happy:'/assets/c142f48f7b9e.jpg',wave:'/assets/f7921adc7247.jpg'};
var $=function(s){return document.querySelector(s)};
var ar=function(){return document.documentElement.lang!=='en'};
var T=function(a,e){return ar()?a:e};
var hist=[],busy=false,state='idle',greeted=false,ctrl=null;
var chats=[],cur=null;
function uidk(){try{var u=firebase.auth().currentUser;return 'bebo_c_'+(u?u.uid:'anon')}catch(e){return 'bebo_c_anon'}}
function load(){try{chats=JSON.parse(localStorage.getItem(uidk())||'[]')}catch(e){chats=[]}}
function persist(){try{localStorage.setItem(uidk(),JSON.stringify(chats.slice(0,60)))}catch(e){}}
function newChat(go){var c={id:'c'+Date.now(),title:'',ts:Date.now(),msgs:[]};if(!go){chats.unshift(c)}cur=c;hist=c.msgs;return c}

function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function md(s){
  var h=esc(s).replace(/([A-Za-z][A-Za-z0-9\\-\\/' ]*[A-Za-z0-9])/g,function(m){return /^[A-Za-z]/.test(m)?'<span class="bb-en">'+m+'</span>':m}).replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(/\`([^\`]+)\`/g,'<b>$1</b>');
  var lines=h.split('\\n'),out='',ul=false,tbl=null,trows=0;
  function flushTbl(){if(tbl!==null){out+='<table class="bb-tbl">'+tbl+'</table>';tbl=null}}
  lines.forEach(function(l){
    if(/^\\s*\\|.*\\|\\s*$/.test(l)){
      if(ul){out+='</ul>';ul=false}
      var cells=l.replace(/^\\s*\\||\\|\\s*$/g,'').split('|').map(function(c){return c.trim()});
      if(cells.every(function(c){return /^:?-{2,}:?$/.test(c)}))return;
      if(tbl===null){tbl='';trows=0}
      var tag=trows===0?'th':'td';
      tbl+='<tr style="animation-delay:'+(trows*0.07).toFixed(2)+'s">'+cells.map(function(c){return '<'+tag+'>'+c+'</'+tag+'>'}).join('')+'</tr>';
      trows++;return;
    }
    flushTbl();
    var m=l.match(/^\\s*(?:[-*•]|\\d+[.)])\\s+(.*)/);
    if(m){if(!ul){out+='<ul>';ul=true}out+='<li>'+m[1]+'</li>'}
    else{if(ul){out+='</ul>';ul=false}l=l.replace(/^#{1,4}\\s*(.*)/,'<b>$1</b>');if(l.trim())out+='<p>'+l+'</p>'}
  });
  flushTbl();
  if(ul)out+='</ul>';return out;
}
function setState(s){
  state=s;var u='url('+IMG[s==='happy'?'happy':s==='think'?'think':s==='wave'?'wave':'idle']+')';
  var a=$('#bb-av');if(a)a.style.backgroundImage=u;var sa=document.querySelector('.bb-sav');if(sa)sa.style.backgroundImage=u;var b=document.querySelector('.bb-big');if(b)b.style.backgroundImage=u;
  var nm=$('#bb-nm');if(a)a.classList.toggle('busy',s==='think');if(nm)nm.classList.toggle('busy',s==='think');
}
var VID={"idle": "/assets/c591d1792374.mp4", "think": "/assets/113e1c022c11.mp4", "happy": "/assets/9031fdb03d36.mp4", "wave": "/assets/9031fdb03d36.mp4"};
var _ss=setState;setState=function(s){_ss(s);window.__orbLast=s;try{window.__orbSet(s)}catch(e){}var big=document.querySelector('.bb-big');if(big){var v=big.querySelector('video');var src=VID[s]||VID.idle;if(!v){big.style.backgroundImage='none';v=document.createElement('video');v.muted=true;v.loop=true;v.autoplay=true;v.playsInline=true;v.controls=false;v.disablePictureInPicture=true;v.disableRemotePlayback=true;v.setAttribute('controlslist','nodownload nofullscreen noremoteplayback');v.style.cssText='width:100%;height:100%;border-radius:50%;object-fit:cover;transform:scale(1.18)';big.appendChild(v)}if(v.getAttribute('data-s')!==s){v.setAttribute('data-s',s);v.src=src;v.play().catch(function(){})}}};
function status(t){var e=document.querySelector('#bb-nm em');if(e)e.textContent=t}
function ui(){renderSide();
  $('#bb-nm b').textContent=T('بيبو','Bebo');
  status(busy?T('بيفكر...','thinking...'):T('متصل · بيجاوب من أسئلة المنصة','online · answers from the platform'));
  $('#bb-new').title=T('محادثة جديدة','New chat');$('#bb-x').title=T('إغلاق','Close');
  $('#bb-txt').placeholder=T('اسأل بيبو، أو اكتب / للأوامر السريعة...','Ask Bebo, or type / for quick commands...');
  $('#bb-foot').textContent=T('بيبو مساعد دراسة، مش دكتور. تأكد من المعلومة المهمة من كتابك.','Bebo is a study aid, not a doctor. Verify important facts in your textbook.');
  $('#bebo-fab').querySelector('.bb-tip').textContent=T('اسأل بيبو','Ask Bebo');
  var c=$('#bb-chips');c.innerHTML='';
  [[T('اختبرني في مادة','Quiz me on a subject'),T('عايز اختبار في تمريض الأطفال','I want a pediatric nursing quiz')],[T('اشرحلي مصطلح','Explain a term'),T('اشرحلي علامات الجفاف عند الأطفال','Explain signs of dehydration in children')],[T('غيّر الثيم','Switch theme'),T('غيّر الثيم','Switch the theme')],[T('افتح البروفايل','Open my profile'),T('افتح البروفايل','Open my profile')]].forEach(function(p){
    var b=document.createElement('button');b.textContent=p[0];b.onclick=function(){send(p[1])};c.appendChild(b)});
}
var BB_IC={quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h11a2 2 0 0 1 2 2v11"/><rect x="3" y="7" width="14" height="14" rx="2"/></svg>',chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M3 20h18"/></svg>',drop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',stages:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h13l-3-3M20 17H7l3 3"/></svg>',search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',mind:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 9V3M12 21v-6M9 12H3M21 12h-6M12 9l-4-4M12 9l4-4M12 15l-4 4M12 15l4 4"/></svg>',compare:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M5 7h14M7 7l-3 6a3 3 0 0 0 6 0L7 7zM17 7l-3 6a3 3 0 0 0 6 0l-3-6z"/></svg>',explain:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.7 1 1.5 1 2.5h6c0-1 .2-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>',summary:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 13h6M9 17h6"/></svg>',shuffle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>',chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/></svg>'};
function hero(){
  var b=$('#bb-body');var nm='';try{nm=(window.__rfq&&window.__rfq.S.name)||''}catch(e){}
  var first=nm.split(' ')[0];
  b.innerHTML='<div class="bb-hero"><div class="bb-big" id="bb-big"></div><h3>'+esc(ar()?('أهلا'+(first?' يا '+first:'')+'، أنا بيبو'):('Hi'+(first?' '+first:'')+', I am Bebo'))+'</h3><p>'+T('اسألني في أي مادة من بنك الأسئلة، أو قولي أفتحلك صفحة أو أغيّر إعداد.','Ask me about any subject in the question bank, or tell me to open a page or change a setting.')+'</p><div class="bb-sugs"></div></div>';
  var s=b.querySelector('.bb-sugs');
  [[T('اختبرني في التوليد','Quiz me on obstetrics'),T('اختبرني في التوليد','Quiz me on obstetrics')],[T('فلاش كاردز للمصطلحات','Flashcards for terms'),T('اعملي فلاش كاردز لأهم مصطلحات الباطنة','Make flashcards for key medical-surgical terms')],[T('حلل نقاط ضعفي','Analyze my weak spots'),'ANALYZE'],[T('ايه علامات الجفاف عند الأطفال؟','Signs of dehydration in children?'),T('ايه علامات الجفاف عند الأطفال؟','Signs of dehydration in children?')],[T('اشرحلي مراحل الولادة','Explain the stages of labor'),T('اشرحلي مراحل الولادة','Explain the stages of labor')]].forEach(function(p){
    var x=document.createElement('button');x.innerHTML='<span class="bb-ic">'+[BB_IC.quiz,BB_IC.cards,BB_IC.chart,BB_IC.drop,BB_IC.stages][s.querySelectorAll('button').length]+'</span><span>'+esc(p[0])+'</span>';x.onclick=function(){if(p[1]==='ANALYZE')runAnalysis();else send(p[1])};s.appendChild(x)});
  var big=$('#bb-big');big.onmouseenter=function(){if(!busy)setState('wave')};big.onmouseleave=function(){if(!busy)setState('idle')};
  big.onclick=function(){var tips=ar()?['جرب تسألني "اختبرني في الباطنة"','تقدر تقولي "غيّر الثيم" وأنا أنفذها لك','ممكن أشرحلك أي سؤال في البنك']:['Try "quiz me on medical-surgical"','Say "switch theme" and I will do it','I can explain any bank question'];toast(tips[Math.floor(Math.random()*tips.length)]);setState('happy');setTimeout(function(){if(!busy)setState('idle')},1400)};
  setState('idle');
}
function toast(t){var o=document.querySelector('.bb-toast');if(o)o.remove();var d=document.createElement('div');d.className='bb-toast';d.textContent=t;$('#bebo-panel').appendChild(d);setTimeout(function(){d.remove()},2600)}
function scroll(){var b=$('#bb-body');b.scrollTop=b.scrollHeight}
function add(cls,html){var b=$('#bb-body');var h=b.querySelector('.bb-hero');if(h)h.remove();var d=document.createElement('div');d.className='bb-m '+cls;d.innerHTML=html;b.appendChild(d);scroll();return d}
function replay(){hero();if(hist.length){var b=$('#bb-body');b.innerHTML='';hist.forEach(function(m){if(m.role==='user'){add('bb-u',esc(m.content))}else{add('bb-a',md(m.content));if(m.blocks)renderBlocks(m.blocks)}})}}
function open(){document.body.classList.add('bb-open');if(!greeted){greeted=true;load();var l=chats.filter(function(c){return c.msgs.length})[0];if(l){cur=l;hist=l.msgs}else newChat(true);ui();replay()}else ui();renderSide();setTimeout(function(){$('#bb-txt').focus()},50)}
function close(){document.body.classList.remove('bb-open');if(ctrl)try{ctrl.abort()}catch(e){}}
var ACTIONS={
  go:{views:{dashboard:['الرئيسية','Home'],study:['المذاكرة','Study'],subjects:['المواد','Subjects'],flash:['الفلاش كاردز','Flashcards'],arena:['الساحة','Arena'],board:['المتصدرين','Leaderboard'],profile:['البروفايل','Profile'],settings:['الإعدادات','Settings']}},
};
function actCard(code){
  var p=code.split(':'),kind=p[0],arg=p[1];var R=window.__rfq;if(!R)return;
  if(kind==='go'&&ACTIONS.go.views[arg]){var n=ACTIONS.go.views[arg];R.go(arg);toast(T('فتحت '+n[0],'Opened '+n[1]));return}
  var label=kind==='theme'?T('أغيّر الثيم (فاتح/داكن)؟','Switch the theme (light/dark)?'):kind==='lang'?T('أغيّر لغة المنصة؟ الصفحة هتتحدّث.','Change the platform language? The page will reload.'):null;
  if(!label)return;
  var d=add('bb-act','<b>'+T('تنفيذ إجراء','Action')+'</b><br>'+label+'<div><button class="y">'+T('أيوه','Yes')+'</button><button class="n">'+T('لا','No')+'</button></div>');
  d.className='bb-act';
  d.querySelector('.y').onclick=function(){d.classList.add('done');setState('happy');
    if(kind==='theme'){R.S.theme=R.S.theme==='light'?'dark':'light';R.save();R.applyTheme();toast(T('تمام، غيّرت الثيم','Done, theme switched'))}
    else{R.S.lang=R.S.lang==='en'?'ar':'en';R.save(true);location.reload()}};
  d.querySelector('.n').onclick=function(){d.classList.add('done');toast(T('تمام، ملغي','Cancelled'))};
}
async function token(){
  try{if(window.__BEBO_TOKEN)return window.__BEBO_TOKEN;var u=window.firebase&&firebase.auth&&firebase.auth().currentUser;if(!u)return null;return await u.getIdToken()}catch(e){return null}
}
window.__bbTok=token;window.__bbEP=EP;
async function send(text){
  text=(text||'').trim();
  var media=window.__bbMedia||null;window.__bbMedia=null;try{var mb0=$('#bb-mbar');if(mb0){mb0.classList.remove('on');mb0.innerHTML=''}}catch(e){}
  if((!text&&!media)||busy)return;
  $('#bb-txt').value='';autosize();
  if(!media&&/(اسمك|إنت مين|انت مين|مين انت|مين إنت|عرفني بنفسك|عرفني عليك|بتتسم[يى])|(your name|who are you|what are you)/i.test(text)){
    add('bb-u',esc(text));hist.push({role:'user',content:text});
    var _nm=T('أنا <b>بيبو</b> مساعدك الذكي في منصة رفيق للتمريض. اسألني في أي مادة من بنك الأسئلة!','I am <b>Bebo</b> your AI study assistant on the Rafiq nursing platform. Ask me about any subject in the question bank!');
    setState('happy');add('bb-a',_nm);hist.push({role:'assistant',content:T('أنا بيبو، مساعدك الذكي في منصة رفيق للتمريض.','I am Bebo, your AI study assistant on the Rafiq nursing platform.')});
    if(cur){cur.ts=Date.now();if(!cur.title)cur.title=text.slice(0,42);if(chats.indexOf(cur)<0)chats.unshift(cur);chats.sort(function(a,b){return b.ts-a.ts});persist();renderSide()}
    setTimeout(function(){if(!busy)setState('idle')},1500);
    return;
  }
  if(media){
    var mtxt=text||(media.kind==='image'?T('اشرح اللي في الصورة دي، ولو فيها سؤال حله','Explain this image, and if it has a question, solve it'):T('دي رسالة صوتية مني، اسمعها ورد عليها','This is a voice note from me, listen to it and reply'));
    if(window.__bbMediaBubble)window.__bbMediaBubble(media,text);else add('bb-u',esc(mtxt));
    hist.push({role:'user',content:mtxt});
  }else{add('bb-u',esc(text));hist.push({role:'user',content:text});}
  busy=true;setState('think');status(T('بيدوّر في بنك الأسئلة...','searching the question bank...'));$('#bb-send').disabled=true;
  var dots=add('bb-a','<div class="bb-dots"><i></i><i></i><i></i><small>'+T('لحظة...','one moment...')+'</small></div>');
  var tok=await token(),out='',node=null,acts=[];
  function fin(){try{clearTimeout(abortT)}catch(e){}busy=false;$('#bb-send').disabled=false;status(T('متصل · بيجاوب من أسئلة المنصة','online · answers from the platform'));if(cur){cur.ts=Date.now();if(!cur.title){var f=hist.filter(function(m){return m.role==='user'})[0];cur.title=f?f.content.slice(0,42):''}if(hist.length&&chats.indexOf(cur)<0)chats.unshift(cur);chats.sort(function(a,b){return b.ts-a.ts});persist();renderSide()}}
  function fail(msg){dots.remove();add('bb-a err',esc(msg));setState('idle');hist.pop();fin()}
  if(!tok){return fail(T('لازم تسجل دخول بحسابك عشان تكلم بيبو.','Please sign in to your account to chat with Bebo.'))}
  try{
    ctrl=new AbortController();
    var abortT=setTimeout(function(){try{ctrl.abort()}catch(e){}},45000);
    var ui_=ar()?'ar':'en';var ctx='';try{var R=window.__rfq;ctx='view: '+(R&&R.cur&&R.cur()&&R.cur().v||'')}catch(e){}ctx=(ctx?ctx+' · ':'')+(ar()?'هويتك: اسمك بيبو (Bebo). لو حد سألك عن اسمك أو مين انت، قول أنا بيبو، وممنوع تماما تقول بوبو':'Identity: your name is Bebo (بيبو). If asked your name or who you are, say Bebo, never Bobo.');
    var r=await fetch(EP,{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({messages:hist.slice(-12),ui:ui_,context:ctx,media:media?{kind:media.kind,mime:media.mime,data:media.data,dur:Math.round(media.dur||0)}:null})});
    if(r.status===429)return fail(T('وصلت للحد اليومي (60 رسالة). كمّل بكرة.','You reached the daily limit (60 messages). Continue tomorrow.'));
    if(r.status===401)return fail(T('انتهت الجلسة، سجّل دخول تاني.','Session expired, please sign in again.'));
    if(!r.ok)return fail(T('الخدمة مشغولة دلوقتي، جرب بعد شوية.','The service is busy right now, try again shortly.'));
    var refused=r.headers.get('X-Rafiq-Refused')==='1';
    var rd=r.body.getReader(),dec=new TextDecoder();
    dots.remove();node=add(refused?'bb-a ref':'bb-a','');setState('happy');status(T('بيرد عليك','answering'));
    for(;;){var x=await rd.read();if(x.done)break;out+=dec.decode(x.value,{stream:true});
      var shown=bbFixName(hideBlocks(out));node.innerHTML=md(shown);scroll()}
    var m,re=/\\[\\[ACT:([^\\]]+)\\]\\]/g;while((m=re.exec(out)))acts.push(m[1]);
    out=bbFixName(out);var ext=extractBlocks(out);out=ext.text;
    if(node)node.innerHTML=md(out||' ');
    hist.push({role:'assistant',content:out,blocks:ext.blocks.length?ext.blocks:null});
    renderBlocks(ext.blocks);
    acts.slice(0,1).forEach(actCard);
    try{if(window.__bbAfterReply)window.__bbAfterReply(node,out,!!(media&&media.kind==='audio'))}catch(e){}
  }catch(e){if(e&&e.name==='AbortError'){return fail(T('معلش، الرد اتأخر أكتر من اللازم. ابعت السؤال تاني وأنا معاك.','Sorry, the reply took too long. Send the question again and I am here.'))}else{if(node)node.remove();return fail(T('حصلت مشكلة في الاتصال.','Connection problem.'))}}
  fin();setTimeout(function(){if(!busy)setState('idle')},1600);
}
// ---- patch4: interactive blocks (quiz, flashcards, tables, openq, analysis, slash, reactions) ----
function bbFixName(s){return (s||'').replace(/بوبو/g,'بيبو').replace(/\\b[Bb]obo\\b/g,function(m){return m[0]==='B'?'Bebo':'bebo'});}
function hideBlocks(s){
  return s.replace(/\\[\\[QUIZ\\]\\][\\s\\S]*?\\[\\[\\/QUIZ\\]\\]/g,'').replace(/\\[\\[CARD\\]\\][\\s\\S]*?\\[\\[\\/CARD\\]\\]/g,'').replace(/\\[\\[MINDMAP\\]\\][\\s\\S]*?\\[\\[\\/MINDMAP\\]\\]/g,'').replace(/\\[\\[OPENQ:[^\\]]*\\]\\]/g,'').replace(/\\[\\[(?:QUIZ|CARD|MINDMAP|OPENQ|ACT)[\\s\\S]*$/,'');
}
function extractBlocks(out){
  var blocks=[],m;
  var re=/\\[\\[QUIZ\\]\\]([\\s\\S]*?)\\[\\[\\/QUIZ\\]\\]|\\[\\[CARD\\]\\]([\\s\\S]*?)\\[\\[\\/CARD\\]\\]|\\[\\[OPENQ:([^\\]]+)\\]\\]|\\[\\[MINDMAP\\]\\]([\\s\\S]*?)\\[\\[\\/MINDMAP\\]\\]/g;
  while((m=re.exec(out))){
    if(m[1]!==undefined){try{var q=JSON.parse(m[1]);if(q&&q.q&&Array.isArray(q.opts)&&q.opts.length>=2&&q.correct>=0&&q.correct<q.opts.length)blocks.push({k:'quiz',d:q})}catch(e){}}
    else if(m[2]!==undefined){try{var c=JSON.parse(m[2]);if(c&&(c.front||c.back))blocks.push({k:'card',d:c})}catch(e){}}
    else if(m[3]!==undefined){var t=m[3].trim();if(t)blocks.push({k:'openq',d:t})}
    else if(m[4]!==undefined){try{var mm=JSON.parse(m[4]);if(mm&&mm.root&&Array.isArray(mm.branches)&&mm.branches.length&&mm.branches.every(function(b){return b&&b.t}))blocks.push({k:'mindmap',d:mm})}catch(e){}}
  }
  var text=out.replace(re,'').replace(/\\[\\[ACT:[^\\]]*\\]\\]/g,'').replace(/\\[\\[(?:QUIZ|CARD|MINDMAP|OPENQ|ACT)[\\s\\S]*$/,'').trim();
  return {text:text,blocks:blocks};
}
function renderBlocks(blocks){
  var cards=[],batch={cards:[],done:0,ok:0};
  blocks.forEach(function(b){
    if(b.k==='card'){cards.push(b.d);return}
    if(cards.length){cardsDeck(cards);cards=[]}
    if(b.k==='quiz'){var d=quizCard(b.d);d._batch=batch;batch.cards.push(d)}
    else if(b.k==='openq')openqBtn(b.d);
    else if(b.k==='mindmap')mindmapCard(b.d);
  });
  if(cards.length)cardsDeck(cards);
}
/* confetti + reactions */
function confetti(n){
  try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return}catch(e){}
  var p=$('#bebo-panel');if(!p)return;
  var c=document.createElement('div');c.className='bb-conf';
  var cols=['#7cc4ff','#4f8dff','#a78bfa','#38e0ff','#fbbf24','#34d399','#f472b6'];
  for(var i=0;i<n;i++){var s=document.createElement('i');s.style.setProperty('--x',(Math.random()*96+2)+'%');s.style.setProperty('--d',(Math.random()*.9)+'s');s.style.setProperty('--r',(Math.random()*360)+'deg');s.style.background=cols[i%cols.length];c.appendChild(s)}
  p.appendChild(c);setTimeout(function(){c.remove()},3400);
}
var streak=0;
function react(kind){
  if(kind==='correct'){setState('happy');confetti(26);setTimeout(function(){if(!busy)setState('idle')},2200)}
  else if(kind==='perfect'){setState('wave');confetti(64);toast(T('جامد! كل إجاباتك صح','Perfect! All answers correct'));setTimeout(function(){if(!busy)setState('idle')},3000)}
  else if(kind==='wrong'){setState('calm');toast(T('مش مشكلة، راجع الإجابة وهتعرفها الجاية','No worries, check the answer, you will get it next time'));setTimeout(function(){if(!busy)setState('idle')},1900)}
  else if(kind==='flip'){setState('happy');setTimeout(function(){if(!busy)setState('idle')},1200)}
}
/* quiz */
function quizCard(q){
  var d=add('bb-q','');
  var hd='<div class="bb-qh"><span><span class="bb-ic">'+BB_IC.quiz+'</span> '+T('اختبار سريع','Quick quiz')+'</span><span class="sc"></span></div>';
  d.innerHTML=hd+'<div class="bb-qq">'+md(q.q)+'</div><div class="bb-qo">'+q.opts.map(function(o,i){return '<button data-i="'+i+'"><span class="tx">'+md(o)+'</span><span class="mk"></span></button>'}).join('')+'</div><div class="bb-qw"></div>';
  Array.prototype.forEach.call(d.querySelectorAll('.bb-qo button'),function(b){
    b.onclick=function(){answerQuiz(d,q,+b.dataset.i)};
  });
  return d;
}
function answerQuiz(d,q,i){
  if(d.classList.contains('done'))return;
  d.classList.add('done');
  var ok=i===q.correct;
  Array.prototype.forEach.call(d.querySelectorAll('.bb-qo button'),function(b,j){
    var mk=b.querySelector('.mk');
    if(j===q.correct){b.classList.add('ok');mk.textContent='✓'}
    else if(j===i){b.classList.add('no');mk.textContent='✗'}
    else b.classList.add('dim');
  });
  if(q.why){var w=d.querySelector('.bb-qw');w.innerHTML='<b>'+T('ليه؟ ','Why? ')+'</b>'+md(q.why);w.style.display='block'}
  var sc=d.querySelector('.bb-qh .sc');if(sc)sc.textContent=ok?T('صح','Correct'):T('غلط','Wrong');
  streak=ok?streak+1:0;
  var batch=d._batch,last=false,perfect=false;
  if(batch){batch.done++;if(ok)batch.ok++;last=batch.done===batch.cards.length;perfect=last&&batch.ok===batch.cards.length}
  if(perfect){react('perfect')}
  else{
    react(ok?'correct':'wrong');
    if(last)toast(T('نتيجتك ','Your score: ')+batch.ok+'/'+batch.cards.length);
  }
  scroll();
}
/* flashcards */
function cardsDeck(cards){
  var d=add('bb-fc','');
  d.innerHTML='<div class="bb-fch"><span><span class="bb-ic">'+BB_IC.cards+'</span> '+T('فلاش كاردز','Flashcards')+'</span><span class="n"></span></div>'+
    '<div class="bb-fcard" tabindex="0"><div class="in"><div class="f"></div><div class="bk"></div></div></div>'+
    '<div class="bb-fcn"><button class="pv" title="'+T('اللي قبله','Previous')+'">‹</button><button class="sh" title="'+T('خلط','Shuffle')+'">'+BB_IC.shuffle+'</button><button class="nx" title="'+T('اللي بعده','Next')+'">›</button></div>'+
    '<div class="bb-fchint">'+T('دوس على الكارت يتقلب','Tap the card to flip it')+'</div>';
  var i=0;
  function show(dir){
    var c=cards[i];var el=d.querySelector('.bb-fcard');
    el.classList.remove('flip');
    d.querySelector('.f').innerHTML=md(c.front||'');
    d.querySelector('.bk').innerHTML=md(c.back||'');
    d.querySelector('.bb-fch .n').textContent=(i+1)+'/'+cards.length;
    if(dir){el.classList.remove('sl1','sl2');void el.offsetWidth;el.classList.add('sl'+dir)}
  }
  d.querySelector('.bb-fcard').onclick=function(){this.classList.toggle('flip');if(this.classList.contains('flip'))react('flip')};
  d.querySelector('.pv').onclick=function(){i=(i-1+cards.length)%cards.length;show(2)};
  d.querySelector('.nx').onclick=function(){i=(i+1)%cards.length;show(1)};
  d.querySelector('.sh').onclick=function(){for(var k=cards.length-1;k>0;k--){var j=Math.floor(Math.random()*(k+1));var t=cards[k];cards[k]=cards[j];cards[j]=t}i=0;show(1)};
  show(0);
  return d;
}
/* mind map */
function mindmapCard(mm){
  var d=add('bb-mm','');
  var cols=['#4f8dff','#a78bfa','#38e0ff','#34d399','#fbbf24','#f472b6'];
  var html='<div class="bb-mmh"><span><span class="bb-ic">'+BB_IC.mind+'</span> '+T('خريطة ذهنية','Mind map')+'</span><span class="mmn"></span></div>';
  html+='<div class="bb-mmroot">'+esc(mm.root)+'</div>';
  html+='<div class="bb-mmb">';
  var nb=0;
  (mm.branches||[]).slice(0,6).forEach(function(br,i){
    var kids=(br.kids||[]).filter(function(k){return k&&String(k).trim()}).slice(0,4);
    nb++;
    html+='<div class="bb-mmbr" style="--c:'+cols[i%cols.length]+'"><button class="bb-mmt" type="button"><i></i><span>'+esc(br.t)+'</span><em>'+(kids.length?'▴':'')+'</em></button><div class="bb-mmk open">'+kids.map(function(k){return '<div class="bb-mmp">'+md(k)+'</div>'}).join('')+'</div></div>';
  });
  html+='</div><div class="bb-mmhint">'+T('دوس على أي فرع يتقفل أو يتفتح','Tap a branch to collapse or expand it')+'</div>';
  d.innerHTML=html;
  var n=d.querySelector('.mmn');if(n)n.textContent=nb+' '+T('فروع','branches');
  Array.prototype.forEach.call(d.querySelectorAll('.bb-mmt'),function(b){
    b.onclick=function(){var k=b.parentElement.querySelector('.bb-mmk');if(!k)return;k.classList.toggle('open');var e=b.querySelector('em');if(e)e.textContent=k.classList.contains('open')?'▴':'▾'};
  });
  return d;
}
/* open question in bank */
function openqBtn(terms){
  var d=add('bb-oq','');
  d.innerHTML='<button class="bb-oqb">'+BB_IC.search+' '+T('افتح السؤال في بنك المنصة','Open this question in the bank')+'</button>';
  d.querySelector('button').onclick=function(){
    var R=window.__rfq;var ok=false;
    try{if(R&&R.openSearch)ok=R.openSearch(terms)}catch(e){}
    toast(ok?T('فتحتلك السؤال','Opened the question'):T('ملقتش السؤال بالظبط، جرّب البحث في المنصة','Could not find the exact question, try the platform search'));
    if(ok)setState('happy');
  };
  return d;
}
/* weak-spot analysis (client-side from recorded mistakes) */
function runAnalysis(){
  add('bb-u',esc(T('حلللي نقاط ضعفي','Analyze my weak spots')));
  var d=add('bb-an','');
  var errs=[];
  try{errs=(window.__rfq&&window.__rfq.S&&window.__rfq.S.errSnaps)||[]}catch(e){}
  if(!errs.length){
    d.innerHTML='<b><span class="bb-ic">'+BB_IC.chart+'</span> '+T('تحليل نقاط الضعف','Weak-spot analysis')+'</b><p class="bb-anp">'+T('لسه مفيش أخطاء مسجلة من بعد التحديث. حل شوية أسئلة في أي مادة وارجعلي وأنا أقولك تركز فين.','No mistakes recorded since the update yet. Practice any subject, then come back and I will tell you where to focus.')+'</p>';
    setState('happy');setTimeout(function(){if(!busy)setState('idle')},1600);scroll();return;
  }
  var by={};
  errs.forEach(function(s){var k=s.sub||'?';(by[k]=by[k]||{n:0,tps:{},last:0});by[k].n++;if(s.tp)by[k].tps[s.tp]=(by[k].tps[s.tp]||0)+1;if(s.ts>by[k].last)by[k].last=s.ts});
  var rows=Object.keys(by).map(function(k){return {sub:k,n:by[k].n,tps:by[k].tps}}).sort(function(a,b){return b.n-a.n}).slice(0,5);
  var mx=rows[0].n;
  var html='<b><span class="bb-ic">'+BB_IC.chart+'</span> '+T('تحليل نقاط الضعف','Weak-spot analysis')+'</b><p class="bb-anp">'+T('من '+errs.length+' غلطة مسجلة، دي أكتر مواد محتاجة تركيز:','From '+errs.length+' recorded mistakes, these subjects need the most focus:')+'</p>';
  rows.forEach(function(r,i){
    var nm=r.sub;try{var R=window.__rfq;if(R&&R.subName)nm=R.subName(r.sub)}catch(e){}
    var wtp=Object.keys(r.tps).sort(function(a,b){return r.tps[b]-r.tps[a]})[0];
    var chNm='';try{var R2=window.__rfq;if(wtp&&R2&&R2.chName)chNm=R2.chName(wtp)}catch(e){}
    html+='<div class="bb-arow'+(i===0?' hot':'')+'"><div class="bb-albl"><b>'+esc(nm)+'</b><span>'+r.n+' '+T('غلطة','mistakes')+(i===0&&chNm?' · '+T('أضعف جزء: ','weakest: ')+esc(chNm):'')+'</span></div><div class="bb-abar"><i style="--w:'+Math.max(8,Math.round(100*r.n/mx))+'%;--dl:'+(i*0.13).toFixed(2)+'s"></i></div></div>';
  });
  var mmTopic='';try{var r0=rows[0];var nm0=r0.sub;try{var R3=window.__rfq;if(R3&&R3.subName)nm0=R3.subName(r0.sub)}catch(e){}
  var wtp0=Object.keys(r0.tps).sort(function(a,b){return r0.tps[b]-r0.tps[a]})[0];var ch0='';try{var R4=window.__rfq;if(wtp0&&R4&&R4.chName)ch0=R4.chName(wtp0)}catch(e){}
  mmTopic=nm0+(ch0?' - '+ch0:'')}catch(e){}
  html+='<div class="bb-anact"><button class="bb-anb">'+BB_IC.chart+' '+T('ابدأ ذاكرة أضعف مادة دلوقتي','Start practicing the weakest subject now')+'</button><button class="bb-anb mm">'+BB_IC.mind+' '+T('خريطة ذهنية لأضعف جزء','Mind map of my weakest part')+'</button></div>';
  d.innerHTML=html;
  d.querySelector('.bb-anb').onclick=function(){
    try{window.__rfq.go('subjects')}catch(e){}
    toast(T('فتحتلك المواد، ابدأ بأضعف واحدة','Opened subjects, start with the weakest one'));setState('happy');
  };
  d.querySelector('.bb-anb.mm').onclick=function(){
    try{window.__bebo.send(T('اعملي خريطة ذهنية لأضعف جزء عندي: ','Make a mind map of my weakest area: ')+mmTopic)}catch(e){}
  };
  setState('happy');setTimeout(function(){if(!busy)setState('idle')},2000);scroll();
}
/* slash commands */
function slashList(){return [
 {c:'/اختبار',en:'quiz',ic:BB_IC.quiz,t:T('اختبار سريع','Quick quiz'),d:T('أسئلة بخيارات من بنك المنصة','MCQs from the question bank'),send:T('اعملي اختبار سريع من 3 أسئلة في ','Make me a quick 3-question quiz on ')},
 {c:'/فلاش',en:'cards',ic:BB_IC.cards,t:T('فلاش كاردز','Flashcards'),d:T('كروت مصطلحات تتقلب','Flip cards for terms'),send:T('اعملي فلاش كاردز لأهم مصطلحات ','Make flashcards for the key terms of ')},
 {c:'/مقارنة',en:'compare',ic:BB_IC.compare,t:T('مقارنة','Comparison'),d:T('جدول يوضح الفروق بوضوح','A clear table of differences'),send:T('اعملي جدول مقارنة بين ','Make a comparison table between ')},
 {c:'/اشرح',en:'explain',ic:BB_IC.explain,t:T('شرح','Explain'),d:T('شرح مبسط لسؤال أو مصطلح','Simple explanation of a question or term'),send:T('اشرحلي ','Explain ')},
 {c:'/ملخص',en:'summary',ic:BB_IC.summary,t:T('ملخص','Summary'),d:T('تلخيص سريع لموضوع','Quick topic summary'),send:T('اعملي ملخص سريع لـ ','Quick summary of ')},
 {c:'/خريطة',en:'mindmap',ic:BB_IC.mind,t:T('خريطة ذهنية','Mind map'),d:T('خريطة ذهنية لأي موضوع','A mind map for any topic'),send:T('اعملي خريطة ذهنية لـ ','Make a mind map of ')},
 {c:'/تحليل',en:'analyze',ic:BB_IC.chart,t:T('تحليل نقاط ضعفي','My weak spots'),d:T('من أخطائك المسجلة في المنصة','From your recorded mistakes'),run:'analyze'}
]}
var slIdx=0,slList=[];
function slashInput(){
  var t=$('#bb-txt'),p=$('#bb-slp');if(!p)return;
  var v=t.value;
  if(v.charAt(0)!=='/'||v.indexOf('\\n')>-1||v.indexOf(' ')>-1){p.classList.remove('on');return}
  var q=v.slice(1).toLowerCase();
  slList=slashList().filter(function(s){return s.c.slice(1).indexOf(q)===0||s.en.indexOf(q)===0});
  if(!slList.length){p.classList.remove('on');return}
  if(slIdx>=slList.length)slIdx=0;
  renderSlash();p.classList.add('on');
}
function renderSlash(){
  var p=$('#bb-slp');
  p.innerHTML=slList.map(function(s,i){return '<button data-i="'+i+'" class="'+(i===slIdx?'on':'')+'"><span class="ic">'+s.ic+'</span><span><b>'+esc(s.t)+'</b><small>'+esc(s.d)+'</small></span><span class="sl-c">'+esc(s.c)+'</span></button>'}).join('');
  Array.prototype.forEach.call(p.querySelectorAll('button'),function(b){
    b.onmousedown=function(e){e.preventDefault();pickSlash(+b.dataset.i)};
  });
}
function pickSlash(i){
  var s=slList[i];var p=$('#bb-slp');if(p)p.classList.remove('on');
  if(!s)return;
  if(s.run==='analyze'){$('#bb-txt').value='';autosize();runAnalysis();return}
  $('#bb-txt').value=s.send;autosize();$('#bb-txt').focus();
  var bx=document.querySelector('.bb-in');if(bx)bx.classList.add('has');
}
function slashKey(e){
  var p=$('#bb-slp');if(!p||!p.classList.contains('on'))return false;
  if(e.key==='ArrowDown'){slIdx=(slIdx+1)%slList.length;renderSlash();return true}
  if(e.key==='ArrowUp'){slIdx=(slIdx-1+slList.length)%slList.length;renderSlash();return true}
  if(e.key==='Enter'||e.key==='Tab'){pickSlash(slIdx);return true}
  if(e.key==='Escape'){p.classList.remove('on');return true}
  return false;
}

// ===== media: image attach + voice notes + voice replies =====
window.__bbMedia=null;
function vpHtml(src,dur){
  var bars='',seed=7;
  for(var i=0;i<26;i++){seed=(seed*37+11)%29;var h=22+(seed%58);bars+='<i style="height:'+h+'%"></i>'}
  var t=Math.round(dur),ts=Math.floor(t/60)+':'+('0'+t%60).slice(-2);
  return '<div class="bb-vp"><button class="vp-play" type="button"><svg class="ic-p" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="ic-s" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button><span class="vp-wave">'+bars+'</span><span class="vp-time">'+ts+'</span><audio preload="metadata" src="'+src+'"></audio></div>';
}
window.__bbMediaBubble=function(media,cap){
  if(media.kind==='image')add('bb-u','<img class="bb-uimg" src="'+media.dataUrl+'" alt=""> '+(cap?'<div>'+esc(cap)+'</div>':''));
  else add('bb-u',vpHtml(media.dataUrl,media.dur||0));
};

// --- TTS: Bebo speaks replies (Gemini server voice, device voice as automatic fallback) ---
var bbVoice=null,bbSpeaking=false,bbAudio=null,bbTtsCache={};
function pickVoice(){
  try{
    var vs=speechSynthesis.getVoices();
    bbVoice=vs.filter(function(v){return /^ar([-_]EG)?/i.test(v.lang)})[0]||vs.filter(function(v){return /^ar/i.test(v.lang)})[0]||null;
  }catch(e){}
}
if('speechSynthesis' in window){pickVoice();try{speechSynthesis.onvoiceschanged=pickVoice}catch(e){}}
function ttsText(s){
  s=String(s||'');
  s=s.replace(/\\[\\[QUIZ\\]\\][\\s\\S]*?\\[\\[\\/QUIZ\\]\\]/g,' ').replace(/\\[\\[CARD\\]\\][\\s\\S]*?\\[\\[\\/CARD\\]\\]/g,' ').replace(/\\[\\[MINDMAP\\]\\][\\s\\S]*?\\[\\[\\/MINDMAP\\]\\]/g,' ').replace(/\\[\\[OPENQ:[^\\]]*\\]\\]/g,' ').replace(/\\[\\[ACT:[^\\]]*\\]\\]/g,' ');
  s=s.replace(/^\\|.*\\|$/gm,' ');
  s=s.replace(/[*\`#_>]/g,' ').replace(/\\s+/g,' ').trim();
  return s.slice(0,1000);
}
function ttsDone(){bbSpeaking=false;bbAudio=null;document.querySelectorAll('.bb-sp.on').forEach(function(b){b.classList.remove('on')})}
function stopSpeak(){try{speechSynthesis.cancel()}catch(e){}if(bbAudio){try{bbAudio.pause()}catch(e){}}ttsDone()}
function speakDev(t){
  if(!('speechSynthesis' in window)){ttsDone();toast(T('الصوت مش متاح على الجهاز ده','Audio is not available on this device'));return}
  speechSynthesis.cancel();
  var u=new SpeechSynthesisUtterance(t);
  u.lang=bbVoice?bbVoice.lang:'ar-EG';if(bbVoice)u.voice=bbVoice;
  u.rate=1;bbSpeaking=true;
  u.onend=u.onerror=ttsDone;
  speechSynthesis.speak(u);
}
async function speak(text,btn){
  var t=ttsText(text);if(!t)return;
  stopSpeak();if(btn)btn.classList.add('on');
  var url=bbTtsCache[t];
  if(!url){
    try{
      var tok=window.__bbTok?await window.__bbTok():null;
      if(tok){
        if(btn)btn.classList.add('ld');
        var r=await fetch(window.__bbEP||'https://rafiq-ai.rafiq-ai.workers.dev',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({mode:'tts',text:t})});
        if(btn)btn.classList.remove('ld');
        if(r.ok){var j=await r.json();if(j&&j.audio&&j.audio.data){url='data:'+(j.audio.mime||'audio/wav')+';base64,'+j.audio.data;if(Object.keys(bbTtsCache).length<40)bbTtsCache[t]=url}}
      }
    }catch(e){}
    if(btn)btn.classList.remove('ld');
  }
  if(url){
    try{
      bbSpeaking=true;
      bbAudio=new Audio(url);
      bbAudio.onended=ttsDone;
      bbAudio.onerror=function(){bbAudio=null;speakDev(t)};
      var pr=bbAudio.play();if(pr&&pr.catch)pr.catch(function(){bbAudio=null;speakDev(t)});
      return;
    }catch(e){}
  }
  speakDev(t);
}
window.__bbAfterReply=function(node,out,wasVoice){
  try{
    if(node&&ttsText(out)){
      var b=document.createElement('button');b.className='bb-sp';b.type='button';b.title=T('اسمع الرد بصوت بيبو','Hear Bebo read the reply');
      b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M18.5 5.5a9 9 0 010 13"/></svg>';
      b.onclick=function(){
        if(bbSpeaking){stopSpeak();return}
        document.querySelectorAll('.bb-sp.on').forEach(function(x){x.classList.remove('on')});
        speak(out,b);
      };
      node.appendChild(b);
    }
    if(wasVoice&&node){speak(out,node.querySelector('.bb-sp'))}
  }catch(e){}
};

(function(){
  var att=$('#bb-att'),mic=$('#bb-mic'),fileIn=$('#bb-file'),mbar=$('#bb-mbar');
  if(!att||!mic||!fileIn)return;
  att.title=T('ابعت صورة (سؤال، مذكرة، كتاب)','Send an image (question, notes, book page)');
  mic.title=T('سجّل رسالة صوتية','Record a voice note');
  function clearMbar(){mbar.classList.remove('on');mbar.innerHTML=''}
  var bodyEl=$('#bb-body');

  // voice player events (delegated; audio events do not bubble, so capture)
  bodyEl.addEventListener('click',function(e){
    var p=e.target.closest?e.target.closest('.vp-play'):null;if(!p)return;
    var vp=p.parentElement,a=vp.querySelector('audio');
    if(a.paused){
      document.querySelectorAll('.bb-vp audio').forEach(function(x){if(x!==a)x.pause()});
      stopSpeak();
      a.play();p.classList.add('on');
    }else{a.pause();p.classList.remove('on')}
  });
  bodyEl.addEventListener('timeupdate',function(e){
    var a=e.target;if(!a||a.tagName!=='AUDIO')return;
    var vp=a.parentElement;if(!vp||!vp.classList.contains('bb-vp'))return;
    var d=a.duration||0,c=a.currentTime||0,ratio=d?c/d:0;
    var bars=vp.querySelectorAll('.vp-wave i');
    for(var i=0;i<bars.length;i++)bars[i].classList.toggle('on',i/bars.length<=ratio);
    var tm=vp.querySelector('.vp-time');
    if(tm){var sc=Math.floor(c);tm.textContent=Math.floor(sc/60)+':'+('0'+sc%60).slice(-2)}
  },true);
  bodyEl.addEventListener('ended',function(e){
    var a=e.target;if(!a||a.tagName!=='AUDIO')return;
    var vp=a.parentElement;if(!vp)return;
    var p=vp.querySelector('.vp-play');if(p)p.classList.remove('on');
    vp.querySelectorAll('.vp-wave i').forEach(function(b){b.classList.remove('on')});
  },true);

  function showImgPreview(dataUrl,mime){
    window.__bbMedia={kind:'image',mime:mime||'image/jpeg',data:dataUrl.split(',')[1]||'',dataUrl:dataUrl};
    var bx0=document.querySelector('.bb-in');if(bx0)bx0.classList.add('has');
    mbar.classList.add('on');
    mbar.innerHTML='<div class="bb-mwrap"><div class="bb-mbox"><img src="'+dataUrl+'" alt=""><span>'+T('الصورة جاهزة، اكتب سؤالك لو حابب وابعت','Image ready, type your question if you like and send')+'</span><button class="x" type="button">✕</button></div><div class="bb-mchips"><button class="mc qz" type="button">'+BB_IC.quiz+' '+T('حوّلها لأسئلة','Turn into questions')+'</button><button class="mc fc" type="button">'+BB_IC.cards+' '+T('حوّلها لفلاش كاردز','Turn into flashcards')+'</button></div></div>';
    mbar.querySelector('.mc.qz').onclick=function(){$('#bb-txt').value=T('حوّل الصورة دي لاختبار من 3 أسئلة بخيارات','Turn this image into a 3-question MCQ quiz');document.getElementById('bb-send').click()};
    mbar.querySelector('.mc.fc').onclick=function(){$('#bb-txt').value=T('حوّل الصورة دي لفلاش كاردز لأهم النقط فيها','Turn this image into flashcards of its key points');document.getElementById('bb-send').click()};
    mbar.querySelector('.x').onclick=function(){window.__bbMedia=null;clearMbar();var bx1=document.querySelector('.bb-in');if(bx1)bx1.classList.remove('has')};
    var t=$('#bb-txt');if(t)t.focus();
  }
  att.onclick=function(){fileIn.click()};
  fileIn.addEventListener('change',function(){
    var f=fileIn.files&&fileIn.files[0];fileIn.value='';
    if(!f)return;
    if(!/^image\\//.test(f.type)){toast(T('اختار ملف صورة','Pick an image file'));return}
    if(f.size>4*1024*1024){toast(T('الصورة كبيرة، خلّيها أقل من 4 ميجا','Image too large, keep it under 4MB'));return}
    var rd=new FileReader();
    rd.onload=function(){showImgPreview(String(rd.result),f.type)};
    rd.readAsDataURL(f);
  });

  // --- recording with live waveform visualizer ---
  var rec=null,recChunks=[],recT0=0,recTimer=null,actx=null,analyser=null,rafId=null;
  function startViz(stream,canvas){
    try{
      actx=actx||new (window.AudioContext||window.webkitAudioContext)();
      if(actx.state==='suspended')actx.resume();
      var src=actx.createMediaStreamSource(stream);
      analyser=actx.createAnalyser();analyser.fftSize=256;
      src.connect(analyser);
      var data=new Uint8Array(analyser.frequencyBinCount);
      var ctx=canvas.getContext('2d');
      (function draw(){
        rafId=requestAnimationFrame(draw);
        analyser.getByteTimeDomainData(data);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        var n=26,step=Math.max(1,Math.floor(data.length/n)),w=canvas.width/n;
        for(var i=0;i<n;i++){
          var v=Math.abs(data[i*step]-128)/128;
          var h=Math.max(4,Math.min(canvas.height,v*canvas.height*2.2));
          ctx.fillStyle='rgba(255,105,135,'+(0.45+v*0.55)+')';
          var x=i*w+(w-4)/2,y=(canvas.height-h)/2;
          if(ctx.roundRect){ctx.beginPath();ctx.roundRect(x,y,4,h,2);ctx.fill()}else ctx.fillRect(x,y,4,h);
        }
      })();
    }catch(e){}
  }
  function stopViz(){if(rafId)cancelAnimationFrame(rafId);rafId=null;analyser=null}
  function recBarHtml(){
    return '<div class="bb-mbox rec"><span class="rec-dot"></span><b class="tm">0:00</b><canvas class="rwc" width="300" height="28"></canvas><button class="ok" type="button" title="'+T('إرسال الريكورد','Send the recording')+'"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 3.2c.3-1.32-.49-1.85-1.43-1.54L2.16 8.98C.82 9.5.84 10.24 1.9 10.57l4.82 1.5L18.6 4.6c.53-.35 1.01-.16.61.19l-8.98 8.11-.35 4.32c.51 0 .73-.22 1-.49l2.41-2.3 4.98 3.67c.91.5 1.56.24 1.8-.84L21.9 3.2z"/></svg></button><button class="x" type="button" title="'+T('إلغاء','Cancel')+'">✕</button></div>';
  }
  function stopRec(keep){if(!rec)return;rec._keep=keep;try{rec.stop()}catch(e){}}
  mic.onclick=function(){
    if(rec){stopRec(true);return}
    if(!navigator.mediaDevices||!window.MediaRecorder){toast(T('الميكروفون مش متاح على الجهاز ده','Microphone is not available on this device'));return}
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){
      recChunks=[];
      var mime=MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':(MediaRecorder.isTypeSupported('audio/mp4')?'audio/mp4':'');
      rec=new MediaRecorder(st,mime?{mimeType:mime}:undefined);
      rec.ondataavailable=function(e){if(e.data&&e.data.size)recChunks.push(e.data)};
      rec.onstop=function(){
        st.getTracks().forEach(function(t){t.stop()});
        stopViz();
        var keep=rec._keep;rec=null;mic.classList.remove('rec');clearInterval(recTimer);
        if(!keep){clearMbar();return}
        var dur=(Date.now()-recT0)/1000;
        var blob=new Blob(recChunks,{type:mime||'audio/webm'});
        if(blob.size>4*1024*1024){toast(T('الريكورد طويل، خلّيه أقل من دقيقتين','Recording too long, keep it under 2 minutes'));clearMbar();return}
        var rd=new FileReader();
        rd.onload=function(){
          var dataUrl=String(rd.result);
          window.__bbMedia={kind:'audio',mime:blob.type||'audio/webm',data:dataUrl.split(',')[1],dataUrl:dataUrl,dur:dur};
          clearMbar();
          send('');
        };
        rd.readAsDataURL(blob);
      };
      rec._keep=false;
      try{rec.start()}catch(e){rec=null;st.getTracks().forEach(function(t){t.stop()});toast(T('مش قادر أبدأ التسجيل','Cannot start recording'));return}
      recT0=Date.now();
      mic.classList.add('rec');
      mbar.classList.add('on');
      mbar.innerHTML=recBarHtml();
      var cv=mbar.querySelector('.rwc');if(cv)startViz(st,cv);
      mbar.querySelector('.ok').onclick=function(){stopRec(true)};
      mbar.querySelector('.x').onclick=function(){stopRec(false)};
      recTimer=setInterval(function(){
        var sc=Math.floor((Date.now()-recT0)/1000);
        var e=mbar.querySelector('.tm');if(e)e.textContent=Math.floor(sc/60)+':'+('0'+sc%60).slice(-2);
        if(sc>=120)stopRec(true);
      },500);
    }).catch(function(){toast(T('مش قادر أوصل للميكروفون، راجع إذن المايك','Cannot reach the microphone, check the mic permission'))});
  };

  // demo hooks (used by demo.html only)
  window.demoMedia=function(kind,dataUrl,mime,dur){
    if(kind==='image'){showImgPreview(dataUrl,mime);return}
    window.__bbMedia={kind:kind,dataUrl:dataUrl,mime:mime,data:dataUrl.split(',')[1]||'',dur:dur||3};
  };
  window.demoRec=function(){
    mic.classList.add('rec');
    mbar.classList.add('on');
    mbar.innerHTML=recBarHtml().replace('<b class="tm">0:00</b>','<b class="tm">0:04</b>');
    var cv=mbar.querySelector('.rwc');
    if(cv){
      var ctx=cv.getContext('2d'),ph=0;
      (function draw(){
        if(!mbar.classList.contains('on'))return;
        requestAnimationFrame(draw);
        ph+=0.09;
        ctx.clearRect(0,0,cv.width,cv.height);
        var n=26,w=cv.width/n;
        for(var i=0;i<n;i++){
          var v=Math.abs(Math.sin(ph+i*0.7)*Math.sin(ph*0.6+i*0.23));
          var h=Math.max(4,v*cv.height*0.95);
          ctx.fillStyle='rgba(255,105,135,'+(0.45+v*0.55)+')';
          var x=i*w+(w-4)/2,y=(cv.height-h)/2;
          if(ctx.roundRect){ctx.beginPath();ctx.roundRect(x,y,4,h,2);ctx.fill()}else ctx.fillRect(x,y,4,h);
        }
      })();
    }
  };
})();

function autosize(){var t=$('#bb-txt');t.style.height='auto';t.style.height=Math.min(t.scrollHeight,110)+'px'}
$('#bebo-fab').onclick=open;$('#bb-x').onclick=close;
function startNew(){if(busy)return;newChat(true);hero();renderSide();$('#bebo-panel').classList.remove('side');status(T('متصل · بيجاوب من أسئلة المنصة','online · answers from the platform'))}
$('#bb-new').onclick=startNew;$('#bb-newc').onclick=startNew;
$('#bb-menu').onclick=function(){var p=$('#bebo-panel');if(window.innerWidth<=860){p.classList.toggle('side')}else{p.classList.toggle('collapsed')}};$('#bb-scrim').onclick=function(){$('#bebo-panel').classList.remove('side')};
function openChat(c){if(busy)return;cur=c;hist=c.msgs;replay();renderSide();$('#bebo-panel').classList.remove('side')}
function renderSide(){
  var L=$('#bb-sl');if(!L)return;L.innerHTML='';
  $('#bb-newc').textContent='＋ '+T('محادثة جديدة','New chat');
  var sh=document.querySelector('.bb-sh b');if(sh)sh.textContent=T('بيبو','Bebo');
  var f=document.querySelector('.bb-sf');if(f)f.textContent=T('محادثاتك محفوظة على حسابك فقط','Your chats are private to your account');
  var list=chats.filter(function(c){return c.msgs.length});
  if(!list.length){L.innerHTML='<div class="bb-empty">'+T('لسه مفيش محادثات. اسأل بيبو أي سؤال.','No chats yet. Ask Bebo anything.')+'</div>';return}
  var now=Date.now(),last='';
  list.forEach(function(c){
    var g=(now-c.ts<864e5)?T('النهارده','Today'):(now-c.ts<7*864e5)?T('آخر 7 أيام','Previous 7 days'):T('أقدم','Older');
    if(g!==last){var h=document.createElement('h6');h.textContent=g;L.appendChild(h);last=g}
    var d=document.createElement('div');d.className='bb-ci'+(c===cur?' on':'');
    d.innerHTML='<span class="bb-ci-ic">'+BB_IC.chat+'</span><span>'+esc(c.title||T('محادثة','Chat'))+'</span><button title="'+T('حذف','Delete')+'">'+BB_IC.trash+'</button>';
    d.onclick=function(){openChat(c)};
    d.querySelector('button').onclick=function(e){e.stopPropagation();
      d.className='bb-ci cf';d.innerHTML='<span>'+T('حذف المحادثة؟','Delete this chat?')+'</span><button class="y">'+T('حذف','Delete')+'</button><button class="n">'+T('لا','No')+'</button>';
      d.onclick=null;d.querySelector('.y').onclick=function(e2){e2.stopPropagation();chats=chats.filter(function(x){return x!==c});persist();if(c===cur){newChat(true);hero()}renderSide();toast(T('اتحذفت','Chat deleted'))};
      d.querySelector('.n').onclick=function(e2){e2.stopPropagation();renderSide()}}
    L.appendChild(d)});
}
$('#bb-send').onclick=function(){var b=$('#bb-send'),v=$('#bb-txt').value;if((!v.trim()&&!window.__bbMedia)||busy)return;b.classList.add('fly');setTimeout(function(){b.classList.remove('fly')},560);document.querySelector('.bb-in').classList.remove('has');send(v)};
$('#bb-txt').addEventListener('keydown',function(e){if(slashKey(e)){e.preventDefault();return}if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send($('#bb-txt').value)}});
var tmo;$('#bb-txt').addEventListener('input',function(){autosize();var has=!!this.value.trim(),bx=document.querySelector('.bb-in');bx.classList.toggle('has',has);bx.classList.add('typing');var av=$('#bb-av');if(av)av.classList.add('listen');if(!busy&&has)setState('happy');clearTimeout(tmo);tmo=setTimeout(function(){bx.classList.remove('typing');if(av)av.classList.remove('listen');if(!busy)setState('idle')},900)});
$('#bb-txt').addEventListener('input',slashInput);
$('#bb-txt').addEventListener('blur',function(){setTimeout(function(){var p=$('#bb-slp');if(p)p.classList.remove('on')},160)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.body.classList.contains('bb-open'))close()});
setTimeout(function(){var f=$('#bebo-fab');if(f&&!document.body.classList.contains('bb-open')){f.classList.add('tip');setTimeout(function(){f.classList.remove('tip')},4000)}},3500);
window.__bebo={open:open,close:close,send:send,setState:setState,hist:function(){return hist},analyze:runAnalysis,react:react,answerQuiz:answerQuiz,media:demoMedia,recDemo:demoRec};
})();
`;
export const ORB_JS = `
(function(){
var B='https://rafiq-nursing.com/assets/';
var BASE=window.__ORB_BASE||'/assets/bebo-orb/';
var CL={idle:'idle.mp4',think:'think.mp4',listen:'listen.mp4',happy:'happy.mp4',calm:'calm.mp4',wave:'wave.mp4'};
var STILL=BASE+'still.jpg';
function mk(e){var vid=(e.classList.contains('bb-big')||e.id==='bb-av');var o;
 if(vid){o=document.createElement('video');o.className='bbo';o.muted=true;o.loop=true;o.autoplay=true;o.playsInline=true;o.setAttribute('playsinline','');o.poster=STILL;o.disablePictureInPicture=true;}
 else{o=document.createElement('img');o.className='bbo';o.alt='';o.src=STILL;}
 e.insertBefore(o,e.firstChild);return o}
window.__orbSet=function(s){
  if(!CL[s])s='idle';
  document.querySelectorAll('#bebo-fab,#bb-av,.bb-sav,.bb-big').forEach(function(e){
    var o=e.querySelector(':scope>.bbo')||mk(e);
    if(o.tagName==='VIDEO'&&o.getAttribute('data-s')!==s){o.setAttribute('data-s',s);o.src=BASE+(window.__ORB_FILES&&window.__ORB_FILES[s]||CL[s]);var p=o.play();if(p&&p.catch)p.catch(function(){})}
  });
};
setInterval(function(){document.querySelectorAll('#bebo-fab,#bb-av,.bb-sav,.bb-big').forEach(function(e){if(!e.querySelector(':scope>.bbo'))window.__orbSet(window.__orbLast||'idle')})},400);
window.__orbSet('idle');

})();
`;
