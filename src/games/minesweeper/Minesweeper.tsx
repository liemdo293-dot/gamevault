import { Bomb, Flag, Pickaxe, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { playSound } from '../../lib/sound'
import type { GameProps } from '../types'
import { emptyGrid, isWon, LEVELS, neighbors, placeMines, reveal, type Cell } from './logic'

const NUM_COLORS = ['', '#31b8ff', '#3ddc97', '#ff5c7a', '#a77bff', '#ff9f43', '#22d3ee', '#f5f6ff', '#939bb2']

export default function Minesweeper({ paused, onScore, onEnd, options }: GameProps) {
  const lv = LEVELS[(options.level as keyof typeof LEVELS) ?? 'easy'] ?? LEVELS.easy
  const { w, h, mines } = lv
  const [grid, setGrid] = useState<Cell[]>(() => emptyGrid(w, h))
  const [started, setStarted] = useState(false)
  const [state, setState] = useState<'play' | 'won' | 'lost'>('play')
  const [flagMode, setFlagMode] = useState(false)
  const [time, setTime] = useState(0)
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressed = useRef(false)

  useEffect(() => {
    if (!started || paused || state !== 'play') return
    const t0 = performance.now() - time * 1000
    const id = setInterval(() => {
      const s = (performance.now() - t0) / 1000
      setTime(s)
      onScore(Math.round(s * 10) / 10)
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, paused, state])

  useEffect(() => () => {
    if (pressTimer.current) clearTimeout(pressTimer.current)
  }, [])

  const end = (g: Cell[], won: boolean) => {
    const final = Math.round(time * 10) / 10 || 0.1
    setState(won ? 'won' : 'lost')
    setGrid(won ? g.map((c) => (c.mine ? { ...c, flag: true } : c)) : g.map((c) => (c.mine ? { ...c, open: true } : c)))
    playSound(won ? 'win' : 'gameover')
    setTimeout(() => onEnd({ score: final, won, meta: won ? { wins: 1 } : {} }), won ? 500 : 900)
  }

  const open = (i: number) => {
    if (paused || state !== 'play') return
    let g = grid
    if (!started) {
      g = placeMines(g, w, h, mines, i)
      setStarted(true)
    }
    const c = g[i]
    if (c.flag) return
    if (c.open) {
      // chord: open neighbours if flags match number
      const nb = neighbors(w, h, i)
      if (c.n > 0 && nb.filter((j) => g[j].flag).length === c.n) {
        let boom = false
        for (const j of nb) {
          const r = reveal(g, w, h, j)
          g = r.grid
          boom ||= r.boom
        }
        setGrid(g)
        if (boom) return end(g, false)
        if (isWon(g)) end(g, true)
        else playSound('move')
      }
      return
    }
    const r = reveal(g, w, h, i)
    setGrid(r.grid)
    if (r.boom) return end(r.grid, false)
    if (isWon(r.grid)) return end(r.grid, true)
    playSound('pop')
  }

  const flag = (i: number) => {
    if (paused || state !== 'play' || grid[i].open) return
    setGrid((g) => g.map((c, j) => (j === i ? { ...c, flag: !c.flag } : c)))
    playSound('move')
  }

  const flags = grid.filter((c) => c.flag).length
  const cellSize = `min(34px, calc((100vw - 32px) / ${Math.min(w, 16)}), calc((100dvh - 220px) / ${h}))`

  return (
    <div className="flex h-full flex-col items-center gap-3 p-3">
      <div className="flex w-full max-w-xl items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-sm font-semibold tabular">
          <Bomb size={16} className="text-bad" /> {mines - flags}
        </div>
        <button
          onClick={() => setFlagMode((f) => !f)}
          aria-pressed={flagMode}
          className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${flagMode ? 'border-warn/60 bg-warn/15 text-warn' : 'border-line bg-card2'}`}
        >
          {flagMode ? <Flag size={16} /> : <Pickaxe size={16} />} {flagMode ? 'Flaggen-Modus' : 'Aufdecken'}
        </button>
        <div className="flex items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-sm font-semibold tabular">
          <Timer size={16} className="text-accent2" /> {time.toFixed(1)}s
        </div>
      </div>
      <div className="max-w-full overflow-auto rounded-xl border border-line bg-[#0f1424] p-2">
        <div className="game-surface grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${w}, ${cellSize})` }} onContextMenu={(e) => e.preventDefault()}>
          {grid.map((c, i) => (
            <button
              key={i}
              aria-label={c.open ? (c.mine ? 'Mine' : `${c.n}`) : c.flag ? 'Flagge' : 'verdeckt'}
              className={`grid aspect-square place-items-center rounded-[5px] text-[clamp(11px,2.2vw,16px)] font-black ${
                c.open ? (c.mine ? 'bg-bad/70' : 'bg-[#1a2136]') : 'bg-[#34416a] hover:bg-[#3e4d7d] active:bg-[#2a3556] shadow-[inset_0_-2px_0_rgba(0,0,0,.25)]'
              }`}
              style={{ color: NUM_COLORS[c.n] }}
              onPointerDown={(e) => {
                if (e.pointerType !== 'mouse') {
                  longPressed.current = false
                  pressTimer.current = setTimeout(() => {
                    longPressed.current = true
                    flag(i)
                    navigator.vibrate?.(20)
                  }, 420)
                }
              }}
              onPointerUp={() => pressTimer.current && clearTimeout(pressTimer.current)}
              onPointerLeave={() => pressTimer.current && clearTimeout(pressTimer.current)}
              onClick={() => {
                if (longPressed.current) {
                  longPressed.current = false
                  return
                }
                if (flagMode) flag(i)
                else open(i)
              }}
              onContextMenu={(e) => {
                e.preventDefault()
                flag(i)
              }}
            >
              {c.open ? (c.mine ? <Bomb size={14} /> : c.n || '') : c.flag ? <Flag size={14} className="text-warn" /> : ''}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted">Rechtsklick oder langes Drücken setzt eine Flagge.</p>
    </div>
  )
}
