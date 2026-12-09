import { WORLD_H, WORLD_W } from '../constants'
import { T, TILES } from '../world/Tiles'
import type { World } from '../world/World'

const SKY = [74, 122, 184]
const CAVE = [20, 22, 34]

function rgb(hex: string): [number, number, number] {
  if (!hex.startsWith('#')) return [0, 0, 0]
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const COLORS = new Map<number, [number, number, number]>(Object.entries(TILES).map(([k, d]) => [Number(k), rgb(d.color)]))

/** Full-world exploration map backed by ImageData; one pixel per tile. */
export class Minimap {
  canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private img: ImageData
  private dirty = false

  constructor(private world: World) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = WORLD_W
    this.canvas.height = WORLD_H
    this.ctx = this.canvas.getContext('2d')!
    this.img = this.ctx.createImageData(WORLD_W, WORLD_H)
    // repaint stored exploration codes
    const ex = world.explored
    for (let i = 0; i < ex.length; i++) if (ex[i]) this.paintCode(i, ex[i])
    this.dirty = true
  }

  /** code: tile id + 1 (fg or bg wall), 255 = open sky/cave air */
  static code(world: World, x: number, y: number): number {
    const fg = world.fg(x, y)
    if (fg !== T.AIR) return fg + 1
    const bg = world.bg(x, y)
    if (bg) return bg + 1
    return 255
  }

  private paintCode(i: number, code: number) {
    const d = this.img.data
    let c: number[]
    if (code === 255) c = Math.floor(i / WORLD_W) < this.world.gen.height(i % WORLD_W) + 4 ? SKY : CAVE
    else c = COLORS.get(code - 1) ?? [255, 0, 255]
    d[i * 4] = c[0]
    d[i * 4 + 1] = c[1]
    d[i * 4 + 2] = c[2]
    d[i * 4 + 3] = 255
  }

  reveal(indices: number[]) {
    for (const i of indices) {
      const code = Minimap.code(this.world, i % WORLD_W, Math.floor(i / WORLD_W))
      this.world.explored[i] = code
      this.paintCode(i, code)
    }
    if (indices.length) this.dirty = true
  }

  tileChanged(x: number, y: number) {
    const i = y * WORLD_W + x
    if (!this.world.explored[i]) return
    const code = Minimap.code(this.world, x, y)
    this.world.explored[i] = code
    this.paintCode(i, code)
    this.dirty = true
  }

  flush() {
    if (!this.dirty) return
    this.ctx.putImageData(this.img, 0, 0)
    this.dirty = false
  }

  exploredRatio(): number {
    let n = 0
    const ex = this.world.explored
    for (let i = 0; i < ex.length; i += 7) if (ex[i]) n++
    return n / (ex.length / 7)
  }
}
