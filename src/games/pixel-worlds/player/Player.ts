import { GRAVITY, MAX_FALL, moveBody, type Body } from '../engine/Physics'
import type { Input } from '../engine/Input'
import type { World } from '../world/World'

export type PlayerAnim = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'mine' | 'attack' | 'hurt' | 'swim'

export class Player implements Body {
  x: number
  y: number
  w = 12
  h = 28
  vx = 0
  vy = 0
  onGround = false
  inWater = false
  facing: 1 | -1 = 1
  hp = 100
  maxHp = 100
  invuln = 0
  hurtT = 0
  attackT = 0
  attackCd = 0
  miningT = 0
  animT = 0
  coyote = 0
  jumpBuffer = 0
  regenT = 0
  dead = false

  constructor(x: number, y: number) {
    this.x = x
    this.y = y
  }

  get cx() {
    return this.x + this.w / 2
  }
  get cy() {
    return this.y + this.h / 2
  }

  get anim(): PlayerAnim {
    if (this.hurtT > 0) return 'hurt'
    if (this.attackT > 0) return 'attack'
    if (this.miningT > 0) return 'mine'
    if (this.inWater && !this.onGround) return 'swim'
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall'
    if (Math.abs(this.vx) > 120) return 'run'
    if (Math.abs(this.vx) > 8) return 'walk'
    return 'idle'
  }

  update(dt: number, input: Input, world: World) {
    this.animT += dt
    this.invuln = Math.max(0, this.invuln - dt)
    this.hurtT = Math.max(0, this.hurtT - dt)
    this.attackT = Math.max(0, this.attackT - dt)
    this.attackCd = Math.max(0, this.attackCd - dt)
    this.miningT = Math.max(0, this.miningT - dt)
    // slow regeneration
    this.regenT += dt
    if (this.regenT > 2.5 && this.hp < this.maxHp) {
      this.regenT = 0
      this.hp = Math.min(this.maxHp, this.hp + 1)
    }

    const speed = input.runHeld ? 150 : 92
    const target = input.moveX * speed * (this.inWater ? 0.55 : 1)
    const accel = this.onGround ? 1400 : 800
    if (this.hurtT <= 0.15) {
      if (Math.abs(target - this.vx) < accel * dt) this.vx = target
      else this.vx += Math.sign(target - this.vx) * accel * dt
    }
    if (input.moveX > 0.1) this.facing = 1
    else if (input.moveX < -0.1) this.facing = -1

    // jump buffer + coyote time make jumps feel precise
    if (input.consumeJump()) this.jumpBuffer = 0.12
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt)
    this.coyote = this.onGround ? 0.1 : Math.max(0, this.coyote - dt)
    if (this.jumpBuffer > 0 && (this.coyote > 0 || this.inWater)) {
      this.vy = this.inWater ? -230 : -345
      this.jumpBuffer = 0
      this.coyote = 0
    }
    if (!input.jumpHeld && this.vy < -160 && !this.inWater) this.vy = -160

    const g = this.inWater ? GRAVITY * 0.3 : GRAVITY
    this.vy = Math.min(this.inWater ? 140 : MAX_FALL, this.vy + g * dt)
    moveBody(world, this, dt, { stairs: true, dropThrough: input.moveY > 0.6 })
  }

  damage(amount: number, fromX: number): boolean {
    if (this.invuln > 0 || this.dead) return false
    this.hp = Math.max(0, this.hp - amount)
    this.invuln = 0.8
    this.hurtT = 0.3
    this.vx = (this.cx < fromX ? -1 : 1) * 180
    this.vy = -200
    if (this.hp <= 0) this.dead = true
    return true
  }
}
