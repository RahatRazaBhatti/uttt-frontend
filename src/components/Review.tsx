import { useEffect, useMemo, useState } from 'react';
import { replayMoves, type GameAnalysis, type Move, type Player } from '@uttt/engine';
import { Board, type Marks } from './Board';
import { MarkView } from '../marks';

export function WinChart({ a, ply, onPly, names }: { a: GameAnalysis; ply: number; onPly: (n: number) => void; names: Record<Player, string> }) {
  const W = 560, H = 150, n = a.plies.length;
  const x = (i: number) => (i / Math.max(n, 1)) * W; const y = (v: number) => H - v * H;
  const pts = [[0, a.startXWinChance] as const, ...a.plies.map((p, i) => [i + 1, p.xWinChance] as const)];
  const line = pts.map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <figure className="chart">
      <figcaption>Who was ahead: higher favours {names.X}, lower favours {names.O}</figcaption>
      <svg viewBox={`-6 -6 ${W + 12} ${H + 12}`} role="img" aria-label="Chart of estimated winning chances across the game">
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} className="mid" />
        <polyline points={line} className="trend" />
        <line x1={x(ply)} x2={x(ply)} y1="0" y2={H} className="now" />
        {a.plies.filter((p) => p.turningPoint).map((p) => <circle key={p.ply} cx={x(p.ply)} cy={y(p.xWinChance)} r="8" className="tp" tabIndex={0} role="button" aria-label={`Go to turning point at move ${p.ply}`} onClick={() => onPly(p.ply)} onKeyDown={(e) => { if (e.key === 'Enter') onPly(p.ply); }} />)}
      </svg>
    </figure>
  );
}

export interface ReviewData { firstPlayer: Player; moves: Move[]; marks: Marks; names: Record<Player, string>; resultText: string }

export function Review({ data, loadAnalysis, onShare, onExit, exitLabel }: { data: ReviewData; loadAnalysis?: () => Promise<GameAnalysis>; onShare?: () => Promise<string>; onExit: () => void; exitLabel: string }) {
  const [ply, setPly] = useState(data.moves.length); const [playing, setPlaying] = useState(false);
  const [a, setA] = useState<GameAnalysis | null>(null); const [load, setLoad] = useState<'idle' | 'busy' | 'fail'>('idle'); const [share, setShare] = useState('');
  const state = useMemo(() => replayMoves(data.firstPlayer, data.moves, ply), [data, ply]);
  useEffect(() => {
    if (!playing) return;
    if (ply >= data.moves.length) { setPlaying(false); return; }
    const t = setTimeout(() => setPly(ply + 1), 650); return () => clearTimeout(t);
  }, [playing, ply, data.moves.length]);
  const run = async () => { if (!loadAnalysis) return; setLoad('busy'); try { setA(await loadAnalysis()); setLoad('idle'); } catch { setLoad('fail'); } };
  const cur = a && ply > 0 ? a.plies[ply - 1] : null;
  const tps = a?.plies.filter((p) => p.turningPoint) ?? [];
  const doShare = async () => { if (!onShare) return; setShare('Saving…'); try { const u = await onShare(); try { await navigator.clipboard.writeText(u); setShare(`Link copied: ${u}`); } catch { setShare(u); } } catch (e) { setShare((e as Error).message); } };
  return (
    <main className="game">
      <section className="board-wrap"><Board state={state} marks={data.marks} playable={() => false} locked showHighlights={false} ghost={cur && cur.swing <= -0.2 ? cur.bestMove : null} /></section>
      <aside className="panel">
        <h1 className="result-small">{data.resultText}</h1>
        <div className="scrub">
          <label htmlFor="ply">Move {ply} of {data.moves.length}</label>
          <input id="ply" type="range" min={0} max={data.moves.length} value={ply} onChange={(e) => { setPlaying(false); setPly(+e.target.value); }} />
          <div className="row">
            <button className="btn small" onClick={() => setPly(Math.max(0, ply - 1))} disabled={ply === 0}>Previous</button>
            <button className="btn small" onClick={() => { if (ply >= data.moves.length) setPly(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
            <button className="btn small" onClick={() => setPly(Math.min(data.moves.length, ply + 1))} disabled={ply === data.moves.length}>Next</button>
          </div>
        </div>
        {loadAnalysis && !a && <button className="btn" onClick={run} disabled={load === 'busy'}>{load === 'busy' ? 'Analysing the game…' : 'Analyse this game'}</button>}
        {load === 'fail' && <p className="err" role="alert">The analysis could not load. Try again.</p>}
        {a && <>
          <WinChart a={a} ply={ply} onPly={(n) => { setPlaying(false); setPly(n); }} names={data.names} />
          {tps.length > 0 ? <ul className="tps">{tps.sort((x, y) => x.ply - y.ply).map((p) => (
            <li key={p.ply}><button className="link" onClick={() => { setPlaying(false); setPly(p.ply); }}>
              <span className="tiny-mark"><MarkView mark={data.marks[p.player]} seat={p.player} /></span>Move {p.ply}: {data.names[p.player]} {p.swing > 0 ? 'gained' : 'lost'} {Math.round(Math.abs(p.swing) * 100)}% winning chance
            </button></li>))}</ul> : <p className="note">No single move changed the game much.</p>}
          {cur && cur.swing <= -0.2 && <p className="note">The dashed cell shows a stronger move.</p>}
        </>}
        <div className="row">
          {onShare && <button className="btn" onClick={doShare}>Share replay</button>}
          <button className="btn" onClick={onExit}>{exitLabel}</button>
        </div>
        {share && <p className="note" role="status">{share}</p>}
      </aside>
    </main>
  );
}
