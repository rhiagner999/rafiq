export const FAB_JS = `(function(){function f(){var b=document.getElementById('bebo-fab');if(!b)return;try{firebase.auth().onAuthStateChanged(function(u){b.classList.toggle('on',!!(u&&!u.isAnonymous))})}catch(e){}}if(document.readyState!=='loading')f();else addEventListener('DOMContentLoaded',f)})()`;
export const ACTS_JS = `(function(){
var B=new URL(window.__ORB_BASE||'/assets/bebo-orb/',location.origin).href;
document.documentElement.style.setProperty('--orb-still','url("'+B+'still.jpg")');
var CP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
var TH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11v9H4v-9z"/><path d="M7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.8 9H19a2 2 0 0 1 2 2.3l-1.2 6.5A2.5 2.5 0 0 1 17.3 20H7"/></svg>';
function addActs(m){
  if(m.querySelector('.bb-acts')||m.querySelector('.bb-dots')||m.classList.contains('err')||m.classList.contains('ref'))return;
  if(m.querySelector('.bb-q,.bb-fc,.bb-an,.bb-mm,.bb-act'))return;
  if(!(m.textContent||'').trim())return;
  var d=document.createElement('div');d.className='bb-acts';
  d.innerHTML='<button type="button" data-a="c">'+CP+'</button><button type="button" data-a="t">'+TH+'</button>';
  m.appendChild(d);
}
function scan(){document.querySelectorAll('#bb-body .bb-m.bb-a').forEach(addActs)}
var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(scan,350)}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.bb-acts button');if(!b)return;
  var m=b.closest('.bb-a');
  if(b.dataset.a==='t'){b.classList.toggle('on');return}
  var c=m.cloneNode(true);var a=c.querySelector('.bb-acts');if(a)a.remove();
  var txt=(c.innerText||c.textContent||'').trim();
  try{navigator.clipboard.writeText(txt)}catch(x){}
  b.classList.add('on');setTimeout(function(){b.classList.remove('on')},900);
});
})();`;
