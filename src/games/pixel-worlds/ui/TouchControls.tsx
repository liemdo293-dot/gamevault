import { ArrowUp, Hand, Pickaxe, Plus, Swords } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import type { Input } from '../engine/Input'

function ActionButton({ label, size, onDown, onUp, children, tone = 'default' }: { label: string; size: number; onDown: () => void; onUp?: () => void; children: ReactNode; tone?: 'default' | 'accent' }) {
  const [pressed, setPressed] = useState(false)
  return (
    <button
      aria-label={label}
      className={`grid touch-none select-none place-items-center rounded-full border-[3px] text-white shadow-[0_4px_0_rgba(0,0,0,.35)] transition-transform ${pressed ? 'translate-y-[2px] scale-95' : ''} ${tone === 'accent' ? 'border-white/70 bg-white/25' : 'border-white/45 bg-black/35'} backdrop-blur-sm`}
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        setPressed(true)
        onDown()
      }}
      onPointerUp={() => {
        setPressed(false)
        onUp?.()
      }}
      onPointerCancel={() => {
        setPressed(false)
        onUp?.()
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

/**
 * Multi-touch controls: every control tracks its own pointer via pointer capture,
 * so walking, jumping and mining work simultaneously.
 */
export function TouchControls({ input, scale, leftHanded }: { input: Input; scale: number; leftHanded: boolean }) {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const pid = useRef<number | null>(null)
  const R = 62 * scale

  const updateStick = (clientX: number, clientY: number) => {
    const r = base.current!.getBoundingClientRect()
    let dx = clientX - (r.left + r.width / 2)
    let dy = clientY - (r.top + r.height / 2)
    const d = Math.hypot(dx, dy)
    if (d > R) {
      dx = (dx / d) * R
      dy = (dy / d) * R
    }
    setKnob({ x: dx, y: dy })
    input.stickX = dx / R
    input.stickY = dy / R
    input.sync()
  }
  const release = () => {
    pid.current = null
    setKnob({ x: 0, y: 0 })
    input.stickX = 0
    input.stickY = 0
    input.sync()
  }

  const btn = 74 * scale
  const small = 60 * scale
  const stick = (
    <div
      ref={base}
      className="relative touch-none select-none rounded-full border-[3px] border-white/35 bg-black/25 backdrop-blur-sm"
      style={{ width: R * 2 + 20, height: R * 2 + 20 }}
      onPointerDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        pid.current = e.pointerId
        updateStick(e.clientX, e.clientY)
      }}
      onPointerMove={(e) => pid.current === e.pointerId && updateStick(e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
      aria-label="Joystick"
      role="slider"
      aria-valuenow={Math.round(knob.x)}
    >
      <div
        className="absolute left-1/2 top-1/2 rounded-full border-[3px] border-white/60 bg-white/30 shadow-lg"
        style={{ width: R * 0.95, height: R * 0.95, transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  )

  const actions = (
    <div className="relative" style={{ width: btn * 2.6, height: btn * 2.3 }}>
      <div className="absolute" style={{ right: 0, bottom: btn * 0.15 }}>
        <ActionButton label="Springen" size={btn} tone="accent" onDown={() => input.pressJump()} onUp={() => input.releaseJump()}>
          <ArrowUp size={btn * 0.45} strokeWidth={3} />
        </ActionButton>
      </div>
      <div className="absolute" style={{ right: btn * 1.15, bottom: 0 }}>
        <ActionButton label="Abbauen" size={btn} onDown={() => (input.mineHeld = true)} onUp={() => (input.mineHeld = false)}>
          <Pickaxe size={btn * 0.42} />
        </ActionButton>
      </div>
      <div className="absolute" style={{ right: btn * 0.95, bottom: btn * 1.15 }}>
        <ActionButton label="Angreifen" size={small} onDown={() => {
          input.pressAttack()
          input.attackHeld = true
        }} onUp={() => (input.attackHeld = false)}>
          <Swords size={small * 0.45} />
        </ActionButton>
      </div>
      <div className="absolute" style={{ right: btn * 0.1, bottom: btn * 1.3 }}>
        <ActionButton label="Platzieren / Benutzen" size={small} onDown={() => input.pressPlace()}>
          <Plus size={small * 0.5} strokeWidth={3} />
        </ActionButton>
      </div>
      <div className="absolute" style={{ right: btn * 2.05, bottom: btn * 1.1 }}>
        <ActionButton label="Interagieren" size={small * 0.85} onDown={() => input.pressInteract()}>
          <Hand size={small * 0.4} />
        </ActionButton>
      </div>
    </div>
  )

  return (
    <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-6 pb-5 ${leftHanded ? 'flex-row-reverse' : ''}`}>
      <div className="pointer-events-auto">{stick}</div>
      <div className="pointer-events-auto">{actions}</div>
    </div>
  )
}
