import type { Effect } from './types'

export interface EqSettings { frequency: number; gain: number; q: number }

function peaking(ctx: BaseAudioContext, { frequency, gain, q }: EqSettings) {
  return new BiquadFilterNode(ctx, { type: 'peaking', frequency, gain, Q: q })
}

export function peakingResponse(sampleRate: number, settings: EqSettings, frequencies: Float32Array<ArrayBuffer>) {
  const ctx = new OfflineAudioContext(1, 1, sampleRate)
  const magnitudes = new Float32Array(frequencies.length)
  peaking(ctx, settings).getFrequencyResponse(frequencies, magnitudes, new Float32Array(frequencies.length))
  return magnitudes
}

export function equalizer(frequency: number, gain: number, q: number): Effect {
  return {
    matchLoudness: true,
    wet: ctx => [peaking(ctx, { frequency, gain, q })],
  }
}

export function adjustableEq(target: EqSettings, initial: EqSettings) {
  let filter: BiquadFilterNode | undefined
  const effect: Effect = {
    dry: ctx => [peaking(ctx, target)],
    wet: ctx => [filter = peaking(ctx, initial)],
    trim: peak => Math.min(1, 0.98 / (peak * 10 ** (12 / 20))),
  }
  return {
    effect,
    adjust(settings: EqSettings) {
      if (!filter) return
      const time = filter.context.currentTime
      for (const [parameter, value] of [[filter.frequency, settings.frequency], [filter.gain, settings.gain], [filter.Q, settings.q]] as const) {
        parameter.cancelScheduledValues(time)
        parameter.setTargetAtTime(value, time, 0.005)
      }
    },
  }
}
