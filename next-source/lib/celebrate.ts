// Confetti for a real, once-a-day event: the moment today's challenge result is recorded.
'use client';
let busy = false;
export function celebrate(colors?: string[]) {
  if (typeof document === 'undefined' || busy) return;
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  busy = true;
  const cs = colors && colors.length ? colors : ['#2f6bff', '#7cc4ff', '#1f56e0', '#8fd0ff', '#ffffff', '#fbbf24'];
  const box = document.createElement('div');
  box.id = 'bb-confetti';
  for (let i = 0; i < 44; i++) {
    const p = document.createElement('i');
    p.style.left = ((i * 37) % 100) + '%';
    p.style.background = cs[i % cs.length];
    p.style.animationDelay = (-((i * 173) % 2400) / 1000) + 's';
    p.style.animationDuration = (1.8 + ((i * 7) % 10) / 10) + 's';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => { try { box.remove(); } catch (e) {} busy = false; }, 3200);
}
