import { useEffect, useRef, type RefObject } from 'react'

export function useLatest<T>(value: T) {
  const ref = useRef(value)
  ref.current = value
  return ref
}

/**
 * requestAnimationFrame loop with delta time in seconds (clamped).
 * The loop is fully cancelled when `active` turns false or on unmount,
 * so no frames keep running after leaving or pausing a game.
 */
export function useRaf(cb: (dt: number, now: number) => void, active: boolean) {
  const cbRef = useLatest(cb)
  useEffect(() => {
    if (!active) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      cbRef.current(dt, now)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, cbRef])
}

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Space'])

/** Window keydown/keyup listeners that are removed on unmount. */
export function useKeys(onDown: (e: KeyboardEvent) => void, onUp?: (e: KeyboardEvent) => void) {
  const down = useLatest(onDown)
  const up = useLatest(onUp)
  useEffect(() => {
    const d = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (GAME_KEYS.has(e.key)) e.preventDefault()
      down.current(e)
    }
    const u = (e: KeyboardEvent) => up.current?.(e)
    window.addEventListener('keydown', d)
    window.addEventListener('keyup', u)
    return () => {
      window.removeEventListener('keydown', d)
      window.removeEventListener('keyup', u)
    }
  }, [down, up])
}

/** Set of currently held keys (lower-cased `key`). */
export function useHeldKeys() {
  const held = useRef(new Set<string>())
  useEffect(() => {
    const d = (e: KeyboardEvent) => held.current.add(e.key.toLowerCase())
    const u = (e: KeyboardEvent) => held.current.delete(e.key.toLowerCase())
    const clear = () => held.current.clear()
    window.addEventListener('keydown', d)
    window.addEventListener('keyup', u)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', d)
      window.removeEventListener('keyup', u)
      window.removeEventListener('blur', clear)
    }
  }, [])
  return held
}

export type Dir = 'up' | 'down' | 'left' | 'right'

export function keyToDir(key: string): Dir | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return 'up'
    case 'ArrowDown': case 's': case 'S': return 'down'
    case 'ArrowLeft': case 'a': case 'A': return 'left'
    case 'ArrowRight': case 'd': case 'D': return 'right'
  }
  return null
}

/** Swipe detection on an element using pointer events. */
export function useSwipe(ref: RefObject<HTMLElement | null>, onSwipe: (d: Dir) => void, minDist = 24) {
  const cb = useLatest(onSwipe)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let sx = 0
    let sy = 0
    let id: number | null = null
    const down = (e: PointerEvent) => {
      id = e.pointerId
      sx = e.clientX
      sy = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = null
      const dx = e.clientX - sx
      const dy = e.clientY - sy
      if (Math.max(Math.abs(dx), Math.abs(dy)) < minDist) return
      cb.current(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
    }
  }, [ref, cb, minDist])
}

/**
 * Prepares a canvas with a fixed logical resolution, scaled by devicePixelRatio
 * for sharp output. The element itself is laid out with object-fit: contain.
 */
export function useFixedCanvas(width: number, height: number) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null)
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(width * dpr)
    c.height = Math.round(height * dpr)
    const ctx = c.getContext('2d')
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctxRef.current = ctx
  }, [width, height])
  return { canvasRef, ctxRef }
}

/** Converts a pointer event to logical canvas coordinates (object-fit: contain aware). */
export function pointerToCanvas(e: { clientX: number; clientY: number }, canvas: HTMLCanvasElement, w: number, h: number) {
  const r = canvas.getBoundingClientRect()
  const scale = Math.min(r.width / w, r.height / h)
  const ox = r.left + (r.width - w * scale) / 2
  const oy = r.top + (r.height - h * scale) / 2
  return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale }
}
