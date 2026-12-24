import { t, onLanguageChange } from '../i18n'
import type { Point } from '../exercises/types'

export class PositionPad {
  private panel = document.getElementById('positionPanel')!
  private pad = document.getElementById('positionPad')!
  private guess = document.getElementById('positionGuess')!
  private truth = document.getElementById('positionTruth')!
  private tolerance = document.getElementById('positionTolerance')!
  private readout = document.getElementById('positionReadout')!
  private confirm = document.getElementById('positionConfirm') as HTMLButtonElement
  private value: Point = { x: 50, y: 50 }
  private format: (point: Point) => string = () => ''
  private locked = true

  constructor(answer: (point: Point) => void) {
    onLanguageChange(() => this.move(this.value))
    this.confirm.onclick = () => { if (!this.locked) answer({ ...this.value }) }
    this.pad.onpointerdown = event => {
      if (this.locked) return
      this.pad.setPointerCapture(event.pointerId)
      this.movePointer(event)
    }
    this.pad.onpointermove = event => {
      if (!this.locked && this.pad.hasPointerCapture(event.pointerId)) this.movePointer(event)
    }
    this.pad.onkeydown = event => {
      if (this.locked) return
      const { x, y } = this.value
      switch (event.key) {
        case 'ArrowLeft': this.move({ x: x - 5, y }); break
        case 'ArrowRight': this.move({ x: x + 5, y }); break
        case 'ArrowUp': this.move({ x, y: y + 5 }); break
        case 'ArrowDown': this.move({ x, y: y - 5 }); break
        case 'Enter': answer({ ...this.value }); break
        default: return
      }
      event.preventDefault()
    }
  }

  show(visible: boolean) { this.panel.hidden = !visible }
  focus() { this.pad.focus({ preventScroll: true }) }

  lock(locked: boolean) {
    this.locked = locked
    this.pad.setAttribute('aria-disabled', String(locked))
    this.confirm.disabled = locked
  }

  reset(radius: number, format: (point: Point) => string) {
    this.format = format
    this.truth.hidden = true
    delete this.pad.dataset.state
    this.tolerance.style.width = this.tolerance.style.height = `${radius * 2}%`
    this.move({ x: 50, y: 50 })
  }

  reveal(point: Point, correct: boolean) {
    this.lock(true)
    this.place(this.truth, point)
    this.truth.hidden = false
    this.pad.dataset.state = correct ? 'ok' : 'bad'
  }

  private movePointer(event: PointerEvent) {
    const bounds = this.pad.getBoundingClientRect()
    this.move({ x: 100 * (event.clientX - bounds.left) / bounds.width, y: 100 * (bounds.bottom - event.clientY) / bounds.height })
  }

  private move(point: Point) {
    const clamp = (v: number) => Math.round(Math.max(0, Math.min(100, v)))
    this.value = { x: clamp(point.x), y: clamp(point.y) }
    this.place(this.guess, this.value)
    this.place(this.tolerance, this.value)
    const text = this.format(this.value)
    this.readout.textContent = text
    this.pad.setAttribute('aria-label', t("Konum seçim alanı. {0}", { '0': text }))
  }

  private place(element: HTMLElement, point: Point) {
    element.style.left = `${point.x}%`
    element.style.top = `${100 - point.y}%`
  }
}
