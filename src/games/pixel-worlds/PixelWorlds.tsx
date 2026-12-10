import { RotateCcw, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Spinner } from '../../components/ui/Card'
import { addCounters, recordSession } from '../../lib/progress'
import { isTouchDevice, useSettings } from '../../lib/settings'
import { playSound } from '../../lib/sound'
import { toast } from '../../lib/toast'
import type { StandaloneGameProps } from '../types'
import { SAVE_VERSION, TILE, WORLD_W } from './constants'
import { Game, type HudSnapshot } from './Game'
import { emptyStats, loadWorld, newWorldId, saveWorld, seedFromText, type WorldSave } from './systems/SaveSystem'
import { GameHUD } from './ui/GameHUD'
import { InventoryUI } from './ui/InventoryUI'
import { PauseMenu } from './ui/PauseMenu'
import { TouchControls } from './ui/TouchControls'
import { WorldMap } from './ui/WorldMap'
import { WorldSelection } from './ui/WorldSelection'
import { WorldGenerator } from './world/WorldGenerator'
import { WORLD_H } from './constants'

export function createWorldSave(name: string, seedText: string): WorldSave {
  const seed = seedFromText(seedText)
  const gen = new WorldGenerator(seed)
  const sp = gen.spawnPoint()
  const spawn = { x: sp.x * TILE + 2, y: (sp.y + 2) * TILE - 28 - 1 }
  const inventory: WorldSave['inventory'] = Array(36).fill(null)
  inventory[0] = { id: 'wood_sword', count: 1 }
  inventory[1] = { id: 'wood_pick', count: 1 }
  inventory[2] = { id: 'torch', count: 8 }
  inventory[3] = { id: 'apple', count: 3 }
  const now = Date.now()
  return {
    version: SAVE_VERSION,
    id: newWorldId(),
    name,
    seed,
    createdAt: now,
    updatedAt: now,
    playMs: 0,
    time: 0.05,
    player: { ...spawn, hp: 100 },
    spawn,
    inventory,
    selected: 1,
    chunks: {},
    explored: new Uint8Array(WORLD_W * WORLD_H),
    stats: emptyStats(),
  }
}

function usePortrait() {
  const q = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth
  const [p, setP] = useState(q())
  useEffect(() => {
    const on = () => setP(q())
    window.addEventListener('resize', on)
    window.addEventListener('orientationchange', on)
    return () => {
      window.removeEventListener('resize', on)
      window.removeEventListener('orientationchange', on)
    }
  }, [])
  return p
}

function GameView({ save, onExit }: { save: WorldSave; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)
  const settings = useSettings()
  const [hud, setHud] = useState<HudSnapshot | null>(null)
  const [panel, setPanel] = useState<null | 'inv' | 'craft' | 'pause' | 'map'>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [hint, setHint] = useState(!isTouchDevice())
  const portrait = usePortrait()
  const startMs = useRef(save.playMs)
  const exiting = useRef(false)

  useEffect(() => {
    let msgTimer: ReturnType<typeof setTimeout>
    const game = new Game(canvasRef.current!, save, {
      onHud: setHud,
      onMessage: (t) => {
        setMessage(t)
        clearTimeout(msgTimer)
        msgTimer = setTimeout(() => setMessage(null), 2800)
      },
      onCounters: (add, max) => addCounters('pixelworlds', add, max),
      onOpenCrafting: () => setPanel('craft'),
    })
    gameRef.current = game
    game.start()
    game.emitHud()
    const onResize = () => game.resize()
    const ro = new ResizeObserver(onResize)
    ro.observe(canvasRef.current!)
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        void game.persist()
        setPanel((p) => p ?? 'pause')
      }
    }
    document.addEventListener('visibilitychange', onHide)
    // block browser gestures (pinch zoom, pull to refresh) while playing
    const prevent = (e: Event) => e.preventDefault()
    document.addEventListener('gesturestart', prevent)
    const touchMove = (e: TouchEvent) => e.touches.length > 1 && e.preventDefault()
    document.addEventListener('touchmove', touchMove, { passive: false })
    const prevOverscroll = document.body.style.overscrollBehavior
    document.body.style.overscrollBehavior = 'none'
    return () => {
      clearTimeout(msgTimer)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onHide)
      document.removeEventListener('gesturestart', prevent)
      document.removeEventListener('touchmove', touchMove)
      document.body.style.overscrollBehavior = prevOverscroll
      game.destroy()
      if (!exiting.current) void game.persist()
      gameRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // pause the simulation whenever a menu is open or the device is in portrait mode
  useEffect(() => {
    gameRef.current?.setPaused(!!panel || portrait)
  }, [panel, portrait])

  // keyboard fallback controls
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = gameRef.current
      if (!g) return
      if (e.key === 'Escape') {
        setPanel((p) => (p ? null : 'pause'))
        return
      }
      if (e.key === 'e' || e.key === 'E' || e.key === 'i' || e.key === 'I') {
        setPanel((p) => (p === 'inv' || p === 'craft' ? null : 'inv'))
        return
      }
      if (e.key === 'm' || e.key === 'M') {
        setPanel((p) => (p === 'map' ? null : 'map'))
        return
      }
      if (panel) return
      if (/^[1-9]$/.test(e.key)) g.selectSlot(Number(e.key) - 1)
      if (e.key === 'f' || e.key === 'F') g.input.pressInteract()
      if (e.key === 'q' || e.key === 'Q') g.input.pressPlace()
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault()
      if (!e.repeat) g.input.keyDown(e.key)
    }
    const up = (e: KeyboardEvent) => gameRef.current?.input.keyUp(e.key)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [panel])

  const exit = useCallback(async () => {
    const g = gameRef.current
    if (!g || exiting.current) return
    exiting.current = true
    g.stop()
    try {
      await g.persist()
    } catch {
      toast({ kind: 'error', title: 'Speichern fehlgeschlagen', body: 'Bitte versuche es erneut.' })
      exiting.current = false
      return
    }
    g.flushCounters()
    const ms = Math.max(0, g.playMs - startMs.current)
    if (ms > 2000) recordSession({ gameId: 'pixelworlds', score: g.sessionActions, ms, won: false })
    onExit()
  }, [onExit])

  // mouse (desktop fallback): hover selects, left mines/attacks, right places
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current
    if (!g) return
    if (e.pointerType === 'mouse') {
      // left click on a free tile with a block in hand places it; right click always places
      const placed = g.tapAt(e.clientX, e.clientY, e.button === 0)
      if (e.button === 2) g.input.pressPlace()
      else if (e.button === 0 && !placed) {
        const t = g.screenToTile(e.clientX, e.clientY)
        const enemy = g.enemies.find((en) => Math.abs(en.cx / TILE - (t.x + 0.5)) < 1.2 && Math.abs(en.cy / TILE - (t.y + 0.5)) < 1.5)
        if (enemy) g.input.pressAttack()
        else g.input.mineHeld = true
      }
    } else g.tapAt(e.clientX, e.clientY, true)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse') gameRef.current?.tapAt(e.clientX, e.clientY)
  }
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && gameRef.current) gameRef.current.input.mineHeld = false
  }

  const g = gameRef.current
  return (
    <div className="game-surface fixed inset-0 z-50 overflow-hidden bg-black" style={{ overscrollBehavior: 'none' }} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvasRef} className="pixelated block h-full w-full" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} />
      {g && hud && (
        <>
          <GameHUD game={g} hud={hud} message={message} onPause={() => setPanel('pause')} onInventory={() => setPanel('inv')} onCrafting={() => setPanel('craft')} onMap={() => setPanel('map')} />
          {!panel && <TouchControls input={g.input} scale={settings.pwButtonScale} leftHanded={settings.pwLeftHanded} />}
        </>
      )}
      {g && (panel === 'inv' || panel === 'craft') && <InventoryUI game={g} tab={panel} setTab={(t) => setPanel(t)} onClose={() => setPanel(null)} />}
      {g && panel === 'pause' && <PauseMenu worldName={save.name} onResume={() => setPanel(null)} onSave={() => g.persist()} onMap={() => setPanel('map')} onExit={() => void exit()} skin={g.skin} onSkin={(id) => g.setSkin(id)} />}
      {g && panel === 'map' && <WorldMap game={g} onClose={() => setPanel(null)} />}
      {hint && !portrait && (
        <div className="absolute left-1/2 top-24 z-10 flex max-w-xl -translate-x-1/2 items-start gap-3 rounded-xl bg-black/75 p-3 text-xs text-white shadow-xl">
          <div>
            <b>Pixel Worlds ist für Tablets im Querformat gemacht.</b> Am PC funktioniert die Tastatur als Ersatz: A/D laufen, Leertaste springen, Shift rennen, Maus links abbauen/angreifen, rechts platzieren, F benutzen, E Inventar, M Karte, ESC Pause.
          </div>
          <button aria-label="Hinweis schließen" onClick={() => setHint(false)} className="shrink-0">
            <X size={16} />
          </button>
        </div>
      )}
      {portrait && (
        <div className="absolute inset-0 z-[60] grid place-items-center bg-[#0b0d18] p-8 text-center text-white">
          <div>
            <RotateCcw size={56} className="mx-auto mb-4 animate-pulse text-[#ffd35c]" />
            <div className="text-2xl font-black">Please rotate your device to landscape mode.</div>
            <div className="mt-2 text-white/60">Bitte drehe dein Gerät ins Querformat.</div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PixelWorlds({ onExit }: StandaloneGameProps) {
  const [params, setParams] = useSearchParams()
  const [save, setSave] = useState<WorldSave | null>(null)
  const [loading, setLoading] = useState(false)
  const worldParam = params.get('world')

  const open = useCallback(
    async (id: string) => {
      setLoading(true)
      try {
        const s = await loadWorld(id)
        if (!s) throw new Error('Welt nicht gefunden')
        setSave(s)
        playSound('start')
      } catch (e) {
        toast({ kind: 'error', title: 'Welt konnte nicht geladen werden', body: (e as Error).message })
        setParams({})
      } finally {
        setLoading(false)
      }
    },
    [setParams],
  )

  useEffect(() => {
    if (worldParam && !save) void open(worldParam)
  }, [worldParam, save, open])

  const create = async (name: string, seed: string) => {
    setLoading(true)
    const s = createWorldSave(name, seed)
    try {
      await saveWorld(s)
    } catch {
      toast({ kind: 'error', title: 'Speicher nicht verfügbar', body: 'Die Welt kann gespielt, aber evtl. nicht gespeichert werden.' })
    }
    setSave(s)
    setLoading(false)
    playSound('start')
  }

  if (loading)
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-[#0b0d18] text-white">
        <div className="flex flex-col items-center gap-3">
          <Spinner />
          <div className="font-bold">Welt wird geladen …</div>
        </div>
      </div>
    )
  if (save) return <GameView key={save.id} save={save} onExit={() => (setSave(null), setParams({}))} />
  return (
    <div className="fixed inset-0 z-50">
      <WorldSelection startCreating={params.get('new') === '1'} onBack={onExit} onPlay={(id) => setParams({ world: id })} onCreate={(n, s) => void create(n, s)} />
    </div>
  )
}
