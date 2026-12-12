import { expect, test } from '@playwright/test'
import { backupJson, choose, dismissWelcome, importBackup, mockNetwork, recipe } from './helpers'

test.beforeEach(async ({ page }) => {
  await mockNetwork(page)
})

test('funciona sin internet después de la primera visita', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Panqueques/ })).toBeVisible()
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    return reg.active?.state
  })
  // Visit the lazy screens once so their chunks are cached too (they are precached anyway).
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('link', { name: /Panqueques/ })).toBeVisible()
  await page.getByRole('link', { name: /Panqueques/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Panqueques (ejemplo)' })).toBeVisible()
  await page.goto('/ajustes')
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
  await context.setOffline(false)
})

test('la PWA es instalable (manifest + service worker, sin errores de Chrome)', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest.short_name).toBe('Cucharita')
  expect(manifest.display).toBe('standalone')
  expect(manifest.share_target.action).toBe('/compartir')
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  const client = await page.context().newCDPSession(page)
  const { installabilityErrors } = await client.send('Page.getInstallabilityErrors')
  // Playwright contexts are incognito-like; that is the only acceptable error.
  expect(installabilityErrors.filter((e) => e.errorId !== 'in-incognito')).toEqual([])
})

test('modo oscuro: sigue al sistema y se puede forzar desde Ajustes', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' })
  const page = await ctx.newPage()
  await mockNetwork(page)
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/dark/)
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg).toBe('rgb(23, 17, 13)')
  await page.goto('/ajustes')
  await choose(page, 'Claro')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await ctx.close()
})

test('500 recetas: la búsqueda sigue siendo instantánea', async ({ page }) => {
  test.setTimeout(90_000)
  const words = [
    'pollo',
    'carne',
    'arroz',
    'lentejas',
    'fideos',
    'papas',
    'zapallo',
    'atún',
    'queso',
    'huevo',
  ]
  const many = Array.from({ length: 500 }, (_, i) =>
    recipe({
      title: `Receta ${i} de ${words[i % 10]}`,
      tags: [words[(i + 3) % 10]!],
      lines: Array.from(
        { length: 10 },
        (_, j) => `${j + 1} tazas de ${words[(i + j) % 10]} número ${j}`,
      ),
    }),
  )
  await importBackup(page, backupJson(many), /500 recetas nuevas/)
  await page.goto('/')
  await dismissWelcome(page)
  await expect(page.getByText('501 recetas')).toBeVisible()
  const box = page.getByRole('searchbox', { name: 'Buscar recetas' })
  const t0 = Date.now()
  await box.pressSequentially('zapallo', { delay: 30 })
  await expect(page.getByText(/^\d+ recetas de 501$/)).toBeVisible({ timeout: 15_000 })
  const elapsed = Date.now() - t0 - 7 * 30
  expect(elapsed).toBeLessThan(1500)
  const perQuery = await page.evaluate(async () => {
    const input = document.querySelector('input[type=search]') as HTMLInputElement
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    const t = performance.now()
    for (const q of ['a', 'ar', 'arr', 'arro', 'arroz']) {
      setter.call(input, q)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise((r) => requestAnimationFrame(() => r(null)))
    }
    return (performance.now() - t) / 5
  })
  expect(perQuery).toBeLessThan(200)
  await expect(page.getByRole('button', { name: /Ver más recetas/ })).toBeVisible()
})

test('título larguísimo no rompe la tarjeta ni el detalle', async ({ page }) => {
  const long = 'Fideos ' + 'larguísimos '.repeat(30) + 'super'.repeat(15) + ' con salsa'
  await page.goto('/guardar')
  await page.getByRole('textbox', { name: 'Título' }).fill(long)
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflow).toBe(false)
  await page.goto('/')
  const overflowList = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflowList).toBe(false)
})

test('receta inexistente muestra un mensaje amable', async ({ page }) => {
  await page.goto('/receta/no-existe')
  await expect(page.getByRole('heading', { name: 'No encontramos esta receta' })).toBeVisible()
})

test('una ruta desconocida vuelve al inicio', async ({ page }) => {
  await page.goto('/cualquier/cosa')
  await expect(page).toHaveURL(/\/$/)
})
