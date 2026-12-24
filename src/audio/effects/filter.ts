import type { Effect } from './types'

export type FilterType = 'lowpass' | 'highpass' | 'bandpass' | 'notch' | 'lowshelf' | 'highshelf'

export function spectralFilter(type: FilterType, frequency: number): Effect {
  const shelf = type === 'lowshelf' || type === 'highshelf'
  const pass = type === 'lowpass' || type === 'highpass'
  return {
    matchLoudness: true,
    wet: ctx => [new BiquadFilterNode(ctx, {
      type, frequency,
      Q: pass ? -3.01 : 0.7,
      gain: shelf ? -12 : 0,
    })],
  }
}
