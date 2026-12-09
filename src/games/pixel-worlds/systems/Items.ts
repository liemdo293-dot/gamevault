import { T } from '../world/Tiles'

export type ItemKind = 'block' | 'wall' | 'tool' | 'weapon' | 'material' | 'consumable'

export interface ItemDef {
  id: string
  name: string
  kind: ItemKind
  place?: number
  wall?: number
  maxStack: number
  tool?: { type: 'pick' | 'axe'; tier: number; speed: number }
  damage?: number
  range?: number
  heal?: number
  /** colours used for procedurally drawn icons */
  colors?: [string, string]
  desc?: string
}

const block = (id: string, name: string, place: number, desc?: string): ItemDef => ({ id, name, kind: 'block', place, maxStack: 99, desc })
const mat = (id: string, name: string, colors: [string, string], desc?: string): ItemDef => ({ id, name, kind: 'material', maxStack: 99, colors, desc })
const pick = (id: string, name: string, tier: number, speed: number, colors: [string, string], damage: number): ItemDef => ({ id, name, kind: 'tool', maxStack: 1, tool: { type: 'pick', tier, speed }, colors, damage, range: 1.6 })
const axe = (id: string, name: string, tier: number, speed: number, colors: [string, string], damage: number): ItemDef => ({ id, name, kind: 'tool', maxStack: 1, tool: { type: 'axe', tier, speed }, colors, damage, range: 1.6 })
const sword = (id: string, name: string, damage: number, colors: [string, string], range = 2): ItemDef => ({ id, name, kind: 'weapon', maxStack: 1, damage, colors, range })

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(
  (
  [
    block('dirt', 'Erde', T.DIRT),
    block('stone', 'Stein', T.STONE),
    block('sand', 'Sand', T.SAND),
    block('sandstone', 'Sandstein', T.SANDSTONE),
    block('snow', 'Schnee', T.SNOW),
    block('ice', 'Eis', T.ICE),
    block('deepstone', 'Tiefenstein', T.DEEPSTONE),
    block('planks', 'Holzbretter', T.PLANKS, 'Baumaterial für Wände und Böden'),
    block('bricks', 'Steinziegel', T.BRICKS, 'Robuster Baustein'),
    block('glass', 'Fenster', T.GLASS, 'Lässt Licht herein'),
    block('crystal', 'Kristall', T.CRYSTAL, 'Leuchtender Kristallblock'),
    block('cactus', 'Kaktus', T.CACTUS),
    block('glowcap', 'Leuchtpilzhut', T.SHROOM_CAP, 'Leuchtet blau'),
    block('torch', 'Fackel', T.TORCH, 'Lichtquelle'),
    block('lantern', 'Laterne', T.LANTERN, 'Helle Lichtquelle'),
    block('door', 'Tür', T.DOOR, 'Monster kommen nicht hindurch'),
    block('platform', 'Plattform', T.PLATFORM, 'Von unten durchspringbar'),
    block('stairs', 'Treppe', T.STAIRS, 'Läuft man automatisch hinauf'),
    block('workbench', 'Werkbank', T.TABLE, 'Schaltet erweiterte Rezepte frei'),
    block('chair', 'Stuhl', T.CHAIR, 'Möbel'),
    block('bed', 'Bett', T.BED, 'Nachts schlafen, Spawnpunkt setzen'),
    block('flower', 'Blume', T.FLOWER_R, 'Zutat für Tränke'),
    block('mushroom', 'Leuchtpilz', T.GLOWSHROOM, 'Zutat für Tränke'),
    { id: 'wall_planks', name: 'Holzwand', kind: 'wall', wall: T.W_PLANKS, maxStack: 99, desc: 'Hintergrundwand' },
    { id: 'wall_bricks', name: 'Ziegelwand', kind: 'wall', wall: T.W_BRICKS, maxStack: 99, desc: 'Hintergrundwand' },
    mat('wood', 'Holz', ['#9a6a3c', '#6b4426'], 'Aus Bäumen'),
    mat('shroomwood', 'Pilzholz', ['#e6dfcc', '#b8ae96']),
    mat('leaves', 'Blätter', ['#3dbb5a', '#2e8f45']),
    mat('fiber', 'Pflanzenfaser', ['#8fdc6b', '#5aa64a']),
    mat('stick', 'Stock', ['#b07a3c', '#7a4f22']),
    mat('coal', 'Kohle', ['#3a3d48', '#1d1f27']),
    mat('copper', 'Kupfer', ['#e08a50', '#a85a2a']),
    mat('iron', 'Eisen', ['#d6d0c8', '#8f8a84']),
    mat('gold', 'Gold', ['#ffd35c', '#c9952a']),
    mat('amethyst', 'Amethyst', ['#c58bff', '#7a4fd6']),
    mat('gel', 'Schleim', ['#6be38a', '#2f9b55'], 'Von Schleimwesen'),
    mat('fang', 'Reißzahn', ['#f0e8d8', '#b8ad96'], 'Von Höhlenkrabblern'),
    mat('essence', 'Schattenessenz', ['#7a5cff', '#2b1f6b'], 'Von Nachtschatten'),
    mat('wing', 'Fledermausflügel', ['#5a4a7a', '#2a2140']),
    pick('wood_pick', 'Holzspitzhacke', 1, 1.4, ['#b9824a', '#7a4f22'], 4),
    pick('stone_pick', 'Steinspitzhacke', 2, 2, ['#9aa0b4', '#6f7486'], 5),
    pick('copper_pick', 'Kupferspitzhacke', 3, 2.6, ['#e08a50', '#a85a2a'], 6),
    pick('iron_pick', 'Eisenspitzhacke', 3, 3.4, ['#e6e2da', '#9a958e'], 7),
    pick('crystal_pick', 'Kristallspitzhacke', 4, 4.8, ['#7ef0ff', '#c58bff'], 9),
    axe('stone_axe', 'Steinaxt', 1, 2.6, ['#9aa0b4', '#6f7486'], 7),
    axe('iron_axe', 'Eisenaxt', 2, 4, ['#e6e2da', '#9a958e'], 10),
    sword('wood_sword', 'Holzschwert', 8, ['#b9824a', '#7a4f22']),
    sword('stone_sword', 'Steinschwert', 12, ['#9aa0b4', '#6f7486']),
    sword('copper_sword', 'Kupferschwert', 16, ['#e08a50', '#a85a2a']),
    sword('iron_sword', 'Eisenschwert', 22, ['#e6e2da', '#9a958e'], 2.2),
    sword('crystal_sword', 'Kristallklinge', 34, ['#7ef0ff', '#c58bff'], 2.5),
    { id: 'apple', name: 'Apfel', kind: 'consumable', maxStack: 99, heal: 15, colors: ['#ff4d4d', '#b8262f'], desc: 'Heilt 15 LP' },
    { id: 'potion', name: 'Heiltrank', kind: 'consumable', maxStack: 20, heal: 50, colors: ['#ff5c8a', '#a77bff'], desc: 'Heilt 50 LP' },
    { id: 'stew', name: 'Pilzeintopf', kind: 'consumable', maxStack: 20, heal: 30, colors: ['#c98a5a', '#5dd6ff'], desc: 'Heilt 30 LP' },
  ] as ItemDef[]
  ).map((i) => [i.id, i]),
)

export const itemDef = (id: string): ItemDef | undefined => ITEMS[id]

/** Map tile -> item for blocks that drop themselves */
export function tileDropItem(dropId: string | null | undefined): string | null {
  if (!dropId) return null
  return ITEMS[dropId] ? dropId : null
}
