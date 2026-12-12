# Registro de decisiones

Cada decisión importante, con su motivo. Formato: **D-número — título** · fase · estado.
Estados: ✅ vigente · 🔁 reemplazada · 🧪 a validar en una fase posterior.

---

## Fase 1 — Producto y UX

### D-001 — Barra inferior de 3 secciones: Recetas, Guardar, Ajustes · ✅
**Motivo:** solo hay tres tareas de primer nivel. "Favoritas" es un filtro, no un lugar; el modo cocina se entra desde una receta. Tres destinos reducen el tiempo de decisión y dejan botones más anchos (mejor para el pulgar). Guardar va en el centro y destacado porque es la acción principal.

### D-002 — Guardar solo pide link (o foto/texto) + título; el resto va en "Agregar más detalles" · ✅
**Motivo:** principio de "menos de 10 segundos". Mostrar todos los campos de entrada intimida y alarga el guardado (heurística 8). Los detalles se completan después desde Editar.

### D-003 — El título nunca queda vacío · ✅
**Motivo:** prevención de errores sin agregar fricción. Orden de origen: título obtenido del link → texto compartido → primera línea del texto pegado → "Receta de {fuente} · {fecha}". Se avisa que se puede cambiar.

### D-004 — Búsqueda en vivo, sin botón, insensible a tildes y mayúsculas · ✅
**Motivo:** con hasta cientos de recetas, una búsqueda en memoria sobre texto normalizado (NFD sin diacríticos, minúsculas) es instantánea y no necesita índice externo. Orden: estado (favorita > la hice > por probar), luego relevancia (título > ingrediente > etiqueta), luego fecha. 🧪 Validar < 50 ms con 500 recetas en Fase 4.

### D-005 — El escalado no modifica la receta guardada · ✅
**Motivo:** el usuario explora ("¿y si hago el doble?") sin miedo a romper la receta original (heurística 3). La escala se conserva al pasar al modo cocina. Si quiere cambiar la base, lo hace en Editar.

### D-006 — Unidades contables con resultado no entero se muestran como rango ("1–2 huevos") · ✅
**Motivo:** pedido en el alcance. Regla: si el resultado está a menos de 0,15 de un entero, se redondea a ese entero; si no, rango piso–techo con ⓘ explicando el valor exacto. Para valores < 1, se muestra "1" con aviso (no tiene sentido "0–1 huevo"). 🧪 Ajustar umbral con pruebas reales.

### D-007 — Redondeo práctico de g y ml · ✅
**Motivo:** nadie pesa 333 g. Regla propuesta: < 10 → 1 decimal descartado a enteros o medios (ej. 7,5 g); 10–100 → múltiplos de 5; 100–1000 → múltiplos de 10 (o 25 si es más cercano a un número "redondo"); > 1000 → pasa a kg/l con fracción amigable o un decimal. Se define en detalle con TDD en la Fase 3.

### D-008 — Tazas, cucharadas y cucharaditas usan fracciones amigables (¼ ⅓ ½ ⅔ ¾ y ⅛) · ✅
**Motivo:** es como están marcados los medidores reales. Se aproxima a la fracción más cercana de esa lista; si el error relativo supera 10 %, se muestra el decimal con coma. No se convierte entre unidades (taza↔cda) en v1: queda en el roadmap.

### D-009 — "A gusto", "pizca", "un chorrito" y similares no escalan · ✅
**Motivo:** son cantidades no medibles. El parser las marca como `scalable: false`.

### D-010 — Modo cocina: tocar toda la fila tacha · ✅
**Motivo:** dedos sucios, precisión baja. Filas ≥ 56 px. Los tachados se recuerdan 6 horas para poder salir y volver.

### D-011 — Wake Lock con aviso único si no está soportado · ✅
**Motivo:** no todos los navegadores lo soportan (Safari lo soporta desde iOS 16.4 en PWA). Se avisa una sola vez para no molestar. Se vuelve a pedir el lock al volver a la pestaña (`visibilitychange`), porque el navegador lo libera.

### D-012 — Copia de seguridad: un JSON con imágenes en base64, fusión por id + fecha de modificación · ✅
**Motivo:** un solo archivo es fácil de entender y mandar por WhatsApp/Drive. Cada receta tiene un id único (UUID) estable; al importar: si el id no existe se agrega, si existe se queda la versión con `updatedAt` más nuevo. Nunca se borra nada al importar. Incluye `formatVersion` para migrar copias viejas.

### D-013 — Recordatorio de copia: ≥ 5 recetas y ≥ 30 días sin copia; descartable por 14 días · ✅
**Motivo:** "recordatorio suave". Con menos de 5 recetas el costo de perderlas es bajo y el banner sería ruido.

### D-014 — Obtención de título y miniatura de links: mejor esfuerzo, con tope de 3 s · 🧪
**Motivo:** principio de privacidad y de "nunca bloquear el guardado". Estrategia propuesta (se verifica en Fase 3):
- **YouTube:** la miniatura se arma desde el id del video (`i.ytimg.com/vi/{id}/hqdefault.jpg`), sin pedir nada; el título vía oEmbed público.
- **TikTok:** oEmbed público (`tiktok.com/oembed`).
- **Instagram:** su oEmbed exige token de desarrollador → no se usa; título a mano.
- **Web genérica:** el navegador no puede leer otras páginas por CORS sin un servidor intermediario; v1 usa el título que viene del "Compartir" o lo carga el usuario.
Si un pedido falla por CORS o red, se sigue en silencio. No se usa ningún proxy de terceros para no filtrar los links del usuario a otra empresa.

### D-015 — Web Share Target (Android) con método GET y fallback "Pegar link" para iPhone · ✅
**Motivo:** iOS no soporta Web Share Target. GET alcanza para compartir links y textos (no fotos en v1) y no requiere manejar POST en el service worker. Muchas apps mandan el link dentro de `text` en lugar de `url`, así que se extrae el primer link de `url`, `text` o `title`.

### D-016 — Borradores de Guardar en `sessionStorage` · ✅
**Motivo:** si el usuario cambia de sección no pierde lo escrito (heurística 3), pero tampoco queda un borrador viejo para siempre.

### D-017 — Receta de ejemplo con etiqueta "ejemplo" y bienvenida en una tarjeta · ✅
**Motivo:** permite probar escalar y modo cocina sin cargar nada. Una tarjeta es menos invasiva que un carrusel de onboarding y se puede releer desde Ayuda.

### D-018 — Fotos comprimidas a 1600 px de lado mayor, WebP (o JPEG si no hay soporte) calidad 0,8; miniatura de 400 px aparte · ✅
**Motivo:** una foto de celular pesa 3–8 MB; comprimida queda en ~200–400 KB, legible para leer un cuaderno. La miniatura separada hace que la lista cargue rápido con cientos de recetas.

### D-019 — Pedir almacenamiento persistente (`navigator.storage.persist()`) al guardar la primera receta · ✅
**Motivo:** reduce el riesgo de que el navegador borre los datos cuando falta espacio. Se pide en un momento con contexto (después del primer guardado), no al abrir la app.

### D-020 — Texto de la interfaz en voseo argentino; código y comentarios en inglés · ✅
**Motivo:** pedido explícito del proyecto.

---

## Fase 2 — UI y sistema de diseño

### D-021 — Nombre: "Cucharita" · ✅
**Motivo:** corto (9 letras, entra bajo el ícono), cálido y argentino, y remite a medir y ajustar cantidades, la función que distingue a la app. Comparación de candidatos en `DISENO.md`.

### D-022 — TypeScript 6.0 en lugar de 7.0 · ✅
**Motivo:** la plantilla de Vite trae TypeScript 7, pero `typescript-eslint` (necesario para ESLint con TS) todavía soporta hasta 6.0. Se fija `~6.0.3` en modo estricto (más `noUncheckedIndexedAccess`). Revisar cuando `typescript-eslint` soporte 7.

### D-023 — Fuente del sistema, sin fuente web · ✅
**Motivo:** cero descarga (mejor Performance en Lighthouse), funciona offline desde la primera carga y se siente nativa en cada celular. Las fracciones Unicode se ven bien en todas.

### D-024 — Íconos SVG propios en línea, sin librería · ✅
**Motivo:** se usan ~30 íconos; una librería completa sumaría peso y otra dependencia. Los SVG en línea heredan el color del texto y funcionan en claro/oscuro.

### D-025 — Hoja inferior con `<dialog>` nativo · ✅
**Motivo:** trae gratis la captura del foco, Esc para cerrar, la capa superior y la devolución del foco. Menos código propio = menos errores de accesibilidad.

### D-026 — Tema con clase `dark` y script previo al pintado · ✅
**Motivo:** permite "Automático / Claro / Oscuro" (solo `prefers-color-scheme` no deja forzar uno) sin parpadeo blanco al abrir en modo oscuro.

### D-027 — Tokens como variables CSS leídas por Tailwind (`@theme inline`) · ✅
**Motivo:** un solo lugar para cambiar colores; claro y oscuro se cambian redefiniendo variables, sin duplicar clases `dark:` en cada componente.

### D-028 — Playwright usa el Chrome instalado en el entorno de desarrollo · ✅
**Motivo:** el entorno donde trabajo no puede descargar los navegadores de Playwright (red restringida). La configuración acepta una ruta de navegador por variable de entorno; en GitHub Actions se instalan los navegadores oficiales con `npx playwright install`.

### D-029 — Avisos de seguridad en dependencias de compilación: resueltos con un `override` · ✅
**Motivo:** `npm audit` marcaba 4 avisos moderados en `glob`/`minimatch` dentro de `workbox-build` (solo corre al compilar, nunca en el celular). La "solución" de npm era bajar `vite-plugin-pwa` a una versión mayor anterior. En la Fase 5 se fuerza `glob@15` solo para `workbox-build` (`overrides` en `package.json`): usa la misma función `globSync`, el build precachea los mismos 34 archivos y `npm audit` queda en 0.

---

## Fase 3 — Desarrollo

### D-030 — Migraciones de IndexedDB: un bloque `version(n)` nuevo por cada cambio · ✅
**Motivo:** Dexie aplica en orden cada versión pendiente al abrir la base. Nunca se edita una versión vieja; si hay que transformar datos se agrega `.upgrade()`. La plantilla está comentada en `src/data/db.ts`. La copia de seguridad tiene su propio `formatVersion` (D-012) para leer copias viejas.

### D-031 — La escala vive en la URL (`?x=0.5`) · ✅
**Motivo:** al recargar, volver atrás o entrar al modo cocina se mantiene la escala sin guardar nada en la receta (D-005). También permite que el botón "atrás" del sistema funcione como se espera.

### D-032 — La lista muestra 40 recetas y un botón "Ver más" · ✅
**Motivo:** la búsqueda sobre 500 recetas tarda menos de 5 ms (medido en pruebas), pero dibujar 500 tarjetas con foto en cada tecla no. Paginar mantiene la escritura fluida en celulares de gama media. La búsqueda usa `useDeferredValue` para no trabar el teclado.

### D-033 — Unidades contables por debajo de 1 se muestran como fracción · ✅ (ajusta D-006)
**Motivo:** "½ cebolla" o "¾ huevo" se entiende mejor que "1" con un aviso. Para resultados ≥ 1 no enteros se mantiene el rango ("1–2 huevos") con ⓘ. Sin escalar, la cantidad se muestra tal como se escribió ("1 ½ cebolla").

### D-034 — Miniaturas remotas con respaldo · ✅
**Motivo:** las miniaturas de TikTok vienen firmadas y vencen; si una imagen remota no carga, la tarjeta y el detalle muestran el marcador de color con el ícono de la fuente. Las de YouTube se guardan en caché del service worker para verlas sin internet.

### D-035 — Pluralización simple del nombre al escalar · ✅
**Motivo:** "1 huevo" ×2 debe decir "2 huevos" y no "2 huevo". Se flexiona solo la primera palabra con reglas básicas del español (huevo→huevos, limón→limones, nuez→nueces, ají→ajíes) y solo en ingredientes que se cuentan sin unidad.

### D-036 — Redondeo final de g/ml · ✅ (detalla D-007)
**Regla implementada:** menos de 10 → de a 0,5; de 10 a 250 → múltiplos de 5; de 250 a 1000 → múltiplos de 10; 1000 o más → kg/l con ¼ ½ ¾ si está a menos de 0,03, si no con un decimal. Ejemplos probados: 333 g → 330 g, 137 g → 135 g, 1200 g → 1,2 kg, 1500 g → 1 ½ kg.

### D-037 — Router de datos de React Router (`createBrowserRouter`) · ✅
**Motivo:** permite avisar "¿Descartar los cambios?" al salir de Editar con cambios sin guardar (`useBlocker`), que el router declarativo no soporta.

### D-038 — `404.html` igual a `index.html` en el build · ✅
**Motivo:** GitHub Pages no sabe de rutas de una SPA; si alguien abre `/receta/123` sin el service worker, Pages sirve `404.html`, que es la app y resuelve la ruta.

### D-039 — Pruebas E2E con Chromium emulando los tres teléfonos · ✅
**Motivo:** Playwright no puede descargar WebKit en este entorno y en CI agrega minutos sin mucho valor extra; los tres proyectos (iPhone SE 320 px, iPhone 14 390 px, Pixel 7 412 px) usan Chromium con el tamaño de pantalla, densidad y toque de cada teléfono. Las diferencias propias de Safari (instalación desde "Compartir", sin Share Target) están cubiertas en el diseño y en la ayuda, y quedan para probar a mano en un iPhone real.

### D-040 — El buscador guarda lo escrito en estado local y la URL lo copia · ✅
**Motivo:** en QA, con 500 recetas y la CPU ocupada, escribir rápido perdía letras ("zpallo"): el valor salía de la URL, que el router actualiza en diferido. Ahora lo escrito se muestra al instante y la URL se actualiza atrás, así recargar o volver mantiene la búsqueda.

### D-041 — Escalar por ingrediente sugiere la unidad chica (g, ml) · ✅
**Motivo:** si la receta pide "1 kg" y la persona escribe "300", casi siempre quiso decir 300 g; arrancar en kg daba ×300. Además se avisa si el factor queda mayor a ×20 o menor a ×0,05.

### D-042 — Los botones ×¼ ×½ ×2 ×3 se leen con su símbolo y en palabras · ✅
**Motivo:** axe marcó que el nombre accesible ("la mitad") no contenía el texto visible ("×½"), lo que rompe el control por voz. El nombre ahora es "×½, la mitad".

### D-043 — Publicación en GitHub Pages con GitHub Actions · ✅
**Motivo:** gratis, sin servidor propio y con HTTPS (obligatorio para PWA). Cada cambio en `main` corre formato, lint, tipos, unitarias con cobertura y E2E en los 3 teléfonos; solo si todo pasa se publica. La dirección base se calcula del nombre del repositorio (`/<repo>/`, o `/` si es `<usuario>.github.io`), así renombrarlo no rompe nada. Verificado: la app funciona bajo `/cucharita/`, también sin internet.

---

## Decisiones pendientes para próximas fases

- Confirmar qué oEmbed responden desde el navegador (D-014): el entorno de desarrollo no tiene acceso a YouTube ni TikTok, se verifica con la app publicada (Fase 5). Si fallan, la app ya sigue sin error.
