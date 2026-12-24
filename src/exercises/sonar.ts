import { t } from '../i18n'
import { spatialPosition } from '../audio/effects/position'
import type { Point, SpatialModule } from './types'

const format = ({ x, y }: Point) => {
  const pan = Math.round(2 * x - 100)
  return t("{0} · Mesafe {1}/100", { '0': pan === 0 ? t('Merkez') : pan < 0 ? 'L ' + -pan : 'R ' + pan, '1': Math.round(y) })
}

export const sonarBeast: SpatialModule = {
  get name() { return t('Sonar Beast: sesin konumu nerede?') },
  get description() { return t('B sesinin yatay konumunu ve algılanan mesafesini iki boyutlu alanda tahmin et.') },
  category: 'spatial',
  get unit() { return t('alan birimi') },
  get listenLabels(): [string, string] { return [t('A: merkez / yakın'), t('B: hedef konum')] },
  plane: { tol: { wide: 24, medium: 16, narrow: 10 } },
  labels: { get wide() { return t('Geniş: 24 birim yarıçap') }, get medium() { return t('Orta: 16 birim yarıçap') }, get narrow() { return t('Dar: 10 birim yarıçap') } },
  format,
  distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  region: point => `${point.x < 35 ? t('sol') : point.x > 65 ? t('sağ') : t('orta')} / ${point.y < 33 ? t('yakın') : point.y > 66 ? t('uzak') : t('orta mesafe')}`,
  question() {
    const value = { x: 5 * Math.floor(Math.random() * 21), y: 5 * Math.floor(Math.random() * 21) }
    return {
      value, get text() { return format(value) },
      get prompt() { return t('B sesinin sağ-sol konumunu ve mesafesini işaretle.') },
      apply: player => player.applyEffect(spatialPosition(value.x / 50 - 1, value.y / 100)),
    }
  },
}
