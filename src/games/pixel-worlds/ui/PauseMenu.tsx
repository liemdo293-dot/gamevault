import { Expand, Home, Map, Play, Save, Shirt } from 'lucide-react'
import { useState } from 'react'
import { SkinPicker } from './SkinPicker'

export function PauseMenu({ onResume, onSave, onMap, onExit, worldName, skin, onSkin }: { onResume: () => void; onSave: () => Promise<void>; onMap: () => void; onExit: () => void; worldName: string; skin: string; onSkin: (id: string) => void }) {
  const [skinOpen, setSkinOpen] = useState(false)
  const [current, setCurrent] = useState(skin)
  const [saving, setSaving] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const B = ({ onClick, children, tone }: { onClick: () => void; children: React.ReactNode; tone?: string }) => (
    <button onClick={onClick} className={`flex h-14 w-full items-center justify-center gap-2 rounded-xl text-lg font-black shadow-[0_4px_0_rgba(0,0,0,.35)] active:translate-y-[2px] ${tone ?? 'bg-[#3a3050] text-white'}`}>
      {children}
    </button>
  )
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-black/60 p-4">
      <div className="max-h-full w-full max-w-sm overflow-auto rounded-2xl border-4 border-[#5a4a3a] bg-[#2a2236] p-5 text-white shadow-2xl">
        <div className="text-center text-2xl font-black">Pause</div>
        <div className="mb-4 text-center text-sm text-white/60">{worldName}</div>
        <div className="space-y-3">
          <B onClick={onResume} tone="bg-[#2f9b55] text-white">
            <Play size={20} /> Weiterspielen
          </B>
          <B
            onClick={async () => {
              setSaving('busy')
              try {
                await onSave()
                setSaving('done')
              } catch {
                setSaving('error')
              }
            }}
          >
            <Save size={20} /> {saving === 'busy' ? 'Speichert …' : saving === 'done' ? 'Gespeichert ✓' : saving === 'error' ? 'Fehler beim Speichern' : 'Speichern'}
          </B>
          <B onClick={() => setSkinOpen((o) => !o)}>
            <Shirt size={20} /> Skin wählen
          </B>
          {skinOpen && (
            <SkinPicker
              value={current}
              onChange={(id) => {
                setCurrent(id)
                onSkin(id)
              }}
            />
          )}
          <B onClick={onMap}>
            <Map size={20} /> Weltkarte
          </B>
          <B
            onClick={() => {
              const el = document.documentElement
              if (document.fullscreenElement) void document.exitFullscreen()
              else
                void el.requestFullscreen?.().then(() => {
                  const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
                  o.lock?.('landscape').catch(() => {})
                })
            }}
          >
            <Expand size={20} /> Vollbild
          </B>
          <B onClick={onExit} tone="bg-[#c0392b] text-white">
            <Home size={20} /> Speichern & Beenden
          </B>
        </div>
        <p className="mt-4 text-center text-xs text-white/50">Die Welt speichert zusätzlich automatisch alle 45 Sekunden.</p>
      </div>
    </div>
  )
}
