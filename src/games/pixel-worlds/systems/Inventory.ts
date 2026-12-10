import { ITEMS } from './Items'

export interface Slot {
  id: string
  count: number
}

export const INV_SIZE = 36
export const HOTBAR = 9

export class Inventory {
  slots: (Slot | null)[] = Array(INV_SIZE).fill(null)
  selected = 0
  version = 0

  static from(data: (Slot | null)[] | undefined, selected = 0): Inventory {
    const inv = new Inventory()
    if (Array.isArray(data)) data.slice(0, INV_SIZE).forEach((s, i) => (inv.slots[i] = s && ITEMS[s.id] && s.count > 0 ? { id: s.id, count: s.count } : null))
    inv.selected = Math.max(0, Math.min(HOTBAR - 1, selected))
    return inv
  }

  private touch() {
    this.version++
  }

  count(id: string): number {
    return this.slots.reduce((a, s) => a + (s?.id === id ? s.count : 0), 0)
  }

  /** Adds items, returns how many did not fit. */
  add(id: string, count = 1): number {
    const def = ITEMS[id]
    if (!def) return count
    let left = count
    for (const s of this.slots) {
      if (left <= 0) break
      if (s && s.id === id && s.count < def.maxStack) {
        const n = Math.min(left, def.maxStack - s.count)
        s.count += n
        left -= n
      }
    }
    for (let i = 0; i < this.slots.length && left > 0; i++) {
      if (!this.slots[i]) {
        const n = Math.min(left, def.maxStack)
        this.slots[i] = { id, count: n }
        left -= n
      }
    }
    this.touch()
    return left
  }

  canAdd(id: string, count = 1): boolean {
    const def = ITEMS[id]
    if (!def) return false
    let room = 0
    for (const s of this.slots) {
      if (!s) room += def.maxStack
      else if (s.id === id) room += def.maxStack - s.count
      if (room >= count) return true
    }
    return false
  }

  /** Room check for crafting: ingredients are consumed first, which may free slots. */
  canAddAfterRemoving(id: string, count: number, removed: { id: string; count: number }[]): boolean {
    const def = ITEMS[id]
    if (!def) return false
    const sim = this.slots.map((s) => (s ? { ...s } : null))
    for (const r of removed) {
      let left = r.count
      for (let i = sim.length - 1; i >= 0 && left > 0; i--) {
        const s = sim[i]
        if (s?.id === r.id) {
          const n = Math.min(left, s.count)
          s.count -= n
          left -= n
          if (s.count <= 0) sim[i] = null
        }
      }
    }
    let room = 0
    for (const s of sim) {
      if (!s) room += def.maxStack
      else if (s.id === id) room += def.maxStack - s.count
      if (room >= count) return true
    }
    return false
  }

  /** Best armour and best shield carried anywhere in the inventory. */
  defense(): number {
    let body = 0
    let shield = 0
    for (const s of this.slots) {
      const d = s && ITEMS[s.id]
      if (!d?.defense) continue
      if (d.armorSlot === 'shield') shield = Math.max(shield, d.defense)
      else body = Math.max(body, d.defense)
    }
    return body + shield
  }

  remove(id: string, count = 1): boolean {
    if (this.count(id) < count) return false
    let left = count
    // remove from the back first so hotbar stacks survive longer
    for (let i = this.slots.length - 1; i >= 0 && left > 0; i--) {
      const s = this.slots[i]
      if (s?.id === id) {
        const n = Math.min(left, s.count)
        s.count -= n
        left -= n
        if (s.count <= 0) this.slots[i] = null
      }
    }
    this.touch()
    return true
  }

  takeFromSlot(i: number, n = 1) {
    const s = this.slots[i]
    if (!s) return
    s.count -= n
    if (s.count <= 0) this.slots[i] = null
    this.touch()
  }

  /** Swap or merge two slots (drag & drop). */
  move(from: number, to: number) {
    if (from === to) return
    const a = this.slots[from]
    const b = this.slots[to]
    if (a && b && a.id === b.id) {
      const max = ITEMS[a.id]?.maxStack ?? 1
      const n = Math.min(a.count, max - b.count)
      b.count += n
      a.count -= n
      if (a.count <= 0) this.slots[from] = null
    } else {
      this.slots[from] = b
      this.slots[to] = a
    }
    this.touch()
  }

  get held(): Slot | null {
    return this.slots[this.selected]
  }

  select(i: number) {
    this.selected = Math.max(0, Math.min(HOTBAR - 1, i))
    this.touch()
  }
}
