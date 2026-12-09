import { Award, Clock, Gamepad2, Percent, Timer, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { DailyBars, RankBars } from '../components/Charts'
import { Card, EmptyState, SectionTitle } from '../components/ui/Card'
import { ProgressBar } from '../components/ui/Progress'
import { formatScore, GAMES } from '../games/catalog'
import { ACHIEVEMENTS } from '../lib/achievements'
import { formatDuration, localDateKey, timeAgo } from '../lib/date'
import { useVault } from '../lib/state'

export default function Stats() {
  const games = useVault((s) => s.games)
  const sessions = useVault((s) => s.sessions)
  const activity = useVault((s) => s.activity)
  const ach = useVault((s) => s.achievements)

  const totals = useMemo(() => {
    const all = Object.values(games)
    const plays = all.reduce((a, g) => a + g.plays, 0)
    const wins = all.reduce((a, g) => a + g.wins, 0)
    const ms = all.reduce((a, g) => a + g.totalMs, 0)
    return { plays, wins, ms, avgSession: plays ? ms / plays : 0 }
  }, [games])

  const days = useMemo(() => {
    const out: { key: string; short: string; value: number; sub?: string }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = localDateKey(d)
      const list = sessions.filter((s) => localDateKey(new Date(s.ts)) === key)
      out.push({ key: d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }), short: `${d.getDate()}.`, value: list.length, sub: formatDuration(list.reduce((a, s) => a + s.ms, 0)) })
    }
    return out
  }, [sessions])

  const most = GAMES.filter((g) => (games[g.id]?.plays ?? 0) > 0)
    .map((g) => ({ label: g.title, value: games[g.id]!.plays }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)
  const timeByGame = GAMES.filter((g) => (games[g.id]?.totalMs ?? 0) > 0)
    .map((g) => ({ label: g.title, value: games[g.id]!.totalMs }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)

  const achCount = Object.keys(ach).length

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl font-black">Statistiken</h1>
        <p className="text-sm text-muted">Alle Werte stammen aus deinen echten Spielrunden.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { icon: Clock, label: 'Gesamtspielzeit', value: formatDuration(totals.ms) },
          { icon: Gamepad2, label: 'Partien', value: totals.plays.toLocaleString('de-DE') },
          { icon: Trophy, label: 'Gewonnen', value: totals.wins.toLocaleString('de-DE') },
          { icon: Percent, label: 'Siegquote', value: totals.plays ? `${Math.round((totals.wins / totals.plays) * 100)}%` : '–' },
          { icon: Timer, label: 'Ø Rundendauer', value: totals.plays ? formatDuration(totals.avgSession) : '–' },
          { icon: Award, label: 'Achievements', value: `${achCount}/${ACHIEVEMENTS.length}` },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label} className="p-4">
            <Icon size={18} className="text-accent" />
            <div className="tabular mt-2 text-xl font-extrabold">{value}</div>
            <div className="text-xs text-muted">{label}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <SectionTitle>Partien pro Tag · letzte 14 Tage</SectionTitle>
          <DailyBars data={days} label="Partien pro Tag in den letzten 14 Tagen" />
        </Card>
        <Card className="p-5">
          <SectionTitle>Meistgespielte Spiele</SectionTitle>
          {most.length ? <RankBars items={most} format={(v) => `${v} Partien`} /> : <p className="text-sm text-muted">Noch keine Daten.</p>}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <div className="p-5 pb-0">
            <SectionTitle>Persönliche Rekorde & Durchschnitt</SectionTitle>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted">
                <tr className="border-b border-line">
                  <th className="px-5 py-2 font-semibold">Spiel</th>
                  <th className="px-3 py-2 text-right font-semibold">Partien</th>
                  <th className="px-3 py-2 text-right font-semibold">Siege</th>
                  <th className="px-3 py-2 text-right font-semibold">Rekord</th>
                  <th className="px-3 py-2 text-right font-semibold">Ø Score</th>
                  <th className="px-5 py-2 text-right font-semibold">Zeit</th>
                </tr>
              </thead>
              <tbody>
                {GAMES.map((g) => {
                  const st = games[g.id]
                  const avgBase = g.scoreOrder === 'asc' ? st?.wins : st?.plays
                  return (
                    <tr key={g.id} className="border-b border-line/60 last:border-0">
                      <td className="px-5 py-2.5 font-medium">{g.title}</td>
                      <td className="tabular px-3 py-2.5 text-right">{st?.plays ?? 0}</td>
                      <td className="tabular px-3 py-2.5 text-right">{st?.wins ?? 0}</td>
                      <td className="tabular px-3 py-2.5 text-right">{g.standalone ? '–' : formatScore(g, st?.best)}</td>
                      <td className="tabular px-3 py-2.5 text-right text-muted">{st && avgBase && !g.standalone ? formatScore(g, Math.round((st.scoreSum / avgBase) * 10) / 10) : '–'}</td>
                      <td className="tabular px-5 py-2.5 text-right text-muted">{formatDuration(st?.totalMs ?? 0)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle>Spielzeit nach Spiel</SectionTitle>
            {timeByGame.length ? <RankBars items={timeByGame} format={formatDuration} /> : <p className="text-sm text-muted">Noch keine Daten.</p>}
          </Card>
          <Card className="p-5">
            <SectionTitle>Achievement-Fortschritt</SectionTitle>
            <div className="mb-2 flex justify-between text-sm">
              <span>
                {achCount} von {ACHIEVEMENTS.length}
              </span>
              <span className="text-muted">{Math.round((achCount / ACHIEVEMENTS.length) * 100)}%</span>
            </div>
            <ProgressBar value={achCount / ACHIEVEMENTS.length} />
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <SectionTitle>Letzte Aktivitäten</SectionTitle>
        {activity.length === 0 ? (
          <EmptyState icon={<Gamepad2 size={24} />} title="Noch keine Aktivitäten" />
        ) : (
          <ul className="divide-y divide-line">
            {activity.slice(0, 15).map((a, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate">
                  {a.type === 'achievement' ? '🏆 ' : a.type === 'level' ? '⬆️ ' : a.type === 'challenge' ? '🎯 ' : '🎮 '}
                  {a.text}
                </span>
                <span className="shrink-0 text-xs text-muted">{timeAgo(a.ts)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
