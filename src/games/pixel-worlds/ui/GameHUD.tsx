import { Backpack, Hammer, Map as MapIcon, Moon, Pause, Sun } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Game, HudSnapshot } from '../Game'
import { ItemIcon, SlotView } from './ItemIcon'

function Hearts({ hp, max }: { hp: number; max: number }) {
  const n = 10
  const per = max / n
  return (
    <div className="flex gap-0.5" aria-label={`Leben ${Math.ceil(hp)} von ${max}`}>
      {Array.from({ length: n }).map((_, i) => {
        const fill = Math.max(0, Math.min(1, (hp - i * per) / per))
        return (
          <svg key={i} width="20" height="18" viewBox="0 0 10 9" className="pixelated" shapeRendering="crispEdges">
            <path d="M1 1h3v1h2V1h3v1h1v3H9v1H8v1H7v1H6v1H4V8H3V7H2V6H1V5H0V2h1z" fill="#1a1020" />
            <path d="M1 2h3v1h2V2h3v3H8v1H7v1H6v1H4V7H3V6H2V5H1z" fill="#4a2030" />
            <clipPath id={`h${i}`}>
              <rect x="0" y="0" width={10 * fill} height="9" />
            </clipPath>
            <path clipPath={`url(#h${i})`} d="M1 2h3v1h2V2h3v3H8v1H7v1H6v1H4V7H3V6H2V5H1z" fill="#ff3d5a" />
            <rect x="2" y="2" width="1" height="1" fill="#ffb3c0" opacity={fill > 0 ? 1 : 0} />
          </svg>
        )
      })}
    </div>
  )
}

function Minimap({ game, hud, onOpen }: { game: Game; hud: HudSnapshot; onOpen: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const W = 96
    const H = 60
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#05060c'
    ctx.fillRect(0, 0, c.width, c.height)
    const sx = hud.ptx - W / 2
    const sy = hud.pty - H / 2
    ctx.drawImage(game.minimap.canvas, sx, sy, W, H, 0, 0, c.width, c.height)
    ctx.fillStyle = '#ffffff'
    const s = c.width / W
    ctx.fillRect(c.width / 2 - s, c.height / 2 - s * 1.5, s * 2, s * 3)
  }, [game, hud])
  return (
    <button onClick={onOpen} aria-label="Weltkarte öffnen" className="overflow-hidden rounded-lg border-2 border-[#5a4a3a] bg-black/60 shadow-lg">
      <canvas ref={ref} width={192} height={120} className="pixelated block h-[90px] w-[144px]" />
    </button>
  )
}

export function GameHUD({ game, hud, onPause, onInventory, onCrafting, onMap, message }: { game: Game; hud: HudSnapshot; onPause: () => void; onInventory: () => void; onCrafting: () => void; onMap: () => void; message: string | null }) {
  return (
    <div className="pointer-events-none absolute inset-0 select-none font-sans text-white">
      {/* top bar */}
      <div className="flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto space-y-1.5">
          <Hearts hp={hud.hp} max={hud.maxHp} />
          <div className="flex gap-1.5 text-xs font-bold">
            {[
              ['wood', hud.counts.wood],
              ['stone', hud.counts.stone],
              ['iron', hud.counts.ore],
            ].map(([id, n]) => (
              <span key={id as string} className="flex items-center gap-1 rounded-md bg-black/45 px-1.5 py-0.5 backdrop-blur-sm">
                <ItemIcon id={id as string} size={16} /> {n}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-0.5 flex flex-col items-center gap-1">
          <div className="flex items-center gap-2 rounded-full bg-black/45 px-3 py-1 text-sm font-bold backdrop-blur-sm">
            {hud.night ? <Moon size={15} className="text-[#c9d2ff]" /> : <Sun size={15} className="text-[#ffd35c]" />}
            <span className="tabular-nums">{hud.clock}</span>
            <span className="text-white/60">·</span>
            <span className="text-white/85">{hud.biome}</span>
          </div>
          <div className="text-[11px] font-semibold text-white/70 [text-shadow:0_1px_2px_#000]">{hud.depth}</div>
        </div>
        <div className="pointer-events-auto flex items-start gap-2">
          <Minimap game={game} hud={hud} onOpen={onMap} />
          <div className="flex flex-col gap-2">
            <button onClick={onPause} aria-label="Pause" className="grid h-11 w-11 place-items-center rounded-lg border-2 border-[#5a4a3a] bg-black/55">
              <Pause size={20} />
            </button>
            <button onClick={onMap} aria-label="Karte" className="grid h-11 w-11 place-items-center rounded-lg border-2 border-[#5a4a3a] bg-black/55">
              <MapIcon size={20} />
            </button>
          </div>
        </div>
      </div>

      {message && (
        <div className="absolute left-1/2 top-20 -translate-x-1/2 rounded-xl bg-black/65 px-4 py-2 text-sm font-semibold shadow-lg backdrop-blur">{message}</div>
      )}
      {hud.target && <div className="absolute left-1/2 top-28 -translate-x-1/2 rounded-md bg-black/45 px-2 py-0.5 text-xs">{hud.target}</div>}

      {/* hotbar */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-end gap-1">
        {hud.hotbar.map((s, i) => (
          <SlotView
            key={i}
            slot={s}
            size={46}
            active={i === hud.selected}
            onPointerDown={(e) => {
              e.stopPropagation()
              game.selectSlot(i)
            }}
          />
        ))}
        <button onClick={onInventory} aria-label="Inventar" className="ml-1 grid h-[46px] w-[46px] place-items-center rounded-lg border-2 border-[#5a4a3a] bg-[#1c1a2a]/85">
          <Backpack size={20} />
        </button>
        <button onClick={onCrafting} aria-label="Crafting" className="grid h-[46px] w-[46px] place-items-center rounded-lg border-2 border-[#5a4a3a] bg-[#1c1a2a]/85">
          <Hammer size={20} />
        </button>
      </div>
      {hud.heldName && <div className="absolute bottom-[62px] left-1/2 -translate-x-1/2 text-xs font-bold text-white/85 [text-shadow:0_1px_2px_#000]">{hud.heldName}</div>}

      {hud.dead && (
        <div className="absolute inset-0 grid place-items-center bg-[#3a0010]/50">
          <div className="text-center">
            <div className="text-4xl font-black [text-shadow:0_3px_0_#000]">Du bist gefallen</div>
            <div className="mt-2 text-white/80">Respawn …</div>
          </div>
        </div>
      )}
    </div>
  )
}
