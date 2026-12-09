import { useEffect, useRef } from 'react'
import { playSound } from '../../lib/sound'
import { GameCanvas } from '../GameCanvas'
import { useFixedCanvas, useKeys, useRaf } from '../hooks'
import type { GameProps } from '../types'

const W = 800
const H = 360
const GROUND = 300
const PX = 4 // pixel size for sprites

type ObKind = 'crate' | 'spikes' | 'gap' | 'stack' | 'bat'
interface Ob { x: number; w: number; h: number; kind: ObKind; y: number; t: number }
interface Coin { x: number; y: number; taken: boolean }

// Original 8x10 runner sprite frames ('.' transparent)
const PAL: Record<string, string> = { h: '#3b2a6b', s: '#ffd0a8', e: '#111', b: '#31b8ff', d: '#1f6fb5', l: '#2b3352', w: '#fff' }
const RUN = [
  ['..hhhh..', '.hhhhhh.', '.hssses.', '.hsssss.', '..bbbb..', '.bbbbbbs', 's.bdbb..', '..llll..', '.ll..ll.', 'll....l.'],
  ['..hhhh..', '.hhhhhh.', '.hssses.', '.hsssss.', '..bbbb..', '.bbbbbb.', '.sbdbbs.', '..llll..', '..lll...', '..l.ll..'],
  ['..hhhh..', '.hhhhhh.', '.hssses.', '.hsssss.', '..bbbb..', 'sbbbbbb.', '..bdbb.s', '..llll..', '.l...ll.', '.l....ll'],
  ['..hhhh..', '.hhhhhh.', '.hssses.', '.hsssss.', '..bbbb..', '.bbbbbb.', '.sbdbbs.', '..llll..', '...lll..', '..ll.l..'],
]
const JUMP = ['..hhhh..', '.hhhhhh.', '.hssses.', '.hsssss.', 's.bbbb.s', '.bbbbbb.', '..bdbb..', '..llll..', '.ll..ll.', '........']

function sprite(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = PAL[row[i]]
      if (!c) continue
      ctx.fillStyle = c
      ctx.fillRect(Math.round(x + i * PX), Math.round(y + j * PX), PX, PX)
    }
  })
}

export default function PixelRunner({ paused, onScore, onEnd }: GameProps) {
  const { canvasRef, ctxRef } = useFixedCanvas(W, H)
  const g = useRef({
    y: GROUND - 40,
    vy: 0,
    onGround: true,
    jumps: 0,
    speed: 300,
    dist: 0,
    coins: 0,
    obs: [] as Ob[],
    coinList: [] as Coin[],
    nextOb: 500,
    t: 0,
    dead: false,
    dust: [] as { x: number; y: number; life: number }[],
  })

  const jump = () => {
    const s = g.current
    if (paused || s.dead) return
    if (s.onGround || s.jumps < 2) {
      s.vy = s.jumps === 0 ? -680 : -600
      s.jumps++
      s.onGround = false
      playSound('move')
    }
  }
  const cut = () => {
    // variable jump height: releasing early shortens the jump
    const s = g.current
    if (s.vy < -250) s.vy = -250
  }

  useKeys(
    (e) => {
      if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && !e.repeat) jump()
    },
    (e) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') cut()
    },
  )

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const d = (e: PointerEvent) => {
      e.preventDefault()
      jump()
    }
    c.addEventListener('pointerdown', d)
    c.addEventListener('pointerup', cut)
    return () => {
      c.removeEventListener('pointerdown', d)
      c.removeEventListener('pointerup', cut)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused])

  const groundAt = (x: number) => !g.current.obs.some((o) => o.kind === 'gap' && x > o.x + 6 && x < o.x + o.w - 6)

  const spawn = () => {
    const s = g.current
    const roll = Math.random()
    const x = W + 40
    let ob: Ob
    if (roll < 0.3) ob = { x, w: 36, h: 36, kind: 'crate', y: GROUND - 36, t: 0 }
    else if (roll < 0.5) ob = { x, w: 56, h: 20, kind: 'spikes', y: GROUND - 20, t: 0 }
    else if (roll < 0.68) ob = { x, w: 90 + Math.min(60, s.speed / 10), h: 60, kind: 'gap', y: GROUND, t: 0 }
    else if (roll < 0.84) ob = { x, w: 36, h: 72, kind: 'stack', y: GROUND - 72, t: 0 }
    else ob = { x, w: 32, h: 22, kind: 'bat', y: GROUND - 110 - Math.random() * 30, t: 0 }
    s.obs.push(ob)
    // coins arc over obstacles
    for (let i = 0; i < 4; i++) s.coinList.push({ x: x + ob.w / 2 - 45 + i * 30, y: GROUND - 120 - Math.sin((i / 3) * Math.PI) * 40, taken: false })
    s.nextOb = 260 + Math.random() * 260 + s.speed * 0.4
  }

  const draw = () => {
    const ctx = ctxRef.current
    if (!ctx) return
    const s = g.current
    ctx.imageSmoothingEnabled = false
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#2b2160')
    sky.addColorStop(1, '#ff9f7a')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    // parallax mountains
    const layer = (speed: number, color: string, base: number, amp: number, period: number) => {
      ctx.fillStyle = color
      const off = s.dist * speed
      for (let x = 0; x < W; x += 8) {
        const wx = x + off
        const hgt = Math.round((base - Math.abs(Math.sin((wx / period) * Math.PI)) * amp - Math.abs(Math.sin(wx / (period * 0.37))) * amp * 0.25) / 4) * 4
        ctx.fillRect(x, hgt, 8, H - hgt)
      }
    }
    layer(0.1, '#4b3a8c', 240, 90, 260)
    layer(0.3, '#2e4a7a', 270, 50, 160)
    // ground tiles
    for (let x = -(s.dist % 16); x < W; x += 16) {
      if (!groundAt(x + 8)) continue
      ctx.fillStyle = '#3fae5a'
      ctx.fillRect(x, GROUND, 16, 8)
      ctx.fillStyle = '#6b3f2a'
      ctx.fillRect(x, GROUND + 8, 16, H - GROUND)
      if (Math.floor((s.dist + x) / 16) % 3 === 0) {
        ctx.fillStyle = '#5a3322'
        ctx.fillRect(x + 4, GROUND + 20, 4, 4)
      }
    }
    for (const o of s.obs) {
      if (o.kind === 'gap') {
        ctx.fillStyle = '#1a1030'
        ctx.fillRect(o.x, GROUND, o.w, H - GROUND)
      } else if (o.kind === 'crate' || o.kind === 'stack') {
        for (let yy = o.y; yy < GROUND; yy += 36) {
          ctx.fillStyle = '#b07a3c'
          ctx.fillRect(o.x, yy, 36, 36)
          ctx.fillStyle = '#d9a35f'
          ctx.fillRect(o.x + 4, yy + 4, 28, 4)
          ctx.fillStyle = '#7a4f22'
          ctx.fillRect(o.x + 16, yy + 8, 4, 24)
        }
      } else if (o.kind === 'spikes') {
        ctx.fillStyle = '#d0d6e6'
        for (let i = 0; i < o.w; i += 14) {
          ctx.beginPath()
          ctx.moveTo(o.x + i, GROUND)
          ctx.lineTo(o.x + i + 7, GROUND - 20)
          ctx.lineTo(o.x + i + 14, GROUND)
          ctx.fill()
        }
      } else {
        const flap = Math.floor(o.t * 10) % 2
        ctx.fillStyle = '#2a1840'
        ctx.fillRect(o.x + 8, o.y + 6, 16, 12)
        ctx.fillRect(o.x, o.y + (flap ? 0 : 10), 10, 6)
        ctx.fillRect(o.x + 22, o.y + (flap ? 0 : 10), 10, 6)
        ctx.fillStyle = '#ff5c7a'
        ctx.fillRect(o.x + 12, o.y + 9, 3, 3)
        ctx.fillRect(o.x + 18, o.y + 9, 3, 3)
      }
    }
    for (const c of s.coinList) {
      if (c.taken) continue
      const wob = Math.abs(Math.sin(s.t * 6 + c.x * 0.05))
      ctx.fillStyle = '#ffd35c'
      ctx.fillRect(c.x - 6 * wob - 1, c.y - 8, 12 * wob + 2, 16)
      ctx.fillStyle = '#fff3b0'
      ctx.fillRect(c.x - 1, c.y - 5, 2, 10)
    }
    for (const d of s.dust) {
      ctx.fillStyle = `rgba(255,255,255,${d.life})`
      ctx.fillRect(d.x, d.y, 4, 4)
    }
    const frame = s.onGround ? RUN[Math.floor(s.t * 12) % 4] : JUMP
    sprite(ctx, frame, 120, s.y)
    ctx.fillStyle = '#ffd35c'
    ctx.font = '700 18px ui-monospace, monospace'
    ctx.fillText(`● ${s.coins}`, 16, 30)
    ctx.fillStyle = '#fff'
    ctx.fillText(`${Math.floor(s.dist / 10)} m`, 16, 54)
  }

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useRaf((dt) => {
    const s = g.current
    if (s.dead) return
    s.t += dt
    s.speed = Math.min(720, s.speed + dt * 9)
    const dx = s.speed * dt
    s.dist += dx
    for (const o of s.obs) {
      o.x -= dx * (o.kind === 'bat' ? 1.25 : 1)
      o.t += dt
    }
    for (const c of s.coinList) c.x -= dx
    s.obs = s.obs.filter((o) => o.x + o.w > -50)
    s.coinList = s.coinList.filter((c) => c.x > -20 && !c.taken)
    s.nextOb -= dx
    if (s.nextOb <= 0) spawn()
    // physics
    s.vy += 1900 * dt
    s.y += s.vy * dt
    const px = 120
    const pw = 32
    const ph = 40
    const footOnGround = groundAt(px + 8) || groundAt(px + pw - 8)
    if (s.y + ph >= GROUND && footOnGround && s.y + ph - s.vy * dt <= GROUND + 4) {
      if (!s.onGround) for (let i = 0; i < 4; i++) s.dust.push({ x: px + Math.random() * pw, y: GROUND - 4, life: 0.6 })
      s.y = GROUND - ph
      s.vy = 0
      s.onGround = true
      s.jumps = 0
    } else if (s.y + ph < GROUND - 1 || !footOnGround) s.onGround = false
    s.dust = s.dust.filter((d) => (d.life -= dt * 2) > 0)
    // collisions (slightly forgiving hitbox)
    const hx = px + 6
    const hy = s.y + 4
    const hw = pw - 12
    const hh = ph - 6
    let hit = s.y > H
    for (const o of s.obs) {
      if (o.kind === 'gap') continue
      const oy = o.kind === 'spikes' ? o.y + 6 : o.y
      if (hx < o.x + o.w - 4 && hx + hw > o.x + 4 && hy < oy + o.h && hy + hh > oy) hit = true
    }
    for (const c of s.coinList) {
      if (!c.taken && Math.abs(c.x - (px + pw / 2)) < 22 && Math.abs(c.y - (s.y + ph / 2)) < 28) {
        c.taken = true
        s.coins++
        playSound('pop')
      }
    }
    const score = Math.floor(s.dist / 10) + s.coins * 25
    onScore(score)
    if (hit) {
      s.dead = true
      playSound('hit')
      draw()
      onEnd({ score, meta: { coins: s.coins, max_distance: Math.floor(s.dist / 10) } })
      return
    }
    draw()
  }, !paused)

  return (
    <div className="game-surface h-full p-3">
      <GameCanvas ref={canvasRef} className="pixelated" />
    </div>
  )
}
