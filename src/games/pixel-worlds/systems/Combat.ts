import { TILE } from '../constants'
import { Enemy, type EnemyType } from '../entities/Enemy'
import type { Player } from '../player/Player'
import { T, tileDef } from '../world/Tiles'
import type { World } from '../world/World'

/** Picks a spawn type for a location (biome, depth and time of day dependent). */
export function chooseEnemy(world: World, x: number, y: number, night: boolean, rnd = Math.random): EnemyType | null {
  const h = world.gen.height(x)
  const biome = world.biomeAt(x, y)
  const r = rnd()
  if (y <= h + 3) {
    if (night) return r < 0.45 ? 'shade' : r < 0.7 ? 'bat' : biome === 'mushroom' ? 'sporeling' : 'slime'
    if (biome === 'mushroom') return r < 0.6 ? 'sporeling' : 'slime'
    return r < 0.55 ? 'slime' : null
  }
  if (y > h + 8) {
    if (biome === 'crystal') return r < 0.5 ? 'crawler' : 'bat'
    return r < 0.45 ? 'crawler' : r < 0.75 ? 'bat' : 'slime'
  }
  return null
}

/** Tries to spawn one enemy off-screen near the player. */
export function trySpawn(world: World, player: Player, enemies: Enemy[], night: boolean, rnd = Math.random): Enemy | null {
  const max = night ? 9 : 6
  if (enemies.length >= max || rnd() > 0.45) return null
  const ptx = Math.floor(player.cx / TILE)
  const pty = Math.floor(player.cy / TILE)
  const side = rnd() < 0.5 ? -1 : 1
  const tx = ptx + side * (22 + Math.floor(rnd() * 14))
  for (let k = 0; k < 24; k++) {
    const ty = pty - 12 + Math.floor(rnd() * 24)
    if (world.fg(tx, ty) !== T.AIR || world.fg(tx, ty - 1) !== T.AIR) continue
    if (!tileDef(world.fg(tx, ty + 1)).solid) continue
    const bg = world.bg(tx, ty)
    if (bg === T.W_PLANKS || bg === T.W_BRICKS) continue // never inside player buildings
    const type = chooseEnemy(world, tx, ty, night, rnd)
    if (!type) return null
    const e = new Enemy(type, tx * TILE + 2, (ty + 1) * TILE, world.biomeAt(tx, ty))
    if (type === 'bat') e.y -= 20
    return e
  }
  return null
}

/** Melee swing: damages enemies in an arc in front of the player. Returns hit enemies. */
export function swing(player: Player, enemies: Enemy[], damage: number, rangeTiles: number): Enemy[] {
  const reach = rangeTiles * TILE
  const hits: Enemy[] = []
  for (const e of enemies) {
    const dx = e.cx - player.cx
    const dy = e.cy - player.cy
    if (Math.abs(dy) > TILE * 1.6) continue
    if (Math.sign(dx) !== player.facing && Math.abs(dx) > 6) continue
    if (Math.abs(dx) > reach + e.w / 2) continue
    e.hp -= damage
    e.hurtT = 0.25
    e.vx = player.facing * 200
    e.vy = -160
    hits.push(e)
  }
  return hits
}
