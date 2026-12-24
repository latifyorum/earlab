import type { Effect } from './types'

export function spatialPosition(pan: number, distance: number): Effect {
  return {
    mono: true,
    dry: ctx => [new StereoPannerNode(ctx)],
    wet: ctx => [
      new BiquadFilterNode(ctx, {
        type: 'lowpass',
        frequency: Math.min(ctx.sampleRate * 0.45, 16000 * 2 ** (-3 * distance)),
        Q: -3.01,
      }),
      new GainNode(ctx, { gain: 10 ** (-18 * distance / 20) }),
      new StereoPannerNode(ctx, { pan }),
    ],
  }
}
