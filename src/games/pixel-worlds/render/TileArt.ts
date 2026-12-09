import { mulberry32 } from '../../../lib/rng'
import { TILE } from '../constants'
import { ITEMS } from '../systems/Items'
import { T } from '../world/Tiles'

// All tile and item graphics are generated procedurally as 16x16 pixel art.
export const VARIANTS = 4
type Px = (x: number, y: number, c: string) => void
type Painter = (px: Px, rnd: () => number, ctx: CanvasRenderingContext2D) => void

const pick = <T,>(rnd: () => number, arr: T[]) => arr[Math.floor(rnd() * arr.length)]

function fill(px: Px, c: string) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, c)
}
function speckle(px: Px, rnd: () => number, colors: string[], density: number) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (rnd() < density) px(x, y, pick(rnd, colors))
}

const dirt: Painter = (px, rnd) => {
  fill(px, '#8a5a35')
  speckle(px, rnd, ['#74492a', '#9b6a41', '#6b4226'], 0.28)
  for (let i = 0; i < 2; i++) {
    const x = Math.floor(rnd() * 14)
    const y = Math.floor(rnd() * 14)
    px(x, y, '#7d7f8a')
    px(x + 1, y, '#8f919c')
  }
}
const stoneBase = (base: string, dark: string, light: string): Painter => (px, rnd) => {
  fill(px, base)
  speckle(px, rnd, [dark, light], 0.18)
  // cracks
  let x = Math.floor(rnd() * 16)
  let y = 0
  for (let i = 0; i < 7; i++) {
    px(x, y, dark)
    y += 1 + Math.floor(rnd() * 2)
    x += Math.floor(rnd() * 3) - 1
    if (x < 0 || x > 15) break
  }
  for (let i = 0; i < 3; i++) {
    const sx = Math.floor(rnd() * 13)
    const sy = Math.floor(rnd() * 13)
    px(sx, sy, light)
    px(sx + 1, sy, light)
  }
}
const stone = stoneBase('#6f7486', '#5a5f70', '#868ca0')
const deep = stoneBase('#4b4f63', '#3a3d4f', '#5d6278')
const ore = (base: Painter, c: string, hi: string): Painter => (px, rnd, ctx) => {
  base(px, rnd, ctx)
  for (let i = 0; i < 5; i++) {
    const x = 1 + Math.floor(rnd() * 13)
    const y = 1 + Math.floor(rnd() * 13)
    px(x, y, c)
    px(x + 1, y, c)
    px(x, y + 1, c)
    px(x + 1, y + 1, hi)
  }
}

const PAINTERS: Record<number, Painter> = {
  [T.DIRT]: dirt,
  [T.GRASS]: (px, rnd, ctx) => {
    dirt(px, rnd, ctx)
    for (let x = 0; x < 16; x++) {
      const h = 3 + Math.floor(rnd() * 3)
      for (let y = 0; y < h; y++) px(x, y, y === 0 ? '#7be07a' : y < h - 1 ? '#4cc35a' : '#3aa04a')
      if (rnd() < 0.3) px(x, 0, '#9ff09a')
    }
  },
  [T.MOSS]: (px, rnd, ctx) => {
    dirt(px, rnd, ctx)
    for (let x = 0; x < 16; x++) {
      const h = 2 + Math.floor(rnd() * 3)
      for (let y = 0; y < h; y++) px(x, y, y === 0 ? '#5dd6ff' : '#3a63b8')
    }
    for (let i = 0; i < 4; i++) px(Math.floor(rnd() * 16), 4 + Math.floor(rnd() * 10), '#5dd6ff')
  },
  [T.STONE]: stone,
  [T.DEEPSTONE]: deep,
  [T.COAL]: ore(stone, '#22242c', '#4a4d58'),
  [T.COPPER]: ore(stone, '#d9824a', '#ffb07a'),
  [T.IRON]: ore(stone, '#c9b9a8', '#f2e8dc'),
  [T.GOLD]: ore(deep, '#ffcf4a', '#fff0a0'),
  [T.AMETHYST]: ore(deep, '#a86bff', '#e2c6ff'),
  [T.SAND]: (px, rnd) => {
    fill(px, '#e3c77d')
    speckle(px, rnd, ['#d4b466', '#f0d898', '#c9a95a'], 0.3)
  },
  [T.SANDSTONE]: (px, rnd) => {
    for (let y = 0; y < 16; y++) {
      const c = y % 5 === 0 ? '#b88d4b' : y % 5 === 2 ? '#d6b06c' : '#c79f5a'
      for (let x = 0; x < 16; x++) px(x, y, rnd() < 0.08 ? '#a87d3f' : c)
    }
  },
  [T.SNOW]: (px, rnd) => {
    fill(px, '#eef4ff')
    speckle(px, rnd, ['#d6e4f7', '#ffffff', '#c9d9f0'], 0.25)
  },
  [T.ICE]: (px, rnd) => {
    fill(px, '#9fd8ff')
    speckle(px, rnd, ['#8ccbf5', '#b5e3ff'], 0.2)
    const o = Math.floor(rnd() * 8)
    for (let i = 0; i < 6; i++) px(o + i, 12 - i * 2 < 0 ? 0 : 12 - i * 2, '#ffffff')
  },
  [T.WATER]: (px, rnd) => {
    fill(px, 'rgba(46,120,210,0.62)')
    speckle(px, rnd, ['rgba(90,160,240,0.6)'], 0.08)
  },
  [T.LOG]: (px, rnd) => {
    for (let x = 3; x < 13; x++) for (let y = 0; y < 16; y++) px(x, y, x === 3 || x === 12 ? '#5e3b1f' : (x + Math.floor(y / 3 + rnd())) % 3 === 0 ? '#6b4426' : '#7a4f2a')
    px(6, Math.floor(rnd() * 14), '#93633a')
    px(9, Math.floor(rnd() * 14), '#93633a')
  },
  [T.LEAVES]: (px, rnd) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (rnd() < 0.86) px(x, y, pick(rnd, ['#2e9b48', '#3dbb5a', '#237a39', '#2e9b48']))
    for (let i = 0; i < 5; i++) px(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#6fdc6f')
  },
  [T.PINE]: (px, rnd) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (rnd() < 0.88) px(x, y, pick(rnd, ['#2c6e52', '#3a8a64', '#215a43']))
    for (let i = 0; i < 4; i++) px(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#eef4ff')
  },
  [T.PLANKS]: (px, rnd) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const board = Math.floor(y / 4)
      const seam = (x + board * 5) % 16 === 0
      px(x, y, y % 4 === 3 || seam ? '#8a5a2b' : y % 4 === 0 ? '#cf9a5e' : rnd() < 0.1 ? '#a8743e' : '#b9824a')
    }
  },
  [T.BRICKS]: (px) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const row = Math.floor(y / 4)
      const off = row % 2 ? 4 : 0
      const mortar = y % 4 === 3 || (x + off) % 8 === 7
      px(x, y, mortar ? '#5d6274' : y % 4 === 0 ? '#a6acc0' : '#8d93a6')
    }
  },
  [T.SHROOM_STEM]: (px, rnd) => {
    for (let x = 4; x < 12; x++) for (let y = 0; y < 16; y++) px(x, y, x === 4 || x === 11 ? '#b8ae96' : y % 5 === 0 ? '#c9c1aa' : '#e6dfcc')
    px(7, Math.floor(rnd() * 16), '#cfc6ad')
  },
  [T.SHROOM_CAP]: (px, rnd) => {
    fill(px, '#3b8cff')
    for (let x = 0; x < 16; x++) px(x, 15, '#2456b8')
    for (let i = 0; i < 4; i++) {
      const x = 1 + Math.floor(rnd() * 12)
      const y = 1 + Math.floor(rnd() * 10)
      px(x, y, '#9fdcff')
      px(x + 1, y, '#9fdcff')
      px(x, y + 1, '#7ec8ff')
    }
  },
  [T.CRYSTAL]: (px, rnd) => {
    fill(px, '#3a2a7a')
    for (let s = 0; s < 3; s++) {
      const bx = 2 + Math.floor(rnd() * 10)
      const h = 6 + Math.floor(rnd() * 8)
      const c = pick(rnd, ['#7ef0ff', '#c58bff', '#a7f7ff'])
      for (let y = 0; y < h; y++) {
        const w = y < 2 ? 1 : 2
        for (let x = 0; x < w; x++) px(bx + x, 15 - h + y + 1, y < 2 ? '#ffffff' : c)
      }
    }
  },
  [T.CACTUS]: (px, rnd) => {
    for (let x = 4; x < 12; x++) for (let y = 0; y < 16; y++) px(x, y, x === 4 || x === 11 ? '#2f7a3a' : x % 3 === 0 ? '#358a40' : '#3f9a4a')
    for (let i = 0; i < 4; i++) px(rnd() < 0.5 ? 3 : 12, Math.floor(rnd() * 16), '#e0f0c0')
  },
  [T.FLOWER_R]: (px) => {
    for (let y = 8; y < 16; y++) px(7, y, '#3aa04a')
    px(6, 12, '#3aa04a')
    for (const [x, y] of [[7, 5], [6, 6], [8, 6], [7, 7], [6, 5], [8, 5], [6, 7], [8, 7]]) px(x, y, '#ff5c7a')
    px(7, 6, '#ffd35c')
  },
  [T.FLOWER_Y]: (px) => {
    for (let y = 9; y < 16; y++) px(8, y, '#3aa04a')
    px(9, 12, '#3aa04a')
    for (const [x, y] of [[8, 6], [7, 7], [9, 7], [8, 8], [7, 6], [9, 6], [7, 8], [9, 8]]) px(x, y, '#ffd35c')
    px(8, 7, '#ff9f43')
  },
  [T.TALLGRASS]: (px, rnd) => {
    for (let b = 0; b < 6; b++) {
      const x = 1 + Math.floor(rnd() * 14)
      const h = 4 + Math.floor(rnd() * 7)
      for (let y = 0; y < h; y++) px(x + (y > h - 3 ? (b % 2 ? 1 : -1) : 0), 15 - y, y > h - 2 ? '#8fe68a' : '#4cc35a')
    }
  },
  [T.GLOWSHROOM]: (px) => {
    for (let y = 10; y < 16; y++) px(7, y, '#d8d2c0'), px(8, y, '#d8d2c0')
    for (let x = 4; x < 12; x++) px(x, 9, '#3b8cff')
    for (let x = 5; x < 11; x++) px(x, 8, '#5dd6ff')
    for (let x = 6; x < 10; x++) px(x, 7, '#9fe8ff')
  },
  [T.TORCH]: (px) => {
    for (let y = 8; y < 16; y++) px(7, y, '#8a5a2b'), px(8, y, '#6b4426')
    for (const [x, y, c] of [[7, 7, '#ff9f43'], [8, 7, '#ff9f43'], [7, 6, '#ffd35c'], [8, 6, '#ffb547'], [7, 5, '#fff3b0'], [8, 4, '#ffd35c'], [7, 4, '#fff3b0']] as [number, number, string][]) px(x, y, c)
  },
  [T.LANTERN]: (px) => {
    for (let y = 0; y < 3; y++) px(7, y, '#4a4d58')
    for (let x = 5; x < 11; x++) px(x, 3, '#4a4d58'), px(x, 12, '#4a4d58')
    for (let y = 4; y < 12; y++) {
      px(5, y, '#4a4d58')
      px(10, y, '#4a4d58')
      for (let x = 6; x < 10; x++) px(x, y, y > 6 && y < 10 ? '#fff3b0' : '#ffd35c')
    }
  },
  [T.GLASS]: (px) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const frame = x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || y === 7
      px(x, y, frame ? '#8a5a2b' : x - y === 3 || x - y === 4 ? 'rgba(255,255,255,0.55)' : 'rgba(190,230,255,0.28)')
    }
  },
  [T.DOOR]: (px) => {
    for (let y = 0; y < 16; y++) for (let x = 2; x < 14; x++) px(x, y, x === 2 || x === 13 ? '#5e3b1f' : y % 5 === 0 ? '#7a4f2a' : (x + y) % 7 === 0 ? '#8a5a2b' : '#9a6a3c')
    px(11, 8, '#ffd35c')
    px(11, 9, '#c9952a')
  },
  [T.PLATFORM]: (px) => {
    for (let x = 0; x < 16; x++) {
      px(x, 0, '#cf9a5e')
      px(x, 1, '#b9824a')
      px(x, 2, '#b9824a')
      px(x, 3, '#8a5a2b')
    }
    for (let y = 4; y < 8; y++) px(2, y, '#8a5a2b'), px(13, y, '#8a5a2b')
  },
  [T.STAIRS]: (px) => {
    for (let s = 0; s < 4; s++)
      for (let x = s * 4; x < 16; x++)
        for (let y = 12 - s * 4; y < 16 - s * 4 + (s === 0 ? 0 : 0); y++) px(x, y, y === 12 - s * 4 ? '#cf9a5e' : '#a8743e')
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) void x
  },
  [T.TABLE]: (px) => {
    for (let x = 0; x < 16; x++) px(x, 6, '#cf9a5e'), px(x, 7, '#9a6a3c')
    for (let y = 8; y < 16; y++) px(1, y, '#7a4f2a'), px(14, y, '#7a4f2a')
    for (let x = 3; x < 7; x++) px(x, 5, '#9aa0b4')
    px(9, 4, '#8a5a2b'), px(10, 3, '#8a5a2b'), px(11, 2, '#c9d2e3'), px(12, 2, '#c9d2e3')
  },
  [T.CHAIR]: (px) => {
    for (let y = 2; y < 16; y++) px(4, y, '#7a4f2a')
    for (let x = 4; x < 12; x++) px(x, 9, '#cf9a5e'), px(x, 10, '#9a6a3c')
    for (let y = 11; y < 16; y++) px(11, y, '#7a4f2a')
  },
  [T.BED]: (px) => {
    for (let x = 0; x < 16; x++) for (let y = 8; y < 13; y++) px(x, y, y === 8 ? '#ff7a6a' : '#d9483b')
    for (let x = 1; x < 5; x++) for (let y = 6; y < 9; y++) px(x, y, '#f5f6ff')
    for (let y = 5; y < 16; y++) px(0, y, '#7a4f2a')
    for (let y = 9; y < 16; y++) px(15, y, '#7a4f2a')
    for (let x = 0; x < 16; x++) px(x, 13, '#7a4f2a')
  },
  [T.SNOW_BUSH]: (px, rnd) => {
    for (let y = 8; y < 16; y++) for (let x = 3; x < 13; x++) if (rnd() < 0.7 - (15 - y) * 0.05) px(x, y, pick(rnd, ['#cfe8ff', '#a9c8e8', '#ffffff']))
  },
  [T.DEADBUSH]: (px) => {
    for (const [x, y] of [[7, 15], [7, 14], [7, 13], [6, 12], [5, 11], [8, 12], [9, 11], [10, 10], [7, 12], [7, 11], [7, 10], [6, 9], [8, 9]]) px(x, y, '#a07a4a')
  },
  [T.STALAG]: (px) => {
    for (let y = 6; y < 16; y++) {
      const w = Math.floor((y - 6) / 3)
      for (let x = 7 - w; x <= 8 + w; x++) px(x, y, x === 7 - w ? '#4a4f63' : '#6f7486')
    }
  },
}

const WALLS: Record<number, number> = {
  [T.W_DIRT]: T.DIRT,
  [T.W_STONE]: T.STONE,
  [T.W_PLANKS]: T.PLANKS,
  [T.W_BRICKS]: T.BRICKS,
  [T.W_DEEP]: T.DEEPSTONE,
  [T.W_CRYSTAL]: T.DEEPSTONE,
  [T.W_SAND]: T.SANDSTONE,
}

export interface Atlas {
  canvas: HTMLCanvasElement
  index: Map<number, number>
}

let atlas: Atlas | null = null

/** Builds a texture atlas: one row per tile id, VARIANTS columns. */
export function getAtlas(): Atlas {
  if (atlas) return atlas
  const ids = [...Object.keys(PAINTERS).map(Number), ...Object.keys(WALLS).map(Number)]
  const canvas = document.createElement('canvas')
  canvas.width = TILE * VARIANTS
  canvas.height = TILE * ids.length
  const ctx = canvas.getContext('2d')!
  const index = new Map<number, number>()
  ids.forEach((id, row) => {
    index.set(id, row)
    for (let v = 0; v < VARIANTS; v++) {
      const rnd = mulberry32(id * 977 + v * 131 + 7)
      const ox = v * TILE
      const oy = row * TILE
      const px: Px = (x, y, c) => {
        if (x < 0 || y < 0 || x > 15 || y > 15) return
        ctx.fillStyle = c
        ctx.fillRect(ox + x, oy + y, 1, 1)
      }
      const wallBase = WALLS[id]
      if (wallBase !== undefined) {
        PAINTERS[wallBase](px, rnd, ctx)
        ctx.fillStyle = id === T.W_CRYSTAL ? 'rgba(40,10,90,0.6)' : 'rgba(6,8,16,0.58)'
        ctx.fillRect(ox, oy, TILE, TILE)
      } else PAINTERS[id](px, rnd, ctx)
    }
  })
  atlas = { canvas, index }
  return atlas
}

// ---------- item icons ----------
type IconPainter = (px: Px, c: [string, string]) => void
const line = (px: Px, pts: [number, number][], c: string) => pts.forEach(([x, y]) => px(x, y, c))
const diag = (from: number, to: number): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, 15 - (from + i)] as [number, number])

const ICONS: Record<string, IconPainter> = {
  pick: (px, [a, b]) => {
    line(px, diag(2, 11), '#8a5a2b')
    line(px, diag(3, 11).map(([x, y]) => [x, y + 1] as [number, number]), '#6b4426')
    const head: [number, number][] = [[4, 3], [5, 2], [6, 2], [7, 2], [8, 2], [9, 3], [10, 3], [11, 4], [12, 5], [12, 6], [13, 7], [13, 8], [6, 3], [7, 3], [8, 3], [11, 5]]
    head.forEach(([x, y], i) => px(x, y, i % 3 ? a : b))
  },
  axe: (px, [a, b]) => {
    line(px, diag(2, 12), '#8a5a2b')
    for (let y = 1; y < 7; y++) for (let x = 9; x < 14; x++) if (x - 9 < y + 1) px(x, y, y === 1 || x === 13 ? b : a)
  },
  sword: (px, [a, b]) => {
    for (let i = 0; i < 9; i++) {
      px(5 + i, 10 - i, a)
      px(6 + i, 10 - i, b)
    }
    line(px, [[3, 10], [4, 11], [5, 12], [6, 13], [5, 10], [6, 11]], '#ffd35c')
    line(px, [[2, 13], [3, 12], [1, 14]], '#6b4426')
  },
  chunk: (px, [a, b]) => {
    for (let y = 4; y < 13; y++) for (let x = 3; x < 13; x++) if (Math.hypot(x - 8, (y - 8.5) * 1.2) < 5) px(x, y, (x + y) % 4 === 0 ? b : a)
    px(6, 6, '#ffffff')
  },
  log: (px, [a, b]) => {
    for (let y = 5; y < 12; y++) for (let x = 2; x < 14; x++) px(x, y, y === 5 || y === 11 ? b : a)
    for (let y = 6; y < 11; y++) px(13, y, '#d9b07a'), px(12, y, '#c9955a')
  },
  stick: (px) => line(px, diag(3, 12), '#b07a3c'),
  leaf: (px, [a, b]) => {
    for (let y = 3; y < 14; y++) for (let x = 3; x < 14; x++) if (Math.abs(x - y) < 4) px(x, y, x === y ? b : a)
  },
  blob: (px, [a, b]) => {
    for (let y = 6; y < 14; y++) for (let x = 3; x < 13; x++) if (Math.hypot(x - 8, (y - 10) * 1.3) < 5.4) px(x, y, a)
    px(6, 8, '#ffffff'), px(7, 8, '#ffffff'), px(5, 12, b), px(10, 12, b)
  },
  fang: (px, [a, b]) => {
    for (let y = 2; y < 14; y++) {
      const w = Math.max(0, 4 - Math.floor(y / 3))
      for (let x = 8 - w; x <= 8 + w; x++) px(x - Math.floor(y / 5), y, x === 8 + w ? b : a)
    }
  },
  orb: (px, [a, b]) => {
    for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) {
      const d = Math.hypot(x - 8, y - 8)
      if (d < 5.5) px(x, y, d < 3 ? '#c9b8ff' : a)
      else if (d < 6.5) px(x, y, b)
    }
  },
  wing: (px, [a, b]) => {
    for (let x = 2; x < 14; x++) for (let y = 4; y < 4 + (14 - x) * 0.7; y++) px(x, y, y > 4 + (14 - x) * 0.7 - 1.5 ? b : a)
  },
  apple: (px, [a, b]) => {
    for (let y = 4; y < 15; y++) for (let x = 2; x < 14; x++) if (Math.hypot(x - 8, y - 9.5) < 5.5) px(x, y, x > 9 ? b : a)
    px(8, 3, '#6b4426'), px(8, 2, '#6b4426'), px(9, 2, '#3aa04a'), px(10, 1, '#3aa04a')
    px(5, 7, '#ff9a9a')
  },
  potion: (px, [a, b]) => {
    for (let y = 1; y < 4; y++) px(7, y, '#c9d2e3'), px(8, y, '#c9d2e3')
    for (let y = 4; y < 15; y++) for (let x = 3; x < 13; x++) if (Math.hypot(x - 7.5, y - 10) < 5) px(x, y, y < 8 ? 'rgba(220,230,255,0.5)' : x < 8 ? a : b)
    px(5, 9, '#ffffff')
  },
  bowl: (px, [a, b]) => {
    for (let x = 2; x < 14; x++) px(x, 8, b)
    for (let y = 9; y < 14; y++) for (let x = 2 + (y - 9); x < 14 - (y - 9); x++) px(x, y, a)
    px(6, 7, '#5dd6ff'), px(9, 7, '#5dd6ff')
  },
  fiber: (px, [a, b]) => {
    for (let i = 0; i < 4; i++) for (let y = 3; y < 14; y++) px(4 + i * 2 + (y % 3 === 0 ? 1 : 0), y, i % 2 ? a : b)
  },
}

const ICON_OF: Record<string, string> = {
  wood_pick: 'pick', stone_pick: 'pick', copper_pick: 'pick', iron_pick: 'pick', crystal_pick: 'pick',
  stone_axe: 'axe', iron_axe: 'axe',
  wood_sword: 'sword', stone_sword: 'sword', copper_sword: 'sword', iron_sword: 'sword', crystal_sword: 'sword',
  wood: 'log', shroomwood: 'log', stick: 'stick', leaves: 'leaf', coal: 'chunk', copper: 'chunk', iron: 'chunk', gold: 'chunk', amethyst: 'chunk',
  gel: 'blob', fang: 'fang', essence: 'orb', wing: 'wing', apple: 'apple', potion: 'potion', stew: 'bowl', fiber: 'fiber',
}

const iconCache = new Map<string, string>()

export function itemIconURL(id: string): string {
  const cached = iconCache.get(id)
  if (cached) return cached
  const def = ITEMS[id]
  const c = document.createElement('canvas')
  c.width = 16
  c.height = 16
  const ctx = c.getContext('2d')!
  if (def?.place !== undefined || def?.wall !== undefined) {
    const a = getAtlas()
    const row = a.index.get(def.place ?? def.wall!)
    if (row !== undefined) ctx.drawImage(a.canvas, 0, row * TILE, TILE, TILE, 0, 0, 16, 16)
  } else if (def) {
    const painter = ICONS[ICON_OF[id] ?? 'chunk']
    painter((x, y, col) => {
      if (x < 0 || y < 0 || x > 15 || y > 15) return
      ctx.fillStyle = col
      ctx.fillRect(x, y, 1, 1)
    }, def.colors ?? ['#ccc', '#888'])
  }
  const url = c.toDataURL()
  iconCache.set(id, url)
  return url
}

export function drawItemIcon(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, size: number) {
  const img = iconImages.get(id)
  if (img?.complete) ctx.drawImage(img, x, y, size, size)
  else if (!img) {
    const i = new Image()
    i.src = itemIconURL(id)
    iconImages.set(id, i)
  }
}
const iconImages = new Map<string, HTMLImageElement>()
