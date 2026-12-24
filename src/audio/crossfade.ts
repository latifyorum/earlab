const DURATION = 0.003

type Gains = [number, number]

/** Two synchronized ramps, including when the user reverses mid-fade. */
export class Crossfade {
  private from: Gains = [1, 0]
  private to: Gains = [1, 0]
  private started = 0

  constructor(private dry: AudioParam, private wet: AudioParam) {}

  select(time: number, next: Gains) {
    if (this.to[0] === next[0] && this.to[1] === next[1]) return

    const progress = Math.max(0, Math.min(1, (time - this.started) / DURATION))
    const current: Gains = [
      this.from[0] + (this.to[0] - this.from[0]) * progress,
      this.from[1] + (this.to[1] - this.from[1]) * progress,
    ]
    this.from = current
    this.to = next
    this.started = time

    for (const [index, param] of [this.dry, this.wet].entries()) {
      param.cancelScheduledValues(time)
      param.setValueAtTime(current[index], time)
      param.linearRampToValueAtTime(next[index], time + DURATION)
    }
  }
}
