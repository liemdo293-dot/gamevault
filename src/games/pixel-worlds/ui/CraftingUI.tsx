import { Flame, Hammer, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Game } from '../Game'
import { canCraft, RECIPE_GROUPS, RECIPES, STATION_LABEL, type RecipeGroup } from '../systems/Crafting'
import { ITEMS } from '../systems/Items'
import { ItemIcon } from './ItemIcon'

type Tab = 'Alle' | RecipeGroup

/** Recipe browser: categories, search, greyed-out recipes with missing ingredients. Tablet friendly. */
export function CraftingUI({ game }: { game: Game }) {
  const [, force] = useState(0)
  const [onlyCraftable, setOnly] = useState(false)
  const [tab, setTab] = useState<Tab>('Alle')
  const [query, setQuery] = useState('')
  const st = game.stations()
  const q = query.trim().toLowerCase()
  const groups = tab === 'Alle' ? RECIPE_GROUPS : [tab]
  const counts = useMemo(() => Object.fromEntries(RECIPE_GROUPS.map((g) => [g, RECIPES.filter((r) => r.group === g).length])), [])
  const matches = (id: string, outName: string) => !q || outName.toLowerCase().includes(q) || id.includes(q) || RECIPES.find((r) => r.id === id)!.input.some((i) => (ITEMS[i.id]?.name ?? '').toLowerCase().includes(q))
  let shown = 0
  return (
    <div className="flex min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pt-3 text-sm">
        <span className={`flex items-center gap-1.5 rounded-lg px-2 py-1 font-bold ${st.workbench ? 'bg-[#2f9b55]/40 text-[#9ff0b8]' : 'bg-black/30 text-white/60'}`}>
          <Hammer size={14} /> {st.workbench ? 'Werkbank in der Nähe' : 'Keine Werkbank'}
        </span>
        <span className={`flex items-center gap-1.5 rounded-lg px-2 py-1 font-bold ${st.furnace ? 'bg-[#c0702a]/40 text-[#ffc89a]' : 'bg-black/30 text-white/60'}`}>
          <Flame size={14} /> {st.furnace ? 'Schmelzofen in der Nähe' : 'Kein Schmelzofen'}
        </span>
        <label className="ml-auto flex items-center gap-2 rounded-lg bg-black/30 px-2 py-1">
          <Search size={14} className="text-white/60" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rezept suchen …" className="w-40 bg-transparent text-white outline-none placeholder:text-white/40" />
        </label>
        <label className="flex items-center gap-2 text-white/80">
          <input type="checkbox" checked={onlyCraftable} onChange={(e) => setOnly(e.target.checked)} className="h-5 w-5 accent-[#ffd35c]" /> Nur herstellbare
        </label>
      </div>
      <div className="flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-1 pt-2">
        {(['Alle', ...RECIPE_GROUPS] as Tab[]).map((g) => (
          <button key={g} onClick={() => setTab(g)} className={`h-9 shrink-0 rounded-lg px-3 text-xs font-black ${tab === g ? 'bg-[#ffd35c] text-[#2a1a00]' : 'bg-black/30 text-white/75'}`}>
            {g} <span className="opacity-60">{g === 'Alle' ? RECIPES.length : counts[g]}</span>
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {groups.map((g) => {
          const list = RECIPES.filter((r) => r.group === g && matches(r.id, ITEMS[r.out.id]?.name ?? ''))
            .map((r) => ({ r, c: canCraft(game.inv, r, st) }))
            .filter(({ c }) => !onlyCraftable || c.ok)
            .sort((a, b) => Number(b.c.ok) - Number(a.c.ok))
          if (!list.length) return null
          shown += list.length
          return (
            <div key={g} className="mb-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-white/60">{g}</div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map(({ r, c }) => (
                  <div key={r.id} className={`flex items-center gap-3 rounded-xl border-2 p-2.5 ${c.ok ? 'border-[#ffd35c]/60 bg-[#3a3050]' : 'border-[#5a4a3a] bg-black/25 opacity-60 grayscale-[60%]'}`}>
                    <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-black/30">
                      <ItemIcon id={r.out.id} size={34} />
                      {r.out.count > 1 && <span className="absolute bottom-0 right-1 text-[11px] font-black">{r.out.count}</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-black leading-tight">{ITEMS[r.out.id]?.name}</div>
                      {r.station !== 'none' && (
                        <span className={`inline-block rounded px-1 text-[9px] font-black uppercase ${r.station === 'furnace' ? 'bg-[#c0702a]/60' : 'bg-[#6b4426]'}`}>{STATION_LABEL[r.station]}</span>
                      )}
                      <div className="mt-0.5 flex flex-wrap gap-x-2 text-[11px]">
                        {r.input.map((i) => {
                          const have = game.inv.count(i.id)
                          return (
                            <span key={i.id} title={ITEMS[i.id]?.name} className={`flex items-center gap-0.5 ${have >= i.count ? 'text-[#9ff0b8]' : 'text-[#ff8a9a]'}`}>
                              <ItemIcon id={i.id} size={14} /> {have}/{i.count}
                            </span>
                          )
                        })}
                      </div>
                      {c.missing.length > 0 && (
                        <div className="truncate text-[10px] text-[#ff8a9a]">Fehlt: {c.missing.map((m) => `${m.need - m.have}× ${ITEMS[m.id]?.name ?? m.id}`).join(', ')}</div>
                      )}
                      {!c.station && <div className="text-[10px] text-[#ffb547]">{STATION_LABEL[r.station]} fehlt in der Nähe</div>}
                      {c.station && !c.missing.length && !c.room && <div className="text-[10px] text-[#ffb547]">Inventar voll</div>}
                    </div>
                    <button
                      disabled={!c.ok}
                      onClick={() => {
                        game.craft(r)
                        force((n) => n + 1)
                      }}
                      className="h-11 shrink-0 rounded-lg bg-[#2f9b55] px-3 text-sm font-black shadow-[0_3px_0_#1d6b38] disabled:bg-[#4a4a55] disabled:text-white/40 disabled:shadow-none"
                    >
                      Craft
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
        {shown === 0 && <p className="py-8 text-center text-sm text-white/60">Keine passenden Rezepte gefunden.</p>}
      </div>
    </div>
  )
}
