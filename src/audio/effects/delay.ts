import type { Effect } from './types'

export function delay(milliseconds: number): Effect {
  return {
    matchLoudness: true,
    wet(ctx) {
      const input = new GainNode(ctx)
      const output = new GainNode(ctx)
      const repeat = new DelayNode(ctx, { delayTime: milliseconds / 1000 })
      const echo = new GainNode(ctx, { gain: 0.65 })
      input.connect(repeat).connect(echo).connect(output)
      // Player iki düğümü doğrudan da bağlayarak orijinal sesi ekler.
      return [input, output]
    },
  }
}
