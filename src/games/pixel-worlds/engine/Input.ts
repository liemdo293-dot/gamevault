/**
 * Unified input state. Touch controls (primary) and keyboard/mouse (fallback)
 * write into the same fields, the game reads them once per tick.
 */
export class Input {
  moveX = 0
  moveY = 0
  jumpHeld = false
  runHeld = false
  mineHeld = false
  attackHeld = false
  private jumpEdge = false
  private placeEdge = false
  private interactEdge = false
  private attackEdge = false
  private keys = new Set<string>()
  /** joystick values written by touch controls */
  stickX = 0
  stickY = 0
  touchRun = false

  pressJump() {
    this.jumpEdge = true
    this.jumpHeld = true
  }
  releaseJump() {
    this.jumpHeld = false
  }
  pressPlace() {
    this.placeEdge = true
  }
  pressInteract() {
    this.interactEdge = true
  }
  pressAttack() {
    this.attackEdge = true
  }

  consumeJump() {
    const v = this.jumpEdge
    this.jumpEdge = false
    return v
  }
  consumePlace() {
    const v = this.placeEdge
    this.placeEdge = false
    return v
  }
  consumeInteract() {
    const v = this.interactEdge
    this.interactEdge = false
    return v
  }
  consumeAttack() {
    const v = this.attackEdge
    this.attackEdge = false
    return v
  }

  keyDown(k: string) {
    const key = k.toLowerCase()
    if (key === ' ' && !this.keys.has(' ')) this.pressJump()
    this.keys.add(key)
    this.sync()
  }
  keyUp(k: string) {
    const key = k.toLowerCase()
    this.keys.delete(key)
    if (key === ' ') this.releaseJump()
    this.sync()
  }
  clearKeys() {
    this.keys.clear()
    this.jumpHeld = false
    this.mineHeld = false
    this.attackHeld = false
    this.stickX = 0
    this.stickY = 0
    this.sync()
  }

  sync() {
    const k = this.keys
    const kx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0)
    const ky = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0)
    this.moveX = Math.abs(this.stickX) > 0.18 ? this.stickX : kx
    this.moveY = Math.abs(this.stickY) > 0.25 ? this.stickY : ky
    this.runHeld = k.has('shift') || this.touchRun || Math.abs(this.stickX) > 0.92
  }
}
