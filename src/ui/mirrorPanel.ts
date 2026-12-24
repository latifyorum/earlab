import type { EqSettings } from '../audio/effects/eq'
import { frequencyFor } from '../exercises/mirror'
import type { MirrorQuestion } from '../exercises/types'

export class MirrorPanel {
  private panel = document.getElementById('mirrorPanel')!
  private frequency = document.getElementById('mirrorFrequency') as HTMLInputElement
  private gain = document.getElementById('mirrorGain') as HTMLInputElement
  private q = document.getElementById('mirrorQ') as HTMLInputElement
  private confirm = document.getElementById('mirrorConfirm') as HTMLButtonElement
  private question?: MirrorQuestion

  constructor(answer: (settings: EqSettings) => void) {
    for (const input of [this.frequency, this.gain, this.q]) {
      input.oninput = () => this.question?.adjust(this.read())
    }
    this.confirm.onclick = () => answer(this.read())
  }

  show(visible: boolean) { this.panel.hidden = !visible }

  lock(locked: boolean) {
    for (const input of [this.frequency, this.gain, this.q, this.confirm]) input.disabled = locked
  }

  reset(question: MirrorQuestion) {
    this.question = question
    const { frequency, gain, q } = question.initial
    this.frequency.valueAsNumber = Math.round(100 * Math.log(frequency / 63) / Math.log(12500 / 63))
    this.gain.valueAsNumber = gain
    this.q.valueAsNumber = q
    this.read()
  }

  private read(): EqSettings {
    const frequency = frequencyFor(this.frequency.valueAsNumber)
    const gain = this.gain.valueAsNumber
    const q = this.q.valueAsNumber
    for (const [input, label] of [[this.frequency, `${frequency} Hz`], [this.gain, `${gain} dB`], [this.q, String(q)]] as const) {
      document.getElementById(input.id + 'Value')!.textContent = label
      input.setAttribute('aria-valuetext', label)
    }
    return { frequency, gain, q }
  }
}
