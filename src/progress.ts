import type { Level } from './exercises/types'

export interface RoundRecord {
  module: string
  level: Level
  date: string
  raw: number
  score: number
  blind: number
  answers: number
  correct: number
  completed: boolean
  points: number
}
const key = 'earlab.progress.v1'
const levels: Level[] = ['wide', 'medium', 'narrow']
let memory: RoundRecord[] = []
let volatile = false

function valid(record: unknown): record is RoundRecord {
  if (!record || typeof record !== 'object') return false
  const r = record as RoundRecord
  return typeof r.module === 'string' && levels.includes(r.level) && typeof r.date === 'string'
    && Number.isFinite(Date.parse(r.date)) && typeof r.completed === 'boolean'
    && [r.raw, r.score, r.blind].every(n => Number.isFinite(n) && n >= 0 && n <= 100)
    && r.blind < 100 && Number.isSafeInteger(r.answers) && r.answers > 0
    && Number.isSafeInteger(r.correct) && r.correct >= 0 && r.correct <= r.answers
    && Number.isSafeInteger(r.points) && r.points >= 0
}

export function history(): RoundRecord[] {
  if (volatile) return [...memory]
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) memory = saved.filter(valid).slice(-500)
  } catch { /* Keep session history when storage is unavailable. */ }
  return [...memory]
}

export function recordRound(record: RoundRecord) {
  if (!valid(record)) return
  memory = [...history(), { ...record }].slice(-500)
  try { localStorage.setItem(key, JSON.stringify(memory)) } catch { volatile = true }
}

export function recommendedLevel(records: RoundRecord[], module: string): Level {
  const completed = records.filter(r => r.module === module && r.completed)
  if (!completed.length) return 'wide'
  const current = completed[completed.length - 1].level
  const recent = completed.filter(r => r.level === current).slice(-3)
  if (recent.length < 3) return current
  const mean = recent.reduce((sum, r) => sum + r.score, 0) / recent.length
  const index = levels.indexOf(current)
  return levels[Math.min(2, Math.max(0, index + (mean >= 75 ? 1 : mean < 30 ? -1 : 0)))]
}

export function earnedPoints(score: number, answers: number, level: Level) {
  return Math.round(score * answers * ({ wide: 1, medium: 1.5, narrow: 2 }[level]))
}
