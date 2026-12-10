import type { Inventory } from './Inventory'

export type Station = 'none' | 'workbench' | 'furnace'
export type RecipeGroup = 'Baumaterialien' | 'Möbel' | 'Dekoration' | 'Werkzeuge' | 'Waffen' | 'Verbrauchsgegenstände'
export const RECIPE_GROUPS: RecipeGroup[] = ['Baumaterialien', 'Möbel', 'Dekoration', 'Werkzeuge', 'Waffen', 'Verbrauchsgegenstände']
export const STATION_LABEL: Record<Station, string> = { none: 'Überall', workbench: 'Werkbank', furnace: 'Schmelzofen' }

export interface Recipe {
  id: string
  out: { id: string; count: number }
  input: { id: string; count: number }[]
  station: Station
  group: RecipeGroup
}

/** Which crafting stations are near the player. A plain boolean means "near a workbench". */
export type Stations = boolean | { workbench: boolean; furnace: boolean }

const r = (id: string, out: [string, number], input: [string, number][], station: Station, group: RecipeGroup): Recipe => ({
  id,
  out: { id: out[0], count: out[1] },
  input: input.map(([i, c]) => ({ id: i, count: c })),
  station,
  group,
})

const B = 'Baumaterialien'
const M = 'Möbel'
const D = 'Dekoration'
const W = 'Werkzeuge'
const A = 'Waffen'
const V = 'Verbrauchsgegenstände'

// Extensible data-driven recipe list. Recipe ids are stable (UI keys, tests).
export const RECIPES: Recipe[] = [
  r('planks', ['planks', 4], [['wood', 1]], 'none', B),
  r('planks_shroom', ['planks', 4], [['shroomwood', 1]], 'none', B),
  r('stick', ['stick', 4], [['planks', 2]], 'none', B),
  r('workbench', ['workbench', 1], [['planks', 8]], 'none', M),
  r('torch', ['torch', 4], [['stick', 1], ['coal', 1]], 'none', D),
  r('torch_gel', ['torch', 3], [['stick', 1], ['gel', 1]], 'none', D),
  r('platform', ['platform', 4], [['planks', 1]], 'none', B),
  r('wood_pick', ['wood_pick', 1], [['planks', 6], ['stick', 2]], 'workbench', W),
  r('stone_pick', ['stone_pick', 1], [['stone', 6], ['stick', 2]], 'workbench', W),
  r('stone_axe', ['stone_axe', 1], [['stone', 4], ['stick', 2]], 'workbench', W),
  r('copper_pick', ['copper_pick', 1], [['copper', 8], ['stick', 2]], 'workbench', W),
  r('iron_pick', ['iron_pick', 1], [['iron', 10], ['stick', 2]], 'workbench', W),
  r('iron_axe', ['iron_axe', 1], [['iron', 6], ['stick', 2]], 'workbench', W),
  r('crystal_pick', ['crystal_pick', 1], [['amethyst', 6], ['crystal', 6], ['iron', 4]], 'workbench', W),
  r('wood_sword', ['wood_sword', 1], [['planks', 5], ['stick', 1]], 'workbench', A),
  r('stone_sword', ['stone_sword', 1], [['stone', 6], ['stick', 1]], 'workbench', A),
  r('copper_sword', ['copper_sword', 1], [['copper', 7], ['stick', 1]], 'workbench', A),
  r('iron_sword', ['iron_sword', 1], [['iron', 9], ['stick', 1]], 'workbench', A),
  r('crystal_sword', ['crystal_sword', 1], [['amethyst', 8], ['crystal', 4], ['gold', 3]], 'workbench', A),
  r('bricks', ['bricks', 2], [['stone', 2]], 'workbench', B),
  r('glass', ['glass', 2], [['sand', 3]], 'workbench', B),
  r('door', ['door', 1], [['planks', 6]], 'workbench', M),
  r('stairs', ['stairs', 2], [['planks', 3]], 'workbench', B),
  r('wall_planks', ['wall_planks', 4], [['planks', 1]], 'workbench', B),
  r('wall_bricks', ['wall_bricks', 4], [['bricks', 1]], 'workbench', B),
  r('chair', ['chair', 1], [['planks', 4]], 'workbench', M),
  r('bed', ['bed', 1], [['planks', 10], ['leaves', 8]], 'workbench', M),
  r('lantern', ['lantern', 1], [['iron', 2], ['torch', 1]], 'workbench', D),
  r('potion', ['potion', 1], [['flower', 3], ['mushroom', 1]], 'none', V),
  r('stew', ['stew', 1], [['mushroom', 3], ['glowcap', 1]], 'none', V),

  // ---- content update 1 ----
  // stations & smelting
  r('furnace', ['furnace', 1], [['stone', 20], ['wood', 4], ['torch', 3]], 'workbench', M),
  r('copper_bar', ['copper_bar', 1], [['copper', 3], ['coal', 1]], 'furnace', B),
  r('iron_bar', ['iron_bar', 1], [['iron', 3], ['coal', 1]], 'furnace', B),
  r('gold_bar', ['gold_bar', 1], [['gold', 3], ['coal', 1]], 'furnace', B),
  r('cobalt_bar', ['cobalt_bar', 1], [['cobalt', 3], ['coal', 2]], 'furnace', B),
  r('glass_furnace', ['glass', 3], [['sand', 3]], 'furnace', B),
  // building materials
  r('oak_beam', ['oak_beam', 1], [['planks', 4]], 'workbench', B),
  r('stone_slab', ['stone_slab', 1], [['stone', 4]], 'workbench', B),
  r('sandstone_bricks', ['sandstone_bricks', 1], [['sandstone', 4]], 'workbench', B),
  r('red_bricks', ['red_bricks', 1], [['clay', 4]], 'furnace', B),
  r('dark_bricks', ['dark_bricks', 2], [['deepstone', 4]], 'workbench', B),
  r('glass_reinforced', ['glass_reinforced', 1], [['glass', 2], ['iron', 2]], 'workbench', B),
  r('glass_block', ['glass_block', 2], [['glass', 2]], 'workbench', B),
  r('planks_dark', ['planks_dark', 4], [['planks', 4], ['coal', 1]], 'workbench', B),
  r('planks_light', ['planks_light', 4], [['planks', 4], ['sand', 1]], 'workbench', B),
  r('marble_wall', ['wall_marble', 4], [['marble', 1]], 'workbench', B),
  r('red_bricks_wall', ['wall_red_bricks', 4], [['red_bricks', 1]], 'workbench', B),
  r('dark_planks_wall', ['wall_dark_planks', 4], [['planks_dark', 1]], 'workbench', B),
  r('sandstone_bricks_wall', ['wall_sandstone_bricks', 4], [['sandstone_bricks', 1]], 'workbench', B),
  r('copper_block', ['copper_block', 1], [['copper_bar', 4]], 'workbench', B),
  r('gold_block', ['gold_block', 1], [['gold_bar', 4]], 'workbench', B),
  r('crystal_block', ['crystal_block', 1], [['amethyst', 4]], 'workbench', B),
  r('amethyst_block', ['amethyst_block', 1], [['amethyst', 3], ['crystal', 1]], 'workbench', B),
  r('shroom_blue', ['shroom_blue', 2], [['glowcap', 2]], 'none', B),
  r('shroom_red', ['shroom_red', 2], [['red_mushroom', 2]], 'none', B),
  // furniture
  r('bookshelf', ['bookshelf', 1], [['planks', 8], ['stick', 2]], 'workbench', M),
  r('wood_table', ['wood_table', 1], [['planks', 6]], 'workbench', M),
  r('shelf', ['shelf', 1], [['planks', 4]], 'workbench', M),
  r('chest', ['chest', 1], [['iron', 3], ['planks', 4]], 'workbench', M),
  r('display_case', ['display_case', 1], [['planks', 5], ['glass', 2]], 'workbench', M),
  r('flower_box', ['flower_box', 1], [['planks', 4], ['flower', 1]], 'workbench', M),
  r('gold_chair', ['gold_chair', 1], [['gold_bar', 2], ['planks', 3]], 'workbench', M),
  // decoration
  r('deco_lantern', ['deco_lantern', 1], [['iron', 2], ['torch', 1]], 'workbench', D),
  r('crystal_lamp', ['crystal_lamp', 1], [['crystal', 4]], 'workbench', D),
  r('glass_lamp', ['glass_lamp', 1], [['glass', 3], ['iron', 2]], 'workbench', D),
  r('shroom_lamp', ['shroom_lamp', 1], [['mushroom', 4]], 'none', D),
  r('bright_torch', ['bright_torch', 4], [['coal', 5], ['iron', 2]], 'workbench', D),
  r('glow_crystal', ['glow_crystal', 4], [['crystal_core', 1]], 'workbench', D),
  // advanced
  r('crystal_core', ['crystal_core', 1], [['crystal', 4], ['amethyst', 2]], 'workbench', W),
  r('copper_hammer', ['copper_hammer', 1], [['copper_bar', 4], ['stick', 2]], 'workbench', W),
  r('iron_hammer', ['iron_hammer', 1], [['iron_bar', 6], ['stick', 2]], 'workbench', W),
  r('cobalt_pick', ['cobalt_pick', 1], [['cobalt_bar', 8], ['stick', 2]], 'workbench', W),
  r('iron_armor', ['iron_armor', 1], [['iron_bar', 5], ['wood', 3]], 'workbench', A),
  r('crystal_shield', ['crystal_shield', 1], [['crystal', 5], ['iron', 3]], 'workbench', A),
  r('cobalt_sword', ['cobalt_sword', 1], [['cobalt_bar', 7], ['stick', 1]], 'workbench', A),
  r('potion_gel', ['potion', 1], [['gel', 3], ['mushroom', 2]], 'none', V),
  r('potion_glow', ['potion', 2], [['glow_flower', 1], ['gel', 1]], 'none', V),
]

function stationOk(station: Station, s: Stations): boolean {
  if (station === 'none') return true
  if (typeof s === 'boolean') return station === 'workbench' && s
  return s[station]
}

export function canCraft(inv: Inventory, rec: Recipe, stations: Stations): { ok: boolean; missing: { id: string; need: number; have: number }[]; station: boolean; room: boolean } {
  const missing = rec.input.map((i) => ({ id: i.id, need: i.count, have: inv.count(i.id) })).filter((m) => m.have < m.need)
  const station = stationOk(rec.station, stations)
  const room = inv.canAddAfterRemoving(rec.out.id, rec.out.count, rec.input)
  return { ok: !missing.length && station && room, missing, station, room }
}

export function craft(inv: Inventory, rec: Recipe, stations: Stations): boolean {
  if (!canCraft(inv, rec, stations).ok) return false
  for (const i of rec.input) inv.remove(i.id, i.count)
  inv.add(rec.out.id, rec.out.count)
  return true
}
