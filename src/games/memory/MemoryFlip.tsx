import {
  Atom, Bird, Bomb, Bug, Cherry, Cloud, Crown, Dice5, Fish, Flower2, Gamepad2, Gem, Ghost, Globe, Heart, Joystick, Leaf, Moon, Mountain, Orbit, Puzzle, Rocket, Satellite, Shell,
  Shield, Snowflake, Sparkles, Sprout, Star, Sun, Swords, Telescope, TreePine, Trophy, Waves, Zap, type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { shuffle } from '../../lib/rng'
import { playSound } from '../../lib/sound'
import type { GameProps } from '../types'

const DECKS: Record<string, { icons: LucideIcon[]; back: string; colors: string[] }> = {
  cosmos: { icons: [Rocket, Star, Moon, Sun, Orbit, Satellite, Sparkles, Atom, Telescope, Globe, Zap, Cloud], back: 'linear-gradient(135deg,#2b1f6b,#0f2b5c)', colors: ['#a77bff', '#31b8ff', '#ffd35c', '#ff9f43'] },
  nature: { icons: [Leaf, Flower2, TreePine, Bird, Fish, Bug, Mountain, Snowflake, Cherry, Sprout, Waves, Shell], back: 'linear-gradient(135deg,#14532d,#0f3b3b)', colors: ['#3ddc97', '#ffd35c', '#ff5c8a', '#31b8ff'] },
  arcade: { icons: [Gamepad2, Ghost, Joystick, Trophy, Crown, Heart, Gem, Bomb, Swords, Shield, Dice5, Puzzle], back: 'linear-gradient(135deg,#5b1340,#2b1f6b)', colors: ['#ff5c8a', '#ffb547', '#a77bff', '#3ddc97'] },
}

interface CardT {
  id: number
  sym: number
  open: boolean
  done: boolean
}

export default function MemoryFlip({ paused, onScore, onEnd, options }: GameProps) {
  const [cols, rows] = (options.size ?? '4x4').split('x').map(Number)
  const deck = DECKS[options.deck] ?? DECKS.cosmos
  const pairs = (cols * rows) / 2
  const [cards, setCards] = useState<CardT[]>(() =>
    shuffle(Array.from({ length: pairs * 2 }, (_, i) => ({ id: i, sym: i % pairs, open: false, done: false }))),
  )
  const [moves, setMoves] = useState(0)
  const [time, setTime] = useState(0)
  const [started, setStarted] = useState(false)
  const lock = useRef(false)
  const finished = useRef(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => {
    if (!started || paused || finished.current) return
    const t0 = performance.now() - time * 1000
    const id = setInterval(() => {
      const s = (performance.now() - t0) / 1000
      setTime(s)
      onScore(Math.round(s * 10) / 10)
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, paused])

  const flip = (idx: number) => {
    if (paused || lock.current || finished.current) return
    const c = cards[idx]
    if (c.open || c.done) return
    setStarted(true)
    const next = cards.map((x, i) => (i === idx ? { ...x, open: true } : x))
    const opened = next.filter((x) => x.open && !x.done)
    setCards(next)
    playSound('move')
    if (opened.length === 2) {
      setMoves((m) => m + 1)
      lock.current = true
      const [a, b] = opened
      if (a.sym === b.sym) {
        timers.current.push(
          setTimeout(() => {
            const done = next.map((x) => (x.sym === a.sym ? { ...x, done: true, open: true } : x))
            setCards(done)
            lock.current = false
            playSound('score')
            if (done.every((x) => x.done)) {
              finished.current = true
              const score = Math.round(time * 10) / 10 || 0.1
              timers.current.push(setTimeout(() => onEnd({ score, won: true, meta: { wins: 1 } }), 450))
            }
          }, 280),
        )
      } else {
        timers.current.push(
          setTimeout(() => {
            setCards((cs) => cs.map((x) => (x.done ? x : { ...x, open: false })))
            lock.current = false
          }, 750),
        )
      }
    }
  }

  const found = cards.filter((c) => c.done).length / 2
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <div className="flex gap-3 text-sm">
        <span className="rounded-xl bg-card px-3 py-2 font-semibold tabular">Züge: {moves}</span>
        <span className="rounded-xl bg-card px-3 py-2 font-semibold tabular">Paare: {found}/{pairs}</span>
        <span className="rounded-xl bg-card px-3 py-2 font-semibold tabular">{time.toFixed(1)} s</span>
      </div>
      <div className="grid w-full gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, maxWidth: `min(${cols * 120}px, calc((100dvh - 200px) * ${cols / rows}))` }}>
        {cards.map((c, i) => {
          const Icon = deck.icons[c.sym]
          const shown = c.open || c.done
          return (
            <button key={c.id} onClick={() => flip(i)} aria-label={shown ? 'Karte offen' : 'Karte verdeckt'} className="aspect-[3/4] [perspective:600px]">
              <div className="relative h-full w-full transition-transform duration-300 [transform-style:preserve-3d]" style={{ transform: shown ? 'rotateY(180deg)' : undefined }}>
                <div className="absolute inset-0 grid place-items-center rounded-xl border border-white/10 [backface-visibility:hidden]" style={{ background: deck.back }}>
                  <div className="h-1/3 w-1/3 rotate-45 rounded-md border-2 border-white/25" />
                </div>
                <div
                  className={`absolute inset-0 grid place-items-center rounded-xl border [backface-visibility:hidden] [transform:rotateY(180deg)] ${c.done ? 'border-good/60 bg-[#18233a]' : 'border-white/15 bg-[#1f2944]'}`}
                >
                  <Icon className="h-1/2 w-1/2" style={{ color: deck.colors[c.sym % deck.colors.length] }} strokeWidth={1.8} />
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
