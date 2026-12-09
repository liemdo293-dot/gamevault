import { motion } from 'framer-motion'
import { Award, CalendarClock, CheckCircle2, Clock, Gamepad2, Gift, Play, Sparkles, Trophy, Zap } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GameArt } from '../components/GameArt'
import { GameCard } from '../components/GameCard'
import { Button } from '../components/ui/Button'
import { Badge, Card, EmptyState, SectionTitle } from '../components/ui/Card'
import { ProgressBar, ProgressRing } from '../components/ui/Progress'
import { GAME_MAP, GAMES, formatScore } from '../games/catalog'
import { ACHIEVEMENTS } from '../lib/achievements'
import { CHALLENGE_MAP } from '../lib/challenges'
import { formatDuration, localDateKey, msUntilLocalMidnight, timeAgo } from '../lib/date'
import { levelInfo } from '../lib/levels'
import { hashString } from '../lib/rng'
import { useVault } from '../lib/state'

function greeting() {
  const h = new Date().getHours()
  if (h < 11) return 'Guten Morgen'
  if (h < 18) return 'Willkommen zurück'
  return 'Guten Abend'
}

function useCountdown() {
  const [ms, setMs] = useState(msUntilLocalMidnight())
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilLocalMidnight()), 30000)
    return () => clearInterval(id)
  }, [])
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  return `${h}h ${m}m`
}

export default function Dashboard() {
  const navigate = useNavigate()
  const profile = useVault((s) => s.profile)
  const games = useVault((s) => s.games)
  const daily = useVault((s) => s.daily)
  const unlockedCount = useVault((s) => Object.keys(s.achievements).length)
  const lv = levelInfo(profile.xp)
  const resetIn = useCountdown()

  // Featured game rotates daily (deterministic by local date).
  const featured = useMemo(() => {
    const pool = GAMES
    return pool[hashString('featured' + localDateKey()) % pool.length]
  }, [])

  const recent = GAMES.filter((g) => games[g.id]?.lastPlayed).sort((a, b) => (games[b.id]!.lastPlayed ?? 0) - (games[a.id]!.lastPlayed ?? 0)).slice(0, 4)
  const played = GAMES.filter((g) => (games[g.id]?.plays ?? 0) > 0).sort((a, b) => games[b.id]!.plays - games[a.id]!.plays)
  const popular = (played.length >= 4 ? played : [...played, ...GAMES.filter((g) => !played.includes(g))]).slice(0, 4)
  const quick = GAMES.filter((g) => g.quick).slice(0, 6)

  const totalMs = Object.values(games).reduce((a, g) => a + g.totalMs, 0)
  const totalPlays = Object.values(games).reduce((a, g) => a + g.plays, 0)
  const top = GAMES.filter((g) => g.scoreOrder === 'desc' && games[g.id]?.best != null).sort((a, b) => (games[b.id]!.best ?? 0) - (games[a.id]!.best ?? 0))[0]

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-card">
        <div className="absolute inset-0 opacity-60">
          <GameArt id={featured.id} className="h-full w-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/85 to-bg/20" />
        <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto]">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-muted">{greeting()},</p>
            <h1 className="mt-1 text-3xl font-black sm:text-4xl">
              {profile.name} <Badge tone="accent" className="align-middle text-xs">{lv.title}</Badge>
            </h1>
            <div className="mt-5 max-w-sm">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="font-semibold">Level {lv.level}</span>
                <span className="tabular text-muted">
                  {lv.into} / {lv.needed} XP
                </span>
              </div>
              <ProgressBar value={lv.progress} height={10} />
            </div>
            <div className="mt-7">
              <Badge tone="accent" className="mb-2">
                <Sparkles size={12} /> Featured Game
              </Badge>
              <h2 className="text-2xl font-extrabold">{featured.title}</h2>
              <p className="mt-1 max-w-md text-sm text-muted">{featured.description}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button size="lg" onClick={() => navigate(`/play/${featured.id}`)}>
                  <Play size={18} className="fill-white" /> Jetzt spielen
                </Button>
                <Button size="lg" variant="secondary" onClick={() => navigate(`/game/${featured.id}`)}>
                  Details
                </Button>
              </div>
            </div>
          </div>
          <div className="glass hidden w-56 flex-col items-center gap-3 self-center rounded-2xl border border-line p-5 lg:flex">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">Level-Fortschritt</div>
            <ProgressRing value={lv.progress} size={120} stroke={10}>
              <div className="text-center">
                <div className="text-3xl font-black">{lv.level}</div>
                <div className="text-[10px] uppercase text-muted">Level</div>
              </div>
            </ProgressRing>
            <div className="text-xs text-muted">{lv.needed - lv.into} XP bis Level {lv.level + 1}</div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-8">
          {/* Continue playing */}
          <section>
            <SectionTitle>Weiterspielen</SectionTitle>
            {recent.length === 0 ? (
              <EmptyState icon={<Gamepad2 size={28} />} title="Noch nichts gespielt" text="Starte ein Spiel – hier erscheinen deine zuletzt gespielten Games." action={<Button onClick={() => navigate('/library')}>Zur Bibliothek</Button>} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {recent.map((g) => (
                  <Card key={g.id} className="flex items-center gap-3 p-3 transition hover:border-accent/40">
                    <GameArt id={g.id} className="h-16 w-24 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{g.title}</div>
                      <div className="text-xs text-muted">{timeAgo(games[g.id]!.lastPlayed!)}</div>
                      <div className="text-xs text-muted">Best: {g.standalone ? '–' : formatScore(g, games[g.id]!.best)}</div>
                    </div>
                    <Button size="icon" aria-label={`${g.title} spielen`} onClick={() => navigate(`/play/${g.id}`)}>
                      <Play size={16} className="fill-white" />
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle action={<button className="text-xs font-semibold text-accent" onClick={() => navigate('/library')}>Alle ansehen</button>}>{played.length ? 'Deine beliebtesten Games' : 'Empfohlen'}</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {popular.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          </section>

          <section>
            <SectionTitle>
              <span className="inline-flex items-center gap-1.5">
                <Zap size={14} className="text-warn" /> Quick Games
              </span>
            </SectionTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {quick.map((g) => (
                <motion.button
                  key={g.id}
                  whileHover={{ y: -3 }}
                  onClick={() => navigate(`/play/${g.id}`)}
                  className="group overflow-hidden rounded-xl border border-line bg-card text-left hover:border-accent/40"
                >
                  <GameArt id={g.id} className="aspect-[5/3] w-full" />
                  <div className="truncate px-3 py-2 text-xs font-semibold">{g.title}</div>
                </motion.button>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          {/* Daily challenges */}
          <section>
            <SectionTitle action={<span className="flex items-center gap-1 text-xs text-muted"><CalendarClock size={13} /> neu in {resetIn}</span>}>Daily Challenges</SectionTitle>
            <div className="space-y-3">
              {daily.items.map((it) => {
                const def = CHALLENGE_MAP[it.id]
                if (!def) return null
                return (
                  <Card key={it.id} className={`p-4 ${it.done ? 'border-good/40' : ''}`}>
                    <div className="flex items-start gap-3">
                      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${it.done ? 'bg-good/15 text-good' : 'bg-accent/15 text-accent'}`}>
                        {it.done ? <CheckCircle2 size={20} /> : <Gift size={20} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{def.text}</div>
                        <div className="mt-2 flex items-center gap-2">
                          <ProgressBar value={it.progress / def.target} height={6} tone={it.done ? 'var(--color-good)' : undefined} />
                          <span className="tabular shrink-0 text-xs text-muted">
                            {def.kind === 'below' ? (it.done ? '✓' : '–') : `${it.progress}/${def.target}`}
                          </span>
                        </div>
                      </div>
                      <Badge tone={it.done ? 'good' : 'accent'}>+{def.reward} XP</Badge>
                    </div>
                    {!it.done && def.gameId && (
                      <button className="mt-3 text-xs font-semibold text-accent hover:underline" onClick={() => navigate(`/play/${def.gameId}`)}>
                        {GAME_MAP[def.gameId]?.title} starten →
                      </button>
                    )}
                  </Card>
                )
              })}
            </div>
          </section>

          {/* Stats */}
          <section>
            <SectionTitle action={<button className="text-xs font-semibold text-accent" onClick={() => navigate('/stats')}>Mehr</button>}>Deine Statistiken</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Clock, label: 'Spielzeit', value: formatDuration(totalMs) },
                { icon: Gamepad2, label: 'Partien', value: totalPlays.toLocaleString('de-DE') },
                { icon: Trophy, label: 'Höchster Score', value: top ? (games[top.id]!.best ?? 0).toLocaleString('de-DE') : '–', sub: top?.title },
                { icon: Award, label: 'Achievements', value: `${unlockedCount}/${ACHIEVEMENTS.length}` },
              ].map(({ icon: Icon, label, value, sub }) => (
                <Card key={label} className="p-4">
                  <Icon size={18} className="text-accent" />
                  <div className="mt-2 text-xl font-extrabold tabular">{value}</div>
                  <div className="text-xs text-muted">{label}</div>
                  {sub && <div className="truncate text-[11px] text-muted/80">{sub}</div>}
                </Card>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
