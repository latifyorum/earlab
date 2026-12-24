import { compressor, type CompressorSettings } from '../audio/effects/compressor'
import type { Level, Module } from './types'

const pairs: Record<Level, number[][]> = {
  wide: [[1.5, 8], [2, 12]],
  medium: [[2, 6], [3, 8]],
  narrow: [[2, 4], [4, 6], [6, 8]],
}
const format = (ratio: number) => `${ratio}:1`

export const drCompressor: Module = {
  name: 'Dr. Compressor: hangi ratio?',
  description: 'B sesindeki dinamik sıkıştırmanın oranını tahmin et.',
  category: 'effects',
  dynamicNoise: true,
  unit: '',
  labels: {
    wide: 'Kolay: hafif / yoğun kompresyon',
    medium: 'Orta: orta / yoğun kompresyon',
    narrow: 'Zor: birbirine yakın ratio',
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: ratio => ratio <= 2 ? 'hafif' : ratio <= 6 ? 'orta' : 'yoğun',
  question(level) {
    const options = pairs[level][Math.floor(Math.random() * pairs[level].length)]
    const value = options[Math.floor(Math.random() * options.length)]
    return {
      value, options, text: format(value),
      prompt: 'B sesinde hangi kompresyon oranı (ratio) kullanıldı?',
      apply: player => player.applyEffect(compressor({
        thresholdDb: -18, ratio: value, attackMs: 5, releaseMs: 100,
      })),
    }
  },
}

interface ParameterTraining {
  parameter: keyof CompressorSettings
  name: string
  description: string
  prompt: string
  pairs: Record<Level, number[][]>
  fixed: CompressorSettings
  format: (value: number) => string
}

function parameterTraining(config: ParameterTraining): Module {
  return {
    name: 'Dr. Compressor: ' + config.name,
    description: config.description,
    category: 'effects',
    dynamicNoise: true,
    unit: '',
    labels: {
      wide: 'Kolay: uzak değerler',
      medium: 'Orta: orta fark',
      narrow: 'Zor: yakın değerler',
    },
    format: config.format,
    distance: (a, b) => Math.abs(a - b),
    region: config.format,
    question(level) {
      const options = config.pairs[level][Math.floor(Math.random() * config.pairs[level].length)]
      const value = options[Math.floor(Math.random() * options.length)]
      const settings = { ...config.fixed, [config.parameter]: value }
      return {
        value, options, text: config.format(value),
        prompt: config.prompt,
        apply: player => player.applyEffect(compressor(settings)),
      }
    },
  }
}

export const compressorThreshold = parameterTraining({
  parameter: 'thresholdDb',
  name: 'hangi threshold?',
  description: 'Kompresyonun başladığı seviyeyi tahmin et.',
  prompt: 'B sesinde threshold kaynak peak seviyesinin kaç dB altında?',
  pairs: {
    wide: [[-30, -6], [-36, -12]],
    medium: [[-24, -12], [-30, -18]],
    narrow: [[-18, -12], [-24, -18], [-30, -24]],
  },
  fixed: { thresholdDb: -18, ratio: 6, attackMs: 5, releaseMs: 100 },
  format: value => `${value} dB`,
})

export const compressorAttack = parameterTraining({
  parameter: 'attackMs',
  name: 'hangi attack?',
  description: 'Kompresörün transientlere ne kadar hızlı tepki verdiğini tahmin et.',
  prompt: 'B sesinde hangi attack süresi kullanıldı?',
  pairs: {
    wide: [[1, 60], [2, 80]],
    medium: [[2, 20], [5, 40]],
    narrow: [[2, 5], [5, 10], [10, 20]],
  },
  fixed: { thresholdDb: -24, ratio: 8, attackMs: 5, releaseMs: 100 },
  format: value => `${value} ms`,
})

export const compressorRelease = parameterTraining({
  parameter: 'releaseMs',
  name: 'hangi release?',
  description: 'Kompresörün sinyal azaldıktan sonra ne kadar hızlı toparlandığını tahmin et.',
  prompt: 'B sesinde hangi release süresi kullanıldı?',
  pairs: {
    wide: [[20, 400], [40, 600]],
    medium: [[40, 160], [80, 320]],
    narrow: [[40, 80], [80, 160], [160, 320]],
  },
  fixed: { thresholdDb: -24, ratio: 8, attackMs: 2, releaseMs: 100 },
  format: value => `${value} ms`,
})
