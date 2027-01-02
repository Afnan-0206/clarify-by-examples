import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import test from 'node:test'
import {readDecision} from '../skills/clarify-by-example/scripts/decision.mjs'

const require = createRequire(import.meta.url)
const playground = new URL('../docs/index.html', import.meta.url).href
const chromeBin = process.env.CLARIFY_PLAYGROUND_CHROME_BIN
const skip = !chromeBin && 'Set CLARIFY_PLAYGROUND_CHROME_BIN to run the optional offline Chromium checks.'
const allOrders = Array.from({length: 32}, (_, i) => i + 1)
const tickets = [
  ['orders.export', [allOrders, allOrders.slice(10, 20)]],
  ['contacts.winner', ['B', 'A']],
  ['cart.discount', [0, 950]],
  ['orders.cutoff', [['A'], ['A', 'B']]],
]

for (const width of [360, 1280]) {
  test(`offline playground: keyboard choices and downloads at ${width}px`, {skip, timeout: 120_000}, async t => {
    const {chromium} = require('playwright-core')
    const browser = await chromium.launch({executablePath: chromeBin})
    t.after(() => browser.close())
    const context = await browser.newContext({viewport: {width, height: 800}, offline: true})
    const page = await context.newPage()
    page.setDefaultTimeout(5_000)
    // Exercise the application's manual-copy path without using a real system clipboard.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {writeText: async () => { throw new DOMException('Denied', 'NotAllowedError') }}
      })
    })
    await page.goto(playground)

    const nav = page.locator('nav button')
    const choices = page.locator('#choices button')
    const byId = id => page.locator('#' + id)
    const unsure = byId('unsure'), copy = byId('copy'), prompt = byId('prompt'), sample = byId('sample')
    const isFocused = el => el.evaluate(node => {
      const style = getComputedStyle(node)
      return node === document.activeElement && node.matches(':focus-visible') &&
        style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
    })
    async function tabTo(el, key = 'Tab') {
      await page.keyboard.press(key)
      assert.ok(await isFocused(el), `Expected keyboard focus after ${key} on ${el}`)
    }
    async function seek(el, key) {
      for (let n = 0; n < 30 && !await isFocused(el); n++) await page.keyboard.press(key)
      assert.ok(await isFocused(el), `Cannot reach ${el} using ${key}`)
    }
    async function pressed(el, value) {
      assert.equal(await el.getAttribute('aria-pressed'), String(value))
    }
    async function download(id, expected, activate) {
      const [file] = await Promise.all([page.waitForEvent('download'), activate()])
      assert.equal(file.suggestedFilename(), id + '.demo.json')
      const record = JSON.parse(await readFile(await file.path(), 'utf8'))
      assert.equal(record.id, id + '.demo')
      assert.deepEqual(record.cases[0].expected, expected)
    }

    assert.equal(await nav.count(), tickets.length)
    for (const [i, [id, expected]] of tickets.entries()) {
      await seek(nav.nth(i), i === 0 ? 'Tab' : 'Shift+Tab')
      await page.keyboard.press('Enter')
      assert.ok(await isFocused(nav.nth(i)))
      assert.equal(await page.locator('nav [aria-pressed=true]').count(), 1)
      await pressed(nav.nth(i), true)
      await pressed(unsure, false)
      assert.equal(await page.locator('#choices [aria-pressed=true]').count(), 0)
      assert.equal(await byId('output').isVisible(), false)
      assert.equal(await sample.isVisible(), false)
      assert.equal(await copy.isVisible(), false)
      assert.equal(await prompt.inputValue(), '')
      assert.equal(await byId('status').textContent(), '')
      for (let j = i + 1; j < tickets.length; j++) await tabTo(nav.nth(j))
      await tabTo(choices.nth(0))

      for (const rule of [0, 1]) {
        await page.keyboard.press(rule === 0 ? 'Enter' : 'Space')
        assert.ok(await isFocused(choices.nth(rule)))
        await pressed(choices.nth(rule), true)
        await pressed(choices.nth(1 - rule), false)
        await pressed(unsure, false)
        assert.ok(await sample.isVisible())
        assert.ok(await copy.isVisible())
        if (rule === 0) await tabTo(choices.nth(1))
        await tabTo(unsure)
        await tabTo(copy)
        await tabTo(prompt)
        await tabTo(sample)
        await download(id, expected[rule], () => page.keyboard.press('Enter'))
        assert.ok(await isFocused(sample))
        await tabTo(prompt, 'Shift+Tab')
        await tabTo(copy, 'Shift+Tab')
        await tabTo(unsure, 'Shift+Tab')
        if (rule === 0) await tabTo(choices.nth(1), 'Shift+Tab')
      }

      await page.keyboard.press('Enter')
      assert.ok(await isFocused(unsure))
      await pressed(unsure, true)
      assert.equal(await page.locator('#choices [aria-pressed=true]').count(), 0)
      assert.equal(await sample.isVisible(), false)
      assert.match(await prompt.inputValue(), /decision open/i)
      await tabTo(copy)
      await page.keyboard.press('Enter')
      assert.ok(await isFocused(prompt))
      assert.equal(await byId('status').textContent(), 'Text selected. Use your device’s Copy command.')
      assert.ok(await prompt.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length))
      await tabTo(page.getByText('Try your own ticket', {exact: true}))
      if (i + 1 < tickets.length && i % 2 === 0) {
        // Switch away from both a confirmed rule and an unsure decision.
        await seek(choices.nth(0), 'Shift+Tab')
        await page.keyboard.press('Enter')
        await pressed(choices.nth(0), true)
        await pressed(unsure, false)
        assert.ok(await sample.isVisible())
      }
    }

    // Mouse users still get the same export; no stored decisions or live services.
    await nav.first().click()
    await choices.first().click()
    await download(tickets[0][0], allOrders, () => sample.click())
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  })
}

for (const width of [360, 1280]) {
  test(`offline editor: load and re-export a decision at ${width}px`, {skip, timeout: 60_000}, async t => {
    const {chromium} = require('playwright-core')
    const browser = await chromium.launch({executablePath: chromeBin})
    t.after(() => browser.close())
    const page = await browser.newPage({viewport: {width, height: 800}, offline: true})
    page.setDefaultTimeout(3_000)
    await page.goto(playground)
    const el = id => page.locator('#' + id)
    await page.getByText('Try your own ticket', {exact:true}).press('Enter')
    for (const [id, value] of Object.entries({custom:'Ticket stays', rule:'Old rule', example:'Plain example', preserve:'Plain control'})) {
      await el(id).fill(value)
    }
    await el('brief').press('Enter')
    const oldBrief = await el('briefText').inputValue()
    await page.locator('#advanced summary').press('Enter')
    const picker = page.getByLabel('Open a saved decision JSON')
    await page.keyboard.press('Tab')
    assert.ok(await picker.evaluate(node => node === document.activeElement && node.matches(':focus-visible')))
    await el('key').fill('old.id')
    await el('cases').fill('Unfinished example')
    const record = {id:'import.demo',rule:'  First line\r\nSecond line  ',cases:[
      {name:'falsy',input:{values:[false, 0, null]},expected:false},
      {name:'control',input:[{key:'value'}],expected:null},
    ]}
    const file = text => ({name:'decision.json',mimeType:'application/json',buffer:Buffer.from(text)})
    const pick = async text => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'),picker.press('Enter')])
      await chooser.setFiles(file(text))
    }
    const status = el('message')
    async function untouched() {
      assert.equal(await el('key').inputValue(),'old.id')
      assert.equal(await el('rule').inputValue(),'Old rule')
      assert.equal(await el('cases').inputValue(),'Unfinished example')
      assert.equal(await el('briefText').inputValue(),oldBrief)
    }
    await picker.setInputFiles([])
    await untouched()
    for (const invalid of ['{',JSON.stringify({...record,cases:[]}),JSON.stringify(record).replace('false,0,null','false,9007199254740992,null')]) {
      await pick(invalid)
      await status.filter({hasText:/not loaded/i}).waitFor()
      await untouched()
    }
    await page.evaluate(() => {window.originalFileText = File.prototype.text; File.prototype.text = () => Promise.reject(new Error('read failed'))})
    await pick(JSON.stringify(record))
    await status.filter({hasText:/could not read/i}).waitFor()
    await untouched()
    await page.evaluate(() => {File.prototype.text = window.originalFileText})
    page.once('dialog', dialog => dialog.dismiss())
    await pick(JSON.stringify(record))
    await status.filter({hasText:/unchanged/i}).waitFor()
    await untouched()
    page.once('dialog', dialog => dialog.accept())
    await pick(JSON.stringify(record))
    await status.filter({hasText:/loaded the decision/i}).waitFor()
    assert.equal(await el('briefText').inputValue(),'')
    assert.equal(await el('briefBox').isVisible(),false)
    for (const [id,value] of Object.entries({custom:'Ticket stays',example:'Plain example',preserve:'Plain control'})) {
      assert.equal(await el(id).inputValue(),value)
    }
    const [download] = await Promise.all([page.waitForEvent('download'),el('save').press('Enter')])
    assert.equal(download.suggestedFilename(),record.id+'.json')
    assert.deepEqual(readDecision(await download.path()),record)
    // An ordinary edit must not resurrect the originally imported rule on download.
    await el('rule').fill('New rule')
    const [edited] = await Promise.all([page.waitForEvent('download'),el('save').press('Enter')])
    assert.equal(readDecision(await edited.path()).rule,'New rule')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  })
}
