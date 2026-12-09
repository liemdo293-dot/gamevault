export interface GameResult {
  score: number
  won?: boolean
  /** Game specific counters, see progress.ts (max_* keeps maximum, rest summed). */
  meta?: Record<string, number>
}

export interface GameProps {
  paused: boolean
  options: Record<string, string>
  touch: boolean
  /** true when the round was restarted inside the same session (do not resume saves) */
  restart: boolean
  onScore: (score: number) => void
  onEnd: (result: GameResult) => void
}

export interface StandaloneGameProps {
  onExit: () => void
}
