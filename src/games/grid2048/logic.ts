export type Dir = 'up' | 'down' | 'left' | 'right'
export interface Tile {
  id: number
  v: number
  r: number
  c: number
  merged?: boolean
  isNew?: boolean
}
export const SIZE = 4

let idc = 1
export const nextId = () => idc++

export function spawn(tiles: Tile[], rnd = Math.random): Tile[] {
  const free: [number, number][] = []
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!tiles.some((t) => t.r === r && t.c === c)) free.push([r, c])
  if (!free.length) return tiles
  const [r, c] = free[Math.floor(rnd() * free.length)]
  return [...tiles, { id: nextId(), v: rnd() < 0.9 ? 2 : 4, r, c, isNew: true }]
}

export function move(tiles: Tile[], dir: Dir): { tiles: Tile[]; moved: boolean; gained: number } {
  const out: Tile[] = []
  let gained = 0
  let moved = false
  for (let line = 0; line < SIZE; line++) {
    // collect the tiles of this line, ordered from the edge we move towards
    const lineTiles = tiles
      .filter((t) => (dir === 'left' || dir === 'right' ? t.r === line : t.c === line))
      .map((t) => ({ ...t, merged: false, isNew: false }))
      .sort((a, b) => {
        const ka = dir === 'left' || dir === 'right' ? a.c : a.r
        const kb = dir === 'left' || dir === 'right' ? b.c : b.r
        return dir === 'left' || dir === 'up' ? ka - kb : kb - ka
      })
    const placed: Tile[] = []
    for (const t of lineTiles) {
      const prev = placed[placed.length - 1]
      if (prev && !prev.merged && prev.v === t.v) {
        prev.v *= 2
        prev.merged = true
        gained += prev.v
        moved = true
        continue
      }
      placed.push(t)
    }
    placed.forEach((t, i) => {
      const pos = dir === 'left' || dir === 'up' ? i : SIZE - 1 - i
      const nr = dir === 'left' || dir === 'right' ? line : pos
      const nc = dir === 'left' || dir === 'right' ? pos : line
      if (t.r !== nr || t.c !== nc) moved = true
      out.push({ ...t, r: nr, c: nc })
    })
  }
  return { tiles: out, moved, gained }
}

export function canMove(tiles: Tile[]): boolean {
  if (tiles.length < SIZE * SIZE) return true
  const at = (r: number, c: number) => tiles.find((t) => t.r === r && t.c === c)?.v
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const v = at(r, c)
      if (v === at(r, c + 1) || v === at(r + 1, c)) return true
    }
  return false
}
