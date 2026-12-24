import { t } from '../i18n'
import { grade } from '../statistics'
import { adjustableEq, type EqSettings } from '../audio/effects/eq'
import type { MirrorModule } from './types'

export const frequencyFor = (step: number) => Math.round(63 * (12500 / 63) ** (step / 100))
const initial = { frequency: frequencyFor(50), gain: 0, q: 1.4 }
const tolerances = { wide: [1, 5, 1], medium: [0.5, 3, 0.65], narrow: [1 / 3, 2, 0.4] }
const format = (eq: EqSettings) => `${eq.frequency} Hz · ${eq.gain > 0 ? '+' : ''}${eq.gain} dB · Q ${eq.q}`

export const eqMirror: MirrorModule = {
  mirror: true,
  get name() { return t('EQ Mirror: EQ ayarını eşleştir') },
  get description() { return t('A sesindeki EQ ayarını B üzerinde yeniden oluştur.') },
  category: 'frequency',
  get unit() { return t('puan') },
  get listenLabels(): [string, string] { return [t('A: hedef EQ'), t('B: senin EQ’n')] },
  labels: { get wide() { return t('Kolay: geniş tolerans') }, get medium() { return t('Orta: orta tolerans') }, get narrow() { return t('Zor: dar tolerans') } },
  format,
  question() {
    const value = {
      frequency: frequencyFor(5 + Math.floor(Math.random() * 91)),
      gain: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.floor(Math.random() * 7)),
      q: (6 + Math.floor(Math.random() * 30)) / 10,
    }
    const { effect, adjust } = adjustableEq(value, initial)
    return { value, initial, adjust, get text() { return format(value) }, get prompt() { return t('A’yı dinle, B’nin frekans, gain ve Q ayarlarını eşleştir.') },
      apply: player => player.applyEffect(effect) }
  },
  evaluate(guess, target, level) {
    const errors = [
      Math.abs(Math.log2(guess.frequency / target.frequency)),
      Math.abs(guess.gain - target.gain),
      Math.abs(Math.log2(guess.q / target.q)),
    ]
    const { score, ok, worst } = grade(errors, tolerances[level])
    return { score, ok, region: [t('frekans'), 'gain', 'Q'][worst],
      detail: t("Sapma: {0} oktav, {1} dB, Q {2} oktav.", { '0': errors[0].toFixed(2), '1': errors[1].toFixed(1), '2': errors[2].toFixed(2) }) }
  },
}
