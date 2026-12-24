import { t } from '../i18n'
import { stereoPair } from '../audio/effects/pan'
import type { Level, Module } from './types'

const gaps: Record<Level, number> = { wide: 80, medium: 40, narrow: 20 }
const format = (distance: number) => t("{0} birim", { '0': distance })

export const stereohead: Module = {
  get name() { return t('Stereohead: stereo açıklık ne kadar?') },
  get description() { return t('İki sesin panorama konumları arasındaki mesafeyi tahmin et.') },
  category: 'spatial',
  twoSources: true,
  get listenLabels(): [string, string] { return [t('A: iki ses merkezde'), t('B: stereo açıklık')] },
  get unit() { return t('birim') },
  labels: {
    get wide() { return t('Kolay: seçenekler 80 birim ayrı') },
    get medium() { return t('Orta: seçenekler 40 birim ayrı') },
    get narrow() { return t('Zor: seçenekler 20 birim ayrı') },
  },
  format,
  distance: (a, b) => Math.abs(a - b),
  region: value => value < 60 ? t('dar açıklık') : value < 120 ? t('orta açıklık') : t('geniş açıklık'),
  question(level) {
    const gap = gaps[level]
    const low = 20 + 10 * Math.floor(Math.random() * ((180 - 20 - gap) / 10 + 1))
    const options = [low, low + gap]
    const value = options[Math.floor(Math.random() * options.length)]
    const pan = value / 200
    return {
      value, options, get text() { return `${format(value)} (L ${value / 2} / R ${value / 2})` },
      get prompt() { return t('B sesindeki iki kaynağın panorama konumları arasında kaç birim var?') },
      apply: player => player.applyEffect(stereoPair(-pan, pan)),
    }
  },
}
