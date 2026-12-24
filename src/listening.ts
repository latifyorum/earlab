// UI playback exposure only: this cannot verify that the user actually hears audio.
export class ListeningGate {
  private since: number | undefined
  private heard = false
  constructor(private minimumMs = 800) {}
  reset() { this.since = undefined; this.heard = false }
  select(processed: boolean, now: number) {
    this.heard = this.ready(now)
    if (!processed) this.since = undefined
    else this.since ??= now
  }
  ready(now: number) {
    return this.heard || (this.since !== undefined && now - this.since >= this.minimumMs)
  }
}
