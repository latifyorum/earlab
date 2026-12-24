import { spatialPosition } from '../audio/effects/position'
import type { Point, SpatialModule } from './types'

const format = ({ x, y }: Point) => {
  const pan = Math.round(2 * x - 100)
  return `${pan === 0 ? 'Merkez' : pan < 0 ? 'L ' + -pan : 'R ' + pan} · Mesafe ${Math.round(y)}/100`
}

export const sonarBeast: SpatialModule = {
  name: 'Sonar Beast: sesin konumu nerede?',
  description: 'B sesinin yatay konumunu ve algılanan mesafesini iki boyutlu alanda tahmin et.',
  category: 'spatial',
  unit: 'alan birimi',
  listenLabels: ['A: merkez / yakın', 'B: hedef konum'],
  plane: { tol: { wide: 24, medium: 16, narrow: 10 } },
  labels: { wide: 'Geniş: 24 birim yarıçap', medium: 'Orta: 16 birim yarıçap', narrow: 'Dar: 10 birim yarıçap' },
  format,
  distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  region: point => `${point.x < 35 ? 'sol' : point.x > 65 ? 'sağ' : 'orta'} / ${point.y < 33 ? 'yakın' : point.y > 66 ? 'uzak' : 'orta mesafe'}`,
  question() {
    const value = { x: 5 * Math.floor(Math.random() * 21), y: 5 * Math.floor(Math.random() * 21) }
    return {
      value, text: format(value),
      prompt: 'B sesinin sağ-sol konumunu ve mesafesini işaretle.',
      apply: player => player.applyEffect(spatialPosition(value.x / 50 - 1, value.y / 100)),
    }
  },
}
