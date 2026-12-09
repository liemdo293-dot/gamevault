import { useEffect, useRef } from 'react'
import { playSound } from '../../lib/sound'
import { GameCanvas } from '../GameCanvas'
import { pointerToCanvas, useFixedCanvas, useHeldKeys, useRaf } from '../hooks'
import type { GameProps } from '../types'

const W = 480
const H = 720
const MAX_PARTICLES = 220

interface Rock { x: number; y: number; r: number; vx: number; vy: number; rot: number; vr: number; pts: number[] }
interface Pick { x: number; y: number; kind: 'crystal' | 'shield'; t: number }
interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string }

function makeRock(level: number): Rock {
  const r = 14 + Math.random() * 24
  const n = 9
  return {
    x: Math.random() * W,
    y: -r - 10,
    r,
    vx: (Math.random() - 0.5) * 60,
    vy: 120 + Math.random() * 90 + level * 18,
    rot: 0,
    vr: (Math.random() - 0.5) * 2,
    pts: Array.from({ length: n }, () => 0.75 + Math.random() * 0.3),
  }
}

export default function SpaceDodger({ paused, onScore, onEnd }: GameProps) {
  const { canvasRef, ctxRef } = useFixedCanvas(W, H)
  const held = useHeldKeys()
  const g = useRef({
    ship: { x: W / 2, y: H - 120 },
    rocks: [] as Rock[],
    picks: [] as Pick[],
    parts: [] as Part[],
    stars: Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 1.2 })),
    lives: 3,
    inv: 0,
    shield: 0,
    t: 0,
    spawn: 0,
    pickT: 2,
    score: 0,
    crystals: 0,
    dead: false,
    drag: null as null | { px: number; py: number; sx: number; sy: number },
  })

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const down = (e: PointerEvent) => {
      const p = pointerToCanvas(e, c, W, H)
      g.current.drag = { px: p.x, py: p.y, sx: g.current.ship.x, sy: g.current.ship.y }
      c.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      const d = g.current.drag
      if (!d) return
      const p = pointerToCanvas(e, c, W, H)
      g.current.ship.x = Math.max(20, Math.min(W - 20, d.sx + (p.x - d.px) * 1.2))
      g.current.ship.y = Math.max(H * 0.35, Math.min(H - 30, d.sy + (p.y - d.py) * 1.2))
    }
    const up = () => (g.current.drag = null)
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    return () => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', up)
    }
  }, [canvasRef])

  const emit = (x: number, y: number, n: number, c: string, speed = 160, life = 0.7) => {
    const s = g.current
    for (let i = 0; i < n && s.parts.length < MAX_PARTICLES; i++) {
      const a = Math.random() * Math.PI * 2
      const v = Math.random() * speed
      s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, c })
    }
  }

  const draw = () => {
    const ctx = ctxRef.current
    if (!ctx) return
    const s = g.current
    ctx.fillStyle = '#05060f'
    ctx.fillRect(0, 0, W, H)
    for (const st of s.stars) {
      ctx.fillStyle = `rgba(200,215,255,${0.25 + st.z * 0.4})`
      ctx.fillRect(st.x, st.y, st.z * 1.6, st.z * 1.6)
    }
    for (const p of s.picks) {
      const pulse = 1 + Math.sin(p.t * 6) * 0.15
      ctx.save()
      ctx.translate(p.x, p.y)
      if (p.kind === 'crystal') {
        ctx.shadowColor = '#5dffe1'
        ctx.shadowBlur = 14
        ctx.fillStyle = '#5dffe1'
        ctx.beginPath()
        ctx.moveTo(0, -12 * pulse)
        ctx.lineTo(8 * pulse, 0)
        ctx.lineTo(0, 12 * pulse)
        ctx.lineTo(-8 * pulse, 0)
        ctx.closePath()
        ctx.fill()
      } else {
        ctx.strokeStyle = '#31b8ff'
        ctx.lineWidth = 3
        ctx.shadowColor = '#31b8ff'
        ctx.shadowBlur = 14
        ctx.beginPath()
        ctx.arc(0, 0, 11 * pulse, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillStyle = '#31b8ff'
        ctx.font = '800 12px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('S', 0, 4)
      }
      ctx.restore()
    }
    for (const r of s.rocks) {
      ctx.save()
      ctx.translate(r.x, r.y)
      ctx.rotate(r.rot)
      ctx.fillStyle = '#5b4d7a'
      ctx.strokeStyle = '#9f8fd0'
      ctx.lineWidth = 2
      ctx.beginPath()
      r.pts.forEach((k, i) => {
        const a = (i / r.pts.length) * Math.PI * 2
        const px = Math.cos(a) * r.r * k
        const py = Math.sin(a) * r.r * k
        if (i) ctx.lineTo(px, py)
        else ctx.moveTo(px, py)
      })
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.beginPath()
      ctx.arc(r.r * 0.25, -r.r * 0.2, r.r * 0.22, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    for (const p of s.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max)
      ctx.fillStyle = p.c
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
    }
    ctx.globalAlpha = 1
    // ship
    const { x, y } = s.ship
    if (!(s.inv > 0 && Math.floor(s.t * 12) % 2 === 0)) {
      ctx.save()
      ctx.translate(x, y)
      ctx.fillStyle = '#e9f1ff'
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.lineTo(16, 16)
      ctx.lineTo(0, 9)
      ctx.lineTo(-16, 16)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#31b8ff'
      ctx.beginPath()
      ctx.moveTo(0, -12)
      ctx.lineTo(5, 0)
      ctx.lineTo(-5, 0)
      ctx.closePath()
      ctx.fill()
      if (s.shield > 0) {
        ctx.strokeStyle = `rgba(49,184,255,${0.4 + Math.sin(s.t * 10) * 0.2})`
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(0, 0, 28, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.fillStyle = '#ff5c8a'
    ctx.font = '700 18px system-ui'
    ctx.textAlign = 'left'
    ctx.fillText('♥'.repeat(Math.max(0, s.lives)), 14, 30)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#5dffe1'
    ctx.fillText(`◆ ${s.crystals}`, W - 14, 30)
  }

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useRaf((dt) => {
    const s = g.current
    if (s.dead) return
    s.t += dt
    const level = Math.floor(s.t / 12)
    const k = held.current
    const dx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0)
    const dy = (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0)
    s.ship.x = Math.max(20, Math.min(W - 20, s.ship.x + dx * 360 * dt))
    s.ship.y = Math.max(H * 0.35, Math.min(H - 30, s.ship.y + dy * 320 * dt))
    for (const st of s.stars) {
      st.y += st.z * 80 * dt * (1 + level * 0.1)
      if (st.y > H) (st.y = 0), (st.x = Math.random() * W)
    }
    // engine trail
    if (s.parts.length < MAX_PARTICLES) s.parts.push({ x: s.ship.x + (Math.random() - 0.5) * 6, y: s.ship.y + 14, vx: (Math.random() - 0.5) * 30, vy: 140, life: 0.3, max: 0.3, c: '#ffb547' })
    s.spawn -= dt
    if (s.spawn <= 0) {
      s.rocks.push(makeRock(level))
      s.spawn = Math.max(0.16, 0.75 - level * 0.07) * (0.6 + Math.random() * 0.8)
    }
    s.pickT -= dt
    if (s.pickT <= 0) {
      s.picks.push({ x: 30 + Math.random() * (W - 60), y: -20, kind: Math.random() < 0.82 ? 'crystal' : 'shield', t: 0 })
      s.pickT = 1.5 + Math.random() * 2
    }
    s.inv = Math.max(0, s.inv - dt)
    s.shield = Math.max(0, s.shield - dt)
    for (const r of s.rocks) {
      r.x += r.vx * dt
      r.y += r.vy * dt
      r.rot += r.vr * dt
    }
    s.rocks = s.rocks.filter((r) => r.y < H + 60)
    for (const p of s.picks) {
      p.y += 160 * dt
      p.t += dt
    }
    for (const p of s.parts) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
    }
    s.parts = s.parts.filter((p) => p.life > 0)
    // collisions
    for (const r of s.rocks) {
      if (Math.hypot(r.x - s.ship.x, r.y - s.ship.y) < r.r * 0.85 + 12) {
        if (s.shield > 0) {
          emit(r.x, r.y, 18, '#9f8fd0')
          r.y = H + 999
          s.score += 20
          playSound('hit')
        } else if (s.inv <= 0) {
          emit(s.ship.x, s.ship.y, 40, '#ff9f43', 220, 0.9)
          r.y = H + 999
          s.lives--
          s.inv = 1.6
          playSound('error')
          if (s.lives <= 0) {
            s.dead = true
            draw()
            onEnd({ score: Math.floor(s.score), meta: { crystals: s.crystals } })
            return
          }
        }
      }
    }
    s.picks = s.picks.filter((p) => {
      if (Math.hypot(p.x - s.ship.x, p.y - s.ship.y) < 26) {
        if (p.kind === 'crystal') {
          s.score += 50
          s.crystals++
          emit(p.x, p.y, 12, '#5dffe1', 120, 0.5)
          playSound('score')
        } else {
          s.shield = 5
          playSound('pop')
        }
        return false
      }
      return p.y < H + 20
    })
    s.score += dt * 10
    onScore(Math.floor(s.score))
    draw()
  }, !paused)

  return (
    <div className="game-surface h-full p-3">
      <GameCanvas ref={canvasRef} />
    </div>
  )
}
