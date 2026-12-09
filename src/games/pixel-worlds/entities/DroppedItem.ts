import { GRAVITY, moveBody, type Body } from '../engine/Physics'
import { drawItemIcon } from '../render/TileArt'
import type { World } from '../world/World'

export class DroppedItem implements Body {
  w = 8
  h = 8
  vx: number
  vy = -140
  onGround = false
  inWater = false
  age = 0
  constructor(
    public item: string,
    public count: number,
    public x: number,
    public y: number,
  ) {
    this.vx = (Math.random() - 0.5) * 80
  }

  update(dt: number, world: World, px: number, py: number) {
    this.age += dt
    const dx = px - (this.x + 4)
    const dy = py - (this.y + 4)
    const d = Math.hypot(dx, dy)
    if (d < 40 && this.age > 0.25) {
      // magnet towards the player
      this.x += (dx / d) * 220 * dt
      this.y += (dy / d) * 220 * dt
      return
    }
    this.vx *= this.onGround ? 0.8 : 0.99
    this.vy = Math.min(300, this.vy + GRAVITY * 0.7 * dt)
    moveBody(world, this, dt)
  }

  draw(ctx: CanvasRenderingContext2D) {
    const bob = Math.sin(this.age * 4) * 1.5
    drawItemIcon(ctx, this.item, Math.round(this.x), Math.round(this.y + bob - 1), 9)
  }
}
