export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  c: string
  s: number
  g: number
}

const MAX = 160

/** Small capped particle pool for debris, sparks and ambience. */
export class Particles {
  list: Particle[] = []

  burst(x: number, y: number, n: number, colors: string[], speed = 90, gravity = 500, life = 0.6) {
    for (let i = 0; i < n && this.list.length < MAX; i++) {
      const a = Math.random() * Math.PI * 2
      const v = Math.random() * speed
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, life, max: life, c: colors[i % colors.length], s: 1 + Math.round(Math.random()), g: gravity })
    }
  }

  update(dt: number) {
    for (const p of this.list) {
      p.vy += p.g * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
    }
    this.list = this.list.filter((p) => p.life > 0)
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max)
      ctx.fillStyle = p.c
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s)
    }
    ctx.globalAlpha = 1
  }
}
