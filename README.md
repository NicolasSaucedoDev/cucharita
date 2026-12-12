# Cucharita 🥄

**Tus recetas a mano.** Guardá recetas de videos, textos y fotos en segundos, encontralas por nombre o ingrediente y ajustá las porciones con un toque. Gratis, sin cuentas y funciona sin internet.

👉 **Abrila acá:** https://nicolassaucedodev.github.io/cucharita/

<p>
  <img src="docs/capturas/fase4/iphone-se-claro-02-recetas.png" width="200" alt="Lista de recetas con buscador y filtros">
  <img src="docs/capturas/fase4/iphone-se-claro-05-detalle.png" width="200" alt="Detalle de una receta con calculadora de porciones">
  <img src="docs/capturas/fase4/iphone-se-claro-08-modo-cocina.png" width="200" alt="Modo cocina con ingredientes tachados">
  <img src="docs/capturas/fase4/pixel-7-oscuro-02-recetas.png" width="200" alt="Lista de recetas en modo oscuro">
</p>

---

## Para quien la usa

### Qué hace

- **Guardá en segundos:** pegá el link de un video (YouTube, TikTok, Instagram…) y listo. Si querés, sumá el texto de la receta o fotos.
- **Ingredientes que se entienden:** pegás "2 tazas de harina, 1 cda de azúcar, sal a gusto" y Cucharita reconoce cantidades, unidades y fracciones.
- **Buscá como hablás:** "arroz" encuentra recetas con arroz en el nombre, en los ingredientes o en las etiquetas. Sin importar tildes.
- **Porciones:** ×½, ×2, escribí cuántas porciones querés o decile "tengo solo 300 g de carne" y recalcula todo.
- **Modo cocina:** letra grande, la pantalla no se apaga y vas tachando lo que ya hiciste.
- **Tus datos son tuyos:** todo queda guardado en tu celular. No hay cuentas ni servidores.

### Instalarla en el celular

**Android (Chrome):** abrí el link, tocá el menú ⋮ y elegí **"Instalar app"** (o "Agregar a la pantalla principal"). Después, desde YouTube o TikTok, tocá **Compartir → Cucharita** para guardar un video directo.

**iPhone (Safari):** abrí el link, tocá el botón **Compartir** (el cuadrado con la flecha) y elegí **"Agregar a inicio"**. En iPhone no se puede compartir directo desde otras apps: copiá el link y en Cucharita tocá **"Pegar link"**.

Una vez instalada, funciona sin internet.

### Copia de seguridad (importante)

Como las recetas viven solo en tu celular, si lo perdés o lo cambiás se pierden. Cada tanto entrá a **Ajustes → Descargar copia** y guardá el archivo en Drive, iCloud o mandátelo por mail. Para recuperar todo: **Ajustes → Restaurar una copia**. Restaurar nunca duplica recetas ni borra las que ya tenés.

### Privacidad

Lo único que sale de tu celular es el pedido del título y la miniatura cuando pegás un link (se le pregunta a YouTube o TikTok). No hay analíticas, publicidad ni cuentas.

---

## Para quien la desarrolla

### Stack

Vite + React 19 + TypeScript estricto · Tailwind CSS 4 · Dexie (IndexedDB) · React Router · vite-plugin-pwa (Workbox) · Vitest + Testing Library · Playwright + axe · ESLint + Prettier · GitHub Actions → GitHub Pages.

### Empezar

Requiere Node 22.

```bash
npm install
npm run dev            # http://localhost:5173
```

### Comandos

| Comando                                                     | Qué hace                                                                                 |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run dev`                                               | Servidor de desarrollo                                                                   |
| `npm run build`                                             | Chequeo de tipos y build de producción en `dist/`                                        |
| `npm run preview`                                           | Sirve el build (con service worker)                                                      |
| `npm run lint` / `npm run format`                           | ESLint / Prettier                                                                        |
| `npm run typecheck`                                         | TypeScript sin emitir                                                                    |
| `npm test`                                                  | Pruebas unitarias                                                                        |
| `npm run test:coverage`                                     | Unitarias con cobertura (mínimo 90 % en `src/domain`)                                    |
| `npm run test:e2e`                                          | Playwright en iPhone SE, iPhone 14 y Pixel 7 (primero `npx playwright install chromium`) |
| `SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts` | Capturas de todas las pantallas en claro y oscuro                                        |

Para publicar bajo una subcarpeta, compilá con `BASE_PATH=/cucharita/ npm run build` (CI lo hace solo).

### Estructura

```
src/
  domain/   Lógica pura y testeada: lector de ingredientes, unidades, escalado, búsqueda, copias
  data/     IndexedDB (Dexie), fotos, copias de seguridad, títulos de links
  app/      Shell, navegación, hooks, tema
  ui/       Componentes del sistema de diseño
  screens/  Pantallas (inicio, guardar, detalle, editar, cocina, ajustes, ayuda)
e2e/        Pruebas de punta a punta, accesibilidad y capturas
docs/       Producto, UX, diseño, decisiones, QA y roadmap
```

### Documentación

- [Producto](docs/PRODUCTO.md) · [UX](docs/UX.md) · [Diseño](docs/DISENO.md)
- [Decisiones](docs/DECISIONES.md): cada decisión importante con su motivo
- [QA](docs/QA.md): qué se probó, resultados y bugs arreglados
- [Roadmap](docs/ROADMAP.md): qué viene después de la v1

### Publicación

Cada push a `main` corre `.github/workflows/ci.yml`: formato, lint, tipos, unitarias con cobertura y E2E. Si todo pasa, publica en GitHub Pages. Los pull requests corren las pruebas sin publicar.

### Migraciones de datos

El esquema de IndexedDB está versionado en `src/data/db.ts`. Para cambiarlo, agregá una nueva `this.version(n)` con su `.upgrade()`; nunca modifiques una versión ya publicada.

## Licencia

[MIT](LICENSE)
