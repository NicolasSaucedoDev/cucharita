# Producto — Cucharita

> Durante la Fase 1 el nombre de trabajo era "Recetario". En la Fase 2 se eligió **Cucharita** (ver D-021). Donde la Fase 1 dice "Recetario", léase Cucharita.

## 1. El problema

Las recetas que la gente quiere cocinar están desparramadas:

- **Videos** guardados en TikTok, Instagram o YouTube que después no se encuentran ("¿en qué carpeta guardé el de las milanesas?").
- **Capturas de pantalla** perdidas entre cientos de fotos del celular.
- **Recetas de la familia** escritas a mano o mandadas por WhatsApp.
- **Páginas web** llenas de publicidad, donde hay que bajar tres pantallas para ver los ingredientes.

Y cuando por fin se encuentra la receta, aparecen dos problemas más:

1. **Las cantidades no cierran**: la receta es para 6 y cocino para 2, o tengo 300 g de pollo y la receta pide 1 kg. Hacer la cuenta con los dedos sucios es incómodo y se cometen errores.
2. **Cocinar con el celular es molesto**: la pantalla se apaga, la letra es chica y se pierde en qué paso estaba.

Las apps de recetas existentes piden cuenta, tienen publicidad, guardan los datos en servidores ajenos o son lentas para guardar algo rápido. Resultado: la gente no las usa y vuelve a las capturas.

## 2. La propuesta

Una app web gratuita, instalable en el celular, que hace tres cosas muy bien:

1. **Guardar en segundos** cualquier receta: un link, un texto pegado o una foto.
2. **Encontrar** cualquier receta escribiendo lo que sea: nombre, ingrediente o etiqueta.
3. **Cocinar** con las cantidades justas para las porciones que necesito, con la pantalla prendida y letra grande.

Sin cuentas, sin publicidad, sin servidor: todo vive en el celular del usuario.

## 3. Usuarios

Personas que cocinan en casa, con un celular, en Argentina (y el resto de Latinoamérica hispanohablante). No son "foodies" ni cocineros profesionales: quieren resolver la comida de todos los días y de vez en cuando algo especial.

Segmentos principales (detallados como personas en `UX.md`):

| Segmento | Qué hace hoy | Qué necesita |
|---|---|---|
| Guarda videos de redes | Guarda en TikTok/IG, no los vuelve a encontrar | Guardar desde "Compartir" en 2 toques y buscar después |
| Conserva recetas familiares | Fotos de cuadernos, mensajes de WhatsApp | Pasar texto o foto, ordenar ingredientes |
| Cocina para 1 o 2 | Divide cantidades a mano | Escalar porciones o "tengo solo X de esto" |

## 4. Principios (no negociables)

1. **Guardar en menos de 10 segundos.** Alcanza con link + título. Todo lo demás es opcional y se completa después.
2. **Mobile-first, una mano, dedos sucios.** Botones grandes, acciones principales al alcance del pulgar.
3. **Costo cero de servidor.** Datos en IndexedDB del dispositivo. Sin cuentas ni backend.
4. **Funciona sin internet** una vez instalada.
5. **Privada.** Nada sale del dispositivo, salvo pedir el título o la miniatura de un link.

## 5. Alcance de la versión 1

| # | Función | Resumen |
|---|---|---|
| 1 | Guardar receta | Desde link (YouTube, TikTok, Instagram, web) con título y miniatura automáticos si se puede; texto pegado; una o varias fotos comprimidas. |
| 2 | Ingredientes estructurados | Parser de líneas libres → cantidad, unidad, nombre, nota. Editable a mano. Unidades argentinas, fracciones, mixtos, decimales con coma. |
| 3 | Datos de la receta | Título, portada, fuente, porciones base, ingredientes, pasos, etiquetas, estado (por probar / la hice / favorita), notas, tiempo, fecha. |
| 4 | Buscar y filtrar | Buscador único (nombre, ingrediente, etiqueta), insensible a tildes y mayúsculas. Filtros por estado y etiqueta. Favoritas primero. |
| 5 | Calculadora de porciones | ×¼ ×½ ×2 ×3, porciones a mano, escalar por ingrediente, fracciones amigables, redondeo práctico, unidades contables con rango, "a gusto" no escala, aviso de tiempos/moldes. |
| 6 | Modo cocina | Wake Lock, letra grande, tachar ingredientes y pasos. |
| 7 | Copia de seguridad | Exportar JSON con imágenes, importar fusionando sin duplicar, recordatorio suave. |
| 8 | PWA instalable | Manifest, íconos, service worker, offline, Web Share Target en Android, botón "Pegar link" en iPhone. |
| 9 | Primer uso | Explicación breve + receta de ejemplo borrable. |

**Fuera de alcance v1:** cuentas, sincronización, parte social, IA, OCR de fotos, conversión tazas↔gramos, lista de compras. Ver `ROADMAP.md`.

## 6. Métricas de éxito

Como la app no tiene servidor ni analíticas (principio de privacidad), las métricas se miden **en pruebas** (Playwright, pruebas con usuarios) y, opcionalmente, con contadores **locales** que el usuario puede ver en "Ajustes" y nunca salen del dispositivo.

### Métricas de producto

| Métrica | Objetivo v1 | Cómo se mide |
|---|---|---|
| Tiempo para guardar una receta desde un link | **< 10 s** (mediana), < 5 s desde "Compartir" en Android | Prueba E2E cronometrada + prueba manual con 5 personas |
| Toques para guardar desde link | ≤ 3 (pegar, revisar título, guardar) | Recorrido de flujo en `UX.md` |
| Tiempo para encontrar una receta | < 5 s escribiendo 3–4 letras | Prueba con 500 recetas |
| Latencia de búsqueda con 500 recetas | < 50 ms por tecla | Prueba de rendimiento |
| Escalar una receta a la mitad | 1 toque | Flujo |
| Precisión del parser de ingredientes | ≥ 95 % de líneas reales bien separadas | Suite de ≥ 50 casos reales |
| Recetas que pierden datos al exportar/importar | 0 | Prueba E2E ida y vuelta |

### Métricas de calidad técnica

| Métrica | Objetivo |
|---|---|
| Lighthouse móvil (Performance, Accessibility, Best Practices, SEO) | ≥ 90 cada una |
| PWA instalable | Sí (Chrome Android y Safari iOS "Agregar a inicio") |
| Funciona offline tras la primera carga | Sí |
| Errores críticos de axe-core | 0 |
| Cobertura de lógica de dominio | > 90 % |
| Peso del bundle inicial (JS, gzip) | < 150 KB |

### Señales locales (opcionales, sin enviar nada)

- Cantidad de recetas guardadas y cuántas pasaron de "por probar" a "la hice".
- Fecha de la última copia de seguridad (sirve para el recordatorio).

## 7. Riesgos y cómo los mitigamos

| Riesgo | Mitigación |
|---|---|
| TikTok/Instagram bloquean la obtención de título/miniatura desde el navegador (CORS, login) | Nunca bloquear el guardado: el título se carga a mano. Probar oEmbed público y, si falla, seguir. Documentado en `DECISIONES.md`. |
| El usuario borra datos del navegador y pierde todo | Recordatorio de copia de seguridad; pedir almacenamiento persistente (`navigator.storage.persist()`). |
| Fotos grandes llenan el almacenamiento | Compresión a ~1600 px y WebP/JPEG calidad 0,8; aviso si la cuota se acerca al límite. |
| Safari iOS no soporta Web Share Target | Botón grande "Pegar link" al abrir Guardar; lectura del portapapeles con permiso. |
| Parser se equivoca con líneas raras | Siempre editable; si no reconoce cantidad/unidad, guarda la línea entera como nombre (nunca pierde texto). |
