export const MAX_LEVEL = 100

/** XP needed to go from `level` to `level + 1`. */
export function xpForNext(level: number): number {
  return 80 + (level - 1) * 20
}

export function levelInfo(totalXp: number) {
  let level = 1
  let rest = Math.max(0, Math.floor(totalXp))
  while (level < MAX_LEVEL && rest >= xpForNext(level)) {
    rest -= xpForNext(level)
    level++
  }
  const needed = level >= MAX_LEVEL ? 0 : xpForNext(level)
  return { level, into: rest, needed, progress: needed ? rest / needed : 1, title: levelTitle(level) }
}

const TITLES: [number, string][] = [
  [100, 'Mythic'],
  [75, 'Legend'],
  [50, 'Grandmaster'],
  [35, 'Elite'],
  [25, 'Veteran'],
  [15, 'Challenger'],
  [10, 'Adventurer'],
  [5, 'Player'],
  [1, 'Rookie'],
]

export function levelTitle(level: number): string {
  for (const [min, t] of TITLES) if (level >= min) return t
  return 'Rookie'
}
