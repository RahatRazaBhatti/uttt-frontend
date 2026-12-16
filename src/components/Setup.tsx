import { useState } from 'react';
import type { Difficulty, GameMode } from '@uttt/engine';
import { CLASSIC_O, CLASSIC_X, MarkView, computerMark, sameMark, type Mark } from '../marks';
import { MarkPicker } from './MarkPicker';

export interface GameConfig { mode: GameMode; difficulty: Difficulty; names: [string, string]; marks: [Mark, Mark] }
export const defaultConfig: GameConfig = { mode: 'VS_AI', difficulty: 'MEDIUM', names: ['', ''], marks: [CLASSIC_X, CLASSIC_O] };

export function Setup({ initial, busy, onStart, onBack }: { initial: GameConfig; busy: boolean; onStart: (c: GameConfig) => void; onBack: () => void }) {
  const [c, setC] = useState(initial); const [err, setErr] = useState('');
  const set = (p: Partial<GameConfig>) => { setErr(''); setC({ ...c, ...p }); };
  const setName = (i: 0 | 1, v: string) => { const n = [...c.names] as [string, string]; n[i] = v; set({ names: n }); };
  const setMark = (i: 0 | 1, m: Mark) => { const n = [...c.marks] as [Mark, Mark]; n[i] = m; set({ marks: n }); };
  const pvc = c.mode === 'VS_AI';
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const a = c.names[0].trim(), b = c.names[1].trim();
    if (!a || (!pvc && !b)) return setErr('Please enter a name.');
    if (!pvc && a.toLowerCase() === b.toLowerCase()) return setErr('Please use two different names.');
    if (!pvc && sameMark(c.marks[0], c.marks[1])) return setErr('Each player needs a different mark.');
    onStart({ ...c, names: [a.slice(0, 20), pvc ? 'Computer' : b.slice(0, 20)], marks: [c.marks[0], pvc ? computerMark(c.marks[0]) : c.marks[1]] });
  };
  const mode = (m: GameMode, label: string) => <button type="button" className={c.mode === m ? 'on' : ''} aria-pressed={c.mode === m} onClick={() => set({ mode: m })}>{label}</button>;
  return (
    <form className="sheet setup" onSubmit={submit}>
      <div className="sheet-head"><h1>Set up your game</h1><button type="button" className="link" onClick={onBack}>Back</button></div>
      <div className="seg" role="group" aria-label="Opponent">{mode('VS_AI', 'Play with computer')}{mode('TWO_PLAYER', 'Play with a friend')}</div>
      {pvc && <div className="seg" role="group" aria-label="Difficulty">
        {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((d) => <button key={d} type="button" className={c.difficulty === d ? 'on' : ''} aria-pressed={c.difficulty === d} onClick={() => set({ difficulty: d })}>{d[0] + d.slice(1).toLowerCase()}</button>)}
      </div>}
      <div className="players">
        {([0, 1] as const).filter((i) => i === 0 || !pvc).map((i) => (
          <fieldset key={i} className="player-set">
            <legend className="vh">Player {i + 1}</legend>
            <div className="name-row">
              <span className="current-mark"><MarkView mark={c.marks[i]} seat={i === 0 ? 'X' : 'O'} /></span>
              <input aria-label={`Player ${i + 1} name`} placeholder={pvc ? 'Your name' : `Player ${i + 1} name`} maxLength={20} value={c.names[i]} onChange={(e) => setName(i, e.target.value)} />
            </div>
            <MarkPicker who={`player ${i + 1}`} value={c.marks[i]} taken={pvc ? null : c.marks[i === 0 ? 1 : 0]} onChange={(m) => setMark(i, m)} />
          </fieldset>
        ))}
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Starting…' : 'Start game'}</button>
    </form>
  );
}
