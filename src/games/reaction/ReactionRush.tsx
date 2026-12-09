import { useEffect, useRef, useState } from 'react'
import { playSound } from '../../lib/sound'
import { useKeys } from '../hooks'
import type { GameProps } from '../types'

const ROUNDS = 5
type St = 'idle' | 'waiting' | 'go' | 'result' | 'early'

export default function ReactionRush({ paused, onScore, onEnd }: GameProps) {
  const [st, setSt] = useState<St>('idle')
  const [times, setTimes] = useState<number[]>([])
  const [last, setLast] = useState<number | null>(null)
  const [falseStarts, setFalseStarts] = useState(0)
  const goAt = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const done = useRef(false)

  const clear = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => clear, [])

  // Pausing during the wait cancels the round (no free information).
  useEffect(() => {
    if (paused && (st === 'waiting' || st === 'go')) {
      clear()
      setSt('idle')
    }
  }, [paused, st])

  const startRound = () => {
    clear()
    setSt('waiting')
    timer.current = setTimeout(() => {
      goAt.current = performance.now()
      setSt('go')
      playSound('click')
    }, 1200 + Math.random() * 2800)
  }

  const press = () => {
    if (paused || done.current) return
    if (st === 'idle' || st === 'result' || st === 'early') return startRound()
    if (st === 'waiting') {
      // False start: round is invalid and must be repeated.
      clear()
      setFalseStarts((f) => f + 1)
      setSt('early')
      playSound('error')
      return
    }
    if (st === 'go') {
      const t = Math.round(performance.now() - goAt.current)
      const nt = [...times, t]
      setTimes(nt)
      setLast(t)
      const avg = Math.round(nt.reduce((a, b) => a + b, 0) / nt.length)
      onScore(avg)
      playSound('score')
      if (nt.length >= ROUNDS) {
        done.current = true
        setSt('result')
        setTimeout(() => onEnd({ score: avg, won: true, meta: { false_starts: falseStarts } }), 700)
      } else setSt('result')
    }
  }

  useKeys((e) => {
    if (e.key === ' ' || e.key === 'Enter') press()
  })

  const bg = { idle: 'bg-card', waiting: 'bg-[#7a1f35]', go: 'bg-[#1f9d63]', result: 'bg-card', early: 'bg-[#6b4a12]' }[st]
  const best = times.length ? Math.min(...times) : null
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <button onPointerDown={press} className={`game-surface flex flex-1 flex-col items-center justify-center rounded-3xl border border-line text-center transition-colors duration-75 ${bg}`}>
        {st === 'idle' && (
          <>
            <div className="text-3xl font-black">Bereit?</div>
            <div className="mt-2 text-muted">Tippe, um Runde {times.length + 1} von {ROUNDS} zu starten.</div>
          </>
        )}
        {st === 'waiting' && (
          <>
            <div className="text-4xl font-black">Warte auf Grün…</div>
            <div className="mt-2 text-white/70">Nicht zu früh tippen!</div>
          </>
        )}
        {st === 'go' && <div className="text-6xl font-black">JETZT!</div>}
        {st === 'early' && (
          <>
            <div className="text-4xl font-black">Fehlstart!</div>
            <div className="mt-2 text-white/70">Diese Runde zählt nicht. Tippe zum Wiederholen.</div>
          </>
        )}
        {st === 'result' && last !== null && (
          <>
            <div className="text-6xl font-black tabular text-gradient">{last} ms</div>
            <div className="mt-2 text-muted">{times.length < ROUNDS ? 'Tippe für die nächste Runde.' : 'Fertig!'}</div>
          </>
        )}
      </button>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: ROUNDS }).map((_, i) => (
          <div key={i} className={`rounded-xl border p-2 text-center ${times[i] !== undefined ? 'border-accent/40 bg-accent/10' : 'border-line bg-card'}`}>
            <div className="text-[10px] uppercase text-muted">Runde {i + 1}</div>
            <div className="tabular text-sm font-bold">{times[i] !== undefined ? `${times[i]}` : '–'}</div>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-4 text-xs text-muted">
        <span>Bester: {best ?? '–'} ms</span>
        <span>Fehlstarts: {falseStarts}</span>
      </div>
    </div>
  )
}
