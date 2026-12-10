import { T, tileDef } from '../world/Tiles'
import { ITEMS } from './Items'

/** Seconds needed to mine a tile with the held item, Infinity if the tool tier is too low. */
export function miningTime(tile: number, held: string | null): number {
  const d = tileDef(tile)
  if (tile === T.AIR || tile === T.WATER) return Infinity
  const tool = held ? ITEMS[held]?.tool : undefined
  const pickTier = tool?.type === 'pick' ? tool.tier : 0
  if (d.tier > pickTier) return Infinity
  let speed = 1
  if (tool) {
    if (tool.type === 'pick' && (d.kind === 'stone' || d.kind === 'soil' || d.kind === 'build')) speed = tool.speed
    else if (tool.type === 'axe' && (d.kind === 'wood' || d.kind === 'leaf' || d.kind === 'build')) speed = tool.speed
    else speed = 1.2
  }
  return Math.max(0.08, d.hardness / speed)
}

export function wallMiningTime(wall: number, held: string | null): number {
  const d = tileDef(wall)
  const tool = held ? ITEMS[held]?.tool : undefined
  // hammers are made for walls
  const speed = tool ? (tool.type === 'hammer' ? tool.speed * 2.5 : tool.speed) : 0.8
  return Math.max(0.06, d.hardness / speed)
}

/** Treasure chest contents. Seeded by world seed and position, so every chest is reproducible. */
export function treasureLoot(seed: number, x: number, y: number, depth: number): [string, number][] {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2246822519)) | 0
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519)
    h = Math.imul(h ^ (h >>> 13), 3266489917)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
  const deep = depth > 50
  const table: [string, number, number, number][] = [
    // id, weight, min, max
    ['coal', 6, 3, 8],
    ['torch', 6, 4, 10],
    ['copper_bar', 5, 2, 5],
    ['iron_bar', deep ? 5 : 3, 2, 4],
    ['gold_bar', deep ? 4 : 1, 1, 3],
    ['amethyst', deep ? 3 : 1, 1, 3],
    ['crystal', deep ? 3 : 1, 1, 3],
    ['cobalt', deep ? 2 : 0, 2, 4],
    ['potion', 4, 1, 2],
    ['apple', 4, 2, 4],
    ['glow_flower', 2, 1, 2],
    ['bright_torch', 3, 2, 4],
    ['crystal_core', deep ? 1 : 0, 1, 1],
  ]
  const total = table.reduce((a, t) => a + t[1], 0)
  const out = new Map<string, number>()
  const n = 3 + Math.floor(rnd() * 3)
  for (let k = 0; k < n; k++) {
    let p = rnd() * total
    for (const [id, w, min, max] of table) {
      if ((p -= w) < 0) {
        out.set(id, (out.get(id) ?? 0) + min + Math.floor(rnd() * (max - min + 1)))
        break
      }
    }
  }
  return [...out]
}

/** Drops for a mined tile: [item, count][] with small random bonuses. */
export function tileDrops(tile: number, rnd = Math.random): [string, number][] {
  const d = tileDef(tile)
  const out: [string, number][] = []
  if (d.drop) out.push([d.drop, 1])
  if (tile === T.LEAVES || tile === T.PINE) {
    out.length = 0
    if (rnd() < 0.55) out.push(['leaves', 1])
    if (rnd() < 0.08) out.push(['apple', 1])
    if (rnd() < 0.12) out.push(['stick', 1])
  }
  if (tile === T.TALLGRASS && rnd() < 0.5) out.length = 0
  return out
}
