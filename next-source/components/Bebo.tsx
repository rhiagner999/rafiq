'use client';
// Bebo AI view: mounts the original Bebo panel into the Next app and bridges it to the app shell.
import React, { useEffect, useRef, useState } from 'react';
import { BEBO_HTML, BEBO_JS, ORB_JS } from '../lib/bebo-src';
import { FAB_JS, ACTS_JS } from '../lib/bebo-extra';
import { S, save, toast, tr, L, DB } from '../lib/store';
import { getAuthInstance } from '../lib/fbauth';
import { createRoot } from 'react-dom/client';
import BeboDaily from './BeboDaily';
import { RF } from '../lib/features';

let BEBO_BOOTED = false;

export function bootBebo(ctx: any) {
    const w = window as any;
    // bridge used by the original Bebo scripts
    w.__rfq = {
      toast,
      go: (v: string, a?: any) => ctx.go(v, a),
      S,
      save: () => save(),
      applyTheme: () => { try { document.documentElement.dataset.theme = S.theme || 'auto'; } catch (e) { } },
      L,
      cur: () => (window as any).__rfctx?.cur || {v:'dashboard'},
      subName: (s: string) => { try { return RF.subName(ctx.meta, s); } catch (e) { return s; } },
      chName: (tp: string) => { try { return RF.chName(ctx.meta, tp); } catch (e) { return tp; } },
      openQ: (id:string) => {ctx.go('study',{q:id});return true;},
      openSearch: async (term:string) => {const m=await import('@/lib/features');const results=await m.doSearch(term);if(results.length){ctx.go('study',{q:results[0].q.id});return true;}return false;},
    };
    // minimal firebase auth shim for legacy bebo code (uses the real auth handle exposed by lib/fbauth)
    if (!w.firebase) {
      w.firebase = {
        auth: () => ({
          get currentUser() { const a: any = w.__fbauth; return a && a.currentUser ? a.currentUser : null; },
          onAuthStateChanged: (cb: any) => { try { const a: any = w.__fbauth; cb(a && a.currentUser ? a.currentUser : null); } catch (e) { } return () => { }; },
        }),
      };
    }
    w.__bbPageOut = function () {
      const p = document.getElementById('bebo-panel');
      if (p && p.parentNode && (p.parentNode as any).id === 'bb-page') document.body.appendChild(p);
      document.body.classList.remove('bb-pg');
      try { w.__bebo && w.__bebo.close(); } catch (e) { }
    };
    if (!BEBO_BOOTED) {
      BEBO_BOOTED = true;
      const tmp = document.createElement('div'); tmp.innerHTML = BEBO_HTML;
      while (tmp.firstChild) document.body.appendChild(tmp.firstChild);
      try { new Function(ORB_JS)(); } catch (e) { }
      try { new Function(BEBO_JS)(); } catch (e) { console.warn('bebo boot', e); }
      try { new Function(FAB_JS)(); } catch (e) { }
      try { new Function(ACTS_JS)(); } catch (e) { }
    }
}

export default function BeboView({ ctx }: { ctx: any }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current; if (!host) return;
    const w = window as any;
    bootBebo(ctx);
    const panel = document.getElementById('bebo-panel');
    if (!panel || !w.__bebo) {
      host.innerHTML = '<div class="card" style="margin:20px">' + tr('Bebo is loading, try again in a moment.', 'بيبو بيحمّل، جرّب تاني بعد لحظة.') + '</div>';
      return;
    }
    document.body.classList.add('bb-pg');
    host.appendChild(panel);
    let droot: any = null;
    try {
      const slot = document.createElement('div');
      slot.id = 'bb-day-slot';
      const top = panel.querySelector('.bb-top');
      if (top && top.parentNode) top.parentNode.insertBefore(slot, top.nextSibling);
      else panel.insertBefore(slot, panel.firstChild);
      droot = createRoot(slot);
      droot.render(<BeboDaily />);
    } catch (e) { console.warn('bebo daily', e); }
    ctx.addLeave(() => { w.__bbPageOut(); });
    try { w.__bebo.open(); } catch (e) { console.warn('bebo open', e); }
    return () => { try { w.__bbPageOut(); } catch (e) { } try { droot && droot.unmount(); } catch (e) { } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div id="bb-page" ref={ref} className="slide-in" />;
}
