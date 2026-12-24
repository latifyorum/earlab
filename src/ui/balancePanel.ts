import { t, onLanguageChange } from '../i18n'
import { MIN_FADER, MAX_FADER, formatDb } from '../exercises/balance'
import type { BalanceQuestion } from '../exercises/types'

export class BalancePanel {
  private panel = document.getElementById('balancePanel')!
  private faders = document.getElementById('stemFaders')!
  private confirm = document.getElementById('balanceConfirm') as HTMLButtonElement
  private sliders: HTMLInputElement[] = []
  private reference = () => {}

  constructor(answer: (levels: number[]) => void) {
    this.confirm.onclick = () => answer(this.levels())
    onLanguageChange(() => this.reference())
  }

  show(visible: boolean) { this.panel.hidden = !visible }

  lock(locked: boolean) {
    for (const slider of this.sliders) slider.disabled = locked
    this.confirm.disabled = locked
  }

  reset(question: BalanceQuestion) {
    this.sliders = []
    this.faders.replaceChildren(...question.stemNames.map((name, index) => {
      const reference = index === 0
      const label = document.createElement('label')
      label.className = 'channel-strip'
      const title = document.createElement('span')
      title.className = 'channel-name'
      title.textContent = name
      title.title = name
      const slider = document.createElement('input')
      slider.type = 'range'
      slider.className = 'vertical-fader'
      slider.min = String(MIN_FADER)
      slider.max = String(MAX_FADER)
      slider.step = '0.5'
      slider.value = '0'
      slider.disabled = reference
      slider.setAttribute('aria-label', reference ? t("{0}, referans", { '0': name }) : name)
      slider.setAttribute('aria-orientation', 'vertical')
      slider.setAttribute('aria-valuetext', '0 dB')
      const value = document.createElement('output')
      value.textContent = reference ? t('Referans · 0 dB') : '0 dB'
      if (reference) {
        value.dataset.i18n = 'Referans · 0 dB'
        this.reference = () => slider.setAttribute('aria-label', t('{0}, referans', { '0': name }))
      }
      if (!reference) {
        slider.oninput = () => {
          value.textContent = formatDb(slider.valueAsNumber)
          slider.setAttribute('aria-valuetext', value.textContent)
          question.adjustMix(this.levels())
        }
        this.sliders.push(slider)
      }
      label.append(title, slider, value)
      return label
    }))
  }

  private levels() { return [0, ...this.sliders.map(slider => slider.valueAsNumber)] }
}
