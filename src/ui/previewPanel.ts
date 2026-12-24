import { knob } from './knob'
import { t, onLanguageChange } from '../i18n'

export class PreviewPanel<T extends Record<keyof T, number>> {
  private panel: HTMLElement
  private status: HTMLElement
  private confirm: HTMLButtonElement
  private controls: {
    key: keyof T
    input: HTMLInputElement | HTMLSelectElement
    read: () => number
    reset: (value: number) => void
  }[]
  private locked = true
  private statusKey = ''
  dirty = false

  constructor(prefix: string, controls: readonly { key: keyof T; name: string; values: readonly number[]; unit: string }[], answer: (settings: T) => void, useKnobs = false) {
    this.panel = document.getElementById(prefix + 'Panel')!
    this.status = document.getElementById(prefix + 'Status')!
    this.confirm = document.getElementById(prefix + 'Confirm') as HTMLButtonElement
    const fields = document.getElementById(prefix + 'Controls')!
    const change = () => {
      this.dirty = true
      this.message('Yeni ayarları duymak için B’yi dinle.')
      this.updateConfirm()
    }
    this.controls = controls.map(control => {
      const { key, values, unit } = control
      const id = prefix + '-' + String(key)
      if (useKnobs) {
        const dial = knob(id, () => control.name, values, unit, change)
        fields.append(dial.label)
        return { key, ...dial }
      }
      const label = document.createElement('label')
      const title = document.createElement('span')
      title.textContent = control.name
      onLanguageChange(() => { title.textContent = control.name })
      label.append(title)
      const select = document.createElement('select')
      select.id = id
      for (const value of values) select.add(new Option(value + unit, String(value)))
      label.append(select)
      fields.append(label)
      select.onchange = change
      return {
        key,
        input: select,
        read: () => Number(select.value),
        reset: value => { select.value = String(value) },
      }
    })
    this.confirm.onclick = () => answer(this.read())
    onLanguageChange(() => this.message(this.statusKey))
  }

  show(visible: boolean) { this.panel.hidden = !visible }

  reset(settings: T) {
    for (const { key, reset } of this.controls) reset(settings[key])
    this.markReady()
  }

  markReady() {
    this.dirty = false
    this.message('')
    this.updateConfirm()
  }

  message(text: string) {
    this.statusKey = text
    this.status.textContent = t(text)
    this.status.hidden = !text
  }

  lock(locked: boolean) {
    this.locked = locked
    for (const { input } of this.controls) input.disabled = locked
    this.updateConfirm()
  }

  read(): T {
    return Object.fromEntries(this.controls.map(({ key, read }) => [key, read()])) as T
  }

  private updateConfirm() { this.confirm.disabled = this.locked || this.dirty }
}
