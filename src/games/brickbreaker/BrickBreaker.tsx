import { ArrowLeft, ArrowRight, Rocket } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { playSound } from '../../lib/sound'
import { GameCanvas, PadButton, TouchPad } from '../GameCanvas'
import { pointerToCanvas, useFixedCanvas, useHeldKeys, useKeys, useRaf } from '../hooks'
import type { GameProps } from '../types'

const W = 480
const H = 640
const COLS = 8
const BW = 52
const BH = 20
const GAP = 6
const OX = (W - (COLS * BW + (COLS - 1) * GAP)) / 2

interface Brick { x: number; y: number; hp: number; max: number; alive: boolean }
interface Ball { x: number; y: number; vx: number; vy: number; stuck: boolean }
type PowerKind = 'wide' | 'multi' | 'slow' | 'life'
interface Power { x: number; y: number; kind: PowerKind }

const POWER_COLORS: Record<PowerKind, string> = { wide: '#31b8ff', multi: '#a77bff', slow: '#3ddc97', life: '#ff5c8a' }
const POWER_LABEL: Record<PowerKind, string> = { wide: 'W', multi: 'M', slow: 'S', life: '♥' }
const HP_COLORS = ['#ff5c8a', '#ff9f43', '#ffd35c', '#3ddc97', '#31b8ff', '#a77bff']

export function buildLevel(level: number): Brick[] {
  const rows = Math.min(8, 4 + level)
  const out: Brick[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < COLS; c++) {
      let present = true
      if (level % 3 === 2) present = (r + c) % 2 === 0 || r < 2
      if (level % 3 === 0) present = Math.abs(c - 3.5) <= r * 0.6 + 0.5
      if (!present) continue
      const hp = r < Math.min(3, level) ? (level >= 3 && r === 0 ? 3 : 2) : 1
      out.push({ x: OX + c * (BW + GAP), y: 70 + r * (BH + GAP), hp, max: hp, alive: true })
    }
  return out
}

export default function BrickBreaker({ paused, onScore, onEnd, touch }: GameProps) {
  const { canvasRef, ctxRef } = useFixedCanvas(W, H)
  const held = useHeldKeys()
  const touchDir = useRef(0)
  const g = useRef({
    level: 1,
    bricks: buildLevel(1),
    balls: [{ x: W / 2, y: H - 60, vx: 0, vy: 0, stuck: true }] as Ball[],
    powers: [] as Power[],
    paddle: { x: W / 2, w: 90 },
    wideT: 0,
    slowT: 0,
    lives: 3,
    score: 0,
    speed: 330,
    dead: false,
    msg: 'Leertaste / Tippen zum Starten',
    msgT: 99,
  })

  const launch = () => {
    const s = g.current
    for (const b of s.balls)
      if (b.stuck) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6
        b.vx = Math.cos(a) * s.speed
        b.vy = Math.sin(a) * s.speed
        b.stuck = false
        s.msgT = 0
      }
  }

  useKeys((e) => {
    if (e.key === ' ' && !paused) launch()
  })

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const onMove = (e: PointerEvent) => {
      {
        const p = pointerToCanvas(e, c, W, H)
        g.current.paddle.x = Math.max(g.current.paddle.w / 2, Math.min(W - g.current.paddle.w / 2, p.x))
      }
    }
    const onDown = (e: PointerEvent) => {
      onMove(e)
      launch()
    }
    c.addEventListener('pointermove', onMove)
    c.addEventListener('pointerdown', onDown)
    return () => {
      c.removeEventListener('pointermove', onMove)
      c.removeEventListener('pointerdown', onDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touch])

  const draw = () => {
    const ctx = ctxRef.current
    if (!ctx) return
    const s = g.current
    const grad = ctx.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, '#120f2a')
    grad.addColorStop(1, '#0a0d18')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)
    for (const b of s.bricks) {
      if (!b.alive) continue
      ctx.fillStyle = b.max > 1 ? (b.hp === 3 ? '#8a94b0' : b.hp === 2 ? '#b8c2da' : '#e2e8f5') : HP_COLORS[Math.floor((b.y - 70) / (BH + GAP)) % HP_COLORS.length]
      ctx.beginPath()
      ctx.roundRect(b.x, b.y, BW, BH, 4)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.25)'
      ctx.fillRect(b.x + 3, b.y + 3, BW - 6, 4)
      if (b.max > 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.font = '700 11px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText(String(b.hp), b.x + BW / 2, b.y + 15)
      }
    }
    for (const p of s.powers) {
      ctx.fillStyle = POWER_COLORS[p.kind]
      ctx.beginPath()
      ctx.roundRect(p.x - 14, p.y - 9, 28, 18, 9)
      ctx.fill()
      ctx.fillStyle = '#0b0f1c'
      ctx.font = '800 12px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(POWER_LABEL[p.kind], p.x, p.y + 4)
    }
    // paddle
    const pg = ctx.createLinearGradient(s.paddle.x - s.paddle.w / 2, 0, s.paddle.x + s.paddle.w / 2, 0)
    pg.addColorStop(0, '#8065ff')
    pg.addColorStop(1, '#31b8ff')
    ctx.fillStyle = pg
    ctx.shadowColor = '#8065ff'
    ctx.shadowBlur = 16
    ctx.beginPath()
    ctx.roundRect(s.paddle.x - s.paddle.w / 2, H - 40, s.paddle.w, 12, 6)
    ctx.fill()
    ctx.shadowBlur = 0
    for (const b of s.balls) {
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(b.x, b.y, 7, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.textAlign = 'left'
    ctx.fillStyle = '#f5f6ff'
    ctx.font = '700 15px system-ui'
    ctx.fillText(`Level ${s.level}`, 14, 30)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#ff5c8a'
    ctx.fillText('♥'.repeat(Math.max(0, s.lives)), W - 14, 30)
    if (s.msgT > 0) {
      ctx.textAlign = 'center'
      ctx.fillStyle = 'rgba(245,246,255,0.85)'
      ctx.font = '600 16px system-ui'
      ctx.fillText(s.msg, W / 2, H / 2 + 60)
    }
    ctx.textAlign = 'left'
  }

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const resetBall = () => {
    const s = g.current
    s.balls = [{ x: s.paddle.x, y: H - 52, vx: 0, vy: 0, stuck: true }]
    s.msg = 'Leertaste / Tippen zum Starten'
    s.msgT = 99
  }

  useRaf((dt) => {
    const s = g.current
    if (s.dead) return
    s.msgT -= dt
    // paddle keys
    const k = held.current
    const dir = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0) + touchDir.current
    s.paddle.x = Math.max(s.paddle.w / 2, Math.min(W - s.paddle.w / 2, s.paddle.x + dir * 520 * dt))
    s.wideT -= dt
    s.slowT -= dt
    s.paddle.w = s.wideT > 0 ? 140 : 90
    const sf = s.slowT > 0 ? 0.6 : 1

    for (const b of s.balls) {
      if (b.stuck) {
        b.x = s.paddle.x
        b.y = H - 52
        continue
      }
      const steps = 3
      for (let i = 0; i < steps; i++) {
        b.x += (b.vx * sf * dt) / steps
        b.y += (b.vy * sf * dt) / steps
        if (b.x < 7) (b.x = 7), (b.vx = Math.abs(b.vx))
        if (b.x > W - 7) (b.x = W - 7), (b.vx = -Math.abs(b.vx))
        if (b.y < 7) (b.y = 7), (b.vy = Math.abs(b.vy))
        // paddle
        if (b.vy > 0 && b.y + 7 >= H - 40 && b.y < H - 26 && Math.abs(b.x - s.paddle.x) <= s.paddle.w / 2 + 6) {
          const rel = (b.x - s.paddle.x) / (s.paddle.w / 2)
          const ang = rel * 1.05
          const sp = Math.hypot(b.vx, b.vy)
          b.vx = Math.sin(ang) * sp
          b.vy = -Math.cos(ang) * sp
          b.y = H - 47
          playSound('hit')
        }
        for (const br of s.bricks) {
          if (!br.alive) continue
          const cx = Math.max(br.x, Math.min(b.x, br.x + BW))
          const cy = Math.max(br.y, Math.min(b.y, br.y + BH))
          if ((b.x - cx) ** 2 + (b.y - cy) ** 2 > 49) continue
          const ox = Math.min(b.x + 7 - br.x, br.x + BW - (b.x - 7))
          const oy = Math.min(b.y + 7 - br.y, br.y + BH - (b.y - 7))
          if (ox < oy) b.vx = -b.vx
          else b.vy = -b.vy
          br.hp--
          if (br.hp <= 0) {
            br.alive = false
            s.score += 10 * br.max * s.level
            if (Math.random() < 0.14) {
              const kinds: PowerKind[] = ['wide', 'multi', 'slow', 'wide', 'multi', 'life']
              s.powers.push({ x: br.x + BW / 2, y: br.y + BH / 2, kind: kinds[Math.floor(Math.random() * kinds.length)] })
            }
            playSound('pop')
          } else {
            s.score += 2
            playSound('move')
          }
          // moderate speed increase
          const sp = Math.hypot(b.vx, b.vy)
          const ns = Math.min(560, sp + 3)
          b.vx *= ns / sp
          b.vy *= ns / sp
          onScore(s.score)
          break
        }
      }
    }
    const before = s.balls.length
    s.balls = s.balls.filter((b) => b.y < H + 10)
    if (s.balls.length === 0 && before > 0) {
      s.lives--
      playSound('error')
      if (s.lives <= 0) {
        s.dead = true
        onEnd({ score: s.score, meta: { max_level: s.level } })
        draw()
        return
      }
      resetBall()
    }
    // powerups
    for (const p of s.powers) p.y += 150 * dt
    s.powers = s.powers.filter((p) => {
      if (p.y > H - 46 && p.y < H - 20 && Math.abs(p.x - s.paddle.x) < s.paddle.w / 2 + 14) {
        playSound('score')
        if (p.kind === 'wide') s.wideT = 12
        if (p.kind === 'slow') s.slowT = 8
        if (p.kind === 'life') s.lives = Math.min(5, s.lives + 1)
        if (p.kind === 'multi') {
          const src = s.balls.find((b) => !b.stuck)
          if (src)
            for (const a of [-0.4, 0.4]) {
              const sp = Math.hypot(src.vx, src.vy)
              const ang = Math.atan2(src.vy, src.vx) + a
              s.balls.push({ x: src.x, y: src.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, stuck: false })
            }
        }
        return false
      }
      return p.y < H + 20
    })
    if (s.bricks.every((b) => !b.alive)) {
      s.level++
      s.score += 100 * s.level
      onScore(s.score)
      s.bricks = buildLevel(s.level)
      s.powers = []
      s.speed = Math.min(450, 330 + s.level * 15)
      playSound('win')
      resetBall()
      s.msg = `Level ${s.level}! Tippen zum Starten`
    }
    draw()
  }, !paused)

  return (
    <div className="flex h-full flex-col">
      <div className="game-surface min-h-0 flex-1 p-3">
        <GameCanvas ref={canvasRef} />
      </div>
      {touch && (
        <TouchPad>
          <PadButton label="Links" onPress={() => (touchDir.current = -1)} onRelease={() => (touchDir.current = 0)}>
            <ArrowLeft />
          </PadButton>
          <PadButton label="Start" wide onPress={launch}>
            <Rocket />
          </PadButton>
          <PadButton label="Rechts" onPress={() => (touchDir.current = 1)} onRelease={() => (touchDir.current = 0)}>
            <ArrowRight />
          </PadButton>
        </TouchPad>
      )}
    </div>
  )
}
