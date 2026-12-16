import { useCallback, useEffect, useRef, useState } from 'react';
import { GameError, ERROR_MESSAGES, type GameView, type Move, type Player, type Difficulty } from '@uttt/engine';
import { Board, type Marks } from './components/Board';
import { Setup, defaultConfig, type GameConfig } from './components/Setup';
import { Review, type ReviewData } from './components/Review';
import { Tutorial } from './components/Tutorial';
import { Demo } from './components/Demo';
import { MarkView, fromShared, toShared } from './marks';
import { celebrate } from './effects';
import { music, sfx } from './sound';
import { API_BASE, NetworkError, connect, offlineOnly, type GameService } from './service';

type Screen = 'home' | 'setup' | 'game' | 'review' | 'tutorial' | 'demo' | 'shared';
interface Score { X: number; O: number; draws: number }
const ZERO: Score = { X: 0, O: 0, draws: 0 };
const validView = (v: GameView | null | undefined) => !!v && Array.isArray(v.cells) && v.cells.length === 81 && Array.isArray(v.subBoards) && v.subBoards.length === 9;

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [cfg, setCfg] = useState<GameConfig>(defaultConfig);
  const [score, setScore] = useState<Score>(ZERO);
  const [view, setView] = useState<GameView | null>(null);
  const [message, setMessage] = useState(''); const [fatal, setFatal] = useState('');
  const [thinking, setThinking] = useState(false); const [slow, setSlow] = useState(false);
  const [retry, setRetry] = useState<null | (() => void)>(null);
  const [hint, setHint] = useState<Move | null>(null); const [starting, setStarting] = useState(false);
  const [announce, setAnnounce] = useState(''); const [shared, setShared] = useState<ReviewData | null>(null);
  const svc = useRef<GameService | null>(null); const busy = useRef(false); const scoredId = useRef('');

  useEffect(() => {
    const code = new URLSearchParams(location.search).get('replay');
    if (!code || offlineOnly) return;
    fetch(`${API_BASE}/replays/${encodeURIComponent(code)}`).then((r) => r.ok ? r.json() : Promise.reject()).then((r) => {
      setShared({ firstPlayer: r.firstPlayer, moves: r.moves, marks: { X: fromShared(r.marks.X, 'X'), O: fromShared(r.marks.O, 'O') }, names: { X: 'First player', O: 'Second player' }, resultText: r.status === 'DRAW' ? 'This game was a draw' : 'A shared game' });
      setScreen('shared');
    }).catch(() => setMessage('That replay link does not exist.'));
  }, []);

  const symbols = (c: GameConfig): [Player, Player] => { const m = c.marks[0]; return m.kind === 'text' && m.value === 'O' ? ['O', 'X'] : ['X', 'O']; };
  const seats = (c: GameConfig) => { const [a, b] = symbols(c); return { marks: { [a]: c.marks[0], [b]: c.marks[1] } as Marks, names: { [a]: c.names[0], [b]: c.names[1] } as Record<Player, string> }; };
  const { marks, names } = seats(cfg);

  const receive = useCallback((v: GameView): boolean => {
    if (!validView(v)) { setFatal('Unable to display the game.'); return false; }
    setView(v); setHint(null);
    if (v.status !== 'IN_PROGRESS' && scoredId.current !== v.gameId) {
      scoredId.current = v.gameId;
      setScore((s) => v.winner ? { ...s, [v.winner]: s[v.winner] + 1 } : { ...s, draws: s.draws + 1 });
    }
    return true;
  }, []);

  const handleError = useCallback(async (e: unknown, again: () => void) => {
    if (e instanceof NetworkError) { setMessage('Connection problem, please try again.'); setRetry(() => again); return; }
    if (e instanceof GameError) {
      if (e.code === 'GAME_NOT_FOUND' || e.code === 'INTERNAL_ERROR') { setFatal(e.message); return; }
      sfx.invalid(); setMessage(e.message);
      if (e.code === 'STALE_MOVE' && view) { try { receive(await svc.current!.getState(view.gameId)); } catch { /* the message already explains */ } }
      return;
    }
    setFatal(ERROR_MESSAGES.INTERNAL_ERROR);
  }, [receive, view]);

  const askAi = useCallback(async (v: GameView) => {
    busy.current = true; setThinking(true); setSlow(false); setRetry(null);
    const again = () => { void askAi(v); };
    const t = setTimeout(() => setSlow(true), 10000);
    const started = performance.now();
    try {
      const next = await svc.current!.requestAiMove(v.gameId, v.moveNumber);
      const wait = 350 - (performance.now() - started); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      receive(next);
    } catch (e) { await handleError(e, again); }
    finally { clearTimeout(t); setThinking(false); setSlow(false); busy.current = false; }
  }, [handleError, receive]);

  useEffect(() => { music.want(screen !== 'game'); }, [screen]);

  // Sounds and confetti follow the state the engine returns, so they always match what is on the board.
  const heard = useRef<GameView | null>(null);
  useEffect(() => {
    const prev = heard.current; heard.current = view;
    if (!view || screen !== 'game') return;
    if (!prev || prev.gameId !== view.gameId) { if (view.moveNumber === 0) sfx.start(); return; }
    if (view.moveNumber <= prev.moveNumber || !view.lastMove) return;
    if (view.status !== 'IN_PROGRESS') {
      const aiWon = view.winner && view.winner === view.aiSymbol;
      if (view.status === 'DRAW') sfx.draw(); else if (aiWon) sfx.lose(); else { sfx.win(); celebrate(); }
      return;
    }
    if (view.subBoards.some((b, i) => b !== prev.subBoards[i] && b !== 'OPEN' && b !== 'DRAWN')) { sfx.subBoard(); return; }
    if (view.lastMove.player === view.aiSymbol) sfx.computer(); else sfx.place(view.lastMove.player !== view.firstPlayer);
  }, [view, screen]);

  // Single place that starts the AI's turn, including when the AI is drawn to go first.
  useEffect(() => { if (screen === 'game' && view?.awaitingAi && !busy.current && !retry) { const t = setTimeout(() => void askAi(view), announce ? 1300 : 0); return () => clearTimeout(t); } }, [view, screen, askAi, retry, announce]);

  const begin = (v: GameView, c: GameConfig) => {
    if (!receive(v)) return;
    setFatal(''); setMessage(''); setRetry(null); setScreen('game');
    const s = seats(c);
    setAnnounce(`${s.names[v.firstPlayer]} goes first`); setTimeout(() => setAnnounce(''), 1500);
  };

  const start = async (c: GameConfig) => {
    const identity = (x: GameConfig) => x.mode + x.names.join('|');
    if (identity(c) !== identity(cfg)) setScore(ZERO);
    setCfg(c); setStarting(true);
    try {
      const [h] = symbols(c);
      const { service, view: v } = await connect(c.mode === 'VS_AI' ? { mode: 'VS_AI', difficulty: c.difficulty as Difficulty, humanSymbol: h } : { mode: 'TWO_PLAYER' });
      svc.current = service; begin(v, c);
    } catch (e) { setMessage((e as Error).message); } finally { setStarting(false); }
  };

  const playAgain = async () => {
    if (!view || !svc.current) return;
    try { begin(await svc.current.restartGame(view.gameId), cfg); } catch { void start(cfg); }
  };
  const leave = (to: Screen) => { if (view && svc.current && screen === 'game') svc.current.endGame(view.gameId).catch(() => {}); setView(null); setFatal(''); setMessage(''); setRetry(null); setScreen(to); };

  const canPlay = (m: Move) => !!view && view.legalMoves.some((l) => l.subBoard === m.subBoard && l.cell === m.cell);
  const reasonLocal = (m: Move) => {
    if (!view) return '';
    if (view.status !== 'IN_PROGRESS') return ERROR_MESSAGES.GAME_OVER;
    if (view.subBoards[m.subBoard] !== 'OPEN') return ERROR_MESSAGES.SUB_BOARD_CLOSED;
    if (view.activeSubBoard !== null && view.activeSubBoard !== m.subBoard) return ERROR_MESSAGES.WRONG_SUB_BOARD;
    return ERROR_MESSAGES.CELL_OCCUPIED;
  };

  const play = async (m: Move) => {
    if (!view || busy.current) return;
    if (view.awaitingAi) { sfx.invalid(); setMessage('Wait for the computer to move.'); return; }
    if (!canPlay(m)) { sfx.invalid(); setMessage(reasonLocal(m)); return; }
    busy.current = true; setMessage(''); setRetry(null);
    const req = { ...m, player: view.currentPlayer, moveNumber: view.moveNumber };
    try { receive(await svc.current!.submitMove(view.gameId, req)); }
    catch (e) { await handleError(e, () => void play(m)); }
    finally { busy.current = false; }
  };

  const askHint = async () => {
    if (!view || busy.current || view.awaitingAi) return;
    busy.current = true; setMessage('Finding a good move…');
    try { setHint(await svc.current!.getHint(view.gameId)); sfx.hint(); setMessage('Try the glowing cell.'); }
    catch (e) { await handleError(e, () => void askHint()); }
    finally { busy.current = false; }
  };

  const resultText = (v: GameView) => v.status === 'DRAW' ? "It's a draw" : `${names[v.winner!]} wins!`;
  const reviewData = (): ReviewData => ({ firstPlayer: view!.firstPlayer, moves: view!.history, marks, names, resultText: resultText(view!) });
  const share = async () => {
    const r = await svc.current!.saveReplay(view!.gameId, { X: toShared(marks.X, 'X'), O: toShared(marks.O, 'O') });
    return `${location.origin}/?replay=${r.code}`;
  };

  if (screen === 'home') return (
    <main className="home">
      <div className="home-title">
        <h1>Ultimate <span className="t1">Tic</span>&#8209;<span className="t2">Tac</span>&#8209;<span className="t3">Toe</span></h1>
        <p>Nine boards. One winner. Play with X and O, or stick anything you like on the board.</p>
        <div className="home-actions">
          <button className="btn primary big" onClick={() => setScreen('setup')}>Play</button>
          <button className="btn" onClick={() => setScreen('tutorial')}>Learn the rules</button>
          <button className="btn" onClick={() => setScreen('demo')}>Watch the computers play</button>
        </div>
        {message && <p className="err on-blue" role="alert">{message}</p>}
      </div>
      <div className="home-art" aria-hidden="true">
        {[{k:'emoji',v:'🦄'},{k:'sticker',v:'mango'},{k:'text',v:'X'},{k:'sticker',v:'chai'},{k:'emoji',v:'🔥'},{k:'text',v:'O'},{k:'sticker',v:'rocket'},{k:'emoji',v:'🏏'},{k:'sticker',v:'crown'}].map((m, i) => (
          <span key={i} className={`peel p${i}`}><MarkView mark={{ kind: m.k, value: m.v } as never} seat={i % 2 ? 'O' : 'X'} /></span>))}
      </div>
    </main>
  );
  if (screen === 'setup') return <main className="center"><Setup initial={cfg} busy={starting} onStart={start} onBack={() => setScreen('home')} />{message && <p className="err on-blue" role="alert">{message}</p>}</main>;
  if (screen === 'tutorial') return <Tutorial onExit={() => setScreen('home')} onPlay={() => setScreen('setup')} />;
  if (screen === 'demo') return <Demo onExit={() => setScreen('home')} />;
  if (screen === 'shared' && shared) return <Review data={shared} exitLabel="Play your own game" onExit={() => { history.replaceState(null, '', '/'); setScreen('home'); }} />;
  if (screen === 'review' && view) return <Review data={reviewData()} loadAnalysis={() => svc.current!.getAnalysis(view.gameId)} onShare={svc.current?.offline ? undefined : share} exitLabel="Back to result" onExit={() => setScreen('game')} />;
  if (!view) return <main className="center"><div className="sheet"><p>{fatal || 'Unable to display the game.'}</p><button className="btn primary" onClick={() => setScreen('setup')}>New game</button></div></main>;

  const over = view.status !== 'IN_PROGRESS';
  const chip = (p: Player) => {
    const on = !over && view.currentPlayer === p;
    return <div className={`chip chip-${p} ${on ? 'on' : ''}`}><span className="chip-mark"><MarkView mark={marks[p]} seat={p} /></span><span className="chip-name">{names[p]}</span><strong className="chip-score" aria-label={`${names[p]} score ${score[p]}`}>{score[p]}</strong></div>;
  };
  const humanTurn = !view.awaitingAi && !thinking && !over;
  return (
    <main className="game">
      <section className="board-wrap">
        <Board state={view} marks={marks} playable={(m) => humanTurn && canPlay(m)} locked={over} onCell={play} hint={hint} />
        {announce && <div className="announce" role="status">{announce}</div>}
      </section>
      <aside className="panel">
        <div className="chips">{chip('X')}{chip('O')}</div>
        <p className="draws">Draws: {score.draws}{svc.current?.offline && !offlineOnly ? ', playing offline' : ''}</p>
        {!over && <p className="turn" role="status" aria-live="polite">{thinking ? (slow ? 'Still thinking…' : 'Computer is thinking…') : <>{names[view.currentPlayer]}'s turn</>}</p>}
        {thinking && !slow && <span className="dots" aria-hidden="true"><i /><i /><i /></span>}
        <p className="msg" role="alert">{message}</p>
        {retry && <button className="btn" onClick={() => { const f = retry; setRetry(null); setMessage(''); f(); }}>Try again</button>}
        {fatal && <><p className="err" role="alert">{fatal}</p><button className="btn primary" onClick={() => leave('setup')}>New game</button></>}
        {!over && !fatal && <div className="row"><button className="btn" onClick={askHint} disabled={!humanTurn}>Show a hint</button><button className="btn" onClick={() => leave('home')}>Quit game</button></div>}
        {over && <div className="result">{view.status !== 'DRAW' && <span className="trophy" aria-hidden="true">{view.winner === view.aiSymbol ? '🤖' : '🏆'}</span>}<h1>{resultText(view)}</h1><div className="row wrap">
          <button className="btn primary" onClick={playAgain}>New game</button>
          <button className="btn" onClick={() => setScreen('review')}>Review game</button>
          <button className="btn" onClick={() => leave('setup')}>Change players</button>
        </div></div>}
      </aside>
    </main>
  );
}
