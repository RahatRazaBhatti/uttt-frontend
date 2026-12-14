// Sound effects made with the Web Audio API, so there are no audio files to download.
type Note = [freq: number, at: number, len: number, type?: OscillatorType, vol?: number];

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
let muted = (() => { try { return localStorage.getItem('uttt-muted') === '1'; } catch { return false; } })();
const listeners = new Set<(m: boolean) => void>();

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem('uttt-muted', m ? '1' : '0'); } catch { /* sound still toggles for this visit */ }
  listeners.forEach((f) => f(m));
  music.refresh();
}
export function onMuteChange(f: (m: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

function play(notes: Note[]) {
  if (muted || typeof window === 'undefined' || !('AudioContext' in window)) return;
  try {
    const ctx = audio(); if (!ctx) return;
    const now = ctx.currentTime + 0.01;
    for (const [freq, at, len, type = 'sine', vol = 0.18] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now + at);
      g.gain.setValueAtTime(0.0001, now + at);
      g.gain.exponentialRampToValueAtTime(vol, now + at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
      o.connect(g).connect(ctx.destination);
      o.start(now + at); o.stop(now + at + len + 0.05);
    }
  } catch { /* audio is optional */ }
}

function pop(freq: number) {
  if (muted) return;
  play([[freq, 0, 0.12, 'triangle', 0.22], [freq * 1.5, 0.02, 0.08, 'sine', 0.08]]);
}

export const sfx = {
  /** First and second player sound slightly different, so turns can be heard. */
  place: (second: boolean) => pop(second ? 523 : 659),
  computer: () => pop(440),
  invalid: () => play([[196, 0, 0.13, 'square', 0.06], [165, 0.1, 0.16, 'square', 0.06]]),
  subBoard: () => play([[659, 0, 0.12], [784, 0.08, 0.12], [1047, 0.16, 0.22]]),
  win: () => play([[523, 0, 0.16, 'triangle', 0.2], [659, 0.13, 0.16, 'triangle', 0.2], [784, 0.26, 0.16, 'triangle', 0.2], [1047, 0.39, 0.45, 'triangle', 0.22], [1319, 0.39, 0.45, 'sine', 0.08]]),
  lose: () => play([[523, 0, 0.22, 'triangle'], [466, 0.2, 0.22, 'triangle'], [392, 0.4, 0.5, 'triangle']]),
  draw: () => play([[587, 0, 0.2, 'triangle'], [587, 0.22, 0.3, 'triangle']]),
  hint: () => play([[1175, 0, 0.12, 'sine', 0.12], [1568, 0.09, 0.25, 'sine', 0.1]]),
  tap: () => play([[880, 0, 0.05, 'sine', 0.06]]),
  start: () => play([[392, 0, 0.1, 'triangle'], [523, 0.09, 0.1, 'triangle'], [659, 0.18, 0.18, 'triangle']]),
};

/* ---------- Relaxing background music, generated live ---------- */
// Slow, soft chords (Fmaj7, Am7, Dm9, Bbmaj7) with the odd gentle bell note and a soft echo.
const CHORDS = [[174.6, 220, 261.6, 329.6], [220, 261.6, 329.6, 392], [146.8, 220, 261.6, 329.6], [233.1, 293.7, 349.2, 440]];
const BELLS = [523.3, 587.3, 659.3, 784, 880, 1046.5];
const BAR = 8; // seconds per chord

let wanted = false, unlocked = false, playing = false;
let master: GainNode | null = null, timers: number[] = [], bar = 0;

function chord(c: AudioContext, out: AudioNode, at: number, notes: number[]) {
  for (const f of notes) for (const detune of [-4, 4]) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.05, at + 2.6);
    g.gain.linearRampToValueAtTime(0.035, at + BAR - 1);
    g.gain.linearRampToValueAtTime(0.0001, at + BAR + 2.5);
    o.connect(g).connect(out); o.start(at); o.stop(at + BAR + 2.6);
  }
}
function bell(c: AudioContext, out: AudioNode, at: number) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.value = BELLS[Math.floor(Math.random() * BELLS.length)]!;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.06, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 3.5);
  o.connect(g).connect(out); o.start(at); o.stop(at + 3.6);
}

function startMusic() {
  const c = audio(); if (!c || playing) return;
  playing = true;
  master = c.createGain(); master.gain.setValueAtTime(0.0001, c.currentTime); master.gain.linearRampToValueAtTime(0.55, c.currentTime + 3);
  const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1400;
  const echo = c.createDelay(); echo.delayTime.value = 0.45; const fb = c.createGain(); fb.gain.value = 0.35;
  soft.connect(master); soft.connect(echo); echo.connect(fb).connect(echo); echo.connect(master);
  master.connect(c.destination);
  const schedule = () => {
    const at = c.currentTime + 0.1;
    chord(c, soft, at, CHORDS[bar % CHORDS.length]!); bar++;
    for (let i = 0; i < 3; i++) if (Math.random() < 0.6) bell(c, soft, at + 1 + Math.random() * (BAR - 2));
  };
  schedule(); timers.push(window.setInterval(schedule, BAR * 1000));
}

function stopMusic() {
  if (!playing || !ctx || !master) return;
  playing = false; timers.forEach(clearInterval); timers = [];
  const m = master, t = ctx.currentTime; master = null;
  m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(m.gain.value, t); m.gain.linearRampToValueAtTime(0.0001, t + 1.2);
  setTimeout(() => m.disconnect(), 4000);
}

export const music = {
  /** Called by the app: music plays on menus and stops while a game is being played. */
  want(on: boolean) { wanted = on; music.refresh(); },
  refresh() { if (wanted && unlocked && !muted) startMusic(); else stopMusic(); },
};

// Browsers only allow sound after the first click or key press.
if (typeof window !== 'undefined') {
  const unlock = () => { unlocked = true; music.refresh(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
}
