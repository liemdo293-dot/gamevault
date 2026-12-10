import { describe, expect, it } from 'vitest'
import { CHUNK } from '../src/games/pixel-worlds/constants'
import { Player } from '../src/games/pixel-worlds/player/Player'
import { canPlace, place } from '../src/games/pixel-worlds/systems/Building'
import { canCraft, craft, RECIPE_GROUPS, RECIPES } from '../src/games/pixel-worlds/systems/Crafting'
import { Inventory } from '../src/games/pixel-worlds/systems/Inventory'
import { ITEMS } from '../src/games/pixel-worlds/systems/Items'
import { tileDrops, treasureLoot, wallMiningTime } from '../src/games/pixel-worlds/systems/Mining'
import { T, TILES } from '../src/games/pixel-worlds/world/Tiles'
import { World } from '../src/games/pixel-worlds/world/World'
import { WorldGenerator } from '../src/games/pixel-worlds/world/WorldGenerator'

const recipe = (id: string) => RECIPES.find((r) => r.id === id)!
const ALL = { workbench: true, furnace: true }

describe('content update: data integrity', () => {
  it('every recipe uses existing items and a known category', () => {
    for (const r of RECIPES) {
      expect(ITEMS[r.out.id], r.id).toBeDefined()
      for (const i of r.input) expect(ITEMS[i.id], `${r.id}:${i.id}`).toBeDefined()
      expect(RECIPE_GROUPS).toContain(r.group)
    }
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length)
    expect(RECIPES.length).toBeGreaterThanOrEqual(30 + 25)
  })
  it('every tile drop is an item and every placeable item has a tile', () => {
    for (const [id, t] of Object.entries(TILES)) if (t.drop) expect(ITEMS[t.drop], `tile ${id}`).toBeDefined()
    for (const it of Object.values(ITEMS)) {
      if (it.place !== undefined) expect(TILES[it.place], it.id).toBeDefined()
      if (it.wall !== undefined) expect(TILES[it.wall], it.id).toBeDefined()
      expect(it.maxStack === 1 || it.maxStack === 99).toBe(true)
    }
    for (const k of Object.keys(TILES)) expect(Number(k)).toBeLessThan(256)
  })
  it('new blocks drop themselves when mined', () => {
    for (const t of [T.MARBLE, T.RED_BRICKS, T.GOLD_BLOCK, T.BOOKSHELF, T.GLASS_REINFORCED, T.CRYSTAL_LAMP]) {
      const [[item]] = tileDrops(t)
      expect(ITEMS[item].place).toBe(t)
    }
  })
})

describe('content update: crafting', () => {
  it('smelts bars only at a furnace and turns them into blocks', () => {
    const inv = new Inventory()
    inv.add('gold', 12)
    inv.add('coal', 4)
    expect(canCraft(inv, recipe('gold_bar'), true).ok).toBe(false)
    for (let i = 0; i < 4; i++) expect(craft(inv, recipe('gold_bar'), ALL)).toBe(true)
    expect(inv.count('gold_bar')).toBe(4)
    expect(inv.count('gold')).toBe(0)
    expect(craft(inv, recipe('gold_block'), ALL)).toBe(true)
    expect(inv.count('gold_block')).toBe(1)
    expect(inv.count('gold_bar')).toBe(0)
  })
  it('reports missing ingredients', () => {
    const inv = new Inventory()
    inv.add('planks', 3)
    const c = canCraft(inv, recipe('bookshelf'), ALL)
    expect(c.ok).toBe(false)
    expect(c.missing).toEqual([
      { id: 'planks', need: 8, have: 3 },
      { id: 'stick', need: 2, have: 0 },
    ])
  })
  it('allows crafting into a full inventory when ingredients free a slot', () => {
    const inv = new Inventory()
    for (let i = 0; i < 36; i++) inv.slots[i] = { id: 'dirt', count: 99 }
    inv.slots[5] = { id: 'stone', count: 4 }
    expect(craft(inv, recipe('stone_slab'), ALL)).toBe(true)
    expect(inv.count('stone_slab')).toBe(1)
  })
})

describe('content update: inventory', () => {
  it('stacks to 99 and never loses items', () => {
    const inv = new Inventory()
    expect(inv.add('marble', 150)).toBe(0)
    expect(inv.slots[0]).toEqual({ id: 'marble', count: 99 })
    expect(inv.slots[1]).toEqual({ id: 'marble', count: 51 })
    for (let i = 0; i < 36; i++) inv.slots[i] = { id: 'dirt', count: 99 }
    expect(inv.add('marble', 5)).toBe(5)
  })
  it('armour and shield reduce damage', () => {
    const inv = new Inventory()
    inv.add('iron_armor')
    inv.add('crystal_shield')
    expect(inv.defense()).toBe(7)
  })
})

describe('content update: building', () => {
  const setup = () => {
    const world = new World(42)
    const gen = world.gen
    const x = 700
    const h = gen.height(x)
    // clear a pocket of air above the ground
    for (let y = h - 6; y < h; y++) for (let dx = -6; dx <= 6; dx++) world.setFg(x + dx, y, T.AIR)
    for (let dx = -6; dx <= 6; dx++) world.setFg(x + dx, h, T.STONE)
    const p = new Player(x * 16, (h - 2) * 16)
    return { world, p, x, h }
  }
  it('places next to ground, not into occupied tiles, the player or out of reach', () => {
    const { world, p, x, h } = setup()
    expect(canPlace(world, p, 'red_bricks', x + 2, h - 1)).toBe(true)
    place(world, 'red_bricks', x + 2, h - 1)
    expect(world.fg(x + 2, h - 1)).toBe(T.RED_BRICKS)
    expect(canPlace(world, p, 'marble', x + 2, h - 1)).toBe(false) // occupied
    expect(canPlace(world, p, 'marble', x, h - 1)).toBe(false) // inside the player
    expect(canPlace(world, p, 'marble', x + 8, h - 1)).toBe(false) // beyond 5.5 tiles
  })
  it('marks the chunk modified and dirty so it is saved and re-rendered', () => {
    const { world, x, h } = setup()
    const c = world.chunk(Math.floor((x + 3) / CHUNK), Math.floor((h - 1) / CHUNK))!
    c.dirty = false
    world.setFg(x + 3, h - 1, T.GOLD_BLOCK)
    expect(c.dirty).toBe(true)
    expect(c.modified).toBe(true)
    const saved = world.modifiedChunks()
    const reloaded = new World(42, saved)
    expect(reloaded.fg(x + 3, h - 1)).toBe(T.GOLD_BLOCK)
  })
  it('hammers remove walls much faster', () => {
    expect(wallMiningTime(T.W_STONE, 'iron_hammer')).toBeLessThan(wallMiningTime(T.W_STONE, 'iron_pick'))
  })
})

describe('content update: world generation', () => {
  it('treasure loot is reproducible and non-empty', () => {
    const a = treasureLoot(7, 100, 150, 60)
    expect(a.length).toBeGreaterThan(0)
    expect(treasureLoot(7, 100, 150, 60)).toEqual(a)
    for (const [id, n] of a) {
      expect(ITEMS[id]).toBeDefined()
      expect(n).toBeGreaterThan(0)
    }
  })
  it('generates new content deterministically', () => {
    const seen = new Set<number>()
    const a = new WorldGenerator(99)
    const b = new WorldGenerator(99)
    for (let cx = 0; cx < 48; cx += 2)
      for (let cy = 2; cy < 7; cy++) {
        const ca = a.generateChunk(cx, cy)
        const cb = b.generateChunk(cx, cy)
        expect(ca.fg).toEqual(cb.fg)
        expect(ca.bg).toEqual(cb.bg)
        ca.fg.forEach((t) => seen.add(t))
        ca.bg.forEach((t) => seen.add(t))
      }
    for (const t of [T.TREASURE, T.CLAY, T.MARBLE, T.MINE_SUPPORT, T.W_MINE]) expect(seen.has(t), String(t)).toBe(true)
  })
})

describe('content update: skins', async () => {
  const { SKINS, skinById } = await import('../src/games/pixel-worlds/player/Skins')
  it('has unique skins and falls back to the adventurer for old saves', () => {
    expect(new Set(SKINS.map((s) => s.id)).size).toBe(SKINS.length)
    expect(skinById(undefined).id).toBe('adventurer')
    expect(skinById('wizard').name).toBe('Zauberer')
  })
})
