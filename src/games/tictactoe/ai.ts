export type Mark = 'X' | 'O' | null
export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

export function winner(b: Mark[]): { mark: Mark; line: number[] } | null {
  for (const l of LINES) {
    const [a, c, d] = l
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { mark: b[a], line: l }
  }
  return null
}

export const isFull = (b: Mark[]) => b.every(Boolean)

function minimax(b: Mark[], turn: 'X' | 'O', me: 'X' | 'O', depth: number): number {
  const w = winner(b)
  if (w) return w.mark === me ? 10 - depth : depth - 10
  if (isFull(b)) return 0
  const scores: number[] = []
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue
    b[i] = turn
    scores.push(minimax(b, turn === 'X' ? 'O' : 'X', me, depth + 1))
    b[i] = null
  }
  return turn === me ? Math.max(...scores) : Math.min(...scores)
}

/** Best move via full minimax search (tic-tac-toe is small enough). */
export function bestMove(b: Mark[], me: 'X' | 'O'): number {
  let best = -Infinity
  let move = -1
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue
    const copy = b.slice()
    copy[i] = me
    const s = minimax(copy, me === 'X' ? 'O' : 'X', me, 1)
    if (s > best) {
      best = s
      move = i
    }
  }
  return move
}

/** Difficulty: chance to play the optimal move; otherwise a sensible heuristic move. */
export function aiMove(b: Mark[], me: 'X' | 'O', level: 'easy' | 'normal' | 'hard', rnd = Math.random): number {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
  const optimal = level === 'hard' ? 1 : level === 'normal' ? 0.75 : 0.35
  if (rnd() < optimal) return bestMove(b, me)
  // heuristic: win if possible, else block, else center/corner/random
  const opp = me === 'X' ? 'O' : 'X'
  for (const who of [me, opp] as const)
    for (const i of free) {
      const c = b.slice()
      c[i] = who
      if (winner(c)) return i
    }
  if (!b[4] && rnd() < 0.5) return 4
  return free[Math.floor(rnd() * free.length)]
}
