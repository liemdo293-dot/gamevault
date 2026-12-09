import { describe, expect, it } from 'vitest'
import { WorldGenerator } from '../src/games/pixel-worlds/world/WorldGenerator'
import { Inventory } from '../src/games/pixel-worlds/systems/Inventory'
import { canCraft, craft, RECIPES } from '../src/games/pixel-worlds/systems/Crafting'
import { seedFromText, saveWorld, loadWorld, listWorlds, deleteWorld, emptyStats } from '../src/games/pixel-worlds/systems/SaveSystem'

const recipe = (id: string) => RECIPES.find((r) => r.id === id)!

describe('world generation', () => {
  it('is deterministic for the same seed', () => {
    const a = new WorldGenerator(1234)
    const b = new WorldGenerator(1234)
    for (let x = 0; x < 600; x += 37) {
      expect(a.height(x)).toBe(b.height(x))
      expect(a.biome(x)).toBe(b.biome(x))
      for (let y = 0; y < 200; y += 23) expect(a.base(x, y)).toEqual(b.base(x, y))
    }
  })
  it('different seeds give different terrain', () => {
    const a = new WorldGenerator(1)
    const b = new WorldGenerator(2)
    let diff = 0
    for (let x = 0; x < 600; x += 10) if (a.height(x) !== b.height(x)) diff++
    expect(diff).toBeGreaterThan(5)
  })
  it('text seeds are stable', () => {
    expect(seedFromText('hello')).toBe(seedFromText('hello'))
    expect(seedFromText('hello')).not.toBe(seedFromText('world'))
  })
})

describe('inventory and crafting', () => {
  it('stacks items and reports leftovers', () => {
    const inv = new Inventory()
    expect(inv.add('wood', 10)).toBe(0)
    expect(inv.count('wood')).toBe(10)
  })
  it('crafts planks without a station and needs a workbench for tools', () => {
    const inv = new Inventory()
    inv.add('wood', 3)
    expect(craft(inv, recipe('planks'), false)).toBe(true)
    expect(inv.count('wood')).toBe(2)
    expect(inv.count('planks')).toBe(4)
    inv.add('planks', 10)
    inv.add('stick', 2)
    expect(canCraft(inv, recipe('wood_pick'), false).ok).toBe(false)
    expect(craft(inv, recipe('wood_pick'), true)).toBe(true)
    expect(inv.count('wood_pick')).toBe(1)
  })
})

describe('save system', () => {
  it('saves, lists, loads and deletes worlds in IndexedDB', async () => {
    const id = 'test-world'
    const now = Date.now()
    // Minimal save; only fields the save system itself reads are relevant.
    const save = {
      id, name: 'Testwelt', seed: 42, createdAt: now, updatedAt: now,
      chunks: {}, explored: new Uint8Array(0), stats: emptyStats(),
    } as unknown as Parameters<typeof saveWorld>[0]
    Object.assign(save as object, { player: { x: 1, y: 2, hp: 10, maxHp: 10 }, inventory: [], selected: 0, time: 0 })
    await saveWorld(save)
    expect((await listWorlds()).map((w) => w.id)).toContain(id)
    expect((await loadWorld(id))?.name).toBe('Testwelt')
    await deleteWorld(id)
    expect((await listWorlds()).map((w) => w.id)).not.toContain(id)
  })
})
