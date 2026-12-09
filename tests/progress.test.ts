import { describe, expect, it } from 'vitest'
import { levelInfo, xpForNext, MAX_LEVEL } from '../src/lib/levels'
import { applyChallengeEvent, CHALLENGE_MAP, pickDailyChallenges } from '../src/lib/challenges'
import { computeSession } from '../src/lib/progress'
import { createInitialState, migrateState } from '../src/lib/state'
import { ACHIEVEMENTS } from '../src/lib/achievements'

describe('levels', () => {
  it('starts at level 1 and caps at the max level', () => {
    expect(levelInfo(0).level).toBe(1)
    expect(levelInfo(xpForNext(1)).level).toBe(2)
    expect(levelInfo(1e9).level).toBe(MAX_LEVEL)
  })
})

describe('daily challenges', () => {
  it('are deterministic per date and differ between dates', () => {
    const a = pickDailyChallenges('2026-12-09')
    expect(pickDailyChallenges('2026-12-09')).toEqual(a)
    expect(a).toHaveLength(3)
    const days = new Set(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => pickDailyChallenges(d).map((x) => x.id).join()))
    expect(days.size).toBeGreaterThan(1)
  })
  it('a session challenge completes after enough plays', () => {
    const def = Object.values(CHALLENGE_MAP).find((c) => c.kind === 'playsAny')!
    let item = { id: def.id, progress: 0, done: false }
    for (let i = 0; i < def.target; i++) item = applyChallengeEvent(item, { gameId: 'snake', session: true, score: 1 })
    expect(item.done).toBe(true)
  })
})

describe('computeSession', () => {
  it('records stats, awards XP and detects a new best', () => {
    const s0 = createInitialState()
    const { state, summary } = computeSession(s0, { gameId: 'snake', score: 12, ms: 60_000 })
    expect(state.games.snake.plays).toBe(1)
    expect(state.games.snake.best).toBe(12)
    expect(summary.xp).toBeGreaterThan(0)
    expect(state.profile.xp).toBe(summary.xp)
    expect(summary.unlocked).toContain(ACHIEVEMENTS[0].id)
    const second = computeSession(state, { gameId: 'snake', score: 20, ms: 60_000 })
    expect(second.summary.beatRecord).toBe(true)
    expect(second.state.games.snake.best).toBe(20)
  })
  it('sums counters and keeps max_ keys as maximum', () => {
    let { state } = computeSession(createInitialState(), { gameId: 'pong', score: 1, ms: 30_000, meta: { hits: 3, max_rally: 5 } })
    state = computeSession(state, { gameId: 'pong', score: 1, ms: 30_000, meta: { hits: 4, max_rally: 2 } }).state
    expect(state.counters.pong_hits).toBe(7)
    expect(state.counters.pong_max_rally).toBe(5)
  })
})

describe('state migration', () => {
  it('rejects garbage and keeps valid data', () => {
    expect(() => migrateState('nope')).toThrow()
    const s = createInitialState()
    s.profile.name = 'Liem'
    expect(migrateState(JSON.parse(JSON.stringify(s))).profile.name).toBe('Liem')
  })
})
