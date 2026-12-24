import type { Effect } from './types'

export interface CompressorSettings {
  thresholdDb: number
  ratio: number
  attackMs: number
  releaseMs: number
}

export function compressor(settings: CompressorSettings): Effect {
  return {
    matchLoudness: true,
    wet: () => [],
    process(ctx, buffer, peak) {
      const output = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
      const input = Array.from({ length: buffer.numberOfChannels }, (_, ch) => buffer.getChannelData(ch))
      const result = input.map((_, ch) => output.getChannelData(ch))
      const threshold = peak * 10 ** (settings.thresholdDb / 20)
      const attack = Math.exp(-1000 / (settings.attackMs * buffer.sampleRate))
      const release = Math.exp(-1000 / (settings.releaseMs * buffer.sampleRate))
      const exponent = 1 / settings.ratio - 1
      let gain = 1
      // Warm up the detector for a continuous loop, then render the next pass.
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < buffer.length; i++) {
          let amplitude = 0
          for (const channel of input) amplitude = Math.max(amplitude, Math.abs(channel[i]))
          const target = amplitude > threshold ? (amplitude / threshold) ** exponent : 1
          const coefficient = target < gain ? attack : release
          gain = target + coefficient * (gain - target)
          if (pass === 1) {
            for (let ch = 0; ch < input.length; ch++) result[ch][i] = input[ch][i] * gain
          }
        }
      }
      return output
    },
  }
}
