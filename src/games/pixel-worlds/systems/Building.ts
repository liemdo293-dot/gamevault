import { TILE } from '../constants'
import { overlaps } from '../engine/Physics'
import type { Player } from '../player/Player'
import { T, tileDef } from '../world/Tiles'
import type { World } from '../world/World'
import { ITEMS } from './Items'

export const CONSTRUCTION = new Set(['planks', 'bricks', 'glass', 'door', 'platform', 'stairs', 'wall_planks', 'wall_bricks', 'chair', 'workbench', 'bed', 'torch', 'lantern'])

const replaceable = (id: number) => id === T.AIR || id === T.WATER || id === T.TALLGRASS

/** Whether the held item can be placed at tile (x, y). Grid based. */
export function canPlace(world: World, player: Player, item: string, x: number, y: number): boolean {
  const def = ITEMS[item]
  if (!def) return false
  if (def.wall !== undefined) return !world.bg(x, y) && (world.bg(x - 1, y) > 0 || world.bg(x + 1, y) > 0 || world.bg(x, y - 1) > 0 || world.bg(x, y + 1) > 0 || world.fg(x, y) !== T.AIR || hasNeighbour(world, x, y))
  if (def.place === undefined) return false
  if (!replaceable(world.fg(x, y))) return false
  const td = tileDef(def.place)
  if (td.solid && overlaps({ x: x * TILE, y: y * TILE, w: TILE, h: TILE }, player)) return false
  if (td.needsGround) {
    const below = tileDef(world.fg(x, y + 1))
    if (!below.solid && !below.platform) return false
  }
  if (def.place === T.TORCH || def.place === T.LANTERN) return hasNeighbour(world, x, y) || world.bg(x, y) > 0
  return hasNeighbour(world, x, y) || world.bg(x, y) > 0
}

function hasNeighbour(world: World, x: number, y: number) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const id = world.fg(x + dx, y + dy)
    if (id !== T.AIR && id !== T.WATER) return true
  }
  return false
}

export function place(world: World, item: string, x: number, y: number) {
  const def = ITEMS[item]!
  if (def.wall !== undefined) world.setBg(x, y, def.wall)
  else world.setFg(x, y, def.place!)
}
