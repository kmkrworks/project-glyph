import { chromium } from '@playwright/test'

const url = process.argv[2] ?? 'http://127.0.0.1:4173/'
const browser = await chromium.launch()

try {
  const samples = []
  for (let iteration = 0; iteration < 5; iteration++) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      window.glyphLcp = 0
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.glyphLcp = entry.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    })
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => window.glyphLcp > 0)
    const load = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0]
      const resources = performance.getEntriesByType('resource')
      return {
        lcp: Math.round(window.glyphLcp), load: Math.round(navigation.loadEventEnd),
        resources: resources.map(item => new URL(item.name).pathname),
        transferBytes: resources.reduce((sum, item) => sum + item.transferSize, navigation.transferSize),
      }
    })
    const timer = performance.now()
    await page.getByRole('combobox', { name: 'Tokenizer', exact: true }).selectOption('r50k_base')
    await page.getByRole('article', { name: 'Tamil comparison' }).locator('.token-count-line strong').filter({ hasText: /^[1-9]\d+$/ }).waitFor()
    samples.push({ ...load, tokenizerMs: Math.round(performance.now() - timer) })
    await page.close()
  }
  const median = key => samples.map(item => item[key]).sort((a, b) => a - b)[2]
  console.log(JSON.stringify({
    browser: browser.version(), runs: samples.length, medianLcpMs: median('lcp'), medianLoadMs: median('load'),
    medianTransferBytes: median('transferBytes'), medianColdTokenizerSwitchMs: median('tokenizerMs'),
    initialResources: samples[0].resources,
  }, null, 2))
} finally {
  await browser.close()
}
