import { t } from '../i18n'
import { reverb } from '../audio/effects/reverb'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 1200, medium: 600, narrow: 200 }
const format = (milliseconds: number) => t("{0} sn", { '0': (milliseconds / 1000).toFixed(1) })

export const reverbWizard: Module = {
  get name() { return t('Reverb Wizard: kaç saniye?') },
  get description() { return t('B sesindeki reverb kuyruğunun RT60 süresini tahmin et.') },
  category: 'effects',
  pulsedNoise: true,
  pulseInterval: 3,
  unit: 'ms',
  labels: {
    get wide() { return t('Kolay: seçenekler 1,2 sn ayrı') },
    get medium() { return t('Orta: seçenekler 0,6 sn ayrı') },
    get narrow() { return t('Zor: seçenekler 0,2 sn ayrı') },
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: ms => ms < 800 ? t('kısa reverb') : ms < 1600 ? t('orta reverb') : t('uzun reverb'),
  question(level) {
    const gap = gaps[level]
    const low = 400 + 200 * Math.floor(Math.random() * ((2400 - 400 - gap) / 200 + 1))
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    return {
      value, options, get text() { return format(value) },
      get prompt() { return t('B sesindeki reverb süresi (RT60) ne kadar?') },
      apply: player => player.applyEffect(reverb(value)),
    }
  },
}
