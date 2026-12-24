import { t } from '../i18n'
import { compressor, type CompressorSettings } from '../audio/effects/compressor'
import type { Level, Module } from './types'

const pairs: Record<Level, number[][]> = {
  wide: [[1.5, 8], [2, 12]],
  medium: [[2, 6], [3, 8]],
  narrow: [[2, 4], [4, 6], [6, 8]],
}
const format = (ratio: number) => `${ratio}:1`

export const drCompressor: Module = {
  get name() { return t('Dr. Compressor: hangi ratio?') },
  get description() { return t('B sesindeki dinamik sıkıştırmanın oranını tahmin et.') },
  category: 'effects',
  dynamicNoise: true,
  unit: '',
  labels: {
    get wide() { return t('Kolay: hafif / yoğun kompresyon') },
    get medium() { return t('Orta: orta / yoğun kompresyon') },
    get narrow() { return t('Zor: birbirine yakın ratio') },
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: ratio => ratio <= 2 ? t('hafif') : ratio <= 6 ? t('orta') : t('yoğun'),
  question(level) {
    const options = pairs[level][Math.floor(Math.random() * pairs[level].length)]
    const value = options[Math.floor(Math.random() * options.length)]
    return {
      value, options, get text() { return format(value) },
      get prompt() { return t('B sesinde hangi kompresyon oranı (ratio) kullanıldı?') },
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
    get name() { return 'Dr. Compressor: ' + config.name },
    get description() { return config.description },
    category: 'effects',
    dynamicNoise: true,
    unit: '',
    labels: {
      get wide() { return t('Kolay: uzak değerler') },
      get medium() { return t('Orta: orta fark') },
      get narrow() { return t('Zor: yakın değerler') },
    },
    format: config.format,
    distance: (a, b) => Math.abs(a - b),
    region: config.format,
    question(level) {
      const options = config.pairs[level][Math.floor(Math.random() * config.pairs[level].length)]
      const value = options[Math.floor(Math.random() * options.length)]
      const settings = { ...config.fixed, [config.parameter]: value }
      return {
        value, options, get text() { return config.format(value) },
        get prompt() { return config.prompt },
        apply: player => player.applyEffect(compressor(settings)),
      }
    },
  }
}

export const compressorThreshold = parameterTraining({
  parameter: 'thresholdDb',
  get name() { return t('hangi threshold?') },
  get description() { return t('Kompresyonun başladığı seviyeyi tahmin et.') },
  get prompt() { return t('B sesinde threshold kaynak peak seviyesinin kaç dB altında?') },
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
  get name() { return t('hangi attack?') },
  get description() { return t('Kompresörün transientlere ne kadar hızlı tepki verdiğini tahmin et.') },
  get prompt() { return t('B sesinde hangi attack süresi kullanıldı?') },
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
  get name() { return t('hangi release?') },
  get description() { return t('Kompresörün sinyal azaldıktan sonra ne kadar hızlı toparlandığını tahmin et.') },
  get prompt() { return t('B sesinde hangi release süresi kullanıldı?') },
  pairs: {
    wide: [[20, 400], [40, 600]],
    medium: [[40, 160], [80, 320]],
    narrow: [[40, 80], [80, 160], [160, 320]],
  },
  fixed: { thresholdDb: -24, ratio: 8, attackMs: 2, releaseMs: 100 },
  format: value => `${value} ms`,
})
