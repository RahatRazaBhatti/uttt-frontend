import { useEffect, useRef, useState } from 'react';
import { GameSession, chooseMove, type Difficulty, type Player } from '@uttt/engine';
import { Board } from './Board';
import { MarkView } from '../marks';
import { sfx } from '../sound';
import { celebrate } from '../effects';
import type { Mark } from '../marks';

const M: Record<Player, Mark> = { X: { kind: 'sticker', value: 'rocket' }, O: { kind: 'sticker', value: 'mango' } };
const LVL: Difficulty[] = ['EASY', 'MEDIUM', 'HARD']; const cap = (d: string) => d[0] + d.slice(1).toLowerCase();

export function Demo({ onExit }: { onExit: () => void }) {
  const [xL, setX] = useState<Difficulty>('HARD'); const [oL, setO] = useState<Difficulty>('MEDIUM'); const [run, setRun] = useState(0);
  const g = useRef(new GameSession('demo', { mode: 'TWO_PLAYER' })); const [v, setV] = useState(g.current.view());
  useEffect(() => { g.current = new GameSession('demo', { mode: 'TWO_PLAYER' }); setV(g.current.view()); }, [run, xL, oL]);
  useEffect(() => {
    if (v.status !== 'IN_PROGRESS') return;
    const t = setTimeout(() => {
      const s = g.current.state; const m = chooseMove(s, s.currentPlayer === 'X' ? xL : oL);
      const who = s.currentPlayer; g.current.move({ player: who, ...m, moveNumber: s.moveNumber }); setV(g.current.view());
      const st = g.current.state.status; if (st === 'DRAW') sfx.draw(); else if (st !== 'IN_PROGRESS') { sfx.win(); celebrate(); } else sfx.place(who === 'O');
    }, 550);
    return () => clearTimeout(t);
  }, [v, xL, oL]);
  const pick = (p: string, val: Difficulty, set: (d: Difficulty) => void) => <label className="field">{p}<select value={val} onChange={(e) => set(e.target.value as Difficulty)}>{LVL.map((d) => <option key={d} value={d}>{cap(d)}</option>)}</select></label>;
  return (
    <main className="game">
      <section className="board-wrap"><Board state={v} marks={M} playable={() => false} locked /></section>
      <aside className="panel">
        <h1 className="result-small">Computer vs computer</h1>
        <div className="row">{pick('Rocket', xL, setX)}{pick('Mango', oL, setO)}</div>
        <p className="turn" role="status"><span className="tiny-mark"><MarkView mark={M[v.winner ?? v.currentPlayer]} seat={v.winner ?? v.currentPlayer} /></span>
          {v.status === 'IN_PROGRESS' ? `Move ${v.moveNumber + 1}` : v.status === 'DRAW' ? "It's a draw" : `${v.winner === 'X' ? 'Rocket' : 'Mango'} wins`}</p>
        <div className="row"><button className="btn primary" onClick={() => setRun(run + 1)}>Restart</button><button className="btn" onClick={onExit}>Exit</button></div>
      </aside>
    </main>
  );
}
