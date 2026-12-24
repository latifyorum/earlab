import { t } from '../i18n'
import { panorama } from '../audio/effects/pan'
import { sign } from './random'
import type { Module } from './types'

export const pan: Module = {
  get name() { return t('Pan: ses nerede?') },
  get description() { return t('Sesin stereo alandaki konumunu bul.') },
  category: 'spatial',
  get unit() { return t('birim') },
  scale: {
    tol: { wide: 25, medium: 15, narrow: 8 },
    span: 220, step: 5 / 220, min: -100, max: 100,
    ticks: [-100, -50, 0, 50, 100],
    toPos: v => (v + 110) / 220,
    toValue: p => Math.min(100, Math.max(-100, Math.round(p * 220 - 110))),
    tick: v => (v === 0 ? 'C' : v < 0 ? `L${-v}` : `R${v}`),
  },
  labels: { get wide() { return t('Geniş aralık, ±25') }, get medium() { return t('Orta aralık, ±15') }, get narrow() { return t('Dar aralık, ±8') } },
  format: v => (v === 0 ? t('Merkez') : `${v < 0 ? 'L' : 'R'} ${Math.abs(v)}`),
  distance: (a, b) => Math.abs(a - b),
  region: v => (Math.abs(v) <= 30 ? t('merkeze yakın konumlar') : Math.abs(v) <= 70 ? t('orta açıklıklar') : t('uç konumlar')),
  question: () => {
    const value = sign() * (1 + Math.floor(Math.random() * 20)) * 5 // 5-100
    return { value, get text() { return `${value < 0 ? 'L' : 'R'} ${Math.abs(value)}` }, apply: p => p.applyEffect(panorama(value / 100)) }
  },
}
