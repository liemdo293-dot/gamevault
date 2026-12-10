import { CHUNK, CHUNK_PX, SURFACE, TILE } from '../constants'
import type { Camera } from '../engine/Camera'
import { BIOMES, type SurfaceBiome } from '../world/Biomes'
import type { Chunk } from '../world/Chunk'
import { T, tileDef } from '../world/Tiles'
import type { World } from '../world/World'
import { daylight, skyColors } from '../systems/DayNight'
import { BG_H, BG_W, parallaxLayer } from './Backgrounds'
import { getAtlas, VARIANTS } from './TileArt'

const STARS = Array.from({ length: 140 }, (_, i) => ({ x: (i * 7919) % 1000 / 1000, y: ((i * 104729) % 1000) / 1000 * 0.7, s: i % 5 === 0 ? 2 : 1 }))

export class Renderer {
  ctx: CanvasRenderingContext2D
  ps = 4
  devW = 0
  devH = 0

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
  }

  /** Integer device-pixels-per-world-pixel keeps the pixel art perfectly crisp. */
  resize(cam: Camera) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const r = this.canvas.getBoundingClientRect()
    this.devW = Math.max(1, Math.round(r.width * dpr))
    this.devH = Math.max(1, Math.round(r.height * dpr))
    this.canvas.width = this.devW
    this.canvas.height = this.devH
    this.ps = Math.max(2, Math.round(this.devH / (TILE * 15)))
    cam.w = this.devW / this.ps
    cam.h = this.devH / this.ps
  }

  renderChunk(c: Chunk) {
    if (!c.canvas) {
      c.canvas = document.createElement('canvas')
      c.canvas.width = CHUNK_PX
      c.canvas.height = CHUNK_PX
    }
    const ctx = c.canvas.getContext('2d')!
    ctx.clearRect(0, 0, CHUNK_PX, CHUNK_PX)
    const atlas = getAtlas()
    for (let ly = 0; ly < CHUNK; ly++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const i = ly * CHUNK + lx
        const fg = c.fg[i]
        const bg = c.bg[i]
        const wx = c.cx * CHUNK + lx
        const wy = c.cy * CHUNK + ly
        const v = ((wx * 73856093) ^ (wy * 19349663)) >>> 0
        const variant = v % VARIANTS
        if (bg && !tileDef(fg).opaque) {
          const row = atlas.index.get(bg)
          if (row !== undefined) ctx.drawImage(atlas.canvas, variant * TILE, row * TILE, TILE, TILE, lx * TILE, ly * TILE, TILE, TILE)
        }
        if (fg) {
          const row = atlas.index.get(fg)
          if (row !== undefined) ctx.drawImage(atlas.canvas, variant * TILE, row * TILE, TILE, TILE, lx * TILE, ly * TILE, TILE, TILE)
        }
      }
    c.dirty = false
  }

  drawSky(cam: Camera, time: number, biome: SurfaceBiome, depthFactor: number) {
    const ctx = this.ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const [top, bottom] = skyColors(BIOMES[biome].sky, time)
    const g = ctx.createLinearGradient(0, 0, 0, this.devH)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, this.devW, this.devH)
    const dl = daylight(time)
    if (dl < 0.8) {
      ctx.fillStyle = '#ffffff'
      for (const s of STARS) {
        ctx.globalAlpha = (1 - dl) * (0.5 + ((s.x * 13) % 0.5))
        ctx.fillRect(Math.round(s.x * this.devW), Math.round(s.y * this.devH), s.s * this.ps * 0.5, s.s * this.ps * 0.5)
      }
      ctx.globalAlpha = 1
    }
    // sun & moon on an arc
    const ang = time * Math.PI * 2
    const cx = this.devW / 2 - Math.cos(ang) * this.devW * 0.42
    const sunY = this.devH * 0.75 - Math.sin(ang) * this.devH * 0.6
    const moonY = this.devH * 0.75 + Math.sin(ang) * this.devH * 0.6
    const moonX = this.devW / 2 + Math.cos(ang) * this.devW * 0.42
    const p = this.ps
    if (sunY < this.devH) {
      ctx.fillStyle = 'rgba(255,240,170,0.25)'
      ctx.fillRect(cx - 12 * p, sunY - 12 * p, 24 * p, 24 * p)
      ctx.fillStyle = '#fff3b0'
      ctx.fillRect(cx - 8 * p, sunY - 8 * p, 16 * p, 16 * p)
    }
    if (moonY < this.devH) {
      ctx.fillStyle = '#e8ecff'
      ctx.fillRect(moonX - 6 * p, moonY - 6 * p, 12 * p, 12 * p)
      ctx.fillStyle = '#c4cae6'
      ctx.fillRect(moonX - 3 * p, moonY - 2 * p, 3 * p, 3 * p)
      ctx.fillRect(moonX + 2 * p, moonY + 2 * p, 2 * p, 2 * p)
    }
    // parallax layers near the surface
    if (depthFactor < 1) {
      const dim = 0.35 + dl * 0.65
      for (const layer of [0, 1] as const) {
        const img = parallaxLayer(biome, layer)
        const speed = layer === 0 ? 0.15 : 0.35
        const scale = p * (layer === 0 ? 1 : 1)
        const yBase = (SURFACE * TILE - cam.y) * p * (layer === 0 ? 0.35 : 0.6) + this.devH * (layer === 0 ? 0.05 : 0.15) - BG_H * scale * 0.55
        const off = -((cam.x * speed * p) % (BG_W * scale))
        ctx.globalAlpha = 1
        for (let x = off - BG_W * scale; x < this.devW; x += BG_W * scale) ctx.drawImage(img, Math.round(x), Math.round(yBase), BG_W * scale, BG_H * scale)
        ctx.fillStyle = `rgba(5,8,22,${(1 - dim) * (layer === 0 ? 0.75 : 0.6)})`
        ctx.fillRect(0, Math.round(yBase), this.devW, this.devH)
        // fill below the layer so no gap appears
        ctx.fillStyle = layer === 0 ? BIOMES[biome].far : BIOMES[biome].near
        ctx.globalAlpha = 1 - (1 - dim) * 0.7
        ctx.fillRect(0, Math.round(yBase + BG_H * scale - 2), this.devW, this.devH)
        ctx.globalAlpha = 1
      }
    }
    if (depthFactor > 0) {
      ctx.fillStyle = `rgba(10,11,20,${Math.min(1, depthFactor)})`
      ctx.fillRect(0, 0, this.devW, this.devH)
    }
  }

  beginWorld(cam: Camera) {
    const p = this.ps
    this.ctx.imageSmoothingEnabled = false
    this.ctx.setTransform(p, 0, 0, p, -Math.round(cam.offsetX * p), -Math.round(cam.offsetY * p))
  }

  drawChunks(world: World, cam: Camera) {
    const cx0 = Math.floor(cam.x / CHUNK_PX)
    const cy0 = Math.floor(cam.y / CHUNK_PX)
    const cx1 = Math.floor((cam.x + cam.w) / CHUNK_PX)
    const cy1 = Math.floor((cam.y + cam.h) / CHUNK_PX)
    for (let cy = cy0; cy <= cy1; cy++)
      for (let cx = cx0; cx <= cx1; cx++) {
        const c = world.chunk(cx, cy)
        if (!c) continue
        if (c.dirty || !c.canvas) this.renderChunk(c)
        this.ctx.drawImage(c.canvas!, cx * CHUNK_PX, cy * CHUNK_PX)
      }
  }

  drawWater(surface: [number, number][], t: number) {
    const ctx = this.ctx
    for (const [x, y] of surface) {
      for (let i = 0; i < 16; i += 2) {
        const h = Math.sin(t * 3 + (x * 16 + i) * 0.35) > 0.3 ? 1 : 0
        ctx.fillStyle = 'rgba(190,230,255,0.55)'
        ctx.fillRect(x * TILE + i, y * TILE + h, 2, 1)
      }
    }
  }

  drawTarget(tx: number, ty: number, progress: number, valid: boolean) {
    const ctx = this.ctx
    ctx.strokeStyle = valid ? 'rgba(255,255,255,0.9)' : 'rgba(255,92,122,0.9)'
    ctx.lineWidth = 1
    ctx.strokeRect(tx * TILE + 0.5, ty * TILE + 0.5, TILE - 1, TILE - 1)
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE)
    if (progress > 0) {
      // crack overlay grows with progress
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      const n = Math.ceil(progress * 6)
      const pts = [[3, 3, 5, 1], [7, 4, 1, 5], [8, 8, 5, 1], [4, 9, 1, 4], [10, 11, 3, 1], [2, 13, 5, 1]]
      for (let i = 0; i < n; i++) {
        const [a, b, w, h] = pts[i]
        ctx.fillRect(tx * TILE + a, ty * TILE + b, w, h)
      }
    }
  }

  /** Semi-transparent preview of the block that would be placed. */
  drawGhost(tile: number, tx: number, ty: number) {
    const atlas = getAtlas()
    const row = atlas.index.get(tile)
    if (row === undefined) return
    this.ctx.globalAlpha = 0.55
    this.ctx.drawImage(atlas.canvas, 0, row * TILE, TILE, TILE, tx * TILE, ty * TILE, TILE, TILE)
    this.ctx.globalAlpha = 1
  }

  drawLighting(canvas: HTMLCanvasElement, x0: number, y0: number, w: number, h: number) {
    const ctx = this.ctx
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(canvas, 0, 0, w, h, x0 * TILE - TILE / 2, y0 * TILE - TILE / 2, w * TILE, h * TILE)
    ctx.imageSmoothingEnabled = false
  }

  endWorld() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  vignette(strength: number, color = '255,40,60') {
    if (strength <= 0) return
    const ctx = this.ctx
    const g = ctx.createRadialGradient(this.devW / 2, this.devH / 2, this.devH * 0.3, this.devW / 2, this.devH / 2, this.devH * 0.85)
    g.addColorStop(0, `rgba(${color},0)`)
    g.addColorStop(1, `rgba(${color},${strength})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, this.devW, this.devH)
  }
}

export const isWater = (id: number) => id === T.WATER
