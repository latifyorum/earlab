import type { Player } from '../audio'
import type { EqSettings } from '../audio/effects/eq'
import type { CompressorSettings } from '../audio/effects/compressor'

export type Level = 'wide' | 'medium' | 'narrow'
export const ROUND = 10
export interface Question<T = number> { value: T; text: string; prompt?: string; region?: string; options?: T[]; eqSettings?: EqSettings; apply: (p: Player) => void | Promise<void> }
export interface Result { text: string; guessText: string; region: string; error: number; ok: boolean; score: number }

export interface Point { x: number; y: number }

export interface SpatialModule extends Omit<Module, 'scale' | 'question' | 'format' | 'distance' | 'region'> {
  plane: { tol: Record<Level, number> }
  question: (level: Level) => Question<Point>
  format: (point: Point) => string
  distance: (a: Point, b: Point) => number
  region: (point: Point) => string
}

export interface MirrorQuestion extends Question<EqSettings> {
  initial: EqSettings
  adjust: (settings: EqSettings) => void
}

export interface MirrorModule extends Omit<Module, 'scale' | 'question' | 'format' | 'distance' | 'region'> {
  mirror: true
  question: (level: Level) => MirrorQuestion
  format: (settings: EqSettings) => string
  evaluate: (guess: EqSettings, target: EqSettings, level: Level) => { score: number; ok: boolean; detail: string; region: string }
}

export interface CompressionistQuestion extends Question<CompressorSettings> {
  initial: CompressorSettings
  preview: (player: Player, settings: CompressorSettings) => Promise<void>
}

export interface ReverbSettings { decayMs: number; preDelayMs: number; tailDb: number }

export interface ReverbonistQuestion extends Question<ReverbSettings> {
  initial: ReverbSettings
  previewReverb: (player: Player, settings: ReverbSettings) => Promise<void>
}

export interface ReverbonistModule extends Omit<Module, 'scale' | 'question' | 'format' | 'distance' | 'region'> {
  reverbonist: true
  question: (level: Level) => ReverbonistQuestion
  format: (settings: ReverbSettings) => string
  evaluate: (guess: ReverbSettings, target: ReverbSettings, level: Level) => ReturnType<MirrorModule['evaluate']>
}

export interface CompressionistModule extends Omit<Module, 'scale' | 'question' | 'format' | 'distance' | 'region'> {
  compressionist: true
  question: (level: Level) => CompressionistQuestion
  format: (settings: CompressorSettings) => string
  evaluate: (guess: CompressorSettings, target: CompressorSettings, level: Level) => ReturnType<MirrorModule['evaluate']>
}

export interface BalanceQuestion extends Question<number[]> {
  adjustMix: (levels: number[]) => void
  stemNames: string[]
}

export interface BalanceModule extends Omit<Module, 'scale' | 'question' | 'format' | 'distance' | 'region'> {
  balance: true
  question: (level: Level, names: string[]) => BalanceQuestion
  format: (levels: number[], names: string[]) => string
  evaluate: (guess: number[], target: number[], level: Level, names: string[]) => ReturnType<MirrorModule['evaluate']>
}

export type TrainingModule = Module | SpatialModule | MirrorModule | CompressionistModule | BalanceModule | ReverbonistModule

// Skalalı modüller için; scale yoksa soru seçeneklidir.
export interface Scale {
  tol: Record<Level, number>
  span: number; step: number; min: number; max: number; ticks: number[]
  toPos: (v: number) => number
  toValue: (p: number) => number
  tick: (v: number) => string
}
export interface Module {
  name: string
  description: string
  category: 'frequency' | 'level' | 'spatial' | 'effects'
  unit: string
  scale?: Scale
  timed?: number // saniye
  listenLabels?: [string, string]
  pulsedNoise?: boolean
  pulseInterval?: number
  dynamicNoise?: boolean
  twoSources?: boolean
  labels: Record<Level, string>
  format: (v: number) => string
  distance: (a: number, b: number) => number
  region: (v: number) => string
  question: (level: Level) => Question
}
