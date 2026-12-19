import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
const live = process.argv.includes('--live')
const server = createServer(async (req, res) => {
  const path = req.url.slice(6) || 'index.html'
  try {
    if (!/^([a-z]+\/)?[a-z]+\.[a-z]+$/.test(path)) throw Error()
    const file = await readFile(path)
    res.setHeader(
      'Content-Type',
      {
        js: 'text/javascript',
        html: 'text/html',
        css: 'text/css',
        svg: 'image/svg+xml',
        webmanifest: 'application/manifest+json',
      }[path.split('.').pop()],
    )
    res.end(file)
  } catch {
    res.writeHead(404).end()
  }
})
server.listen(0, '127.0.0.1')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    timezoneId: 'America/New_York',
    serviceWorkers: live ? 'allow' : 'block',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  if (!live) {
    await page.clock.install({ time: new Date('2026-12-19T13:32:00Z') })
    await page.route('https://apidatos.ree.es/**', (route) =>
      route.fulfill({
        json: fixture(
          new URL(route.request().url()).searchParams
            .get('start_date')
            .slice(0, 10),
        ),
      }),
    )
  }
  await page.goto('http://127.0.0.1:' + server.address().port + '/llum/')
  await page.waitForSelector('#today .now', { timeout: 20000 }).catch(() => {})
  console.log(await page.locator('#live').innerText(), errors)
  for (const [width, height] of [
    [1280, 800],
    [1024, 600],
    [800, 480],
    [800, 1280],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.screenshot({
      path: (live ? '/tmp/live' : 'docs/') + width + 'x' + height + '.png',
      fullPage: true,
    })
    const size = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ])
    console.log(size)
    assert(size[0] <= width && (width < height || size[1] <= height))
  }
  assert.equal(await page.locator('#today .now').count(), 1)
  await page.locator('.now').click()
  await page.waitForSelector('#tip')
  await page.locator('button.stat').click()
  await page.waitForSelector('dialog')
  await page.locator('form button').click()
  if (!live) {
    assert.equal(await page.locator('.bar').count(), 48)
    await page.context().setOffline(true)
    await page.clock.fastForward('10:00:00')
    assert.match(await page.locator('#status').innerText(), /Sin conexión/)
    assert.equal(await page.locator('#tom .bar').count(), 0)
    assert.equal(await page.locator('#today .bar').count(), 24)
    await page.context().setOffline(false)
    await page.waitForSelector('#tom .bar')
  } else {
    console.log(await page.locator('#status').innerText())
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await page.context().setOffline(true)
    await page.reload()
    await page.waitForSelector('#today .now')
  }
  if (!live) {
    await page.evaluate(async () => {
      const { render } = await import('./js/ui.js')
      const { hours } = await import('./js/prices.js')
      const rows = hours('2026-10-25').map((t, i) => ({
        t,
        v: i === 2 ? -20 : i === 3 ? 0 : 100,
      }))
      render(rows[3].t, { rows }, null)
    })
    assert.equal(await page.locator('#today .bar').count(), 25)
    assert.match(
      await page.locator('.now').getAttribute('aria-label'),
      /02:00 B/,
    )
    assert.match(await page.locator('.pending').innerText(), /pendientes/)
    const negative = await page.locator('.bar b').nth(2).boundingBox()
    const positive = await page.locator('.bar b').first().boundingBox()
    assert(negative.y >= positive.y + positive.height - 1)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
