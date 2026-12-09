import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { playSound } from '../../lib/sound'
import { GameCanvas, PadButton, TouchPad } from '../GameCanvas'
import { keyToDir, useFixedCanvas, useKeys, useRaf, useSwipe, type Dir } from '../hooks'
import type { GameProps } from '../types'

const N = 20
const CELL = 24
const SIZE = N * CELL
const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const VEC: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

interface P {
  x: number
  y: number
}

export function snakeStep(snake: P[], dir: Dir, food: P, n = N): { snake: P[]; ate: boolean; dead: boolean } {
  const [dx, dy] = VEC[dir]
  const head = { x: snake[0].x + dx, y: snake[0].y + dy }
  if (head.x < 0 || head.y < 0 || head.x >= n || head.y >= n) return { snake, ate: false, dead: true }
  const ate = head.x === food.x && head.y === food.y
  const body = ate ? snake : snake.slice(0, -1)
  if (body.some((p) => p.x === head.x && p.y === head.y)) return { snake, ate: false, dead: true }
  return { snake: [head, ...body], ate, dead: false }
}

export default function SnakeArena({ paused, onScore, onEnd, touch }: GameProps) {
  const { canvasRef, ctxRef } = useFixedCanvas(SIZE, SIZE)
  const wrapRef = useRef<HTMLDivElement>(null)
  const g = useRef({
    snake: [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ] as P[],
    dir: 'right' as Dir,
    queue: [] as Dir[],
    food: { x: 14, y: 10 } as P,
    gold: null as (P & { ttl: number }) | null,
    acc: 0,
    interval: 0.14,
    score: 0,
    eaten: 0,
    dead: false,
    t: 0,
    particles: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
  })

  const freeCell = (): P => {
    const s = g.current
    for (let i = 0; i < 500; i++) {
      const p = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }
      if (!s.snake.some((q) => q.x === p.x && q.y === p.y) && !(s.food.x === p.x && s.food.y === p.y)) return p
    }
    return { x: 0, y: 0 }
  }

  const turn = (d: Dir) => {
    const s = g.current
    const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir
    if (d !== last && d !== OPP[last] && s.queue.length < 3) s.queue.push(d)
  }

  useKeys((e) => {
    const d = keyToDir(e.key)
    if (d && !paused) turn(d)
  })
  useSwipe(wrapRef, (d) => !paused && turn(d))

  const burst = (x: number, y: number, c: string) => {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2
      const v = 40 + Math.random() * 90
      g.current.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, c })
    }
  }

  const draw = () => {
    const ctx = ctxRef.current
    if (!ctx) return
    const s = g.current
    ctx.fillStyle = '#0b0f1c'
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 2, 2)
    // food
    const pulse = 1 + Math.sin(s.t * 6) * 0.12
    const drawOrb = (p: P, c: string, r: number) => {
      const cx = p.x * CELL + CELL / 2
      const cy = p.y * CELL + CELL / 2
      ctx.fillStyle = c + '33'
      ctx.beginPath()
      ctx.arc(cx, cy, r * 1.9 * pulse, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2)
      ctx.fill()
    }
    drawOrb(s.food, '#ff5c8a', 6)
    if (s.gold) drawOrb(s.gold, '#ffd35c', 7)
    // snake
    s.snake.forEach((p, i) => {
      const t = i / Math.max(1, s.snake.length - 1)
      ctx.fillStyle = `hsl(${155 - t * 40} 85% ${62 - t * 22}%)`
      const pad = i === 0 ? 1 : 2 + t * 2
      ctx.beginPath()
      ctx.roundRect(p.x * CELL + pad, p.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 6)
      ctx.fill()
    })
    const h = s.snake[0]
    const [dx, dy] = VEC[s.dir]
    ctx.fillStyle = '#062016'
    for (const side of [-1, 1]) {
      const ex = h.x * CELL + CELL / 2 + dx * 4 + dy * side * 5
      const ey = h.y * CELL + CELL / 2 + dy * 4 + dx * side * 5
      ctx.beginPath()
      ctx.arc(ex, ey, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const p of s.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 2)
      ctx.fillStyle = p.c
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4)
    }
    ctx.globalAlpha = 1
  }

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useRaf((dt) => {
    const s = g.current
    if (s.dead) return
    s.t += dt
    s.acc += dt
    s.particles = s.particles.filter((p) => (p.life -= dt) > 0)
    for (const p of s.particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    if (s.gold && (s.gold.ttl -= dt) <= 0) s.gold = null
    while (s.acc >= s.interval) {
      s.acc -= s.interval
      if (s.queue.length) s.dir = s.queue.shift()!
      const target = s.gold && Math.abs(s.snake[0].x + VEC[s.dir][0] - s.gold.x) + Math.abs(s.snake[0].y + VEC[s.dir][1] - s.gold.y) === 0 ? s.gold : s.food
      const r = snakeStep(s.snake, s.dir, target)
      if (r.dead) {
        s.dead = true
        playSound('hit')
        onEnd({ score: s.score, meta: { max_length: s.snake.length } })
        break
      }
      s.snake = r.snake
      if (r.ate) {
        const isGold = target === s.gold
        s.score += isGold ? 50 : 10
        s.eaten++
        burst(target.x * CELL + CELL / 2, target.y * CELL + CELL / 2, isGold ? '#ffd35c' : '#ff5c8a')
        playSound(isGold ? 'score' : 'pop')
        if (isGold) s.gold = null
        else {
          s.food = freeCell()
          if (!s.gold && Math.random() < 0.18) s.gold = { ...freeCell(), ttl: 6 }
        }
        s.interval = Math.max(0.055, 0.14 - s.eaten * 0.0035)
        onScore(s.score)
      }
    }
    draw()
  }, !paused)

  return (
    <div className="flex h-full flex-col">
      <div ref={wrapRef} className="game-surface min-h-0 flex-1 p-3">
        <GameCanvas ref={canvasRef} />
      </div>
      {touch && (
        <TouchPad>
          <PadButton label="Links" onPress={() => turn('left')}>
            <ArrowLeft />
          </PadButton>
          <div className="flex flex-col gap-2">
            <PadButton label="Hoch" onPress={() => turn('up')}>
              <ArrowUp />
            </PadButton>
            <PadButton label="Runter" onPress={() => turn('down')}>
              <ArrowDown />
            </PadButton>
          </div>
          <PadButton label="Rechts" onPress={() => turn('right')}>
            <ArrowRight />
          </PadButton>
        </TouchPad>
      )}
    </div>
  )
}
