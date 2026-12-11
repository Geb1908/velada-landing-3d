// Renderiza los fotogramas clave del 3D con el mismo motor del sitio.
// Uso: node scripts/render-keyframes.cjs <baseUrl> <outDir> [ids...]
const { chromium } = require('playwright')
;(async () => {
  const [, , base = 'http://localhost:5173', out = 'public/keyframes', ...ids] = process.argv
  const list = ids.length ? ids : ['A0', 'A1', 'B0', 'B1', 'C0', 'C1']
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  for (const id of list) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    page.on('pageerror', (e) => console.log(id, 'ERR', e.message))
    await page.goto(`${base}/?keyframe=${id}`)
    await page.waitForFunction(() => window.__veladaReady === true, null, { timeout: 120000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}/render-${id}.png` })
    console.log('ok', id)
    await page.close()
  }
  await browser.close()
})()
