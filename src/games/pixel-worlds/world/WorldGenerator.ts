import { CHUNK, DEEP_LEVEL, SEA_LEVEL, SURFACE, WORLD_H, WORLD_W } from '../constants'
import { BIOMES, buildLayout, isCrystalZone, surfaceBiomeAt, type SurfaceBiome, type Zone } from './Biomes'
import { Chunk } from './Chunk'
import { fbm1, fbm2, noise2, rand2 } from './Noise'
import { T } from './Tiles'

/** Deterministic world generator: the same seed always yields the same world. */
export class WorldGenerator {
  layout: Zone[]
  private heights = new Map<number, number>()
  constructor(public seed: number) {
    this.layout = buildLayout(seed)
  }

  biome(x: number): SurfaceBiome {
    return surfaceBiomeAt(this.layout, x)
  }

  /** Surface height (y of the top solid tile) for column x. */
  height(x: number): number {
    const cached = this.heights.get(x)
    if (cached !== undefined) return cached
    // smooth biome parameters across zone borders
    let off = 0
    let amp = 0
    let n = 0
    for (let k = -16; k <= 16; k += 4) {
      const b = BIOMES[this.biome(Math.max(0, Math.min(WORLD_W - 1, x + k)))]
      off += b.offset
      amp += b.amp
      n++
    }
    off /= n
    amp /= n
    const base = (fbm1(x / 90, this.seed) - 0.5) * 30 * amp + (fbm1(x / 23, this.seed + 9) - 0.5) * 6 * amp
    let h = Math.round(SURFACE + base + off)
    // flatten spawn
    const dc = Math.abs(x - WORLD_W / 2)
    if (dc < 12) h = Math.round(SURFACE + (h - SURFACE) * (dc / 12))
    // world edges rise into walls
    if (x < 6 || x > WORLD_W - 7) h = 10
    this.heights.set(x, h)
    return h
  }

  private treeAt(x: number): { height: number; kind: SurfaceBiome } | null {
    if (x < 8 || x > WORLD_W - 9 || Math.abs(x - WORLD_W / 2) < 3) return null
    const b = this.biome(x)
    const p = BIOMES[b].treeChance
    const r = rand2(x, 7, this.seed)
    if (r >= p) return null
    for (let k = 1; k <= 3; k++) if (rand2(x - k, 7, this.seed) < BIOMES[this.biome(x - k)].treeChance) return null
    const h = this.height(x)
    if (h > SEA_LEVEL - 1) return null
    if (Math.abs(this.height(x - 1) - h) > 1 || Math.abs(this.height(x + 1) - h) > 1) return null
    const height = b === 'desert' ? 2 + Math.floor(rand2(x, 8, this.seed) * 3) : 5 + Math.floor(rand2(x, 8, this.seed) * 5)
    return { height, kind: b }
  }

  /** Natural tile without trees/decor. Returns [fg, bg]. */
  base(x: number, y: number): [number, number] {
    if (x < 0 || x >= WORLD_W || y >= WORLD_H) return [T.DEEPSTONE, T.W_DEEP]
    if (y < 0) return [T.AIR, 0]
    if (y >= WORLD_H - 2) return [T.DEEPSTONE, T.W_DEEP]
    const h = this.height(x)
    const b = this.biome(x)
    if (y < h) {
      if (y >= SEA_LEVEL && b !== 'desert') return [b === 'snow' && y === SEA_LEVEL ? T.ICE : T.WATER, 0]
      return [T.AIR, 0]
    }
    const depth = y - h
    const s = this.seed
    // layers
    let fg: number
    let bg: number
    const dirtDepth = 4 + Math.floor(noise2(x / 8, 0, s + 3) * 4)
    const deepEdge = DEEP_LEVEL + Math.floor((fbm1(x / 30, s + 5) - 0.5) * 12)
    if (depth === 0) fg = b === 'desert' ? T.SAND : b === 'snow' ? T.SNOW : b === 'mushroom' ? T.MOSS : h >= SEA_LEVEL ? T.SAND : T.GRASS
    else if (depth < dirtDepth) fg = b === 'desert' ? T.SAND : b === 'snow' && depth < 3 ? T.SNOW : T.DIRT
    else if (b === 'desert' && depth < 22) fg = T.SANDSTONE
    else fg = y > deepEdge ? T.DEEPSTONE : T.STONE
    bg = fg === T.DIRT || fg === T.GRASS || fg === T.SNOW || fg === T.MOSS ? T.W_DIRT : fg === T.SAND || fg === T.SANDSTONE ? T.W_SAND : fg === T.DEEPSTONE ? T.W_DEEP : T.W_STONE
    if (depth < 2) bg = 0
    const crystal = isCrystalZone(s, x, y)
    if (crystal) bg = T.W_CRYSTAL

    // caves
    if (depth > 6) {
      const deep = y > DEEP_LEVEL ? 1 : 0
      const worm = Math.abs(fbm2(x / 34, y / 20, s + 11) - 0.5)
      const cavern = fbm2(x / 22, y / 14, s + 21)
      const isCave = worm < 0.04 + deep * 0.025 || cavern > 0.7 - deep * 0.06 || (crystal && cavern > 0.6)
      if (isCave) return [T.AIR, bg]
    } else if (depth > 2 && Math.abs(fbm2(x / 34, y / 20, s + 11) - 0.5) < 0.03 && b !== 'desert') {
      // a few cave mouths reach the surface
      return [T.AIR, bg]
    }

    // ores
    if (fg === T.STONE || fg === T.DEEPSTONE || fg === T.SANDSTONE) {
      if (crystal) {
        if (noise2(x / 4, y / 4, s + 41) > 0.8) return [T.AMETHYST, bg]
        if (noise2(x / 6, y / 6, s + 43) > 0.72) return [T.CRYSTAL, bg]
      }
      if (y > deepEdge && noise2(x / 4, y / 4, s + 37) > 0.86) return [T.GOLD, bg]
      if (depth > 22 && noise2(x / 4, y / 4, s + 33) > 0.85) return [T.IRON, bg]
      if (depth > 12 && noise2(x / 4, y / 4, s + 31) > 0.84) return [T.COPPER, bg]
      if (depth > 5 && depth < 70 && noise2(x / 4, y / 4, s + 29) > 0.8) return [T.COAL, bg]
    }
    return [fg, bg]
  }

  generateChunk(cx: number, cy: number): Chunk {
    const c = new Chunk(cx, cy)
    const x0 = cx * CHUNK
    const y0 = cy * CHUNK
    for (let ly = 0; ly < CHUNK; ly++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const [fg, bg] = this.base(x0 + lx, y0 + ly)
        c.fg[ly * CHUNK + lx] = fg
        c.bg[ly * CHUNK + lx] = bg
      }
    const put = (x: number, y: number, id: number, onlyAir = true) => {
      const lx = x - x0
      const ly = y - y0
      if (lx < 0 || ly < 0 || lx >= CHUNK || ly >= CHUNK) return
      const i = ly * CHUNK + lx
      if (onlyAir && c.fg[i] !== T.AIR) return
      c.fg[i] = id
    }
    // trees (may overlap from neighbouring columns)
    for (let x = x0 - 4; x < x0 + CHUNK + 4; x++) {
      const tr = this.treeAt(x)
      if (!tr) continue
      const h = this.height(x)
      const top = h - tr.height
      if (top + 4 < y0 || h - 1 > y0 + CHUNK + 6) {
        // quick reject when far outside chunk vertically
        if (h < y0 - 12 || top > y0 + CHUNK) continue
      }
      if (tr.kind === 'desert') {
        for (let y = h - 1; y >= top; y--) put(x, y, T.CACTUS)
        if (tr.height >= 3) {
          put(x - 1, h - 2, T.CACTUS)
          put(x + 1, h - 3, T.CACTUS)
        }
        continue
      }
      const trunk = tr.kind === 'mushroom' ? T.SHROOM_STEM : T.LOG
      for (let y = h - 1; y >= top; y--) put(x, y, trunk)
      if (tr.kind === 'forest') {
        for (let dy = -3; dy <= 1; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            const dist = Math.hypot(dx, dy * 1.2)
            if (dist <= 2.9 && rand2(x + dx, top + dy, this.seed) > (dist > 2.3 ? 0.4 : 0)) put(x + dx, top + dy, T.LEAVES)
          }
      } else if (tr.kind === 'snow') {
        for (let dy = 0; dy < tr.height - 1; dy++) {
          const w = Math.floor(dy / 2) + (dy % 2)
          for (let dx = -w; dx <= w; dx++) if (dx !== 0 || dy === 0) put(x + dx, top + dy - 1, T.PINE)
        }
        put(x, top - 1, T.PINE)
        put(x, top - 2, T.PINE)
      } else {
        const w = 2 + Math.floor(rand2(x, 9, this.seed) * 2)
        for (let dx = -w; dx <= w; dx++) {
          put(x + dx, top - 1, T.SHROOM_CAP)
          if (Math.abs(dx) < w) put(x + dx, top - 2, T.SHROOM_CAP)
        }
      }
    }
    // decoration on surface and cave floors
    for (let lx = 0; lx < CHUNK; lx++) {
      const x = x0 + lx
      const h = this.height(x)
      const b = this.biome(x)
      for (let ly = 0; ly < CHUNK; ly++) {
        const y = y0 + ly
        const i = ly * CHUNK + lx
        if (c.fg[i] !== T.AIR) continue
        const below = ly + 1 < CHUNK ? c.fg[i + CHUNK] : this.base(x, y + 1)[0]
        if (below === T.AIR || below === T.WATER || below === T.LEAVES || below === T.LOG) continue
        const r = rand2(x, y, this.seed + 99)
        if (y === h - 1) {
          if (b === 'forest' && below === T.GRASS) {
            if (r < 0.28) c.fg[i] = T.TALLGRASS
            else if (r < 0.34) c.fg[i] = T.FLOWER_R
            else if (r < 0.4) c.fg[i] = T.FLOWER_Y
          } else if (b === 'snow' && r < 0.12) c.fg[i] = T.SNOW_BUSH
          else if (b === 'desert' && r < 0.06) c.fg[i] = T.DEADBUSH
          else if (b === 'mushroom' && r < 0.25) c.fg[i] = T.GLOWSHROOM
        } else if (y > h + 4 && c.bg[i]) {
          if (isCrystalZone(this.seed, x, y) && r < 0.12) c.fg[i] = T.CRYSTAL
          else if ((b === 'mushroom' || y > DEEP_LEVEL) && r < 0.07) c.fg[i] = T.GLOWSHROOM
          else if (r < 0.04) c.fg[i] = T.STALAG
        }
      }
    }
    return c
  }

  spawnPoint(): { x: number; y: number } {
    const x = Math.floor(WORLD_W / 2)
    return { x, y: this.height(x) - 2 }
  }
}
