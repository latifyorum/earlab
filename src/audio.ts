import type { Effect } from './audio/effects/types'
import { Crossfade } from './audio/crossfade'
import { StemMixer } from './audio/stemMixer'

const MAX_SECONDS = 30

function bufferPeak(buf: AudioBuffer) {
  let peak = 0
  for (let ch = 0; ch < buf.numberOfChannels; ch++)
    for (const sample of buf.getChannelData(ch)) peak = Math.max(peak, Math.abs(sample))
  return peak
}

function smoothLoopBoundary(buf: AudioBuffer) {
  const frames = Math.min(Math.round(buf.sampleRate * 0.003), Math.floor(buf.length / 4))
  if (frames < 2) return
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const data = buf.getChannelData(ch)
    // Leave already continuous loops and quiet boundaries as they are.
    if (Math.abs(data[0] - data[data.length - 1]) < 0.01) continue
    for (let i = 0; i < frames; i++) {
      const gain = i / (frames - 1)
      data[i] *= gain
      data[data.length - 1 - i] *= gain
    }
  }
}

function monoSource(ctx: BaseAudioContext, buf: AudioBuffer) {
  const output = ctx.createBuffer(1, buf.length, buf.sampleRate)
  const data = output.getChannelData(0)
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const channel = buf.getChannelData(ch)
    for (let i = 0; i < data.length; i++) data[i] += channel[i] / buf.numberOfChannels
  }
  smoothLoopBoundary(output)
  let energy = 0
  for (const sample of data) energy += sample * sample
  const rms = Math.sqrt(energy / data.length)
  const peak = bufferPeak(output)
  if (peak > 0 && rms > 0) {
    const gain = Math.min(0.65 / peak, 0.1 / rms)
    for (let i = 0; i < data.length; i++) data[i] *= gain
  }
  return output
}

function biquad(c: BaseAudioContext, type: BiquadFilterType, frequency: number, gain = 0, q = 1) {
  return new BiquadFilterNode(c, { type, frequency, gain, Q: q })
}

function pinkNoise(c: BaseAudioContext, pulsed: boolean, dynamic: boolean, pulseInterval: number) {
  const seconds = 6
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate)
  const d = buf.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856
    b4 = 0.55 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.016898
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.05
    b6 = w * 0.115926
    if (pulsed) {
      const time = (i / c.sampleRate) % pulseInterval
      d[i] *= Math.max(0, Math.min(1, time / 0.003, (0.06 - time) / 0.01))
    }
    if (dynamic) {
      const time = (i / c.sampleRate) % 1.5
      // A strong transient, a sustained burst, then a quieter recovery interval.
      const burst = Math.max(0, Math.min(1, time / 0.003, (0.35 - time) / 0.008))
      const transient = Math.max(0, Math.min(1, time / 0.002, (0.035 - time) / 0.008))
      d[i] *= 0.16 + 0.64 * burst + 0.2 * transient
    }
  }
  if (dynamic) {
    let peak = 0
    for (const sample of d) peak = Math.max(peak, Math.abs(sample))
    if (peak > 0) {
      const gain = 0.65 / peak
      for (let i = 0; i < d.length; i++) d[i] *= gain
    }
  }
  return buf
}

/** K-ağırlıklı, gating'siz seviye (dB). LUFS'a yakın bir tahmin. */
async function loudness(buf: AudioBuffer, peak: number, chainFor?: Effect['wet'], tailSeconds = 0) {
  const warmup = Math.ceil(tailSeconds * buf.sampleRate)
  const c = new OfflineAudioContext(buf.numberOfChannels, buf.length + warmup, buf.sampleRate)
  const src = new AudioBufferSourceNode(c, { buffer: buf, loop: warmup > 0 })
  const chain = [
    ...(chainFor?.(c, peak) ?? []),
    biquad(c, 'highshelf', 1500, 4),
    biquad(c, 'highpass', 38, 0, -6), // highpass'ta Q dB cinsindendir
  ]
  chain.reduce<AudioNode>((a, n) => a.connect(n), src).connect(c.destination)
  src.start()
  const out = await c.startRendering()
  let sum = 0
  for (let ch = 0; ch < out.numberOfChannels; ch++)
    for (const x of out.getChannelData(ch).subarray(warmup)) sum += x * x
  return 10 * Math.log10(sum / buf.length + 1e-12)
}

export class Player {
  private ctx = new AudioContext()
  get sampleRate() { return this.ctx.sampleRate }
  private master = new GainNode(this.ctx, { gain: 0.5 })
  private dry = new GainNode(this.ctx)
  private wet = new GainNode(this.ctx, { gain: 0 })
  private crossfade = new Crossfade(this.dry.gain, this.wet.gain)
  private revision = 0
  private src?: AudioBufferSourceNode
  private buffer?: AudioBuffer
  private dryLevel = 0
  private match = 1
  private trim = 1
  private peak = 1
  private input = new GainNode(this.ctx, { channelCount: 1 })
  private secondaryInput = new GainNode(this.ctx, { channelCount: 1 })
  private secondaryBuffer?: AudioBuffer
  private secondarySource?: AudioBufferSourceNode
  private stemMixer?: StemMixer
  private stemTrim = 1
  constructor() {
    this.master.connect(this.ctx.destination)
    this.dry.connect(this.master)
    this.wet.connect(this.master)
  }

  private async decodeLoop(file: File) {
    const full = await this.ctx.decodeAudioData(await file.arrayBuffer())
    const length = Math.min(full.length, MAX_SECONDS * full.sampleRate)
    const buffer = this.ctx.createBuffer(full.numberOfChannels, length, full.sampleRate)
    for (let ch = 0; ch < full.numberOfChannels; ch++)
      buffer.copyToChannel(full.getChannelData(ch).subarray(0, length), ch)
    return buffer
  }

  async load(file?: File, pulsedNoise = false, dynamicNoise = false, pulseInterval = 1.5, secondary?: { file?: File }) {
    await this.ctx.resume()
    this.stemMixer = undefined
    let buf = file ? await this.decodeLoop(file) : pinkNoise(this.ctx, pulsedNoise, dynamicNoise, pulseInterval)
    if (file && dynamicNoise) smoothLoopBoundary(buf)
    this.secondaryBuffer = undefined
    if (secondary) {
      const second = secondary.file ? await this.decodeLoop(secondary.file) : pinkNoise(this.ctx, false, true, 1.5)
      buf = monoSource(this.ctx, buf)
      this.secondaryBuffer = monoSource(this.ctx, second)
    }
    this.buffer = buf
    this.peak = bufferPeak(buf) || 1
    this.dryLevel = await loudness(buf, this.peak)
  }

  async loadStems(files: File[]) {
    await this.ctx.resume()
    const decoded = await Promise.all(files.map(file => this.decodeLoop(file)))
    const length = Math.max(...decoded.map(buffer => buffer.length))
    let totalPeak = 0
    const buffers = decoded.map(buffer => {
      smoothLoopBoundary(buffer)
      totalPeak += bufferPeak(buffer)
      if (buffer.length === length) return buffer
      const padded = this.ctx.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate)
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) padded.copyToChannel(buffer.getChannelData(ch), ch)
      return padded
    })
    // Preserve stem proportions and reserve shared headroom for up to +6 dB.
    this.stemTrim = Math.min(1, 0.98 / (totalPeak * 10 ** (6 / 20)))
    this.stemMixer = new StemMixer(this.ctx, buffers, this.dry, this.wet)
  }

  setStemLevels(bus: 'a' | 'b', levels: readonly number[]) {
    this.stemMixer?.setLevels(bus, levels)
  }

  private wetOutput?: AudioNode
  private dryOutput?: AudioNode
  private wetSource?: AudioBufferSourceNode
  private referenceSource?: AudioBufferSourceNode
  private startedAt = 0

  private disconnectEffect() {
    this.input.disconnect()
    this.secondaryInput.disconnect()
    this.wetSource?.stop()
    this.wetSource = undefined
    this.referenceSource?.stop()
    this.referenceSource?.disconnect()
    this.referenceSource = undefined
    // Önceki sorunun bekleyen yankısını da sustur.
    this.dryOutput?.disconnect()
    this.dryOutput = undefined
    this.wetOutput?.disconnect()
    this.wetOutput = undefined
  }

  async applyEffect(effect: Effect) {
    const revision = ++this.revision
    const processed = effect.process?.(this.ctx, this.buffer!, this.peak)
    const processedReference = effect.processReference?.(this.ctx, this.buffer!, this.peak)
    const [reference, level] = await Promise.all([
      effect.matchLoudness && (effect.dry || processedReference)
        ? loudness(processedReference ?? this.buffer!, this.peak, effect.dry, effect.tailSeconds) : this.dryLevel,
      effect.matchLoudness ? loudness(processed ?? this.buffer!, this.peak, effect.wet, effect.tailSeconds) : this.dryLevel,
    ])
    if (revision !== this.revision) return

    const dryChain = effect.dry?.(this.ctx, this.peak) ?? []
    const wetChain = effect.wet(this.ctx, this.peak)
    this.disconnectEffect()
    this.input.channelCountMode = effect.mono ? 'explicit' : 'max'
    const now = this.ctx.currentTime
    this.referenceSource = processedReference && this.alignedLoop(processedReference, now)
    this.wetSource = processed && this.alignedLoop(processed, now)
    const dryOutput = dryChain.reduce<AudioNode>((node, next) => node.connect(next), this.referenceSource ?? this.input)
    dryOutput.connect(this.dry)
    if (dryChain.length) this.dryOutput = dryOutput
    const wetInput = this.wetSource ?? this.input
    this.wetOutput = wetChain.reduce<AudioNode>((node, next) => node.connect(next), wetInput)
    this.wetOutput.connect(this.wet)
    if (effect.secondary) {
      const secondaryDry = effect.secondary.dry(this.ctx, 1)
      const secondaryWet = effect.secondary.wet(this.ctx, 1)
      secondaryDry.reduce<AudioNode>((node, next) => node.connect(next), this.secondaryInput).connect(this.dry)
      secondaryWet.reduce<AudioNode>((node, next) => node.connect(next), this.secondaryInput).connect(this.wet)
    }
    this.match = 10 ** ((reference - level) / 20)
    this.trim = (effect.trim?.(this.peak) ?? 1) * 10 ** ((this.dryLevel - reference) / 20)
    if (processed) {
      // Apply the same headroom to A and B after makeup gain.
      const maxPeak = Math.max(processedReference ? bufferPeak(processedReference) : this.peak, bufferPeak(processed) * this.match)
      this.trim = Math.min(this.trim, 0.98 / Math.max(maxPeak, 0.98))
    }
  }

  private alignedLoop(buffer: AudioBuffer, time: number) {
    const source = new AudioBufferSourceNode(this.ctx, { buffer, loop: true })
    source.start(time, (time - this.startedAt) % buffer.duration)
    return source
  }

  select(processed: boolean) {
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(console.error)
    this.crossfade.select(this.ctx.currentTime, processed ? [0, this.match * this.trim] : [this.trim, 0])
  }

  start() {
    this.stop()
    if (this.stemMixer) {
      this.trim = this.stemTrim
      this.match = 1
      this.stemMixer.start(this.ctx.currentTime)
      return
    }
    this.src = new AudioBufferSourceNode(this.ctx, { buffer: this.buffer, loop: true })
    this.src.connect(this.input)
    this.startedAt = this.ctx.currentTime
    this.src.start(this.startedAt)
    if (this.secondaryBuffer) {
      this.secondarySource = new AudioBufferSourceNode(this.ctx, { buffer: this.secondaryBuffer, loop: true })
      this.secondarySource.connect(this.secondaryInput)
      this.secondarySource.start(this.startedAt)
    }
  }

  stop() {
    this.revision++
    this.stemMixer?.stop()
    this.src?.stop()
    this.src?.disconnect()
    this.src = undefined
    this.secondarySource?.stop()
    this.secondarySource?.disconnect()
    this.secondarySource = undefined
    this.disconnectEffect()
  }
  set volume(v: number) { this.master.gain.value = v }
}
