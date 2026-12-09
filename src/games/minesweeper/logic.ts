export interface Cell {
  mine: boolean
  n: number
  open: boolean
  flag: boolean
}

export const LEVELS = {
  easy: { w: 9, h: 9, mines: 10 },
  medium: { w: 16, h: 16, mines: 40 },
  hard: { w: 30, h: 16, mines: 99 },
}

export function neighbors(w: number, h: number, i: number): number[] {
  const x = i % w
  const y = Math.floor(i / w)
  const out: number[] = []
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx)
    }
  return out
}

export function emptyGrid(w: number, h: number): Cell[] {
  return Array.from({ length: w * h }, () => ({ mine: false, n: 0, open: false, flag: false }))
}

/** Places mines avoiding the first clicked cell and its neighbours. */
export function placeMines(grid: Cell[], w: number, h: number, mines: number, safe: number, rnd = Math.random): Cell[] {
  const g = grid.map((c) => ({ ...c, mine: false, n: 0 }))
  const forbidden = new Set([safe, ...neighbors(w, h, safe)])
  const candidates = g.map((_, i) => i).filter((i) => !forbidden.has(i))
  for (let k = 0; k < mines && candidates.length; k++) {
    const j = Math.floor(rnd() * candidates.length)
    g[candidates[j]].mine = true
    candidates.splice(j, 1)
  }
  g.forEach((c, i) => (c.n = neighbors(w, h, i).filter((j) => g[j].mine).length))
  return g
}

/** Opens a cell with flood fill. Returns new grid and whether a mine exploded. */
export function reveal(grid: Cell[], w: number, h: number, start: number): { grid: Cell[]; boom: boolean } {
  const g = grid.slice()
  if (g[start].open || g[start].flag) return { grid, boom: false }
  if (g[start].mine) {
    g[start] = { ...g[start], open: true }
    return { grid: g, boom: true }
  }
  const stack = [start]
  while (stack.length) {
    const i = stack.pop()!
    if (g[i].open || g[i].flag) continue
    g[i] = { ...g[i], open: true }
    if (g[i].n === 0) for (const j of neighbors(w, h, i)) if (!g[j].open && !g[j].mine) stack.push(j)
  }
  return { grid: g, boom: false }
}

export function isWon(grid: Cell[]): boolean {
  return grid.every((c) => c.mine || c.open)
}
