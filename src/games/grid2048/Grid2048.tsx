import { Flag, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { playSound } from '../../lib/sound'
import { keyToDir, useKeys, useSwipe, type Dir } from '../hooks'
import type { GameProps } from '../types'
import { canMove, move, spawn, SIZE, type Tile } from './logic'

const SAVE_KEY = 'gv-2048-save-v1'
const COLORS: Record<number, [string, string]> = {
  2: ['#2a3150', '#e8ebff'],
  4: ['#333c63', '#e8ebff'],
  8: ['#5b4bd6', '#fff'],
  16: ['#6f55ff', '#fff'],
  32: ['#2f8fe0', '#fff'],
  64: ['#22a6d6', '#fff'],
  128: ['#20b98a', '#fff'],
  256: ['#3ddc97', '#0b2a1d'],
  512: ['#ffb547', '#2a1a00'],
  1024: ['#ff8a3d', '#fff'],
  2048: ['#ff5c8a', '#fff'],
}

interface Snapshot {
  tiles: Tile[]
  score: number
}

export default function Grid2048({ paused, onScore, onEnd, restart }: GameProps) {
  const [tiles, setTiles] = useState<Tile[]>([])
  const [score, setScore] = useState(0)
  const history = useRef<Snapshot[]>([])
  const over = useRef(false)

  useEffect(() => {
    let init: Snapshot | null = null
    if (!restart) {
      try {
        const raw = localStorage.getItem(SAVE_KEY)
        if (raw) init = JSON.parse(raw)
      } catch {
        init = null
      }
    }
    if (!init || !Array.isArray(init.tiles) || !init.tiles.length) init = { tiles: spawn(spawn([])), score: 0 }
    setTiles(init.tiles)
    setScore(init.score)
    onScore(init.score)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // autosave
  useEffect(() => {
    if (!tiles.length || over.current) return
    localStorage.setItem(SAVE_KEY, JSON.stringify({ tiles, score }))
  }, [tiles, score])

  const finish = (t: Tile[], sc: number) => {
    over.current = true
    localStorage.removeItem(SAVE_KEY)
    const maxTile = Math.max(0, ...t.map((x) => x.v))
    onEnd({ score: sc, won: maxTile >= 2048, meta: { max_tile: maxTile } })
  }

  const doMove = (d: Dir) => {
    if (paused || over.current) return
    const r = move(tiles, d)
    if (!r.moved) return
    history.current = [...history.current.slice(-9), { tiles, score }]
    const next = spawn(r.tiles)
    const sc = score + r.gained
    setTiles(next)
    setScore(sc)
    onScore(sc)
    playSound(r.gained ? 'pop' : 'move')
    if (!canMove(next)) setTimeout(() => finish(next, sc), 400)
  }

  const undo = () => {
    const prev = history.current.pop()
    if (!prev || paused || over.current) return
    setTiles(prev.tiles)
    setScore(prev.score)
    onScore(prev.score)
    playSound('click')
  }

  useKeys((e) => {
    const d = keyToDir(e.key)
    if (d) doMove(d)
    if (e.key === 'u' || e.key === 'U' || ((e.ctrlKey || e.metaKey) && e.key === 'z')) undo()
  })
  const boardRef = useRef<HTMLDivElement>(null)
  useSwipe(boardRef, doMove)

  const maxTile = Math.max(0, ...tiles.map((t) => t.v))
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 overflow-y-auto p-4">
      <div className="flex w-full max-w-[440px] items-center justify-between gap-2">
        <div className="rounded-xl bg-card px-4 py-2">
          <div className="text-[10px] uppercase tracking-wider text-muted">Größte Kachel</div>
          <div className="text-lg font-bold tabular">{maxTile}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={undo} disabled={!history.current.length}>
            <Undo2 size={16} /> Rückgängig
          </Button>
          <Button variant="secondary" onClick={() => !over.current && finish(tiles, score)} aria-label="Runde beenden und werten">
            <Flag size={16} />
          </Button>
        </div>
      </div>
      <div ref={boardRef} className="game-surface relative aspect-square w-full max-w-[440px] rounded-2xl bg-[#151a2e] p-2" style={{ maxHeight: 'calc(100dvh - 220px)', maxWidth: 'min(440px, calc(100dvh - 220px))' }}>
        <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-2">
          {Array.from({ length: SIZE * SIZE }).map((_, i) => (
            <div key={i} className="rounded-xl bg-[#1e2540]" />
          ))}
        </div>
        <div className="absolute inset-2">
          {tiles.map((t) => {
            const [bg, fg] = COLORS[t.v] ?? ['#ff3d6e', '#fff']
            return (
              <div
                key={t.id}
                className="absolute p-1 transition-transform duration-100 ease-out"
                style={{ width: '25%', height: '25%', transform: `translate(${t.c * 100}%, ${t.r * 100}%)` }}
              >
                <div
                  key={`${t.id}-${t.v}`}
                  className={`grid h-full w-full place-items-center rounded-xl font-black tabular shadow-lg ${t.isNew ? 'animate-[pop_.18s_ease-out]' : t.merged ? 'animate-[bump_.18s_ease-out]' : ''}`}
                  style={{ background: bg, color: fg, fontSize: t.v >= 1024 ? 'clamp(16px,5vw,28px)' : t.v >= 128 ? 'clamp(18px,6vw,34px)' : 'clamp(20px,7vw,40px)', boxShadow: t.v >= 128 ? `0 0 24px -6px ${bg}` : undefined }}
                >
                  {t.v}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <style>{`@keyframes pop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}@keyframes bump{0%{transform:scale(1)}50%{transform:scale(1.15)}100%{transform:scale(1)}}`}</style>
    </div>
  )
}
