import {
  Bomb, Brain, Calendar, Clock, Compass, Crown, Flame, Footprints, Gamepad2, Gem, Grid3x3, Home, Map, Moon, Pickaxe, Play, Puzzle, Star, Swords, Target, Trophy, Worm, Zap,
  type LucideIcon,
} from 'lucide-react'
import type { AchievementIcon as IconName } from '../lib/achievements'

const MAP: Record<IconName, LucideIcon> = {
  play: Play, gamepad: Gamepad2, flame: Flame, trophy: Trophy, puzzle: Puzzle, compass: Compass, crown: Crown, zap: Zap, worm: Worm, grid: Grid3x3, bomb: Bomb,
  brain: Brain, swords: Swords, target: Target, calendar: Calendar, star: Star, clock: Clock, footprints: Footprints, pickaxe: Pickaxe, home: Home, map: Map, gem: Gem, moon: Moon,
}

export function AchievementBadge({ icon, unlocked, size = 52 }: { icon: IconName; unlocked: boolean; size?: number }) {
  const Icon = MAP[icon]
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-2xl border ${unlocked ? 'border-accent/40 text-white' : 'border-line text-muted grayscale'}`}
      style={{
        width: size,
        height: size,
        background: unlocked ? 'linear-gradient(135deg, var(--gv-accent), var(--gv-accent2))' : 'var(--gv-card2)',
        boxShadow: unlocked ? '0 6px 20px -6px var(--gv-accent)' : undefined,
      }}
    >
      <Icon size={size * 0.46} />
    </div>
  )
}
