import { Hammer } from 'lucide-react'
import { useState } from 'react'
import type { Game } from '../Game'
import { canCraft, RECIPES } from '../systems/Crafting'
import { ITEMS } from '../systems/Items'
import { ItemIcon } from './ItemIcon'

export function CraftingUI({ game }: { game: Game }) {
  const [, force] = useState(0)
  const [onlyCraftable, setOnly] = useState(false)
  const near = game.nearWorkbench()
  const groups = [...new Set(RECIPES.map((r) => r.group))]
  return (
    <div className="flex min-h-0 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 pt-3 text-sm">
        <span className={`flex items-center gap-1.5 rounded-lg px-2 py-1 font-bold ${near ? 'bg-[#2f9b55]/40 text-[#9ff0b8]' : 'bg-black/30 text-white/60'}`}>
          <Hammer size={14} /> {near ? 'Werkbank in der Nähe' : 'Keine Werkbank in der Nähe'}
        </span>
        <label className="flex items-center gap-2 text-white/80">
          <input type="checkbox" checked={onlyCraftable} onChange={(e) => setOnly(e.target.checked)} className="h-4 w-4 accent-[#ffd35c]" /> Nur herstellbare
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {groups.map((g) => {
          const list = RECIPES.filter((r) => r.group === g).map((r) => ({ r, c: canCraft(game.inv, r, near) })).filter(({ c }) => !onlyCraftable || c.ok)
          if (!list.length) return null
          return (
            <div key={g} className="mb-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-white/60">{g}</div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map(({ r, c }) => (
                  <div key={r.id} className={`flex items-center gap-3 rounded-xl border-2 p-2.5 ${c.ok ? 'border-[#ffd35c]/60 bg-[#3a3050]' : 'border-[#5a4a3a] bg-black/25'}`}>
                    <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-black/30">
                      <ItemIcon id={r.out.id} size={34} />
                      {r.out.count > 1 && <span className="absolute bottom-0 right-1 text-[11px] font-black">{r.out.count}</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-black">{ITEMS[r.out.id]?.name}</div>
                      <div className="mt-0.5 flex flex-wrap gap-x-2 text-[11px]">
                        {r.input.map((i) => {
                          const have = game.inv.count(i.id)
                          return (
                            <span key={i.id} className={`flex items-center gap-0.5 ${have >= i.count ? 'text-[#9ff0b8]' : 'text-[#ff8a9a]'}`}>
                              <ItemIcon id={i.id} size={14} /> {have}/{i.count}
                            </span>
                          )
                        })}
                      </div>
                      {r.station === 'workbench' && !c.station && <div className="text-[10px] text-[#ffb547]">Benötigt Werkbank</div>}
                    </div>
                    <button
                      disabled={!c.ok}
                      onClick={() => {
                        game.craft(r)
                        force((n) => n + 1)
                      }}
                      className="h-10 shrink-0 rounded-lg bg-[#2f9b55] px-3 text-sm font-black shadow-[0_3px_0_#1d6b38] disabled:bg-[#4a4a55] disabled:text-white/40 disabled:shadow-none"
                    >
                      Craft
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
