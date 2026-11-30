'use client';
// Modal delegation shim: wraps HTML-string modals so data-act / data-go / data-chp
// clicks inside the App modal reach the same ACT registry as the views.
import React from 'react';
import { translateHtml } from '@/lib/i18n';

export const ACTREG: Record<string, any> = {};
let currentBump: () => void = () => {};
export function setCurrentBump(f: () => void) { currentBump = f; }

export function ModalNode({ ctx, html }: { ctx: any; html: string }) {
  function onClick(e: React.MouseEvent) {
    const t = e.target as HTMLElement;
    const sv = t.closest && (t.closest('[data-rf-save]') as HTMLElement | null);
    if (sv) { if (ACTREG.__rfsave) ACTREG.__rfsave(sv.getAttribute('data-rf-save')); return; }
    const av = t.closest && (t.closest('[data-act]') as HTMLElement | null);
    if (av) { const fn = ACTREG[av.getAttribute('data-act')!]; if (fn) fn(av, ctx, currentBump); return; }
    const gv = t.closest && (t.closest('[data-go]') as HTMLElement | null);
    if (gv) ctx.go(gv.getAttribute('data-go'), gv.getAttribute('data-arg') || undefined);
  }
  function onChange(e: React.ChangeEvent) {
    const t = e.target as HTMLElement;
    const chp = t.closest && (t.closest('[data-chp]') as HTMLElement | null);
    if (chp && ACTREG.__chpChange) ACTREG.__chpChange(chp);
  }
  return <div onClick={onClick} onChange={onChange} dangerouslySetInnerHTML={{ __html: translateHtml(html,ctx.meta) }} />;
}
export function mwrap(ctx: any, html: string) {
  const gate = html.includes('gate-page');
  const auth = html.includes('auth-panel');
  return { node: <ModalNode ctx={ctx} html={html} />, gate, auth };
}
