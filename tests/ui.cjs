// Optional browser suite. Use PLAYWRIGHT_MODULE_PATH for an existing Playwright installation.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

;(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true, args: ['--mute-audio'] })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      let seed = 42
      Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647
      AudioContext.prototype.decodeAudioData = async function () { return this.createBuffer(1, this.sampleRate, this.sampleRate) }
    })
    await page.goto(pathToFileURL('dist/index.html').href)
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('earlab.total-points', '1234') })
    await page.reload()
    assert.equal((await page.textContent('#libraryPoints')).replace(/\D/g, ''), '1234')
    const ids = await page.locator('#module option').evaluateAll(options => options.map(o => o.value))
    for (const id of ids) {
      const card = page.locator(`[data-module="${id}"]`)
      if (!(await card.isVisible())) await page.click('#moreExercises > summary')
      await card.click()
      if (id === 'kitCut') {
        await page.click('#start')
        assert.match(await page.textContent('#error'), /davul kaydı/)
        await page.setInputFiles('#file', { name: 'drums.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(1) })
      }
      if (id === 'balanceMemory') await page.setInputFiles('#stemFiles', ['a', 'b'].map(name => ({ name: name + '.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(1) })))
      await page.click('#start')
      await page.waitForSelector('#b:enabled')
      assert.ok(await page.locator('#prompt').isVisible(), id + ' prompt')
      if (await page.locator('#scale').isVisible()) {
        await page.press('#scale', 'Enter')
        assert.equal(await page.textContent('#feedback'), '', id + ' must reject keyboard submission before B')
      } else {
        assert.equal(await page.locator('#choices button:visible,button[id$=Confirm]:visible').first().isDisabled(), true, id)
      }
      await page.click('#b')
      await page.waitForSelector('#listenHint[hidden]', { state: 'attached' })
      if (['compressionist', 'reverbonist', 'eqMirror', 'balanceMemory'].includes(id)) {
        const panel = { compressionist: 'compression', reverbonist: 'reverbonist', eqMirror: 'mirror', balanceMemory: 'balance' }[id]
        const input = page.locator('#' + panel + 'Panel input:not([disabled]),#' + panel + 'Panel select').first()
        await input.evaluate(input => {
          if (input.tagName === 'SELECT') input.selectedIndex = (input.selectedIndex + 1) % input.options.length
          else input.value = String(Number(input.value) + Number(input.step || 1))
          input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
        })
        assert.equal(await page.locator('#' + panel + 'Confirm').isDisabled(), true, id + ' must audition changed controls')
        await page.click('#b')
        await page.waitForSelector('#' + panel + 'Confirm:enabled')
      }
      if (await page.locator('#scale').isVisible()) await page.press('#scale', 'Enter')
      else await page.locator('#choices button:visible,button[id$=Confirm]:visible').first().click()
      assert.match(await page.textContent('#feedback'), /\d+\/100 ham puan/, id)
      await page.click('#quit')
      assert.match(await page.textContent('#score'), /\d+\/100 puan/, id)
      if (id === 'sprint') assert.ok(Number((await page.textContent('#score')).match(/^(\d+)/)[1]) <= 10)
      const records = await page.evaluate(() => JSON.parse(localStorage.getItem('earlab.progress.v1')))
      assert.equal(records.at(-1).module, id)
      assert.equal(records.at(-1).answers, 1)
      const saved = records.at(-1)
      const expected = Math.round(Math.max(0, (saved.raw - saved.blind) / (100 - saved.blind) * 100) * (id === 'sprint' ? 0.1 : 1))
      assert.equal(saved.score, expected, id + ' corrected score')
      assert.equal(saved.points, expected, id + ' earned points')
      assert.equal(await page.evaluate(() => Number(localStorage.getItem('earlab.total-points'))),
        1234 + records.reduce((sum, r) => sum + r.points, 0), id + ' legacy total preserved')
      await page.click('#again')
      assert.match(await page.textContent('#historySummary'), /1 kayıtlı tur/, id)
      console.log(id + ': prompt, listening gate, submission, history OK')
    }
    const count = await page.evaluate(() => JSON.parse(localStorage.getItem('earlab.progress.v1')).length)
    await page.reload()
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('earlab.progress.v1')).length), count)
    await page.evaluate(() => {
      const records = JSON.parse(localStorage.getItem('earlab.progress.v1'))
      const base = records.find(r => r.module === 'eq')
      for (let i = 0; i < 3; i++) records.push({ ...base, completed: true, score: 85, answers: 10, date: new Date(Date.now() + i).toISOString() })
      localStorage.setItem('earlab.progress.v1', JSON.stringify(records))
    })
    await page.click('[data-module="eq"]')
    assert.equal(await page.inputValue('#level'), '1', 'three good rounds should promote difficulty')
    await page.evaluate(() => {
      const slider = document.getElementById('level')
      slider.value = '2'
      slider.dispatchEvent(new Event('input', { bubbles: true }))
    })
    assert.equal(await page.isChecked('#adaptive'), false, 'manual difficulty overrides adaptation')
    await page.click('#start')
    await page.waitForSelector('#b:enabled')
    await page.click('#quit')
    assert.match(await page.textContent('#score'), /Hiç soru yanıtlamadın/)
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('earlab.progress.v1')).length), count + 3, 'empty round must not enter history')
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
