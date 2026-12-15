import { useEffect, useRef, useState } from 'react';
import { isMuted, onMuteChange, setMuted, sfx } from './sound';

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const PASTELS = ['#99B4AA', '#E1B8A2', '#CF7D65', '#ABA66F', '#F2DEC7', '#B9CFC6', '#E8C4AF', '#6B6D43'];

/** Slowly floating shapes behind every screen. Decorative only. */
export function Backdrop() {
  const shapes = ['x', 'o', 'star', 'heart', 'x', 'o', 'dot', 'star', 'o', 'x', 'heart', 'dot', 'star', 'o'];
  return (
    <div className="backdrop" aria-hidden="true">
      {shapes.map((s, i) => (
        <span key={i} className={`float f${i} shape-${s}`} style={{ '--c': PASTELS[i % PASTELS.length] } as React.CSSProperties}>
          <svg viewBox="0 0 40 40">
            {s === 'x' && <path d="M10 10l20 20M30 10L10 30" />}
            {s === 'o' && <circle cx="20" cy="20" r="11" />}
            {s === 'star' && <path className="fill" d="M20 4l4.6 10 10.9 1.2-8.1 7.4 2.3 10.7L20 27.8l-9.7 5.5 2.3-10.7-8.1-7.4L15.4 14z" />}
            {s === 'heart' && <path className="fill" d="M20 34C7 25 4 19 6 13c2-6 10-7 14-1 4-6 12-5 14 1 2 6-1 12-14 21z" />}
            {s === 'dot' && <circle className="fill" cx="20" cy="20" r="9" />}
          </svg>
        </span>
      ))}
    </div>
  );
}

/** Round button in the corner to switch sound on or off. */
export function SoundToggle() {
  const [m, setM] = useState(isMuted());
  useEffect(() => onMuteChange(setM), []);
  return (
    <button type="button" className="sound-toggle" aria-pressed={!m} aria-label={m ? 'Turn sound on' : 'Turn sound off'} title={m ? 'Sound off' : 'Sound on'}
      onClick={() => { setMuted(!m); if (m) setTimeout(() => sfx.tap(), 0); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="fill" d="M4 9h4l5-4v14l-5-4H4z" />
        {m ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />}
      </svg>
    </button>
  );
}

let fire: (() => void) | null = null;
/** Bursts confetti from the bottom corners of the screen. */
export const celebrate = () => fire?.();

export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    fire = () => {
      const c = ref.current; if (!c || reduced()) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.width = innerWidth * dpr; c.height = innerHeight * dpr;
      const g = c.getContext('2d')!; g.scale(dpr, dpr);
      const parts = Array.from({ length: 170 }, (_, i) => {
        const left = i % 2 === 0;
        return { x: left ? -10 : innerWidth + 10, y: innerHeight * 0.85, vx: (left ? 1 : -1) * (4 + Math.random() * 10), vy: -(11 + Math.random() * 11),
          r: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, col: PASTELS[i % PASTELS.length]!, round: Math.random() < 0.35 };
      });
      const t0 = performance.now(); cancelAnimationFrame(raf);
      const step = (t: number) => {
        g.clearRect(0, 0, innerWidth, innerHeight);
        const age = (t - t0) / 1000;
        for (const p of parts) {
          p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
          g.save(); g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 2.2)); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col;
          if (p.round) { g.beginPath(); g.arc(0, 0, p.r * 0.7, 0, 7); g.fill(); } else g.fillRect(-p.r, -p.r / 2.4, p.r * 2, p.r / 1.2);
          g.restore();
        }
        if (age < 3.3) raf = requestAnimationFrame(step); else g.clearRect(0, 0, innerWidth, innerHeight);
      };
      raf = requestAnimationFrame(step);
    };
    return () => { fire = null; cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
