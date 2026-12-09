import { CHUNK } from '../constants'

export class Chunk {
  fg: Uint8Array
  bg: Uint8Array
  /** cached pre-rendered pixels need refresh */
  dirty = true
  /** differs from the generated version (must be saved) */
  modified = false
  canvas: HTMLCanvasElement | null = null
  constructor(
    public cx: number,
    public cy: number,
    fg?: Uint8Array,
    bg?: Uint8Array,
  ) {
    this.fg = fg ?? new Uint8Array(CHUNK * CHUNK)
    this.bg = bg ?? new Uint8Array(CHUNK * CHUNK)
  }
}

export const chunkKey = (cx: number, cy: number) => cy * 1000 + cx
