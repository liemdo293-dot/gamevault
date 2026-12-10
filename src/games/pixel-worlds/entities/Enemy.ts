import { GRAVITY, MAX_FALL, moveBody, type Body } from '../engine/Physics'
import type { BiomeId } from '../world/Biomes'
import type { World } from '../world/World'

export type EnemyType = 'slime' | 'crawler' | 'shade' | 'bat' | 'sporeling'

export interface EnemyDef {
  name: string
  w: number
  h: number
  hp: number
  dmg: number
  speed: number
  drops: { id: string; chance: number; min: number; max: number }[]
}

export const ENEMIES: Record<EnemyType, EnemyDef> = {
  slime: { name: 'Schleimwesen', w: 14, h: 11, hp: 22, dmg: 8, speed: 70, drops: [{ id: 'gel', chance: 1, min: 1, max: 3 }, { id: 'apple', chance: 0.08, min: 1, max: 1 }] },
  crawler: { name: 'Höhlenkrabbler', w: 18, h: 10, hp: 34, dmg: 12, speed: 85, drops: [{ id: 'fang', chance: 0.8, min: 1, max: 2 }, { id: 'iron', chance: 0.25, min: 1, max: 2 }, { id: 'cobalt', chance: 0.05, min: 1, max: 1 }] },
  shade: { name: 'Nachtschatten', w: 12, h: 26, hp: 46, dmg: 15, speed: 55, drops: [{ id: 'essence', chance: 0.7, min: 1, max: 2 }, { id: 'amethyst', chance: 0.15, min: 1, max: 2 }, { id: 'crystal_core', chance: 0.03, min: 1, max: 1 }] },
  bat: { name: 'Höhlenflatterer', w: 14, h: 8, hp: 14, dmg: 7, speed: 95, drops: [{ id: 'wing', chance: 0.6, min: 1, max: 1 }, { id: 'glow_flower', chance: 0.1, min: 1, max: 1 }] },
  sporeling: { name: 'Sporenling', w: 10, h: 12, hp: 18, dmg: 6, speed: 60, drops: [{ id: 'mushroom', chance: 0.8, min: 1, max: 2 }, { id: 'red_mushroom', chance: 0.4, min: 1, max: 2 }] },
}

const SLIME_COLORS: Partial<Record<BiomeId, [string, string]>> = {
  forest: ['#5fd37a', '#2f9b55'],
  snow: ['#7ec8ff', '#3a86d6'],
  desert: ['#ffb547', '#c97a1f'],
  mushroom: ['#b48bff', '#6b47c9'],
  caves: ['#9aa0b4', '#5d6273'],
  crystal: ['#7ef0ff', '#c58bff'],
}

let nextId = 1

export class Enemy implements Body {
  id = nextId++
  x: number
  y: number
  w: number
  h: number
  vx = 0
  vy = 0
  onGround = false
  inWater = false
  hp: number
  def: EnemyDef
  t = Math.random() * 10
  hopT = 0.5 + Math.random()
  hurtT = 0
  facing: 1 | -1 = 1
  colors: [string, string]

  constructor(
    public type: EnemyType,
    x: number,
    y: number,
    biome: BiomeId,
  ) {
    this.def = ENEMIES[type]
    this.w = this.def.w
    this.h = this.def.h
    this.x = x
    this.y = y - this.h
    this.hp = this.def.hp
    this.colors = SLIME_COLORS[biome] ?? SLIME_COLORS.forest!
  }

  get cx() {
    return this.x + this.w / 2
  }
  get cy() {
    return this.y + this.h / 2
  }

  update(dt: number, world: World, px: number, py: number) {
    this.t += dt
    this.hurtT = Math.max(0, this.hurtT - dt)
    const dx = px - this.cx
    const dir = Math.sign(dx) || 1
    this.facing = dir > 0 ? 1 : -1
    const near = Math.abs(dx) < 16 * 22
    switch (this.type) {
      case 'slime': {
        if (this.onGround) {
          this.vx *= 0.8
          this.hopT -= dt
          if (this.hopT <= 0) {
            this.vy = -230 - Math.random() * 90
            this.vx = (near ? dir : Math.random() < 0.5 ? -1 : 1) * this.def.speed
            this.hopT = 0.7 + Math.random() * 0.9
          }
        }
        break
      }
      case 'crawler':
      case 'shade':
      case 'sporeling': {
        if (this.hurtT <= 0) this.vx = near ? dir * this.def.speed : Math.sin(this.t * 0.5) * this.def.speed * 0.4
        // jump when blocked
        if (this.onGround && Math.abs(this.vx) > 1) {
          const ahead = Math.floor((this.vx > 0 ? this.x + this.w + 2 : this.x - 2) / 16)
          const foot = Math.floor((this.y + this.h - 2) / 16)
          if (world.solidForEnemy(ahead, foot)) this.vy = -300
        }
        break
      }
      case 'bat': {
        const dy = py - this.cy
        const tvx = near ? dir * this.def.speed : Math.cos(this.t) * 40
        const tvy = near ? Math.sign(dy) * this.def.speed * 0.6 + Math.sin(this.t * 5) * 60 : Math.sin(this.t * 3) * 40
        this.vx += (tvx - this.vx) * Math.min(1, dt * 3)
        this.vy += (tvy - this.vy) * Math.min(1, dt * 3)
        moveBody(world, this, dt, { enemy: true, fly: true })
        return
      }
    }
    this.vy = Math.min(MAX_FALL, this.vy + GRAVITY * dt * (this.inWater ? 0.35 : 1))
    moveBody(world, this, dt, { enemy: true })
  }

  draw(ctx: CanvasRenderingContext2D) {
    const x = Math.round(this.x)
    const y = Math.round(this.y)
    const flash = this.hurtT > 0 && Math.floor(this.t * 30) % 2 === 0
    const R = (rx: number, ry: number, w: number, h: number, c: string) => {
      ctx.fillStyle = flash ? '#ffffff' : c
      ctx.fillRect(x + rx, y + ry, w, h)
    }
    const [a, b] = this.colors
    switch (this.type) {
      case 'slime': {
        const squash = this.onGround ? (Math.sin(this.t * 6) > 0 ? 1 : 0) : -1
        R(1, 2 + squash, 12, 9 - squash, a)
        R(0, 5 + squash, 14, 6 - squash, a)
        R(2, 9, 10, 2, b)
        R(3, 3 + squash, 3, 2, '#ffffff')
        R(this.facing > 0 ? 8 : 3, 5 + squash, 2, 2, '#13202a')
        R(this.facing > 0 ? 11 : 6, 5 + squash, 2, 2, '#13202a')
        break
      }
      case 'crawler': {
        const leg = Math.floor(this.t * 12) % 2
        R(2, 2, 14, 6, '#6b4a8c')
        R(4, 0, 10, 3, '#8a64b0')
        for (let i = 0; i < 3; i++) R(2 + i * 5, 8 - leg * (i % 2), 2, 2 + leg * (i % 2), '#3a2850')
        R(this.facing > 0 ? 14 : 1, 3, 2, 2, '#ff5c7a')
        R(this.facing > 0 ? 16 : -1, 6, 2, 2, '#f0e8d8')
        break
      }
      case 'shade': {
        const step = Math.floor(this.t * 6) % 2
        ctx.globalAlpha = 0.92
        R(1, 4, 10, 16, '#2b1f4b')
        R(2, 0, 8, 7, '#3a2a6b')
        R(step ? 1 : 3, 20, 3, 6, '#1d1535')
        R(step ? 7 : 5, 20, 3, 6, '#1d1535')
        R(this.facing > 0 ? 6 : 3, 3, 2, 2, '#ffe14a')
        R(this.facing > 0 ? 9 : 6, 3, 2, 2, '#ffe14a')
        R(this.facing > 0 ? 10 : -3, 8, 5, 2, '#2b1f4b')
        ctx.globalAlpha = 1
        break
      }
      case 'bat': {
        const flap = Math.floor(this.t * 14) % 2
        R(5, 2, 5, 5, '#3a2a50')
        R(0, flap ? 0 : 4, 5, 3, '#5a4a7a')
        R(10, flap ? 0 : 4, 5, 3, '#5a4a7a')
        R(6, 3, 1, 1, '#ff5c7a')
        R(8, 3, 1, 1, '#ff5c7a')
        break
      }
      case 'sporeling': {
        const step = Math.floor(this.t * 8) % 2
        R(0, 0, 10, 5, '#7a5cff')
        R(2, 1, 2, 2, '#c9b8ff')
        R(2, 5, 6, 5, '#e6dfcc')
        R(3, 6, 1, 1, '#13202a')
        R(6, 6, 1, 1, '#13202a')
        R(step ? 2 : 3, 10, 2, 2, '#b8ae96')
        R(step ? 6 : 5, 10, 2, 2, '#b8ae96')
        break
      }
    }
  }
}
