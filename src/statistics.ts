import type { Result } from './exercises/types'

export function grade(errors: number[], tolerance: number | number[]) {
  const ratios = errors.map((error, i) => {
    const limit = typeof tolerance === 'number' ? tolerance : tolerance[i]
    if (limit === 0) return error === 0 ? 0 : 3
    return error / limit
  })
  const points = ratios.map(ratio => 100 * Math.max(0, 1 - ratio / 3))
  return {
    ok: ratios.every(ratio => ratio <= 1 + 1e-9),
    score: Math.round(points.reduce((sum, value) => sum + value, 0) / points.length),
    worst: ratios.indexOf(Math.max(...ratios)),
  }
}

export function averageScore(results: Result[]) {
  return results.length ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length) : 0
}

export function adjustedScore(raw: number, blind: number) {
  if (!Number.isFinite(raw) || !Number.isFinite(blind) || blind < 0 || blind >= 100) return 0
  return Math.max(0, Math.min(100, (raw - blind) / (100 - blind) * 100))
}

// Normalize once after averaging; clipping each answer would reward chance again.
export function roundScore(results: Result[], blind: number, timed = false) {
  const raw = results.length ? results.reduce((sum, r) => sum + r.score, 0) / results.length : 0
  return Math.round(adjustedScore(raw, blind) * (timed ? Math.min(1, results.length / 10) : 1))
}

export function weakest(results: Result[]) {
  const misses = new Map<string, number>()
  for (const r of results) if (!r.ok) {
    const name = r.region
    misses.set(name, (misses.get(name) ?? 0) + 1)
  }
  return [...misses].sort((a, b) => b[1] - a[1])
}
