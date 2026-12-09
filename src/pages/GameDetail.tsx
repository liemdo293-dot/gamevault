import { ArrowLeft, Clock, Gamepad2, Globe, Heart, Play, Plus, Target, Trash2, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { GameArt } from '../components/GameArt'
import { Button } from '../components/ui/Button'
import { Badge, Card, SectionTitle } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/Dialog'
import { formatScore, GAME_MAP } from '../games/catalog'
import { deleteWorld, listWorlds, type WorldSummary } from '../games/pixel-worlds/systems/SaveSystem'
import { formatDuration, timeAgo } from '../lib/date'
import { toggleFavorite } from '../lib/progress'
import { useVault } from '../lib/state'
import NotFound from './NotFound'

function WorldList() {
  const navigate = useNavigate()
  const [worlds, setWorlds] = useState<WorldSummary[] | null>(null)
  const [toDelete, setToDelete] = useState<WorldSummary | null>(null)
  const reload = () => listWorlds().then(setWorlds).catch(() => setWorlds([]))
  useEffect(() => {
    void reload()
  }, [])
  const last = worlds?.[0]
  return (
    <section>
      <SectionTitle>Gespeicherte Welten</SectionTitle>
      {last && (
        <Card className="mb-3 flex items-center gap-3 border-accent/40 p-4">
          <Globe className="text-accent" />
          <div className="min-w-0 flex-1">
            <div className="text-xs uppercase tracking-wider text-muted">Letzte Welt</div>
            <div className="truncate font-semibold">{last.name}</div>
          </div>
          <Button onClick={() => navigate(`/play/pixelworlds?world=${last.id}`)}>
            <Play size={16} className="fill-white" /> Fortsetzen
          </Button>
        </Card>
      )}
      <div className="space-y-2">
        {worlds?.map((w) => (
          <Card key={w.id} className="flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{w.name}</div>
              <div className="text-xs text-muted">
                Seed {w.seed} · {formatDuration(w.playMs)} gespielt · {timeAgo(w.updatedAt)}
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => navigate(`/play/pixelworlds?world=${w.id}`)}>
              Laden
            </Button>
            <Button size="sm" variant="ghost" aria-label={`${w.name} löschen`} onClick={() => setToDelete(w)}>
              <Trash2 size={15} />
            </Button>
          </Card>
        ))}
        {worlds?.length === 0 && <p className="text-sm text-muted">Noch keine Welt erstellt.</p>}
      </div>
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        danger
        title="Welt löschen?"
        text={`„${toDelete?.name}“ wird endgültig gelöscht. Das kann nicht rückgängig gemacht werden.`}
        confirmLabel="Löschen"
        onConfirm={() => toDelete && void deleteWorld(toDelete.id).then(reload)}
      />
    </section>
  )
}

export default function GameDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const meta = GAME_MAP[id]
  const stats = useVault((s) => s.games[id])
  const fav = useVault((s) => s.favorites.includes(id))
  if (!meta) return <NotFound />
  const avg = stats && stats.plays ? stats.scoreSum / Math.max(1, meta.scoreOrder === 'asc' ? stats.wins : stats.plays) : null

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft size={16} /> Zurück
      </button>
      <section className="relative overflow-hidden rounded-3xl border border-line">
        <GameArt id={meta.id} className="aspect-[16/7] w-full sm:aspect-[16/5]" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 sm:p-8">
          <div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge>{meta.category}</Badge>
              <Badge tone={meta.difficulty === 'Leicht' ? 'good' : meta.difficulty === 'Mittel' ? 'warn' : 'bad'}>{meta.difficulty}</Badge>
              {meta.isNew && <Badge tone="new">Neu</Badge>}
            </div>
            <h1 className="text-3xl font-black sm:text-5xl">{meta.title}</h1>
            <p className="mt-1 text-muted">{meta.tagline}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="lg" onClick={() => toggleFavorite(meta.id)} aria-pressed={fav} aria-label="Favorit">
              <Heart size={18} className={fav ? 'fill-bad text-bad' : ''} />
            </Button>
            {meta.standalone && (
              <Button variant="secondary" size="lg" onClick={() => navigate('/play/pixelworlds?new=1')}>
                <Plus size={18} /> Neue Welt
              </Button>
            )}
            <Button size="lg" onClick={() => navigate(`/play/${meta.id}`)}>
              <Play size={20} className="fill-white" /> Spielen
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle>Beschreibung</SectionTitle>
            <p className="leading-relaxed text-muted">{meta.description}</p>
          </Card>
          <div className="grid gap-6 sm:grid-cols-2">
            <Card className="p-6">
              <SectionTitle>Spielregeln</SectionTitle>
              <ul className="space-y-2 text-sm text-muted">
                {meta.rules.map((r) => (
                  <li key={r} className="flex gap-2">
                    <Target size={14} className="mt-0.5 shrink-0 text-accent" /> {r}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <SectionTitle>Steuerung</SectionTitle>
              <ul className="space-y-2 text-sm text-muted">
                {meta.controls.map((r) => (
                  <li key={r} className="flex gap-2">
                    <Gamepad2 size={14} className="mt-0.5 shrink-0 text-accent2" /> {r}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          {meta.standalone && <WorldList />}
        </div>
        <Card className="h-fit p-6">
          <SectionTitle>Deine Statistik</SectionTitle>
          <dl className="grid grid-cols-2 gap-4">
            {[
              { icon: Gamepad2, label: 'Partien', value: stats?.plays ?? 0 },
              { icon: Trophy, label: meta.standalone ? 'Sitzungen' : 'Bestwert', value: meta.standalone ? (stats?.plays ?? 0) : formatScore(meta, stats?.best) },
              { icon: Clock, label: 'Spielzeit', value: formatDuration(stats?.totalMs ?? 0) },
              { icon: Target, label: meta.scoreOrder === 'asc' ? 'Ø Siegeszeit' : 'Ø Score', value: avg !== null && !meta.standalone ? formatScore(meta, Math.round(avg * 10) / 10) : '–' },
              { icon: Trophy, label: 'Siege', value: stats?.wins ?? 0 },
              { icon: Clock, label: 'Zuletzt', value: stats?.lastPlayed ? timeAgo(stats.lastPlayed) : '–' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <dt className="flex items-center gap-1 text-xs text-muted">
                  <Icon size={12} /> {label}
                </dt>
                <dd className="tabular mt-0.5 text-lg font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          <Button size="lg" className="mt-6 w-full" onClick={() => navigate(`/play/${meta.id}`)}>
            <Play size={18} className="fill-white" /> Start
          </Button>
        </Card>
      </div>
    </div>
  )
}
