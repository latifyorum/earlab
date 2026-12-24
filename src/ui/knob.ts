import { onLanguageChange } from '../i18n'

export function knob(id: string, name: () => string, values: readonly number[], unit: string, change: () => void) {
  const label = document.createElement('label')
  label.className = 'knob-control'
  const title = document.createElement('span')
  title.textContent = name()
  const dial = document.createElement('span')
  dial.className = 'knob-dial'
  const output = document.createElement('output')
  output.htmlFor.add(id)
  const input = document.createElement('input')
  input.id = id
  input.type = 'range'
  input.min = '0'
  input.max = String(values.length - 1)
  input.step = '1'
  input.setAttribute('aria-label', name())
  onLanguageChange(() => {
    title.textContent = name()
    input.setAttribute('aria-label', name())
  })
  dial.append(input)
  label.append(title, dial, output)

  const read = () => values[input.valueAsNumber]
  function render() {
    const angle = -135 + (270 * input.valueAsNumber) / (values.length - 1)
    dial.style.setProperty('--knob-angle', `${angle}deg`)
    output.textContent = read() + unit
    input.setAttribute('aria-valuetext', output.textContent)
  }
  input.oninput = () => {
    render()
    change()
  }

  let drag: { id: number; x: number; y: number; index: number } | undefined
  input.onpointerdown = event => {
    if (event.button !== 0 || input.disabled || drag) return
    event.preventDefault()
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, index: input.valueAsNumber }
  }
  input.onpointermove = event => {
    if (drag?.id !== event.pointerId || input.disabled) return
    const delta = (event.clientX - drag.x) + (drag.y - event.clientY)
    const index = Math.max(0, Math.min(values.length - 1, drag.index + Math.round(delta / 15)))
    if (index === input.valueAsNumber) return
    input.valueAsNumber = index
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  input.onlostpointercapture = () => { drag = undefined }

  return {
    label, input, read,
    reset(value: number) {
      input.valueAsNumber = Math.max(0, values.indexOf(value))
      render()
    },
  }
}
