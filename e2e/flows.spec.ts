import { expect, test } from '@playwright/test'
import {
  SAMPLE_RECIPES,
  backupJson,
  bigPhoto,
  choose,
  dismissWelcome,
  importBackup,
  mockNetwork,
  navTo,
} from './helpers'

test.beforeEach(async ({ page }) => {
  await mockNetwork(page)
})

test.describe('F7 · primer uso', () => {
  test('muestra la bienvenida y una receta de ejemplo que se puede borrar', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: '¡Hola! Acá guardás tus recetas.' }),
    ).toBeVisible()
    await page.getByRole('link', { name: /Panqueques \(ejemplo\)/ }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Panqueques (ejemplo)' }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Borrar receta' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Receta borrada' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Todavía no tenés recetas' })).toBeVisible()
  })

  test('deshacer el borrado recupera la receta', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /Panqueques/ }).click()
    await page.getByRole('button', { name: 'Borrar receta' }).click()
    await page.getByRole('button', { name: 'Deshacer' }).click()
    await expect(page.getByRole('link', { name: /Panqueques/ })).toBeVisible()
  })
})

test.describe('F1 · guardar desde un link', () => {
  test('pega un link de YouTube, completa el título solo y guarda en pocos toques', async ({
    page,
  }) => {
    await page.goto('/')
    await dismissWelcome(page)
    const start = Date.now()
    await navTo(page, 'Guardar')
    await page
      .getByRole('textbox', { name: 'Link' })
      .fill('https://www.youtube.com/watch?v=abc123xyz')
    await expect(page.getByRole('textbox', { name: 'Título' })).toHaveValue(
      'Arroz con pollo al horno',
    )
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Arroz con pollo al horno' }),
    ).toBeVisible()
    expect(Date.now() - start).toBeLessThan(10_000)
    await expect(
      page.locator('header').getByRole('link', { name: /Ver en YouTube/ }),
    ).toHaveAttribute('href', /youtube\.com/)
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Arroz con pollo al horno/ })).toBeVisible()
  })

  test('el botón "Pegar link" lee el portapapeles', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/guardar')
    await page.evaluate(() =>
      navigator.clipboard.writeText('Mirá esto https://www.tiktok.com/@cocina/video/123 buenísimo'),
    )
    await page.getByRole('button', { name: 'Pegar link' }).click()
    await expect(page.getByRole('textbox', { name: 'Link' })).toHaveValue(
      'https://www.tiktok.com/@cocina/video/123',
    )
    await expect(page.getByRole('textbox', { name: 'Título' })).toHaveValue(
      'Fideos cremosos en 10 minutos',
    )
  })

  test('si no se puede leer el link, deja escribir el título y guarda igual', async ({ page }) => {
    await page.context().unrouteAll()
    await mockNetwork(page, { oembed: 'fail' })
    await page.goto('/guardar')
    await page.getByRole('textbox', { name: 'Link' }).fill('https://www.instagram.com/reel/xyz/')
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: /Receta de Instagram/ })).toBeVisible()
  })

  test('un link inválido muestra un error claro y no guarda', async ({ page }) => {
    await page.goto('/guardar')
    await page.getByRole('textbox', { name: 'Link' }).fill('esto no es un link')
    await expect(
      page.getByText('Esto no parece un link. Revisalo o pegalo de nuevo.'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Revisá el link' })).toBeVisible()
    await expect(page).toHaveURL(/\/guardar$/)
  })

  test('Compartir desde otra app (Web Share Target) precarga el link', async ({ page }) => {
    await page.goto(
      '/compartir?title=&text=' +
        encodeURIComponent('Te paso esta receta https://vm.tiktok.com/ZMabc/ re fácil'),
    )
    await expect(page).toHaveURL(/\/guardar$/)
    await expect(page.getByRole('textbox', { name: 'Link' })).toHaveValue(
      'https://vm.tiktok.com/ZMabc/',
    )
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Fideos cremosos en 10 minutos',
    )
  })

  test('el borrador se conserva al cambiar de sección', async ({ page }) => {
    await page.goto('/guardar')
    await page.getByRole('textbox', { name: 'Título' }).fill('Mi borrador')
    await navTo(page, 'Ajustes')
    await navTo(page, 'Guardar')
    await expect(page.getByRole('textbox', { name: 'Título' })).toHaveValue('Mi borrador')
  })
})

test.describe('F2 · guardar desde texto y fotos', () => {
  test('texto pegado: detecta ingredientes y pasos', async ({ page }) => {
    await page.goto('/guardar')
    await choose(page, 'Texto')
    await page
      .getByRole('textbox', { name: 'Pegá la receta' })
      .fill(
        'Budín de la abuela\nIngredientes:\n3 huevos\n1 taza de azúcar\n200 g de harina\nPreparación:\n1. Batir.\n2. Hornear 40 minutos.',
      )
    await expect(page.getByText('Detectamos 3 ingredientes y 2 pasos.')).toBeVisible()
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Budín de la abuela' })).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Ingredientes' }).getByText('200 g de harina'),
    ).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Pasos' }).getByText('Hornear 40 minutos.'),
    ).toBeVisible()
  })

  test('fotos muy grandes se comprimen y se guardan con portada', async ({ page }) => {
    const photo = await bigPhoto()
    expect(photo.length).toBeGreaterThan(2_000_000)
    await page.goto('/guardar')
    await choose(page, 'Fotos')
    await page.getByTestId('gallery-input').setInputFiles([
      { name: 'cuaderno-1.jpg', mimeType: 'image/jpeg', buffer: photo },
      { name: 'cuaderno-2.jpg', mimeType: 'image/jpeg', buffer: await bigPhoto(1200, 1600) },
    ])
    await expect(page.getByText('Preparando…')).toHaveCount(0, { timeout: 20_000 })
    await page.getByRole('textbox', { name: 'Título' }).fill('Pastafrola de mamá')
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Pastafrola de mamá' })).toBeVisible()
    const stored = await page.evaluate(async () => {
      const req = indexedDB.open('cucharita')
      const db: IDBDatabase = await new Promise((res) => (req.onsuccess = () => res(req.result)))
      const tx = db.transaction('images')
      const all: Array<{ blob: Blob; width: number; height: number }> = await new Promise((res) => {
        const r = tx.objectStore('images').getAll()
        r.onsuccess = () => res(r.result)
      })
      return all.map((i) => ({ size: i.blob.size, width: i.width, height: i.height }))
    })
    expect(stored).toHaveLength(2)
    for (const s of stored) {
      expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(1600)
      expect(s.size).toBeLessThan(1_000_000)
    }
    await expect(page.getByRole('list', { name: 'Más fotos' }).locator('img')).toHaveCount(1)
  })
})

test.describe('F3 · buscar', () => {
  test('buscar "arroz" encuentra por nombre, ingrediente y etiqueta, favoritas primero', async ({
    page,
  }) => {
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    await page.goto('/')
    await dismissWelcome(page)
    await page.getByRole('searchbox', { name: 'Buscar recetas' }).fill('ARRÓZ')
    const cards = page.getByRole('list', { name: 'Recetas' }).getByRole('listitem')
    await expect(cards).toHaveCount(3)
    await expect(cards.nth(0)).toContainText('Pollo al curry')
    await expect(cards.nth(0)).toContainText('Lleva: arroz basmati')
    await expect(cards.nth(1)).toContainText('Guarniciones')
    await expect(cards.nth(2)).toContainText('Arroz con pollo')
    await expect(page.getByText('3 recetas de 6')).toBeVisible()

    await page.getByRole('button', { name: 'Favoritas' }).click()
    await expect(cards).toHaveCount(1)
    await page.getByRole('button', { name: 'Borrar búsqueda' }).first().click()
    await page.getByRole('button', { name: 'Todas' }).click()
    await page.getByRole('searchbox', { name: 'Buscar recetas' }).fill('zzz')
    await expect(page.getByRole('heading', { name: /No encontramos recetas con/ })).toBeVisible()
  })
})

test.describe('F4 · escalar', () => {
  test('×½ ajusta cantidades, avisa en huevos y no escala "a gusto"', async ({ page }) => {
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    await page.goto('/')
    await dismissWelcome(page)
    await page.getByRole('link', { name: /Guiso de lentejas/ }).click()
    await page.getByRole('button', { name: '×½, la mitad' }).click()
    await expect(page.getByRole('spinbutton', { name: 'Porciones' })).toHaveValue('3')
    const list = page.getByRole('main')
    await expect(list.getByText('250 g de lentejas')).toBeVisible()
    await expect(list.getByText('¾ taza de caldo')).toBeVisible()
    await expect(list.getByText('1–2 huevos')).toBeVisible()
    await expect(list.getByText('500 g de carne picada')).toBeVisible()
    await expect(list.getByText('sal a gusto')).toBeVisible()
    await expect(list.getByText('1 pizca de pimentón')).toBeVisible()
    await expect(
      page.getByText('Los tiempos de cocción y el tamaño del molde no cambian'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Por qué este número' }).click()
    await expect(page.getByText(/Da 1,5/)).toBeVisible()
    await page.getByRole('button', { name: 'Volver a 6' }).click()
    await expect(list.getByText('500 g de lentejas')).toBeVisible()
  })

  test('escalar por ingrediente: "tengo solo 300 g de carne"', async ({ page }) => {
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    await page.goto('/')
    await dismissWelcome(page)
    await page.getByRole('link', { name: /Guiso de lentejas/ }).click()
    await page.getByRole('button', { name: 'Escalar según carne picada' }).click()
    const sheet = page.getByRole('dialog', { name: /carne picada/ })
    await sheet.getByRole('textbox', { name: 'Cantidad que tenés' }).fill('300')
    await expect(sheet.getByText(/×0,3/)).toBeVisible()
    await sheet.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('main').getByText('150 g de lentejas')).toBeVisible()
    await expect(page.getByRole('main').getByText('300 g de carne picada')).toBeVisible()
    // Scale survives a reload (kept in the URL).
    await page.reload()
    await expect(page.getByRole('main').getByText('300 g de carne picada')).toBeVisible()
  })

  test('escribir la cantidad de porciones', async ({ page }) => {
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    await page.goto('/')
    await page.getByRole('link', { name: /Guiso de lentejas/ }).click()
    await page.getByRole('spinbutton', { name: 'Porciones' }).fill('12')
    await expect(page.getByRole('main').getByText('1 kg de lentejas')).toBeVisible()
    await expect(page.getByRole('main').getByText('6 huevos')).toBeVisible()
  })
})

test.describe('F5 · modo cocina', () => {
  test('tacha ingredientes y pasos, respeta la escala y marca "La hice"', async ({ page }) => {
    await page.goto('/')
    await dismissWelcome(page)
    await page.getByRole('link', { name: /Panqueques/ }).click()
    await page.getByRole('button', { name: '×2, el doble' }).click()
    await page.getByRole('button', { name: 'Cocinar' }).click()
    await expect(page).toHaveURL(/cocinar\?x=2/)
    await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0)
    const first = page.getByRole('checkbox', { name: /4 tazas de leche/ })
    await first.click()
    await expect(first).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByText('1 de 6')).toBeVisible()
    // Progress survives leaving and coming back.
    await page.reload()
    await expect(page.getByRole('checkbox', { name: /4 tazas de leche/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await page.getByRole('button', { name: 'Letra más grande' }).click()
    await page.getByRole('button', { name: 'Terminar' }).click()
    await page.getByRole('button', { name: 'Sí, la hice' }).click()
    await expect(page.getByRole('radio', { name: 'La hice' })).toBeChecked()
  })
})

test.describe('F6 · copia de seguridad', () => {
  test('exportar → borrar todo → importar no pierde nada', async ({ page }) => {
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    // Add a photo recipe so images travel too.
    await page.goto('/guardar')
    await choose(page, 'Fotos')
    await page
      .getByTestId('gallery-input')
      .setInputFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await bigPhoto(800, 600) }])
    await expect(page.getByText('Preparando…')).toHaveCount(0, { timeout: 15_000 })
    await page.getByRole('textbox', { name: 'Título' }).fill('Con foto')
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Con foto' })).toBeVisible()

    await page.goto('/ajustes')
    await expect(page.getByText('Todavía no hiciste ninguna copia.')).toBeVisible()
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Descargar copia' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^cucharita-copia-\d{4}-\d{2}-\d{2}\.json$/)
    const path = await download.path()
    const { readFileSync } = await import('node:fs')
    const json = readFileSync(path!, 'utf8')
    const data = JSON.parse(json)
    expect(data.recipes).toHaveLength(7)
    expect(data.images).toHaveLength(1)
    await expect(page.getByText('Última copia: hoy.')).toBeVisible()

    await page.getByRole('button', { name: 'Borrar todas las recetas' }).click()
    const dialog = page.getByRole('dialog', { name: '¿Borrar todas las recetas?' })
    await expect(dialog.getByRole('button', { name: 'Borrar todo' })).toBeDisabled()
    await dialog.getByRole('textbox').fill('borrar')
    await dialog.getByRole('button', { name: 'Borrar todo' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: 'Se borraron todas las recetas.' }),
    ).toBeVisible()
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Todavía no tenés recetas' })).toBeVisible()

    await importBackup(page, json, /7 recetas nuevas/)
    await page.goto('/')
    await expect(page.getByText('7 recetas')).toBeVisible()
    await page.getByRole('link', { name: /Con foto/ }).click()
    await expect(page.getByRole('main').locator('img').first()).toHaveJSProperty('complete', true)
    const natural = await page
      .getByRole('main')
      .locator('img')
      .first()
      .evaluate((i: HTMLImageElement) => i.naturalWidth)
    expect(natural).toBe(800)

    // Importing again does not duplicate anything.
    await page.goto('/ajustes')
    await page
      .getByTestId('import-input')
      .setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(json) })
    await expect(page.getByText(/7 ya estaban igual/)).toBeVisible()
    await page.getByRole('button', { name: 'Restaurar', exact: true }).click()
    await page.goto('/')
    await expect(page.getByText('7 recetas')).toBeVisible()
  })

  test('un archivo dañado no cambia nada', async ({ page }) => {
    await page.goto('/ajustes')
    await page.getByTestId('import-input').setInputFiles({
      name: 'x.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"esto": no es json'),
    })
    await expect(
      page.getByRole('alert').filter({ hasText: 'no es una copia de Cucharita o está dañado' }),
    ).toBeVisible()
    await page.getByTestId('import-input').setInputFiles({
      name: 'y.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"app":"otra","recipes":[]}'),
    })
    await expect(page.getByRole('alert').filter({ hasText: 'No se cambió nada' })).toBeVisible()
    await page.goto('/')
    await expect(page.getByText('1 receta')).toBeVisible()
  })

  test('recordatorio suave cuando hay recetas y nunca se hizo copia', async ({ page }) => {
    await importBackup(page, backupJson(SAMPLE_RECIPES()))
    await page.goto('/')
    const note = page.getByRole('note')
    await expect(note).toContainText('Hace un tiempo que no hacés una copia de seguridad.')
    await note.getByRole('button', { name: 'Descartar recordatorio' }).click()
    await expect(page.getByRole('note')).toHaveCount(0)
  })
})

test.describe('editar', () => {
  test('agregar ingredientes pegando varias líneas y corregir uno a mano', async ({ page }) => {
    await page.goto('/guardar')
    await page.getByRole('textbox', { name: 'Título' }).fill('Sin ingredientes')
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.getByText('Esta receta todavía no tiene ingredientes.')).toBeVisible()
    await page.getByRole('button', { name: 'Agregar ingredientes' }).click()
    await page.getByRole('button', { name: 'Pegar o escribir varias líneas' }).click()
    await page
      .getByRole('dialog')
      .getByRole('textbox')
      .fill('2 tazas de arroz\n1/2 cdita de sal\n3 huevos')
    await page.getByRole('dialog').getByRole('button', { name: 'Agregar' }).click()
    await page.getByRole('textbox', { name: 'Cantidad del ingrediente 3' }).fill('4')
    await page.getByRole('textbox', { name: 'Cantidad del ingrediente 2' }).fill('abc')
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('Escribí un número como 2, 1/2, 1 ½ o 3-4.')).toBeVisible()
    await page.getByRole('textbox', { name: 'Cantidad del ingrediente 2' }).fill('1 ½')
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByRole('main').getByText('1 ½ cditas de sal')).toBeVisible()
    await expect(page.getByRole('main').getByText('4 huevos')).toBeVisible()
  })

  test('salir con cambios sin guardar pregunta antes', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /Panqueques/ }).click()
    await page.getByRole('button', { name: 'Editar receta' }).click()
    await page.getByRole('textbox', { name: 'Título' }).fill('Otro título')
    await page.getByRole('button', { name: 'Cancelar' }).click()
    await expect(page.getByRole('dialog', { name: '¿Descartar los cambios?' })).toBeVisible()
    await page.getByRole('button', { name: 'Seguir editando' }).click()
    await expect(page.getByRole('textbox', { name: 'Título' })).toHaveValue('Otro título')
    await page.getByRole('button', { name: 'Cancelar' }).click()
    await page.getByRole('button', { name: 'Descartar cambios' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Panqueques (ejemplo)' }),
    ).toBeVisible()
  })
})
