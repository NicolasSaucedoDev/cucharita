import { test, type Page } from '@playwright/test'
import { SAMPLE_RECIPES, backupJson, importBackup, mockNetwork } from './helpers'

// Visual review helper: run with SCREENSHOTS=1. Images go to screenshots/<project>/<scheme>/.
test.skip(!process.env.SCREENSHOTS, 'only when SCREENSHOTS=1')

async function shoot(page: Page, dir: string, name: string, fullPage = false) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage })
}

for (const scheme of ['light', 'dark'] as const) {
  test(`capturas · ${scheme}`, async ({ browser }, info) => {
    test.setTimeout(120_000)
    const project = info.project.name
    const dir = `screenshots/${project}/${scheme === 'light' ? 'claro' : 'oscuro'}`
    const ctx = await browser.newContext({ ...info.project.use, colorScheme: scheme })
    const page = await ctx.newPage()
    await mockNetwork(page)

    await page.goto('/')
    await shoot(page, dir, '01-primer-uso')
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    await page
      .getByRole('status')
      .waitFor({ state: 'hidden', timeout: 8000 })
      .catch(() => {})
    await page.goto('/')
    await page.getByRole('button', { name: 'Entendido' }).click()
    await shoot(page, dir, '02-recetas')
    await page.getByRole('searchbox', { name: 'Buscar recetas' }).fill('arroz')
    await shoot(page, dir, '03-buscar-arroz')
    await page.goto('/?q=zzz')
    await shoot(page, dir, '04-sin-resultados')

    await page.goto('/')
    await page.getByRole('link', { name: /Guiso de lentejas/ }).click()
    await shoot(page, dir, '05-detalle')
    await page.getByRole('button', { name: '×½, la mitad' }).click()
    await shoot(page, dir, '06-detalle-mitad-completo', true)
    await page.getByRole('button', { name: 'Escalar según carne picada' }).click()
    await page.getByRole('dialog').getByRole('textbox').fill('300')
    await shoot(page, dir, '07-escalar-ingrediente')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Cocinar' }).click()
    await page.getByRole('checkbox').first().click()
    await shoot(page, dir, '08-modo-cocina')
    await page.getByRole('button', { name: 'Terminar' }).click()
    await shoot(page, dir, '09-terminar')
    await page.keyboard.press('Escape')
    await page.goBack()
    await page.getByRole('button', { name: 'Editar receta' }).click()
    await shoot(page, dir, '10-editar-completo', true)

    await page.goto('/guardar')
    await shoot(page, dir, '11-guardar-link')
    await page.getByRole('textbox', { name: 'Link' }).fill('https://www.youtube.com/watch?v=abc')
    await page.getByRole('textbox', { name: 'Título' }).focus()
    await shoot(page, dir, '12-guardar-link-completo')
    await page
      .locator('label')
      .filter({ hasText: /^\s*Texto\s*$/ })
      .click()
    await page
      .getByRole('textbox', { name: 'Pegá la receta' })
      .fill('Ingredientes:\n2 tazas de arroz\n1 cebolla\nPreparación:\nRehogar.')
    await shoot(page, dir, '13-guardar-texto')
    await page
      .locator('label')
      .filter({ hasText: /^\s*Fotos\s*$/ })
      .click()
    await shoot(page, dir, '14-guardar-fotos')
    await page.getByText('Más detalles').click()
    await shoot(page, dir, '15-guardar-detalles', true)

    await page.goto('/ajustes')
    await shoot(page, dir, '16-ajustes-completo', true)
    await page.getByRole('button', { name: 'Borrar todas las recetas' }).click()
    await shoot(page, dir, '17-borrar-todo')
    await page.goto('/ajustes/ayuda')
    await shoot(page, dir, '18-ayuda-completo', true)
    await page.goto('/receta/x')
    await shoot(page, dir, '19-no-existe')
    await ctx.close()
  })
}
