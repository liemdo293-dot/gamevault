export const COLS = 10
export const ROWS = 20

export type Shape = number[][]
export const SHAPES: { shape: Shape; color: string }[] = [
  { shape: [[1, 1, 1, 1]], color: '#31b8ff' },
  { shape: [[1, 1], [1, 1]], color: '#ffd35c' },
  { shape: [[0, 1, 0], [1, 1, 1]], color: '#a77bff' },
  { shape: [[1, 0, 0], [1, 1, 1]], color: '#5b7cff' },
  { shape: [[0, 0, 1], [1, 1, 1]], color: '#ff9f43' },
  { shape: [[0, 1, 1], [1, 1, 0]], color: '#3ddc97' },
  { shape: [[1, 1, 0], [0, 1, 1]], color: '#ff5c7a' },
]

export type Board = (string | null)[][]

export const emptyBoard = (): Board => Array.from({ length: ROWS }, () => Array(COLS).fill(null))

export function rotate(s: Shape): Shape {
  return s[0].map((_, x) => s.map((row) => row[x]).reverse())
}

export function collides(board: Board, s: Shape, px: number, py: number): boolean {
  for (let y = 0; y < s.length; y++)
    for (let x = 0; x < s[y].length; x++) {
      if (!s[y][x]) continue
      const bx = px + x
      const by = py + y
      if (bx < 0 || bx >= COLS || by >= ROWS) return true
      if (by >= 0 && board[by][bx]) return true
    }
  return false
}

export function merge(board: Board, s: Shape, px: number, py: number, color: string): Board {
  const b = board.map((r) => r.slice())
  s.forEach((row, y) => row.forEach((v, x) => v && py + y >= 0 && (b[py + y][px + x] = color)))
  return b
}

export function clearLines(board: Board): { board: Board; cleared: number } {
  const kept = board.filter((r) => r.some((c) => !c))
  const cleared = ROWS - kept.length
  const fresh = Array.from({ length: cleared }, () => Array(COLS).fill(null))
  return { board: [...fresh, ...kept], cleared }
}

export const LINE_POINTS = [0, 100, 300, 500, 800]
