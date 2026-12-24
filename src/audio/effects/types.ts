export interface Effect {
  wet: (context: BaseAudioContext, peak: number) => AudioNode[]
  dry?: Effect['wet']
  secondary?: { dry: Effect['wet']; wet: Effect['wet'] }
  mono?: boolean
  matchLoudness?: boolean
  tailSeconds?: number
  trim?: (peak: number) => number
  process?: (context: BaseAudioContext, buffer: AudioBuffer, peak: number) => AudioBuffer
  processReference?: Effect['process']
}
