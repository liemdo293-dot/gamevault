import { ArrowLeft, Globe, Play, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatDuration, timeAgo } from '../../../lib/date'
import { deleteWorld, listWorlds, type WorldSummary } from '../systems/SaveSystem'

export function WorldSelection({ onPlay, onCreate, onBack, startCreating }: { onPlay: (id: string) => void; onCreate: (name: string, seed: string) => void; onBack: () => void; startCreating: boolean }) {
  const [worlds, setWorlds] = useState<WorldSummary[] | null>(null)
  const [creating, setCreating] = useState(startCreating)
  const [name, setName] = useState('Neue Welt')
  const [seed, setSeed] = useState('')
  const [confirmDel, setConfirmDel] = useState<WorldSummary | null>(null)
  const reload = () => listWorlds().then(setWorlds).catch(() => setWorlds([]))
  useEffect(() => {
    void reload()
  }, [])

  return (
    <div className="absolute inset-0 overflow-y-auto bg-[linear-gradient(180deg,#2a4a8a_0%,#5aa7f0_45%,#3f7a5a_46%,#2a2236_100%)] p-4 text-white">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center gap-3">
          <button onClick={onBack} aria-label="Zurück" className="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#5a4a3a] bg-black/40">
            <ArrowLeft />
          </button>
          <h1 className="text-4xl font-black tracking-wide [text-shadow:0_4px_0_#5a3a1a,0_6px_12px_rgba(0,0,0,.5)]">
            <span className="text-[#ffd35c]">PIXEL</span> <span className="text-[#7be07a]">WORLDS</span>
          </h1>
        </div>
        <div className="rounded-2xl border-4 border-[#5a4a3a] bg-[#2a2236]/95 p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-black">Deine Welten</h2>
            <button onClick={() => setCreating(true)} className="flex h-11 items-center gap-2 rounded-xl bg-[#2f9b55] px-4 font-black shadow-[0_4px_0_#1d6b38]">
              <Plus size={18} /> Neue Welt
            </button>
          </div>
          {creating && (
            <div className="mb-4 rounded-xl border-2 border-[#ffd35c]/50 bg-black/30 p-4">
              <label className="block text-sm font-bold">
                Name
                <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} className="mt-1 h-11 w-full rounded-lg border-2 border-[#5a4a3a] bg-[#1c1a2a] px-3 text-white outline-none focus:border-[#ffd35c]" />
              </label>
              <label className="mt-3 block text-sm font-bold">
                Seed <span className="font-normal text-white/60">(optional – gleicher Seed = gleiche Welt)</span>
                <input value={seed} maxLength={24} onChange={(e) => setSeed(e.target.value)} placeholder="zufällig" className="mt-1 h-11 w-full rounded-lg border-2 border-[#5a4a3a] bg-[#1c1a2a] px-3 text-white outline-none focus:border-[#ffd35c]" />
              </label>
              <div className="mt-4 flex gap-2">
                <button onClick={() => onCreate(name.trim() || 'Neue Welt', seed)} className="h-12 flex-1 rounded-xl bg-[#ffd35c] font-black text-[#2a1a00] shadow-[0_4px_0_#c9952a]">
                  Welt erschaffen
                </button>
                <button onClick={() => setCreating(false)} className="h-12 rounded-xl bg-black/40 px-4 font-bold">
                  Abbrechen
                </button>
              </div>
            </div>
          )}
          {worlds === null && <p className="text-white/60">Lade …</p>}
          {worlds?.length === 0 && !creating && <p className="text-white/70">Noch keine Welt – erschaffe deine erste!</p>}
          <div className="space-y-2">
            {worlds?.map((w) => (
              <div key={w.id} className="flex items-center gap-3 rounded-xl bg-black/30 p-3">
                <Globe className="shrink-0 text-[#7be07a]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-black">{w.name}</div>
                  <div className="text-xs text-white/60">
                    Seed {w.seed} · {formatDuration(w.playMs)} · {timeAgo(w.updatedAt)}
                  </div>
                </div>
                <button onClick={() => onPlay(w.id)} className="flex h-11 items-center gap-1.5 rounded-xl bg-[#2f9b55] px-4 font-black shadow-[0_4px_0_#1d6b38]">
                  <Play size={16} /> Spielen
                </button>
                <button onClick={() => setConfirmDel(w)} aria-label={`${w.name} löschen`} className="grid h-11 w-11 place-items-center rounded-xl bg-black/40 text-[#ff8a9a]">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
      {confirmDel && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border-4 border-[#5a4a3a] bg-[#2a2236] p-5">
            <div className="text-lg font-black">„{confirmDel.name}“ löschen?</div>
            <p className="mt-1 text-sm text-white/70">Die Welt wird endgültig gelöscht.</p>
            <div className="mt-4 flex gap-2">
              <button
                className="h-11 flex-1 rounded-xl bg-[#c0392b] font-black"
                onClick={() => {
                  void deleteWorld(confirmDel.id).then(reload)
                  setConfirmDel(null)
                }}
              >
                Löschen
              </button>
              <button className="h-11 flex-1 rounded-xl bg-black/40 font-bold" onClick={() => setConfirmDel(null)}>
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
