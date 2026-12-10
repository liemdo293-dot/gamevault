import { idb } from '../../../lib/db'
import type { SavedChunk } from '../world/World'
import type { Slot } from './Inventory'

export interface WorldStats {
  mined: number
  placed: number
  biomes: string[]
  resources: string[]
  nights: number
  buildPieces: number
  doors: number
  buildingDone: boolean
  kills: number
}

export interface WorldSave {
  version: number
  id: string
  name: string
  seed: number
  createdAt: number
  updatedAt: number
  playMs: number
  time: number
  player: { x: number; y: number; hp: number }
  spawn: { x: number; y: number }
  inventory: (Slot | null)[]
  selected: number
  /** player skin id (added in content update 1, missing in older saves) */
  skin?: string
  chunks: Record<string, SavedChunk>
  explored: Uint8Array
  stats: WorldStats
}

export interface WorldSummary {
  id: string
  name: string
  seed: number
  createdAt: number
  updatedAt: number
  playMs: number
}

const META = 'meta:'

export function emptyStats(): WorldStats {
  return { mined: 0, placed: 0, biomes: [], resources: [], nights: 0, buildPieces: 0, doors: 0, buildingDone: false, kills: 0 }
}

export function newWorldId() {
  return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function seedFromText(text: string): number {
  const t = text.trim()
  if (!t) return Math.floor(Math.random() * 2147483647)
  if (/^\d+$/.test(t)) return Number(t) % 2147483647
  let h = 2166136261
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % 2147483647
}

/** World data and its summary are written in ONE IndexedDB transaction (atomic). */
export async function saveWorld(save: WorldSave) {
  const summary: WorldSummary = { id: save.id, name: save.name, seed: save.seed, createdAt: save.createdAt, updatedAt: save.updatedAt, playMs: save.playMs }
  await idb.setMany('worlds', [
    [save.id, save],
    [META + save.id, summary],
  ])
}

export async function loadWorld(id: string): Promise<WorldSave | null> {
  const s = await idb.get<WorldSave>('worlds', id)
  return s ?? null
}

export async function listWorlds(): Promise<WorldSummary[]> {
  const keys = (await idb.keys('worlds')).map(String).filter((k) => k.startsWith(META))
  const out: WorldSummary[] = []
  for (const k of keys) {
    const s = await idb.get<WorldSummary>('worlds', k)
    if (s) out.push(s)
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function deleteWorld(id: string) {
  await idb.delMany('worlds', [id, META + id])
}
