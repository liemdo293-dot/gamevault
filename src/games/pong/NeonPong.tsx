import { useEffect, useRef } from 'react'
import { playSound } from '../../lib/sound'
import { GameCanvas } from '../GameCanvas'
import { pointerToCanvas, useFixedCanvas, useHeldKeys, useRaf } from '../hooks'
import type { GameProps } from '../types'

const W = 720
const H = 440
const PH = 84
const PW = 12
const WIN = 3 // best of 5
const AI = { easy: { speed: 230, err: 60 }, normal: { speed: 340, err: 28 }, hard: { speed: 520, err: 6 } }

export default function NeonPong({ paused, onScore, onEnd, options }: GameProps) {
  const { canvasRef, ctxRef } = useFixedCanvas(W, H)
  const held = useHeldKeys()
  const pvp = options.mode === 'pvp'
  const ai = AI[(options.level as keyof typeof AI) ?? 'normal'] ?? AI.normal
  const g = useRef({
    l: H / 2,
    r: H / 2,
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    sl: 0,
    sr: 0,
    serveT: 1,
    serveDir: 1,
    flash: 0,
    flashSide: 0,
    done: false,
    aiTarget: H / 2,
    aiT: 0,
    trail: [] as { x: number; y: number }[],
    touchL: null as number | null,
    touchR: null as number | null,
  })

  // Touch: drag on your half of the field
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const handle = (e: PointerEvent) => {
      if (e.type === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return
      const p = pointerToCanvas(e, c, W, H)
      if (p.x < W / 2 || !pvp) g.current.touchL = p.y
      else g.current.touchR = p.y
    }
    const up = () => {
      g.current.touchL = null
      g.current.touchR = null
    }
    c.addEventListener('pointerdown', handle)
    c.addEventListener('pointermove', handle)
    window.addEventListener('pointerup', up)
    return () => {
      c.removeEventListener('pointerdown', handle)
      c.removeEventListener('pointermove', handle)
      window.removeEventListener('pointerup', up)
    }
  }, [canvasRef, pvp])

  const serve = () => {
    const s = g.current
    const a = (Math.random() - 0.5) * 0.7
    s.ball = { x: W / 2, y: H / 2, vx: Math.cos(a) * 340 * s.serveDir, vy: Math.sin(a) * 340 }
  }

  const draw = () => {
    const ctx = ctxRef.current
    if (!ctx) return
    const s = g.current
    ctx.fillStyle = '#07091a'
    ctx.fillRect(0, 0, W, H)
    if (s.flash > 0) {
      ctx.fillStyle = s.flashSide < 0 ? `rgba(49,184,255,${s.flash * 0.25})` : `rgba(255,79,216,${s.flash * 0.25})`
      ctx.fillRect(s.flashSide < 0 ? 0 : W / 2, 0, W / 2, H)
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'
    ctx.setLineDash([10, 12])
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(W / 2, 0)
    ctx.lineTo(W / 2, H)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.font = '800 64px ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillText(String(s.sl), W / 2 - 80, 80)
    ctx.fillText(String(s.sr), W / 2 + 80, 80)
    const paddle = (x: number, y: number, c: string) => {
      ctx.shadowColor = c
      ctx.shadowBlur = 20
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.roundRect(x, y - PH / 2, PW, PH, 6)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    paddle(24, s.l, '#31b8ff')
    paddle(W - 24 - PW, s.r, '#ff4fd8')
    s.trail.forEach((t, i) => {
      ctx.fillStyle = `rgba(255,255,255,${(i / s.trail.length) * 0.25})`
      ctx.beginPath()
      ctx.arc(t.x, t.y, 6, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.shadowColor = '#fff'
    ctx.shadowBlur = 18
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(s.ball.x, s.ball.y, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.font = '600 13px system-ui'
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.fillText(pvp ? 'Spieler 1 (W/S)' : 'Du (W/S, ↑/↓)', 110, H - 16)
    ctx.fillText(pvp ? 'Spieler 2 (↑/↓)' : 'KI', W - 110, H - 16)
  }

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useRaf((dt) => {
    const s = g.current
    if (s.done) return
    const k = held.current
    const clampP = (y: number) => Math.max(PH / 2, Math.min(H - PH / 2, y))
    const sp = 460
    // left paddle
    let dl = (k.has('s') ? 1 : 0) - (k.has('w') ? 1 : 0)
    if (!pvp) dl += (k.has('arrowdown') ? 1 : 0) - (k.has('arrowup') ? 1 : 0)
    s.l = clampP(s.l + Math.sign(dl) * sp * dt)
    if (s.touchL !== null) s.l = clampP(s.l + (s.touchL - s.l) * Math.min(1, dt * 18))
    // right paddle
    if (pvp) {
      const dr = (k.has('arrowdown') ? 1 : 0) - (k.has('arrowup') ? 1 : 0)
      s.r = clampP(s.r + dr * sp * dt)
      if (s.touchR !== null) s.r = clampP(s.r + (s.touchR - s.r) * Math.min(1, dt * 18))
    } else {
      s.aiT -= dt
      if (s.aiT <= 0) {
        s.aiT = 0.12
        let ty = H / 2
        if (s.ball.vx > 0) {
          // predict intercept with wall bounces
          const t = (W - 36 - s.ball.x) / s.ball.vx
          let y = s.ball.y + s.ball.vy * t
          const period = 2 * H
          y = ((y % period) + period) % period
          if (y > H) y = period - y
          ty = y
        }
        s.aiTarget = ty + (Math.random() - 0.5) * 2 * ai.err
      }
      const d = s.aiTarget - s.r
      s.r = clampP(s.r + Math.sign(d) * Math.min(Math.abs(d), ai.speed * dt))
    }

    s.flash = Math.max(0, s.flash - dt * 1.5)
    if (s.serveT > 0) {
      s.serveT -= dt
      if (s.serveT <= 0) serve()
      draw()
      return
    }
    const b = s.ball
    b.x += b.vx * dt
    b.y += b.vy * dt
    s.trail.push({ x: b.x, y: b.y })
    if (s.trail.length > 10) s.trail.shift()
    if (b.y < 8) (b.y = 8), (b.vy = Math.abs(b.vy))
    if (b.y > H - 8) (b.y = H - 8), (b.vy = -Math.abs(b.vy))
    const hit = (py: number, dir: number) => {
      const rel = (b.y - py) / (PH / 2)
      const speed = Math.min(900, Math.hypot(b.vx, b.vy) * 1.06)
      const ang = rel * 0.9
      b.vx = Math.cos(ang) * speed * dir
      b.vy = Math.sin(ang) * speed
      playSound('hit')
    }
    if (b.vx < 0 && b.x - 8 <= 24 + PW && b.x > 20 && Math.abs(b.y - s.l) <= PH / 2 + 8) {
      b.x = 24 + PW + 8
      hit(s.l, 1)
    }
    if (b.vx > 0 && b.x + 8 >= W - 24 - PW && b.x < W - 20 && Math.abs(b.y - s.r) <= PH / 2 + 8) {
      b.x = W - 24 - PW - 8
      hit(s.r, -1)
    }
    if (b.x < -20 || b.x > W + 20) {
      const leftScored = b.x > W
      if (leftScored) s.sl++
      else s.sr++
      s.flash = 1
      s.flashSide = leftScored ? -1 : 1
      s.serveDir = leftScored ? -1 : 1
      s.trail = []
      s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 }
      playSound(leftScored ? 'score' : 'error')
      onScore(s.sl)
      if (s.sl >= WIN || s.sr >= WIN) {
        s.done = true
        const won = s.sl > s.sr
        onEnd({ score: s.sl, won, meta: { points: s.sl, ...(won && !pvp ? { cpu_wins: 1 } : {}) } })
      } else s.serveT = 1
    }
    draw()
  }, !paused)

  return (
    <div className="game-surface h-full p-3">
      <GameCanvas ref={canvasRef} />
    </div>
  )
}
