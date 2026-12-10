// Tile definitions. Ids are stored in Uint8Arrays, so keep < 256.
export const T = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, SANDSTONE: 5, SNOW: 6, ICE: 7, WATER: 8, LOG: 9, LEAVES: 10, PINE: 11,
  PLANKS: 12, BRICKS: 13, COAL: 14, COPPER: 15, IRON: 16, GOLD: 17, AMETHYST: 18, DEEPSTONE: 19, MOSS: 20, SHROOM_STEM: 21,
  SHROOM_CAP: 22, CRYSTAL: 23, CACTUS: 24, FLOWER_R: 25, FLOWER_Y: 26, TALLGRASS: 27, GLOWSHROOM: 28, TORCH: 29, GLASS: 30,
  DOOR: 31, PLATFORM: 32, STAIRS: 33, TABLE: 34, CHAIR: 35, BED: 36, LANTERN: 37, SNOW_BUSH: 38, DEADBUSH: 39, STALAG: 40,
  // content update 1: building materials & decoration (ids are saved, never renumber)
  PLANKS_DARK: 41, PLANKS_LIGHT: 42, OAK_LOG: 43, STONE_SLAB: 44, MARBLE: 45, SANDSTONE_BRICKS: 46, RED_BRICKS: 47, DARK_BRICKS: 48,
  GLASS_BLOCK: 49, GLASS_REINFORCED: 50, GOLD_BLOCK: 51, COPPER_BLOCK: 52, CRYSTAL_BLOCK: 53, AMETHYST_BLOCK: 54, GLOW_CRYSTAL: 55,
  SHROOM_BLUE: 56, SHROOM_RED: 57, BOOKSHELF: 58, FLOWER_BOX: 59, DECO_LANTERN: 60, WOOD_TABLE: 61, SHELF: 62, CHEST: 63,
  TREASURE: 64, DISPLAY_CASE: 65, RED_MUSHROOM: 66, CRYSTAL_LAMP: 67, GLASS_LAMP: 68, SHROOM_LAMP: 69, GOLD_CHAIR: 70, CLAY: 71,
  COBALT: 72, FERN: 73, GLOW_FLOWER: 74, CRYSTAL_SHARD: 75, BRIGHT_TORCH: 76, FURNACE: 77, BLUEBELL: 78, MINE_SUPPORT: 79,
  // background walls
  W_DIRT: 100, W_STONE: 101, W_PLANKS: 102, W_BRICKS: 103, W_DEEP: 104, W_CRYSTAL: 105, W_SAND: 106,
  W_MINE: 107, W_MARBLE: 108, W_RED_BRICKS: 109, W_DARK_PLANKS: 110, W_SANDSTONE_BRICKS: 111,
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
  // ---- content update 1 ----
  [T.PLANKS_DARK]: d({ name: 'Dunkle Holzbretter', color: '#6b4426', drop: 'planks_dark', kind: 'build', hardness: 0.8 }),
  [T.PLANKS_LIGHT]: d({ name: 'Helle Holzbretter', color: '#e0bf86', drop: 'planks_light', kind: 'build', hardness: 0.8 }),
  [T.OAK_LOG]: d({ name: 'Eichenstämme', color: '#8a6038', drop: 'oak_beam', kind: 'build', hardness: 1.0 }),
  [T.STONE_SLAB]: d({ name: 'Steinplatten', color: '#9a9fb0', drop: 'stone_slab', kind: 'build', hardness: 1.5, tier: 1 }),
  [T.MARBLE]: d({ name: 'Marmor', color: '#e8e6ee', drop: 'marble', kind: 'stone', hardness: 1.6, tier: 1 }),
  [T.SANDSTONE_BRICKS]: d({ name: 'Sandsteinziegel', color: '#d6b06c', drop: 'sandstone_bricks', kind: 'build', hardness: 1.3, tier: 1 }),
  [T.RED_BRICKS]: d({ name: 'Rote Ziegel', color: '#b5483a', drop: 'red_bricks', kind: 'build', hardness: 1.5, tier: 1 }),
  [T.DARK_BRICKS]: d({ name: 'Dunkle Ziegel', color: '#3e4256', drop: 'dark_bricks', kind: 'build', hardness: 1.9, tier: 2 }),
  [T.GLASS_BLOCK]: d({ name: 'Glasbausteine', color: '#cdeeff', drop: 'glass_block', kind: 'build', hardness: 0.5, opaque: false }),
  [T.GLASS_REINFORCED]: d({ name: 'Verstärktes Glas', color: '#a9c9dd', drop: 'glass_reinforced', kind: 'build', hardness: 2.2, tier: 2, opaque: false }),
  [T.GOLD_BLOCK]: d({ name: 'Goldblock', color: '#ffcf4a', drop: 'gold_block', kind: 'build', hardness: 2.0, tier: 2 }),
  [T.COPPER_BLOCK]: d({ name: 'Kupferblock', color: '#d9824a', drop: 'copper_block', kind: 'build', hardness: 1.8, tier: 1 }),
  [T.CRYSTAL_BLOCK]: d({ name: 'Kristallblock', color: '#8ef3ff', drop: 'crystal_block', kind: 'build', hardness: 1.8, tier: 2, light: 5 }),
  [T.AMETHYST_BLOCK]: d({ name: 'Amethystblock', color: '#a86bff', drop: 'amethyst_block', kind: 'build', hardness: 2.0, tier: 2, light: 4 }),
  [T.GLOW_CRYSTAL]: d({ name: 'Leuchtender Kristall', color: '#b8fbff', drop: 'glow_crystal', kind: 'stone', hardness: 1.6, tier: 2, light: 13 }),
  [T.SHROOM_BLUE]: d({ name: 'Blauer Pilzblock', color: '#3b8cff', drop: 'shroom_blue', kind: 'build', hardness: 0.6, light: 6 }),
  [T.SHROOM_RED]: d({ name: 'Roter Pilzblock', color: '#d9483b', drop: 'shroom_red', kind: 'build', hardness: 0.6 }),
  [T.BOOKSHELF]: d({ name: 'Bücherregal', color: '#7a4f2a', drop: 'bookshelf', kind: 'build', hardness: 0.8 }),
  [T.FLOWER_BOX]: d({ name: 'Blumenkasten', solid: false, opaque: false, color: '#c0703a', drop: 'flower_box', kind: 'build', hardness: 0.4 }),
  [T.DECO_LANTERN]: d({ name: 'Metalllaterne', solid: false, opaque: false, color: '#ffc04a', drop: 'deco_lantern', kind: 'deco', hardness: 0.4, light: 15 }),
  [T.WOOD_TABLE]: d({ name: 'Tisch', solid: false, opaque: false, color: '#a8743e', drop: 'wood_table', kind: 'build', hardness: 0.5, needsGround: true, platform: true }),
  [T.SHELF]: d({ name: 'Regal', solid: false, opaque: false, color: '#9a6a3c', drop: 'shelf', kind: 'build', hardness: 0.4, platform: true }),
  [T.CHEST]: d({ name: 'Truhe', solid: false, opaque: false, color: '#9a6a3c', drop: 'chest', kind: 'build', hardness: 0.6, needsGround: true }),
  [T.TREASURE]: d({ name: 'Schatztruhe', solid: false, opaque: false, color: '#ffd35c', drop: null, kind: 'build', hardness: 0.8, needsGround: true }),
  [T.DISPLAY_CASE]: d({ name: 'Vitrine', solid: false, opaque: false, color: '#bfe6ff', drop: 'display_case', kind: 'build', hardness: 0.5, needsGround: true }),
  [T.RED_MUSHROOM]: d({ name: 'Roter Pilz', solid: false, opaque: false, color: '#e0503f', drop: 'red_mushroom', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.CRYSTAL_LAMP]: d({ name: 'Kristalllampe', solid: false, opaque: false, color: '#9ff6ff', drop: 'crystal_lamp', kind: 'deco', hardness: 0.4, light: 15 }),
  [T.GLASS_LAMP]: d({ name: 'Glaslampe', solid: false, opaque: false, color: '#fff3b0', drop: 'glass_lamp', kind: 'deco', hardness: 0.4, light: 14 }),
  [T.SHROOM_LAMP]: d({ name: 'Pilzlampe', solid: false, opaque: false, color: '#5dd6ff', drop: 'shroom_lamp', kind: 'deco', hardness: 0.3, light: 12, needsGround: true }),
  [T.GOLD_CHAIR]: d({ name: 'Goldener Stuhl', solid: false, opaque: false, color: '#ffcf4a', drop: 'gold_chair', kind: 'build', hardness: 0.5, needsGround: true }),
  [T.CLAY]: d({ name: 'Lehm', color: '#b07a5a', drop: 'clay', kind: 'soil', hardness: 0.6 }),
  [T.COBALT]: d({ name: 'Kobalterz', color: '#3a6dff', drop: 'cobalt', kind: 'stone', hardness: 3.0, tier: 3, light: 2 }),
  [T.FERN]: d({ name: 'Farn', solid: false, opaque: false, color: '#3aa04a', drop: 'fiber', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.GLOW_FLOWER]: d({ name: 'Leuchtblume', solid: false, opaque: false, color: '#c6ff7a', drop: 'glow_flower', kind: 'deco', hardness: 0.05, light: 9, needsGround: true }),
  [T.CRYSTAL_SHARD]: d({ name: 'Kristallformation', solid: false, opaque: false, color: '#7ef0ff', drop: 'crystal', kind: 'deco', hardness: 0.5, tier: 1, light: 8, needsGround: true }),
  [T.BRIGHT_TORCH]: d({ name: 'Verbesserte Fackel', solid: false, opaque: false, color: '#fff0a0', drop: 'bright_torch', kind: 'deco', hardness: 0.05, light: 15 }),
  [T.FURNACE]: d({ name: 'Schmelzofen', solid: false, opaque: false, color: '#5d6274', drop: 'furnace', kind: 'build', hardness: 1.0, needsGround: true, light: 7 }),
  [T.BLUEBELL]: d({ name: 'Glockenblume', solid: false, opaque: false, color: '#7a8cff', drop: 'flower', kind: 'deco', hardness: 0.05, needsGround: true }),
  [T.MINE_SUPPORT]: d({ name: 'Alter Stützbalken', solid: false, opaque: false, color: '#6b4a2a', drop: 'wood', kind: 'wood', hardness: 0.7 }),
  [T.W_DIRT]: d({ name: 'Erdwand', color: '#3d2a1c', drop: null, solid: false, opaque: false, hardness: 0.6 }),
  [T.W_STONE]: d({ name: 'Steinwand', color: '#34374a', drop: null, solid: false, opaque: false, hardness: 0.8 }),
  [T.W_PLANKS]: d({ name: 'Holzwand', color: '#5d3f22', drop: 'wall_planks', solid: false, opaque: false, hardness: 0.5 }),
  [T.W_BRICKS]: d({ name: 'Ziegelwand', color: '#4a4f62', drop: 'wall_bricks', solid: false, opaque: false, hardness: 0.7 }),
  [T.W_DEEP]: d({ name: 'Tiefenwand', color: '#24263a', drop: null, solid: false, opaque: false, hardness: 0.9 }),
  [T.W_CRYSTAL]: d({ name: 'Kristallwand', color: '#2a2150', drop: null, solid: false, opaque: false, hardness: 0.9 }),
  [T.W_SAND]: d({ name: 'Sandsteinwand', color: '#5d4a2c', drop: null, solid: false, opaque: false, hardness: 0.7 }),
  [T.W_MINE]: d({ name: 'Alte Minenwand', color: '#3a2818', drop: null, solid: false, opaque: false, hardness: 0.6 }),
  [T.W_MARBLE]: d({ name: 'Marmorwand', color: '#5a5866', drop: 'wall_marble', solid: false, opaque: false, hardness: 0.8 }),
  [T.W_RED_BRICKS]: d({ name: 'Rote Ziegelwand', color: '#5a2a24', drop: 'wall_red_bricks', solid: false, opaque: false, hardness: 0.7 }),
  [T.W_DARK_PLANKS]: d({ name: 'Dunkle Holzwand', color: '#3a2414', drop: 'wall_dark_planks', solid: false, opaque: false, hardness: 0.5 }),
  [T.W_SANDSTONE_BRICKS]: d({ name: 'Sandsteinziegelwand', color: '#6a5232', drop: 'wall_sandstone_bricks', solid: false, opaque: false, hardness: 0.7 }),
}

export const tileDef = (id: number): TileDef => TILES[id] ?? TILES[0]
export const isSolid = (id: number) => tileDef(id).solid

/** Background walls that only players build: enemies never spawn in front of them. */
export const PLAYER_WALLS = new Set<number>([T.W_PLANKS, T.W_BRICKS, T.W_MARBLE, T.W_RED_BRICKS, T.W_DARK_PLANKS, T.W_SANDSTONE_BRICKS])
