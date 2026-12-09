import { mulberry32 } from '../../../lib/rng'
import { BIOMES, type SurfaceBiome } from '../world/Biomes'

const cache = new Map<string, HTMLCanvasElement>()
export const BG_W = 1024
export const BG_H = 260

/** Procedural parallax layers per biome (mountains + tree line), cached. */
export function parallaxLayer(biome: SurfaceBiome, layer: 0 | 1): HTMLCanvasElement {
  const key = `${biome}-${layer}`
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = BG_W
  c.height = BG_H
  const ctx = c.getContext('2d')!
  const rnd = mulberry32(biome.length * 1000 + layer * 77 + 3)
  const info = BIOMES[biome]
  ctx.fillStyle = layer === 0 ? info.far : info.near
  // tile-able ridge: sum of sines with integer periods
  const k1 = 2 + Math.floor(rnd() * 2)
  const k2 = 5 + Math.floor(rnd() * 3)
  const k3 = 11 + Math.floor(rnd() * 5)
  const amp = layer === 0 ? (biome === 'snow' ? 90 : biome === 'desert' ? 40 : 70) : 30
  const base = layer === 0 ? 120 : 170
  for (let x = 0; x < BG_W; x += 4) {
    const a = (x / BG_W) * Math.PI * 2
    let h = base - (Math.sin(a * k1) * 0.5 + Math.sin(a * k2 + 1) * 0.3 + Math.sin(a * k3 + 2) * 0.2) * amp
    if (biome === 'snow' && layer === 0) h -= Math.abs(Math.sin(a * k2)) * 30
    h = Math.round(h / 4) * 4
    ctx.fillRect(x, h, 4, BG_H - h)
    if (biome === 'snow' && layer === 0 && h < base - 30) {
      ctx.fillStyle = '#e6f0ff'
      ctx.fillRect(x, h, 4, 8)
      ctx.fillStyle = info.far
    }
  }
  if (layer === 1) {
    // tree / cactus / mushroom silhouettes
    for (let x = 8; x < BG_W - 16; x += 14 + Math.floor(rnd() * 26)) {
      const a = (x / BG_W) * Math.PI * 2
      const ground = Math.round((base - (Math.sin(a * k1) * 0.5 + Math.sin(a * k2 + 1) * 0.3 + Math.sin(a * k3 + 2) * 0.2) * amp) / 4) * 4
      const th = 24 + Math.floor(rnd() * 30)
      if (biome === 'desert') {
        ctx.fillRect(x, ground - th * 0.6, 6, th * 0.6)
        ctx.fillRect(x - 6, ground - th * 0.45, 6, 4)
        ctx.fillRect(x - 6, ground - th * 0.45 - 10, 4, 10)
      } else if (biome === 'mushroom') {
        ctx.fillRect(x + 4, ground - th, 6, th)
        ctx.fillRect(x - 8, ground - th - 8, 30, 10)
        ctx.fillStyle = 'rgba(93,214,255,0.35)'
        ctx.fillRect(x - 4, ground - th - 6, 4, 4)
        ctx.fillStyle = info.near
      } else {
        for (let i = 0; i < th; i += 4) {
          const w = biome === 'snow' ? Math.max(4, Math.floor((i / th) * 22)) : i < th * 0.7 ? 20 - Math.abs(i - th * 0.35) * 0.4 : 4
          ctx.fillRect(Math.round(x - w / 2), ground - th + i, Math.round(w), 4)
        }
      }
    }
  }
  cache.set(key, c)
  return c
}
