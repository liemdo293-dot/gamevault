import { T, tileDef } from '../world/Tiles'
import type { World } from '../world/World'

/**
 * Tile based lighting. Sky light (scaled by daylight) and block light sources
 * are propagated with a few sweep passes, then turned into a small darkness
 * texture that is upscaled with smoothing for soft shadows.
 */
export class Lighting {
  canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  x0 = 0
  y0 = 0
  w = 0
  h = 0
  private light = new Float32Array(0)
  private open = new Uint8Array(0)
  waterSurface: [number, number][] = []

  constructor() {
    this.canvas = document.createElement('canvas')
    this.ctx = this.canvas.getContext('2d')!
  }

  compute(world: World, x0: number, y0: number, w: number, h: number, day: number, player: { tx: number; ty: number }) {
    if (w !== this.w || h !== this.h) {
      this.w = w
      this.h = h
      this.canvas.width = w
      this.canvas.height = h
      this.light = new Float32Array(w * h)
      this.open = new Uint8Array(w * h)
    }
    this.x0 = x0
    this.y0 = y0
    const L = this.light
    const open = this.open
    L.fill(0)
    open.fill(0)
    this.waterSurface = []
    const sky = 4 + 11 * day
    // sky light per column
    for (let i = 0; i < w; i++) {
      const x = x0 + i
      let blocked = false
      for (let y = Math.min(0, y0); y < y0 + h; y++) {
        const fg = world.fg(x, y)
        const d = tileDef(fg)
        if (y >= y0) {
          const j = (y - y0) * w + i
          const bg = world.bg(x, y)
          if (!blocked && !bg) {
            L[j] = sky
            if (fg === T.AIR) open[j] = 1
          }
          if (d.light) L[j] = Math.max(L[j], d.light * (0.92 + Math.random() * 0.08))
          if (fg === T.WATER && world.fg(x, y - 1) === T.AIR) this.waterSurface.push([x, y])
        }
        if (d.opaque) blocked = true
      }
    }
    // the player carries a faint light so caves are never fully black
    const pi = player.tx - x0
    const pj = player.ty - y0
    if (pi >= 0 && pj >= 0 && pi < w && pj < h) L[pj * w + pi] = Math.max(L[pj * w + pi], 6)

    const cost = (j: number, x: number, y: number) => {
      void j
      const d = tileDef(world.fg(x, y))
      return d.opaque ? 3 : d.kind === 'liquid' || d.kind === 'leaf' ? 1.4 : 1
    }
    // precompute costs
    const C = new Float32Array(w * h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) C[j * w + i] = cost(j * w + i, x0 + i, y0 + j)
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < h; j++) {
        for (let i = 1; i < w; i++) {
          const k = j * w + i
          const v = L[k - 1] - C[k]
          if (v > L[k]) L[k] = v
        }
        for (let i = w - 2; i >= 0; i--) {
          const k = j * w + i
          const v = L[k + 1] - C[k]
          if (v > L[k]) L[k] = v
        }
      }
      for (let i = 0; i < w; i++) {
        for (let j = 1; j < h; j++) {
          const k = j * w + i
          const v = L[k - w] - C[k]
          if (v > L[k]) L[k] = v
        }
        for (let j = h - 2; j >= 0; j--) {
          const k = j * w + i
          const v = L[k + w] - C[k]
          if (v > L[k]) L[k] = v
        }
      }
    }
    // build darkness texture
    const img = this.ctx.createImageData(w, h)
    const data = img.data
    const nightDim = (1 - day) * 0.35
    for (let k = 0; k < w * h; k++) {
      let b = Math.min(1, L[k] / 15)
      if (open[k]) b = Math.max(b, 1 - nightDim)
      const a = Math.pow(1 - b, 1.15) * 0.97
      data[k * 4] = 6
      data[k * 4 + 1] = 6
      data[k * 4 + 2] = 18
      data[k * 4 + 3] = Math.round(a * 255)
    }
    this.ctx.putImageData(img, 0, 0)
  }
}
