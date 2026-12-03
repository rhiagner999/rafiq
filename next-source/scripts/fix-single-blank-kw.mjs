// Single-blank "complete" questions: if the book answer does not satisfy every keyword group,
// the groups are alternative phrasings of the same blank -> merge them so the correct answer passes.
import fs from 'node:fs';
const DATA='/tmp/rafiq/data';
const SYM='=^%*+/<>Øø∪∩μ°±≤≥÷×²³√π';
const STRIP=new RegExp('[^a-z0-9\u0600-\u06FF.,\\-\\s'+SYM+']','g');
const norm=(s)=>' '+String(s).toLowerCase().replace(/[–—]/g,'-').replace(/[\u064b-\u0652\u0640]/g,'').replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/\u0649/g,'\u064a').replace(/\u0629/g,'\u0647').replace(STRIP,' ').replace(/\s*([=^%*+/<>+])\s*/g,'$1').replace(/,/g,' ').replace(/\.(?=\s|$)/g,' ').replace(/\s+/g,' ')+' ';
const lev=(a,b)=>{const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[];for(let j=0;j<=n;j++)p[j]=j;for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];};
const hasWord=(t,w)=>t.indexOf(w)>=0||(w.length>4&&w.slice(0,2)==='ال'&&t.indexOf(w.slice(2))>=0);
function altHit(t,toks,alt){const a=norm(alt).trim();if(!a)return false;if(t.indexOf(a)>=0)return true;const ws=a.split(' ').filter(w=>w.length>=3);if(ws.length>=2&&ws.every(w=>hasWord(t,w)))return true;if(ws.length===1&&a.length>=4&&hasWord(t,a))return true;if(a.length>=6&&a.indexOf(' ')<0){for(const x of toks){if(x.length>=4&&x[0]===a[0]&&lev(a,x.slice(0,a.length))<=1)return true;}}return false;}
const grade=(inp,g)=>{const t=norm(inp),toks=t.trim().split(' ');return g.filter(gr=>!gr.some(a=>altHit(t,toks,a))).length;};
const blanks=(q)=>(String(q.q).match(/_{2,}|\.{4,}|…{2,}/g)||[]).length;

let merged=0; const ids=[];
const fix=(q)=>{
  if(q.t!=='c'||!Array.isArray(q.kw)||q.kw.length<2||!Array.isArray(q.kw[0]))return false;
  if(blanks(q)!==1)return false;
  if(grade(q.a||'',q.kw)===0)return false;
  q.kw=[[...new Set(q.kw.flat().map(s=>String(s).trim()).filter(Boolean))]];
  merged++; ids.push(q.id); return true;
};
const all=JSON.parse(fs.readFileSync(DATA+'/all.json','utf8'));
let n=0; for(const q of all) if(fix(q)) n++;
fs.writeFileSync(DATA+'/all.json',JSON.stringify(all));
let files=0;
for(const f of fs.readdirSync(DATA+'/chapters')){
  if(!f.endsWith('.json'))continue;
  const p=DATA+'/chapters/'+f; const shard=JSON.parse(fs.readFileSync(p,'utf8'));
  const list=Array.isArray(shard)?shard:Object.values(shard).flat();
  let c=0; for(const q of list) if(fix(q)) c++;
  if(c){fs.writeFileSync(p,JSON.stringify(shard)); files++;}
}
console.log(JSON.stringify({mergedInAllJson:n, mergedTotal:merged, chapterFiles:files, sample:ids.slice(0,10)}));
