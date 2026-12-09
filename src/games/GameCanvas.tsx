import { forwardRef, type HTMLAttributes } from 'react'

export const GameCanvas = forwardRef<HTMLCanvasElement, HTMLAttributes<HTMLCanvasElement>>(function GameCanvas({ className = '', ...rest }, ref) {
  return <canvas ref={ref} className={`game-surface block h-full w-full object-contain ${className}`} {...rest} />
})

export function TouchPad({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`game-surface flex shrink-0 items-center justify-center gap-3 p-3 ${className}`}>{children}</div>
}

export function PadButton({ onPress, onRelease, children, label, wide }: { onPress: () => void; onRelease?: () => void; children: React.ReactNode; label: string; wide?: boolean }) {
  return (
    <button
      aria-label={label}
      className={`grid h-14 ${wide ? 'w-28' : 'w-14'} touch-none select-none place-items-center rounded-2xl border border-line bg-card2/90 text-fg shadow-lg active:scale-95 active:bg-accent/40`}
      onPointerDown={(e) => {
        e.preventDefault()
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        onPress()
      }}
      onPointerUp={() => onRelease?.()}
      onPointerCancel={() => onRelease?.()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}
