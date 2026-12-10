import { drawItemIcon } from '../render/TileArt'
import type { Player } from './Player'

import { skinById, type Skin } from './Skins'

const EYE = '#1a1a2a'

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}

/** Draws the player in world pixel coordinates. */
export function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, heldItem: string | null, skinId?: string) {
  const C: Skin = skinById(skinId)
  const anim = p.anim
  const t = p.animT
  const x = Math.round(p.x)
  const y = Math.round(p.y)
  if (p.invuln > 0 && Math.floor(t * 20) % 2 === 0) return
  ctx.save()
  // mirror around the player's centre
  ctx.translate(x + p.w / 2, y)
  ctx.scale(p.facing, 1)
  ctx.translate(-p.w / 2, 0)

  const runCycle = anim === 'run' ? 14 : 9
  const phase = Math.floor(t * runCycle) % 4
  const bob = anim === 'idle' ? (Math.floor(t * 2) % 2) : anim === 'walk' || anim === 'run' ? (phase % 2) : 0
  const lean = anim === 'run' ? 1 : 0

  // legs
  let lA = 0
  let lB = 0
  if (anim === 'walk' || anim === 'run') {
    const s = anim === 'run' ? 3 : 2
    lA = [s, 0, -s, 0][phase]
    lB = -lA
  } else if (anim === 'jump') {
    lA = 2
    lB = -1
  } else if (anim === 'fall' || anim === 'swim') {
    lA = -1
    lB = 2
  }
  if (C.robe) r(ctx, 1, 19, 11, 6, C.tunic), r(ctx, 9, 19, 3, 6, C.tunicSh)
  else r(ctx, 2 + lA, 21, 3, 5, C.pants), r(ctx, 7 + lB, 21, 3, 5, C.pants)
  r(ctx, 2 + lA, 26, 4, 2, C.boots)
  r(ctx, 7 + lB, 26, 4, 2, C.boots)

  ctx.translate(lean, bob)
  // backpack
  if (C.pack) r(ctx, -1, 12, 3, 7, C.pack)
  // body
  r(ctx, 2, 11, 9, 10, C.tunic)
  r(ctx, 2, 18, 9, 1, C.belt)
  r(ctx, 9, 11, 2, 7, C.tunicSh)
  // head
  r(ctx, 2, 3, 9, 8, C.skin)
  r(ctx, 2, 9, 9, 2, C.skinSh)
  r(ctx, 1, 1, 10, 3, C.hair)
  r(ctx, 1, 3, 3, 5, C.hair)
  r(ctx, 3, 0, 7, 2, C.hairHi)
  r(ctx, 8, 5, 2, 2, EYE)
  if (C.beard) r(ctx, 3, 8, 8, 3, C.beard), r(ctx, 4, 11, 6, 2, C.beard), r(ctx, 7, 7, 3, 1, C.beard)
  if (anim === 'hurt') r(ctx, 6, 8, 3, 1, '#c0392b')
  drawHat(ctx, C)

  // arm + held item
  let armAngle = 0
  if (anim === 'walk' || anim === 'run') armAngle = [0.5, 0, -0.5, 0][phase]
  if (anim === 'jump') armAngle = -1.2
  if (anim === 'mine') armAngle = -1.4 + ((t * 9) % 1) * 2.2
  if (anim === 'attack') armAngle = -2 + (1 - p.attackT / 0.3) * 3
  ctx.save()
  ctx.translate(6, 13)
  ctx.rotate(armAngle)
  r(ctx, -1.5, 0, 3, 7, C.tunicSh)
  r(ctx, -1.5, 7, 3, 2, C.skin)
  if (heldItem && (anim === 'mine' || anim === 'attack' || anim === 'idle' || anim === 'walk' || anim === 'run' || anim === 'jump' || anim === 'fall')) {
    ctx.translate(0, 8)
    ctx.rotate(-0.8)
    drawItemIcon(ctx, heldItem, -2, -12, 12)
  }
  ctx.restore()
  ctx.restore()
}

function drawHat(ctx: CanvasRenderingContext2D, C: Skin) {
  if (!C.hat || !C.hatColors) return
  const [a, b, c] = C.hatColors
  switch (C.hat) {
    case 'wizard':
      r(ctx, -1, 2, 14, 2, b)
      r(ctx, 1, -2, 10, 4, a)
      r(ctx, 3, -5, 7, 3, a)
      r(ctx, 5, -8, 4, 3, a)
      r(ctx, 7, -10, 3, 2, a)
      r(ctx, 9, -11, 2, 2, b)
      r(ctx, 4, -1, 1, 1, c), r(ctx, 8, -4, 1, 1, c), r(ctx, 6, -7, 1, 1, c)
      break
    case 'santa':
      r(ctx, 1, -2, 10, 4, a)
      r(ctx, -1, -4, 8, 3, a)
      r(ctx, -3, -3, 3, 3, b)
      r(ctx, 0, 2, 12, 2, b)
      r(ctx, 8, -3, 3, 2, c)
      break
    case 'shroom':
      r(ctx, -2, 0, 17, 3, a)
      r(ctx, 0, -3, 13, 3, a)
      r(ctx, 3, -5, 7, 2, a)
      r(ctx, -2, 3, 17, 1, c)
      r(ctx, 2, -2, 2, 2, b), r(ctx, 8, -4, 2, 2, b), r(ctx, 11, 0, 2, 2, b), r(ctx, 5, 0, 2, 1, b)
      break
    case 'tophat':
      r(ctx, -1, 1, 14, 2, a)
      r(ctx, 2, -6, 8, 7, a)
      r(ctx, 2, -1, 8, 1, b)
      r(ctx, 3, -5, 1, 4, c)
      break
    case 'helmet':
      r(ctx, 1, 0, 11, 5, a)
      r(ctx, 1, 3, 2, 7, a)
      r(ctx, 3, 0, 7, 1, b)
      r(ctx, 10, 4, 2, 1, b)
      r(ctx, 4, -4, 2, 4, c), r(ctx, 2, -5, 3, 2, c)
      break
    case 'minerhat':
      r(ctx, 0, 1, 12, 3, a)
      r(ctx, 1, -1, 10, 2, a)
      r(ctx, 0, 3, 13, 1, b)
      r(ctx, 9, 0, 3, 3, c)
      break
    case 'flower':
      r(ctx, 2, 0, 2, 2, a), r(ctx, 1, 1, 1, 1, a), r(ctx, 4, 1, 1, 1, a), r(ctx, 2, 2, 2, 1, a)
      r(ctx, 2, 1, 1, 1, b)
      r(ctx, 5, -1, 2, 2, c)
      break
  }
}
