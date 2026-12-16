import { ERROR_MESSAGES, GameError, GameSession, type CreateGameRequest, type ErrorCode, type GameAnalysis, type GameView, type Move, type Player, analyze } from '@uttt/engine';
import type { SharedMark } from './marks';

export interface MoveRequest extends Move { player: Player; moveNumber: number }
export interface Replay { code: string; firstPlayer: Player; status: string; moves: { subBoard: number; cell: number; player: Player }[]; marks: { X: SharedMark; O: SharedMark } }

/** The only way the UI reaches a game engine (Game Service Interface). */
export interface GameService {
  readonly offline: boolean;
  startGame(r: CreateGameRequest): Promise<GameView>;
  submitMove(id: string, m: MoveRequest): Promise<GameView>;
  requestAiMove(id: string, moveNumber: number): Promise<GameView>;
  getState(id: string): Promise<GameView>;
  getHint(id: string): Promise<Move>;
  getAnalysis(id: string): Promise<GameAnalysis>;
  restartGame(id: string): Promise<GameView>;
  endGame(id: string): Promise<void>;
  saveReplay(id: string, marks: { X: SharedMark; O: SharedMark }): Promise<Replay>;
}

/** Base address of the backend API. Empty VITE_API_BASE_URL means "same address as this page". */
export const API_BASE = `${(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')}/api/v1`;

export class NetworkError extends Error {}
export const FAST_TIMEOUT = 5000;
export const SLOW_TIMEOUT = 12000;

async function http<T>(method: string, path: string, body?: unknown, timeout = FAST_TIMEOUT): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, signal: AbortSignal.timeout(timeout), ...(body !== undefined ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  } catch { throw new NetworkError('Connection problem, please try again.'); }
  if (res.status === 204) return undefined as T;
  let json: any;
  try { json = await res.json(); } catch { throw new NetworkError('Connection problem, please try again.'); }
  if (!res.ok) { const code = json?.error?.code as ErrorCode | undefined; if (code && code in ERROR_MESSAGES) throw new GameError(code); throw new NetworkError('Connection problem, please try again.'); }
  return json as T;
}

export class RemoteService implements GameService {
  readonly offline = false;
  startGame = (r: CreateGameRequest) => http<GameView>('POST', '/games', r);
  submitMove = (id: string, m: MoveRequest) => http<GameView>('POST', `/games/${id}/moves`, m);
  requestAiMove = (id: string, moveNumber: number) => http<GameView>('POST', `/games/${id}/ai-move`, { moveNumber }, SLOW_TIMEOUT);
  getState = (id: string) => http<GameView>('GET', `/games/${id}`);
  getHint = (id: string) => http<Move>('GET', `/games/${id}/hint`, undefined, SLOW_TIMEOUT);
  getAnalysis = (id: string) => http<GameAnalysis>('GET', `/games/${id}/analysis`, undefined, 30000);
  restartGame = (id: string) => http<GameView>('POST', `/games/${id}/restart`);
  endGame = (id: string) => http<void>('DELETE', `/games/${id}`);
  saveReplay = (id: string, marks: { X: SharedMark; O: SharedMark }) => http<Replay>('POST', `/games/${id}/replay`, { marks });
}

/** Runs the same GameSession class as the server, inside the browser. */
export class LocalService implements GameService {
  readonly offline = true;
  private g: GameSession | null = null;
  private n = 0;
  private cur(): GameSession { if (!this.g) throw new GameError('GAME_NOT_FOUND'); return this.g; }
  private later<T>(f: () => T): Promise<T> { return new Promise((ok, no) => setTimeout(() => { try { ok(f()); } catch (e) { no(e); } }, 0)); }
  startGame = (r: CreateGameRequest) => this.later(() => { this.g = new GameSession(`local-${++this.n}`, r); return this.g.view(); });
  submitMove = (_: string, m: MoveRequest) => this.later(() => this.cur().move(m));
  requestAiMove = (_: string, moveNumber: number) => this.later(() => this.cur().aiMove({ moveNumber }));
  getState = () => this.later(() => this.cur().view());
  getHint = () => this.later(() => this.cur().hint());
  getAnalysis = () => this.later(() => { const g = this.cur(); return analyze(g.state.firstPlayer, g.history); });
  restartGame = () => this.later(() => { this.g = new GameSession(`local-${++this.n}`, this.cur().restartRequest()); return this.g.view(); });
  endGame = async () => { this.g = null; };
  saveReplay = (): Promise<Replay> => Promise.reject(new NetworkError('Sharing needs a connection to the server.'));
}

export const offlineOnly = !!import.meta.env.VITE_OFFLINE_ONLY;

/** Uses the server when it is reachable, otherwise offline mode. Only decided when a game starts. */
export async function connect(r: CreateGameRequest): Promise<{ service: GameService; view: GameView }> {
  if (!offlineOnly) {
    const remote = new RemoteService();
    try { return { service: remote, view: await remote.startGame(r) }; }
    catch (e) { if (!(e instanceof NetworkError)) throw e; }
  }
  const local = new LocalService();
  return { service: local, view: await local.startGame(r) };
}
