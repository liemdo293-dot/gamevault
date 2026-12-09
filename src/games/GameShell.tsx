import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Home, Pause, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Badge, Spinner } from '../components/ui/Card'
import { Segmented } from '../components/ui/Controls'
import { GameArt } from '../components/GameArt'
import { ACHIEVEMENT_MAP } from '../lib/achievements'
import { formatDuration } from '../lib/date'
import { recordSession, type SessionSummary } from '../lib/progress'
import { showTouchControls, useSettings } from '../lib/settings'
import { playSound } from '../lib/sound'
import { useVault } from '../lib/state'
import { formatScore, type GameMeta } from './catalog'
import { GAME_COMPONENTS } from './registry'
import type { GameResult } from './types'

/** Unified game state machine shared by all minigames. */
export type Phase = 'menu' | 'ready' | 'playing' | 'paused' | 'gameover' | 'results'

const OPT_KEY = (id: string) => `gv-opts-${id}`

function loadOptions(meta: GameMeta): Record<string, string> {
  const defaults = Object.fromEntries((meta.options ?? []).map((o) => [o.id, o.default]))
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(OPT_KEY(meta.id)) ?? '{}') }
  } catch {
    return defaults
  }
}

export function GameShell({ meta }: { meta: GameMeta }) {
  const navigate = useNavigate()
  useSettings()
  const Comp = GAME_COMPONENTS[meta.id]
  const best = useVault((s) => s.games[meta.id]?.best ?? null)
  const [phase, setPhase] = useState<Phase>('menu')
  const [options, setOptions] = useState(() => loadOptions(meta))
  const [sessionKey, setSessionKey] = useState(0)
  const [score, setScore] = useState(0)
  const [count, setCount] = useState(3)
  const [result, setResult] = useState<{ r: GameResult; summary: SessionSummary; ms: number } | null>(null)
  const playMs = useRef(0)
  const lastTick = useRef(0)
  const ended = useRef(false)
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  // Accumulate active play time only while playing.
  useEffect(() => {
    if (phase !== 'playing') return
    lastTick.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      playMs.current += now - lastTick.current
      lastTick.current = now
    }, 250)
    return () => {
      playMs.current += performance.now() - lastTick.current
      clearInterval(id)
    }
  }, [phase])

  const begin = useCallback(() => {
    playMs.current = 0
    ended.current = false
    setScore(0)
    setResult(null)
    setSessionKey((k) => k + 1)
    if (meta.countdown) {
      setCount(3)
      setPhase('ready')
    } else {
      playSound('start')
      setPhase('playing')
    }
  }, [meta.countdown])

  // 3-2-1 countdown
  useEffect(() => {
    if (phase !== 'ready') return
    if (count <= 0) {
      playSound('start')
      setPhase('playing')
      return
    }
    playSound('move')
    const t = setTimeout(() => setCount((c) => c - 1), 650)
    return () => clearTimeout(t)
  }, [phase, count])

  const onEnd = useCallback(
    (r: GameResult) => {
      if (ended.current) return
      ended.current = true
      // Let the current frame's timer value settle
      const ms = playMs.current + (phaseRef.current === 'playing' ? performance.now() - lastTick.current : 0)
      setPhase('gameover')
      playSound(r.won ? 'win' : 'gameover')
      const summary = recordSession({ gameId: meta.id, score: r.score, won: r.won, ms, meta: r.meta })
      setResult({ r, summary, ms })
      setTimeout(() => setPhase('results'), 1100)
    },
    [meta.id],
  )

  const togglePause = useCallback(() => {
    setPhase((p) => (p === 'playing' ? 'paused' : p === 'paused' ? 'playing' : p))
  }, [])

  // Keyboard: ESC / P pause. Auto-pause when the tab becomes hidden.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') togglePause()
      if ((e.key === 'Enter' || e.key === ' ') && phaseRef.current === 'menu') {
        e.preventDefault()
        begin()
      }
    }
    const onVis = () => {
      if (document.visibilityState === 'hidden' && phaseRef.current === 'playing') setPhase('paused')
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [togglePause, begin])

  const setOpt = (id: string, v: string) => {
    const next = { ...options, [id]: v }
    setOptions(next)
    localStorage.setItem(OPT_KEY(meta.id), JSON.stringify(next))
  }

  const mounted = phase !== 'menu'
  const visibleOptions = (meta.options ?? []).filter((o) => !(o.id === 'level' && options.mode === 'pvp'))

  return (
    <div className="flex h-dvh flex-col bg-bg">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-line px-3 py-2 sm:px-4">
        <Button variant="ghost" size="icon" aria-label="Zurück zur Bibliothek" onClick={() => navigate('/library')}>
          <ArrowLeft size={18} />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{meta.title}</div>
          <div className="text-xs text-muted">Bestwert: {formatScore(meta, best)}</div>
        </div>
        {mounted && (
          <div className="rounded-xl bg-card2 px-3 py-1.5 text-right">
            <div className="text-[10px] uppercase tracking-wider text-muted">Score</div>
            <div className="tabular text-lg font-bold leading-none">{meta.scoreOrder === 'asc' ? formatScore(meta, score) : score.toLocaleString('de-DE')}</div>
          </div>
        )}
        {mounted && phase !== 'results' && (
          <>
            <Button variant="secondary" size="icon" aria-label={phase === 'paused' ? 'Fortsetzen' : 'Pause'} onClick={togglePause} disabled={phase !== 'playing' && phase !== 'paused'}>
              {phase === 'paused' ? <Play size={18} /> : <Pause size={18} />}
            </Button>
            <Button variant="secondary" size="icon" aria-label="Neustart" onClick={begin}>
              <RotateCcw size={18} />
            </Button>
          </>
        )}
      </div>

      {/* Stage */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {mounted && (
          <Suspense
            fallback={
              <div className="grid h-full place-items-center">
                <Spinner />
              </div>
            }
          >
            <div className={`h-full transition ${phase === 'paused' || phase === 'results' ? 'blur-sm' : ''}`}>
              <Comp key={sessionKey} paused={phase !== 'playing'} options={options} touch={showTouchControls()} restart={sessionKey > 1} onScore={setScore} onEnd={onEnd} />
            </div>
          </Suspense>
        )}

        <AnimatePresence>
          {phase === 'menu' && (
            <motion.div key="menu" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-0 overflow-y-auto p-4">
              <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-6 text-center">
                <div className="w-full overflow-hidden rounded-2xl border border-line glow">
                  <GameArt id={meta.id} className="aspect-[5/3] w-full" />
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold">{meta.title}</h1>
                  <p className="mt-1 text-muted">{meta.tagline}</p>
                </div>
                {visibleOptions.map((o) => (
                  <div key={o.id} className="flex flex-col items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted">{o.label}</span>
                    <Segmented value={options[o.id]} options={o.choices} onChange={(v) => setOpt(o.id, v)} />
                  </div>
                ))}
                <Button size="lg" onClick={begin} className="w-full max-w-xs">
                  <Play size={20} /> Spielen
                </Button>
                <ul className="w-full space-y-1 rounded-xl border border-line bg-card/60 p-4 text-left text-sm text-muted">
                  {meta.controls.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}

          {phase === 'ready' && (
            <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 grid place-items-center bg-black/30">
              <motion.div key={count} initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-8xl font-black text-gradient">
                {count > 0 ? count : 'GO'}
              </motion.div>
            </motion.div>
          )}

          {phase === 'paused' && (
            <motion.div key="paused" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-black/50 p-4">
              <div className="glass flex w-full max-w-xs flex-col gap-3 rounded-2xl border border-line p-6 text-center">
                <div className="text-2xl font-extrabold">Pausiert</div>
                <Button onClick={togglePause}>
                  <Play size={18} /> Fortsetzen
                </Button>
                <Button variant="secondary" onClick={begin}>
                  <RotateCcw size={18} /> Neustart
                </Button>
                <Button variant="ghost" onClick={() => navigate('/library')}>
                  <Home size={18} /> Zur Bibliothek
                </Button>
              </div>
            </motion.div>
          )}

          {phase === 'gameover' && (
            <motion.div key="go" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 grid place-items-center bg-black/40">
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="text-5xl font-black sm:text-6xl">
                {result?.r.won ? <span className="text-good">GEWONNEN!</span> : <span className="text-gradient">GAME OVER</span>}
              </motion.div>
            </motion.div>
          )}

          {phase === 'results' && result && (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center overflow-y-auto bg-black/55 p-4">
              <motion.div initial={{ y: 20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} className="glass w-full max-w-sm rounded-2xl border border-line p-6 text-center">
                <div className="text-sm font-semibold uppercase tracking-widest text-muted">Ergebnis</div>
                <div className="mt-2 text-5xl font-black tabular text-gradient">{formatScore(meta, result.r.score)}</div>
                {meta.scoreOrder === 'asc' && !result.r.won && <div className="mt-1 text-xs text-muted">Nur gewonnene Runden zählen als Bestzeit.</div>}
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {result.summary.newBest && (
                    <Badge tone="warn">
                      <Trophy size={12} /> Neuer Rekord!
                    </Badge>
                  )}
                  <Badge tone="accent">
                    <Sparkles size={12} /> +{result.summary.xp} XP
                  </Badge>
                  <Badge>{formatDuration(result.ms)}</Badge>
                </div>
                <div className="mt-3 text-sm text-muted">Bestwert: {formatScore(meta, best)}</div>
                {result.summary.unlocked.length > 0 && (
                  <div className="mt-4 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm">
                    {result.summary.unlocked.map((id) => (
                      <div key={id}>🏆 {ACHIEVEMENT_MAP[id]?.title}</div>
                    ))}
                  </div>
                )}
                <div className="mt-6 grid gap-2">
                  <Button size="lg" onClick={begin}>
                    <RotateCcw size={18} /> Nochmal spielen
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="secondary" onClick={() => setPhase('menu')}>
                      Menü
                    </Button>
                    <Button variant="secondary" onClick={() => navigate('/library')}>
                      Bibliothek
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
