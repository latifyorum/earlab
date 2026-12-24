import type { Effect } from './types'

export function levelChange(db: number): Effect {
  return {
    // Her soruda aynı 12 dB tepe payını koru.
    trim: peak => Math.min(1, 1 / (peak * 10 ** (12 / 20))),
    wet: ctx => [new GainNode(ctx, { gain: 10 ** (db / 20) })],
  }
}
