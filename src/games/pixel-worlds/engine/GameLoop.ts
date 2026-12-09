/** Fixed-timestep update with interpolated rendering, driven by requestAnimationFrame. */
export class GameLoop {
  private raf = 0
  private last = 0
  private acc = 0
  running = false
  readonly step = 1 / 60

  constructor(
    private update: (dt: number) => void,
    private render: (alpha: number, frameDt: number) => void,
  ) {}

  start() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    const tick = (now: number) => {
      if (!this.running) return
      const frame = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.acc += frame
      let steps = 0
      while (this.acc >= this.step && steps < 5) {
        this.update(this.step)
        this.acc -= this.step
        steps++
      }
      if (steps === 5) this.acc = 0
      this.render(this.acc / this.step, frame)
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }
}
