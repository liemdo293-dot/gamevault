import { drawItemIcon } from '../render/TileArt'
import type { Player } from './Player'

// Original pixel-art hero: brown hair, teal tunic, small backpack.
const C = {
  hair: '#6b3a1f',
  hairHi: '#8a4f2a',
  skin: '#ffd0a8',
  skinSh: '#e8b088',
  eye: '#1a1a2a',
  tunic: '#1fa39a',
  tunicSh: '#16807a',
  belt: '#6b4426',
  pants: '#3b3f63',
  boots: '#4a2c18',
  pack: '#a0643a',
}

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}

/** Draws the player in world pixel coordinates. */
export function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, heldItem: string | null) {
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
  r(ctx, 2 + lA, 21, 3, 5, C.pants)
  r(ctx, 7 + lB, 21, 3, 5, C.pants)
  r(ctx, 2 + lA, 26, 4, 2, C.boots)
  r(ctx, 7 + lB, 26, 4, 2, C.boots)

  ctx.translate(lean, bob)
  // backpack
  r(ctx, -1, 12, 3, 7, C.pack)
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
  r(ctx, 8, 5, 2, 2, C.eye)
  if (anim === 'hurt') r(ctx, 6, 8, 3, 1, '#c0392b')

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
