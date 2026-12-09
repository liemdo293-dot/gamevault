import { ArrowDown, ArrowLeft, ArrowRight, ChevronsDown, RotateCw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { playSound } from '../../lib/sound'
import { GameCanvas, PadButton, TouchPad } from '../GameCanvas'
import { useFixedCanvas, useKeys, useRaf } from '../hooks'
import type { GameProps } from '../types'
import { clearLines, collides, COLS, emptyBoard, LINE_POINTS, merge, rotate, ROWS, SHAPES, type Board, type Shape } from './logic'

const C = 28
const W = COLS * C + 150
const H = ROWS * C

function bag(): number[] {
  const a = [0, 1, 2, 3, 4, 5, 6]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function BlockDrop({ paused, onScore, onEnd, touch }: GameProps) {
  const { canvasRef, ctxRef } = useFixedCanvas(W, H)
  const g = useRef({
    board: emptyBoard() as Board,
    queue: [...bag(), ...bag()],
    cur: { shape: [[1]] as Shape, color: '', x: 0, y: 0 },
    score: 0,
    lines: 0,
    level: 1,
    acc: 0,
    dead: false,
    maxCombo: 0,
    flash: 0,
  })

  const spawn = () => {
    const s = g.current
    if (s.queue.length < 8) s.queue.push(...bag())
    const i = s.queue.shift()!
    const sh = SHAPES[i]
    s.cur = { shape: sh.shape, color: sh.color, x: Math.floor((COLS - sh.shape[0].length) / 2), y: -1 }
    if (collides(s.board, s.cur.shape, s.cur.x, s.cur.y + 1)) {
      s.dead = true
      onEnd({ score: s.score, meta: { lines: s.lines, max_combo: s.maxCombo } })
    }
  }

  const lock = () => {
    const s = g.current
    s.board = merge(s.board, s.cur.shape, s.cur.x, s.cur.y, s.cur.color)
    const r = clearLines(s.board)
    s.board = r.board
    if (r.cleared) {
      s.lines += r.cleared
      s.score += LINE_POINTS[r.cleared] * s.level
      s.maxCombo = Math.max(s.maxCombo, r.cleared)
      s.level = Math.floor(s.lines / 10) + 1
      s.flash = 0.25
      playSound(r.cleared >= 4 ? 'win' : 'score')
    } else playSound('move')
    onScore(s.score)
    spawn()
  }

  const move = (dx: number) => {
    const s = g.current
    if (!collides(s.board, s.cur.shape, s.cur.x + dx, s.cur.y)) s.cur.x += dx
  }
  const rot = () => {
    const s = g.current
    const r = rotate(s.cur.shape)
    for (const k of [0, -1, 1, -2, 2]) {
      if (!collides(s.board, r, s.cur.x + k, s.cur.y)) {
        s.cur.shape = r
        s.cur.x += k
        playSound('move')
        return
      }
    }
  }
  const soft = () => {
    const s = g.current
    if (!collides(s.board, s.cur.shape, s.cur.x, s.cur.y + 1)) {
      s.cur.y++
      s.score += 1
      onScore(s.score)
    } else lock()
    s.acc = 0
  }
  const hard = () => {
    const s = g.current
    let d = 0
    while (!collides(s.board, s.cur.shape, s.cur.x, s.cur.y + 1)) {
      s.cur.y++
      d++
    }
    s.score += d * 2
    lock()
  }

  const act = (fn: () => void) => () => {
    if (paused || g.current.dead) return
    fn()
    draw()
  }

  useKeys((e) => {
    if (paused || g.current.dead) return
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': move(-1); break
      case 'ArrowRight': case 'd': case 'D': move(1); break
      case 'ArrowUp': case 'w': case 'W': case 'x': rot(); break
      case 'ArrowDown': case 's': case 'S': soft(); break
      case ' ': hard(); break
      default: return
    }
    draw()
  })

  const cell = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, alpha = 1) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x + 1, y + 1, C - 2, C - 2, 5)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.28)'
    ctx.fillRect(x + 4, y + 3, C - 8, 4)
    ctx.globalAlpha = 1
  }

  const draw = () => {
    const ctx = ctxRef.current
    if (!ctx) return
    const s = g.current
    ctx.fillStyle = '#0b0f1c'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#10162a'
    ctx.fillRect(0, 0, COLS * C, H)
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath()
      ctx.moveTo(x * C, 0)
      ctx.lineTo(x * C, H)
      ctx.stroke()
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath()
      ctx.moveTo(0, y * C)
      ctx.lineTo(COLS * C, y * C)
      ctx.stroke()
    }
    s.board.forEach((row, y) => row.forEach((c, x) => c && cell(ctx, x * C, y * C, c)))
    // ghost
    let gy = s.cur.y
    while (!collides(s.board, s.cur.shape, s.cur.x, gy + 1)) gy++
    s.cur.shape.forEach((row, y) => row.forEach((v, x) => v && gy + y >= 0 && cell(ctx, (s.cur.x + x) * C, (gy + y) * C, s.cur.color, 0.18)))
    s.cur.shape.forEach((row, y) => row.forEach((v, x) => v && s.cur.y + y >= 0 && cell(ctx, (s.cur.x + x) * C, (s.cur.y + y) * C, s.cur.color)))
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${s.flash})`
      ctx.fillRect(0, 0, COLS * C, H)
    }
    // side panel
    const px = COLS * C + 18
    ctx.fillStyle = '#939bb2'
    ctx.font = '600 12px system-ui'
    ctx.fillText('NÄCHSTER', px, 24)
    const next = SHAPES[s.queue[0]]
    next.shape.forEach((row, y) => row.forEach((v, x) => v && cell(ctx, px + x * C, 36 + y * C, next.color)))
    const stat = (label: string, val: string, y: number) => {
      ctx.fillStyle = '#939bb2'
      ctx.font = '600 12px system-ui'
      ctx.fillText(label, px, y)
      ctx.fillStyle = '#f5f6ff'
      ctx.font = '800 24px system-ui'
      ctx.fillText(val, px, y + 28)
    }
    stat('SCORE', s.score.toLocaleString('de-DE'), 150)
    stat('LEVEL', String(s.level), 220)
    stat('REIHEN', String(s.lines), 290)
  }

  useEffect(() => {
    spawn()
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useRaf((dt) => {
    const s = g.current
    if (s.dead) return
    s.flash = Math.max(0, s.flash - dt)
    s.acc += dt
    const interval = Math.max(0.07, 0.8 - (s.level - 1) * 0.07)
    if (s.acc >= interval) {
      s.acc = 0
      if (!collides(s.board, s.cur.shape, s.cur.x, s.cur.y + 1)) s.cur.y++
      else lock()
    }
    draw()
  }, !paused)

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 p-3">
        <GameCanvas ref={canvasRef} />
      </div>
      {touch && (
        <TouchPad>
          <PadButton label="Links" onPress={act(() => move(-1))}>
            <ArrowLeft />
          </PadButton>
          <PadButton label="Rechts" onPress={act(() => move(1))}>
            <ArrowRight />
          </PadButton>
          <PadButton label="Drehen" onPress={act(rot)}>
            <RotateCw />
          </PadButton>
          <PadButton label="Schneller" onPress={act(soft)}>
            <ArrowDown />
          </PadButton>
          <PadButton label="Fallen lassen" onPress={act(hard)}>
            <ChevronsDown />
          </PadButton>
        </TouchPad>
      )}
    </div>
  )
}
