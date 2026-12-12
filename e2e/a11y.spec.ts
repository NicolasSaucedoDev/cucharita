import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { SAMPLE_RECIPES, backupJson, importBackup, mockNetwork } from './helpers'

const SCREENS: Array<{ name: string; open: (page: Page) => Promise<void> }> = [
  { name: 'recetas', open: async (p) => void (await p.goto('/')) },
  { name: 'buscar-sin-resultados', open: async (p) => void (await p.goto('/?q=zzzz')) },
  { name: 'guardar-link', open: async (p) => void (await p.goto('/guardar')) },
  {
    name: 'guardar-texto',
    open: async (p) => {
      await p.goto('/guardar')
      await p
        .locator('label')
        .filter({ hasText: /^\s*Texto\s*$/ })
        .click()
    },
  },
  {
    name: 'detalle-escalado',
    open: async (p) => {
      await p.goto('/')
      await p.getByRole('link', { name: /Guiso de lentejas/ }).click()
      await p.getByRole('button', { name: '×½, la mitad' }).click()
    },
  },
  {
    name: 'hoja-escalar',
    open: async (p) => {
      await p.goto('/')
      await p.getByRole('link', { name: /Guiso de lentejas/ }).click()
      await p.getByRole('button', { name: /Escalar según lentejas/ }).click()
    },
  },
  {
    name: 'editar',
    open: async (p) => {
      await p.goto('/')
      await p.getByRole('link', { name: /Guiso de lentejas/ }).click()
      await p.getByRole('button', { name: 'Editar receta' }).click()
    },
  },
  {
    name: 'cocina',
    open: async (p) => {
      await p.goto('/')
      await p.getByRole('link', { name: /Guiso de lentejas/ }).click()
      await p.getByRole('button', { name: 'Cocinar' }).click()
      await p.getByRole('checkbox').first().click()
    },
  },
  { name: 'ajustes', open: async (p) => void (await p.goto('/ajustes')) },
  { name: 'ayuda', open: async (p) => void (await p.goto('/ajustes/ayuda')) },
]

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe · ${scheme}`, () => {
    test.use({ colorScheme: scheme })

    test('pantallas principales sin violaciones serias ni críticas', async ({ page }) => {
      test.setTimeout(120_000)
      await mockNetwork(page)
      await importBackup(page, backupJson(SAMPLE_RECIPES()))
      const report: string[] = []
      for (const screen of SCREENS) {
        await screen.open(page)
        await page.waitForTimeout(300)
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
          .analyze()
        for (const v of results.violations) {
          report.push(
            `${screen.name}: [${v.impact}] ${v.id} — ${v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join(' | ')}`,
          )
        }
      }
      const blocking = report.filter((r) => /\[(critical|serious)\]/.test(r))
      expect(blocking, report.join('\n')).toEqual([])
      expect(report, 'minor/moderate issues').toEqual([])
    })
  })
}
