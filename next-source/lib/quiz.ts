// Quiz session engine — pure logic port of the original rafiq engine.
'use client';
import { S, qstat, addPoints, save, shuffle, lvlOf, weekKey, dkey, emit } from './store';
import type { Q, QType, Meta } from './data';

export const AR = (s: any) => /[؀-ۿ]/.test(s || '');
export const ARQ = (q: any) => /^(u4_|p5_)/.test((q && q.tp) || '');
export const LT = (i: number, q: any) => (ARQ(q) ? 'أبجدهو'[i] : String.fromCharCode(65 + i));

/* ---- keyword grading ---- */
// Symbols that are real answers (Excel formulas, set notation, units) must survive
// normalisation, otherwise "=" or "Ø" can never match and the answer is marked wrong.
const SYM = '=^%*+/<>Øø∪∩μ°±≤≥÷×²³√π';
const STRIP = new RegExp('[^a-z0-9؀-ۿ.,\\-\\s' + SYM + ']', 'g');
export function norm(s: any) {
  return ' ' + String(s).toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(STRIP, ' ')
    .replace(/\s*([=^%*+/<>+])\s*/g, '$1')
    .replace(/,/g, ' ')
    .replace(/\.(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ') + ' ';
}
export function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let p: number[] = []; for (let j = 0; j <= n; j++) p[j] = j;
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
export function altHit(text: string, toks: string[], alt: string): boolean {
  const a = norm(alt).trim(); if (!a) return false;
  if (/^[0-9.,\-]+$/.test(a)) { const re = new RegExp('(^|[^0-9.])' + a.replace(/[.\-]/g, '\\$&') + '($|[^0-9.]|\\.(?![0-9]))'); return re.test(text); }
  if (text.indexOf(a) >= 0) return true;
  // Word-level match: Arabic prefixes (ال/و/ب) and inflection (بيئية vs البيئية) must not
  // turn a correct answer into a miss. A multi-word keyword needs all of its words present.
  const hasWord = (w: string) => text.indexOf(w) >= 0 || (w.length > 4 && w.slice(0, 2) === 'ال' && text.indexOf(w.slice(2)) >= 0);
  const words = a.split(' ').filter((w) => w.length >= 3);
  if (words.length >= 2 && words.every(hasWord)) return true;
  if (words.length === 1 && a.length >= 4 && hasWord(a)) return true;
  if (a.length >= 6 && a.indexOf(' ') < 0) { for (const t of toks) { if (t.length >= 4 && t[0] === a[0] && lev(a, t.slice(0, a.length)) <= 1) return true; } }
  return false;
}
export function grade(input: string, groups: string[][]) {
  const text = norm(input); const toks = text.trim().split(' ');
  const found: string[] = [], missing: string[] = [];
  groups.forEach((g) => { (g.some((a) => altHit(text, toks, a)) ? found : missing).push(g[0]); });
  return { ratio: found.length / groups.length, found, missing };
}

/* ---- session core ---- */
export function weightFor(id: string) { const s = S.q[id]; if (!s || !s.n) return 2; if (s.ok === false) return 3.5; if (s.streak >= 2) return 0.5; return 1.5; }
export function pick<T extends { id: string }>(pool: T[], n: number): T[] {
  const k = pool.map((q) => ({ q, k: Math.pow(Math.random(), 1 / weightFor(q.id)) }));
  k.sort((a, b) => b.k - a.k); return k.slice(0, n).map((x) => x.q);
}
export function prepare(q: Q, fixed?: boolean): Q {
  const o: Q = Object.assign({}, q);
  if (q.t === 'm') {
    const keep = fixed || q.o!.some((x) => /^(A and B|All of the above|None of the above|All the above)/i.test(x));
    let idx = q.o!.map((_, i) => i); if (!keep) idx = shuffle(idx);
    o.o = idx.map((i) => q.o![i]); o.oa = idx.map((i) => q.oa![i]); o.c = idx.indexOf(q.c!);
  }
  if (q.t === 'x') {
    const t = q.tbl;
    const rows = shuffle(t.rows).slice(0, Math.min(4, t.rows.length)).map((r: any) => {
      const sides: number[] = []; if (r.a) sides.push(0); if (r.b) sides.push(1);
      const s = sides[Math.floor(Math.random() * sides.length)];
      return { l: r.l, la: r.la, en: s ? r.b : r.a, ar: s ? r.bb : r.aa, c: s };
    });
    (o as any).rows = rows;
    if (ARQ(q)) { o.q = 'صنّف كل عبارة: ' + t.a.en + ' أم ' + t.b.en + '؟'; o.qa = ''; return o; }
    o.q = 'Match each statement to the correct item: ' + t.a.en + ' or ' + t.b.en + '.';
    o.qa = 'اختر المصطلح الصحيح لكل عبارة: ' + t.a.ar + ' أم ' + t.b.ar + '؟';
  }
  return o;
}

/* ---- word bank helpers ---- */
const BLK = /_{2,}|\.{4,}|…{2,}/g;
const cl = (s: any) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const nz = (s: any) => cl(s).toLowerCase().replace(/[.,;:،؛!?()"'“”]/g, '');
export function segs(q: any): string[] | null {
  if (q._sg !== undefined) return q._sg;
  let r: string[] | null = null;
  const n = (String(q.q).match(BLK) || []).length;
  if (n) {
    const a = cl(String(q.a).replace(/\([^)]*\)/g, ' ')).replace(/[.。]+$/, '');
    if (n === 1) r = [a];
    else {
      const seps = [/\s*[;؛]\s*/, /\s*[،,]\s*/, /\s+(?=و\S)|\s+and\s+/i];
      for (const sp of seps) {
        const p = a.split(sp).map(cl).filter(Boolean);
        if (p.length === n) { r = p.map((x, i) => (i ? x.replace(/^و(?=\S)/, '') : x)); break; }
      }
    }
    if (r && r.some((x) => !x)) r = null;
  }
  q._sg = r; return r;
}
const STOP = new Set('of the a an and or in on to for with by at from as is are was were that which be it its into than then'.split(' ').concat(['و', 'في', 'من', 'على', 'إلى', 'الى', 'عن', 'أو', 'او', 'مع', 'أن', 'ان', 'هو', 'هي', 'ما', 'التي', 'الذي']));
export function toks(str: any): string[] {
  const raw = cl(String(str).replace(/\n/g, ' ')).split(' ').filter(Boolean), out: string[] = [];
  let pre = '';
  for (const w of raw) {
    if (!/[\p{L}\p{N}]/u.test(w)) { if (out.length) out[out.length - 1] += ' ' + w; else pre += w + ' '; continue; }
    if (STOP.has(w.toLowerCase()) || /^\(?\d+[).:\-]*$/.test(w) || (/^[^\p{L}\p{N}]+[\p{L}\p{N}]?$/u.test(w) && w.length <= 2)) { pre += w + ' '; continue; }
    out.push(pre + w); pre = '';
  }
  if (pre) { if (out.length) out[out.length - 1] += ' ' + pre.trim(); else out.push(pre.trim()); }
  return out;
}
export function chunks(q: Q) {
  const t = toks(q.a);
  const k = Math.max(1, Math.ceil(t.length / 22)), out: string[] = [];
  for (let i = 0; i < t.length; i += k) out.push(t.slice(i, i + k).join(' '));
  return { out, k, t };
}
export function wbPool(all: Q[], q: Q, test: (x: Q) => boolean): Q[] {
  const same = all.filter((x) => x.id !== q.id && test(x) && x.tp === q.tp);
  const rest = all.filter((x) => x.id !== q.id && test(x) && x.tp !== q.tp);
  return shuffle(same).concat(shuffle(rest).slice(0, 60));
}
export { nz as wbNz, cl as wbCl, BLK as wbBLK };
