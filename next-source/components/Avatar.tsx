'use client';
import React, { useEffect, useState } from 'react';
import { hue, DB, S } from '@/lib/store';

const AMC: Record<string, string> = {};
const AMP: Record<string, boolean> = {};
export function isVidUrl(u: any) { const s = String(u || ''); return /^data:video\//.test(s) || (/^https?:/i.test(s) && /\.(mp4|webm)(\?|$)/i.test(s)); }

export function Avatar({ name, cls, on, img, avm }: { name: string; cls?: string; on?: boolean; img?: string; avm?: string | null }) {
  const [media, setMedia] = useState<string>(avm ? AMC[avm] || '' : '');
  useEffect(() => {
    if (!avm || avm in AMC || AMP[avm]) { if (avm && AMC[avm]) setMedia(AMC[avm]); return; }
    AMP[avm] = true;
    DB.get('/pimg/' + avm + '/avatarM').then((v) => { AMC[avm] = typeof v === 'string' ? v : ''; setMedia(AMC[avm]); }).catch(() => { AMC[avm] = ''; });
  }, [avm]);
  const n = String(name || '?').trim();
  const ini = (Array.from(n.split(/\s+/).map((w) => Array.from(w)[0] || '').join('')).slice(0, 2).join('') || '?').toUpperCase();
  const h = hue(n);
  const src = (avm && media) || img || '';
  return (
    <span className={'av ' + (cls || '')} style={{ background: 'linear-gradient(135deg,hsl(' + h + ' 70% 55%),hsl(' + ((h + 45) % 360) + ' 70% 42%))' }}>
      <span className="avw">
        {src ? (isVidUrl(src) ? <video className="avi" src={src} autoPlay muted loop playsInline /> : <img className="avi" src={src} alt="" />) : ini}
      </span>
      {on === undefined ? null : <span className={'on' + (on ? '' : ' off')}></span>}
    </span>
  );
}
