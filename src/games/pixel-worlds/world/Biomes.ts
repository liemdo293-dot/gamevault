import { mulberry32 } from '../../../lib/rng'
import { CRYSTAL_LEVEL, DEEP_LEVEL, WORLD_W } from '../constants'
import { fbm2 } from './Noise'

export type BiomeId = 'forest' | 'desert' | 'snow' | 'mushroom' | 'caves' | 'crystal'
export type SurfaceBiome = 'forest' | 'desert' | 'snow' | 'mushroom'

export interface BiomeInfo {
  name: string
  /** sky gradient at full day: top, bottom */
  sky: [string, string]
  far: string
  near: string
  offset: number
  amp: number
  treeChance: number
}

export const BIOMES: Record<BiomeId, BiomeInfo> = {
  forest: { name: 'Green Forest', sky: ['#5aa7f0', '#bfe6ff'], far: '#5a8bb8', near: '#3f7a5a', offset: 0, amp: 1, treeChance: 0.16 },
  desert: { name: 'Desert', sky: ['#f0a25a', '#ffe2a8'], far: '#c98a5a', near: '#b06f3f', offset: 3, amp: 0.55, treeChance: 0.05 },
  snow: { name: 'Snowlands', sky: ['#8fb8e6', '#e6f2ff'], far: '#9db4d6', near: '#c6d8ef', offset: -7, amp: 1.35, treeChance: 0.13 },
  mushroom: { name: 'Mushroom Forest', sky: ['#2b2a6b', '#5b4ba8'], far: '#3a3480', near: '#26306b', offset: 2, amp: 0.8, treeChance: 0.11 },
  caves: { name: 'Deep Caves', sky: ['#0b0c14', '#15172a'], far: '#1a1c2c', near: '#22253a', offset: 0, amp: 1, treeChance: 0 },
  crystal: { name: 'Crystal Caverns', sky: ['#160f33', '#2a1b5c'], far: '#2a1d5c', near: '#3a2a7a', offset: 0, amp: 1, treeChance: 0 },
}

export const ALL_BIOMES: BiomeId[] = ['forest', 'desert', 'snow', 'mushroom', 'caves', 'crystal']

export interface Zone {
  start: number
  end: number
  biome: SurfaceBiome
}

/** Splits the world horizontally into biome zones. The spawn zone (centre) is always forest. */
export function buildLayout(seed: number): Zone[] {
  const rnd = mulberry32(seed ^ 0x51f15e)
  const zones: Zone[] = []
  const center = WORLD_W / 2
  const spawn: Zone = { start: center - 70, end: center + 70, biome: 'forest' }
  const pick = (prev: SurfaceBiome, i: number): SurfaceBiome => {
    const opts: SurfaceBiome[] = ['forest', 'desert', 'snow', 'mushroom'].filter((b) => b !== prev) as SurfaceBiome[]
    // guarantee each biome appears close to spawn on one of the sides
    if (i === 0) return opts[Math.floor(rnd() * opts.length)]
    return opts[Math.floor(rnd() * opts.length)]
  }
  // right side
  let x = spawn.end
  let prev: SurfaceBiome = 'forest'
  let i = 0
  const right: Zone[] = []
  while (x < WORLD_W) {
    const w = 110 + Math.floor(rnd() * 120)
    const b = pick(prev, i++)
    right.push({ start: x, end: Math.min(WORLD_W, x + w), biome: b })
    prev = b
    x += w
  }
  // left side
  x = spawn.start
  prev = 'forest'
  i = 0
  const left: Zone[] = []
  while (x > 0) {
    const w = 110 + Math.floor(rnd() * 120)
    let b = pick(prev, i++)
    if (i === 1 && right[0] && b === right[0].biome) b = (['desert', 'snow', 'mushroom'] as SurfaceBiome[]).find((o) => o !== right[0].biome)!
    left.unshift({ start: Math.max(0, x - w), end: x, biome: b })
    prev = b
    x -= w
  }
  zones.push(...left, spawn, ...right)
  return zones
}

export function surfaceBiomeAt(layout: Zone[], x: number): SurfaceBiome {
  for (const z of layout) if (x >= z.start && x < z.end) return z.biome
  return 'forest'
}

export function isCrystalZone(seed: number, x: number, y: number): boolean {
  if (y < CRYSTAL_LEVEL - 8) return false
  return fbm2(x / 46, y / 30, seed + 77) > 0.53
}

export function biomeAt(seed: number, layout: Zone[], x: number, y: number, surfaceY: number): BiomeId {
  if (isCrystalZone(seed, x, y)) return 'crystal'
  if (y > DEEP_LEVEL) return 'caves'
  if (y > surfaceY + 18) return 'caves'
  return surfaceBiomeAt(layout, x)
}
