# QA de Cucharita (v1)

Fecha: diciembre 2026 · Fase 4.

## Resumen

| Control | Meta | Resultado |
|---|---|---|
| Pruebas unitarias | Todas en verde | ✅ 273 de 273 |
| Cobertura de la lógica de dominio (`src/domain`) | > 90 % | ✅ 97,5 % sentencias · 92,9 % ramas · 99,0 % funciones · 99,0 % líneas |
| Casos del lector de ingredientes | ≥ 50 | ✅ 104 |
| Casos de escalado | Todos los de la consigna | ✅ 98 |
| E2E en iPhone SE, iPhone 14 y Pixel 7 | Todos los flujos | ✅ 87 de 87 (29 pruebas × 3 teléfonos), y 174 de 174 corriendo todo dos veces seguidas |
| Accesibilidad (axe) en 10 pantallas, claro y oscuro | Sin errores críticos | ✅ 0 problemas de cualquier gravedad |
| Lighthouse mobile (inicio, guardar, ajustes, ayuda) | ≥ 90 en las 4 categorías | ✅ Rendimiento 98 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100 |
| Instalable | Sí | ✅ Chrome no reporta errores de instalación (prueba automática por CDP) |
| Revisión visual de capturas | Claro y oscuro, 3 teléfonos | ✅ 114 capturas revisadas, detalles corregidos (ver abajo) |

Lighthouse 13 ya no tiene la categoría "PWA": la instalabilidad se verifica en la prueba E2E `la PWA es instalable`, que pide a Chrome los errores de instalación del manifest y el service worker.

## Cómo correr todo

```bash
npm run lint && npm run typecheck
npm run test:coverage            # unitarias + cobertura (falla si el dominio baja de 90 %)
npx playwright install chromium  # una vez
npm run test:e2e                 # E2E en los 3 teléfonos
SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts   # capturas en screenshots/
```

## Qué se probó

### Unitarias (Vitest)
- **Lector de ingredientes** (104 casos): unidades argentinas y sus variantes (taza, cda, cdita, pizca, g, kg, ml, l, cc, unidad, diente, lata, paquete), fracciones (`1/2`, `½`), mixtos (`1 1/2`, `1 y medio`), decimales con coma, números en palabras, rangos (`2-3`), "a gusto" y "c/n", cantidad al final ("harina 500 g"), notas entre paréntesis y después de coma, frases vagas ("un chorrito de aceite") que no se rompen, viñetas y emojis.
- **Escalado** (98 casos): ×¼ ×½ ×2 ×3, porciones escritas, por ingrediente con unidades compatibles, fracciones amigables (¼ ½ ¾ ⅓ ⅔), redondeo práctico de g y ml (330 g, 135 g, 1,2 kg, 1 ½ kg), unidades contables con rango ("1–2 huevos") y aviso, "a gusto" y "pizca" que no escalan, plural del nombre.
- **Búsqueda**: sin tildes ni mayúsculas, por título, ingrediente y etiqueta, filtros, favoritas primero, 500 recetas en menos de 5 ms.
- **Copia de seguridad**: archivo válido, archivos dañados o de otra app, versión futura, fusión sin duplicados, fechas de recordatorio.
- **Datos (IndexedDB con fake-indexeddb)**: guardar, editar, borrar y deshacer, fotos y portada, importar, ejemplo del primer uso, **almacenamiento lleno** (un `QuotaExceededError`, también envuelto por Dexie, se convierte en un mensaje amable y no deja datos a medias).
- **Componentes base**: botones, chips, campos, hoja inferior, avisos.

### E2E (Playwright, emulando iPhone SE 320 px, iPhone 14 390 px y Pixel 7 412 px)
- **Primer uso:** bienvenida, receta de ejemplo, borrarla y deshacer.
- **Guardar desde link:** pegar un link de YouTube completa el título y la miniatura, botón "Pegar link" con el portapapeles, Web Share Target, link inválido, link que no responde (guarda igual), borrador que sobrevive al cambiar de sección.
- **Guardar desde texto y fotos:** detecta ingredientes y pasos; fotos de 4000 × 3000 se comprimen y quedan de portada.
- **Buscar:** "arroz" encuentra por nombre, ingrediente y etiqueta, con favoritas primero.
- **Porciones:** ×½, escribir porciones, "tengo solo 300 g de carne".
- **Modo cocina:** tachar ingredientes y pasos, respeta la escala, marcar "La hice".
- **Copia de seguridad:** exportar → borrar todo → importar (sin perder fotos ni duplicar), archivo dañado, recordatorio suave.
- **Editar:** pegar varias líneas, corregir una a mano, aviso al salir sin guardar.
- **PWA y bordes:** recarga sin internet, instalable, modo oscuro automático y forzado, 500 recetas, título larguísimo, receta inexistente, ruta desconocida.
- **Accesibilidad:** axe en inicio, búsqueda vacía, detalle, escalar, modo cocina, guardar (link, texto, fotos), editar y ajustes, en claro y oscuro.

### Casos borde

| Caso | Cómo se probó | Resultado |
|---|---|---|
| 500 recetas | E2E: importar 500 y buscar letra por letra | ✅ < 200 ms por búsqueda, lista de a 40 con "Ver más" |
| Fotos enormes | E2E: dos fotos de 4000 × 3000 con ruido | ✅ se guardan comprimidas (≤ 1600 px) |
| Títulos larguísimos | E2E: título de 450 caracteres con una palabra de 75 letras | ✅ no desborda tarjeta ni detalle |
| Sin ingredientes | E2E: recetas guardadas solo con link | ✅ el detalle muestra el link y deja agregar ingredientes |
| Link inválido | E2E | ✅ mensaje claro, no guarda |
| Almacenamiento lleno | Unitaria con `QuotaExceededError` simulado | ✅ "No hay más espacio…", sin datos a medias |
| Importación corrupta | E2E y unitarias | ✅ mensaje claro, no cambia nada |

## Bugs encontrados y arreglados

| # | Dónde | Problema | Arreglo |
|---|---|---|---|
| 1 | Detalle | La lista decía "250 g lentejas" (faltaba el "de") | El escalado devuelve el conector y se muestra "250 g de lentejas" |
| 2 | Inicio / detalle | Una miniatura remota vencida dejaba una imagen rota | Respaldo con color e ícono de la fuente (D-034) |
| 3 | Guardar | Desde "Compartir", si se tocaba Guardar rápido se guardaba sin título ni miniatura | Guardar espera la respuesta del link (máx. 3 s) |
| 4 | Guardar | "Encontramos la miniatura" aparecía aunque la imagen no cargara | Se muestra solo cuando la imagen carga |
| 5 | Editar | "Guardar cambios" a veces quedaba trabado por el aviso de cambios sin guardar | El aviso se desactiva al guardar |
| 6 | Escalar (accesibilidad) | El nombre de ×½ ("la mitad") no incluía el texto visible | "×½, la mitad" (D-042) |
| 7 | Escalar por ingrediente | Con "1 kg" pedido, escribir 300 daba ×300 | Sugiere g/ml y avisa si el factor es raro (D-041) |
| 8 | iPhone SE | Texto del buscador cortado, aviso de copia apretado, encabezado del modo cocina en dos líneas, botones de Guardar partidos | Textos más cortos y diseño ajustado a 320 px |
| 9 | Guardar fotos | El ícono de la cámara se achicaba en pantallas chicas | Los íconos ya no se encogen |
| 10 | Buscador | Con 500 recetas y el celular ocupado, escribir rápido perdía letras ("zpallo") | Lo escrito vive en el estado de la pantalla y la URL lo copia (D-040) |
| 11 | SEO | `robots.txt` devolvía la página de la app | Se agregó un `robots.txt` real |
| 12 | Datos | Con fake-indexeddb, las fotos perdían su contenido en las pruebas | Conversión de fotos sin `FileReader` ni `fetch`, que también es más robusta en Safari viejo |

## Revisión visual

Capturas en `docs/capturas/fase4/` (selección) y completas con `SCREENSHOTS=1`. Revisadas en claro y oscuro en los tres tamaños. Criterios: nada cortado ni superpuesto, objetivos táctiles ≥ 44 px, jerarquía clara, contraste AA (verificado aparte con la tabla de `DISENO.md`).

Notas: en las capturas de página completa, la barra inferior y el botón "Guardar" aparecen en el medio porque son fijos en pantalla; en el teléfono quedan abajo.

## Qué queda para probar a mano

- **iPhone real (Safari):** instalar con "Compartir → Agregar a inicio", pegar link, cámara y modo cocina (Wake Lock existe desde iOS 16.4).
- **Android real:** compartir un video desde YouTube y TikTok a Cucharita.
- **oEmbed de YouTube y TikTok desde la app publicada** (D-014): en este entorno esos sitios están bloqueados y se probaron con respuestas simuladas.
