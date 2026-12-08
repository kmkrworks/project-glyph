import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const url = process.argv[2] ?? 'http://127.0.0.1:4173/'
const browser = await chromium.launch()
await mkdir('docs/assets', { recursive: true })
await mkdir('public/assets', { recursive: true })

try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1130 }, reducedMotion: 'reduce' })
  await desktop.goto(url, { waitUntil: 'networkidle' })
  await desktop.evaluate(() => document.fonts.ready)
  await desktop.screenshot({ path: 'docs/assets/desktop.png' })

  const social = await browser.newPage({ viewport: { width: 1200, height: 790 }, reducedMotion: 'reduce' })
  await social.goto(url, { waitUntil: 'networkidle' })
  await social.evaluate(() => document.fonts.ready)
  await social.screenshot({ path: 'public/assets/social-preview.png', clip: { x: 0, y: 0, width: 1200, height: 630 } })
  const canonical = await social.locator('link[rel="canonical"]').getAttribute('href')
  const cardBase = new URL(canonical ?? url)
  if (cardBase.href !== url) {
    await social.route(cardBase.href + '**', async route => {
      const requested = new URL(route.request().url())
      const local = new URL(requested.pathname.slice(cardBase.pathname.length) + requested.search, url)
      const response = await social.request.get(local.href)
      await route.fulfill({ response })
    })
  }
  await social.goto(new URL('?view=benchmark&t=o200k_base&base=eng_Latn&lang=tam_Taml#benchmark', cardBase).href)
  const section = social.getByRole('region', { name: 'Global benchmark' })
  await section.getByRole('button', { name: 'Share result' }).click()
  const card = social.waitForEvent('download')
  await social.getByRole('button', { name: 'Square PNG' }).click()
  await (await card).saveAs('docs/assets/tamil-benchmark-card.png')

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true,
    hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await phone.goto(url, { waitUntil: 'networkidle' })
  await phone.evaluate(() => document.fonts.ready)
  await phone.screenshot({ path: 'docs/assets/mobile.png' })
  console.log('Captured desktop, mobile, Open Graph and benchmark card PNGs.')
} finally {
  await browser.close()
}
