import { REACH, TILE } from '../constants'
import { overlaps } from '../engine/Physics'
import type { Player } from '../player/Player'
import { T, tileDef } from '../world/Tiles'
import type { World } from '../world/World'
import { ITEMS } from './Items'

/** Items that count as building pieces for the "first building" goal: walls, build blocks and lights. */
export const CONSTRUCTION = new Set(
  Object.values(ITEMS)
    .filter((d) => d.wall !== undefined || (d.place !== undefined && (tileDef(d.place).kind === 'build' || d.place === T.TORCH || d.place === T.LANTERN || d.place === T.BRIGHT_TORCH || d.place === T.DECO_LANTERN || d.place === T.CRYSTAL_LAMP || d.place === T.GLASS_LAMP)))
    .map((d) => d.id),
)

/** Small plants that are cleared (and dropped) when a block is placed into them. */
export const SOFT_PLANTS = new Set<number>([T.TALLGRASS, T.FERN])

const replaceable = (id: number) => id === T.AIR || id === T.WATER || SOFT_PLANTS.has(id)

export function withinReach(player: Player, x: number, y: number) {
  return Math.hypot(x + 0.5 - player.cx / TILE, y + 0.5 - player.cy / TILE) <= REACH
}

/** Whether the held item can be placed at tile (x, y). Grid based. */
export function canPlace(world: World, player: Player, item: string, x: number, y: number): boolean {
  const def = ITEMS[item]
  if (!def) return false
  if (!withinReach(player, x, y)) return false
  if (def.wall !== undefined) return !world.bg(x, y) && (world.bg(x - 1, y) > 0 || world.bg(x + 1, y) > 0 || world.bg(x, y - 1) > 0 || world.bg(x, y + 1) > 0 || world.fg(x, y) !== T.AIR || hasNeighbour(world, x, y))
  if (def.place === undefined) return false
  // occupied tiles are never overwritten
  if (!replaceable(world.fg(x, y))) return false
  const td = tileDef(def.place)
  // never place into the player (also for doors/platforms that would trap them)
  if ((td.solid || td.door) && overlaps({ x: x * TILE, y: y * TILE, w: TILE, h: TILE }, player)) return false
  if (td.needsGround) {
    const below = tileDef(world.fg(x, y + 1))
    if (!below.solid && !below.platform) return false
  }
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
