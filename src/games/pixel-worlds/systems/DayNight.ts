// Day cycle: t in [0,1). 0 = dawn (06:00), 0.5 = dusk (18:00).
export function clockHours(t: number) {
  return (6 + t * 24) % 24
}

export function clockString(t: number) {
  const h = clockHours(t)
  const hh = Math.floor(h)
  const mm = Math.floor((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(Math.floor(mm / 10) * 10).padStart(2, '0')}`
}

/** 0 at deep night .. 1 at full day, with smooth sunrise and sunset. */
export function daylight(t: number): number {
  const h = clockHours(t)
  if (h >= 7 && h < 17.5) return 1
  if (h >= 17.5 && h < 20) return 1 - (h - 17.5) / 2.5
  if (h >= 20 || h < 4.5) return 0
  return (h - 4.5) / 2.5
}

export function isNight(t: number) {
  const h = clockHours(t)
  return h >= 19.5 || h < 5
}

/** warm tint strength during sunrise/sunset */
export function twilight(t: number): number {
  const h = clockHours(t)
  const d = Math.min(Math.abs(h - 18.5), Math.abs(h - 5.5))
  return Math.max(0, 1 - d / 1.6)
}

function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`
}

export function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  const c = (i: number) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')
  return `#${c(0)}${c(1)}${c(2)}`
}

export function skyColors(day: [string, string], t: number): [string, string] {
  const dl = daylight(t)
  const tw = twilight(t)
  let top = mixHex('#070a1f', day[0], dl)
  let bottom = mixHex('#141a3d', day[1], dl)
  if (tw > 0) {
    top = mixHex(top, '#4a3a8a', tw * 0.6)
    bottom = mixHex(bottom, '#ff9a6a', tw * 0.75)
  }
  return [top, bottom]
}
