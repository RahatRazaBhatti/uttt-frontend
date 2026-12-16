import { useRef, useState, type KeyboardEvent } from 'react';
import type { GameState, Move, Player } from '@uttt/engine';
import { MarkView, markLabel, type Mark } from '../marks';

export type Marks = Record<Player, Mark>;
interface Props {
  state: Pick<GameState, 'cells' | 'subBoards' | 'activeSubBoard' | 'status' | 'lastMove' | 'winningLine'>;
  marks: Marks;
  playable: (m: Move) => boolean;
  locked?: boolean;
  showHighlights?: boolean;
  onCell?: (m: Move) => void;
  hint?: Move | null;
  ghost?: Move | null;
}

// Small fixed tilt per cell: each mark looks hand-placed, and stays put across re-renders.
const tilt = (i: number) => ((i * 47) % 15) - 7;

export function Board({ state, marks, playable, locked, showHighlights = true, onCell, hint, ghost }: Props) {
  const [focus, setFocus] = useState(40);
  const root = useRef<HTMLDivElement>(null);
  const isActive = (sb: number) => showHighlights && state.status === 'IN_PROGRESS' && state.subBoards[sb] === 'OPEN' && (state.activeSubBoard === null || state.activeSubBoard === sb);

  const grid = (idx: number): [number, number] => { const sb = Math.floor(idx / 9), c = idx % 9; return [Math.floor(sb / 3) * 3 + Math.floor(c / 3), (sb % 3) * 3 + (c % 3)]; };
  const fromGrid = (r: number, c: number) => (Math.floor(r / 3) * 3 + Math.floor(c / 3)) * 9 + (r % 3) * 3 + (c % 3);
  const onKey = (e: KeyboardEvent, idx: number) => {
    const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const step = d[e.key]; if (!step) return;
    e.preventDefault();
    const [r, c] = grid(idx); const nr = r + step[0], nc = c + step[1];
    if (nr < 0 || nr > 8 || nc < 0 || nc > 8) return;
    const n = fromGrid(nr, nc); setFocus(n);
    root.current?.querySelector<HTMLButtonElement>(`[data-i="${n}"]`)?.focus();
  };

  return (
    <div className="board" ref={root} role="group" aria-label="Game board">
      {state.subBoards.map((st, sb) => {
        const won = st === 'WON_X' ? 'X' : st === 'WON_O' ? 'O' : null;
        const inLine = state.winningLine?.includes(sb);
        return (
          <div key={sb} className={`sub ${isActive(sb) ? 'sub-active' : ''} ${won ? `sub-won sub-${won}` : ''} ${st === 'DRAWN' ? 'sub-drawn' : ''} ${inLine ? 'sub-line' : ''}`} data-sub={sb}>
            {Array.from({ length: 9 }, (_, c) => {
              const i = sb * 9 + c; const v = state.cells[i] as Player | null;
              const m = { subBoard: sb, cell: c }; const can = !locked && playable(m);
              const last = state.lastMove?.subBoard === sb && state.lastMove?.cell === c;
              const isHint = hint?.subBoard === sb && hint?.cell === c; const isGhost = ghost?.subBoard === sb && ghost?.cell === c;
              const label = `Board ${sb + 1}, cell ${c + 1}, ${v ? markLabel(marks[v]) : 'empty'}${can ? ', playable' : ''}${last ? ', last move' : ''}`;
              return (
                <button key={c} type="button" data-i={i} className={`cell ${can ? 'can' : ''} ${last ? 'last' : ''} ${isHint ? 'hint' : ''} ${isGhost ? 'ghost' : ''} ${v ? `own-${v}` : ''}`}
                  aria-label={label} aria-disabled={!can} tabIndex={i === focus ? 0 : -1} onFocus={() => setFocus(i)} onKeyDown={(e) => onKey(e, i)} onClick={() => onCell?.(m)}>
                  {v && <span className="placed" style={{ rotate: `${tilt(i)}deg` }}><MarkView mark={marks[v]} seat={v} /></span>}
                </button>
              );
            })}
            {won && <div className="sub-cover" style={{ rotate: `${tilt(sb * 11 + 3)}deg` }}><MarkView mark={marks[won]} seat={won} /></div>}
            {st === 'DRAWN' && <div className="sub-cover drawn-label">Draw</div>}
          </div>
        );
      })}
    </div>
  );
}
