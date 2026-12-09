import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, Download, Gamepad2, Home, Library, Search, Settings, Trophy, User, WifiOff } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { levelInfo } from '../../lib/levels'
import { promptInstall, useInstallAvailable, useOnline } from '../../lib/pwa'
import { useVault } from '../../lib/state'
import { Avatar } from '../Avatar'
import { ProgressBar } from '../ui/Progress'

const NAV = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/library', label: 'Bibliothek', icon: Library },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/stats', label: 'Statistiken', icon: BarChart3 },
  { to: '/profile', label: 'Profil', icon: User },
  { to: '/settings', label: 'Einstellungen', icon: Settings },
]

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-gradient shadow-[0_6px_20px_-6px_var(--gv-accent)]">
        <Gamepad2 size={20} className="text-white" />
      </div>
      {!compact && <span className="text-lg font-black tracking-[0.12em]">GAMEVAULT</span>}
    </div>
  )
}

function SearchBox() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const loc = useLocation()
  const [q, setQ] = useState(loc.pathname === '/library' ? (params.get('q') ?? '') : '')
  useEffect(() => {
    if (loc.pathname !== '/library') setQ('')
  }, [loc.pathname])
  return (
    <label className="relative flex h-10 w-full max-w-md items-center">
      <Search size={16} className="pointer-events-none absolute left-3 text-muted" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          navigate(`/library?q=${encodeURIComponent(e.target.value)}`, { replace: loc.pathname === '/library' })
        }}
        placeholder="Spiele suchen…"
        aria-label="Spiele suchen"
        className="h-full w-full rounded-xl border border-line bg-card/80 pl-9 pr-3 text-sm outline-none placeholder:text-muted focus:border-accent/60"
      />
    </label>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const profile = useVault((s) => s.profile)
  const lv = levelInfo(profile.xp)
  const online = useOnline()
  const canInstall = useInstallAvailable()
  const loc = useLocation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-bg2/60 p-4 lg:flex">
        <NavLink to="/" className="mb-8 px-2 pt-1">
          <Logo />
        </NavLink>
        <nav className="flex flex-col gap-1" aria-label="Hauptnavigation">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-accent/15 text-fg' : 'text-muted hover:bg-card hover:text-fg'}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="nav-pill" className="absolute inset-y-2 left-0 w-1 rounded-full bg-accent" />}
                  <Icon size={18} className={isActive ? 'text-accent' : ''} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          {canInstall && (
            <button onClick={() => void promptInstall()} className="flex w-full items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2.5 text-sm font-semibold hover:bg-accent/20">
              <Download size={16} className="text-accent" /> App installieren
            </button>
          )}
          <button onClick={() => navigate('/profile')} className="flex w-full items-center gap-3 rounded-xl border border-line bg-card/70 p-3 text-left hover:border-accent/40">
            <Avatar id={profile.avatar} size={40} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{profile.name}</div>
              <div className="text-xs text-muted">
                Level {lv.level} · {lv.title}
              </div>
              <ProgressBar value={lv.progress} height={4} className="mt-1.5" />
            </div>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="glass sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line px-4 sm:px-6">
          <NavLink to="/" className="lg:hidden" aria-label="Dashboard">
            <Logo compact />
          </NavLink>
          <SearchBox />
          <div className="ml-auto flex items-center gap-2">
            {!online && (
              <span className="flex items-center gap-1.5 rounded-full border border-warn/40 bg-warn/10 px-2.5 py-1 text-xs font-semibold text-warn" role="status">
                <WifiOff size={13} /> <span className="hidden sm:inline">Offline</span>
              </span>
            )}
            <NavLink to="/settings" aria-label="Einstellungen" className="grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-card hover:text-fg">
              <Settings size={19} />
            </NavLink>
            <NavLink to="/profile" aria-label="Profil" className="rounded-full ring-2 ring-accent/50 transition hover:ring-accent">
              <Avatar id={profile.avatar} size={36} />
            </NavLink>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="glass fixed inset-x-0 bottom-0 z-40 flex border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Mobile Navigation">
        {NAV.slice(0, 5).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${isActive ? 'text-accent' : 'text-muted'}`}>
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
