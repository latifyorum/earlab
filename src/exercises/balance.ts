import { grade } from '../statistics'
import type { BalanceModule } from './types'

export const MAX_STEMS = 6
export const MIN_FADER = -18
export const MAX_FADER = 6
export const formatDb = (value: number) => `${value > 0 ? '+' : ''}${value} dB`
const tolerances = { wide: 4, medium: 2, narrow: 1 }

export const balanceMemory: BalanceModule = {
  balance: true,
  name: 'Balance Memory: miksi eşleştir',
  description: 'Hedef miksteki stem seviyelerini kendi miksinde yeniden oluştur.',
  category: 'level',
  unit: 'puan',
  listenLabels: ['A: hedef miks', 'B: senin miksin'],
  labels: { wide: 'Kolay: ±4 dB', medium: 'Orta: ±2 dB', narrow: 'Zor: ±1 dB' },
  format: (levels, names) => levels.map((gain, index) => `${names[index]} ${formatDb(gain)}`).join(' · '),
  question(_level, names) {
    const steps = [-18, -15, -12, -9, -6, -3, 0, 3, 6]
    const value = names.map((_, index) => index === 0 ? 0 : steps[Math.floor(Math.random() * steps.length)])
    if (!value.some(gain => gain !== 0)) value[value.length - 1] = -6
    let update: (levels: number[]) => void = () => {}
    return {
      value,
      stemNames: names,
      text: balanceMemory.format(value, names),
      prompt: 'A’daki hedef miksi dinle. B’deki stem seviyelerini fader’larla eşleştir.',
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
      detail: `Sapma: ${errors.map((error, i) => `${names[i + 1]} ${error} dB`).join(' · ')}.` }
  },
}
