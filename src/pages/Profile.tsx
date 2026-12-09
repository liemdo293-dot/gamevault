import { Check, Clock, Gamepad2, Pencil, Trophy } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AchievementBadge } from '../components/AchievementIcon'
import { Avatar, AVATARS } from '../components/Avatar'
import { GameArt } from '../components/GameArt'
import { Button } from '../components/ui/Button'
import { Badge, Card, EmptyState, SectionTitle } from '../components/ui/Card'
import { Dialog } from '../components/ui/Dialog'
import { ProgressBar } from '../components/ui/Progress'
import { formatScore, GAMES } from '../games/catalog'
import { ACHIEVEMENTS } from '../lib/achievements'
import { formatDuration, timeAgo } from '../lib/date'
import { levelInfo } from '../lib/levels'
import { updateProfile } from '../lib/progress'
import { useVault } from '../lib/state'

export default function Profile() {
  const navigate = useNavigate()
  const profile = useVault((s) => s.profile)
  const games = useVault((s) => s.games)
  const favorites = useVault((s) => s.favorites)
  const achievements = useVault((s) => s.achievements)
  const lv = levelInfo(profile.xp)
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)

  const totalMs = Object.values(games).reduce((a, g) => a + g.totalMs, 0)
  const plays = Object.values(games).reduce((a, g) => a + g.plays, 0)
  const recent = GAMES.filter((g) => games[g.id]?.lastPlayed).sort((a, b) => games[b.id]!.lastPlayed! - games[a.id]!.lastPlayed!).slice(0, 5)
  const unlocked = ACHIEVEMENTS.filter((a) => achievements[a.id]).sort((a, b) => achievements[b.id] - achievements[a.id])
  const records = GAMES.filter((g) => !g.standalone && games[g.id]?.best != null)

  const save = () => {
    const n = name.trim().slice(0, 20)
    updateProfile({ name: n || 'Player', avatar })
    setEdit(false)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="rounded-full p-1 bg-accent-gradient">
            <Avatar id={profile.avatar} size={104} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-black">{profile.name}</h1>
              <Badge tone="accent">{lv.title}</Badge>
            </div>
            <div className="mt-1 text-sm text-muted">Mitglied seit {new Date(profile.createdAt).toLocaleDateString('de-DE')}</div>
            <div className="mt-4 max-w-md">
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-semibold">Level {lv.level}</span>
                <span className="tabular text-muted">
                  {lv.into}/{lv.needed} XP · gesamt {profile.xp.toLocaleString('de-DE')} XP
                </span>
              </div>
              <ProgressBar value={lv.progress} height={10} />
            </div>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setName(profile.name)
              setAvatar(profile.avatar)
              setEdit(true)
            }}
          >
            <Pencil size={16} /> Bearbeiten
          </Button>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: Gamepad2, label: 'Partien', value: plays },
            { icon: Clock, label: 'Spielzeit', value: formatDuration(totalMs) },
            { icon: Trophy, label: 'Achievements', value: `${unlocked.length}/${ACHIEVEMENTS.length}` },
            { icon: Trophy, label: 'Rekorde', value: records.length },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-line bg-card2/60 p-3">
              <Icon size={16} className="text-accent" />
              <div className="tabular mt-1 text-lg font-extrabold">{value}</div>
              <div className="text-xs text-muted">{label}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle>Lieblingsspiele</SectionTitle>
          {favorites.length === 0 ? (
            <p className="text-sm text-muted">Markiere Spiele mit dem Herz, um sie hier zu sehen.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {GAMES.filter((g) => favorites.includes(g.id)).map((g) => (
                <button key={g.id} onClick={() => navigate(`/game/${g.id}`)} className="overflow-hidden rounded-xl border border-line text-left hover:border-accent/40">
                  <GameArt id={g.id} className="aspect-[5/3] w-full" />
                  <div className="truncate px-2 py-1.5 text-xs font-semibold">{g.title}</div>
                </button>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5">
          <SectionTitle>Zuletzt gespielt</SectionTitle>
          {recent.length === 0 ? (
            <p className="text-sm text-muted">Noch keine Spiele gespielt.</p>
          ) : (
            <ul className="space-y-2">
              {recent.map((g) => (
                <li key={g.id} className="flex items-center gap-3">
                  <GameArt id={g.id} className="h-10 w-16 rounded-lg" />
                  <span className="flex-1 truncate text-sm font-medium">{g.title}</span>
                  <span className="text-xs text-muted">{timeAgo(games[g.id]!.lastPlayed!)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <SectionTitle action={<button className="text-xs font-semibold text-accent" onClick={() => navigate('/achievements')}>Alle</button>}>Achievements</SectionTitle>
          {unlocked.length === 0 ? (
            <EmptyState icon={<Trophy size={24} />} title="Noch keine Achievements" text="Spiele eine Runde, um dein erstes freizuschalten." />
          ) : (
            <div className="flex flex-wrap gap-3">
              {unlocked.slice(0, 12).map((a) => (
                <div key={a.id} className="flex w-20 flex-col items-center gap-1 text-center" title={a.desc}>
                  <AchievementBadge icon={a.icon} unlocked size={48} />
                  <span className="text-[11px] leading-tight">{a.title}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5">
          <SectionTitle>Persönliche Rekorde</SectionTitle>
          {records.length === 0 ? (
            <p className="text-sm text-muted">Noch keine Rekorde.</p>
          ) : (
            <ul className="divide-y divide-line">
              {records.map((g) => (
                <li key={g.id} className="flex justify-between py-2 text-sm">
                  <span>{g.title}</span>
                  <span className="tabular font-semibold">{formatScore(g, games[g.id]!.best)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Dialog
        open={edit}
        onClose={() => setEdit(false)}
        title="Profil bearbeiten"
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setEdit(false)}>
              Abbrechen
            </Button>
            <Button onClick={save}>
              <Check size={16} /> Speichern
            </Button>
          </>
        }
      >
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted" htmlFor="pname">
          Benutzername
        </label>
        <input
          id="pname"
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 h-11 w-full rounded-xl border border-line bg-card px-3 text-fg outline-none focus:border-accent"
        />
        <div className="mt-5 text-xs font-semibold uppercase tracking-wider text-muted">Avatar</div>
        <div className="mt-2 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {AVATARS.map((a) => (
            <button key={a.id} onClick={() => setAvatar(a.id)} aria-label={a.name} aria-pressed={avatar === a.id} className={`rounded-full p-1 transition ${avatar === a.id ? 'bg-accent-gradient' : 'hover:bg-card2'}`}>
              <Avatar id={a.id} size={56} />
            </button>
          ))}
        </div>
      </Dialog>
    </div>
  )
}
