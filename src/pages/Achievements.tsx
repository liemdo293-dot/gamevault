import { Lock } from 'lucide-react'
import { AchievementBadge } from '../components/AchievementIcon'
import { Card } from '../components/ui/Card'
import { ProgressBar } from '../components/ui/Progress'
import { ACHIEVEMENTS } from '../lib/achievements'
import { useVault, getState } from '../lib/state'

export default function Achievements() {
  const unlocked = useVault((s) => s.achievements)
  useVault((s) => s.counters)
  const s = getState()
  const count = Object.keys(unlocked).length
  const groups = ['Vault', 'Games', 'Pixel Worlds'] as const
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">Achievements</h1>
          <p className="text-sm text-muted">Alle Erfolge werden durch echte Spielereignisse freigeschaltet.</p>
        </div>
        <Card className="w-full max-w-xs p-4">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-semibold">
              {count} / {ACHIEVEMENTS.length} freigeschaltet
            </span>
            <span className="text-muted">{Math.round((count / ACHIEVEMENTS.length) * 100)}%</span>
          </div>
          <ProgressBar value={count / ACHIEVEMENTS.length} />
        </Card>
      </div>
      {groups.map((g) => (
        <section key={g}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-muted">{g}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ACHIEVEMENTS.filter((a) => a.group === g).map((a) => {
              const done = !!unlocked[a.id]
              const [cur, max] = a.progress(s)
              return (
                <Card key={a.id} className={`flex items-center gap-4 p-4 ${done ? 'border-accent/30' : ''}`}>
                  <AchievementBadge icon={a.icon} unlocked={done} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {a.title} {!done && <Lock size={12} className="text-muted" />}
                    </div>
                    <div className="text-xs text-muted">{a.desc}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <ProgressBar value={Math.min(1, cur / max)} height={5} />
                      <span className="tabular shrink-0 text-[11px] text-muted">{done ? `+${a.xp} XP` : `${Math.min(cur, max)}/${max}`}</span>
                    </div>
                    {done && <div className="mt-1 text-[11px] text-muted">Freigeschaltet am {new Date(unlocked[a.id]).toLocaleDateString('de-DE')}</div>}
                  </div>
                </Card>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
