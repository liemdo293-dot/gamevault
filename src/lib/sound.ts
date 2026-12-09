import { getSettings } from './settings'

// All sounds are synthesized with the Web Audio API: no audio files needed.
export type SoundName = 'click' | 'start' | 'score' | 'achievement' | 'gameover' | 'levelup' | 'hit' | 'move' | 'win' | 'error' | 'pop'

let ctx: AudioContext | null = null

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + start
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export function playSound(name: SoundName) {
  const s = getSettings()
  if (!s.sound || s.volume <= 0) return
  const v = 0.18 * s.volume
  switch (name) {
    case 'click':
      tone(660, 0, 0.05, 'triangle', v * 0.6)
      break
    case 'move':
      tone(320, 0, 0.04, 'square', v * 0.25)
      break
    case 'pop':
      tone(520, 0, 0.07, 'sine', v * 0.7, 880)
      break
    case 'hit':
      tone(220, 0, 0.06, 'square', v * 0.45)
      break
    case 'start':
      tone(440, 0, 0.09, 'triangle', v)
      tone(660, 0.09, 0.09, 'triangle', v)
      tone(880, 0.18, 0.14, 'triangle', v)
      break
    case 'score':
      tone(880, 0, 0.07, 'sine', v * 0.8, 1320)
      break
    case 'win':
      ;[523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.08, 0.16, 'triangle', v))
      break
    case 'achievement':
      ;[784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.2, 'sine', v))
      break
    case 'levelup':
      ;[392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', v))
      break
    case 'gameover':
      tone(392, 0, 0.18, 'sawtooth', v * 0.5, 196)
      tone(196, 0.18, 0.3, 'sawtooth', v * 0.5, 98)
      break
    case 'error':
      tone(180, 0, 0.12, 'square', v * 0.4)
      break
  }
}
