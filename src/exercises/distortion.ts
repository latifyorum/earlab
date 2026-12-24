import { t } from '../i18n'
import { distortion } from '../audio/effects/distortion'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 24, medium: 12, narrow: 6 }
const format = (drive: number) => '+' + drive + ' dB drive'

export const distortedReality: Module = {
  get name() { return t('Distorted Reality: kaç dB drive?') },
  get description() { return t('A ve B seslerini karşılaştırıp B’ye uygulanan drive miktarını seç.') },
  category: 'effects',
  unit: 'dB',
  labels: {
    get wide() { return t('Kolay: seçenekler 24 dB ayrı') },
    get medium() { return t('Orta: seçenekler 12 dB ayrı') },
    get narrow() { return t('Zor: seçenekler 6 dB ayrı') },
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: drive => drive <= 12 ? t('düşük drive') : drive <= 24 ? t('orta drive') : t('yüksek drive'),
  question(level) {
    const gap = gaps[level]
    const low = 6 * (1 + Math.floor(Math.random() * ((36 - gap) / 6)))
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    return { value, options, get text() { return format(value) }, apply: player => player.applyEffect(distortion(value)) }
  },
}
