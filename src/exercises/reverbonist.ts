import { t } from '../i18n'
import { grade } from '../statistics'
import { reverb } from '../audio/effects/reverb'
import type { ReverbSettings, ReverbonistModule, ReverbonistQuestion } from './types'

export const reverbControls = [
  { key: 'decayMs', name: 'Decay (RT60)', values: [400, 600, 800, 1200, 1600, 2000, 2400], unit: ' ms' },
  { key: 'preDelayMs', name: 'Pre-delay', values: [0, 20, 40, 60, 90, 120], unit: ' ms' },
  { key: 'tailDb', get name() { return t('Reverb seviyesi') }, values: [-18, -12, -9, -6, -3, 0], unit: ' dB' },
] as const
const initial: ReverbSettings = { decayMs: 1200, preDelayMs: 40, tailDb: -9 }
const tolerance = { wide: 2, medium: 1, narrow: 0 }
const format = (settings: ReverbSettings) => reverbControls.map(({ key, name, unit }) => `${name} ${settings[key]}${unit}`).join(' · ')

export const reverbonist: ReverbonistModule = {
  reverbonist: true,
  get name() { return t('Reverbonist: reverb ayarını eşleştir') },
  get description() { return t('Hedef reverb’ün süresini, pre-delay’ini ve seviyesini eşleştir.') },
  category: 'effects',
  get unit() { return t('puan') },
  pulsedNoise: true,
  pulseInterval: 3,
  get listenLabels(): [string, string] { return [t('A: hedef reverb'), t('B: ayarlarını dinle')] },
  labels: { get wide() { return t('Kolay: ±2 kademe') }, get medium() { return t('Orta: ±1 kademe') }, get narrow() { return t('Zor: tam eşleşme') } },
  format,
  question() {
    const value = { ...initial }
    for (const { key, values } of reverbControls) value[key] = values[Math.floor(Math.random() * values.length)]
    const target = reverb(value.decayMs, value.preDelayMs, 10 ** (value.tailDb / 20))
    const previewReverb: ReverbonistQuestion['previewReverb'] = (player, guess) => {
      const candidate = reverb(guess.decayMs, guess.preDelayMs, 10 ** (guess.tailDb / 20))
      return player.applyEffect({
        ...candidate,
        dry: target.wet,
        tailSeconds: Math.max(target.tailSeconds ?? 0, candidate.tailSeconds ?? 0),
        trim: peak => Math.min(1, 0.48 / peak),
      })
    }
    return { value, initial, get text() { return format(value) }, previewReverb,
      get prompt() { return t('A’yı dinle ve hedef reverb ayarlarını eşleştir. Değişiklikten sonra B’yi dinle.') },
      apply: player => previewReverb(player, initial) }
  },
  evaluate(guess, target, level) {
    const errors = reverbControls.map(({ key, values }) => {
      const steps: readonly number[] = values
      return Math.abs(steps.indexOf(guess[key]) - steps.indexOf(target[key]))
    })
    const { score, ok, worst } = grade(errors, tolerance[level])
    return { score, ok, region: reverbControls[worst].name,
      detail: t("Kademe sapması: {0}.", { '0': reverbControls.map(({ name }, i) => `${name} ${errors[i]}`).join(', ') }) }
  },
}
