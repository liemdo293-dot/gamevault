import { GAME_MAP } from '../games/catalog'
import { hashString, mulberry32 } from './rng'
import type { DailyItem } from './state'

export type ChallengeKind = 'score' | 'below' | 'wins' | 'plays' | 'playsAny' | 'distinct' | 'counter'

export interface ChallengeDef {
  id: string
  kind: ChallengeKind
  gameId?: string
  counter?: string
  target: number
  reward: number
  text: string
}

export const CHALLENGE_POOL: ChallengeDef[] = [
  { id: 'snake300', kind: 'score', gameId: 'snake', target: 300, reward: 80, text: 'Erreiche 300 Punkte in Snake Arena' },
  { id: 'snake500', kind: 'score', gameId: 'snake', target: 500, reward: 120, text: 'Erreiche 500 Punkte in Snake Arena' },
  { id: 'pongpts', kind: 'counter', gameId: 'pong', counter: 'pong_points', target: 3, reward: 60, text: 'Gewinne drei Pong-Ballwechsel' },
  { id: 'pongwin', kind: 'wins', gameId: 'pong', target: 1, reward: 80, text: 'Gewinne ein Match in Neon Pong' },
  { id: 'memorywin', kind: 'wins', gameId: 'memory', target: 1, reward: 60, text: 'Löse ein Memory-Spiel' },
  { id: 'reaction300', kind: 'below', gameId: 'reaction', target: 300, reward: 80, text: 'Reaktionsschnitt unter 300 ms' },
  { id: 'block2000', kind: 'score', gameId: 'blockdrop', target: 2000, reward: 90, text: 'Erreiche 2.000 Punkte in Block Drop' },
  { id: 'brick1500', kind: 'score', gameId: 'brickbreaker', target: 1500, reward: 90, text: 'Erreiche 1.500 Punkte in Brick Breaker' },
  { id: 'grid2000', kind: 'score', gameId: 'grid2048', target: 2000, reward: 90, text: 'Erreiche 2.000 Punkte in 2048 Grid' },
  { id: 'mineswin', kind: 'wins', gameId: 'minesweeper', target: 1, reward: 100, text: 'Gewinne eine Runde Minesweeper' },
  { id: 'color800', kind: 'score', gameId: 'colorrush', target: 800, reward: 80, text: 'Erreiche 800 Punkte in Color Rush' },
  { id: 'ttt2', kind: 'counter', gameId: 'tictactoe', counter: 'tictactoe_rounds_won', target: 2, reward: 70, text: 'Gewinne 2 Runden Tic Tac Toe' },
  { id: 'space1000', kind: 'score', gameId: 'spacedodger', target: 1000, reward: 90, text: 'Erreiche 1.000 Punkte in Space Dodger' },
  { id: 'runner800', kind: 'score', gameId: 'pixelrunner', target: 800, reward: 90, text: 'Erreiche 800 Punkte in Pixel Runner' },
  { id: 'play5', kind: 'playsAny', target: 5, reward: 60, text: 'Spiele heute 5 Partien' },
  { id: 'distinct4', kind: 'distinct', target: 4, reward: 80, text: 'Spiele 4 verschiedene Games' },
  { id: 'pwmine', kind: 'counter', gameId: 'pixelworlds', counter: 'pw_mined', target: 50, reward: 90, text: 'Baue 50 Blöcke in Pixel Worlds ab' },
]

export const CHALLENGE_MAP = Object.fromEntries(CHALLENGE_POOL.map((c) => [c.id, c]))

/** Deterministic daily selection: same local date => same 3 challenges. */
export function pickDailyChallenges(dateKey: string, count = 3): DailyItem[] {
  const rnd = mulberry32(hashString('gamevault-daily-' + dateKey))
  const pool = CHALLENGE_POOL.slice()
  const picked: ChallengeDef[] = []
  const usedGames = new Set<string>()
  while (picked.length < count && pool.length) {
    const i = Math.floor(rnd() * pool.length)
    const cand = pool.splice(i, 1)[0]
    if (cand.gameId && usedGames.has(cand.gameId)) continue
    if (cand.gameId) usedGames.add(cand.gameId)
    picked.push(cand)
  }
  return picked.map((c) => ({ id: c.id, progress: 0, done: false, ...(c.kind === 'distinct' ? { seen: [] } : {}) }))
}

export interface ChallengeEvent {
  gameId: string
  score?: number
  won?: boolean
  session?: boolean
  counters?: Record<string, number>
}

/** Pure: returns updated item (does not mark rewards). */
export function applyChallengeEvent(item: DailyItem, ev: ChallengeEvent): DailyItem {
  const def = CHALLENGE_MAP[item.id]
  if (!def || item.done) return item
  const next: DailyItem = { ...item }
  const matches = !def.gameId || def.gameId === ev.gameId
  switch (def.kind) {
    case 'score':
      if (ev.session && matches && ev.score !== undefined) next.progress = Math.max(next.progress, Math.min(ev.score, def.target))
      break
    case 'below':
      if (ev.session && matches && ev.won && ev.score !== undefined && ev.score > 0 && ev.score < def.target) next.progress = def.target
      break
    case 'wins':
      if (ev.session && matches && ev.won) next.progress += 1
      break
    case 'plays':
      if (ev.session && matches) next.progress += 1
      break
    case 'playsAny':
      if (ev.session) next.progress += 1
      break
    case 'distinct': {
      if (!ev.session) break
      const seen = new Set(next.seen ?? [])
      seen.add(ev.gameId)
      next.seen = [...seen]
      next.progress = seen.size
      break
    }
    case 'counter':
      if (matches && def.counter && ev.counters?.[def.counter]) next.progress += ev.counters[def.counter]
      break
  }
  next.progress = Math.min(next.progress, def.target)
  if (next.progress >= def.target) next.done = true
  return next
}

export function challengeGameTitle(def: ChallengeDef) {
  return def.gameId ? GAME_MAP[def.gameId]?.title : undefined
}
