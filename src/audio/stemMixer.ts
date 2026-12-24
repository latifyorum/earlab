const gainFor = (db: number) => 10 ** (db / 20)

export class StemMixer {
  private tracks: { source: AudioBufferSourceNode; a: GainNode; b: GainNode }[] = []

  constructor(private context: AudioContext, private buffers: AudioBuffer[], private aBus: AudioNode, private bBus: AudioNode) {}

  start(time: number) {
    this.tracks = this.buffers.map(buffer => {
      const source = new AudioBufferSourceNode(this.context, { buffer, loop: true })
      const a = new GainNode(this.context, { gain: 0 })
      const b = new GainNode(this.context, { gain: 0 })
      source.connect(a).connect(this.aBus)
      source.connect(b).connect(this.bBus)
      source.start(time)
      return { source, a, b }
    })
  }

  setLevels(bus: 'a' | 'b', levels: readonly number[]) {
    const time = this.context.currentTime
    this.tracks.forEach((track, index) => {
      const gain = track[bus].gain
      gain.cancelScheduledValues(time)
      gain.setTargetAtTime(gainFor(levels[index]), time, 0.005)
    })
  }

  stop() {
    for (const { source, a, b } of this.tracks) {
      source.stop()
      source.disconnect()
      a.disconnect()
      b.disconnect()
    }
    this.tracks = []
  }
}
