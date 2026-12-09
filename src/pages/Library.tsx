import { AnimatePresence } from 'framer-motion'
import { Filter, Heart, SearchX, SortAsc } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GameCard } from '../components/GameCard'
import { EmptyState } from '../components/ui/Card'
import { Select } from '../components/ui/Controls'
import { CATEGORIES, GAMES, type Category, type Difficulty } from '../games/catalog'
import { useVault } from '../lib/state'

type Sort = 'popular' | 'recent' | 'name' | 'new'

export default function Library() {
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const [cat, setCat] = useState<Category | 'all'>('all')
  const [diff, setDiff] = useState<Difficulty | 'all'>('all')
  const [sort, setSort] = useState<Sort>('popular')
  const [favOnly, setFavOnly] = useState(false)
  const stats = useVault((s) => s.games)
  const favorites = useVault((s) => s.favorites)

  const list = useMemo(() => {
    let l = GAMES.filter((g) => (cat === 'all' || g.category === cat) && (diff === 'all' || g.difficulty === diff) && (!favOnly || favorites.includes(g.id)))
    if (q) l = l.filter((g) => `${g.title} ${g.category} ${g.tagline}`.toLowerCase().includes(q))
    const plays = (id: string) => stats[id]?.plays ?? 0
    const last = (id: string) => stats[id]?.lastPlayed ?? 0
    l = [...l].sort((a, b) => {
      switch (sort) {
        case 'popular':
          return plays(b.id) - plays(a.id) || GAMES.indexOf(a) - GAMES.indexOf(b)
        case 'recent':
          return last(b.id) - last(a.id)
        case 'name':
          return a.title.localeCompare(b.title)
        case 'new':
          return Number(!!b.isNew) - Number(!!a.isNew)
      }
    })
    return l
  }, [q, cat, diff, sort, favOnly, stats, favorites])

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">Spielebibliothek</h1>
          <p className="text-sm text-muted">{GAMES.length} Spiele · alle offline spielbar</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFavOnly((f) => !f)}
            aria-pressed={favOnly}
            className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium ${favOnly ? 'border-bad/50 bg-bad/10 text-bad' : 'border-line bg-card2'}`}
          >
            <Heart size={16} className={favOnly ? 'fill-bad' : ''} /> Favoriten
          </button>
          <Select<Difficulty | 'all'>
            label="Schwierigkeit"
            icon={<Filter size={15} className="text-muted" />}
            value={diff}
            onChange={setDiff}
            options={[
              { value: 'all', label: 'Alle Stufen' },
              { value: 'Leicht', label: 'Leicht' },
              { value: 'Mittel', label: 'Mittel' },
              { value: 'Schwer', label: 'Schwer' },
            ]}
          />
          <Select<Sort>
            label="Sortierung"
            icon={<SortAsc size={15} className="text-muted" />}
            value={sort}
            onChange={setSort}
            options={[
              { value: 'popular', label: 'Beliebtheit' },
              { value: 'recent', label: 'Zuletzt gespielt' },
              { value: 'name', label: 'Name A–Z' },
              { value: 'new', label: 'Neu zuerst' },
            ]}
          />
        </div>
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {(['all', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${cat === c ? 'bg-accent text-white shadow-[0_6px_20px_-8px_var(--gv-accent)]' : 'bg-card2 text-muted hover:text-fg'}`}
          >
            {c === 'all' ? 'Alle' : c}
          </button>
        ))}
      </div>

      {q && (
        <div className="mb-4 text-sm text-muted">
          Suche: „{params.get('q')}“ ·{' '}
          <button className="text-accent hover:underline" onClick={() => setParams({})}>
            zurücksetzen
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <EmptyState icon={<SearchX size={28} />} title="Keine Spiele gefunden" text="Passe Suche oder Filter an." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          <AnimatePresence>
            {list.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
