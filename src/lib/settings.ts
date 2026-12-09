import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
export type TouchMode = 'auto' | 'always' | 'never'

export interface Settings {
  theme: Theme
  accent: string
  animations: boolean
  sound: boolean
  volume: number
  touchControls: TouchMode
  pwButtonScale: number
  pwLeftHanded: boolean
}

export const ACCENTS: Record<string, { name: string; a: string; b: string }> = {
  violet: { name: 'Violett', a: '#8065FF', b: '#31B8FF' },
  cyan: { name: 'Cyan', a: '#22B8CF', b: '#7C5CFF' },
  emerald: { name: 'Smaragd', a: '#22C98A', b: '#31B8FF' },
  rose: { name: 'Rose', a: '#FF5C8A', b: '#8065FF' },
  amber: { name: 'Bernstein', a: '#FF9F43', b: '#FF5C8A' },
}

const KEY = 'gv-settings-v1'
export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  accent: 'violet',
  animations: true,
  sound: true,
  volume: 0.5,
  touchControls: 'auto',
  pwButtonScale: 1,
  pwLeftHanded: false,
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    /* ignore corrupted settings */
  }
  return { ...DEFAULT_SETTINGS }
}

let settings: Settings = typeof localStorage !== 'undefined' ? load() : { ...DEFAULT_SETTINGS }
const listeners = new Set<() => void>()

export function getSettings() {
  return settings
}

export function setSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    /* storage full or blocked */
  }
  applySettings()
  listeners.forEach((l) => l())
}

export function resetSettings() {
  setSettings({ ...DEFAULT_SETTINGS })
}

export function applySettings() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('light', settings.theme === 'light')
  root.classList.toggle('no-anim', !settings.animations)
  const acc = ACCENTS[settings.accent] ?? ACCENTS.violet
  root.style.setProperty('--gv-accent', acc.a)
  root.style.setProperty('--gv-accent2', acc.b)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'light' ? '#eef0f7' : '#090B12')
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => settings,
  )
}

export function prefersReducedMotion() {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function isTouchDevice() {
  return typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)
}

export function showTouchControls() {
  const m = settings.touchControls
  return m === 'always' || (m === 'auto' && isTouchDevice())
}
