import './style.css'
import { Player } from './audio'
import { MODULES, ROUND, type Level, type Question, type Result } from './exercises'
import { averageScore, grade, weakest, roundScore } from './statistics'
import { blindBaselines, balanceBaselines } from './blindBaselines'
import { ListeningGate } from './listening'
import { history, recordRound, recommendedLevel, earnedPoints } from './progress'
import { addPoints, totalPoints } from './points'
import type { BalanceQuestion, CompressionistQuestion, MirrorQuestion, Point, ReverbSettings, ReverbonistQuestion, Scale, TrainingModule } from './exercises/types'
import { peakingResponse, type EqSettings } from './audio/effects/eq'
import type { CompressorSettings } from './audio/effects/compressor'
import { PositionPad } from './ui/positionPad'
import { MirrorPanel } from './ui/mirrorPanel'
import { PreviewPanel } from './ui/previewPanel'
import { controls as compressorControls } from './exercises/compressionist'
import { reverbControls } from './exercises/reverbonist'
import { BalancePanel } from './ui/balancePanel'
import { ModuleLibrary } from './ui/moduleLibrary'
import { MAX_STEMS } from './exercises/balance'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const pointsFormat = new Intl.NumberFormat('tr-TR')
$('libraryPoints').textContent = pointsFormat.format(totalPoints())
const scale = $('scale')
const eqResponse = $<HTMLCanvasElement>('eqResponse')
const positionPad = new PositionPad(answer)
const mirrorPanel = new MirrorPanel(answer)
const compressionPanel = new PreviewPanel<CompressorSettings>('compression', compressorControls.map(control => ({
  ...control, name: control.key === 'thresholdDb' ? 'Threshold (kaynak peak’ine göre)' : control.name,
})), answer, true)
const reverbonistPanel = new PreviewPanel<ReverbSettings>('reverbonist', reverbControls, answer)
const balancePanel = new BalancePanel(answer)
const moduleSelect = $<HTMLSelectElement>('module')
for (const [id, exercise] of Object.entries(MODULES)) {
  moduleSelect.add(new Option(exercise.name, id))
}
const setupOptions = $<HTMLDetailsElement>('setupOptions')
const levelSlider = $<HTMLInputElement>('level')
const levels: Level[] = ['wide', 'medium', 'narrow']
const library = new ModuleLibrary($('featuredModules'), $('otherModules'), $('extraSelection'), id => {
  moduleSelect.value = id
  chooseModule()
})
const segments = Array.from({ length: ROUND }, () => document.createElement('span'))
$('roundSegments').append(...segments)

let mod: TrainingModule = MODULES.eq
let player: Player | undefined
let level: Level = 'wide'
let current: Question<number | Point> | MirrorQuestion | CompressionistQuestion | BalanceQuestion | ReverbonistQuestion
let stemNames: string[] = []
let results: Result[] = []
let answered = false
let locked = true
let dragging = false
let cursor = 0.5
let remaining = 0
let ticker = 0
let advance = 0
let listenTimer = 0
let finished = false
let roundModule: keyof typeof MODULES = 'eq'
const listening = new ListeningGate()
const blindScore = () => roundModule === 'balanceMemory'
  ? balanceBaselines[stemNames.length][level] : blindBaselines[roundModule][level]
const currentScore = () => roundScore(results, blindScore(), !!mod.timed)

function refreshAnswerControls() {
  const blocked = locked || answered || !listening.ready(performance.now())
  for (const id of ['positionConfirm', 'mirrorConfirm', 'compressionConfirm', 'balanceConfirm', 'reverbonistConfirm']) {
    $<HTMLButtonElement>(id).disabled = blocked
      || (id === 'compressionConfirm' && compressionPanel.dirty)
      || (id === 'reverbonistConfirm' && reverbonistPanel.dirty)
  }
  $('choices').querySelectorAll('button').forEach(button => button.disabled = blocked)
  scale.setAttribute('aria-disabled', String(blocked))
  $('listenHint').hidden = answered || listening.ready(performance.now())
}

function showHistory() {
  const id = moduleSelect.value
  const records = history().filter(r => r.module === id)
  const names = { wide: 'Kolay', medium: 'Orta', narrow: 'Zor' }
  $('historySummary').textContent = records.length
    ? records.map(r => r.points).reduce((a, b) => a + b, 0).toLocaleString('tr-TR') + ' puan · ' + records.length + ' kayıtlı tur'
    : 'Bu modülde henüz tur kaydı yok.'
  $('historyRows').replaceChildren(...records.slice(-10).reverse().map(r => {
    const row = document.createElement('tr')
    const previous = records.filter(x => x.level === r.level && x.date < r.date).at(-1)
    const change = previous ? r.score - previous.score : undefined
    for (const value of [new Date(r.date).toLocaleString('tr-TR'), names[r.level],
      r.score + '/100' + (change === undefined ? '' : ' (' + (change >= 0 ? '+' : '') + change + ')'),
      String(r.answers), r.completed ? 'Tamamlandı' : 'Erken bitti']) {
      const cell = document.createElement('td'); cell.textContent = value; row.append(cell)
    }
    return row
  }))
  $('adaptiveHint').textContent = 'Önerilen seviye: ' + names[recommendedLevel(history(), id)]
}

const stopTimers = () => { clearInterval(ticker); clearTimeout(advance) }
const correct = () => results.filter(r => r.ok).length
function showProgress() {
  const questionNumber = results.length + (answered ? 0 : 1)
  const progress = mod.timed
    ? `Kalan: ${Math.max(0, Math.ceil(remaining))} sn, doğru: ${correct()}`
    : `Soru ${questionNumber}/${ROUND}, doğru: ${correct()}`
  $('progress').textContent = results.length ? `${progress} · Tur puanı ${currentScore()}/100` : progress
  $('roundCount').textContent = `${String(questionNumber).padStart(2, '0')} / ${ROUND}`
  for (const [index, segment] of segments.entries()) segment.classList.toggle('filled', index < questionNumber)
}

// Süre yalnız cevap beklenirken işler; yükleme ve cevap gösterimi sayılmaz.
function startClock(seconds: number) {
  remaining = seconds
  let last = performance.now()
  ticker = window.setInterval(() => {
    const now = performance.now()
    const passed = (now - last) / 1000
    last = now
    if (locked || answered) return
    remaining -= passed
    showProgress()
    if (remaining <= 0) finish()
  }, 100)
}

function updateDifficulty() {
  const index = levelSlider.valueAsNumber
  level = levels[index]
  const description = mod.labels[level].replace(/^(Kolay|Orta|Zor):\s*/, '')
  $('levelDescription').textContent = description
  const names = $('levelNames').children
  for (const name of names) name.classList.toggle('selected', name === names[index])
  levelSlider.setAttribute('aria-valuetext', `${names[index].textContent}, ${description}`)
}
levelSlider.oninput = () => { $<HTMLInputElement>('adaptive').checked = false; updateDifficulty() }
$('adaptive').onchange = chooseModule

function chooseModule() {
  const id = moduleSelect.value as keyof typeof MODULES
  mod = MODULES[id]
  library.select(id)
  if ($<HTMLInputElement>('adaptive').checked) levelSlider.value = String(levels.indexOf(recommendedLevel(history(), id)))
  updateDifficulty()
  showHistory()
  $('kitHint').hidden = mod !== MODULES.kitCut
  $('sourceHint').hidden = !mod.dynamicNoise
  $('secondSource').hidden = !mod.twoSources
  $('primarySource').hidden = 'balance' in mod
  $('stemSource').hidden = !('balance' in mod)
  if ('balance' in mod) setupOptions.open = true
}

function buildScale() {
  const spatial = 'plane' in mod
  const sc = 'scale' in mod ? mod.scale : undefined
  positionPad.show(spatial)
  mirrorPanel.show('mirror' in mod)
  compressionPanel.show('compressionist' in mod)
  balancePanel.show('balance' in mod)
  reverbonistPanel.show('reverbonist' in mod)
  $('scaleArea').hidden = $('readout').hidden = scale.hidden = !sc
  $('scaleArea').classList.toggle('eq-scale', mod === MODULES.eq)
  $('guessMarker').hidden = mod !== MODULES.eq
  scale.setAttribute('aria-label', mod === MODULES.eq ? 'Frekans tahmini' : 'Tahmin skalası')
  $('choices').hidden = !!sc || spatial || 'mirror' in mod || 'compressionist' in mod || 'balance' in mod || 'reverbonist' in mod
  scale.querySelectorAll('.tick').forEach(t => t.remove())
  if (!sc) return
  for (const v of sc.ticks) {
    const tick = document.createElement('div')
    tick.className = 'tick'
    tick.style.left = `${sc.toPos(v) * 100}%`
    tick.dataset.label = sc.tick(v)
    scale.prepend(tick)
  }
  scale.setAttribute('aria-valuemin', String(sc.min))
  scale.setAttribute('aria-valuemax', String(sc.max))
}

function show(id: 'setup' | 'quiz' | 'done') {
  for (const view of ['setup', 'quiz', 'done']) $(view).hidden = view !== id
  $('sectionLabel').textContent = id === 'quiz'
    ? (mod === MODULES.eq ? 'EQ Antrenmanı' : mod.name)
    : id === 'done' ? 'Tur sonucu' : 'Egzersizler'
  $('settingsLink').hidden = id !== 'setup'
  $('roundCount').hidden = id !== 'quiz' || !!mod.timed
  $('roundSegments').hidden = !!mod.timed
  if (id === 'done') $('again').focus()
  if (id === 'setup') {
    chooseModule()
    $('libraryPoints').textContent = pointsFormat.format(totalPoints())
    $('start').focus()
  }
}
const lock = (on: boolean) => {
  locked = on
  $<HTMLButtonElement>('b').disabled = on
  scale.setAttribute('aria-disabled', String(on))
  positionPad.lock(on)
  mirrorPanel.lock(on)
  compressionPanel.lock(on)
  balancePanel.lock(on)
  reverbonistPanel.lock(on)
  refreshAnswerControls()
}
function select(processed: boolean) {
  player?.select(processed)
  listening.select(processed, performance.now())
  clearTimeout(listenTimer)
  if (processed) listenTimer = window.setTimeout(refreshAnswerControls, 820)
  refreshAnswerControls()
  $('a').setAttribute('aria-pressed', String(!processed))
  $('b').setAttribute('aria-pressed', String(processed))
}

function pendingPreview(question: typeof current) {
  if ('preview' in question && compressionPanel.dirty)
    return { panel: compressionPanel, apply: () => question.preview(player!, compressionPanel.read()) }
  if ('previewReverb' in question && reverbonistPanel.dirty)
    return { panel: reverbonistPanel, apply: () => question.previewReverb(player!, reverbonistPanel.read()) }
}

async function listenB() {
  const question = current
  const preview = pendingPreview(question)
  if (!preview) {
    select(true)
    return
  }
  lock(true)
  preview.panel.message('B hazırlanıyor…')
  try {
    await preview.apply()
    if (current !== question || answered) return
    preview.panel.markReady()
    select(true)
  } catch (error) {
    console.error('B sesi hazırlanamadı', error)
    if (current === question && !answered) preview.panel.message('B sesi hazırlanamadı. Tekrar dene.')
  } finally {
    if (current === question && !answered) lock(false)
  }
}

function moveTo(p: number) {
  if (!('scale' in mod) || !mod.scale) return
  const sc = mod.scale
  cursor = Math.min(sc.toPos(sc.max), Math.max(sc.toPos(sc.min), p))
  const half = sc.tol[level] / sc.span
  const left = mod === MODULES.eq ? Math.max(0, cursor - half) : cursor - half
  const right = mod === MODULES.eq ? Math.min(1, cursor + half) : cursor + half
  $('window').style.left = `${left * 100}%`
  $('window').style.width = `${(right - left) * 100}%`
  const value = sc.toValue(cursor)
  const formatted = mod === MODULES.eq && value >= 1000
    ? `${(value / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} kHz`
    : mod.format(value)
  $('scaleArea').style.setProperty('--guess', `${cursor * 100}%`)
  $('readout').textContent = formatted
  scale.setAttribute('aria-valuenow', String(Math.round(value * 10) / 10))
  scale.setAttribute('aria-valuetext', formatted)
}

function buildChoices(options: number[]) {
  if ('plane' in mod || 'mirror' in mod || 'compressionist' in mod || 'balance' in mod || 'reverbonist' in mod) return
  const format = mod.format
  $('choices').replaceChildren(...options.map(v => {
    const button = document.createElement('button')
    button.textContent = format(v)
    button.dataset.value = String(v)
    button.onclick = () => answer(v)
    return button
  }))
}

function revealEqResponse(sc: Scale, settings: EqSettings) {
  const ctx = eqResponse.getContext('2d')
  if (!ctx || !player) return
  const { width, height } = eqResponse
  const sampleRate = player.sampleRate
  const frequencies = Float32Array.from({ length: width }, (_, x) => sc.toValue(x / (width - 1)))
  const magnitudes = peakingResponse(sampleRate, settings, frequencies)
  ctx.clearRect(0, 0, width, height)
  ctx.strokeStyle = '#22201c'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(0, height / 2)
  for (let x = 0; x < width; x++) {
    const magnitude = magnitudes[x]
    if (Number.isFinite(magnitude) && magnitude > 0) {
      ctx.lineTo(x, height * (0.5 - (20 * Math.log10(magnitude)) / 36))
    }
  }
  ctx.stroke()
  eqResponse.hidden = false
}

async function ask() {
  answered = false
  listening.reset()
  lock(true)
  current = 'balance' in mod ? mod.question(level, stemNames) : mod.question(level)
  const prompt = current.prompt ?? (mod === MODULES.eq ? 'Hangi frekans yükseltildi veya azaltıldı?' : mod.description)
  $('prompt').hidden = !prompt
  $('prompt').textContent = prompt
  $('a').textContent = mod.listenLabels?.[0] ?? 'A · Orijinal'
  $('b').textContent = mod.listenLabels?.[1] ?? 'B · İşlenmiş'
  select(false)
  delete scale.dataset.state
  $('truth').hidden = true
  eqResponse.hidden = true
  if ('adjust' in current) mirrorPanel.reset(current)
  else if ('preview' in current) compressionPanel.reset(current.initial)
  else if ('previewReverb' in current) reverbonistPanel.reset(current.initial)
  else if ('adjustMix' in current) balancePanel.reset(current)
  else if ('plane' in mod) positionPad.reset(mod.plane.tol[level], mod.format)
  else if (current.options) buildChoices(current.options as number[])
  else moveTo(0.5)
  showProgress()
  $('feedback').textContent = ''
  $('next').hidden = true
  const question = current
  try {
    await question.apply(player!)
  } catch (error) {
    if (answered || current !== question) return
    console.error('Soru için ses hazırlanamadı', error)
    stopTimers()
    player?.stop()
    answered = true
    show('setup')
    $('error').textContent = 'Ses işlenemedi. Turu yeniden başlatmayı dene.'
    return
  }
  if (answered || current !== question) return
  select(false) // yeni seviye ayarını uygula
  lock(false)
  if (mod.timed) select(true) // hız turunda doğrudan işlenmiş sesle başla
  if ('plane' in mod) positionPad.focus()
  else if ('scale' in mod && mod.scale) scale.focus({ preventScroll: true })
}

function answer(guess: number | Point | EqSettings | CompressorSettings | number[] | ReverbSettings) {
  if (answered || locked || !listening.ready(performance.now()) || pendingPreview(current)) return
  const target = current.value
  let detail = ''
  let result: Result
  if ('reverbonist' in mod) {
    if (typeof guess === 'number' || !('decayMs' in guess) || typeof target === 'number' || !('decayMs' in target)) return
    const { score, ok, region, detail: summary } = mod.evaluate(guess, target, level)
    result = { text: current.text, guessText: mod.format(guess), region, error: 100 - score, ok, score }
    detail = ' ' + summary
    reverbonistPanel.lock(true)
  } else if ('balance' in mod) {
    if (!Array.isArray(guess) || !Array.isArray(target)) return
    const { score, ok, region, detail: summary } = mod.evaluate(guess, target, level, stemNames)
    result = { text: current.text, guessText: mod.format(guess, stemNames), region, error: 100 - score, ok, score }
    detail = ' ' + summary
    balancePanel.lock(true)
  } else if ('compressionist' in mod) {
    if (typeof guess === 'number' || !('ratio' in guess) || typeof target === 'number' || !('ratio' in target)) return
    const { score, ok, region, detail: summary } = mod.evaluate(guess, target, level)
    result = { text: current.text, guessText: mod.format(guess), region, error: 100 - score, ok, score }
    detail = ' ' + summary
    compressionPanel.lock(true)
  } else if ('mirror' in mod) {
    if (typeof guess === 'number' || !('frequency' in guess) || typeof target === 'number' || !('frequency' in target)) return
    const { score, ok, region, detail: summary } = mod.evaluate(guess, target, level)
    result = { text: current.text, guessText: mod.format(guess), region, error: 100 - score, ok, score }
    detail = ' ' + summary
    mirrorPanel.lock(true)
  } else if ('plane' in mod) {
    if (typeof guess === 'number' || !('x' in guess) || typeof target === 'number' || !('x' in target)) return
    const off = mod.distance(guess, target)
    const { ok, score } = grade([off], mod.plane.tol[level])
    result = { text: current.text, guessText: mod.format(guess), region: current.region ?? mod.region(target), error: off, ok, score }
    positionPad.reveal(target, ok)
    detail = ` Sapman: ${+off.toFixed(2)} ${mod.unit}.`
  } else {
    if (typeof guess !== 'number' || typeof target !== 'number') return
    const sc = mod.scale
    const off = mod.distance(guess, target)
    const { ok, score } = grade([off], sc ? sc.tol[level] : 0)
    result = { text: current.text, guessText: mod.format(guess), region: current.region ?? mod.region(target), error: off, ok, score }
    if (sc) {
      scale.dataset.state = ok ? 'ok' : 'bad'
      $('truth').style.left = `${sc.toPos(target) * 100}%`
      $('truth').hidden = false
      if (mod === MODULES.eq && current.eqSettings) revealEqResponse(sc, current.eqSettings)
      detail = ` Sapman: ${+off.toFixed(2)} ${mod.unit}.`
    } else {
      for (const b of $('choices').querySelectorAll('button')) {
        const v = Number(b.dataset.value)
        if (v === target) b.className = 'ok'
        else if (v === guess) b.className = 'bad'
      }
    }
  }
  answered = true
  results.push(result)
  refreshAnswerControls()
  showProgress()
  if (mod === MODULES.eq) scale.setAttribute('aria-disabled', 'true')
  $('feedback').textContent = `${result.ok ? 'Doğru' : 'Yanlış'} · ${result.score}/100 ham puan. Cevap: ${current.text}.${detail}`
  if (mod.timed) {
    advance = window.setTimeout(() => void ask(), 1200)
    return
  }
  $('next').textContent = results.length === ROUND ? 'Sonucu gör' : 'Sonraki soru'
  $('next').hidden = false
  $('next').focus({ preventScroll: true })
}

function finish() {
  if (finished) return
  finished = true
  stopTimers()
  clearTimeout(listenTimer)
  answered = true
  dragging = false
  player?.stop()
  const score = currentScore()
  const earned = earnedPoints(score, results.length, level)
  if (results.length) {
    addPoints(earned)
    recordRound({ module: roundModule, level, date: new Date().toISOString(), raw: averageScore(results),
      score, blind: blindScore(), answers: results.length, correct: correct(),
      completed: mod.timed ? remaining <= 0 : results.length === ROUND, points: earned })
  }
  show('done')
  $('score').textContent = results.length
    ? `${score}/100 puan · ${correct()}/${results.length} doğru`
    : 'Puan hesaplanmadı. Hiç soru yanıtlamadın.'
  $('earnedPoints').textContent = `+${pointsFormat.format(earned)}`
  $('scoreDetail').textContent = results.length ? `Ham ortalama: ${averageScore(results)}/100 · Kör tahmin tabanı: ${blindScore().toFixed(1)}/100` + (mod.timed ? ` · Hız hedefi: ${results.length}/10 soru` : '') : ''
  $('resultPoints').textContent = pointsFormat.format(totalPoints())
  const avg = results.length ? results.reduce((s, r) => s + r.error, 0) / results.length : 0
  const weak = weakest(results)
  $('weak').textContent = [
    ('plane' in mod || ('scale' in mod && mod.scale)) && results.length ? `Ortalama sapma: ${+avg.toFixed(2)} ${mod.unit}.` : '',
    weak.length ? `En çok kaçırdığın: ${weak[0][0]}.` : '',
  ].join(' ')
  $('misses').replaceChildren(...results.filter(r => !r.ok).map(r => {
    const li = document.createElement('li')
    li.textContent = `${r.text} yerine ${r.guessText} dedin · ${r.score}/100 puan`
    return li
  }))
}

const posOf = (e: PointerEvent) => {
  const r = scale.getBoundingClientRect()
  return (e.clientX - r.left) / r.width
}
scale.onpointerdown = e => {
  if (answered || locked) return
  dragging = true
  scale.setPointerCapture(e.pointerId)
  moveTo(posOf(e))
}
scale.onpointermove = e => {
  if (!locked && !answered && (dragging || e.pointerType === 'mouse')) moveTo(posOf(e))
}
scale.onpointerup = e => {
  if (!dragging || !('scale' in mod) || !mod.scale) return
  dragging = false
  moveTo(posOf(e))
  answer(mod.scale.toValue(cursor))
}
scale.onpointercancel = () => { dragging = false }
scale.onkeydown = e => {
  if (!('scale' in mod) || !mod.scale) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    if (!answered && !locked) moveTo(cursor + (e.key === 'ArrowLeft' ? -mod.scale.step : mod.scale.step))
  } else if (e.key === 'Enter') {
    e.preventDefault()
    if (!e.repeat) answer(mod.scale.toValue(cursor))
  }
}

$('start').onclick = async () => {
  const start = $<HTMLButtonElement>('start')
  start.disabled = moduleSelect.disabled = true
  library.lock(true)
  $('error').textContent = ''
  try {
    player ??= new Player()
    player.volume = Number($<HTMLInputElement>('volume').value)
    chooseModule()
    roundModule = moduleSelect.value as keyof typeof MODULES
    if (mod === MODULES.kitCut && !$<HTMLInputElement>('file').files?.length) {
      $('error').textContent = 'Kit Cut için bir davul kaydı yükle.'
      setupOptions.open = true
      return
    }
    if ('balance' in mod) {
      const files = Array.from($<HTMLInputElement>('stemFiles').files ?? [])
      if (files.length < 2 || files.length > MAX_STEMS) {
        $('error').textContent = `Balance Memory için 2–${MAX_STEMS} stem seç.`
        return
      }
      await player.loadStems(files)
      stemNames = files.map(file => file.name)
    } else {
      await player.load($<HTMLInputElement>('file').files?.[0], mod.pulsedNoise, mod.dynamicNoise, mod.pulseInterval,
        mod.twoSources ? { file: $<HTMLInputElement>('file2').files?.[0] } : undefined)
    }
    buildScale()
    results = []
    finished = false
    show('quiz')
    player.start()
    stopTimers()
    $('next').hidden = true
    if (mod.timed) { locked = true; startClock(mod.timed) }
    await ask()
  } catch (error) {
    console.error('Tur başlatılamadı', error)
    player?.stop()
    stopTimers()
    show('setup')
    $('error').textContent = 'Ses açılamadı. WAV ya da MP3 dosyası dene.'
  } finally {
    start.disabled = moduleSelect.disabled = false
    library.lock(false)
  }
}
moduleSelect.onchange = chooseModule
chooseModule()
$('a').onclick = () => select(false)
$('b').onclick = listenB
$('next').onclick = () => (results.length === ROUND ? finish() : ask())
$('settingsLink').onclick = () => {
  setupOptions.open = true
  setupOptions.querySelector('summary')?.focus()
}
$('quit').onclick = finish
$('again').onclick = () => show('setup')
$<HTMLInputElement>('volume').oninput = e => {
  const input = e.currentTarget as HTMLInputElement
  const text = `${Math.round(input.valueAsNumber * 100)}%`
  $('volumeValue').textContent = text
  input.setAttribute('aria-valuetext', text)
  if (player) player.volume = input.valueAsNumber
}

function isSpaceShortcut(e: KeyboardEvent) {
  return e.code === 'Space' && !$('quiz').hidden
    && !(e.target instanceof Element && e.target.closest('button, input, select, summary, textarea'))
}

addEventListener('keydown', e => {
  if (!isSpaceShortcut(e)) return
  e.preventDefault()
  if (!e.repeat && !locked) {
    if ($('b').getAttribute('aria-pressed') === 'true' && !pendingPreview(current)) select(false)
    else void listenB()
  }
})
addEventListener('keyup', e => { if (isSpaceShortcut(e)) e.preventDefault() })

// Any changed candidate must be auditioned again before submission.
for (const id of ['mirrorPanel', 'compressionPanel', 'reverbonistPanel', 'balancePanel']) {
  const invalidate = () => {
    if (answered || locked) return
    listening.reset()
    select(false)
    refreshAnswerControls()
  }
  $(id).addEventListener('input', invalidate)
  $(id).addEventListener('change', invalidate)
}
