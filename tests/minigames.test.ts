import { describe, expect, it } from 'vitest'
import { canMove, move, spawn, type Tile } from '../src/games/grid2048/logic'
import { emptyGrid, isWon, neighbors, placeMines, reveal } from '../src/games/minesweeper/logic'
import { aiMove, bestMove, winner, type Mark } from '../src/games/tictactoe/ai'
import { clearLines, collides, emptyBoard, rotate, COLS, ROWS } from '../src/games/blockdrop/logic'
import { mulberry32 } from '../src/lib/rng'

const t = (v: number, r: number, c: number, id = r * 4 + c + 1): Tile => ({ id, v, r, c })

describe('2048', () => {
  it('merges equal tiles once per move', () => {
    const res = move([t(2, 0, 0), t(2, 0, 1), t(2, 0, 2), t(2, 0, 3)], 'left')
    expect(res.moved).toBe(true)
    expect(res.gained).toBe(8)
    const row = res.tiles.filter((x) => x.r === 0).sort((a, b) => a.c - b.c)
    expect(row.map((x) => x.v)).toEqual([4, 4])
  })
  it('reports no movement when nothing can slide', () => {
    expect(move([t(2, 0, 0), t(4, 0, 1)], 'left').moved).toBe(false)
  })
  it('detects a stuck board', () => {
    const tiles: Tile[] = []
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) tiles.push(t((r + c) % 2 ? 2 : 4, r, c))
    expect(canMove(tiles)).toBe(false)
  })
  it('spawns into an empty cell', () => {
    const out = spawn([t(2, 0, 0)], mulberry32(1))
    expect(out).toHaveLength(2)
    expect(out[1].r * 4 + out[1].c).not.toBe(0)
  })
})

describe('Minesweeper', () => {
  it('keeps the first click and its neighbours safe', () => {
    const w = 9, h = 9
    const g = placeMines(emptyGrid(w, h), w, h, 10, 40, mulberry32(7))
    expect(g.filter((c) => c.mine)).toHaveLength(10)
    for (const i of [40, ...neighbors(w, h, 40)]) expect(g[i].mine).toBe(false)
  })
  it('flood-reveals and detects a win', () => {
    const w = 3, h = 3
    let g = emptyGrid(w, h)
    g[8].mine = true
    g = g.map((c, i) => ({ ...c, n: neighbors(w, h, i).filter((j) => g[j].mine).length }))
    const res = reveal(g, w, h, 0)
    expect(res.boom).toBe(false)
    expect(isWon(res.grid)).toBe(true)
  })
})

describe('Tic Tac Toe AI', () => {
  it('detects a winner', () => {
    const b: Mark[] = ['X', 'X', 'X', null, 'O', 'O', null, null, null]
    expect(winner(b)?.mark).toBe('X')
  })
  it('takes an immediate win and blocks the opponent', () => {
    expect(bestMove(['O', 'O', null, 'X', 'X', null, null, null, null], 'O')).toBe(2)
    expect(bestMove(['X', 'X', null, null, 'O', null, null, null, null], 'O')).toBe(2)
  })
  it('hard AI never loses against random play', () => {
    const rnd = mulberry32(3)
    for (let game = 0; game < 40; game++) {
      const b: Mark[] = Array(9).fill(null)
      let turn: 'X' | 'O' = game % 2 ? 'X' : 'O'
      while (!winner(b) && b.some((c) => !c)) {
        if (turn === 'O') b[aiMove(b, 'O', 'hard', rnd)] = 'O'
        else {
          const free = b.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0)
          b[free[Math.floor(rnd() * free.length)]] = 'X'
        }
        turn = turn === 'X' ? 'O' : 'X'
      }
      expect(winner(b)?.mark).not.toBe('X')
    }
  })
})

describe('Block Drop', () => {
  it('clears full lines and keeps the board size', () => {
    const b = emptyBoard()
    b[ROWS - 1] = Array(COLS).fill('#fff')
    b[ROWS - 2][0] = '#000'
    const res = clearLines(b)
    expect(res.cleared).toBe(1)
    expect(res.board).toHaveLength(ROWS)
    expect(res.board[ROWS - 1][0]).toBe('#000')
  })
  it('rotates four times back to the start and collides with walls', () => {
    const s = [[1, 1, 0], [0, 1, 1]]
    expect(rotate(rotate(rotate(rotate(s))))).toEqual(s)
    expect(collides(emptyBoard(), s, -1, 0)).toBe(true)
    expect(collides(emptyBoard(), s, 0, 0)).toBe(false)
  })
})
