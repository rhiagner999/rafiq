'use client';
// Friends Arena: rooms (create / join / lobby / live / final) + challenges (inbox) + admin poll.
// Port of index.html arena + challenge sections.
import React, { useEffect, useRef, useState } from 'react';
import { Meta } from '../lib/data';
import { prepare, LT } from '../lib/quiz';
import { DB, S, save, emit, toast, tr, esc, shuffle, qstat, addPoints, nfmt, ago, syncNow } from '../lib/store';
import { YEARS, subjectsForYear, chLabel, cfg, saveCfg } from '../lib/cfg';
import { RF } from '../lib/features';
import { ic, icH } from './Icon';
import { ACTREG, mwrap } from './modalx';
import { translateHtml } from '../lib/i18n';
import { pushProfile } from '../lib/profile';
import { loadBoard, ensureAll, warmBank, _BYID, avatarH, chSelect, chTopics, loadAvm } from './Views';

/* arena constants (port of RCFG-related statics) */
const RTYPE = [
  { v: 'm', en: 'Multiple choice', ar: 'اختيارات', d: true },
  { v: 't', en: 'True / False', ar: 'صح وغلط', d: true },
];
const RAR = { d: 'ar', opts: [{ v: 'ar', en: 'Show Arabic', ar: 'إظهار العربي' }, { v: 'off', en: 'English only', ar: 'إنجليزي بس' }] };
const RTIME = { opts: [15, 20, 30, 45, 60], d: 30 };
const RCOUNT = { n: 10 };
const RCAPS = { min: 2, max: 8, d: 4 };
const CH_GAP = 150;
function genCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
function getBan(uid: string): string | null { const b = (window as any).__rfBans || {}; return b[uid] || null; }

/* ---------- room engine state ---------- */
type RoomSt = {
  code: string | null; room: any; qs: any[]; i: number; my: any; host: boolean;
  endsAt: number; locked: boolean; poll: any; hb: any; cnt: any; challenge?: any;
};

function errMsg(e: any) { return (e && e.message) || String(e); }

export default function ArenaView({ ctx, arg }: { ctx: any; arg?: any }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = boxRef.current!;
    const meta: Meta = ctx.meta;
    const TOPIC = (k: string): any => (meta.TOPICS as any)[k] || { en: k, ar: k, ic: '' };
    const TYPES: any = meta.TYPES;
    let alive = true;
    let R: any = null;
    let ALL: any[] = [];
    const RCFG: any = { topics: new Set<string>(), types: new Set<string>(['m', 't']), n: 10, timer: 30, cap: 4, ar: true };
    const ACTL: Record<string, (el: HTMLElement) => any> = {};
    const $ = (s: string) => box.querySelector(s) as any;
    const main = (html: string) => {
      if (!alive) return;
      // Friends Arena used to paint its English labels straight into the DOM, so the
      // Arabic UI showed "CREATE ROOM / JOIN ROOM / RECENT ROOMS". Run it through the
      // same translator the rest of the app uses.
      let out = html;
      try { out = translateHtml(html, null as any); } catch (e) { out = html; }
      box.innerHTML = out;
      try { box.querySelectorAll('[data-avm]').forEach((el) => loadAvm(el.getAttribute('data-avm')!)); } catch (e) { }
    };
    const rr = (fn: () => any) => fn();
    const sessMark = (kind: string) => { try { localStorage.setItem('rhqb_act', JSON.stringify({ k: kind, base: Number(S.pts) || 0, wbase: (S.week && Number((S.week as any).p)) || 0, t: Date.now() })); } catch (e) { } };
    const sessClear = () => { try { localStorage.removeItem('rhqb_act'); } catch (e) { } };
    const hdr = () => emit();
    const byId = () => _BYID as any;

    function needDb() { return '<div class="card mt2 empty"><p>Friends Arena needs the online database.<br><span class="ar">ساحة الأصدقاء محتاجة قاعدة البيانات — اربطها من الإعدادات.</span></p><button class="btn" data-go="settings">Open Settings</button></div>'; }
    function genCode2() { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
    function roomGuard() {
      if (R && R.phase === 'live' && !R.me.done) { if (!confirm('لو خرجت هتسيب المنافسة. متأكد؟')) return true; }
      return false;
    }
    function roomStop() { if (!R) return; clearInterval(R.poll); clearInterval(R.hb); clearInterval(R.tm); }
    function roomLeave() {
      box.classList.remove('noar');
      if (!R) return; const r = R; roomStop(); R = null;
      if (r.phase === 'lobby' && DB.ok()) { r.host ? DB.req('DELETE', '/rooms/' + r.code).catch(() => { }) : DB.req('DELETE', '/rooms/' + r.code + '/players/' + S.uid).catch(() => { }); }
    }
    function copyText2(t: string) { try { navigator.clipboard.writeText(t).then(() => toast('<div>Copied ✓ · تم النسخ</div>', 1800)); } catch (e) { toast('<div>Copied ✓ · تم النسخ</div>', 1800); } }
    function onlineMap(pl: any) { const mx = Math.max(0, ...Object.values(pl).map((p: any) => p.seen || 0)); const m: any = {}; Object.keys(pl).forEach((k) => (m[k] = (mx - (pl[k].seen || 0)) < 9000)); return m; }
    function plist(room: any): any[] { const pl = room.players || {}; return Object.keys(pl).map((k) => Object.assign({ uid: k }, pl[k])).sort((a: any, b: any) => (a.uid === room.host ? -1 : b.uid === room.host ? 1 : (a.j || 0) - (b.j || 0))); }
    const avatar = (name: string, cls?: string, on?: boolean, img?: string, avm?: string | null) => avatarH(name, cls, on, img, avm);
    const poolNowR = () => ALL.filter((q: any) => RCFG.topics.has(q.tp) && RCFG.types.has(q.t));

    /* ---- home ---- */
    function arenaHome() {
      if (!DB.ok()) { main('<div class="fade"><h1>Friends Arena</h1><div class="sub">Compete with 1–3 friends in a private room</div>' + needDb() + '</div>'); return; }
      const rooms: any[] = (S as any).rooms || [];
      main('<div class="fade ar-home"><h1>Friends Arena</h1><div class="sub">Compete with friends in a private room<span class="ar ar-opt"> · نافس أصحابك في روم خاص</span></div><div class="grid g2 mt2"><div class="card"><span class="stat" style="padding:0"><span class="i" style="position:static;display:inline-grid">' + icH('plus') + '</span></span><h3 style="margin-top:10px">Create Room</h3><p class="note">Pick subjects, questions and timer, then share the code. · أنشئ روم وابعت الكود</p><button class="btn block mt" data-act="rcreate">Create Room</button></div>' +
        '<div class="card"><span class="stat" style="padding:0"><span class="i" style="position:static;display:inline-grid">' + icH('users') + '</span></span><h3 style="margin-top:10px">Join Room</h3><p class="note">Enter the code your friend sent you. · ادخل الكود</p><div class="row mt"><input type="text" id="jc" class="code" style="font-size:22px;letter-spacing:5px;text-align:center;text-transform:uppercase" maxlength="5" placeholder="CODE"><button class="btn" data-act="rjoin">Join</button></div><div id="jm" class="note mt" style="color:var(--bad)"></div></div></div>' +
        '<div class="card mt2"><h3>Recent rooms</h3><div class="mt">' + (rooms.length ? rooms.slice(0, 5).map((r: any) => '<div class="li"><div class="t"><b>' + esc(r.code) + '</b><span>' + ago(r.ts) + (r.rank ? ' · #' + r.rank + ' · ' + r.pts + ' pts' : '') + '</span></div></div>').join('') : '<div class="empty">No rooms yet</div>') + '</div></div></div>');
      const h = (location.hash || '').match(/join=([A-Za-z0-9]{5})/); if (h) { $('#jc').value = h[1].toUpperCase(); history.replaceState(null, '', location.pathname + location.search); }
      $('#jc').onkeydown = (e: KeyboardEvent) => { if (e.key === 'Enter') ACTL.rjoin(box); };
    }

    /* ---- create ---- */
    ACTL.rcreate = function () {
      const tk = chTopics();
      if (!RCFG.topics.size) tk.forEach((k: string) => RCFG.topics.add(k));
      main('<div class="fade ar-create"><button class="btn ghost sm" data-go="arena">' + icH('back', 'sm') + ' Back</button><h1 class="mt">Create Competition</h1>' + chSelect() + '<div class="grid g21 mt2"><div class="card"><h3>Subjects · المواضيع</h3><div class="grid g2 mt tpv tpv4">' + tk.map((k: string) => '<button class="check' + (RCFG.topics.has(k) ? ' on' : '') + '" data-act="rtp" data-k="' + k + '"><i>' + icH('check') + '</i><span>' + TOPIC(k).ic + ' ' + TOPIC(k).en + '</span></button>').join('') + '</div><h3 style="margin-top:18px">Question types</h3><div class="row wrap mt">' + ['m', 't'].map((k) => '<button class="chip' + (RCFG.types.has(k) ? ' on' : '') + '" data-act="rty" data-k="' + k + '">' + TYPES[k].en + '</button>').join('') + '</div><h3 style="margin-top:18px">Questions · <span id="rn">' + RCFG.n + '</span></h3><input type="range" id="rnr" min="5" max="30" step="1" value="' + RCFG.n + '" style="margin-top:10px"></div>' +
        '<div class="card"><h3>Timer per question</h3><div class="seg mt">' + [15, 30, 45, 60].map((s) => '<button class="' + (RCFG.timer === s ? 'on' : '') + '" data-act="rtm" data-k="' + s + '">' + s + 's</button>').join('') + '</div><button class="check' + (RCFG.ar ? ' on' : '') + '" data-act="rar" style="margin-top:16px"><i>' + icH('check') + '</i><span>Show Arabic translation<small class="ar" style="display:block;color:var(--muted)">إظهار الترجمة العربية</small></span></button><div class="note" style="margin-top:8px">⏱ If the timer runs out, the question counts as wrong automatically · لو الوقت خلص السؤال بيتحسب غلط</div><h3 style="margin-top:18px">Players (max)</h3><div class="seg mt">' + [2, 3, 4].map((s) => '<button class="' + (RCFG.cap === s ? 'on' : '') + '" data-act="rcp" data-k="' + s + '">' + s + '</button>').join('') + '</div><div class="li" style="margin-top:16px"><div class="t"><b>' + Math.min(RCFG.n, poolNowR().length) + ' questions</b><span>≈ ' + Math.ceil(Math.min(RCFG.n, poolNowR().length) * RCFG.timer * 0.6 / 60) + ' min</span></div></div><button class="btn big block mt2" data-act="rmake"' + (poolNowR().length ? '' : ' disabled') + '>Create Room</button></div></div></div>');
      $('#rnr').oninput = (e: any) => { RCFG.n = +e.target.value; $('#rn').textContent = RCFG.n; };
      $('#rnr').onchange = () => rr(ACTL.rcreate as any);
    };
    ACTL.rtp = (el) => { const k = el.dataset.k!; RCFG.topics.has(k) ? RCFG.topics.delete(k) : RCFG.topics.add(k); rr(ACTL.rcreate as any); };
    ACTL.rty = (el) => { const k = el.dataset.k!; if (RCFG.types.has(k) && RCFG.types.size === 1) return; RCFG.types.has(k) ? RCFG.types.delete(k) : RCFG.types.add(k); rr(ACTL.rcreate as any); };
    ACTL.rar = () => { RCFG.ar = !RCFG.ar; rr(ACTL.rcreate as any); };
    ACTL.rtm = (el) => { RCFG.timer = +el.dataset.k!; rr(ACTL.rcreate as any); };
    ACTL.rcp = (el) => { RCFG.cap = +el.dataset.k!; rr(ACTL.rcreate as any); };
    ACTL.rmake = async function () {
      const pool = poolNowR(); if (!pool.length) return;
      const qids = shuffle(pool).slice(0, Math.min(RCFG.n, pool.length)).map((q: any) => q.id);
      try {
        let code: string, tries = 0; do { code = genCode2(); tries++; } while (tries < 8 && await DB.get('/rooms/' + code));
        await DB.put('/rooms/' + code, { host: S.uid, status: 'lobby', created: { '.sv': 'timestamp' }, cfg: { timer: RCFG.timer, cap: RCFG.cap, n: qids.length, topics: [...RCFG.topics], types: [...RCFG.types], ar: RCFG.ar }, qids, players: { [S.uid]: { name: S.name || 'Host', seen: { '.sv': 'timestamp' }, j: { '.sv': 'timestamp' }, pts: 0, ans: 0, cor: 0 } } });
        enterRoom(code, true);
      } catch (e) { toast('<div>Could not create room. Check database settings.</div>', 3500); }
    };
    ACTL.rjoin = async function () {
      const code = (($('#jc') && $('#jc').value) || '').trim().toUpperCase(), m = $('#jm'); m.textContent = '';
      if (code.length !== 5) { m.textContent = 'Enter the 5-character code · اكتب الكود (5 حروف)'; return; }
      try {
        const r = await DB.get('/rooms/' + code);
        if (!r) { m.textContent = 'Room not found · الروم مش موجود'; return; }
        const pl = r.players || {};
        if (!pl[S.uid]) {
          if (r.status !== 'lobby') { m.textContent = 'Game already started · المنافسة بدأت'; return; }
          if (Object.keys(pl).length >= r.cfg.cap) { m.textContent = 'Room is full · الروم مليان'; return; }
          await DB.put('/rooms/' + code + '/players/' + S.uid, { name: S.name || 'Player', seen: { '.sv': 'timestamp' }, j: { '.sv': 'timestamp' }, pts: 0, ans: 0, cor: 0 });
          const again = (await DB.get('/rooms/' + code + '/players')) || {};
          const ord = Object.keys(again).sort((a, b) => (again[a].j || 0) - (again[b].j || 0));
          if (ord.indexOf(S.uid) >= r.cfg.cap) { await DB.req('DELETE', '/rooms/' + code + '/players/' + S.uid); m.textContent = 'Room is full · الروم مليان'; return; }
        }
        enterRoom(code, r.host === S.uid);
      } catch (e) { m.textContent = 'Connection error · مشكلة في الاتصال'; }
    };

    /* ---- room engine ---- */
    function enterRoom(code: string, host: boolean) {
      roomStop();
      R = { code, host, phase: 'lobby', room: null, me: { done: false, pts: 0, ans: 0, cor: 0 }, i: 0, qs: null };
      ctx.addLeave(roomLeave);
      const s: any = S; s.rooms = (s.rooms || []).filter((x: any) => x.code !== code); s.rooms.unshift({ code, ts: Date.now() }); s.rooms = s.rooms.slice(0, 8); save();
      const pt = document.getElementById('ptitle'); if (pt) pt.textContent = 'Room ' + code;
      R.hb = setInterval(() => { if (R) DB.patch('/rooms/' + code + '/players/' + S.uid, { seen: { '.sv': 'timestamp' } }).catch(() => { }); }, 3000);
      R.poll = setInterval(pollRoom, 1500);
      pollRoom();
    }
    async function pollRoom() {
      if (!R || R.busy || !alive) return; R.busy = 1; const code = R.code;
      try {
        const room = await DB.get('/rooms/' + code);
        if (!R || R.code !== code) return;
        if (!room) { clearInterval(R.poll); clearInterval(R.hb); R = null; toast('<div>The room was closed by the host · الروم اتقفل</div>', 3500); arenaHome(); return; }
        R.room = room;
        if (!room.players || !room.players[S.uid]) { clearInterval(R.poll); R = null; toast('<div>You are no longer in this room</div>', 3000); arenaHome(); return; }
        if (R.phase === 'final' && room.rematch && String(room.rematch) !== code) { await followRematch(String(room.rematch)); return; }
        if (R.phase === 'lobby') { if (room.status === 'live') beginLive(); else lobbyView(); }
        else if (R.phase === 'live') { liveBoard(); }
        else if (R.phase === 'final') { finalView(); }
      } catch (e) { } finally { if (R) R.busy = 0; }
    }
    async function followRematch(code: string): Promise<boolean> {
      try {
        const r = await DB.get('/rooms/' + code);
        if (!r) return false;
        const pl = r.players || {};
        if (!pl[S.uid]) {
          if (r.status !== 'lobby' || Object.keys(pl).length >= ((r.cfg && r.cfg.cap) || 4)) return false;
          await DB.put('/rooms/' + code + '/players/' + S.uid, { name: S.name || 'Player', seen: { '.sv': 'timestamp' }, j: { '.sv': 'timestamp' }, pts: 0, ans: 0, cor: 0 });
        }
        toast('<div>🔄 بدأت ماتش جديدة — داخلك عليها · Rematch started</div>', 2500);
        enterRoom(code, r.host === S.uid);
        return true;
      } catch (e) { return false; }
    }
    function lobbyView() {
      if (!alive || !R || R.phase !== 'lobby') return;
      const r = R.room, pl = plist(r), on = onlineMap(r.players), cap = r.cfg.cap;
      const sig = JSON.stringify([pl.map((p: any) => [p.uid, p.name]), on, r.status]); if (R.sig === sig) return; R.sig = sig;
      const slots: any[] = []; for (let i = 0; i < cap; i++) slots.push(pl[i]);
      const link = location.href.split('#')[0] + '#join=' + R.code;
      main('<div class="fade ar-lobby"><h1>Room Lobby</h1><div class="sub">Waiting for players · ' + pl.length + '/' + cap + '<span class="ar ar-opt"> · بنستنى اللاعبين</span></div><div class="grid g21 mt2"><div class="card"><h3>Players</h3><div class="mt">' + slots.map((p: any) => p ? '<div class="lrow' + (p.uid === S.uid ? ' me' : '') + '">' + avatar(p.name, '', !!on[p.uid], p.av, p.avm ? p.uid : null) + '<div class="n">' + esc(p.name) + (p.uid === r.host ? icH('crown', 'crown') + ' <span class="tag w">Host</span>' : '') + (p.uid === S.uid ? ' <span class="tag">You</span>' : '') + '<small>' + (on[p.uid] ? 'Online' : 'Offline') + '</small></div></div>' : '<div class="lrow" style="opacity:.5;border-style:dashed"><span class="av" style="background:var(--surface-3)">?</span><div class="n">Waiting for player…</div></div>').join('') + '</div></div>' +
        '<div class="card"><h3>Room Code</h3><div class="code" style="margin:14px 0">' + R.code + '</div><div class="row"><button class="btn ghost grow" data-act="rcopy">' + icH('copy', 'sm') + ' Copy code</button><button class="btn ghost grow" data-act="rshare">' + icH('share', 'sm') + ' Share</button></div><button class="btn block mt" data-act="rwa" style="background:#1faa53;border-color:#1faa53">💬 دعوة واتساب · WhatsApp invite</button><div class="li" style="margin-top:14px"><div class="t"><b>' + r.cfg.n + ' questions · ' + r.cfg.timer + 's each</b><span>' + (r.cfg.topics || []).map((k: string) => TOPIC(k).en).join(', ') + '</span></div></div>' +
        (R.host ? '<button class="btn big block mt2" data-act="rstart"' + (pl.length < 2 ? ' disabled' : '') + '>Start Competition</button><div class="note mt" style="text-align:center">' + (pl.length < 2 ? 'Need at least 2 players · محتاج لاعبين اتنين على الأقل' : 'Everyone ready? · الكل جاهز؟') + '</div>' : '<div class="note mt2" style="text-align:center">Waiting for the host to start… · في انتظار صاحب الروم</div>') +
        '<button class="btn ghost block mt" data-go="arena">Leave room</button></div></div></div>');
      if (r.ch) { const b = $('.sub'); if (b) b.insertAdjacentHTML('beforeend', '<br>⚔ Duel vs ' + esc(r.ch.toName) + (pl.length < 2 ? ' — waiting for acceptance' : '')); }
      R.link = link;
    }
    ACTL.rcopy = () => { if (R) copyText2(R.code); };
    ACTL.rshare = () => { if (!R) return; const t = 'Join my RAFIQ room! Code: ' + R.code + '\n' + R.link; if (navigator.share) navigator.share({ title: 'RAFIQ', text: t }).catch(() => { }); else copyText2(t); };
    ACTL.rwa = () => { if (!R) return; const t = 'يلا نتنافس في رفيق 💪 أسئلة من المنهج ومين يجمع نقاط أكتر!\nكود الروم: ' + R.code + '\nادخل على طول من اللينك: ' + R.link; window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); };
    ACTL.rstart = async () => { if (!R || !R.host) return; try { await DB.patch('/rooms/' + R.code, { status: 'live', startAt: { '.sv': 'timestamp' } }); pollRoom(); } catch (e) { } };

    function beginLive() {
      sessMark('room'); R.phase = 'live'; R.qs = R.room.qids.map((id: string) => prepare(byId()[id], true)); R.i = 0; R.me = { done: false, pts: 0, ans: 0, cor: 0 }; R.res = [];
      R.cd = 3;
      main('<div class="fade empty"><h1>Get ready…</h1><div class="code" id="cd">3</div></div>');
      const t = setInterval(() => { if (!R || R.phase !== 'live' || !alive) { clearInterval(t); return; } R.cd--; const e = $('#cd'); if (e) e.textContent = R.cd || 'GO'; if (R.cd < 0) { clearInterval(t); rq(); } }, 800);
    }
    function rq() {
      if (!R || !alive) return;
      if (R.i >= R.qs.length) { rFinish(); return; }
      const q = R.qs[R.i], T0 = R.room.cfg.timer; R.qd = Date.now() + T0 * 1000; R.ans = null;
      box.classList.toggle('noar', R.room.cfg.ar === false);
      main('<div class="fade ar-live"><div class="row sb"><div><h2>' + TOPIC(q.tp).ic + ' ' + TOPIC(q.tp).en + '</h2></div><div class="row"><span class="pill" id="rt"></span><b>' + (R.i + 1) + '/' + R.qs.length + '</b></div></div><div class="bar mt2"><i id="rbar" style="width:100%;transition:none"></i></div><div class="grid g21 mt2"><div class="card qcard"><div class="row wrap"><span class="tag">' + TYPES[q.t].en + '</span><span class="tag w">' + TYPES[q.t].pts + ' pts + speed bonus</span></div><div class="qen">' + esc(q.q) + '</div><div class="qar ar ar-opt" lang="ar">' + esc(q.qa) + '</div><div id="body">' +
        (q.t === 'm' ? q.o.map((o: string, i: number) => '<button class="opt" data-act="rans" data-i="' + i + '"><span class="rd"></span><span class="tx"><b>' + LT(i, q) + ') ' + esc(o) + '</b><span class="ar ar-opt">' + esc(q.oa[i]) + '</span></span></button>').join('') : '<div class="tfgrid"><button class="opt" data-act="rans" data-i="1">✓ True<span class="ar ar-opt" style="color:var(--muted);font-size:14px">صح</span></button><button class="opt" data-act="rans" data-i="0">✗ False<span class="ar ar-opt" style="color:var(--muted);font-size:14px">خطأ</span></button></div>') + '</div><div id="fb"></div></div><div class="card" id="lv"></div></div></div>');
      liveBoard(); clearInterval(R.tm);
      R.tm = setInterval(() => { if (!R) return; const left = (R.qd - Date.now()) / 1000; const e = $('#rt'); if (e) { e.innerHTML = icH('clock', 'sm') + ' ' + Math.max(0, Math.ceil(left)) + 's'; e.style.color = left < 6 ? 'var(--bad)' : ''; } const b = $('#rbar'); if (b) b.style.width = Math.max(0, left / T0 * 100) + '%'; if (left <= 0 && R.ans === null) ACTL.rans(null as any); }, 200);
    }
    ACTL.rans = function (el: HTMLElement) {
      if (!R || R.phase !== 'live' || R.locked || R.ans !== null) return;
      const q = R.qs[R.i]; const T0 = R.room.cfg.timer;
      const left = Math.max(0, (R.qd - Date.now()) / 1000);
      if (el && left <= 0) { el = null as any; }
      const sel = el ? +el.dataset.i! : -1; R.ans = sel;
      const ok = q.t === 'm' ? sel === q.c : (sel === 1) === q.v && sel >= 0;
      const base = TYPES[q.t].pts, earned = ok ? base + Math.round(base * 0.5 * left / T0) : 0;
      clearInterval(R.tm);
      const _rpOk = S.q[q.id] ? S.q[q.id].ok : null, _rpN = S.q[q.id] ? S.q[q.id].n : 0;
      const st = qstat(q.id); st.n++; if (ok) { st.c++; st.streak++; } else { st.w++; st.streak = 0; } st.ok = ok;
      addPoints(earned, ok); save(); hdr();
      try { RF.recordAnswer(q, { ratio: ok ? 1 : 0, yours: q.t === 'm' ? (sel >= 0 ? q.o[sel] : '(no answer)') : String(sel) }, ok, earned, false, _rpOk, _rpN); } catch (e) { }
      R.me.pts += earned; R.me.ans++; if (ok) R.me.cor++; R.res.push({ id: q.id, ok, sel });
      box.querySelectorAll('#body .opt').forEach((b: any) => { const i = +b.dataset.i; b.disabled = true; if (q.t === 'm') { if (i === q.c) b.classList.add('good'); else if (i === sel) b.classList.add('badc'); } else { const v = i === 1; if (v === q.v) b.classList.add('good'); else if (i === sel) b.classList.add('badc'); } });
      $('#fb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + ' fade"><div class="head"><span>' + (sel < 0 ? '⏰ Time up · انتهى الوقت' : ok ? '✅ Correct · صح' : '❌ Wrong · غلط') + '</span><span>+' + earned + ' pts</span></div><div class="model"><p>' + esc(q.e) + '</p><p class="ar ar-opt">' + esc(q.ea) + '</p></div></div>';
      DB.patch('/rooms/' + R.code + '/players/' + S.uid, { pts: R.me.pts, ans: R.me.ans, cor: R.me.cor, seen: { '.sv': 'timestamp' } }).catch(() => { });
      R.locked = true; setTimeout(() => { if (!R) return; R.locked = false; R.i++; rq(); }, 2200);
    };
    function liveBoard() {
      const e = $('#lv'); if (!e || !R || !R.room) return;
      const r = R.room, pl = plist(r), on = onlineMap(r.players);
      if (R.phase === 'live') {
        const l = pl.slice().sort((a: any, b: any) => (b.pts || 0) - (a.pts || 0));
        e.innerHTML = '<h3>Live Top</h3><div class="mt">' + l.map((p: any, i: number) => '<div class="lrow' + (p.uid === S.uid ? ' me' : '') + (i === 0 && (p.pts || 0) > 0 ? ' top' : '') + '"><span class="rank r' + (i < 3 ? i + 1 : '') + '">' + (i + 1) + '</span>' + avatar(p.name, '', !!on[p.uid], p.av, p.avm ? p.uid : null) + '<div class="n">' + esc(p.name) + (i === 0 && (p.pts || 0) > 0 ? icH('crown', 'crown') : '') + (p.uid === r.host ? ' <span class="tag w">Host</span>' : '') + '<small>' + (p.ans || 0) + '/' + r.cfg.n + ' answered · ' + (p.cor || 0) + ' correct</small></div><div class="p">' + (p.pts || 0) + '<small>pts</small></div></div>').join('') + '</div>';
      }
    }
    async function rFinish() {
      sessClear(); clearInterval(R.tm); R.phase = 'final'; R.me.done = true;
      try { await DB.patch('/rooms/' + R.code + '/players/' + S.uid, { pts: R.me.pts, ans: R.me.ans, cor: R.me.cor, done: true, seen: { '.sv': 'timestamp' } }); } catch (e) { }
      if (!R) return; R.saved = false; finalView(); pollRoom();
    }
    function finalView() {
      if (!alive || !R || R.phase !== 'final' || !R.room) return;
      const r = R.room, pl = plist(r).sort((a: any, b: any) => (b.pts || 0) - (a.pts || 0)), on = onlineMap(r.players);
      const all = pl.every((p: any) => p.done);
      const sig = JSON.stringify(pl.map((p: any) => [p.uid, p.pts, p.done])); if (R.fsig === sig) return; R.fsig = sig;
      const me = pl.findIndex((p: any) => p.uid === S.uid) + 1;
      if (all && !R.saved) { R.saved = true; const x = ((S as any).rooms || []).find((z: any) => z.code === R.code); if (x) { x.rank = me; x.pts = R.me.pts; } save(); }
      const pod = [pl[1], pl[0], pl[2]].map((p: any) => p ? '<div class="pc' + (p === pl[0] ? ' p1' : '') + '">' + (p === pl[0] ? icH('crown', 'crown') : '') + avatar(p.name, 'lg', undefined, p.av, p.avm ? p.uid : null) + '<b>' + esc(p.name) + '</b><span>' + (p.pts || 0) + ' pts</span></div>' : '<div></div>').join('');
      main('<div class="fade ar-final"><h1>' + (all ? 'Final Results 🏆' : 'Waiting for others…') + '</h1><div class="sub">' + (all ? (me === 1 ? 'You won! · مبروك، انت الأول 🎉' : 'You finished #' + me) : 'Your score is saved · ' + pl.filter((p: any) => !p.done).length + ' still playing') + '</div><div class="podium mt2">' + pod + '</div><div class="card"><h3>Standings</h3><div class="mt">' + pl.map((p: any, i: number) => '<div class="lrow' + (p.uid === S.uid ? ' me' : '') + (i === 0 && all ? ' top' : '') + '"><span class="rank r' + (i < 3 ? i + 1 : '') + '">' + (i + 1) + '</span>' + avatar(p.name, '', !!on[p.uid], p.av, p.avm ? p.uid : null) + '<div class="n">' + esc(p.name) + (i === 0 && all ? icH('crown', 'crown') : '') + (p.uid === r.host ? ' <span class="tag w">Host</span>' : '') + '<small>' + (p.cor || 0) + '/' + r.cfg.n + ' correct · ' + (p.done ? 'Finished' : 'Playing…') + '</small></div><div class="p">' + (p.pts || 0) + '<small>pts</small></div></div>').join('') + '</div></div><div class="row wrap mt2"><button class="btn" data-act="rrematch">🔄 ' + tr('Rematch', 'إعادة المباراة') + '</button><button class="btn" data-act="rfShareRoom">📤 ' + tr('Share result', 'شارك النتيجة') + '</button><button class="btn" data-go="arena">Back to Arena</button><button class="btn ghost" data-go="board">Global Leaderboard</button></div></div>');
    }
    ACTL.rrematch = async function (el: HTMLElement) {
      if (!R || !R.room) return;
      (el as HTMLButtonElement).disabled = true;
      try {
        const old = R.code;
        const existing = await DB.get('/rooms/' + old + '/rematch').catch(() => null);
        if (existing) { const okFollow = await followRematch(String(existing)); if (!okFollow) (el as HTMLButtonElement).disabled = false; return; }
        const cfg = R.room.cfg || {};
        RCFG.topics = new Set(cfg.topics || []); RCFG.types = new Set(cfg.types || ['m', 't']); RCFG.n = cfg.n || 10; RCFG.timer = cfg.timer || 30; RCFG.cap = cfg.cap || 4; RCFG.ar = cfg.ar !== false;
        const pool = ALL.filter((q: any) => RCFG.topics.has(q.tp) && RCFG.types.has(q.t));
        if (!pool.length) { toast('<div>تعذر تجهيز أسئلة الماتش الجديد · Could not load rematch questions</div>', 3000); (el as HTMLButtonElement).disabled = false; return; }
        const qids = shuffle(pool).slice(0, Math.min(RCFG.n, pool.length)).map((q: any) => q.id);
        let code: string = '', tries = 0; do { code = genCode2(); tries++; } while (tries < 8 && await DB.get('/rooms/' + code));
        await DB.put('/rooms/' + code, { host: S.uid, status: 'lobby', created: { '.sv': 'timestamp' }, cfg: { timer: RCFG.timer, cap: RCFG.cap, n: qids.length, topics: [...RCFG.topics], types: [...RCFG.types], ar: RCFG.ar }, qids, players: { [S.uid]: { name: S.name || 'Host', seen: { '.sv': 'timestamp' }, j: { '.sv': 'timestamp' }, pts: 0, ans: 0, cor: 0 } }, rematchOf: old });
        await DB.patch('/rooms/' + old, { rematch: code }).catch(() => { });
        enterRoom(code, true);
      } catch (e) { toast('<div>مشكلة في إنشاء ماتش جديد · Could not start a rematch</div>', 3000); (el as HTMLButtonElement).disabled = false; }
    };
    ACTL.rfShareRoom = () => {
      if (!R || !R.room) return;
      const pl = plist(R.room).sort((a: any, b: any) => (b.pts || 0) - (a.pts || 0));
      const t = 'RAFIQ room ' + R.code + '\n' + pl.map((p: any, i: number) => (i + 1) + '. ' + p.name + ' ' + (p.pts || 0) + ' pts').join('\n');
      if (navigator.share) navigator.share({ title: 'RAFIQ', text: t }).catch(() => { }); else copyText2(t);
    };

    /* ---- delegated events ---- */
    function onClickN(e: MouseEvent) {
      const t = e.target as HTMLElement;
      const sv = t.closest && (t.closest('[data-rf-save]') as HTMLElement | null);
      if (sv) { RF.toggleSave(sv.getAttribute('data-rf-save')!); return; }
      const av = t.closest && (t.closest('[data-act]') as HTMLElement | null);
      if (av) { const fn = ACTL[av.getAttribute('data-act')!]; if (fn) fn(av); return; }
      const gv = t.closest && (t.closest('[data-go]') as HTMLElement | null);
      if (gv) {
        const dest = gv.getAttribute('data-go')!;
        if (roomGuard()) return;
        if (dest === 'arena') { roomLeave(); arenaHome(); return; }
        ctx.go(dest, gv.getAttribute('data-arg') || undefined);
      }
    }
    function onChangeN(e: Event) {
      const t = e.target as HTMLSelectElement;
      if (t.hasAttribute && t.hasAttribute('data-subsel')) {
        const sub = t.value; S.sub = sub;
        const chs: any = meta.CHAPTERS; const first = Object.keys(chs).filter((n) => chs[n].sub === sub)[0];
        S.ch = +first; cfg.topics = new Set(chTopics()); saveCfg(); save();
        RCFG.topics = new Set(chTopics()); (ACTL.rcreate as any)();
      } else if (t.hasAttribute && t.hasAttribute('data-chsel')) {
        S.ch = +t.value; cfg.topics = new Set(chTopics()); saveCfg(); save();
        RCFG.topics = new Set(chTopics()); (ACTL.rcreate as any)();
      }
    }
    box.addEventListener('click', onClickN);
    box.addEventListener('change', onChangeN);
    ctx.setGuard(roomGuard);

    (async () => {
      try { await warmBank(meta); ALL = await ensureAll(); } catch (e) { }
      if (!alive) return;
      RCFG.topics = new Set(chTopics());
      if (arg && arg.join) enterRoom(String(arg.join), !!arg.host);
      else arenaHome();
    })();

    return () => {
      alive = false;
      box.removeEventListener('click', onClickN);
      box.removeEventListener('change', onChangeN);
      try { ctx.setGuard(null); } catch (e) { }
      roomLeave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={boxRef} className="arena" />;
}

/* ================= Challenges (duel) ================= */
let CHP: any = null;
let _ALLC: any[] = [];
let NOTES: any[] = [];
const SEENN: Record<string, number> = {};

let SUBS_META: Meta | null = null;
export function setSubsMeta(m: Meta) { SUBS_META = m; }
function subjectsFor(): string[] { try { return SUBS_META ? subjectsForYear(SUBS_META, String(S.year || '')) : []; } catch (e) { return []; } }

let ANNS: any[] = [];
let ANNPOLL = 0;
const DUAS_FALLBACK: string[] = [];
export async function pollInbox(_ctx: any) {
  if (!DB.ok() || !(S as any).accountKey || !S.uid) return;
  try {
    const o = await DB.get('/inbox/' + S.uid) || {};
    const prevSig = NOTES.map(n => n.id).join(',');
    NOTES = Object.keys(o).map(k => Object.assign({ id: k }, (o as any)[k])).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const sigChanged = prevSig !== NOTES.map(n => n.id).join(',');
    NOTES.forEach(n => {
      if (!SEENN[n.id]) {
        SEENN[n.id] = 1;
        toast('<div>' + (n.type === 'challenge' ? '⚔ ' + esc(n.fromName) + ' challenged you! Open the bell to answer · ' + 'تحدّاك ' + esc(n.fromName) : n.type === 'declined' ? esc(n.fromName) + ' declined your challenge (−10 pts for them)' : esc(n.fromName) + ' accepted your challenge!') + '</div>', 6000);
      }
    });
    if (sigChanged) emit();
    pollAdmin();
  } catch (e) { }
}
/* client side: admin flag, year changes, point adjustments, announcements (original pollAdmin) */
async function pollAdmin() {
  const s: any = S;
  if (!DB.ok() || !S.uid) return;
  const rc: any = (window as any).__rfctx;
  s.adjDone = s.adjDone || {}; s.annSeen = s.annSeen || {};
  try {
    const f = !!(await DB.get('/admins/' + S.uid));
    if (f !== !!s.admFlag) { s.admFlag = f; save(); emit(); if (f) toast('<div>🛡 ' + tr('You are now an admin', 'تم تعيينك مشرفًا') + '</div>', 6000); }
    const pr: any = await DB.get('/players/' + S.uid);
    if (pr && pr.year && YEARS.some((y: any) => y.k === pr.year) && pr.year !== s.year && Number(pr.yearAt) > Number(s.yearAt || 0)) {
      s.year = pr.year; s.yearAt = Number(pr.yearAt);
      const ss = subjectsFor(); const chs: any = SUBS_META ? (SUBS_META as any).CHAPTERS : {};
      if (ss.length && !ss.includes(s.sub)) { s.sub = ss[0]; const first = Object.keys(chs).filter(n => chs[n].sub === s.sub)[0]; s.ch = +first; }
      try { cfg.topics = new Set(chTopics()); saveCfg(); } catch (e) { }
      save(); toast('<div>🎓 ' + tr('Your academic year was changed by the admin', 'تم تغيير سنتك الدراسية بواسطة الإدارة') + '</div>', 6000);
      if (rc) rc.go('dashboard');
    }
  } catch (e) { }
  try {
    const adj = await DB.get('/adj/' + S.uid) || {}; let ch = false, tot = 0;
    for (const id of Object.keys(adj)) {
      if (!s.adjDone[id]) { s.adjDone[id] = 1; const d = Number((adj as any)[id].d) || 0; S.pts = Math.max(0, S.pts + d); if (s.week) s.week.p = Math.max(0, (s.week.p || 0) + d); tot += d; ch = true; }
      DB.req('DELETE', '/adj/' + S.uid + '/' + id).catch(() => { });
    }
    if (ch) { save(); emit(); try { pushProfile(); } catch (e) { } syncNow(); toast('<div>' + (tot >= 0 ? '🎁 +' : '⚠ ') + tot + ' ' + tr('points from the admin', 'نقطة من الإدارة') + '</div>', 6000); }
  } catch (e) { }
  if (Date.now() - ANNPOLL < 15000) return; ANNPOLL = Date.now();
  try {
    const ps = ['/anns/all', '/anns/' + (s.year || 'y5'), '/anns/u/' + S.uid]; const rs = await Promise.all(ps.map(p => DB.get(p).catch(() => null)));
    const base = s.annBase || (s.annBase = Date.now() - 7 * 864e5); const out: any[] = [];
    rs.forEach((o: any) => { if (o) Object.keys(o).forEach(id => { const a = o[id]; if (a && a.ts > base && !s.annSeen[id]) out.push(Object.assign({ id: 'ann_' + id, aid: id, type: 'ann' }, a)); }); });
    ANNS = out.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    ANNS.forEach(n => { if (!SEENN[n.id]) { SEENN[n.id] = 1; toast('<div>📢 <b>' + esc(n.title) + '</b></div>', 6000); } });
    emit();
  } catch (e) { }
}
export function notesCount() { return NOTES.length + ANNS.length; }

function noteHtml(n: any) {
  if (n.type === 'challenge') return '<div class="li" style="align-items:flex-start"><div class="t"><b>⚔ ' + esc(n.fromName) + ' challenged you!</b><span>Duel: 10 questions' + (n.lbl ? ' · ' + esc(n.lbl) : '') + ' · whoever scores more takes the higher rank. Declining costs you <b>10 pts</b>.<br><span class="ar">' + esc(n.fromName) + ' بيتحداك! لو رفضت هيتخصم منك 10 نقاط.</span></span><div class="row mt"><button class="btn sm" data-act="chacc" data-id="' + n.id + '">Accept · قبول</button><button class="btn sm danger" data-act="chdec" data-id="' + n.id + '">Decline −10 · رفض</button></div></div></div>';
  if (n.type === 'declined') return '<div class="li"><div class="t"><b>' + esc(n.fromName) + ' declined your challenge</b><span>They lost 10 pts · اتخصم منه 10 نقاط</span></div></div>';
  if (n.type === 'accepted') return '<div class="li"><div class="t"><b>' + esc(n.fromName) + ' accepted your challenge!</b><span>Check your room lobby · ادخل اللوبي</span></div></div>';
  if (n.type === 'ann') return '<div class="li" style="align-items:flex-start"><div class="t"><b>📢 ' + esc(n.title) + '</b><span>' + esc(n.body) + '</span><span class="sub">' + esc(n.by || '') + '</span></div></div>';
  return '';
}
function openNotes(ctx: any) {
  const m: any = ctx.meta || {}; const DU: string[] = m.DUAS || []; const DE: string[] = m.DEAD || [];
  const k = DU.length ? Math.floor(Math.random() * DU.length) : 0; const s: any = S; s.bell = 0; save();
  ctx.modal(mwrap(ctx, '<div class="row sb"><h2>Notifications</h2><button class="icon-btn" data-act="mclose" aria-label="close">' + icH('x') + '</button></div><div class="mt">' + (NOTES.length + ANNS.length ? ANNS.concat(NOTES).map(noteHtml).join('') : '<div class="empty">No new notifications · مفيش إشعارات</div>') + '</div>' + (DU.length ? '<div class="card mt2" style="border-color:rgba(251,191,36,.35)"><div class="ar" style="font-size:14px">' + DU[k] + '</div><div class="ar" style="font-size:14px;margin-top:6px">' + (DE.length ? DE[k % DE.length] : '') + '</div></div>' : '')));
  NOTES.filter(n => n.type !== 'challenge').forEach(n => DB.req('DELETE', '/inbox/' + S.uid + '/' + n.id).catch(() => { }));
  s.annSeen = s.annSeen || {}; ANNS.forEach(n => { s.annSeen[n.aid] = 1; }); ANNS = []; save();
  NOTES = NOTES.filter(n => n.type === 'challenge'); emit();
}

export function NotesBell({ ctx }: { ctx: any }) {
  const has = (S as any).bell || NOTES.length > 0 || ANNS.length > 0;
  return (
    <button className="icon-btn" id="bell" aria-label="notifications" onClick={() => openNotes(ctx)}>
      {ic('bell')}{has ? <span className="dot"></span> : null}
    </button>
  );
}

/* challenge ACT handlers (registered into ACTREG) */
export function installChallengeActs(ctx: any) {
  ACTREG.chal = function (el: HTMLElement, c: any) {
    if (!subjectsFor().length) { toast(tr('No subjects for your year yet · لسه مفيش مواد لسنتك', 'لسه مفيش مواد'), 3000); return; }
    CHP = { uid: el.getAttribute('data-u'), name: el.getAttribute('data-n'), sub: S.sub, ch: 'all', ar: true };
    chpModal(c || ctx);
  };
  ACTREG.chpar = function (_el: HTMLElement, c: any) { CHP.ar = !CHP.ar; chpModal(c || ctx); };
  ACTREG.chpx = function (_el: HTMLElement, c: any) { CHP = null; (c || ctx).modal(null); };
  ACTREG.chpgo = async function (el: HTMLElement, c: any) {
    c = c || ctx;
    const uid = CHP.uid, name = CHP.name;
    (el as HTMLButtonElement).disabled = true;
    try {
      const lb: any[] = await loadBoard(false); const mi = lb.findIndex((x: any) => x.uid === S.uid);
      if (mi < 1 || lb[mi - 1].uid !== uid || (lb[mi - 1].pts || 0) - (lb[mi].pts || 0) > CH_GAP || !lb[mi - 1].on) { toast('<div>Challenge not allowed: the player is offline, the ranking changed, or the gap is too big.</div>', 3500); c.modal(null); c.go && c.go('board'); return; }
      const ALL = await ensureAll(); _ALLC = ALL;
      const st = CHP.sub, chc = CHP.ch;
      const chs: any = (ctx.meta as Meta).CHAPTERS || {};
      const ns = chc === 'all' ? Object.keys(chs).filter(n => { const cj: any = chs[n]; return cj.sub === st; }) : [String(chc)];
      const tset = new Set<string>();
      ns.forEach(n => ((chs[n] as any).topics || []).forEach((k: string) => tset.add(k)));
      const pool = ALL.filter((q: any) => tset.has(q.tp) && (q.t === 'm' || q.t === 't'));
      if (pool.length < 3) { toast(tr('Not enough questions in this module · الأسئلة مش كفاية', 'الأسئلة مش كفاية'), 3000); (el as HTMLButtonElement).disabled = false; return; }
      const inbox = await DB.get('/inbox/' + uid) || {};
      if (Object.values(inbox).some((n: any) => n.type === 'challenge' && n.from === S.uid)) { toast('<div>' + tr('You already challenged', 'انت متحدي') + ' ' + esc(name) + '. ' + tr('Wait for the answer.', 'استنى الرد.') + '</div>', 3500); (el as HTMLButtonElement).disabled = false; return; }
      const qids = shuffle(pool).slice(0, 10).map((q: any) => q.id);
      const subjMeta: any = (ctx.meta as Meta).SUBJECTS || {};
      const lbl = ((subjMeta as any)[st] ? (subjMeta as any)[st].ar : st) + ' · ' + (chc === 'all' ? tr('كل الشباتر', 'كل الشباتر') : tr('الشابتر ', 'الشابتر ') + (ns.indexOf(String(chc)) + 1));
      let code: any, tries = 0;
      do { code = genCode(); tries++; } while (tries < 8 && await DB.get('/rooms/' + code));
      await DB.put('/rooms/' + code, {
        host: S.uid, status: 'lobby', created: { '.sv': 'timestamp' }, ch: { to: uid, toName: name },
        cfg: { timer: 30, cap: 2, n: qids.length, topics: [...new Set(pool.map((q: any) => q.tp))], types: ['m', 't'], ar: CHP.ar, lbl },
        qids,
        players: { [S.uid]: { name: S.name || 'Host', seen: { '.sv': 'timestamp' }, j: { '.sv': 'timestamp' }, pts: 0, ans: 0, cor: 0 } },
      });
      await DB.put('/inbox/' + uid + '/c' + Date.now().toString(36), { type: 'challenge', from: S.uid, fromName: S.name || 'Player', code, lbl, ar: CHP.ar, ts: Date.now() });
      c.modal(null); CHP = null;
      ctx.go('arena', { join: code, host: true });
      toast('<div>⚔ ' + tr('Challenge sent to', 'التحدي اتبعت لـ') + ' ' + esc(name) + '. ' + tr('Wait in the lobby.', 'استنى في الغرفة.') + '</div>', 4000);
    } catch (e) { toast('<div>' + tr('Could not send the challenge.', 'مشكلة في إرسال التحدي.') + '</div>', 3000); (el as HTMLButtonElement).disabled = false; }
  };
  ACTREG.chacc = async function (el: HTMLElement, c: any) {
    c = c || ctx;
    const n = NOTES.find(x => x.id === el.getAttribute('data-id')); if (!n) return;
    try {
      const r = await DB.get('/rooms/' + n.code);
      await DB.req('DELETE', '/inbox/' + S.uid + '/' + n.id);
      NOTES = NOTES.filter(x => x.id !== n.id); emit();
      if (!r || r.status !== 'lobby') { c.modal(null); toast('<div>' + tr('This challenge expired · التحدي انتهى', 'التحدي انتهى') + '</div>', 3000); return; }
      await DB.put('/rooms/' + n.code + '/players/' + S.uid, { name: S.name || 'Player', seen: { '.sv': 'timestamp' }, j: { '.sv': 'timestamp' }, pts: 0, ans: 0, cor: 0 });
      await DB.put('/inbox/' + n.from + '/a' + Date.now().toString(36), { type: 'accepted', from: S.uid, fromName: S.name || 'Player', ts: Date.now() });
      c.modal(null); ctx.go('arena', { join: n.code, host: false });
    } catch (e) { toast('<div>' + tr('Connection error', 'مشكلة في الاتصال') + '</div>', 2500); }
  };
  ACTREG.chdec = async function (el: HTMLElement, c: any) {
    c = c || ctx;
    const n = NOTES.find(x => x.id === el.getAttribute('data-id')); if (!n) return;
    if (!confirm(tr('Declining costs you 10 points. Decline anyway? · الرفض بيخصم 10 نقاط. متأكد؟', 'الرفض بيخصم 10 نقاط. متأكد؟'))) return;
    try {
      S.pts = Math.max(0, (S.pts || 0) - 10); if ((S as any).week) (S as any).week.p = Math.max(0, ((S as any).week.p || 0) - 10); save(); emit();
      await DB.req('DELETE', '/inbox/' + S.uid + '/' + n.id);
      NOTES = NOTES.filter(x => x.id !== n.id);
      await DB.req('DELETE', '/rooms/' + n.code).catch(() => { });
      await DB.put('/inbox/' + n.from + '/d' + Date.now().toString(36), { type: 'declined', from: S.uid, fromName: S.name || 'Player', ts: Date.now() });
      await syncNow(); c.modal(null); emit();
      toast('<div>' + tr('You declined and lost 10 pts · اتخصم منك 10 نقاط', 'اتخصم منك 10 نقاط') + '</div>', 3500);
    } catch (e) { toast('<div>' + tr('Connection error', 'مشكلة في الاتصال') + '</div>', 2500); }
  };
  ACTREG.chdel = async function (el: HTMLElement) {
    const n = NOTES.find(x => x.id === el.getAttribute('data-id')); if (!n) return;
    try { await DB.req('DELETE', '/inbox/' + S.uid + '/' + n.id); } catch (e) { }
    NOTES = NOTES.filter(x => x.id !== n.id); emit();
  };
  ACTREG.__chpChange = function (el: HTMLSelectElement) {
    if (!CHP) return;
    if (el.getAttribute('data-chp') === 'sub') { CHP.sub = el.value; CHP.ch = 'all'; } else CHP.ch = el.value;
    chpModal(ctx);
  };

  function chpModal(c: any) {
    if (!CHP) return;
    const meta = ctx.meta as Meta;
    const subjMeta: any = meta.SUBJECTS || {};
    const chs: any = meta.CHAPTERS || {};
    const mySubs = subjectsFor();
    const list = mySubs.length ? mySubs : Object.keys(subjMeta);
    const chNs = Object.keys(chs).filter(n => chs[n].sub === CHP.sub);
    const pool = (() => {
      try {
        const ALL = _ALLC || [];
        const ns = CHP.ch === 'all' ? chNs : [String(CHP.ch)];
        const tset = new Set<string>();
        ns.forEach(n => ((chs[n] || {}).topics || []).forEach((k: string) => tset.add(k)));
        return ALL.filter((q: any) => tset.has(q.tp) && (q.t === 'm' || q.t === 't')).length;
      } catch (e) { return 0; }
    })();
    const html = '<div class="card"><h2>⚔ ' + tr('Challenge', 'تحدي') + ' ' + esc(CHP.name) + '</h2><div class="sub">' + tr('Pick the subject and module · اختار المادة والموديول', 'اختار المادة والموديول') + '</div>' +
      '<div class="mt2"><label class="sub">🎓 ' + tr('Subject · المادة', 'المادة') + '</label><select data-chp="sub">' + list.map((s2: string) => '<option value="' + s2 + '"' + (CHP.sub === s2 ? ' selected' : '') + '>' + ((subjMeta[s2] || {}).en || s2) + ' — ' + ((subjMeta[s2] || {}).ar || '') + '</option>').join('') + '</select></div>' +
      '<div class="mt"><label class="sub">📚 ' + tr('Module · الموديول', 'الموديول') + '</label><select data-chp="ch"><option value="all"' + (CHP.ch === 'all' ? ' selected' : '') + '>' + tr('All chapters · كل الشباتر', 'كل الشباتر') + '</option>' + chNs.map(n => '<option value="' + n + '"' + (String(CHP.ch) === String(n) ? ' selected' : '') + '>' + esc(chLabel(meta, n)) + '</option>').join('') + '</select></div>' +
      '<div class="row sb mt2"><div><b>' + tr('Arabic translation · الترجمة العربية', 'الترجمة العربية') + '</b><div class="sub">' + tr('Show Arabic under each question · إظهار العربي', 'إظهار العربي') + '</div></div><button class="toggle' + (CHP.ar ? ' on' : '') + '" data-act="chpar" aria-label="Arabic"></button></div>' +
      '<div class="sub mt">' + pool + ' ' + tr('questions available · declining costs them 10 pts · لو رفض هيتخصم منه 10 نقاط', 'سؤال متاح · لو رفض هيتخصم منه 10 نقاط') + '</div>' +
      '<div class="row mt2"><button class="btn" data-act="chpgo" data-u="' + CHP.uid + '" data-n="' + esc(CHP.name) + '">' + tr('Send challenge · ابعت التحدي', 'ابعت التحدي') + '</button><button class="btn ghost" data-act="chpx">' + tr('Cancel · إلغاء', 'إلغاء') + '</button></div></div>';
    c.modal(mwrap(c, html));
  }
}
