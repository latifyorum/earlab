import { levelChange } from '../audio/effects/level'
import { sign } from './random'
import type { Level, Module } from './types'

const dB = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`

const GAP: Record<Level, number> = { wide: 6, medium: 3, narrow: 1.5 } // seçenekler arası dB

export const level: Module = {
  name: 'Level: kaç dB fark?',
  description: 'A ve B arasındaki seviye farkını seç.',
  category: 'level',
  unit: 'dB',
  labels: { wide: 'Kolay: seçenekler 6 dB ayrı', medium: 'Orta: 3 dB ayrı', narrow: 'Zor: 1.5 dB ayrı' },
  format: dB,
  distance: (a, b) => Math.abs(a - b),
  region: v => `${Math.abs(v) < 4 ? 'küçük' : Math.abs(v) < 8 ? 'orta' : 'büyük'} farklar`,
  question: lv => {
    const gap = GAP[lv]
    const low = 1 + Math.floor(Math.random() * ((11 - gap) * 2 + 1)) / 2
    const s = sign()
    const options = [s * low, s * (low + gap)].sort((a, b) => a - b)
    const value = options[Math.floor(Math.random() * 2)]
    return { value, options, text: dB(value), apply: p => p.applyEffect(levelChange(value)) }
  },
}
