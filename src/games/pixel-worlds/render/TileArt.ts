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


// ---------- content update 1: helpers ----------
const plankPainter = (base: string, hi: string, dark: string, grain: string): Painter => (px, rnd) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const board = Math.floor(y / 4)
    const seam = (x + board * 5) % 16 === 0
    px(x, y, y % 4 === 3 || seam ? dark : y % 4 === 0 ? hi : rnd() < 0.1 ? grain : base)
  }
}
const brickPainter = (face: string, hi: string, mortar: string, rows = 4, len = 8): Painter => (px, rnd) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / rows)
    const off = row % 2 ? len / 2 : 0
    const m = y % rows === rows - 1 || (x + off) % len === len - 1
    px(x, y, m ? mortar : y % rows === 0 ? hi : rnd() < 0.08 ? mortar : face)
  }
}
const metalBlock = (base: string, hi: string, dark: string): Painter => (px) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const edge = x === 0 || y === 0 ? hi : x === 15 || y === 15 ? dark : null
    px(x, y, edge ?? ((x + y) % 11 === 0 ? hi : base))
  }
  for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) px(x, y, dark)
  for (let i = 3; i < 7; i++) px(i, 3, hi)
}
const gemBlock = (base: string, mid: string, hi: string): Painter => (px) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.abs(x - 7.5) + Math.abs(y - 7.5)
    px(x, y, d < 4 ? hi : d < 8 ? mid : base)
  }
  for (let i = 0; i < 16; i++) px(i, i, mid), px(15 - i, i, mid)
  px(6, 5, '#ffffff'), px(5, 6, '#ffffff')
}
const shroomBlock = (base: string, dot: string, rim: string): Painter => (px, rnd) => {
  fill(px, base)
  for (let x = 0; x < 16; x++) px(x, 15, rim), px(x, 0, rim)
  for (let i = 0; i < 5; i++) {
    const x = 1 + Math.floor(rnd() * 12)
    const y = 2 + Math.floor(rnd() * 10)
    px(x, y, dot), px(x + 1, y, dot), px(x, y + 1, dot), px(x + 1, y + 1, dot)
  }
}
const plant = (stem: string, petals: [number, number, string][]): Painter => (px) => {
  for (let y = 8; y < 16; y++) px(8, y, stem)
  px(7, 12, stem), px(9, 11, stem)
  for (const [x, y, c] of petals) px(x, y, c)
}
const lampPainter = (frame: string, glow: string, core: string): Painter => (px) => {
  for (let y = 0; y < 3; y++) px(7, y, frame), px(8, y, frame)
  for (let x = 4; x < 12; x++) px(x, 3, frame), px(x, 13, frame)
  for (let y = 4; y < 13; y++) {
    px(4, y, frame), px(11, y, frame)
    for (let x = 5; x < 11; x++) px(x, y, y > 6 && y < 11 && x > 5 && x < 10 ? core : glow)
  }
  for (let x = 6; x < 10; x++) px(x, 14, frame)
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

  // ---------- content update 1 ----------
  [T.PLANKS_DARK]: plankPainter('#6b4426', '#8a5a35', '#3e2614', '#5a371d'),
  [T.PLANKS_LIGHT]: plankPainter('#e0bf86', '#f2d8a6', '#b08a52', '#d0ad72'),
  [T.OAK_LOG]: (px, rnd) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const ring = Math.abs(((x + 2) % 8) - 4)
      px(x, y, x % 8 === 0 ? '#4e3218' : ring < 1 ? '#a8743e' : (y + Math.floor(rnd() * 2)) % 5 === 0 ? '#74502a' : '#8a6038')
    }
  },
  [T.STONE_SLAB]: (px, rnd) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const line = y === 7 || y === 15 || ((y < 7 ? x === 9 : x === 3))
      px(x, y, line ? '#6f7486' : y === 0 || y === 8 ? '#b9bdcc' : rnd() < 0.06 ? '#868ca0' : '#9a9fb0')
    }
  },
  [T.MARBLE]: (px, rnd) => {
    fill(px, '#e8e6ee')
    speckle(px, rnd, ['#f6f5fa', '#d8d5e2'], 0.2)
    let x = Math.floor(rnd() * 16)
    for (let y = 0; y < 16; y++) {
      px(x, y, '#a9a4bd')
      if (rnd() < 0.4) px(x + 1, y, '#c4bfd4')
      x += Math.floor(rnd() * 3) - 1
    }
  },
  [T.SANDSTONE_BRICKS]: brickPainter('#d6b06c', '#ecca8a', '#a87d3f', 4, 8),
  [T.RED_BRICKS]: brickPainter('#b5483a', '#d0604c', '#d8cfc4', 4, 8),
  [T.DARK_BRICKS]: brickPainter('#3e4256', '#555a72', '#24263a', 5, 8),
  [T.GLASS_BLOCK]: (px) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const edge = x % 8 === 0 || y % 8 === 0
      px(x, y, edge ? 'rgba(200,235,255,0.85)' : (x % 8) - (y % 8) === 2 ? 'rgba(255,255,255,0.7)' : 'rgba(190,230,255,0.25)')
    }
  },
  [T.GLASS_REINFORCED]: (px) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const frame = x < 2 || y < 2 || x > 13 || y > 13
      const bar = x === 7 || x === 8 || y === 7 || y === 8
      px(x, y, frame ? (x === 0 || y === 0 ? '#c9d2e3' : '#7d8294') : bar ? '#9aa0b4' : x - y === 3 ? 'rgba(255,255,255,0.6)' : 'rgba(150,200,235,0.35)')
    }
    for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) px(x, y, '#4a4d58')
  },
  [T.GOLD_BLOCK]: metalBlock('#ffcf4a', '#fff0a0', '#c9952a'),
  [T.COPPER_BLOCK]: metalBlock('#d9824a', '#ffb07a', '#a85a2a'),
  [T.CRYSTAL_BLOCK]: gemBlock('#4fc8e0', '#7ef0ff', '#c8fbff'),
  [T.AMETHYST_BLOCK]: gemBlock('#6a3fb8', '#a86bff', '#e2c6ff'),
  [T.GLOW_CRYSTAL]: (px, rnd) => {
    fill(px, '#2a4a7a')
    for (let s = 0; s < 4; s++) {
      const bx = 1 + Math.floor(rnd() * 12)
      const h = 7 + Math.floor(rnd() * 9)
      for (let y = 0; y < h; y++) for (let x = 0; x < 3; x++) px(bx + x, 15 - y, y > h - 3 ? '#ffffff' : x === 1 ? '#e0feff' : '#b8fbff')
    }
  },
  [T.SHROOM_BLUE]: shroomBlock('#3b8cff', '#9fdcff', '#2456b8'),
  [T.SHROOM_RED]: shroomBlock('#d9483b', '#fff0e0', '#9a2a22'),
  [T.BOOKSHELF]: (px) => {
    const books = ['#c0392b', '#2f6fd6', '#2f9b55', '#ffd35c', '#7a4fd6', '#e08a50']
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (x === 0 || x === 15 || y === 0 || y === 7 || y === 15) px(x, y, '#5e3b1f')
      else if (y === 1 || y === 8) px(x, y, '#3a2414')
      else px(x, y, books[(x * 7 + (y > 7 ? 3 : 0)) % books.length])
    }
    for (const x of [3, 7, 11]) for (const y of [2, 9]) px(x, y, '#3a2414')
  },
  [T.FLOWER_BOX]: (px) => {
    for (let y = 10; y < 16; y++) for (let x = 1; x < 15; x++) px(x, y, y === 10 ? '#d8894a' : y === 15 ? '#8a4a22' : '#c0703a')
    for (let x = 2; x < 14; x++) px(x, 9, '#6b4226')
    for (const [x, c] of [[3, '#ff5c7a'], [6, '#ffd35c'], [9, '#7a8cff'], [12, '#ff5c7a']] as [number, string][]) {
      for (let y = 6; y < 9; y++) px(x, y, '#3aa04a')
      px(x, 5, c), px(x - 1, 5, c), px(x + 1, 5, c), px(x, 4, c)
    }
  },
  [T.DECO_LANTERN]: lampPainter('#2a2c36', '#ffb547', '#fff3b0'),
  [T.WOOD_TABLE]: (px) => {
    for (let x = 0; x < 16; x++) px(x, 5, '#cf9a5e'), px(x, 6, '#a8743e'), px(x, 7, '#7a4f2a')
    for (let y = 8; y < 16; y++) px(2, y, '#7a4f2a'), px(13, y, '#7a4f2a')
  },
  [T.SHELF]: (px) => {
    for (let x = 0; x < 16; x++) px(x, 0, '#cf9a5e'), px(x, 1, '#9a6a3c'), px(x, 2, '#6b4426')
    for (let y = 3; y < 6; y++) px(1, y, '#6b4426'), px(14, y, '#6b4426')
    px(4, 0 - 0, '#cf9a5e')
  },
  [T.CHEST]: (px) => {
    for (let y = 5; y < 16; y++) for (let x = 1; x < 15; x++) px(x, y, y === 5 || y === 15 || x === 1 || x === 14 ? '#5e3b1f' : y === 9 ? '#4a4d58' : y < 9 ? '#a8743e' : '#9a6a3c')
    for (const x of [3, 12]) for (let y = 6; y < 15; y++) px(x, y, '#6f7486')
    px(7, 9, '#c9d2e3'), px(8, 9, '#c9d2e3'), px(7, 10, '#9aa0b4'), px(8, 10, '#9aa0b4')
  },
  [T.TREASURE]: (px) => {
    for (let y = 4; y < 16; y++) for (let x = 1; x < 15; x++) px(x, y, y === 4 || y === 15 || x === 1 || x === 14 ? '#6b3a12' : y === 9 ? '#c9952a' : y < 9 ? '#a85a2a' : '#8a4a22')
    for (const x of [3, 12]) for (let y = 5; y < 15; y++) px(x, y, '#ffcf4a')
    for (let x = 2; x < 14; x++) px(x, 4, '#ffcf4a')
    px(7, 9, '#fff0a0'), px(8, 9, '#fff0a0'), px(7, 10, '#ffcf4a'), px(8, 10, '#ffcf4a'), px(7, 11, '#3a2414')
    px(5, 6, '#fff3b0')
  },
  [T.DISPLAY_CASE]: (px) => {
    for (let y = 2; y < 16; y++) for (let x = 1; x < 15; x++) {
      const frame = x === 1 || x === 14 || y === 2 || y === 11 || y === 15
      px(x, y, frame ? '#7a4f2a' : y > 11 ? '#9a6a3c' : x - y === -2 ? 'rgba(255,255,255,0.65)' : 'rgba(190,230,255,0.3)')
    }
    px(6, 9, '#ffd35c'), px(7, 8, '#ffd35c'), px(8, 9, '#ffd35c'), px(10, 9, '#7ef0ff'), px(10, 8, '#c8fbff')
  },
  [T.RED_MUSHROOM]: (px) => {
    for (let y = 10; y < 16; y++) px(7, y, '#f0e8d8'), px(8, y, '#e0d8c4')
    for (let x = 4; x < 12; x++) px(x, 9, '#9a2a22'), px(x, 8, '#d9483b')
    for (let x = 5; x < 11; x++) px(x, 7, '#e0503f')
    for (let x = 6; x < 10; x++) px(x, 6, '#e0503f')
    px(6, 7, '#ffffff'), px(9, 8, '#ffffff'), px(8, 6, '#ffffff')
  },
  [T.CRYSTAL_LAMP]: lampPainter('#6a3fb8', '#7ef0ff', '#e0feff'),
  [T.GLASS_LAMP]: lampPainter('#9aa0b4', '#ffe7a0', '#ffffff'),
  [T.SHROOM_LAMP]: (px) => {
    for (let y = 9; y < 16; y++) px(7, y, '#d8d2c0'), px(8, y, '#c9c1aa')
    for (let x = 5; x < 11; x++) px(x, 15, '#6b4426')
    for (let x = 3; x < 13; x++) px(x, 8, '#2456b8')
    for (let x = 3; x < 13; x++) px(x, 7, '#3b8cff')
    for (let x = 4; x < 12; x++) px(x, 6, '#5dd6ff'), px(x, 5, x > 5 && x < 10 ? '#9fe8ff' : '#5dd6ff')
    for (let x = 6; x < 10; x++) px(x, 4, '#c8f4ff')
  },
  [T.GOLD_CHAIR]: (px) => {
    for (let y = 1; y < 16; y++) px(4, y, '#c9952a'), px(5, y, y < 9 ? '#ffcf4a' : '#c9952a')
    px(4, 0, '#fff0a0'), px(5, 0, '#fff0a0')
    for (let x = 4; x < 13; x++) px(x, 9, '#fff0a0'), px(x, 10, '#c0392b')
    for (let y = 11; y < 16; y++) px(12, y, '#c9952a')
  },
  [T.CLAY]: (px, rnd) => {
    fill(px, '#b07a5a')
    speckle(px, rnd, ['#9a684a', '#c48c6a', '#a8705a'], 0.3)
    for (let i = 0; i < 3; i++) {
      const y = 2 + Math.floor(rnd() * 12)
      const x = Math.floor(rnd() * 10)
      for (let k = 0; k < 4; k++) px(x + k, y, '#c99a7a')
    }
  },
  [T.COBALT]: ore(deep, '#3a6dff', '#a9c4ff'),
  [T.FERN]: (px) => {
    for (const [dx, dir] of [[7, -1], [8, 1], [7, 0]] as [number, number][]) {
      for (let i = 0; i < 9; i++) {
        const x = dx + Math.round(dir * i * 0.55)
        const y = 15 - i
        px(x, y, i > 6 ? '#6fdc6f' : '#3aa04a')
        if (i % 2 === 1 && i < 8) px(x + (dir || 1), y, '#4cc35a')
      }
    }
  },
  [T.GLOW_FLOWER]: plant('#3a8a64', [[8, 6, '#e8ff9a'], [7, 7, '#c6ff7a'], [9, 7, '#c6ff7a'], [8, 8, '#c6ff7a'], [7, 5, '#a8ff6a'], [9, 5, '#a8ff6a'], [8, 7, '#ffffff'], [6, 7, '#8fe85a'], [10, 7, '#8fe85a']]),
  [T.BLUEBELL]: plant('#3aa04a', [[8, 7, '#7a8cff'], [7, 8, '#5a6cdf'], [9, 8, '#5a6cdf'], [8, 8, '#9aa8ff'], [10, 10, '#7a8cff'], [10, 11, '#5a6cdf']]),
  [T.CRYSTAL_SHARD]: (px) => {
    const shards: [number, number, string][] = [[4, 6, '#7ef0ff'], [7, 11, '#c58bff'], [11, 7, '#a7f7ff']]
    for (const [bx, h, c] of shards) for (let y = 0; y < h; y++) {
      const w = y > h - 3 ? 1 : 2
      for (let x = 0; x < w; x++) px(bx + x, 15 - y, y > h - 2 ? '#ffffff' : c)
    }
  },
  [T.BRIGHT_TORCH]: (px) => {
    for (let y = 8; y < 16; y++) px(7, y, '#9aa0b4'), px(8, y, '#6f7486')
    px(6, 8, '#6f7486'), px(9, 8, '#6f7486')
    for (const [x, y, c] of [[7, 7, '#ffb547'], [8, 7, '#ffb547'], [6, 6, '#ffd35c'], [7, 6, '#fff3b0'], [8, 6, '#fff3b0'], [9, 6, '#ffd35c'], [7, 5, '#ffffff'], [8, 5, '#fff3b0'], [7, 4, '#fff3b0'], [8, 3, '#ffd35c'], [7, 3, '#ffffff']] as [number, number, string][]) px(x, y, c)
  },
  [T.FURNACE]: (px, rnd) => {
    for (let y = 2; y < 16; y++) for (let x = 1; x < 15; x++) {
      const row = Math.floor(y / 3)
      const m = y % 3 === 1 || (x + (row % 2 ? 2 : 0)) % 5 === 0
      px(x, y, m ? '#4a4d58' : rnd() < 0.1 ? '#868ca0' : '#6f7486')
    }
    for (let y = 8; y < 14; y++) for (let x = 5; x < 11; x++) px(x, y, y < 10 ? '#1d1f27' : y < 12 ? '#ff9f43' : '#ffd35c')
    px(7, 9, '#ff6a2a'), px(8, 10, '#fff3b0')
    for (let x = 11; x < 14; x++) px(x, 0, '#4a4d58'), px(x, 1, '#4a4d58')
  },
  [T.MINE_SUPPORT]: (px, rnd) => {
    for (let y = 0; y < 16; y++) for (let x = 5; x < 11; x++) px(x, y, x === 5 || x === 10 ? '#4e3218' : (y + x) % 6 === 0 || rnd() < 0.08 ? '#5a3e22' : '#6b4a2a')
    for (let x = 0; x < 16; x++) px(x, 0, '#5a3e22'), px(x, 1, '#6b4a2a'), px(x, 2, '#4e3218')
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
  [T.W_MINE]: T.PLANKS_DARK,
  [T.W_MARBLE]: T.MARBLE,
  [T.W_RED_BRICKS]: T.RED_BRICKS,
  [T.W_DARK_PLANKS]: T.PLANKS_DARK,
  [T.W_SANDSTONE_BRICKS]: T.SANDSTONE_BRICKS,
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

ICONS.bar = (px, [a, b]) => {
  for (let y = 6; y < 12; y++) for (let x = 2 + (11 - y); x < 14 - (11 - y) + 4 && x < 15; x++) px(x - 2, y, y === 6 ? '#ffffff' : y === 11 ? b : a)
  for (let x = 4; x < 9; x++) px(x, 7, '#ffffff')
}
ICONS.hammer = (px, [a, b]) => {
  line(px, diag(2, 10), '#8a5a2b')
  line(px, diag(3, 10).map(([x, y]) => [x, y + 1] as [number, number]), '#6b4426')
  for (let y = 1; y < 7; y++) for (let x = 8; x < 15; x++) if (x + y > 10 && x + y < 18) px(x, y, (x + y) % 3 === 0 ? b : a)
}
ICONS.armor = (px, [a, b]) => {
  for (let y = 2; y < 15; y++) for (let x = 2; x < 14; x++) {
    const arm = y < 7 && (x < 4 || x > 11)
    const body = x >= 4 && x <= 11
    const neck = y < 4 && x >= 6 && x <= 9
    if ((arm || body) && !neck) px(x, y, x === 7 || x === 8 ? b : y === 2 || y === 3 ? '#ffffff' : a)
  }
}
ICONS.shield = (px, [a, b]) => {
  for (let y = 1; y < 15; y++) {
    const w = y < 9 ? 6 : Math.max(0, 6 - (y - 8))
    for (let x = 8 - w; x < 8 + w; x++) px(x, y, x === 8 - w || x === 7 + w || y === 1 ? b : (x + y) % 4 === 0 ? '#ffffff' : a)
  }
}

const ICON_OF: Record<string, string> = {
  copper_bar: 'bar', iron_bar: 'bar', gold_bar: 'bar', cobalt_bar: 'bar', cobalt: 'chunk', crystal_core: 'orb',
  copper_hammer: 'hammer', iron_hammer: 'hammer', iron_armor: 'armor', crystal_shield: 'shield', cobalt_sword: 'sword', cobalt_pick: 'pick',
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
