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
  return Math.max(0.15, d.hardness / (tool ? tool.speed : 0.8))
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
