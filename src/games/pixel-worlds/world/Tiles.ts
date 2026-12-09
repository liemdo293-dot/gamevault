// Tile definitions. Ids are stored in Uint8Arrays, so keep < 256.
export const T = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, SANDSTONE: 5, SNOW: 6, ICE: 7, WATER: 8, LOG: 9, LEAVES: 10, PINE: 11,
  PLANKS: 12, BRICKS: 13, COAL: 14, COPPER: 15, IRON: 16, GOLD: 17, AMETHYST: 18, DEEPSTONE: 19, MOSS: 20, SHROOM_STEM: 21,
  SHROOM_CAP: 22, CRYSTAL: 23, CACTUS: 24, FLOWER_R: 25, FLOWER_Y: 26, TALLGRASS: 27, GLOWSHROOM: 28, TORCH: 29, GLASS: 30,
  DOOR: 31, PLATFORM: 32, STAIRS: 33, TABLE: 34, CHAIR: 35, BED: 36, LANTERN: 37, SNOW_BUSH: 38, DEADBUSH: 39, STALAG: 40,
  // background walls
  W_DIRT: 100, W_STONE: 101, W_PLANKS: 102, W_BRICKS: 103, W_DEEP: 104, W_CRYSTAL: 105, W_SAND: 106,
} as const

export type TileId = number

export interface TileDef {
  name: string
  solid: boolean
  /** seconds to mine with bare hands */
  hardness: number
  /** minimum pickaxe tier (0 = hands) */
  tier: number
  drop?: string | null
  /** light emitted 0..15 */
  light?: number
  /** blocks light/sky */
  opaque: boolean
  /** representative minimap colour */
  color: string
  kind?: 'wood' | 'leaf' | 'stone' | 'soil' | 'deco' | 'build' | 'liquid'
  /** passable for the player but blocks enemies (doors) */
  door?: boolean
  platform?: boolean
  stairs?: boolean
  /** needs support below (plants, furniture) */
  needsGround?: boolean
}

const d = (o: Partial<TileDef> & Pick<TileDef, 'name' | 'color'>): TileDef => ({ solid: true, hardness: 0.6, tier: 0, opaque: true, ...o })

export const TILES: Record<number, TileDef> = {
  [T.AIR]: d({ name: 'Luft', solid: false, opaque: false, color: 'transparent', hardness: 0 }),
  [T.GRASS]: d({ name: 'Grasblock', color: '#4cc35a', drop: 'dirt', kind: 'soil', hardness: 0.55 }),
  [T.DIRT]: d({ name: 'Erde', color: '#8a5a35', drop: 'dirt', kind: 'soil', hardness: 0.5 }),
  [T.STONE]: d({ name: 'Stein', color: '#6f7486', drop: 'stone', kind: 'stone', hardness: 1.4, tier: 1 }),
  [T.SAND]: d({ name: 'Sand', color: '#e3c77d', drop: 'sand', kind: 'soil', hardness: 0.45 }),
  [T.SANDSTONE]: d({ name: 'Sandstein', color: '#c79f5a', drop: 'sandstone', kind: 'stone', hardness: 1.1, tier: 1 }),
  [T.SNOW]: d({ name: 'Schnee', color: '#eef4ff', drop: 'snow', kind: 'soil', hardness: 0.4 }),
  [T.ICE]: d({ name: 'Eis', color: '#9fd8ff', drop: 'ice', kind: 'stone', hardness: 0.9, tier: 1 }),
  [T.WATER]: d({ name: 'Wasser', solid: false, opaque: false, color: '#3a86d6', hardness: 0, drop: null, kind: 'liquid' }),
  [T.LOG]: d({ name: 'Baumstamm', solid: false, opaque: false, color: '#7a4f2a', drop: 'wood', kind: 'wood', hardness: 1.1 }),
  [T.LEAVES]: d({ name: 'Blätter', solid: false, opaque: false, color: '#2e9b48', drop: 'leaves', kind: 'leaf', hardness: 0.2 }),
  [T.PINE]: d({ name: 'Nadeln', solid: false, opaque: false, color: '#2c6e52', drop: 'leaves', kind: 'leaf', hardness: 0.2 }),
  [T.PLANKS]: d({ name: 'Holzbretter', color: '#b9824a', drop: 'planks', kind: 'build', hardness: 0.8 }),
  [T.BRICKS]: d({ name: 'Steinziegel', color: '#8d93a6', drop: 'bricks', kind: 'build', hardness: 1.5, tier: 1 }),
  [T.COAL]: d({ name: 'Kohleerz', color: '#3a3d48', drop: 'coal', kind: 'stone', hardness: 1.6, tier: 1 }),
  [T.COPPER]: d({ name: 'Kupfererz', color: '#d9824a', drop: 'copper', kind: 'stone', hardness: 1.9, tier: 1 }),
  [T.IRON]: d({ name: 'Eisenerz', color: '#c9b9a8', drop: 'iron', kind: 'stone', hardness: 2.3, tier: 2 }),
  [T.GOLD]: d({ name: 'Golderz', color: '#ffcf4a', drop: 'gold', kind: 'stone', hardness: 2.6, tier: 3 }),
  [T.AMETHYST]: d({ name: 'Amethysterz', color: '#c58bff', drop: 'amethyst', kind: 'stone', hardness: 2.8, tier: 3, light: 6 }),
  [T.DEEPSTONE]: d({ name: 'Tiefenstein', color: '#4b4f63', drop: 'deepstone', kind: 'stone', hardness: 2.0, tier: 2 }),
  [T.MOSS]: d({ name: 'Leuchtmoos', color: '#3a63b8', drop: 'dirt', kind: 'soil', hardness: 0.55, light: 3 }),
  [T.SHROOM_STEM]: d({ name: 'Pilzstiel', solid: false, opaque: false, color: '#d8d2c0', drop: 'shroomwood', kind: 'wood', hardness: 0.9 }),
  [T.SHROOM_CAP]: d({ name: 'Pilzhut', solid: true, opaque: true, color: '#3b8cff', drop: 'glowcap', kind: 'leaf', hardness: 0.5, light: 9 }),
  [T.CRYSTAL]: d({ name: 'Kristall', color: '#7ef0ff', drop: 'crystal', kind: 'stone', hardness: 1.8, tier: 2, light: 10 }),
  [T.CACTUS]: d({ name: 'Kaktus', solid: false, opaque: false, color: '#3f9a4a', drop: 'cactus', kind: 'wood', hardness: 0.6 }),
  [T.FLOWER_R]: d({ name: 'Rote Blume', solid: false, opaque: false, color: '#ff5c7a', drop: 'flower', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.FLOWER_Y]: d({ name: 'Gelbe Blume', solid: false, opaque: false, color: '#ffd35c', drop: 'flower', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.TALLGRASS]: d({ name: 'Hohes Gras', solid: false, opaque: false, color: '#5fd16b', drop: 'fiber', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.GLOWSHROOM]: d({ name: 'Leuchtpilz', solid: false, opaque: false, color: '#5dd6ff', drop: 'mushroom', kind: 'deco', hardness: 0.05, light: 8, needsGround: true }),
  [T.TORCH]: d({ name: 'Fackel', solid: false, opaque: false, color: '#ffb547', drop: 'torch', kind: 'deco', hardness: 0.05, light: 14 }),
  [T.GLASS]: d({ name: 'Fenster', solid: true, opaque: false, color: '#bfe6ff', drop: 'glass', kind: 'build', hardness: 0.4 }),
  [T.DOOR]: d({ name: 'Tür', solid: false, opaque: false, color: '#8a5a2b', drop: 'door', kind: 'build', hardness: 0.6, door: true }),
  [T.PLATFORM]: d({ name: 'Plattform', solid: false, opaque: false, color: '#c08a52', drop: 'platform', kind: 'build', hardness: 0.3, platform: true }),
  [T.STAIRS]: d({ name: 'Treppe', solid: false, opaque: false, color: '#a8743e', drop: 'stairs', kind: 'build', hardness: 0.5, stairs: true, platform: true }),
  [T.TABLE]: d({ name: 'Werkbank', solid: false, opaque: false, color: '#9a6a3c', drop: 'workbench', kind: 'build', hardness: 0.5, needsGround: true }),
  [T.CHAIR]: d({ name: 'Stuhl', solid: false, opaque: false, color: '#9a6a3c', drop: 'chair', kind: 'build', hardness: 0.4, needsGround: true }),
  [T.BED]: d({ name: 'Bett', solid: false, opaque: false, color: '#d9483b', drop: 'bed', kind: 'build', hardness: 0.5, needsGround: true }),
  [T.LANTERN]: d({ name: 'Laterne', solid: false, opaque: false, color: '#ffd56a', drop: 'lantern', kind: 'deco', hardness: 0.3, light: 15 }),
  [T.SNOW_BUSH]: d({ name: 'Frostbusch', solid: false, opaque: false, color: '#cfe8ff', drop: 'fiber', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.DEADBUSH]: d({ name: 'Dürrer Busch', solid: false, opaque: false, color: '#a07a4a', drop: 'stick', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.STALAG]: d({ name: 'Stalagmit', solid: false, opaque: false, color: '#5d6273', drop: 'stone', kind: 'deco', hardness: 0.3, needsGround: true }),
  [T.W_DIRT]: d({ name: 'Erdwand', color: '#3d2a1c', drop: null, solid: false, opaque: false, hardness: 0.6 }),
  [T.W_STONE]: d({ name: 'Steinwand', color: '#34374a', drop: null, solid: false, opaque: false, hardness: 0.8 }),
  [T.W_PLANKS]: d({ name: 'Holzwand', color: '#5d3f22', drop: 'wall_planks', solid: false, opaque: false, hardness: 0.5 }),
  [T.W_BRICKS]: d({ name: 'Ziegelwand', color: '#4a4f62', drop: 'wall_bricks', solid: false, opaque: false, hardness: 0.7 }),
  [T.W_DEEP]: d({ name: 'Tiefenwand', color: '#24263a', drop: null, solid: false, opaque: false, hardness: 0.9 }),
  [T.W_CRYSTAL]: d({ name: 'Kristallwand', color: '#2a2150', drop: null, solid: false, opaque: false, hardness: 0.9 }),
  [T.W_SAND]: d({ name: 'Sandsteinwand', color: '#5d4a2c', drop: null, solid: false, opaque: false, hardness: 0.7 }),
}

export const tileDef = (id: number): TileDef => TILES[id] ?? TILES[0]
export const isSolid = (id: number) => tileDef(id).solid
