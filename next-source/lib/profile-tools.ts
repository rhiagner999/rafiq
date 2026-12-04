// @ts-nocheck
'use client';
import { flushSync } from 'react-dom';
import { S, save, toast, tr, esc, L, DB, emit } from './store';
import { pushImages, pushProfile, makeCoverThumb } from './profile';
import { getAuthInstance } from './fbauth';
import { mwrap } from '../components/modalx';
let env:any, installed=false;
export function installProfileTools(ACT:any, ctx:any, bump:any) {
 env={ctx,bump}; if(installed)return; installed=true;
 const $=(s)=>document.querySelector(s);
 const modal=(html)=>flushSync(()=>env.ctx.modal(html?mwrap(env.ctx,html):''));
 const hdr=()=>emit(); const rr=()=>env.bump(); const VIEWS={profile:1};
 const cur={get v(){return env.ctx.cur.v}}; const ic=()=>'';
 const isAdmin=()=>['محمدعبدالله','محمدالشاذلي'].includes(S.accountKey)||!!S.admFlag;
 const AMC={}; const sleep=(n)=>new Promise(r=>setTimeout(r,n));
 const fbAuth=async()=>getAuthInstance();
 const loadScript=(src)=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)});
 const tf=new Proxy({}, {get:(_,k)=>window.tf[k].bind(window.tf)});
 const nsfwjs={load:(...args)=>window.nsfwjs.load(...args)};
const IMG_LIM={avatar:{w:256,h:256,min:128,max:70000,q:.82},cover:{w:960,h:300,min:480,minh:150,max:200000,q:.8}};
let NSFW=null;
async function nsfwModel(){
  if(NSFW)return NSFW;
  if(!window.tf)await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.20.0/dist/tf.min.js');
  if(!window.nsfwjs)await loadScript('https://cdn.jsdelivr.net/npm/nsfwjs@2.4.2/dist/nsfwjs.min.js');
  try{await tf.setBackend('webgl');}catch(e){try{await tf.setBackend('cpu');}catch(e2){}}
  try{await tf.ready();}catch(e){}
  NSFW=await nsfwjs.load('https://cdn.jsdelivr.net/gh/infinitered/nsfwjs@master/models/mobilenet_v2/');return NSFW;
}
async function nsfwCheck(canvas){
  try{
    const m=await Promise.race([nsfwModel(),sleep(45000).then(()=>{throw new Error('timeout');})]);
    const p=await m.classify(canvas);const g=c=>((p.find(x=>x.className===c)||{}).probability)||0;
    return (g('Porn')>0.30||g('Hentai')>0.35||g('Sexy')>0.55)?'bad':'ok';
  }catch(e){window.__nsfwErr=String(e&&e.message||e);return 'err';}
}
function fileToImage(f){return new Promise((res,rej)=>{const u=URL.createObjectURL(f);const im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im);};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('bad'));};im.src=u;});}
function cropTo(im,W,H){
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const r=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*r,h=im.naturalHeight*r;
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(im,(W-w)/2,(H-h)/2,w,h);return c;
}
function encodeUnder(c,max,q){
  let out='';for(let k=0;k<6;k++){out=c.toDataURL('image/webp',q);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/jpeg',q);if(out.length<=max)return out;q-=.12;}
  return out.length<=max?out:'';
}
ACT.pimg=el=>{
  const kind=el.dataset.k;let inp=$('#pfile');if(inp)inp.remove();
  inp=document.createElement('input');inp.type='file';inp.id='pfile';inp.accept='image/jpeg,image/png,image/webp';inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=()=>{const f=inp.files&&inp.files[0];inp.remove();if(f)handleImage(kind,f);};inp.click();
};
function imgModal(inner){modal('<div class="row sb"><h2>'+tr('Upload image','رفع صورة')+'</h2><button class="icon-btn" data-act="mclose" aria-label="close">'+ic('x')+'</button></div>'+inner);}
async function handleImage(kind,f){
  const lim=IMG_LIM[kind];
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)){toast(tr('Only JPG, PNG or WebP images are allowed.','مسموح بس بصور JPG أو PNG أو WebP.'),4000);return;}
  if(f.size>5*1024*1024){toast(tr('The image is too large (max 5 MB).','الصورة كبيرة (الحد الأقصى ٥ ميجا).'),4000);return;}
  let im;try{im=await fileToImage(f);}catch(e){toast(tr('Could not read this image.','مش قادر أقرا الصورة دي.'),4000);return;}
  const mw=lim.min,mh=lim.minh||lim.min;
  if(im.naturalWidth<mw||im.naturalHeight<mh){toast(tr('The image is too small. Minimum '+mw+'×'+mh+' px.','الصورة صغيرة. الحد الأدنى '+mw+'×'+mh+' بكسل.'),4500);return;}
  const c=await pickCrop(im,lim,kind);if(!c)return;const url=encodeUnder(c,lim.max,lim.q);
  if(!url){toast(tr('The image is too heavy even after compression. Try another one.','الصورة تقيلة حتى بعد الضغط. جرّب صورة تانية.'),4500);return;}
  const prev=kind==='avatar'?'<div class="pv-av"><img src="'+url+'" alt=""></div>':'<div class="pv-cv"><img src="'+url+'" alt=""></div>';
  imgModal('<div class="pv">'+prev+'</div><div class="note mt" id="pvmsg">'+tr('Checking the image…','بنفحص الصورة…')+'</div><div class="row wrap mt"><button class="btn" id="pvsave" data-act="pimgsave" data-k="'+kind+'" disabled>'+tr('Save','حفظ')+'</button><button class="btn ghost" data-act="mclose">'+tr('Cancel','إلغاء')+'</button></div><div class="note mt">'+tr('Inappropriate or explicit images are not allowed. Breaking this rule can get your profile removed.','الصور الخادشة للحياء ممنوعة. مخالفة القاعدة دي ممكن تؤدي لحذف البروفايل.')+'</div>');
  PENDING_IMG={kind,url};
  const r=await nsfwCheck(c);
  if(!$('#pvmsg'))return;
  if(r==='ok'){$('#pvmsg').textContent=tr('Looks good. You can save it.','الصورة تمام. تقدر تحفظها.');$('#pvmsg').style.color='var(--ok)';$('#pvsave').disabled=false;}
  else if(r==='bad'){PENDING_IMG=null;$('#pvmsg').textContent=tr('This image isn\'t allowed. Please choose a different one.','الصورة دي غير مسموحة. اختار صورة تانية.');$('#pvmsg').style.color='var(--bad)';}
  else{PENDING_IMG=null;$('#pvmsg').textContent=tr('Couldn\'t verify the image right now. Check your connection and try again.','مقدرناش نفحص الصورة دلوقتي. تأكد من النت وجرّب تاني.')+(window.__nsfwErr?' ['+window.__nsfwErr.slice(0,60)+']':'');$('#pvmsg').style.color='var(--bad)';}
}
let PENDING_IMG=null;

/* ---------- crop editor: user picks the part of the photo to keep ---------- */
function pickCrop(im,lim,kind){
  return new Promise(res=>{
    const W=lim.w,H=lim.h,round=kind==='avatar',iw=im.naturalWidth,ih=im.naturalHeight;
    const sw=Math.max(200,Math.min(360,(window.innerWidth||400)-96)),sh=Math.round(sw*H/W);
    const ps=Math.min(1,1000/Math.max(iw,ih));
    const pv=document.createElement('canvas');pv.width=Math.round(iw*ps);pv.height=Math.round(ih*ps);pv.getContext('2d').drawImage(im,0,0,pv.width,pv.height);
    const r0=Math.max(sw/iw,sh/ih);let z=1,dx=0,dy=0;
    const dims=()=>({dw:iw*r0*z,dh:ih*r0*z});
    const clamp=()=>{const {dw,dh}=dims();dx=Math.min(0,Math.max(sw-dw,dx));dy=Math.min(0,Math.max(sh-dh,dy));};
    const center=()=>{const {dw,dh}=dims();dx=(sw-dw)/2;dy=(sh-dh)/2;clamp();};
    center();
    imgModal('<div class="crop-stage'+(round?' round':'')+'" id="cropStage" style="width:'+sw+'px;height:'+sh+'px"><canvas id="cropCv" width="'+sw+'" height="'+sh+'"></canvas></div>'
      +'<div class="crop-zoom"><span aria-hidden="true">−</span><input type="range" id="cropZoom" min="1" max="4" step="0.01" value="1" aria-label="'+esc(tr('Zoom','تكبير'))+'"><span aria-hidden="true">+</span></div>'
      +'<p class="note mt">'+tr('Drag the image to choose the part you want. Use the slider to zoom.','اسحب الصورة عشان تختار الجزء اللي عايزه، والسلايدر بيكبّر ويصغّر.')+'</p>'
      +'<div class="row wrap mt"><button class="btn" id="cropOk" type="button">'+tr('Use this part','استخدم الجزء ده')+'</button><button class="btn ghost" id="cropNo" type="button">'+tr('Cancel','إلغاء')+'</button></div>');
    const st=$('#cropStage'),cv=$('#cropCv'),ctx=cv.getContext('2d');
    const draw=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,sw,sh);const {dw,dh}=dims();ctx.drawImage(pv,dx,dy,dw,dh);};
    draw();
    let drag=null;
    st.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,dx,dy};try{st.setPointerCapture(e.pointerId);}catch(x){}st.classList.add('drag');};
    st.onpointermove=e=>{if(!drag)return;dx=drag.dx+(e.clientX-drag.x);dy=drag.dy+(e.clientY-drag.y);clamp();draw();};
    st.onpointerup=st.onpointercancel=()=>{drag=null;st.classList.remove('drag');};
    st.addEventListener('wheel',e=>{e.preventDefault();setZoom(z*(e.deltaY<0?1.08:0.92),e.offsetX,e.offsetY);$('#cropZoom').value=z;},{passive:false});
    function setZoom(nz,px,py){
      nz=Math.max(1,Math.min(4,nz));
      const cx=px==null?sw/2:px,cy=py==null?sh/2:py;
      const ix=(cx-dx)/(r0*z),iy=(cy-dy)/(r0*z);
      z=nz;dx=cx-ix*r0*z;dy=cy-iy*r0*z;clamp();draw();
    }
    $('#cropZoom').oninput=e=>setZoom(Number(e.target.value));
    $('#cropOk').onclick=()=>{
      const out=document.createElement('canvas');out.width=W;out.height=H;const o=out.getContext('2d');
      o.fillStyle='#fff';o.fillRect(0,0,W,H);const {dw,dh}=dims();const k=W/sw;
      o.drawImage(im,dx*k,dy*k,dw*k,dh*k);
      res(out);modal('');
    };
    $('#cropNo').onclick=()=>{res(null);modal('');};
  });
}

/* ---------- admins only: animated background / live photo (GIF, animated WebP, short MP4 or WebM) ---------- */
/* v48: admins are no longer stuck at 2.5 MB. The file is stored as a base64 data URL inside a single
   Realtime Database string, and the database rejects any one string over 10 MB, so the ceiling for
   this storage is about 7.4 MB of file. Admins get that ceiling; the 2.5 MB cap stays for everyone
   else. Put your Storage bucket in STORE_BUCKET to upload the file itself instead: the size limit
   then goes away and only the file's URL is saved in the database. */
const RTDB_STR_MAX=10*1024*1024;
const DATAURL_HEAD=64;
const MEDIA_CAP_USER=2.5*1024*1024;
const MEDIA_CAP_ADMIN=Math.floor((RTDB_STR_MAX-DATAURL_HEAD-65536)*3/4);
const STORE_BUCKET='';
function mediaCap(){return isAdmin()?MEDIA_CAP_ADMIN:MEDIA_CAP_USER;}
function mbTxt(n){return (Math.floor(n/104857.6)/10).toString().replace(/\.0$/,'')+' MB';}
async function storeMedia(kind,file){
  const auth=await fbAuth();const u=auth&&auth.currentUser;
  if(!u)throw new Error('no-auth');
  const tok=await u.getIdToken();
  const ext=file.type==='image/gif'?'gif':file.type==='image/webp'?'webp':file.type==='video/mp4'?'mp4':'webm';
  const name='pimg/'+S.uid+'/'+kind+'-'+Date.now()+'.'+ext;
  const r=await fetch('https://firebasestorage.googleapis.com/v0/b/'+STORE_BUCKET+'/o?uploadType=media&name='+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream','Authorization':'Bearer '+tok},body:file});
  if(!r.ok)throw new Error('upload-'+r.status);
  const j=await r.json();
  return 'https://firebasestorage.googleapis.com/v0/b/'+STORE_BUCKET+'/o/'+encodeURIComponent(j.name)+'?alt=media&token='+encodeURIComponent(j.downloadTokens||'');
}
let PENDING_MEDIA=null;
ACT.pmedia=el=>{
  if(!isAdmin())return toast('<div>'+tr('Only admins can add animated media.','الوسائط المتحركة للمشرفين بس.')+'</div>',3000);
  const kind=el.dataset.k;let inp=$('#pmfile');if(inp)inp.remove();
  inp=document.createElement('input');inp.type='file';inp.id='pmfile';inp.accept='image/gif,image/webp,video/mp4,video/webm';inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=()=>{const f=inp.files&&inp.files[0];inp.remove();if(f)handleMedia(kind,f);};inp.click();
};
async function handleMedia(kind,f){
  if(!isAdmin())return;
  const isVid=/^video\/(mp4|webm)$/.test(f.type),isImg=/^image\/(gif|webp)$/.test(f.type);
  if(!isVid&&!isImg){toast(tr('Allowed: GIF, animated WebP, MP4 or WebM.','المسموح: GIF أو WebP متحرك أو MP4 أو WebM.'),4000);return;}
  const cap=mediaCap(),direct=!!STORE_BUCKET;
  if(!direct&&f.size>cap){toast(tr('Max size is '+mbTxt(cap)+'.','الحد الأقصى '+mbTxt(cap)+'.'),4000);return;}
  if(f.size>2*1024*1024)toast(tr('Preparing the file… big files take a few seconds.','بنجهّز الملف… الملفات الكبيرة بتاخد ثواني.'),3000);
  const url=direct?URL.createObjectURL(f):await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);}).catch(()=>null);
  if(!url){toast(tr('Could not read this file.','مش قادر أقرا الملف.'),4000);return;}
  let frame=null;
  if(isVid){
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
    await new Promise(r=>{v.onloadeddata=r;v.onerror=r;});
    if(!v.duration||v.duration>12){toast(tr('The video must be 12 seconds or shorter.','الفيديو لازم يكون 12 ثانية أو أقل.'),4500);return;}
    const vw=v.videoWidth||480,vh=v.videoHeight||270;
    frame=document.createElement('canvas');frame.width=Math.min(480,vw);frame.height=Math.round(frame.width*vh/vw);
    frame.getContext('2d').drawImage(v,0,0,frame.width,frame.height);
  }else{
    const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;}).catch(()=>null);
    if(!im){toast(tr('Could not read this file.','مش قادر أقرا الملف.'),4000);return;}
    frame=document.createElement('canvas');frame.width=Math.min(480,im.naturalWidth);frame.height=Math.round(frame.width*im.naturalHeight/im.naturalWidth);
    frame.getContext('2d').drawImage(im,0,0,frame.width,frame.height);
  }
  const shown=isVid?'<video src="'+url+'" autoplay muted loop playsinline></video>':'<img src="'+url+'" alt="">';
  const cur=S[kind+'M']?'<button class="btn ghost" data-act="pmediadel" data-k="'+kind+'">'+tr('Remove current','إزالة الحالية')+'</button>':'';
  imgModal('<div class="pv">'+(kind==='avatar'?'<div class="pv-av">':'<div class="pv-cv">')+shown+'</div></div><div class="note mt" id="pvmsg">'+tr('Checking the first frame…','بنفحص أول فريم…')+'</div><div class="row wrap mt"><button class="btn" id="pvsave" data-act="pmediasave" data-k="'+kind+'" disabled>'+tr('Save','حفظ')+'</button>'+cur+'<button class="btn ghost" data-act="mclose">'+tr('Cancel','إلغاء')+'</button></div>');
  PENDING_MEDIA={kind,url,file:f};
  const r=await nsfwCheck(frame);
  if(!$('#pvmsg'))return;
  if(r==='ok'){$('#pvmsg').textContent=tr('Looks good. You can save it.','الملف تمام. تقدر تحفظه.');$('#pvmsg').style.color='var(--ok)';$('#pvsave').disabled=false;}
  else if(r==='bad'){PENDING_MEDIA=null;$('#pvmsg').textContent=tr('This file isn\'t allowed.','الملف ده مش مسموح.');$('#pvmsg').style.color='var(--bad)';}
  else{PENDING_MEDIA=null;$('#pvmsg').textContent=tr('Couldn\'t verify the file right now. Try again.','مقدرناش نفحص الملف دلوقتي. جرّب تاني.');$('#pvmsg').style.color='var(--bad)';}
}
ACT.pmediasave=async el=>{
  if(!isAdmin()||!PENDING_MEDIA||PENDING_MEDIA.kind!==el.dataset.k)return;
  const k=PENDING_MEDIA.kind,key=k+'M';let val=PENDING_MEDIA.url;const f=PENDING_MEDIA.file,objUrl=STORE_BUCKET?val:'';PENDING_MEDIA=null;
  if(STORE_BUCKET&&f){
    toast(tr('Uploading… a big file can take a minute.','بنرفع… الملف الكبير ممكن ياخد دقيقة.'),6000);
    try{val=await storeMedia(k,f);}catch(e){toast(tr('Could not upload. Check your connection and the Storage rules.','تعذر الرفع. تأكد من النت وقواعد التخزين.'),5000);return;}
  }
  try{await DB.put('/pimg/'+S.uid+'/'+key,val,{timeoutMs:180000});}catch(e){toast(tr('Could not save. Check your connection.','تعذر الحفظ. تأكد من النت.'),4000);return;}
  if(objUrl)try{URL.revokeObjectURL(objUrl);}catch(e){}
  S[key]=val;if(k==='avatar'){AMC[S.uid]=val;DB.patch('/players/'+S.uid,{avm:true}).catch(()=>{});}else{try{await makeCoverThumb();}catch(e){}DB.patch('/players/'+S.uid,{cvt:S.cvt||null,cvm:true}).catch(()=>{});}save(true);hdr();modal('');
  pushProfile();if(cur.v==='profile')rr(VIEWS.profile);toast(tr('Saved','تم الحفظ'),1800);
};
ACT.pmediadel=async el=>{
  if(!isAdmin())return;const key=el.dataset.k+'M';
  try{await DB.put('/pimg/'+S.uid+'/'+key,null);}catch(e){toast(tr('Could not remove. Check your connection.','تعذر الحذف. تأكد من النت.'),4000);return;}
  S[key]='';if(el.dataset.k==='avatar'){AMC[S.uid]='';DB.patch('/players/'+S.uid,{avm:null}).catch(()=>{});}else{try{await makeCoverThumb();}catch(e){}DB.patch('/players/'+S.uid,{cvt:S.cvt||null,cvm:null}).catch(()=>{});}save(true);modal('');hdr();if(cur.v==='profile')rr(VIEWS.profile);
};
ACT.pimgsave=async el=>{
  if(!PENDING_IMG||PENDING_IMG.kind!==el.dataset.k)return;
  S[PENDING_IMG.kind]=PENDING_IMG.url;PENDING_IMG=null;save(true);hdr();modal('');
  await pushImages();pushProfile();if(cur.v==='profile')rr(VIEWS.profile);toast(tr('Saved','تم الحفظ'),1800);
};

}
