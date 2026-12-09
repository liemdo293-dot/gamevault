import { TILE, WORLD_H, WORLD_W } from '../constants'

export class Camera {
  x = 0
  y = 0
  /** viewport size in world pixels */
  w = 0
  h = 0
  shake = 0

  follow(tx: number, ty: number, dt: number, snap = false) {
    const targetX = tx - this.w / 2
    const targetY = ty - this.h / 2
    const k = snap ? 1 : 1 - Math.pow(0.0015, dt)
    this.x += (targetX - this.x) * k
    this.y += (targetY - this.y) * k
    this.x = Math.max(0, Math.min(WORLD_W * TILE - this.w, this.x))
    this.y = Math.max(0, Math.min(WORLD_H * TILE - this.h, this.y))
    this.shake = Math.max(0, this.shake - dt * 30)
  }

  get offsetX() {
    return this.x + (this.shake ? (Math.random() - 0.5) * this.shake : 0)
  }
  get offsetY() {
    return this.y + (this.shake ? (Math.random() - 0.5) * this.shake : 0)
  }
}
