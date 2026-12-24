import type { Effect } from './types'

/** Seeded, exponentially decaying impulse response for a specified RT60. */
export function reverbImpulse(ctx: BaseAudioContext, milliseconds: number, preDelayMs = 20): AudioBuffer {
  const predelay = Math.round(ctx.sampleRate * preDelayMs / 1000)
  const decay = Math.round(ctx.sampleRate * milliseconds / 1000)
  const response = ctx.createBuffer(1, predelay + decay, ctx.sampleRate)
  const data = response.getChannelData(0)
  let state = 123456789
  let energy = 0
  for (let i = 0; i < decay; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const noise = state / 2147483648 - 1
    const envelope = 10 ** (-3 * i / decay)
    data[predelay + i] = noise * envelope
    energy += data[predelay + i] ** 2
  }
  // Match the impulse-response energy across decay times.
  const gain = 1 / Math.sqrt(energy)
  for (let i = predelay; i < data.length; i++) data[i] *= gain
  return response
}

export function reverb(milliseconds: number, preDelayMs = 20, tailGain = 0.7): Effect {
  return {
    matchLoudness: true,
    tailSeconds: (milliseconds + preDelayMs) / 1000,
    wet(ctx) {
      const input = new GainNode(ctx)
      const output = new GainNode(ctx)
      const convolver = new ConvolverNode(ctx, {
        buffer: reverbImpulse(ctx, milliseconds, preDelayMs),
        disableNormalization: true,
      })
      const tail = new GainNode(ctx, { gain: tailGain })
      input.connect(convolver).connect(tail).connect(output)
      // The effect engine adds the direct path between input and output.
      return [input, output]
    },
  }
}
