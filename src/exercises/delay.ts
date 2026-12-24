import { t } from '../i18n'
import { delay } from '../audio/effects/delay'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 300, medium: 150, narrow: 50 }
const format = (ms: number) => `${ms} ms`

export const delayControl: Module = {
  get name() { return t('Delay Control: kaç ms?') },
  get description() { return t('B’de ilk ses ile yankısı arasındaki süreyi seç.') },
  category: 'effects',
  pulsedNoise: true,
  unit: 'ms',
  labels: {
    get wide() { return t('Kolay: seçenekler 300 ms ayrı') },
    get medium() { return t('Orta: seçenekler 150 ms ayrı') },
    get narrow() { return t('Zor: seçenekler 50 ms ayrı') },
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: ms => ms < 250 ? t('kısa gecikmeler') : ms < 450 ? t('orta gecikmeler') : t('uzun gecikmeler'),
  question(level) {
    const gap = gaps[level]
    const count = (600 - 100 - gap) / 50 + 1
    const low = 100 + 50 * Math.floor(Math.random() * count)
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    return { value, options, get text() { return format(value) }, apply: player => player.applyEffect(delay(value)) }
  },
}
