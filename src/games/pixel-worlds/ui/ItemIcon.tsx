import { useMemo } from 'react'
import { itemIconURL } from '../render/TileArt'

export function ItemIcon({ id, size = 32 }: { id: string; size?: number }) {
  const src = useMemo(() => itemIconURL(id), [id])
  return <img src={src} width={size} height={size} alt="" draggable={false} className="pixelated pointer-events-none select-none" />
}

export function SlotView({ slot, size = 44, active, onPointerDown, index, dim }: { slot: { id: string; count: number } | null; size?: number; active?: boolean; onPointerDown?: (e: React.PointerEvent) => void; index?: number; dim?: boolean }) {
  return (
    <div
      data-slot={index}
      onPointerDown={onPointerDown}
      className={`relative grid shrink-0 touch-none select-none place-items-center rounded-lg border-2 ${active ? 'border-[#ffd35c] bg-[#3a3050]/90 shadow-[0_0_12px_rgba(255,211,92,.5)]' : 'border-[#5a4a3a] bg-[#1c1a2a]/85'} ${dim ? 'opacity-40' : ''}`}
      style={{ width: size, height: size, boxShadow: active ? undefined : 'inset 0 -3px 0 rgba(0,0,0,.35)' }}
    >
      {slot && <ItemIcon id={slot.id} size={Math.round(size * 0.66)} />}
      {slot && slot.count > 1 && <span className="absolute bottom-0.5 right-1 text-[11px] font-black text-white [text-shadow:0_1px_0_#000,1px_0_0_#000,-1px_0_0_#000,0_-1px_0_#000]">{slot.count}</span>}
    </div>
  )
}
