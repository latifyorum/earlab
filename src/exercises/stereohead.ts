import { stereoPair } from '../audio/effects/pan'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 80, medium: 40, narrow: 20 }
const format = (distance: number) => `${distance} birim`

export const stereohead: Module = {
  name: 'Stereohead: stereo açıklık ne kadar?',
  description: 'İki sesin panorama konumları arasındaki mesafeyi tahmin et.',
  category: 'spatial',
  twoSources: true,
  listenLabels: ['A: iki ses merkezde', 'B: stereo açıklık'],
  unit: 'birim',
  labels: {
    wide: 'Kolay: seçenekler 80 birim ayrı',
    medium: 'Orta: seçenekler 40 birim ayrı',
    narrow: 'Zor: seçenekler 20 birim ayrı',
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: value => value < 60 ? 'dar açıklık' : value < 120 ? 'orta açıklık' : 'geniş açıklık',
  question(level) {
    const gap = gaps[level]
    const low = 20 + 10 * Math.floor(Math.random() * ((180 - 20 - gap) / 10 + 1))
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    const pan = value / 200
    return {
      value, options, text: `${format(value)} (L ${value / 2} / R ${value / 2})`,
      prompt: 'B sesindeki iki kaynağın panorama konumları arasında kaç birim var?',
      apply: player => player.applyEffect(stereoPair(-pan, pan)),
    }
  },
}
