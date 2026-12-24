import { t } from '../i18n'
import { grade } from '../statistics'
import { compressor, type CompressorSettings } from '../audio/effects/compressor'
import type { CompressionistModule } from './types'

export const controls = [
  { key: 'ratio', name: 'Ratio', values: [1.5, 2, 3, 4, 6, 8, 12], unit: ':1' },
  { key: 'thresholdDb', name: 'Threshold', values: [-36, -30, -24, -18, -12], unit: ' dB' },
  { key: 'attackMs', name: 'Attack', values: [1, 2, 5, 10, 20, 40, 80], unit: ' ms' },
  { key: 'releaseMs', name: 'Release', values: [20, 40, 80, 160, 320, 600], unit: ' ms' },
] as const

const initial: CompressorSettings = { ratio: 3, thresholdDb: -18, attackMs: 10, releaseMs: 160 }
const format = (settings: CompressorSettings) => controls.map(({ key, name, unit }) => `${name} ${settings[key]}${unit}`).join(' · ')
const tolerance = { wide: 2, medium: 1, narrow: 0 }

export const compressionist: CompressionistModule = {
  compressionist: true,
  get name() { return t('Compressionist: kompresör ayarını eşleştir') },
  get description() { return t('A sesindeki kompresyonu B üzerinde yeniden oluştur.') },
  category: 'effects',
  dynamicNoise: true,
  get unit() { return t('puan') },
  get listenLabels(): [string, string] { return [t('A: hedef kompresyon'), t('B: ayarlarını dinle')] },
  labels: { get wide() { return t('Kolay: ±2 kademe') }, get medium() { return t('Orta: ±1 kademe') }, get narrow() { return t('Zor: tam eşleşme') } },
  format,
  question() {
    const value = { ...initial }
    for (const { key, values } of controls) value[key] = values[Math.floor(Math.random() * values.length)]
    // Reuse the target render while adjusting B for the same question.
    const renderTarget = compressor(value).process!
    let input: AudioBuffer | undefined
    let renderedTarget: AudioBuffer | undefined
    const preview: ReturnType<CompressionistModule['question']>['preview'] = (player, guess) =>
      player.applyEffect({
        ...compressor(guess),
        processReference(ctx, buffer, peak) {
          if (input !== buffer || !renderedTarget) {
            input = buffer
            renderedTarget = renderTarget(ctx, buffer, peak)
          }
          return renderedTarget
        },
      })
    return { value, initial, get text() { return format(value) }, preview,
      get prompt() { return t('A’daki kompresyonu dört ayarla eşleştir. Değişiklikten sonra B’yi dinle.') },
      apply: player => preview(player, initial) }
  },
  evaluate(guess, target, level) {
    const errors = controls.map(({ key, values }) => {
      const steps: readonly number[] = values
      return Math.abs(steps.indexOf(guess[key]) - steps.indexOf(target[key]))
    })
    const { score, ok, worst } = grade(errors, tolerance[level])
    return { score, ok, region: controls[worst].name,
      detail: t("Kademe sapması: {0}.", { '0': controls.map(({ name }, i) => `${name} ${errors[i]}`).join(', ') }) }
  },
}
