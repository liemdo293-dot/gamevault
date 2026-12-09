import { motion } from 'framer-motion'
import { Heart, Play, Trophy } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatScore, type GameMeta } from '../games/catalog'
import { toggleFavorite } from '../lib/progress'
import { useVault } from '../lib/state'
import { GameArt } from './GameArt'
import { Badge } from './ui/Card'

const diffTone = { Leicht: 'good', Mittel: 'warn', Schwer: 'bad' } as const

export function GameCard({ game, large }: { game: GameMeta; large?: boolean }) {
  const navigate = useNavigate()
  const best = useVault((s) => s.games[game.id]?.best ?? null)
  const fav = useVault((s) => s.favorites.includes(game.id))
  return (
    <motion.article
      layout
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition-shadow hover:border-accent/40 hover:shadow-[0_12px_40px_-12px_var(--gv-accent)] ${large ? 'sm:col-span-2' : ''}`}
    >
      <button className="relative block overflow-hidden text-left" onClick={() => navigate(`/game/${game.id}`)} aria-label={`${game.title} Details`}>
        <GameArt id={game.id} className={`w-full transition duration-300 group-hover:scale-[1.04] ${large ? 'aspect-[2.4/1]' : 'aspect-[5/3]'}`} />
        <div className="absolute left-2 top-2 flex gap-1">
          {game.isNew && <Badge tone="new">Neu</Badge>}
          {game.standalone && <Badge tone="accent">Tablet</Badge>}
        </div>
      </button>
      <button
        onClick={() => toggleFavorite(game.id)}
        aria-label={fav ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
        aria-pressed={fav}
        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-black/40 backdrop-blur transition hover:bg-black/60"
      >
        <Heart size={16} className={fav ? 'fill-bad text-bad' : 'text-white'} />
      </button>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-bold">{game.title}</h3>
            <p className="line-clamp-2 text-xs text-muted">{game.tagline}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge>{game.category}</Badge>
          <Badge tone={diffTone[game.difficulty]}>{game.difficulty}</Badge>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="flex items-center gap-1 text-xs text-muted">
            <Trophy size={13} className="text-warn" /> {game.standalone ? 'Sandbox' : formatScore(game, best)}
          </span>
          <button
            onClick={() => navigate(`/play/${game.id}`)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent-gradient px-3 text-xs font-bold text-white transition hover:brightness-110 active:scale-95"
          >
            <Play size={13} className="fill-white" /> Spielen
          </button>
        </div>
      </div>
    </motion.article>
  )
}
