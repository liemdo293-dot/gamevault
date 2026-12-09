import { CHUNK, CHUNKS_X, CHUNKS_Y, WORLD_H, WORLD_W } from '../constants'
import { biomeAt, type BiomeId } from './Biomes'
import { Chunk, chunkKey } from './Chunk'
import { T, tileDef } from './Tiles'
import { WorldGenerator } from './WorldGenerator'

export interface SavedChunk {
  fg: Uint8Array
  bg: Uint8Array
}

/** Chunked tile world. Chunks are generated on demand and unloaded when far away. */
export class World {
  gen: WorldGenerator
  chunks = new Map<number, Chunk>()
  /** modified chunks that are currently not loaded */
  saved = new Map<number, SavedChunk>()
  explored: Uint8Array
  onTileChange: ((x: number, y: number) => void) | null = null
  version = 0

  constructor(
    public seed: number,
    saved?: Record<string, SavedChunk>,
    explored?: Uint8Array,
  ) {
    this.gen = new WorldGenerator(seed)
    if (saved) for (const [k, v] of Object.entries(saved)) this.saved.set(Number(k), { fg: new Uint8Array(v.fg), bg: new Uint8Array(v.bg) })
    this.explored = explored && explored.length === WORLD_W * WORLD_H ? new Uint8Array(explored) : new Uint8Array(WORLD_W * WORLD_H)
  }

  chunk(cx: number, cy: number): Chunk | null {
    if (cx < 0 || cy < 0 || cx >= CHUNKS_X || cy >= CHUNKS_Y) return null
    const k = chunkKey(cx, cy)
    let c = this.chunks.get(k)
    if (!c) {
      const s = this.saved.get(k)
      if (s) {
        c = new Chunk(cx, cy, s.fg, s.bg)
        c.modified = true
        this.saved.delete(k)
      } else c = this.gen.generateChunk(cx, cy)
      this.chunks.set(k, c)
    }
    return c
  }

  fg(x: number, y: number): number {
    if (x < 0 || x >= WORLD_W || y >= WORLD_H) return T.DEEPSTONE
    if (y < 0) return T.AIR
    const c = this.chunk(Math.floor(x / CHUNK), Math.floor(y / CHUNK))!
    return c.fg[(y % CHUNK) * CHUNK + (x % CHUNK)]
  }

  bg(x: number, y: number): number {
    if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return 0
    const c = this.chunk(Math.floor(x / CHUNK), Math.floor(y / CHUNK))!
    return c.bg[(y % CHUNK) * CHUNK + (x % CHUNK)]
  }

  private set(layer: 'fg' | 'bg', x: number, y: number, id: number) {
    if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return
    const c = this.chunk(Math.floor(x / CHUNK), Math.floor(y / CHUNK))!
    c[layer][(y % CHUNK) * CHUNK + (x % CHUNK)] = id
    c.dirty = true
    c.modified = true
    this.version++
    this.onTileChange?.(x, y)
  }

  setFg(x: number, y: number, id: number) {
    this.set('fg', x, y, id)
  }
  setBg(x: number, y: number, id: number) {
    this.set('bg', x, y, id)
  }

  /** Solid for the player (platforms handled by physics separately). */
  solid(x: number, y: number) {
    return tileDef(this.fg(x, y)).solid
  }

  /** Solid for enemies: doors block monsters. */
  solidForEnemy(x: number, y: number) {
    const d = tileDef(this.fg(x, y))
    return d.solid || !!d.door
  }

  biomeAt(x: number, y: number): BiomeId {
    return biomeAt(this.seed, this.gen.layout, x, y, this.gen.height(Math.max(0, Math.min(WORLD_W - 1, x))))
  }

  /** Unload chunks far from the given tile position (keeps modified data). */
  unloadFar(tx: number, ty: number, radius = 3) {
    const pcx = Math.floor(tx / CHUNK)
    const pcy = Math.floor(ty / CHUNK)
    for (const [k, c] of this.chunks) {
      if (Math.abs(c.cx - pcx) > radius || Math.abs(c.cy - pcy) > radius) {
        if (c.modified) this.saved.set(k, { fg: c.fg, bg: c.bg })
        c.canvas = null
        this.chunks.delete(k)
      }
    }
  }

  /** All modified chunks, loaded or not, for saving. */
  modifiedChunks(): Record<string, SavedChunk> {
    const out: Record<string, SavedChunk> = {}
    for (const [k, v] of this.saved) out[k] = { fg: v.fg.slice(), bg: v.bg.slice() }
    for (const [k, c] of this.chunks) if (c.modified) out[k] = { fg: c.fg.slice(), bg: c.bg.slice() }
    return out
  }

  explore(tx: number, ty: number, r: number): number[] {
    const fresh: number[] = []
    for (let y = Math.max(0, ty - r); y <= Math.min(WORLD_H - 1, ty + r); y++)
      for (let x = Math.max(0, tx - r); x <= Math.min(WORLD_W - 1, tx + r); x++) {
        const i = y * WORLD_W + x
        if (!this.explored[i] && (x - tx) ** 2 + (y - ty) ** 2 <= r * r) {
          this.explored[i] = 1
          fresh.push(i)
        }
      }
    return fresh
  }
}
