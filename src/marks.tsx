import type { Player } from '@uttt/engine';

export type Mark =
  | { kind: 'text'; value: 'X' | 'O' }
  | { kind: 'emoji'; value: string }
  | { kind: 'sticker'; value: string }
  | { kind: 'image'; value: string; label: string }; // data URL; stays in browser memory
export type SharedMark = { kind: 'text' | 'emoji' | 'sticker'; value: string };

/** Original artwork made for this project. */
export const STICKERS: Record<string, { label: string; art: string }> = {
  mango: { label: 'Mango', art: `<path d="M18 40c0-16 12-29 27-27 8 1 10 11 7 21-4 13-16 22-26 19-5-2-8-7-8-13z" fill="#FFB020"/><path d="M45 13c-1-4 2-8 7-9-1 5-3 8-7 9z" fill="#2E9E5B"/><path d="M27 42c-3-3-3-9 1-14" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>` },
  rocket: { label: 'Rocket', art: `<path d="M32 5c10 9 13 21 10 36H22C19 26 22 14 32 5z" fill="#F4F4FF" stroke="#1B1464" stroke-width="3"/><circle cx="32" cy="24" r="6" fill="#2B8CFF" stroke="#1B1464" stroke-width="3"/><path d="M22 34l-9 12 11-2zM42 34l9 12-11-2z" fill="#E5175F"/><path d="M26 44h12l-6 15z" fill="#FF8A1F"/>` },
  cactus: { label: 'Cactus', art: `<rect x="25" y="8" width="14" height="46" rx="7" fill="#2E9E5B"/><path d="M25 36H16a6 6 0 0 1-6-6v-8h7v7h8zM39 30h9a6 6 0 0 0 6-6v-8h-7v7h-8z" fill="#2E9E5B"/><circle cx="29" cy="22" r="2" fill="#1B1464"/><circle cx="36" cy="22" r="2" fill="#1B1464"/><path d="M29 29q3 3 7 0" stroke="#1B1464" stroke-width="2" fill="none" stroke-linecap="round"/>` },
  donut: { label: 'Donut', art: `<circle cx="32" cy="32" r="26" fill="#D98A4B"/><path d="M8 30a24 24 0 0 1 48 0c-3 7-6 2-10 7s-7 3-10-1-8 6-12 2-7 2-10-1-4-2-6-7z" fill="#FF5C9A"/><circle cx="32" cy="29" r="9" fill="#fff"/><path d="M18 18l4 3M44 15l-2 5M50 30l-5 1M14 32l5-2" stroke="#FFE066" stroke-width="3" stroke-linecap="round"/>` },
  ghost: { label: 'Ghost', art: `<path d="M12 56V28a20 20 0 0 1 40 0v28l-7-6-6 6-7-6-7 6-6-6z" fill="#E9E4FF" stroke="#1B1464" stroke-width="3" stroke-linejoin="round"/><circle cx="25" cy="27" r="4" fill="#1B1464"/><circle cx="39" cy="27" r="4" fill="#1B1464"/>` },
  bolt: { label: 'Lightning', art: `<path d="M37 4L12 36h15l-5 24 30-36H36z" fill="#FFD21F" stroke="#1B1464" stroke-width="3" stroke-linejoin="round"/>` },
  planet: { label: 'Planet', art: `<circle cx="32" cy="32" r="17" fill="#8A5CFF"/><ellipse cx="32" cy="32" rx="29" ry="9" transform="rotate(-20 32 32)" fill="none" stroke="#FFB020" stroke-width="5"/><path d="M19 22a17 17 0 0 1 26 0" fill="#8A5CFF"/>` },
  chai: { label: 'Cup of chai', art: `<path d="M12 24h34v16a16 16 0 0 1-16 16h-2a16 16 0 0 1-16-16z" fill="#fff" stroke="#1B1464" stroke-width="3"/><path d="M15 27h28v6H15z" fill="#B9733A"/><path d="M46 29h4a7 7 0 0 1 0 14h-6" fill="none" stroke="#1B1464" stroke-width="3"/><path d="M24 7c-3 4 3 6 0 11M34 7c-3 4 3 6 0 11" stroke="#7A7A9E" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  robot: { label: 'Robot', art: `<rect x="12" y="20" width="40" height="32" rx="8" fill="#5CC8FF" stroke="#1B1464" stroke-width="3"/><path d="M32 20V10" stroke="#1B1464" stroke-width="3"/><circle cx="32" cy="8" r="4" fill="#E5175F"/><circle cx="24" cy="34" r="5" fill="#fff"/><circle cx="40" cy="34" r="5" fill="#fff"/><path d="M24 45h16" stroke="#1B1464" stroke-width="3" stroke-linecap="round"/>` },
  heart: { label: 'Heart', art: `<path d="M32 56C10 40 6 30 8 21c3-12 18-13 24-3 6-10 21-9 24 3 2 9-2 19-24 35z" fill="#FF3B6B" stroke="#1B1464" stroke-width="3" stroke-linejoin="round"/>` },
  sun: { label: 'Sun', art: `<g stroke="#FF8A1F" stroke-width="5" stroke-linecap="round"><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6"/></g><circle cx="32" cy="32" r="15" fill="#FFD21F"/>` },
  crown: { label: 'Crown', art: `<path d="M8 50L5 18l15 12L32 9l12 21 15-12-3 32z" fill="#FFC933" stroke="#1B1464" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="38" r="4" fill="#E5175F"/>` },
};

export const EMOJI = ['😎','🤩','🥳','😈','👻','👽','🤖','💩','🐱','🐶','🦊','🐼','🦁','🐸','🦄','🐝','🌸','🌵','🍕','🍉','🥭','🍩','☕','⚽','🏏','🎮','🎲','🚀','⭐','🔥','💎','❤️'];

export const CLASSIC_X: Mark = { kind: 'text', value: 'X' };
export const CLASSIC_O: Mark = { kind: 'text', value: 'O' };

export const sameMark = (a: Mark, b: Mark) => a.kind === b.kind && a.value === b.value;

/** Returns the single emoji in a typed string, or null when there isn't exactly one. */
export function singleEmoji(input: string): string | null {
  const t = input.trim();
  if (!t) return null;
  const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)];
  if (parts.length !== 1) return null;
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(t) ? t : null;
}

export const markLabel = (m: Mark) => m.kind === 'sticker' ? STICKERS[m.value]?.label ?? 'Sticker' : m.kind === 'image' ? m.label : m.value;

export function toShared(m: Mark, symbol: Player): SharedMark { return m.kind === 'image' ? { kind: 'text', value: symbol } : m; }

export function fromShared(m: SharedMark, symbol: Player): Mark {
  if (m.kind === 'sticker' && STICKERS[m.value]) return { kind: 'sticker', value: m.value };
  if (m.kind === 'emoji' && singleEmoji(m.value)) return { kind: 'emoji', value: m.value };
  return { kind: 'text', value: m.kind === 'text' && (m.value === 'X' || m.value === 'O') ? m.value : symbol };
}

/** A computer mark that never matches the human's. */
export const computerMark = (human: Mark): Mark => sameMark(human, { kind: 'sticker', value: 'robot' }) ? { kind: 'sticker', value: 'ghost' } : { kind: 'sticker', value: 'robot' };

/** Shrinks an upload to a small square so it stays light. Nothing is uploaded anywhere. */
export function fileToMark(file: File): Promise<Mark> {
  return new Promise((ok, no) => {
    if (!file.type.startsWith('image/')) return no(new Error('Choose an image file.'));
    if (file.size > 8 * 1024 * 1024) return no(new Error('Choose an image under 8 MB.'));
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const S = 128; const c = document.createElement('canvas'); c.width = c.height = S;
      const side = Math.min(img.width, img.height); const ctx = c.getContext('2d')!;
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
      URL.revokeObjectURL(url);
      ok({ kind: 'image', value: c.toDataURL('image/webp', 0.85), label: 'Your picture' });
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('That image could not be opened. Try another file.')); };
    img.src = url;
  });
}

export function MarkView({ mark, seat }: { mark: Mark; seat: Player | 'plain' }) {
  const cls = `mk mk-${seat}`;
  if (mark.kind === 'text') return <span className={`${cls} mk-text`} aria-hidden="true">
    <svg viewBox="0 0 64 64">{mark.value === 'X' ? <path d="M15 15l34 34M49 15L15 49" /> : <circle cx="32" cy="32" r="20" />}</svg></span>;
  if (mark.kind === 'emoji') return <span className={`${cls} mk-emoji`} aria-hidden="true"><span>{mark.value}</span></span>;
  if (mark.kind === 'image') return <span className={`${cls} mk-image`} aria-hidden="true"><img src={mark.value} alt="" /></span>;
  return <span className={`${cls} mk-sticker`} aria-hidden="true"><svg viewBox="0 0 64 64" dangerouslySetInnerHTML={{ __html: STICKERS[mark.value]?.art ?? '' }} /></span>;
}
