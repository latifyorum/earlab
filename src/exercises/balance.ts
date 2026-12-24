import { t } from '../i18n'
import { grade } from '../statistics'
import type { BalanceModule } from './types'

export const MAX_STEMS = 6
export const MIN_FADER = -18
export const MAX_FADER = 6
export const formatDb = (value: number) => `${value > 0 ? '+' : ''}${value} dB`
const tolerances = { wide: 4, medium: 2, narrow: 1 }

export const balanceMemory: BalanceModule = {
  balance: true,
  get name() { return t('Balance Memory: miksi eşleştir') },
  get description() { return t('Hedef miksteki stem seviyelerini kendi miksinde yeniden oluştur.') },
  category: 'level',
  get unit() { return t('puan') },
  get listenLabels(): [string, string] { return [t('A: hedef miks'), t('B: senin miksin')] },
  labels: { get wide() { return t('Kolay: ±4 dB') }, get medium() { return t('Orta: ±2 dB') }, get narrow() { return t('Zor: ±1 dB') } },
  format: (levels, names) => levels.map((gain, index) => `${names[index]} ${formatDb(gain)}`).join(' · '),
  question(_level, names) {
    const steps = [-18, -15, -12, -9, -6, -3, 0, 3, 6]
    const value = names.map((_, index) => index === 0 ? 0 : steps[Math.floor(Math.random() * steps.length)])
    if (!value.some(gain => gain !== 0)) value[value.length - 1] = -6
    let update: (levels: number[]) => void = () => {}
    return {
      value,
      stemNames: names,
      get text() { return balanceMemory.format(value, names) },
      get prompt() { return t('A’daki hedef miksi dinle. B’deki stem seviyelerini fader’larla eşleştir.') },
      adjustMix: levels => update(levels),
      apply(player) {
        update = levels => player.setStemLevels('b', levels)
        player.setStemLevels('a', value)
        update(value.map(() => 0))
      },
    }
  },
  evaluate(guess, target, level, names) {
    const errors = target.slice(1).map((gain, index) => Math.abs(guess[index + 1] - gain))
    const { score, ok, worst } = grade(errors, tolerances[level])
    return { score, ok, region: names[1 + worst],
      detail: t("Sapma: {0}.", { '0': errors.map((error, i) => `${names[i + 1]} ${error} dB`).join(' · ') }) }
  },
}
