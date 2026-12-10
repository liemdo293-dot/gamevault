// Player skins: original pixel-art outfits, all drawn in code.
export type SkinId = 'adventurer' | 'wizard' | 'santa' | 'shroom' | 'merchant' | 'knight' | 'miner' | 'gardener'

export interface Skin {
  id: SkinId
  name: string
  hair: string
  hairHi: string
  skin: string
  skinSh: string
  tunic: string
  tunicSh: string
  belt: string
  pants: string
  boots: string
  pack: string | null
  /** long robe instead of trousers */
  robe?: boolean
  beard?: string
  hat?: 'wizard' | 'santa' | 'shroom' | 'tophat' | 'helmet' | 'minerhat' | 'flower'
  hatColors?: [string, string, string]
}

export const SKINS: Skin[] = [
  { id: 'adventurer', name: 'Abenteurer', hair: '#6b3a1f', hairHi: '#8a4f2a', skin: '#ffd0a8', skinSh: '#e8b088', tunic: '#1fa39a', tunicSh: '#16807a', belt: '#6b4426', pants: '#3b3f63', boots: '#4a2c18', pack: '#a0643a' },
  { id: 'wizard', name: 'Zauberer', hair: '#d8d8e8', hairHi: '#ffffff', skin: '#f2c8a0', skinSh: '#d8a880', tunic: '#5a3fb8', tunicSh: '#43308c', belt: '#ffd35c', pants: '#43308c', boots: '#2a1f5a', pack: null, robe: true, beard: '#f0f0f8', hat: 'wizard', hatColors: ['#5a3fb8', '#3a2a7a', '#ffd35c'] },
  { id: 'santa', name: 'Weihnachtsmann', hair: '#ffffff', hairHi: '#f0f0f0', skin: '#ffc8a8', skinSh: '#e8a888', tunic: '#c0392b', tunicSh: '#962a20', belt: '#1d1f27', pants: '#c0392b', boots: '#1d1f27', pack: '#2f8f4a', beard: '#ffffff', hat: 'santa', hatColors: ['#c0392b', '#ffffff', '#962a20'] },
  { id: 'shroom', name: 'Pilzwesen', hair: '#3b8cff', hairHi: '#9fdcff', skin: '#f0e6cc', skinSh: '#d8ccaa', tunic: '#e8dcc0', tunicSh: '#cfc2a2', belt: '#b8ae96', pants: '#d8ccaa', boots: '#a89c80', pack: null, hat: 'shroom', hatColors: ['#3b8cff', '#9fdcff', '#2456b8'] },
  { id: 'merchant', name: 'Händler', hair: '#4a4d58', hairHi: '#6f7486', skin: '#e8b890', skinSh: '#c99870', tunic: '#7a4f2a', tunicSh: '#5e3b1f', belt: '#ffd35c', pants: '#2a2c36', boots: '#1d1f27', pack: '#c9952a', beard: '#6f7486', hat: 'tophat', hatColors: ['#2a2c36', '#7a2a3a', '#4a4d58'] },
  { id: 'knight', name: 'Ritter', hair: '#9aa0b4', hairHi: '#c9d2e3', skin: '#ffd0a8', skinSh: '#e8b088', tunic: '#9aa0b4', tunicSh: '#6f7486', belt: '#c0392b', pants: '#6f7486', boots: '#4a4d58', pack: '#c0392b', hat: 'helmet', hatColors: ['#9aa0b4', '#c9d2e3', '#3a6dff'] },
  { id: 'miner', name: 'Bergmann', hair: '#3a2414', hairHi: '#5a3a22', skin: '#f0c098', skinSh: '#d0a078', tunic: '#d9824a', tunicSh: '#a85a2a', belt: '#4a2c18', pants: '#3a4a6a', boots: '#3a2414', pack: '#6b4426', beard: '#5a3a22', hat: 'minerhat', hatColors: ['#ffcf4a', '#c9952a', '#fff3b0'] },
  { id: 'gardener', name: 'Gärtnerin', hair: '#2f9b55', hairHi: '#6fdc6f', skin: '#ffd8b8', skinSh: '#e8b898', tunic: '#ff8ab0', tunicSh: '#d9608a', belt: '#7a4f2a', pants: '#3aa04a', boots: '#6b4426', pack: null, hat: 'flower', hatColors: ['#ff5c7a', '#ffd35c', '#3aa04a'] },
]

export const skinById = (id: string | undefined): Skin => SKINS.find((s) => s.id === id) ?? SKINS[0]
