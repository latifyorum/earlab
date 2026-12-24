import { reverb } from '../audio/effects/reverb'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 1200, medium: 600, narrow: 200 }
const format = (milliseconds: number) => `${(milliseconds / 1000).toFixed(1)} sn`

export const reverbWizard: Module = {
  name: 'Reverb Wizard: kaç saniye?',
  description: 'B sesindeki reverb kuyruğunun RT60 süresini tahmin et.',
  category: 'effects',
  pulsedNoise: true,
  pulseInterval: 3,
  unit: 'ms',
  labels: {
    wide: 'Kolay: seçenekler 1,2 sn ayrı',
    medium: 'Orta: seçenekler 0,6 sn ayrı',
    narrow: 'Zor: seçenekler 0,2 sn ayrı',
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: ms => ms < 800 ? 'kısa reverb' : ms < 1600 ? 'orta reverb' : 'uzun reverb',
  question(level) {
    const gap = gaps[level]
    const low = 400 + 200 * Math.floor(Math.random() * ((2400 - 400 - gap) / 200 + 1))
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    return {
      value, options, text: format(value),
      prompt: 'B sesindeki reverb süresi (RT60) ne kadar?',
      apply: player => player.applyEffect(reverb(value)),
    }
  },
}
