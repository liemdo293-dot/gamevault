import { playSound } from '../../lib/sound'
import { DAY_LENGTH, REACH, SAVE_VERSION, TILE, WORLD_H, WORLD_W } from './constants'
import { Camera } from './engine/Camera'
import { GameLoop } from './engine/GameLoop'
import { Input } from './engine/Input'
import { overlaps } from './engine/Physics'
import { DroppedItem } from './entities/DroppedItem'
import type { Enemy } from './entities/Enemy'
import { Particles } from './entities/Particles'
import { Player } from './player/Player'
import { drawPlayer } from './player/PlayerAnimations'
import { Lighting } from './render/Lighting'
import { Minimap } from './render/Minimap'
import { Renderer } from './render/Renderer'
import { canPlace, CONSTRUCTION, place, SOFT_PLANTS } from './systems/Building'
import { swing, trySpawn } from './systems/Combat'
import { craft, type Recipe } from './systems/Crafting'
import { clockString, daylight, isNight } from './systems/DayNight'
import { Inventory, type Slot } from './systems/Inventory'
import { ITEMS } from './systems/Items'
import { miningTime, tileDrops, treasureLoot, wallMiningTime } from './systems/Mining'
import { saveWorld, type WorldSave, type WorldStats } from './systems/SaveSystem'
import { BIOMES, type SurfaceBiome } from './world/Biomes'
import { T, tileDef } from './world/Tiles'
import { World } from './world/World'

export interface HudSnapshot {
  hp: number
  maxHp: number
  clock: string
  night: boolean
  biome: string
  depth: string
  hotbar: (Slot | null)[]
  selected: number
  invVersion: number
  dead: boolean
  nearWorkbench: boolean
  target: string | null
  heldName: string | null
  counts: { wood: number; stone: number; ore: number }
  ptx: number
  pty: number
}

export interface GameHooks {
  onHud: (s: HudSnapshot) => void
  onMessage: (text: string) => void
  onCounters: (add: Record<string, number>, max: Record<string, number>) => void
  onOpenCrafting: () => void
}

export class Game {
  world: World
  player: Player
  inv: Inventory
  input = new Input()
  cam = new Camera()
  renderer: Renderer
  lighting = new Lighting()
  minimap: Minimap
  particles = new Particles()
  enemies: Enemy[] = []
  drops: DroppedItem[] = []
  loop: GameLoop
  time: number
  stats: WorldStats
  spawn: { x: number; y: number }
  playMs: number
  paused = false
  /** tile chosen by tapping / mouse */
  selected: { x: number; y: number } | null = null
  mouseAim = false
  mineProgress = 0
  mineKey = ''
  private timers = { light: 0, explore: 0, spawn: 0, unload: 0, hud: 0, counters: 0, autosave: 0, respawn: 0 }
  private pendingAdd: Record<string, number> = {}
  private pendingMax: Record<string, number> = {}
  private wasNight = false
  private nightDeath = false
  private lastBiome = ''
  private hurtFlash = 0
  private renderT = 0
  sessionActions = 0
  /** chosen player skin, saved with the world */
  skin: string

  constructor(
    canvas: HTMLCanvasElement,
    public save: WorldSave,
    private hooks: GameHooks,
  ) {
    this.world = new World(save.seed, save.chunks, save.explored)
    this.player = new Player(save.player.x, save.player.y)
    this.player.hp = save.player.hp
    this.inv = Inventory.from(save.inventory, save.selected)
    this.time = save.time
    this.stats = { ...save.stats, biomes: [...save.stats.biomes], resources: [...save.stats.resources] }
    this.spawn = save.spawn
    this.playMs = save.playMs
    this.skin = save.skin ?? 'adventurer'
    this.renderer = new Renderer(canvas)
    this.minimap = new Minimap(this.world)
    this.world.onTileChange = (x, y) => this.minimap.tileChanged(x, y)
    this.wasNight = isNight(this.time)
    this.loop = new GameLoop(
      (dt) => this.update(dt),
      (_a, frame) => this.render(frame),
    )
    this.resize()
    this.cam.follow(this.player.cx, this.player.cy, 0, true)
    this.addCounter('pw_entered', 1)
    this.flushCounters()
  }

  // ---------- lifecycle ----------
  start() {
    this.loop.start()
  }
  stop() {
    this.loop.stop()
  }
  setPaused(p: boolean) {
    this.paused = p
    this.input.clearKeys()
    if (p) {
      this.loop.stop()
      this.render(0)
    } else this.loop.start()
  }
  resize() {
    this.renderer.resize(this.cam)
    this.timers.light = 0
    if (this.paused || !this.loop.running) this.render(0)
  }

  // ---------- helpers ----------
  get ptx() {
    return Math.floor(this.player.cx / TILE)
  }
  get pty() {
    return Math.floor(this.player.cy / TILE)
  }
  get held(): string | null {
    return this.inv.held?.id ?? null
  }

  private addCounter(k: string, v: number) {
    this.pendingAdd[k] = (this.pendingAdd[k] ?? 0) + v
  }
  private setMax(k: string, v: number) {
    this.pendingMax[k] = Math.max(this.pendingMax[k] ?? 0, v)
  }
  flushCounters() {
    if (Object.keys(this.pendingAdd).length || Object.keys(this.pendingMax).length) {
      this.hooks.onCounters(this.pendingAdd, this.pendingMax)
      this.pendingAdd = {}
      this.pendingMax = {}
    }
  }

  private nearTile(id: number, r = 4): { x: number; y: number } | null {
    for (let y = this.pty - r; y <= this.pty + r; y++) for (let x = this.ptx - r; x <= this.ptx + r; x++) if (this.world.fg(x, y) === id) return { x, y }
    return null
  }

  nearWorkbench(): boolean {
    return !!this.nearTile(T.TABLE)
  }

  /** Crafting stations within 4 tiles. */
  stations() {
    return { workbench: this.nearWorkbench(), furnace: !!this.nearTile(T.FURNACE) }
  }

  inReach(x: number, y: number) {
    return Math.hypot(x + 0.5 - this.player.cx / TILE, y + 0.5 - this.player.cy / TILE) <= REACH
  }

  /** Converts a screen (CSS) point to a tile. */
  screenToTile(clientX: number, clientY: number) {
    const r = this.renderer.canvas.getBoundingClientRect()
    const dpr = this.renderer.devW / r.width
    const wx = ((clientX - r.left) * dpr) / this.renderer.ps + this.cam.x
    const wy = ((clientY - r.top) * dpr) / this.renderer.ps + this.cam.y
    return { x: Math.floor(wx / TILE), y: Math.floor(wy / TILE) }
  }

  /**
   * Selects the tapped tile. With placeTap, tapping a free tile while holding a
   * block places it right there (touch: tap = place, mouse: left click on air).
   * Returns true when a placement was queued.
   */
  tapAt(clientX: number, clientY: number, placeTap = false): boolean {
    const t = this.screenToTile(clientX, clientY)
    if (this.inReach(t.x, t.y)) {
      this.selected = t
      // face the tapped tile
      this.player.facing = t.x + 0.5 >= this.player.cx / TILE ? 1 : -1
      const def = this.held ? ITEMS[this.held] : undefined
      if (placeTap && def && (def.place !== undefined || def.wall !== undefined) && canPlace(this.world, this.player, this.held!, t.x, t.y)) {
        this.input.pressPlace()
        return true
      }
    } else this.selected = null
    return false
  }

  /** Puts items straight into the inventory; whatever does not fit is dropped (never lost). */
  private collect(item: string, count: number, x: number, y: number) {
    const left = this.inv.add(item, count)
    if (left < count && !this.stats.resources.includes(item)) {
      this.stats.resources.push(item)
      this.setMax('pw_resources', this.stats.resources.length)
    }
    if (left > 0) {
      this.give(item, left, x, y)
      this.hooks.onMessage('Inventar voll – Gegenstände liegen am Boden.')
    }
  }

  private openTreasure(x: number, y: number) {
    const depth = y - this.world.gen.height(Math.max(0, Math.min(WORLD_W - 1, x)))
    const loot = treasureLoot(this.world.seed, x, y, depth)
    for (const [item, n] of loot) this.collect(item, n, x * TILE + 4, y * TILE + 4)
    this.world.setFg(x, y, T.AIR)
    this.particles.burst(x * TILE + 8, y * TILE + 8, 18, ['#ffd35c', '#fff3b0', '#ffffff'], 120, -40)
    playSound('levelup')
    this.hooks.onMessage('Schatztruhe: ' + loot.map(([i, n]) => `${n}× ${ITEMS[i]?.name ?? i}`).join(', '))
    this.addCounter('pw_mined', 1)
    this.emitHud()
  }

  /** Target for mining: tapped tile, else first non-air tile along the aim direction. */
  mineTarget(): { x: number; y: number; wall: boolean } | null {
    if (this.selected && this.inReach(this.selected.x, this.selected.y)) {
      const { x, y } = this.selected
      if (this.world.fg(x, y) !== T.AIR && this.world.fg(x, y) !== T.WATER) return { x, y, wall: false }
      if (this.world.bg(x, y)) return { x, y, wall: true }
      return null
    }
    const ax = Math.abs(this.input.moveY) > 0.5 && Math.abs(this.input.moveX) < 0.5 ? 0 : this.player.facing
    const ay = this.input.moveY > 0.5 ? 1 : this.input.moveY < -0.5 ? -1 : 0
    const startY = ay !== 0 ? this.pty : Math.floor((this.player.y + 6) / TILE)
    const rows = ay === 0 ? [Math.floor((this.player.y + 6) / TILE), Math.floor((this.player.y + this.player.h - 4) / TILE)] : [startY]
    for (let d = 1; d <= 3; d++)
      for (const ry of rows) {
        const x = this.ptx + ax * d
        const y = ry + ay * d
        const id = this.world.fg(x, y)
        if (id !== T.AIR && id !== T.WATER) return { x, y, wall: false }
      }
    return null
  }

  placeTarget(): { x: number; y: number } | null {
    const item = this.held
    if (!item) return null
    if (this.selected && this.inReach(this.selected.x, this.selected.y)) return canPlace(this.world, this.player, item, this.selected.x, this.selected.y) ? this.selected : null
    const ay = this.input.moveY > 0.5 ? 1 : this.input.moveY < -0.5 ? -1 : 0
    const candidates: [number, number][] = ay
      ? [[this.ptx, this.pty + ay * 2], [this.ptx + this.player.facing, this.pty + ay]]
      : [
          [this.ptx + this.player.facing, Math.floor((this.player.y + this.player.h - 4) / TILE)],
          [this.ptx + this.player.facing, Math.floor((this.player.y + 6) / TILE)],
          [this.ptx + this.player.facing * 2, Math.floor((this.player.y + this.player.h - 4) / TILE)],
          [this.ptx + this.player.facing, Math.floor((this.player.y + this.player.h) / TILE) + 0],
        ]
    for (const [x, y] of candidates) if (canPlace(this.world, this.player, item, x, y)) return { x, y }
    return null
  }

  // ---------- actions ----------
  craft(rec: Recipe) {
    if (craft(this.inv, rec, this.stations())) {
      playSound('pop')
      this.emitHud()
      return true
    }
    playSound('error')
    return false
  }

  setSkin(id: string) {
    this.skin = id
    if (this.paused || !this.loop.running) this.render(0)
  }

  selectSlot(i: number) {
    this.inv.select(i)
    this.selected = null
    this.emitHud()
  }

  moveSlot(from: number, to: number) {
    this.inv.move(from, to)
    this.emitHud()
  }

  private give(item: string, count: number, x: number, y: number) {
    this.drops.push(new DroppedItem(item, count, x, y))
  }

  private breakTile(x: number, y: number) {
    const id = this.world.fg(x, y)
    if (id === T.TREASURE) return this.openTreasure(x, y)
    const def = tileDef(id)
    for (const [item, n] of tileDrops(id)) this.collect(item, n, x * TILE + 4, y * TILE + 4)
    this.world.setFg(x, y, T.AIR)
    this.particles.burst(x * TILE + 8, y * TILE + 8, 10, [def.color, '#00000055'], 80)
    playSound('pop')
    this.stats.mined++
    this.sessionActions++
    this.addCounter('pw_mined', 1)
    // plants and furniture on top lose their support
    const above = this.world.fg(x, y - 1)
    if (tileDef(above).needsGround) this.breakTile(x, y - 1)
    // trees: break connected logs above for a satisfying chop
    if ((id === T.LOG || id === T.CACTUS || id === T.SHROOM_STEM) && (above === id)) this.breakTile(x, y - 1)
    this.emitHud()
  }

  private consume(slotIndex: number) {
    const s = this.inv.slots[slotIndex]
    const def = s && ITEMS[s.id]
    if (!def?.heal) return false
    if (this.player.hp >= this.player.maxHp) {
      this.hooks.onMessage('Leben bereits voll')
      return true
    }
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + def.heal)
    this.inv.takeFromSlot(slotIndex)
    this.particles.burst(this.player.cx, this.player.y + 6, 10, ['#5dff8f', '#ffffff'], 60, -60)
    playSound('score')
    return true
  }

  private interact() {
    if (this.consume(this.inv.selected)) return
    const near = (id: number) => {
      for (let y = this.pty - 2; y <= this.pty + 2; y++) for (let x = this.ptx - 2; x <= this.ptx + 2; x++) if (this.world.fg(x, y) === id) return { x, y }
      return null
    }
    const chest = near(T.TREASURE)
    if (chest) return this.openTreasure(chest.x, chest.y)
    const bed = near(T.BED)
    if (bed) {
      this.spawn = { x: bed.x * TILE, y: (bed.y - 1) * TILE - 12 }
      if (isNight(this.time)) {
        this.time = 0.0
        this.wasNight = false
        this.hooks.onMessage('Du hast bis zum Morgen geschlafen. Spawnpunkt gesetzt.')
      } else this.hooks.onMessage('Spawnpunkt gesetzt.')
      playSound('levelup')
      return
    }
    if (near(T.TABLE) || near(T.FURNACE)) {
      this.hooks.onOpenCrafting()
      return
    }
    this.hooks.onMessage('Hier gibt es nichts zu tun.')
  }

  private attack() {
    const p = this.player
    if (p.attackCd > 0) return
    const def = this.held ? ITEMS[this.held] : undefined
    const dmg = def?.damage ?? 3
    const range = def?.range ?? 1.3
    p.attackT = 0.3
    p.attackCd = def?.kind === 'weapon' ? 0.35 : 0.45
    const hits = swing(p, this.enemies, dmg, range)
    if (hits.length) {
      playSound('hit')
      this.cam.shake = 3
      for (const e of hits) this.particles.burst(e.cx, e.cy, 6, ['#ffffff', '#ffd35c'], 90)
    } else playSound('move')
  }

  // ---------- update ----------
  update(dt: number) {
    if (this.paused) return
    this.playMs += dt * 1000
    const p = this.player
    const input = this.input
    input.sync()

    if (p.dead) {
      this.timers.respawn += dt
      if (this.timers.respawn > 2.5) {
        p.dead = false
        p.hp = p.maxHp
        p.x = this.spawn.x
        p.y = this.spawn.y
        p.vx = p.vy = 0
        this.enemies = []
        this.timers.respawn = 0
        this.cam.follow(p.cx, p.cy, 0, true)
      }
      input.consumeJump()
      input.consumePlace()
      input.consumeAttack()
      input.consumeInteract()
    } else {
      p.update(dt, input, this.world)
      if (this.selected && !this.inReach(this.selected.x, this.selected.y)) this.selected = null

      // mining
      const target = input.mineHeld ? this.mineTarget() : null
      if (target) {
        const key = `${target.x},${target.y},${target.wall}`
        if (key !== this.mineKey) {
          this.mineKey = key
          this.mineProgress = 0
        }
        const t = target.wall ? wallMiningTime(this.world.bg(target.x, target.y), this.held) : miningTime(this.world.fg(target.x, target.y), this.held)
        p.miningT = 0.15
        p.facing = target.x + 0.5 > p.cx / TILE ? 1 : target.x + 0.5 < p.cx / TILE ? -1 : p.facing
        if (Number.isFinite(t)) {
          this.mineProgress += dt / t
          if (Math.random() < 0.15) this.particles.burst(target.x * TILE + 8, target.y * TILE + 8, 1, [tileDef(this.world.fg(target.x, target.y)).color], 50)
          if (this.mineProgress >= 1) {
            if (target.wall) {
              const wall = this.world.bg(target.x, target.y)
              const drop = tileDef(wall).drop
              if (drop) this.give(drop, 1, target.x * TILE + 4, target.y * TILE + 4)
              this.world.setBg(target.x, target.y, 0)
              playSound('pop')
            } else this.breakTile(target.x, target.y)
            this.mineProgress = 0
            this.mineKey = ''
          }
        } else if (this.mineProgress === 0) {
          this.mineProgress = -1
          this.hooks.onMessage('Dafür brauchst du eine bessere Spitzhacke.')
          playSound('error')
        }
      } else {
        this.mineProgress = 0
        this.mineKey = ''
      }

      if (input.consumeAttack() || (input.attackHeld && p.attackCd <= 0)) this.attack()

      if (input.consumePlace()) {
        const item = this.held
        const def = item ? ITEMS[item] : undefined
        if (def?.kind === 'consumable') this.consume(this.inv.selected)
        else if (item && (def?.place !== undefined || def?.wall !== undefined)) {
          const t = this.placeTarget()
          if (t) {
            // grass tufts and ferns make way (and drop) instead of being silently overwritten
            if (def.place !== undefined && SOFT_PLANTS.has(this.world.fg(t.x, t.y))) this.breakTile(t.x, t.y)
            place(this.world, item, t.x, t.y)
            this.inv.takeFromSlot(this.inv.selected)
            playSound('move')
            this.emitHud()
            this.stats.placed++
            this.sessionActions++
            this.addCounter('pw_placed', 1)
            if (CONSTRUCTION.has(item)) {
              this.stats.buildPieces++
              if (item === 'door') this.stats.doors++
              if (!this.stats.buildingDone && this.stats.doors >= 1 && this.stats.buildPieces >= 20) {
                this.stats.buildingDone = true
                this.addCounter('pw_buildings', 1)
                this.hooks.onMessage('Dein erstes Gebäude steht!')
              }
            }
          } else playSound('error')
        }
      }
      if (input.consumeInteract()) this.interact()
    }

    // enemies
    const night = isNight(this.time)
    for (const e of this.enemies) {
      e.update(dt, this.world, p.cx, p.cy)
      if (!p.dead && overlaps(e, p)) {
        if (p.damage(Math.max(1, e.def.dmg - this.inv.defense()), e.cx)) {
          this.hurtFlash = 0.5
          this.cam.shake = 5
          playSound('error')
          if (p.dead) {
            if (night) this.nightDeath = true
            this.hooks.onMessage('Du wurdest besiegt … Respawn am Spawnpunkt.')
            playSound('gameover')
          }
        }
      }
    }
    const dead = this.enemies.filter((e) => e.hp <= 0)
    for (const e of dead) {
      for (const d of e.def.drops) if (Math.random() < d.chance) this.give(d.id, d.min + Math.floor(Math.random() * (d.max - d.min + 1)), e.cx, e.cy)
      this.particles.burst(e.cx, e.cy, 14, [e.colors[0], '#ffffff'], 110)
      this.stats.kills++
      this.addCounter('pw_kills', 1)
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0 && Math.abs(e.cx - p.cx) < 70 * TILE && e.y < WORLD_H * TILE)

    this.timers.spawn += dt
    if (this.timers.spawn > 1) {
      this.timers.spawn = 0
      const e = trySpawn(this.world, p, this.enemies, night)
      if (e) this.enemies.push(e)
    }

    // drops & pickup
    for (const d of this.drops) d.update(dt, this.world, p.cx, p.cy)
    this.drops = this.drops.filter((d) => {
      if (!p.dead && Math.hypot(d.x + 4 - p.cx, d.y + 4 - p.cy) < 12) {
        const left = this.inv.add(d.item, d.count)
        if (left < d.count) {
          if (!this.stats.resources.includes(d.item)) {
            this.stats.resources.push(d.item)
            this.setMax('pw_resources', this.stats.resources.length)
          }
          playSound('click')
        }
        d.count = left
        return left > 0
      }
      // items never despawn, so a full inventory cannot destroy anything
      return true
    })
    this.particles.update(dt)
    this.hurtFlash = Math.max(0, this.hurtFlash - dt)

    // day / night
    this.time = (this.time + dt / DAY_LENGTH) % 1
    const nowNight = isNight(this.time)
    if (this.wasNight && !nowNight) {
      if (!this.nightDeath) {
        this.stats.nights++
        this.addCounter('pw_nights', 1)
        this.hooks.onMessage('Die Nacht ist überstanden!')
      }
      this.nightDeath = false
    }
    if (!this.wasNight && nowNight) this.hooks.onMessage('Die Nacht bricht herein … Monster werden aktiver.')
    this.wasNight = nowNight

    // exploration, biomes
    this.timers.explore += dt
    if (this.timers.explore > 0.25) {
      this.timers.explore = 0
      this.minimap.reveal(this.world.explore(this.ptx, this.pty, 13))
      const b = this.world.biomeAt(this.ptx, this.pty)
      if (b !== this.lastBiome) {
        this.lastBiome = b
        if (!this.stats.biomes.includes(b)) {
          this.stats.biomes.push(b)
          this.setMax('pw_biomes', this.stats.biomes.length)
          if (this.stats.biomes.length > 1) this.hooks.onMessage(`Neues Biom entdeckt: ${BIOMES[b].name}`)
        }
      }
    }
    this.timers.unload += dt
    if (this.timers.unload > 3) {
      this.timers.unload = 0
      this.world.unloadFar(this.ptx, this.pty, 3)
    }
    this.timers.counters += dt
    if (this.timers.counters > 2) {
      this.timers.counters = 0
      this.flushCounters()
    }
    this.timers.autosave += dt
    if (this.timers.autosave > 45) {
      this.timers.autosave = 0
      void this.persist()
    }
    this.timers.hud += dt
    if (this.timers.hud > 0.1) {
      this.timers.hud = 0
      this.emitHud()
    }
    this.cam.follow(p.cx, p.cy - 8, dt)
  }

  emitHud() {
    const p = this.player
    const depth = this.pty - this.world.gen.height(Math.max(0, Math.min(WORLD_W - 1, this.ptx)))
    const mt = this.selected
    const tname = mt ? (this.world.fg(mt.x, mt.y) ? tileDef(this.world.fg(mt.x, mt.y)).name : this.world.bg(mt.x, mt.y) ? tileDef(this.world.bg(mt.x, mt.y)).name : null) : null
    this.hooks.onHud({
      hp: p.hp,
      maxHp: p.maxHp,
      clock: clockString(this.time),
      night: isNight(this.time),
      biome: BIOMES[this.world.biomeAt(this.ptx, this.pty)].name,
      depth: depth > 2 ? `${depth} m Tiefe` : 'Oberfläche',
      hotbar: this.inv.slots.slice(0, 9).map((s) => (s ? { ...s } : null)),
      selected: this.inv.selected,
      invVersion: this.inv.version,
      dead: p.dead,
      nearWorkbench: this.nearWorkbench(),
      target: tname,
      heldName: this.held ? (ITEMS[this.held]?.name ?? null) : null,
      counts: { wood: this.inv.count('wood'), stone: this.inv.count('stone'), ore: this.inv.count('coal') + this.inv.count('copper') + this.inv.count('iron') + this.inv.count('gold') + this.inv.count('amethyst') },
      ptx: this.ptx,
      pty: this.pty,
    })
  }

  // ---------- render ----------
  render(frame: number) {
    this.renderT += frame
    const r = this.renderer
    const cam = this.cam
    const surfaceY = this.world.gen.height(Math.max(0, Math.min(WORLD_W - 1, this.ptx)))
    const depthFactor = Math.max(0, Math.min(1, (cam.y / TILE - surfaceY + 4) / 18))
    const sb = this.world.gen.biome(Math.max(0, Math.min(WORLD_W - 1, this.ptx))) as SurfaceBiome
    r.drawSky(cam, this.time, sb, depthFactor)
    r.beginWorld(cam)
    r.drawChunks(this.world, cam)
    // lighting is recomputed a few times per second
    const lx0 = Math.floor(cam.x / TILE) - 2
    const ly0 = Math.floor(cam.y / TILE) - 2
    const lw = Math.ceil(cam.w / TILE) + 5
    const lh = Math.ceil(cam.h / TILE) + 5
    this.timers.light -= frame
    if (this.timers.light <= 0 || this.lighting.x0 !== lx0 || this.lighting.y0 !== ly0) {
      this.timers.light = 0.15
      this.lighting.compute(this.world, lx0, ly0, lw, lh, daylight(this.time), { tx: this.ptx, ty: this.pty })
    }
    r.drawWater(this.lighting.waterSurface, this.renderT)
    const ctx = r.ctx
    for (const d of this.drops) d.draw(ctx)
    for (const e of this.enemies) e.draw(ctx)
    if (!this.player.dead) drawPlayer(ctx, this.player, this.held, this.skin)
    this.particles.draw(ctx)
    r.drawLighting(this.lighting.canvas, this.lighting.x0, this.lighting.y0, this.lighting.w, this.lighting.h)
    // target marker (drawn above lighting so it is always visible)
    if (!this.player.dead) {
      const mt = this.mineTarget()
      const def = this.held ? ITEMS[this.held] : undefined
      if ((def?.place !== undefined || def?.wall !== undefined) && !this.input.mineHeld) {
        const pt = this.placeTarget()
        if (pt) {
          if (def.place !== undefined) r.drawGhost(def.place, pt.x, pt.y)
          r.drawTarget(pt.x, pt.y, 0, true)
        }
        else if (this.selected) r.drawTarget(this.selected.x, this.selected.y, 0, false)
      } else if (mt) r.drawTarget(mt.x, mt.y, Math.max(0, this.mineProgress), Number.isFinite(miningTime(this.world.fg(mt.x, mt.y), this.held)) || mt.wall)
    }
    r.endWorld()
    r.vignette(this.hurtFlash * 0.6)
    if (this.player.hp < 30 && !this.player.dead) r.vignette(0.25 + Math.sin(this.renderT * 4) * 0.08)
    this.minimap.flush()
  }

  // ---------- save ----------
  snapshotSave(): WorldSave {
    return {
      ...this.save,
      version: SAVE_VERSION,
      updatedAt: Date.now(),
      playMs: Math.round(this.playMs),
      time: this.time,
      player: { x: this.player.dead ? this.spawn.x : this.player.x, y: this.player.dead ? this.spawn.y : this.player.y, hp: Math.max(1, this.player.hp) },
      spawn: this.spawn,
      inventory: this.inv.slots.map((s) => (s ? { ...s } : null)),
      selected: this.inv.selected,
      skin: this.skin,
      chunks: this.world.modifiedChunks(),
      explored: this.world.explored.slice(),
      stats: { ...this.stats, biomes: [...this.stats.biomes], resources: [...this.stats.resources] },
    }
  }

  async persist() {
    const s = this.snapshotSave()
    await saveWorld(s)
    this.save = s
  }

  destroy() {
    this.loop.stop()
    this.flushCounters()
  }
}
