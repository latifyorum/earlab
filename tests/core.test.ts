import test from 'node:test'
import assert from 'node:assert/strict'
import { adjustedScore, grade, roundScore } from '../src/statistics'
import { ListeningGate } from '../src/listening'
import { earnedPoints, history, recordRound, recommendedLevel, type RoundRecord } from '../src/progress'
import { MODULES } from '../src/exercises'
import { blindBaselines, balanceBaselines } from '../src/blindBaselines'
import { controls } from '../src/exercises/compressionist'
import { english, getLanguage, setLanguage, savedLanguage, locale, t, onLanguageChange } from '../src/i18n'

test('chance correction: boundaries, partial credit, clipping and invalid input', () => {
  assert.equal(adjustedScore(50, 50), 0)
  assert.equal(adjustedScore(20, 50), 0)
  assert.equal(adjustedScore(75, 50), 50)
  assert.equal(adjustedScore(100, 74), 100)
  assert.equal(adjustedScore(75, 0), 75)
  assert.equal(adjustedScore(NaN, 50), 0)
  assert.equal(adjustedScore(100, 100), 0)
})

test('normalize the round, not individual guesses; sprint requires throughput', () => {
  const scores = (values: number[]) => values.map(score => ({ score })) as any
  assert.equal(roundScore(scores([100, 0, 100, 0]), 50), 0)
  assert.equal(roundScore(scores([100, 100, 100, 0]), 50), 50)
  assert.equal(roundScore(scores([100]), 50, true), 10)
  assert.equal(roundScore(scores(Array(10).fill(100)), 50, true), 100)
  assert.equal(roundScore(scores(Array(20).fill(100)), 50, true), 100)
  assert.equal(roundScore([], 50), 0)
  assert.equal(grade([0, 3], 1).score, 50)
})

test('B gate rejects immediate confirmation, A-only listening and stale candidate', () => {
  const gate = new ListeningGate()
  assert.equal(gate.ready(10000), false)
  gate.select(false, 10000)
  assert.equal(gate.ready(20000), false)
  gate.select(true, 20000)
  assert.equal(gate.ready(20799), false)
  assert.equal(gate.ready(20800), true)
  gate.select(false, 20900)
  assert.equal(gate.ready(21000), true)
  gate.reset()
  assert.equal(gate.ready(99999), false)
  gate.select(true, 100000)
  gate.select(false, 100100)
  assert.equal(gate.ready(101000), false)
})

test('all modules have valid difficulty-specific calibration; targets exclude -6 dB', () => {
  for (const id of Object.keys(MODULES) as (keyof typeof MODULES)[]) {
    for (const level of ['wide', 'medium', 'narrow'] as const) {
      assert.ok(blindBaselines[id][level] >= 0 && blindBaselines[id][level] < 100)
    }
  }
  assert.equal(blindBaselines.level.wide, 50)
  assert.ok(blindBaselines.bassDetective.wide > 73 && blindBaselines.bassDetective.wide < 76)
  assert.ok(blindBaselines.eqMirror.wide > 52 && blindBaselines.eqMirror.wide < 55)
  assert.equal((controls[1].values as readonly number[]).includes(-6), false)
  for (let i = 0; i < 500; i++) assert.notEqual(MODULES.compressionist.question('wide').value.thresholdDb, -6)
  assert.equal(balanceBaselines[2].narrow, 0)
  assert.ok(balanceBaselines[6].narrow > 0)
})

function record(overrides: Partial<RoundRecord> = {}): RoundRecord {
  return { module: 'eq', date: new Date().toISOString(), level: 'wide', score: 80, raw: 90,
    blind: 40, answers: 10, correct: 9, completed: true, points: 800, ...overrides }
}

test('adaptive levels use three completed module-specific rounds; manual difficulty gets weighted credit', () => {
  assert.equal(recommendedLevel([], 'eq'), 'wide')
  assert.equal(recommendedLevel([record(), record()], 'eq'), 'wide')
  assert.equal(recommendedLevel([record(), record(), record()], 'eq'), 'medium')
  assert.equal(recommendedLevel([record(), record(), record()], 'pan'), 'wide')
  assert.equal(recommendedLevel(Array(3).fill(record({ completed: false })), 'eq'), 'wide')
  assert.equal(recommendedLevel(Array(3).fill(record({ level: 'medium', score: 20 })), 'eq'), 'wide')
  assert.equal(recommendedLevel(Array(3).fill(record({ level: 'narrow', score: 100 })), 'eq'), 'narrow')
  assert.equal(earnedPoints(80, 10, 'wide'), 800)
  assert.equal(earnedPoints(80, 10, 'medium'), 1200)
  assert.equal(earnedPoints(80, 10, 'narrow'), 1600)
})

test('history survives storage, rejects malformed records and handles storage failures', () => {
  const saved = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  } })
  recordRound(record())
  assert.equal(history().length, 1)
  const key = 'earlab.progress.v1'
  saved.set(key, JSON.stringify([record(), {}, record({ score: 999 })]))
  assert.equal(history().length, 1)
  saved.set(key, '{broken')
  assert.equal(history().length, 1)
  saved.set(key, JSON.stringify([record()]))
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: () => { throw new Error('quota exceeded') },
  } })
  recordRound(record({ module: 'pan' }))
  assert.equal(history().length, 2, 'readable but unwritable storage must retain session history')
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked') } })
  recordRound(record({ module: 'level' }))
  assert.equal(history().length, 3)
})

test('language defaults to English, persists explicit choices and tolerates blocked storage', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const saved = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  } })
  let updates = 0
  const unsubscribe = onLanguageChange(() => updates++)
  try {
    assert.equal(savedLanguage(), 'en')
    saved.set('earlab.language', 'de')
    assert.equal(savedLanguage(), 'en')
    setLanguage('tr')
    assert.equal(savedLanguage(), 'tr')
    assert.equal(getLanguage(), 'tr')
    assert.equal(locale(), 'tr-TR')
    assert.equal(t('Önerilen seviye: {0}', { '0': 'Zor' }), 'Önerilen seviye: Zor')
    setLanguage('en')
    assert.equal(savedLanguage(), 'en')
    assert.equal(t('Önerilen seviye: {0}', { '0': 'Hard' }), 'Recommended difficulty: Hard')
    assert.equal(locale(), 'en-US')
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked') } })
    assert.equal(savedLanguage(), 'en')
    setLanguage('tr')
    assert.equal(getLanguage(), 'tr')
    assert.equal(updates, 3)
  } finally {
    unsubscribe()
    setLanguage('en')
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
  }
})

test('translations preserve placeholders and all 22 modules can switch language without new questions', () => {
  for (const [source, translation] of Object.entries(english)) {
    assert.deepEqual((source.match(/\{\w+\}/g) ?? []).sort(), (translation.match(/\{\w+\}/g) ?? []).sort(), source)
  }
  const turkish = /[çğıöşüÇĞİÖŞÜ]|\b(puan|frekans|hangi|birim|oktav|Sapma)\b/
  for (const [id, module] of Object.entries(MODULES)) {
    setLanguage('tr')
    const question = module.question('wide', ['reference', 'stem'])
    const target = question.value
    const apply = question.apply
    const name = module.name
    setLanguage('en')
    assert.equal(turkish.test(module.name), false, id + ' name')
    assert.equal(turkish.test(module.description), false, id + ' description')
    for (const label of Object.values(module.labels)) assert.equal(turkish.test(label), false, id + ' difficulty')
    assert.equal(turkish.test(question.text), false, id + ' answer')
    assert.equal(turkish.test(question.prompt ?? ''), false, id + ' prompt')
    assert.equal(question.value, target)
    assert.equal(question.apply, apply)
    setLanguage('tr')
    assert.equal(module.name, name)
  }
  setLanguage('en')
})
