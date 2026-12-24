import { delay } from '../audio/effects/delay'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 300, medium: 150, narrow: 50 }
const format = (ms: number) => `${ms} ms`

export const delayControl: Module = {
  name: 'Delay Control: kaç ms?',
  description: 'B’de ilk ses ile yankısı arasındaki süreyi seç.',
  category: 'effects',
  pulsedNoise: true,
  unit: 'ms',
  labels: {
    wide: 'Kolay: seçenekler 300 ms ayrı',
    medium: 'Orta: seçenekler 150 ms ayrı',
    narrow: 'Zor: seçenekler 50 ms ayrı',
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: ms => ms < 250 ? 'kısa gecikmeler' : ms < 450 ? 'orta gecikmeler' : 'uzun gecikmeler',
  question(level) {
    const gap = gaps[level]
    const count = (600 - 100 - gap) / 50 + 1
    const low = 100 + 50 * Math.floor(Math.random() * count)
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    return { value, options, text: format(value), apply: player => player.applyEffect(delay(value)) }
  },
}
