import { Circle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { playSound } from '../../lib/sound'
import { useKeys } from '../hooks'
import type { GameProps } from '../types'
import { aiMove, isFull, winner, type Mark } from './ai'

const ROUNDS = 5

export default function TicTacToe({ paused, onScore, onEnd, options }: GameProps) {
  const pvp = options.mode === 'pvp'
  const level = (options.level as 'easy' | 'normal' | 'hard') ?? 'normal'
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null))
  const [round, setRound] = useState(1)
  const [turn, setTurn] = useState<'X' | 'O'>('X')
  const [tally, setTally] = useState({ x: 0, o: 0, d: 0 })
  const [msg, setMsg] = useState<string | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const over = useRef(false)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const starter = (r: number): 'X' | 'O' => (r % 2 === 1 ? 'X' : 'O')
  const w = winner(board)

  const finishRound = (b: Mark[]) => {
    const res = winner(b)
    const t = { ...tally }
    if (res?.mark === 'X') t.x++
    else if (res?.mark === 'O') t.o++
    else t.d++
    setTally(t)
    const score = t.x * 100 + t.d * 30
    onScore(score)
    setMsg(res ? (res.mark === 'X' ? (pvp ? 'X gewinnt!' : 'Du gewinnst!') : pvp ? 'O gewinnt!' : 'KI gewinnt!') : 'Unentschieden')
    playSound(res ? (res.mark === 'X' ? 'win' : 'error') : 'move')
    timers.current.push(
      setTimeout(() => {
        if (round >= ROUNDS) {
          over.current = true
          onEnd({ score, won: t.x > t.o, meta: { rounds_won: t.x, ...(pvp ? {} : { cpu_wins: t.x }) } })
          return
        }
        const nr = round + 1
        setRound(nr)
        setBoard(Array(9).fill(null))
        setTurn(starter(nr))
        setMsg(null)
      }, 1300),
    )
  }

  const play = (i: number, who: 'X' | 'O') => {
    if (board[i] || winner(board) || over.current) return
    const b = board.slice()
    b[i] = who
    setBoard(b)
    playSound('pop')
    if (winner(b) || isFull(b)) finishRound(b)
    else setTurn(who === 'X' ? 'O' : 'X')
  }

  // CPU turn
  useEffect(() => {
    if (pvp || turn !== 'O' || paused || msg || over.current) return
    const t = setTimeout(() => play(aiMove(board, 'O', level), 'O'), 450)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, paused, msg, board])

  const click = (i: number) => {
    if (paused || msg) return
    if (!pvp && turn !== 'X') return
    play(i, turn)
  }

  useKeys((e) => {
    const n = Number(e.key)
    if (n >= 1 && n <= 9) click(n - 1)
  })

  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="rounded-xl bg-card px-3 py-2 font-semibold">Runde {round}/{ROUNDS}</span>
        <span className="rounded-xl bg-[#31b8ff]/15 px-3 py-2 font-semibold text-[#31b8ff]">{pvp ? 'X' : 'Du'}: {tally.x}</span>
        <span className="rounded-xl bg-card px-3 py-2 font-semibold text-muted">Remis: {tally.d}</span>
        <span className="rounded-xl bg-[#ff5c8a]/15 px-3 py-2 font-semibold text-[#ff5c8a]">{pvp ? 'O' : 'KI'}: {tally.o}</span>
      </div>
      <div className="h-6 text-center font-semibold">{msg ?? (pvp ? `${turn} ist am Zug` : turn === 'X' ? 'Dein Zug' : 'KI denkt …')}</div>
      <div className="grid aspect-square w-full max-w-[min(380px,calc(100dvh-260px))] grid-cols-3 gap-2">
        {board.map((m, i) => {
          const hl = w?.line.includes(i)
          return (
            <button
              key={i}
              onClick={() => click(i)}
              aria-label={`Feld ${i + 1}${m ? ` ${m}` : ''}`}
              className={`grid place-items-center rounded-2xl border transition ${hl ? 'border-warn bg-warn/15 shadow-[0_0_24px_-6px_#ffb547]' : 'border-line bg-card hover:bg-card2'}`}
            >
              {m === 'X' && <X className="h-3/5 w-3/5 text-[#31b8ff] drop-shadow-[0_0_10px_#31b8ff]" strokeWidth={2.6} />}
              {m === 'O' && <Circle className="h-1/2 w-1/2 text-[#ff5c8a] drop-shadow-[0_0_10px_#ff5c8a]" strokeWidth={2.8} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
