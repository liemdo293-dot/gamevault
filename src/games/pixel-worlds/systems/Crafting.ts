import type { Inventory } from './Inventory'

export interface Recipe {
  id: string
  out: { id: string; count: number }
  input: { id: string; count: number }[]
  station: 'none' | 'workbench'
  group: 'Grundlagen' | 'Werkzeuge' | 'Waffen' | 'Bauen' | 'Möbel' | 'Verbrauch'
}

const r = (id: string, out: [string, number], input: [string, number][], station: Recipe['station'], group: Recipe['group']): Recipe => ({
  id,
  out: { id: out[0], count: out[1] },
  input: input.map(([i, c]) => ({ id: i, count: c })),
  station,
  group,
})

// Extensible data-driven recipe list.
export const RECIPES: Recipe[] = [
  r('planks', ['planks', 4], [['wood', 1]], 'none', 'Grundlagen'),
  r('planks_shroom', ['planks', 4], [['shroomwood', 1]], 'none', 'Grundlagen'),
  r('stick', ['stick', 4], [['planks', 2]], 'none', 'Grundlagen'),
  r('workbench', ['workbench', 1], [['planks', 8]], 'none', 'Grundlagen'),
  r('torch', ['torch', 4], [['stick', 1], ['coal', 1]], 'none', 'Grundlagen'),
  r('torch_gel', ['torch', 3], [['stick', 1], ['gel', 1]], 'none', 'Grundlagen'),
  r('platform', ['platform', 4], [['planks', 1]], 'none', 'Bauen'),
  r('wood_pick', ['wood_pick', 1], [['planks', 6], ['stick', 2]], 'workbench', 'Werkzeuge'),
  r('stone_pick', ['stone_pick', 1], [['stone', 6], ['stick', 2]], 'workbench', 'Werkzeuge'),
  r('stone_axe', ['stone_axe', 1], [['stone', 4], ['stick', 2]], 'workbench', 'Werkzeuge'),
  r('copper_pick', ['copper_pick', 1], [['copper', 8], ['stick', 2]], 'workbench', 'Werkzeuge'),
  r('iron_pick', ['iron_pick', 1], [['iron', 10], ['stick', 2]], 'workbench', 'Werkzeuge'),
  r('iron_axe', ['iron_axe', 1], [['iron', 6], ['stick', 2]], 'workbench', 'Werkzeuge'),
  r('crystal_pick', ['crystal_pick', 1], [['amethyst', 6], ['crystal', 6], ['iron', 4]], 'workbench', 'Werkzeuge'),
  r('wood_sword', ['wood_sword', 1], [['planks', 5], ['stick', 1]], 'workbench', 'Waffen'),
  r('stone_sword', ['stone_sword', 1], [['stone', 6], ['stick', 1]], 'workbench', 'Waffen'),
  r('copper_sword', ['copper_sword', 1], [['copper', 7], ['stick', 1]], 'workbench', 'Waffen'),
  r('iron_sword', ['iron_sword', 1], [['iron', 9], ['stick', 1]], 'workbench', 'Waffen'),
  r('crystal_sword', ['crystal_sword', 1], [['amethyst', 8], ['crystal', 4], ['gold', 3]], 'workbench', 'Waffen'),
  r('bricks', ['bricks', 2], [['stone', 2]], 'workbench', 'Bauen'),
  r('glass', ['glass', 2], [['sand', 3]], 'workbench', 'Bauen'),
  r('door', ['door', 1], [['planks', 6]], 'workbench', 'Bauen'),
  r('stairs', ['stairs', 2], [['planks', 3]], 'workbench', 'Bauen'),
  r('wall_planks', ['wall_planks', 4], [['planks', 1]], 'workbench', 'Bauen'),
  r('wall_bricks', ['wall_bricks', 4], [['bricks', 1]], 'workbench', 'Bauen'),
  r('chair', ['chair', 1], [['planks', 4]], 'workbench', 'Möbel'),
  r('bed', ['bed', 1], [['planks', 10], ['leaves', 8]], 'workbench', 'Möbel'),
  r('lantern', ['lantern', 1], [['iron', 2], ['torch', 1]], 'workbench', 'Möbel'),
  r('potion', ['potion', 1], [['flower', 3], ['mushroom', 1]], 'none', 'Verbrauch'),
  r('stew', ['stew', 1], [['mushroom', 3], ['glowcap', 1]], 'none', 'Verbrauch'),
]

export function canCraft(inv: Inventory, rec: Recipe, nearWorkbench: boolean): { ok: boolean; missing: { id: string; need: number; have: number }[]; station: boolean } {
  const missing = rec.input.map((i) => ({ id: i.id, need: i.count, have: inv.count(i.id) })).filter((m) => m.have < m.need)
  const station = rec.station === 'none' || nearWorkbench
  return { ok: !missing.length && station && inv.canAdd(rec.out.id, rec.out.count), missing, station }
}

export function craft(inv: Inventory, rec: Recipe, nearWorkbench: boolean): boolean {
  if (!canCraft(inv, rec, nearWorkbench).ok) return false
  for (const i of rec.input) inv.remove(i.id, i.count)
  inv.add(rec.out.id, rec.out.count)
  return true
}
