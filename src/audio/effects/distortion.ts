import type { Effect } from './types'

export function distortion(driveDb: number): Effect {
  const drive = 10 ** (driveDb / 20)
  const curve = new Float32Array(8193)
  for (let i = 0; i < curve.length; i++) {
    const x = 2 * i / (curve.length - 1) - 1
    curve[i] = Math.tanh(x * drive)
  }

  return {
    matchLoudness: true,
    wet: (ctx, peak) => [
      // Drive değerini kaynağın tepe seviyesine göre uygula.
      new GainNode(ctx, { gain: 1 / peak }),
      new WaveShaperNode(ctx, { curve, oversample: '2x' }),
    ],
  }
}
