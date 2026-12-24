import { grade } from '../statistics'
import { adjustableEq, type EqSettings } from '../audio/effects/eq'
import type { MirrorModule } from './types'

export const frequencyFor = (step: number) => Math.round(63 * (12500 / 63) ** (step / 100))
const initial = { frequency: frequencyFor(50), gain: 0, q: 1.4 }
const tolerances = { wide: [1, 5, 1], medium: [0.5, 3, 0.65], narrow: [1 / 3, 2, 0.4] }
const format = (eq: EqSettings) => `${eq.frequency} Hz · ${eq.gain > 0 ? '+' : ''}${eq.gain} dB · Q ${eq.q}`

export const eqMirror: MirrorModule = {
  mirror: true,
  name: 'EQ Mirror: EQ ayarını eşleştir',
  description: 'A sesindeki EQ ayarını B üzerinde yeniden oluştur.',
  category: 'frequency',
  unit: 'puan',
  listenLabels: ['A: hedef EQ', 'B: senin EQ’n'],
  labels: { wide: 'Kolay: geniş tolerans', medium: 'Orta: orta tolerans', narrow: 'Zor: dar tolerans' },
  format,
  question() {
    const value = {
      frequency: frequencyFor(5 + Math.floor(Math.random() * 91)),
      gain: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.floor(Math.random() * 7)),
      q: (6 + Math.floor(Math.random() * 30)) / 10,
    }
    const { effect, adjust } = adjustableEq(value, initial)
    return { value, initial, adjust, text: format(value), prompt: 'A’yı dinle, B’nin frekans, gain ve Q ayarlarını eşleştir.',
      apply: player => player.applyEffect(effect) }
  },
  evaluate(guess, target, level) {
    const errors = [
      Math.abs(Math.log2(guess.frequency / target.frequency)),
      Math.abs(guess.gain - target.gain),
      Math.abs(Math.log2(guess.q / target.q)),
    ]
    const { score, ok, worst } = grade(errors, tolerances[level])
    return { score, ok, region: ['frekans', 'gain', 'Q'][worst],
      detail: `Sapma: ${errors[0].toFixed(2)} oktav, ${errors[1].toFixed(1)} dB, Q ${errors[2].toFixed(2)} oktav.` }
  },
}
