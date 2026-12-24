import { panorama } from '../audio/effects/pan'
import { sign } from './random'
import type { Module } from './types'

export const pan: Module = {
  name: 'Pan: ses nerede?',
  description: 'Sesin stereo alandaki konumunu bul.',
  category: 'spatial',
  unit: 'birim',
  scale: {
    tol: { wide: 25, medium: 15, narrow: 8 },
    span: 220, step: 5 / 220, min: -100, max: 100,
    ticks: [-100, -50, 0, 50, 100],
    toPos: v => (v + 110) / 220,
    toValue: p => Math.min(100, Math.max(-100, Math.round(p * 220 - 110))),
    tick: v => (v === 0 ? 'C' : v < 0 ? `L${-v}` : `R${v}`),
  },
  labels: { wide: 'Geniş aralık, ±25', medium: 'Orta aralık, ±15', narrow: 'Dar aralık, ±8' },
  format: v => (v === 0 ? 'Merkez' : `${v < 0 ? 'L' : 'R'} ${Math.abs(v)}`),
  distance: (a, b) => Math.abs(a - b),
  region: v => (Math.abs(v) <= 30 ? 'merkeze yakın konumlar' : Math.abs(v) <= 70 ? 'orta açıklıklar' : 'uç konumlar'),
  question: () => {
    const value = sign() * (1 + Math.floor(Math.random() * 20)) * 5 // 5-100
    return { value, text: `${value < 0 ? 'L' : 'R'} ${Math.abs(value)}`, apply: p => p.applyEffect(panorama(value / 100)) }
  },
}
