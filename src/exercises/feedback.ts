import { t } from '../i18n'
import { equalizer } from '../audio/effects/eq'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 2, medium: 1, narrow: 0.5 }
const format = (frequency: number) => `${frequency} Hz`

export const feedbackEliminator: Module = {
  get name() { return t('Feedback Eliminator: rezonans nerede?') },
  get description() { return t('B sesindeki dar bantlı rezonansı bul ve hangi frekansı kesmen gerektiğini seç.') },
  category: 'frequency',
  unit: 'Hz',
  labels: {
    get wide() { return t('Kolay: 2 oktav fark') },
    get medium() { return t('Orta: 1 oktav fark') },
    get narrow() { return t('Zor: 1/2 oktav fark') },
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: f => f < 1000 ? t('alt orta bölge') : f < 4000 ? t('üst orta bölge') : t('tiz bölge'),
  question(level) {
    const ratio = 2 ** gaps[level]
    const low = 250 * (8000 / ratio / 250) ** Math.random()
    const options = [Math.round(low), Math.round(low * ratio)]
    const value = options[Math.floor(Math.random() * options.length)]
    const gain = level === 'wide' ? 15 : 12
    return {
      value,
      options,
      get prompt() { return t('B sesindeki rezonansı gidermek için hangi frekansı kesmelisin?') },
      get text() { return format(value) },
      apply: player => player.applyEffect(equalizer(value, gain, 8)),
    }
  },
}
