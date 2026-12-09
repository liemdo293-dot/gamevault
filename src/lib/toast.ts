export type ToastKind = 'info' | 'success' | 'xp' | 'achievement' | 'level' | 'error'
export interface Toast {
  id: number
  kind: ToastKind
  title: string
  body?: string
  action?: { label: string; run: () => void }
  duration?: number
}

let id = 0
const listeners = new Set<(t: Toast) => void>()

export function toast(t: Omit<Toast, 'id'>) {
  const full = { ...t, id: ++id }
  listeners.forEach((l) => l(full))
  return full.id
}

export function onToast(l: (t: Toast) => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
