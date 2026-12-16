import { useState } from 'react';
import { initialState, type GameState, type Move, type Player } from '@uttt/engine';
import { Board } from './Board';
import { CLASSIC_O, CLASSIC_X } from '../marks';
import { sfx } from '../sound';

const put = (s: GameState, list: [number, number, Player][]) => { list.forEach(([b, c, p]) => { s.cells[b * 9 + c] = p; }); return s; };
function step(mut: (s: GameState) => void): GameState { const s = initialState('X'); mut(s); return s; }

interface Step { title: string; text: string; state: GameState; target?: Move }
const STEPS: Step[] = [
  { title: 'Nine small boards make one big board', text: 'Win small boards to claim squares on the big board.', state: step(() => {}) },
  { title: 'Tap the glowing cell', text: 'On the first move you can play anywhere. Try the top-right cell of the middle board.', state: step(() => {}), target: { subBoard: 4, cell: 2 } },
  { title: 'Your cell sends your opponent', text: 'You played top-right, so your opponent must now play in the top-right board.', state: step((s) => { put(s, [[4, 2, 'X']]); s.activeSubBoard = 2; s.currentPlayer = 'O'; s.lastMove = { subBoard: 4, cell: 2, player: 'X' }; }) },
  { title: 'Three in a row claims a board', text: 'Get three in a row inside a small board and the whole board becomes yours.', state: step((s) => { put(s, [[0, 0, 'X'], [0, 4, 'X'], [0, 8, 'X'], [0, 1, 'O'], [0, 2, 'O']]); s.subBoards[0] = 'WON_X'; s.activeSubBoard = 4; }) },
  { title: 'Sent to a finished board? Play anywhere', text: 'If the board you are sent to is won or full, every open board lights up and you can choose.', state: step((s) => { s.subBoards[0] = 'WON_X'; s.subBoards[5] = 'WON_O'; put(s, [[3, 0, 'O']]); s.activeSubBoard = null; }) },
  { title: 'Three boards in a row wins the game', text: 'If nobody can make a line any more, the game is a draw.', state: step((s) => { s.subBoards[0] = 'WON_X'; s.subBoards[4] = 'WON_X'; s.subBoards[8] = 'WON_X'; s.subBoards[1] = 'WON_O'; s.status = 'X_WON'; s.winningLine = [0, 4, 8]; s.activeSubBoard = null; }) },
];

export function Tutorial({ onExit, onPlay }: { onExit: () => void; onPlay: () => void }) {
  const [i, setI] = useState(0); const [msg, setMsg] = useState(''); const st = STEPS[i]!;
  const last = i === STEPS.length - 1;
  return (
    <main className="game">
      <section className="board-wrap"><Board key={i} state={st.state} marks={{ X: CLASSIC_X, O: CLASSIC_O }} locked={!st.target} hint={st.target}
        playable={(m) => !!st.target && m.subBoard === st.target.subBoard && m.cell === st.target.cell}
        onCell={(m) => { if (!st.target) return; if (m.subBoard === st.target.subBoard && m.cell === st.target.cell) { sfx.place(false); setMsg(''); setI(i + 1); } else { sfx.invalid(); setMsg('Tap the glowing cell in the middle board.'); } }} /></section>
      <aside className="panel">
        <p className="note">Step {i + 1} of {STEPS.length}</p>
        <h1 className="result-small">{st.title}</h1><p>{st.text}</p>
        <p className="msg" role="status">{msg}</p>
        <div className="row">
          {i > 0 && <button className="btn" onClick={() => { setMsg(''); setI(i - 1); }}>Back</button>}
          {last ? <button className="btn primary" onClick={onPlay}>Play a game</button> : !st.target && <button className="btn primary" onClick={() => setI(i + 1)}>Next</button>}
          <button className="link" onClick={onExit}>Exit</button>
        </div>
      </aside>
    </main>
  );
}
