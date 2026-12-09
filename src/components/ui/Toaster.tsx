import { AnimatePresence, motion } from 'framer-motion'
import { Award, CheckCircle2, Info, Sparkles, TrendingUp, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { onToast, type Toast } from '../../lib/toast'

const icons = {
  info: <Info size={18} className="text-accent2" />,
  success: <CheckCircle2 size={18} className="text-good" />,
  xp: <Sparkles size={18} className="text-accent" />,
  achievement: <Award size={18} className="text-warn" />,
  level: <TrendingUp size={18} className="text-accent" />,
  error: <XCircle size={18} className="text-bad" />,
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([])
  useEffect(
    () =>
      onToast((t) => {
        setItems((prev) => [...prev.slice(-3), t])
        setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), t.duration ?? 4200)
      }),
    [],
  )
  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-[90] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className={`glass pointer-events-auto flex items-start gap-3 rounded-xl border p-3 shadow-xl ${t.kind === 'achievement' || t.kind === 'level' ? 'border-accent/40 glow' : 'border-line'}`}
          >
            <div className="mt-0.5">{icons[t.kind]}</div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t.title}</div>
              {t.body && <div className="text-xs text-muted">{t.body}</div>}
            </div>
            {t.action && (
              <button className="rounded-lg bg-accent px-2.5 py-1 text-xs font-semibold text-white" onClick={t.action.run}>
                {t.action.label}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
