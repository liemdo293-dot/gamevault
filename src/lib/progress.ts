import { GAME_MAP, isBetter } from '../games/catalog'
import { ACHIEVEMENTS, isUnlockable } from './achievements'
import { applyChallengeEvent, CHALLENGE_MAP, pickDailyChallenges, type ChallengeEvent } from './challenges'
import { localDateKey } from './date'
import { levelInfo } from './levels'
import { playSound } from './sound'
import {
  emptyStats,
  getState,
  MAX_ACTIVITY,
  MAX_SESSIONS,
  setState,
  type Activity,
  type VaultState,
} from './state'
import { toast } from './toast'

export interface SessionInput {
  gameId: string
  score: number
  won?: boolean
  ms: number
  /** Game-specific numbers. Keys starting with max_ keep the maximum, others are summed. */
  meta?: Record<string, number>
}

export interface SessionSummary {
  xp: number
  newBest: boolean
  beatRecord: boolean
  previousBest: number | null
  levelBefore: number
  levelAfter: number
  unlocked: string[]
  challengesDone: string[]
}

const PUZZLE_GAMES = new Set(['blockdrop', 'grid2048', 'minesweeper', 'memory'])

function pushActivity(s: VaultState, a: Omit<Activity, 'ts'>): VaultState {
  return { ...s, activity: [{ ...a, ts: Date.now() }, ...s.activity].slice(0, MAX_ACTIVITY) }
}

/** Ensures the daily challenges belong to the current local date. */
export function ensureDaily(s: VaultState = getState(), now = new Date()): VaultState {
  const today = localDateKey(now)
  if (s.daily.date === today && s.daily.items.length) return s
  return { ...s, daily: { date: today, items: pickDailyChallenges(today) } }
}

export function refreshDaily() {
  const s = getState()
  const next = ensureDaily(s)
  if (next !== s) setState(next)
}

function applyDaily(s: VaultState, ev: ChallengeEvent, done: string[]): VaultState {
  s = ensureDaily(s)
  let xp = 0
  const items = s.daily.items.map((it) => {
    const n = applyChallengeEvent(it, ev)
    if (n.done && !it.done) {
      done.push(n.id)
      xp += CHALLENGE_MAP[n.id]?.reward ?? 0
    }
    return n
  })
  if (!done.length && items.every((it, i) => it === s.daily.items[i])) return s
  let out: VaultState = {
    ...s,
    daily: { ...s.daily, items },
    profile: { ...s.profile, xp: s.profile.xp + xp },
    counters: { ...s.counters, dailyDone: (s.counters.dailyDone ?? 0) + done.length },
  }
  for (const id of done) out = pushActivity(out, { type: 'challenge', text: `Daily Challenge geschafft: ${CHALLENGE_MAP[id]?.text}` })
  return out
}

function applyAchievements(s: VaultState, unlocked: string[]): VaultState {
  // Loop because unlocking gives XP, which can unlock level-based achievements.
  for (let guard = 0; guard < 5; guard++) {
    const fresh = ACHIEVEMENTS.filter((a) => !s.achievements[a.id] && isUnlockable(a, s))
    if (!fresh.length) break
    const ach = { ...s.achievements }
    let xp = 0
    for (const a of fresh) {
      ach[a.id] = Date.now()
      xp += a.xp
      unlocked.push(a.id)
    }
    s = { ...s, achievements: ach, profile: { ...s.profile, xp: s.profile.xp + xp } }
    for (const a of fresh) s = pushActivity(s, { type: 'achievement', text: `Achievement freigeschaltet: ${a.title}` })
  }
  return s
}

function mergeCounters(counters: Record<string, number>, prefix: string, meta?: Record<string, number>) {
  const out = { ...counters }
  if (!meta) return out
  for (const [k, v] of Object.entries(meta)) {
    if (!Number.isFinite(v)) continue
    const key = `${prefix}${k}`
    if (k.startsWith('max_')) out[key] = Math.max(out[key] ?? 0, v)
    else out[key] = (out[key] ?? 0) + v
  }
  return out
}

/** Pure core used by recordSession (exported for tests). */
export function computeSession(s0: VaultState, input: SessionInput): { state: VaultState; summary: SessionSummary } {
  const meta = GAME_MAP[input.gameId]
  const won = !!input.won
  const prev = s0.games[input.gameId] ?? emptyStats()
  const valid = Number.isFinite(input.score) && (meta?.scoreOrder !== 'asc' || (won && input.score > 0))
  const newBest = !!meta && valid && isBetter(meta, input.score, prev.best)
  const beatRecord = newBest && prev.best !== null
  const levelBefore = levelInfo(s0.profile.xp).level

  let xp = 10 + Math.min(20, Math.floor(input.ms / 30000) * 2) + (won ? 10 : 0) + (beatRecord ? 25 : 0)
  if (input.ms < 3000 && input.score <= 0) xp = 2 // no farming via instant quits

  const stats = {
    plays: prev.plays + 1,
    wins: prev.wins + (won ? 1 : 0),
    best: newBest ? input.score : prev.best,
    totalMs: prev.totalMs + Math.max(0, input.ms),
    scoreSum: prev.scoreSum + (valid ? input.score : 0),
    lastPlayed: Date.now(),
  }

  let counters = mergeCounters(s0.counters, `${input.gameId}_`, input.meta)
  if (beatRecord) counters.records = (counters.records ?? 0) + 1
  if (PUZZLE_GAMES.has(input.gameId)) counters.puzzleRounds = (counters.puzzleRounds ?? 0) + 1

  let s: VaultState = {
    ...s0,
    games: { ...s0.games, [input.gameId]: stats },
    profile: { ...s0.profile, xp: s0.profile.xp + xp },
    counters,
    sessions: [...s0.sessions, { gameId: input.gameId, score: input.score, won, ms: input.ms, ts: Date.now(), record: newBest, xp }].slice(-MAX_SESSIONS),
  }
  s = pushActivity(s, { type: 'session', gameId: input.gameId, text: `${meta?.title ?? input.gameId} gespielt` })

  const challengesDone: string[] = []
  const countersForDaily: Record<string, number> = {}
  for (const [k, v] of Object.entries(input.meta ?? {})) if (!k.startsWith('max_')) countersForDaily[`${input.gameId}_${k}`] = v
  s = applyDaily(s, { gameId: input.gameId, score: input.score, won, session: true, counters: countersForDaily }, challengesDone)

  const unlocked: string[] = []
  s = applyAchievements(s, unlocked)
  const levelAfter = levelInfo(s.profile.xp).level
  if (levelAfter > levelBefore) s = pushActivity(s, { type: 'level', text: `Level ${levelAfter} erreicht` })

  const totalXp = s.profile.xp - s0.profile.xp
  return {
    state: s,
    summary: { xp: totalXp, newBest, beatRecord, previousBest: prev.best, levelBefore, levelAfter, unlocked, challengesDone },
  }
}

export function announce(summary: Pick<SessionSummary, 'unlocked' | 'challengesDone' | 'levelBefore' | 'levelAfter'>) {
  summary.challengesDone.forEach((id) => {
    const c = CHALLENGE_MAP[id]
    toast({ kind: 'success', title: 'Daily Challenge geschafft!', body: `${c?.text} · +${c?.reward} XP` })
  })
  summary.unlocked.forEach((id) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id)
    if (a) toast({ kind: 'achievement', title: `Achievement: ${a.title}`, body: `${a.desc} · +${a.xp} XP` })
  })
  if (summary.unlocked.length) playSound('achievement')
  if (summary.levelAfter > summary.levelBefore) {
    toast({ kind: 'level', title: `Level Up! Level ${summary.levelAfter}`, body: levelInfo(getState().profile.xp).title })
    playSound('levelup')
  }
}

export function recordSession(input: SessionInput): SessionSummary {
  const { state, summary } = computeSession(getState(), input)
  setState(state)
  announce(summary)
  return summary
}

/**
 * Feeds live counters (used by Pixel Worlds). `add` values are summed,
 * `max` values keep the maximum. Updates daily challenges and achievements.
 */
export function addCounters(gameId: string, add: Record<string, number>, max: Record<string, number> = {}) {
  const s0 = getState()
  const counters = { ...s0.counters }
  for (const [k, v] of Object.entries(add)) counters[k] = (counters[k] ?? 0) + v
  for (const [k, v] of Object.entries(max)) counters[k] = Math.max(counters[k] ?? 0, v)
  let s: VaultState = { ...s0, counters }
  const levelBefore = levelInfo(s0.profile.xp).level
  const challengesDone: string[] = []
  s = applyDaily(s, { gameId, counters: add }, challengesDone)
  const unlocked: string[] = []
  s = applyAchievements(s, unlocked)
  const levelAfter = levelInfo(s.profile.xp).level
  if (levelAfter > levelBefore) s = pushActivity(s, { type: 'level', text: `Level ${levelAfter} erreicht` })
  setState(s)
  announce({ unlocked, challengesDone, levelBefore, levelAfter })
}

export function toggleFavorite(id: string) {
  const s = getState()
  const fav = s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id]
  setState({ ...s, favorites: fav })
}

export function updateProfile(patch: Partial<Pick<VaultState['profile'], 'name' | 'avatar'>>) {
  const s = getState()
  setState({ ...s, profile: { ...s.profile, ...patch } })
}

/** Clears statistics but keeps profile name/avatar, XP and achievements are reset too. */
export function resetStatistics() {
  const s = getState()
  setState({
    ...s,
    profile: { ...s.profile, xp: 0 },
    games: {},
    achievements: {},
    sessions: [],
    activity: [],
    counters: {},
    daily: { date: localDateKey(), items: pickDailyChallenges(localDateKey()) },
  })
}
