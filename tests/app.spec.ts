import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import type { Encoding, RawToken } from '../src/data'

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/parity.json', import.meta.url), 'utf8')) as
  { encoding: Encoding; text: string; tokens: RawToken[] }[]

test('default chart and runnable playground comparison', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The AILanguage Tax')
  const board = page.getByRole('region', { name: 'Language playground' })
  const tamil = board.getByRole('article', { name: 'Tamil comparison' })
  await expect(tamil.getByText('36', { exact: true })).toBeVisible()
  await board.getByRole('combobox', { name: 'Tokenizer', exact: true }).selectOption('r50k_base')
  await expect(tamil.getByText('36', { exact: true })).toHaveCount(0)
  await expect(tamil.locator('.token-count-line strong')).toHaveText(/^[1-9]\d*$/, { timeout: 20_000 })
  await tamil.getByText('Inspect tokens', { exact: true }).click()
  const first = tamil.getByRole('button', { name: /^Token 1,/ })
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(tamil.getByRole('button', { name: /^Token 2,/ })).toBeFocused()
  await expect(tamil.getByRole('group', { name: 'Tamil token boundaries' })).toBeVisible()
  await board.getByRole('combobox', { name: 'Baseline language' }).selectOption('hin_Deva')
  await expect(board.getByRole('article', { name: 'Hindi comparison' }).getByText('Baseline', { exact: true })).toBeVisible()
  await board.getByRole('button', { name: 'Add language' }).click()
  await board.getByRole('combobox', { name: 'Add a language' }).selectOption('arb_Arab')
  const arabic = board.getByRole('article', { name: 'Arabic (MSA) comparison' })
  await expect(arabic.locator('.sentence')).toHaveAttribute('dir', 'rtl')
  await expect(arabic.locator('.token-count-line strong')).toHaveText(/^[1-9]\d+$/)
  expect(errors).toEqual([])
})

test('custom UTF-8 decoding happens locally and results export without private text', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => requests.push(request.url() + (request.postData() ?? '')))
  await page.goto('/#playground')
  await page.getByRole('button', { name: 'Custom text' }).click()
  await page.getByRole('textbox', { name: 'English text' }).fill('private-marker-2746 👩🏾‍🔬')
  await page.getByRole('textbox', { name: 'Tamil text' }).fill('தமிழ் 👩🏾‍🔬')
  const tamil = page.getByRole('article', { name: 'Tamil comparison' })
  await expect(tamil.locator('.token-count-line strong')).toHaveText('9', { timeout: 20_000 })
  await tamil.getByText('Inspect tokens').click()
  await expect(tamil.getByRole('button', { name: /UTF-8 fragment/ }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Share result' }).click()
  await expect(page.getByRole('button', { name: 'Copy link' })).toHaveCount(0)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Landscape PNG' }).click()
  expect((await download).suggestedFilename()).toBe('glyph-custom-landscape.png')
  expect(requests.every(request => !request.includes('private-marker-2746'))).toBeTruthy()
})

test('filters, benchmark distribution, pricing and context update through their normal controls', async ({ page }) => {
  await page.goto('/#benchmark')
  await page.getByRole('searchbox', { name: 'Search languages' }).fill('Tamil')
  await page.getByRole('button', { name: /Tamil தமிழ்/ }).click()
  await expect(page.getByRole('heading', { name: 'Tamil vs. English' })).toBeVisible()
  await expect(page.getByText('Mean sentence ratio', { exact: true })).toBeVisible()
  await page.getByRole('combobox', { name: 'Benchmark baseline' }).selectOption('hin_Deva')
  await expect(page.getByRole('heading', { name: 'Tamil vs. Hindi' })).toBeVisible()
  await page.getByRole('button', { name: 'Share result' }).last().click()
  const square = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Square PNG' }).click()
  expect((await square).suggestedFilename()).toBe('glyph-benchmark-square.png')
  await page.getByRole('button', { name: 'Close share dialog' }).click()
  const previous = await page.locator('.sim-callout strong').innerText()
  await page.getByRole('spinbutton', { name: 'Requests per day' }).fill('200000')
  await expect(page.locator('.sim-callout strong')).not.toHaveText(previous)
  await page.getByRole('combobox', { name: 'Token budget' }).selectOption('custom')
  await page.getByRole('spinbutton', { name: 'Custom token budget' }).fill('2000')
  await expect(page.getByText('2,000 input tokens', { exact: true })).toBeVisible()
})

test('shared examples restore URL parameters and handle unavailable ids', async ({ page }) => {
  await page.goto('/?t=cl100k_base&base=hin_Deva&langs=hin_Deva,tam_Taml&lang=tam_Taml&e=380#playground')
  const board = page.getByRole('region', { name: 'Language playground' })
  await expect(board.getByRole('combobox', { name: 'Tokenizer', exact: true })).toHaveValue('cl100k_base')
  await expect(board.getByRole('combobox', { name: 'Baseline language' })).toHaveValue('hin_Deva')
  await expect(board.getByRole('article')).toHaveCount(2)
  await page.goto('/?t=bogus&base=constructor&langs=invalid&e=9999#playground')
  await expect(board.getByRole('combobox', { name: 'Tokenizer', exact: true })).toHaveValue('o200k_base')
})

test('keyboard, responsive layout and accessibility checks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  const menu = page.getByRole('button', { name: 'Open menu' })
  await menu.click()
  await page.getByRole('navigation').getByRole('link', { name: 'Benchmark' }).click()
  await expect(page.getByRole('navigation')).toBeHidden()
  await expect(page.getByRole('searchbox', { name: 'Search languages' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(result.violations.map(item => [item.id, ...item.nodes.map(node => node.target)])).toEqual([])
  await page.getByRole('button', { name: 'Use light theme' }).click()
  const light = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(light.violations.map(item => [item.id, ...item.nodes.map(node => node.target)])).toEqual([])
  for (const width of [320, 375, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('benchmark asset errors are recoverable', async ({ page }) => {
  await page.route('**/benchmarks/flores200-devtest.json', route => route.abort(), { times: 1 })
  await page.goto('/#benchmark')
  const benchmark = page.getByRole('region', { name: 'Global benchmark' })
  await benchmark.getByRole('button', { name: 'Try again' }).click()
  await expect(benchmark.getByRole('searchbox')).toBeVisible()
})

test('the production browser worker matches every Python token ID and byte fixture', async ({ page }) => {
  const workerRequest = page.waitForRequest(request => /tokenizer\.worker-.*\.js$/.test(request.url()))
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Tokenizer', exact: true }).selectOption('cl100k_base')
  const workerUrl = (await workerRequest).url()
  const actual = await page.evaluate(async ({ url, inputs }) => {
    const worker = new Worker(url, { type: 'module' })
    try {
      return await new Promise((resolve, reject) => {
        const results: unknown[] = []
        worker.addEventListener('error', event => reject(new Error(event.message)), { once: true })
        worker.addEventListener('message', ({ data }) => {
          if (data.error) { reject(new Error(data.error)); return }
          results[data.id] = data.tokens.text
          if (results.filter(Boolean).length === inputs.length) resolve(results)
        })
        inputs.forEach((input, id) => worker.postMessage({ id, encoding: input.encoding, texts: { text: input.text } }))
      })
    } finally {
      worker.terminate()
    }
  }, { url: workerUrl, inputs: fixtures.map(({ encoding, text }) => ({ encoding, text })) })
  expect(actual).toEqual(fixtures.map(item => item.tokens))
})
