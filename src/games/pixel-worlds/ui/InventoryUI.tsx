import { X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Game } from '../Game'
import { HOTBAR, INV_SIZE } from '../systems/Inventory'
import { ITEMS } from '../systems/Items'
import { CraftingUI } from './CraftingUI'
import { ItemIcon, SlotView } from './ItemIcon'

const KIND_LABEL = { block: 'Block', wall: 'Wand', tool: 'Werkzeug', weapon: 'Waffe', armor: 'Ausrüstung', material: 'Material', consumable: 'Verbrauchsgegenstand' }

/** Inventory with pointer-based drag & drop (touch and mouse) plus tap-to-swap. */
export function InventoryUI({ game, tab, setTab, onClose }: { game: Game; tab: 'inv' | 'craft'; setTab: (t: 'inv' | 'craft') => void; onClose: () => void }) {
  const [, force] = useState(0)
  const refresh = () => force((n) => n + 1)
  const [picked, setPicked] = useState<number | null>(null)
  const [drag, setDrag] = useState<{ from: number; x: number; y: number; moved: boolean } | null>(null)
  const startRef = useRef({ x: 0, y: 0 })
  const inv = game.inv
  const info = picked !== null ? inv.slots[picked] : null
  const def = info ? ITEMS[info.id] : null

  const onDown = (i: number) => (e: React.PointerEvent) => {
    e.preventDefault()
    if (!inv.slots[i] && picked === null) return
    startRef.current = { x: e.clientX, y: e.clientY }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    setDrag({ from: i, x: e.clientX, y: e.clientY, moved: false })
  }
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return
    const moved = drag.moved || Math.hypot(e.clientX - startRef.current.x, e.clientY - startRef.current.y) > 8
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved })
  }
  const onUp = (e: React.PointerEvent) => {
    if (!drag) return
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]') as HTMLElement | null
    const to = el ? Number(el.dataset.slot) : null
    if (drag.moved && to !== null && !Number.isNaN(to)) {
      game.moveSlot(drag.from, to)
      setPicked(to)
    } else if (!drag.moved) {
      // tap: pick, or move picked item here
      if (picked !== null && picked !== drag.from) {
        game.moveSlot(picked, drag.from)
        setPicked(null)
      } else setPicked(picked === drag.from ? null : drag.from)
    }
    setDrag(null)
    refresh()
  }

  const dragged = drag?.moved ? inv.slots[drag.from] : null
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/55 p-3" onPointerMove={onMove} onPointerUp={onUp}>
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-4 border-[#5a4a3a] bg-[#2a2236]/95 text-white shadow-2xl">
        <div className="flex items-center gap-2 border-b-2 border-[#5a4a3a] bg-[#3a2f48] px-3 py-2">
          {(['inv', 'craft'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-1.5 text-sm font-black ${tab === t ? 'bg-[#ffd35c] text-[#2a1a00]' : 'bg-black/30 text-white/80'}`}>
              {t === 'inv' ? 'Inventar' : 'Crafting'}
            </button>
          ))}
          <div className="ml-auto" />
          <button onClick={onClose} aria-label="Schließen" className="grid h-10 w-10 place-items-center rounded-lg bg-[#c0392b] font-black">
            <X size={20} />
          </button>
        </div>
        {tab === 'inv' ? (
          <div className="flex flex-col gap-4 overflow-auto p-4 md:flex-row">
            <div>
              <div className="mb-1 text-xs font-bold uppercase tracking-wider text-white/60">Rucksack</div>
              <div className="grid grid-cols-9 gap-1.5">
                {Array.from({ length: INV_SIZE - HOTBAR }).map((_, k) => {
                  const i = k + HOTBAR
                  return <SlotView key={i} index={i} slot={inv.slots[i]} size={52} active={picked === i} dim={drag?.moved && drag.from === i} onPointerDown={onDown(i)} />
                })}
              </div>
              <div className="mb-1 mt-3 text-xs font-bold uppercase tracking-wider text-white/60">Hotbar (1–9)</div>
              <div className="grid grid-cols-9 gap-1.5">
                {Array.from({ length: HOTBAR }).map((_, i) => (
                  <SlotView key={i} index={i} slot={inv.slots[i]} size={52} active={picked === i || inv.selected === i} dim={drag?.moved && drag.from === i} onPointerDown={onDown(i)} />
                ))}
              </div>
              <p className="mt-2 text-xs text-white/55">Ziehen zum Verschieben · Antippen und Zielfeld antippen zum Tauschen</p>
            </div>
            <div className="min-w-[200px] flex-1 rounded-xl bg-black/25 p-4">
              {def && info ? (
                <>
                  <div className="flex items-center gap-3">
                    <ItemIcon id={info.id} size={48} />
                    <div>
                      <div className="text-lg font-black">{def.name}</div>
                      <div className="text-xs text-white/60">{KIND_LABEL[def.kind]}</div>
                    </div>
                  </div>
                  {def.desc && <p className="mt-3 text-sm text-white/80">{def.desc}</p>}
                  <ul className="mt-3 space-y-1 text-sm text-white/75">
                    {def.tool && <li>Abbaustufe {def.tool.tier} · Tempo ×{def.tool.speed}</li>}
                    {def.damage && <li>Schaden {def.damage}</li>}
                    {def.heal && <li>Heilt {def.heal} LP</li>}
                    {def.defense && <li>Verteidigung {def.defense} (wirkt aus dem Inventar)</li>}
                    {def.maxStack > 1 && <li>Stapelbar bis {def.maxStack}</li>}
                    <li>Anzahl: {info.count}</li>
                  </ul>
                </>
              ) : (
                <p className="text-sm text-white/60">Tippe auf einen Gegenstand für Details.</p>
              )}
            </div>
          </div>
        ) : (
          <CraftingUI game={game} />
        )}
      </div>
      {dragged && drag && (
        <div className="pointer-events-none fixed z-50" style={{ left: drag.x - 22, top: drag.y - 22 }}>
          <ItemIcon id={dragged.id} size={44} />
        </div>
      )}
    </div>
  )
}
