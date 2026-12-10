import { useEffect, useRef } from 'react'
import { Player } from '../player/Player'
import { drawPlayer } from '../player/PlayerAnimations'
import { SKINS } from '../player/Skins'

const W = 26
const H = 42
const SCALE = 2

function SkinPreview({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, W * SCALE, H * SCALE)
    ctx.save()
    ctx.scale(SCALE, SCALE)
    const p = new Player(6, 12)
    p.onGround = true
    p.animT = 0.6
    p.facing = 1
    drawPlayer(ctx, p, null, id)
    ctx.restore()
  }, [id])
  return <canvas ref={ref} width={W * SCALE} height={H * SCALE} className="pixelated" style={{ width: W * SCALE, height: H * SCALE }} />
}

/** Skin selection grid (tablet friendly, large tap targets). */
export function SkinPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {SKINS.map((s) => (
        <button
          key={s.id}
          onClick={() => onChange(s.id)}
          className={`flex flex-col items-center rounded-xl border-2 px-1 pb-1 pt-2 ${value === s.id ? 'border-[#ffd35c] bg-[#3a3050] shadow-[0_0_12px_rgba(255,211,92,.4)]' : 'border-[#5a4a3a] bg-black/30'}`}
        >
          <SkinPreview id={s.id} />
          <span className="mt-1 text-[10px] font-black leading-tight">{s.name}</span>
        </button>
      ))}
    </div>
  )
}
