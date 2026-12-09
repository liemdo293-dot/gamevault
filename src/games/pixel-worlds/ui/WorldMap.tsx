import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { WORLD_H, WORLD_W } from '../constants'
import type { Game } from '../Game'
import { BIOMES } from '../world/Biomes'

export function WorldMap({ game, onClose }: { game: Game; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    game.minimap.flush()
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#05060c'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(game.minimap.canvas, 0, 0, WORLD_W, WORLD_H, 0, 0, c.width, c.height)
    const sx = c.width / WORLD_W
    const sy = c.height / WORLD_H
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(game.ptx * sx - 5, game.pty * sy - 5, 10, 10)
    ctx.fillStyle = '#ffd35c'
    ctx.fillRect(game.ptx * sx - 2, game.pty * sy - 2, 4, 4)
    ctx.fillStyle = '#ff5c7a'
    ctx.fillRect((game.spawn.x / 16) * sx - 2, (game.spawn.y / 16) * sy - 2, 4, 4)
  }, [game])
  const ratio = Math.round(game.minimap.exploredRatio() * 1000) / 10
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-black/85 p-4 text-white" onPointerDown={(e) => e.stopPropagation()}>
      <div className="mb-3 flex items-center gap-3">
        <div className="text-xl font-black">Weltkarte</div>
        <div className="text-sm text-white/60">{ratio}% erkundet · Biome entdeckt: {game.stats.biomes.map((b) => BIOMES[b as keyof typeof BIOMES]?.name).join(', ') || '–'}</div>
        <button onClick={onClose} aria-label="Schließen" className="ml-auto grid h-10 w-10 place-items-center rounded-lg bg-[#c0392b]">
          <X size={20} />
        </button>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center">
        <canvas ref={ref} width={WORLD_W} height={WORLD_H * 2} className="pixelated max-h-full max-w-full rounded-lg border-2 border-[#5a4a3a]" style={{ aspectRatio: `${WORLD_W} / ${WORLD_H * 2}` }} />
      </div>
      <div className="mt-2 flex gap-4 text-xs text-white/70">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 bg-[#ffd35c]" /> Du
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 bg-[#ff5c7a]" /> Spawnpunkt
        </span>
        <span>Schwarz = unerforscht</span>
      </div>
    </div>
  )
}
