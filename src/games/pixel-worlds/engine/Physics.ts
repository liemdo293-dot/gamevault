import { TILE } from '../constants'
import type { World } from '../world/World'
import { T, tileDef } from '../world/Tiles'

export interface Body {
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  onGround: boolean
  inWater: boolean
}

export interface MoveOpts {
  /** treat doors as walls (enemies) */
  enemy?: boolean
  /** fall through platforms */
  dropThrough?: boolean
  /** auto step up stairs */
  stairs?: boolean
  /** ignore gravity checks for flyers */
  fly?: boolean
}

export const GRAVITY = 1150
export const MAX_FALL = 620

function solidAt(world: World, tx: number, ty: number, enemy: boolean) {
  return enemy ? world.solidForEnemy(tx, ty) : world.solid(tx, ty)
}

/** Axis-separated AABB vs tilemap collision. */
export function moveBody(world: World, b: Body, dt: number, opts: MoveOpts = {}) {
  const enemy = !!opts.enemy
  // --- X axis
  const prevBottom = b.y + b.h
  b.x += b.vx * dt
  let tx0 = Math.floor(b.x / TILE)
  let tx1 = Math.floor((b.x + b.w - 0.01) / TILE)
  let ty0 = Math.floor(b.y / TILE)
  let ty1 = Math.floor((b.y + b.h - 0.01) / TILE)
  if (b.vx !== 0) {
    const tx = b.vx > 0 ? tx1 : tx0
    for (let ty = ty0; ty <= ty1; ty++) {
      if (!solidAt(world, tx, ty, enemy)) continue
      // stairs / one-tile auto step for stairs tiles handled below
      b.x = b.vx > 0 ? tx * TILE - b.w - 0.01 : (tx + 1) * TILE + 0.01
      b.vx = 0
      break
    }
    if (opts.stairs && b.onGround) {
      const footY = Math.floor((b.y + b.h - 1) / TILE)
      const ahead = b.vx >= 0 ? Math.floor((b.x + b.w + 1) / TILE) : Math.floor((b.x - 1) / TILE)
      if (tileDef(world.fg(ahead, footY)).stairs) {
        const top = footY * TILE
        const clear = !solidAt(world, ahead, footY - 1, enemy) && !solidAt(world, ahead, Math.floor((top - b.h) / TILE), enemy)
        if (clear) b.y = top - b.h
      }
    }
  }
  // --- Y axis
  b.y += b.vy * dt
  tx0 = Math.floor(b.x / TILE)
  tx1 = Math.floor((b.x + b.w - 0.01) / TILE)
  ty0 = Math.floor(b.y / TILE)
  ty1 = Math.floor((b.y + b.h - 0.01) / TILE)
  b.onGround = false
  if (b.vy > 0) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const id = world.fg(tx, ty1)
      const def = tileDef(id)
      const solid = enemy ? def.solid || !!def.door : def.solid
      const platformLand = def.platform && !opts.dropThrough && prevBottom <= ty1 * TILE + 1
      if (solid || platformLand) {
        b.y = ty1 * TILE - b.h
        b.vy = 0
        b.onGround = true
        break
      }
    }
  } else if (b.vy < 0) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (solidAt(world, tx, ty0, enemy)) {
        b.y = (ty0 + 1) * TILE
        b.vy = 0
        break
      }
    }
  }
  // grounded check when resting exactly on a tile
  if (!b.onGround && b.vy >= 0) {
    const below = Math.floor((b.y + b.h + 0.5) / TILE)
    for (let tx = Math.floor(b.x / TILE); tx <= Math.floor((b.x + b.w - 0.01) / TILE); tx++) {
      const def = tileDef(world.fg(tx, below))
      if ((enemy ? def.solid || def.door : def.solid) || (def.platform && !opts.dropThrough && Math.abs(b.y + b.h - below * TILE) < 0.6)) {
        if (Math.abs(b.y + b.h - below * TILE) < 0.6) b.onGround = true
      }
    }
  }
  const cx = Math.floor((b.x + b.w / 2) / TILE)
  const cy = Math.floor((b.y + b.h * 0.6) / TILE)
  b.inWater = world.fg(cx, cy) === T.WATER
}

export function overlaps(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}
