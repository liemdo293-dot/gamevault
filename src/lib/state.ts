import { useSyncExternalStore } from 'react'
import { idb } from './db'
import { localDateKey } from './date'

export const STATE_VERSION = 1

export interface GameStats {
  plays: number
  wins: number
  best: number | null
  totalMs: number
  scoreSum: number
  lastPlayed: number | null
}

export interface SessionRecord {
  gameId: string
  score: number
  won: boolean
  ms: number
  ts: number
  record: boolean
  xp: number
}

export interface Activity {
  ts: number
  type: 'session' | 'achievement' | 'level' | 'challenge' | 'pixel'
  text: string
  gameId?: string
}

export interface DailyItem {
  id: string
  progress: number
  done: boolean
  seen?: string[]
}

export interface VaultState {
  version: number
  profile: { name: string; avatar: string; xp: number; createdAt: number }
  games: Record<string, GameStats>
  achievements: Record<string, number>
  favorites: string[]
  daily: { date: string; items: DailyItem[] }
  sessions: SessionRecord[]
  activity: Activity[]
  /** Generic counters fed by real game events (e.g. pw_blocksMined). */
  counters: Record<string, number>
}

export const MAX_SESSIONS = 500
export const MAX_ACTIVITY = 60

export function emptyStats(): GameStats {
  return { plays: 0, wins: 0, best: null, totalMs: 0, scoreSum: 0, lastPlayed: null }
}

export function createInitialState(): VaultState {
  return {
    version: STATE_VERSION,
    profile: { name: 'Player', avatar: 'astro', xp: 0, createdAt: Date.now() },
    games: {},
    achievements: {},
    favorites: [],
    daily: { date: localDateKey(), items: [] },
    sessions: [],
    activity: [],
    counters: {},
  }
}

/** Validates/migrates unknown data into a VaultState. Throws on clearly invalid input. */
export function migrateState(raw: unknown): VaultState {
  if (!raw || typeof raw !== 'object') throw new Error('Ungültige Daten')
  const r = raw as Partial<VaultState>
  if (typeof r.version !== 'number' || r.version > STATE_VERSION) throw new Error('Unbekannte Datenversion')
  const base = createInitialState()
  return {
    version: STATE_VERSION,
    profile: { ...base.profile, ...(r.profile ?? {}) },
    games: r.games ?? {},
    achievements: r.achievements ?? {},
    favorites: Array.isArray(r.favorites) ? r.favorites : [],
    daily: r.daily && typeof r.daily.date === 'string' ? r.daily : base.daily,
    sessions: Array.isArray(r.sessions) ? r.sessions.slice(-MAX_SESSIONS) : [],
    activity: Array.isArray(r.activity) ? r.activity.slice(0, MAX_ACTIVITY) : [],
    counters: r.counters ?? {},
  }
}

let state: VaultState = createInitialState()
const listeners = new Set<() => void>()
let saveTimer: ReturnType<typeof setTimeout> | null = null
let persistEnabled = true

export function getState() {
  return state
}

export function setState(next: VaultState) {
  state = next
  listeners.forEach((l) => l())
  scheduleSave()
}

export function updateState(fn: (s: VaultState) => VaultState) {
  setState(fn(state))
}

function scheduleSave() {
  if (!persistEnabled) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => void flushState(), 250)
}

export async function flushState() {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  if (!persistEnabled) return
  try {
    await idb.set('kv', 'state', state)
  } catch {
    // Fallback so progress is not lost when IndexedDB is blocked (e.g. private mode)
    try {
      localStorage.setItem('gv-state-fallback', JSON.stringify(state))
    } catch {
      /* nothing else we can do */
    }
  }
}

export async function loadState(): Promise<VaultState> {
  let raw: unknown
  try {
    raw = await idb.get('kv', 'state')
  } catch {
    raw = undefined
  }
  if (!raw) {
    try {
      const fb = localStorage.getItem('gv-state-fallback')
      if (fb) raw = JSON.parse(fb)
    } catch {
      /* ignore */
    }
  }
  try {
    state = raw ? migrateState(raw) : createInitialState()
  } catch {
    state = createInitialState()
  }
  listeners.forEach((l) => l())
  return state
}

/** For tests */
export function _setPersist(enabled: boolean) {
  persistEnabled = enabled
}

export function useVault<T>(selector: (s: VaultState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => selector(state),
  )
}

if (typeof window !== 'undefined') {
  const flush = () => void flushState()
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush()
  })
}
