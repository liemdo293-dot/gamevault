import { Heart } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { shuffle } from '../../lib/rng'
import { playSound } from '../../lib/sound'
import { useKeys, useRaf } from '../hooks'
import type { GameProps } from '../types'

const COLORS = [
  { name: 'ROT', hex: '#ff4d6a' },
  { name: 'BLAU', hex: '#3b8cff' },
  { name: 'GRÜN', hex: '#2fd27f' },
  { name: 'GELB', hex: '#ffd23f' },
  { name: 'LILA', hex: '#a76bff' },
  { name: 'ORANGE', hex: '#ff8a2b' },
]

interface Q {
  word: number
  ink: number
  choices: number[]
}

function makeQ(level: number): Q {
  const pool = level < 3 ? 4 : 6
  const ink = Math.floor(Math.random() * pool)
  let word = Math.floor(Math.random() * pool)
  if (Math.random() < 0.8) while (word === ink) word = Math.floor(Math.random() * pool)
  const others = shuffle([...Array(pool).keys()].filter((i) => i !== ink)).slice(0, 3)
  // make sure the word's colour is among the choices to tempt the player
  if (word !== ink && !others.includes(word)) others[0] = word
  return { word, ink, choices: shuffle([ink, ...others]) }
}

export default function ColorRush({ paused, onScore, onEnd }: GameProps) {
  const [q, setQ] = useState<Q>(() => makeQ(1))
  const [lives, setLives] = useState(3)
  const [streak, setStreak] = useState(0)
  const [score, setScore] = useState(0)
  const [answered, setAnswered] = useState(0)
  const [feedback, setFeedback] = useState<null | 'ok' | 'bad'>(null)
  const timeLeft = useRef(1)
  const [bar, setBar] = useState(1)
  const dead = useRef(false)
  const bestStreak = useRef(0)

  const level = 1 + Math.floor(answered / 8)
  const limit = Math.max(1.1, 3.2 - level * 0.25)

  const next = useCallback(() => {
    setQ(makeQ(level))
    timeLeft.current = 1
  }, [level])

  const miss = () => {
    setStreak(0)
    setFeedback('bad')
    playSound('error')
    setLives((l) => {
      const nl = l - 1
      if (nl <= 0 && !dead.current) {
        dead.current = true
        setTimeout(() => onEnd({ score, meta: { max_streak: bestStreak.current } }), 300)
      }
      return nl
    })
    next()
  }

  const answer = (c: number) => {
    if (paused || dead.current) return
    if (c === q.ink) {
      const ns = streak + 1
      bestStreak.current = Math.max(bestStreak.current, ns)
      const mult = Math.min(5, 1 + Math.floor(ns / 5))
      const gained = Math.round((10 + timeLeft.current * 10) * mult)
      setStreak(ns)
      setScore((s) => {
        onScore(s + gained)
        return s + gained
      })
      setAnswered((a) => a + 1)
      setFeedback('ok')
      playSound(ns % 5 === 0 ? 'score' : 'pop')
      next()
    } else miss()
  }

  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(() => setFeedback(null), 180)
    return () => clearTimeout(t)
  }, [feedback, q])

  useKeys((e) => {
    const n = Number(e.key)
    if (n >= 1 && n <= 4) answer(q.choices[n - 1])
  })

  useRaf((dt) => {
    if (dead.current) return
    timeLeft.current -= dt / limit
    if (timeLeft.current <= 0) {
      timeLeft.current = 1
      miss()
    }
    setBar(timeLeft.current)
  }, !paused)

  const mult = Math.min(5, 1 + Math.floor(streak / 5))
  return (
    <div className={`flex h-full flex-col items-center justify-center gap-6 p-4 transition-colors ${feedback === 'bad' ? 'bg-bad/10' : feedback === 'ok' ? 'bg-good/5' : ''}`}>
      <div className="flex w-full max-w-md items-center justify-between">
        <div className="flex gap-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart key={i} size={22} className={i < lives ? 'fill-bad text-bad' : 'text-muted/40'} />
          ))}
        </div>
        <div className="text-sm text-muted">
          Serie <span className="font-bold text-fg">{streak}</span> · <span className="font-bold text-accent">x{mult}</span> · Level {level}
        </div>
      </div>
      <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-card2">
        <div className="h-full rounded-full" style={{ width: `${bar * 100}%`, background: bar < 0.3 ? '#ff5c7a' : 'linear-gradient(90deg,var(--gv-accent),var(--gv-accent2))' }} />
      </div>
      <div className="text-center">
        <div className="text-xs uppercase tracking-widest text-muted">Welche Farbe hat die Schrift?</div>
        <div key={answered + '-' + lives} className="mt-3 text-6xl font-black tracking-wider sm:text-7xl" style={{ color: COLORS[q.ink].hex }}>
          {COLORS[q.word].name}
        </div>
      </div>
      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        {q.choices.map((c, i) => (
          <button
            key={i}
            onPointerDown={(e) => {
              e.preventDefault()
              answer(c)
            }}
            className="game-surface flex h-20 items-center justify-between rounded-2xl border border-white/10 px-4 text-lg font-bold text-white shadow-lg active:scale-95"
            style={{ background: COLORS[c].hex }}
          >
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-sm">{i + 1}</span>
            <span className="drop-shadow">{COLORS[c].name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
