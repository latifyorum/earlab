import { t } from '../i18n'
import { equalizer } from '../audio/effects/eq'
import { sign } from './random'
import type { Level, Module } from './types'

interface EqConfig {
  name: string
  description: string
  target: [number, number]
  scale: [number, number]
  ticks: number[]
  direction: 'boost' | 'cut' | 'both'
  gain: Record<Level, number>
  q: number
  tolerance: Record<Level, number>
  labels: Module['labels']
  region: Module['region']
  timed?: number
}

const hz = (f: number) => (f >= 1000 ? `${+(f / 1000).toFixed(1)} kHz` : `${Math.round(f)} Hz`)

function createEqExercise(config: EqConfig): Module {
  const [min, max] = config.scale
  const [low, high] = config.target
  const span = Math.log2(max / min)

  return {
    get name() { return config.name },
    get description() { return config.description },
    category: 'frequency',
    timed: config.timed,
    get unit() { return t('oktav') },
    scale: {
      min, max, span,
      step: 0.01,
      tol: config.tolerance,
      ticks: config.ticks,
      toPos: f => Math.log2(f / min) / span,
      toValue: p => min * 2 ** (p * span),
      tick: f => (f >= 1000 ? `${f / 1000}k` : String(f)),
    },
    labels: config.labels,
    format: hz,
    distance: (a, b) => Math.abs(Math.log2(a / b)),
    region: config.region,
    question(level) {
      const direction = config.direction === 'both' ? sign() : config.direction === 'boost' ? 1 : -1
      const freq = Math.round(low * (high / low) ** Math.random())
      const gain = direction * config.gain[level]
      return {
        value: freq,
        get text() { return `${hz(freq)} ${gain > 0 ? 'boost' : 'cut'}` },
        eqSettings: { frequency: freq, gain, q: config.q },
        apply: player => player.applyEffect(equalizer(freq, gain, config.q)),
      }
    },
  }
}

const standard: EqConfig = {
  get name() { return t('EQ: hangi frekans?') },
  get description() { return t('Yükseltilen veya azaltılan frekansı bul.') },
  target: [63, 12500],
  scale: [40, 20000],
  ticks: [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  direction: 'both',
  gain: { wide: 12, medium: 9, narrow: 9 },
  q: 1.4,
  tolerance: { wide: 1, medium: 1 / 2, narrow: 1 / 3 },
  labels: { get wide() { return t('Geniş aralık, ±1 oktav') }, get medium() { return t('Orta aralık, ±1/2 oktav') }, get narrow() { return t('Dar aralık, ±1/3 oktav') } },
  region: f => t("{0} bölgesi", { '0': f < 250 ? t('bas') : f < 1000 ? t('alt orta') : f < 4000 ? t('üst orta') : t('tiz') }),
}

export const eq = createEqExercise(standard)

export const sprint = createEqExercise({
  ...standard,
  get name() { return t('EQ sprint: 60 saniye') },
  get description() { return t('60 saniyede yükseltilen frekansları bul.') },
  timed: 60,
  direction: 'boost',
})

export const bassDetective = createEqExercise({
  ...standard,
  name: 'Bass Detective: 30–250 Hz',
  get description() { return t('Bas bölgesinde yükseltilen veya azaltılan frekansı bul.') },
  target: [30, 250],
  scale: [20, 400],
  ticks: [25, 40, 63, 100, 160, 250, 315],
  region: f => f < 60 ? '30–59 Hz' : f < 120 ? '60–119 Hz' : '120–250 Hz',
})

export const kitCut = createEqExercise({
  ...standard,
  get name() { return t('Kit Cut: davulda hangi frekans azaltıldı?') },
  get description() { return t('Yüklediğin davul kaydında EQ ile azaltılan frekansı bul.') },
  direction: 'cut',
})

const knightGap: Record<Level, number> = { wide: 2, medium: 1, narrow: 0.5 }
const sourceName = (index: number) => index === 0 ? 'A' : 'B'

export const eqKnight: Module = {
  get name() { return t('EQ Knight: hangi ses eşleşiyor?') },
  get description() { return t('Hedef EQ ayarını dinlediğin iki sesten biriyle eşleştir.') },
  category: 'frequency',
  get listenLabels(): [string, string] { return [t('A’yı dinle'), t('B’yi dinle')] },
  labels: {
    get wide() { return t('Kolay: 2 oktav fark') },
    get medium() { return t('Orta: 1 oktav fark') },
    get narrow() { return t('Zor: 1/2 oktav fark') },
  },
  unit: '',
  format: sourceName,
  distance: (a, b) => Math.abs(a - b),
  region: sourceName,
  question(level) {
    const [min, max] = standard.target
    const ratio = 2 ** knightGap[level]
    const low = min * (max / ratio / min) ** Math.random()
    const frequencies = [Math.round(low), Math.round(low * ratio)]
    if (sign() < 0) frequencies.reverse()
    const value = Math.floor(Math.random() * 2)
    const target = frequencies[value]
    const gain = sign() * standard.gain[level]
    const setting = `${target} Hz · ${gain > 0 ? '+' : ''}${gain} dB · Q ${standard.q}`
    const [a, b] = frequencies.map(f => equalizer(f, gain, standard.q))
    return {
      value,
      options: [0, 1],
      get prompt() { return t("Hangi ses bu ayarla eşleşiyor? {0}", { '0': setting }) },
      get text() { return t("{0} ({1}). Diğer ses: {2} Hz", { '0': sourceName(value), '1': setting, '2': frequencies[1 - value] }) },
      get region() { return standard.region(target) },
      apply: player => player.applyEffect({ ...b, dry: a.wet }),
    }
  },
}
