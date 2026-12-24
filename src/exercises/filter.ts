import { spectralFilter, type FilterType } from '../audio/effects/filter'
import type { Level, Module } from './types'

const filters: { type: FilterType; name: string }[] = [
  { type: 'lowpass', name: 'Low-pass' },
  { type: 'highpass', name: 'High-pass' },
  { type: 'bandpass', name: 'Band-pass' },
  { type: 'notch', name: 'Notch' },
  { type: 'lowshelf', name: 'Low-shelf' },
  { type: 'highshelf', name: 'High-shelf' },
]

const optionCount: Record<Level, number> = { wide: 2, medium: 4, narrow: 6 }
const frequencies = [500, 750, 1000, 1500, 2000]
const format = (value: number) => filters[value].name

export const filterExpert: Module = {
  name: 'Filter Expert: hangi filtre?',
  description: 'B sesine uygulanan filtre türünü kulaktan tanı.',
  category: 'frequency',
  unit: '',
  labels: {
    wide: 'Kolay: low-pass / high-pass',
    medium: 'Orta: 4 filtre türü',
    narrow: 'Zor: 6 filtre türü',
  },
  format,
  distance: (a, b) => a === b ? 0 : 1,
  region: format,
  question(level) {
    const options = Array.from({ length: optionCount[level] }, (_, i) => i)
    const value = options[Math.floor(Math.random() * options.length)]
    const frequency = frequencies[Math.floor(Math.random() * frequencies.length)]
    const { type } = filters[value]
    const shelf = type === 'lowshelf' || type === 'highshelf'
    return {
      value,
      options,
      prompt: 'B sesinde hangi filtre kullanıldı?',
      text: `${format(value)} · ${frequency} Hz${shelf ? ' · −12 dB' : ''}`,
      apply: player => player.applyEffect(spectralFilter(type, frequency)),
    }
  },
}
