# UX — Cucharita

> Nombre de trabajo en esta fase: "Recetario". El nombre final es **Cucharita** (D-021); los textos de pantalla usan el nombre final.

Este documento define para quién diseñamos, cómo se mueve la persona por la app y qué tiene cada pantalla. Al final está la revisión con las 10 heurísticas de Nielsen y los cambios que salieron de ella (ya aplicados en los flujos y wireframes de arriba).

---

## 1. Personas

### Flor, 27 — "La que guarda videos"
- **Contexto:** vive sola en Córdoba, trabaja en una oficina. Ve recetas en TikTok e Instagram en el colectivo y las guarda "para después".
- **Hoy:** tiene 200 videos guardados en TikTok sin orden. Cuando quiere cocinar algo con lo que hay en la heladera, no encuentra nada.
- **Necesita:** guardar desde el botón "Compartir" sin salir de TikTok más de 5 segundos, y después buscar "pollo" y ver qué guardó.
- **Frase:** *"Si me lleva más de dos toques, no lo guardo."*
- **Dispositivo:** Android de gama media, datos móviles limitados.

### Marta, 61 — "La que copia las recetas de la abuela"
- **Contexto:** jubilada, en Mar del Plata. Tiene un cuaderno de recetas de su mamá y recibe recetas por WhatsApp de sus amigas.
- **Hoy:** saca fotos del cuaderno y se le pierden en la galería; los mensajes de WhatsApp se borran.
- **Necesita:** sacar una foto o pegar el texto de WhatsApp y que quede guardado con un nombre. Letra grande, botones claros, nada de jerga.
- **Frase:** *"No quiero crear otra cuenta ni acordarme de otra contraseña."*
- **Dispositivo:** iPhone heredado de su hija (iPhone SE), le cuesta leer letra chica.

### Tomás, 34 — "El que cocina para uno y escala todo"
- **Contexto:** vive solo en CABA, cocina los domingos para la semana. Las recetas siempre son "para 4" o "para 6".
- **Hoy:** divide las cantidades con la calculadora del celular y se equivoca con las fracciones ("¿la mitad de ¾ de taza es…?").
- **Necesita:** tocar "×½" y ver "⅜ taza" (o mejor, una cantidad práctica). También: "tengo solo 300 g de carne picada, ¿cuánto de lo demás?".
- **Frase:** *"Quiero que la app haga la cuenta por mí, y que no me diga 0,333 huevos."*
- **Dispositivo:** Pixel, usa la app instalada y sin señal en la cocina (el wifi no llega bien).

---

## 2. Mapa de pantallas y navegación

### Barra inferior (3 secciones)

```
┌──────────────┬──────────────┬──────────────┐
│  📖 Recetas  │  ➕ Guardar  │  ⚙️ Ajustes  │
└──────────────┴──────────────┴──────────────┘
```

- **Recetas** (inicio): buscador, filtros y lista.
- **Guardar**: botón central, destacado, el más grande. Es la acción principal.
- **Ajustes**: copia de seguridad, apariencia, almacenamiento, ayuda.

Se eligen 3 secciones (no 4) porque no hay una cuarta tarea frecuente: "Favoritas" es un filtro de Recetas, no una sección. Menos opciones = decisión más rápida (ley de Hick).

### Árbol de pantallas

```
App
├── S1  Recetas (inicio)            /
│     ├── Estado vacío / primer uso
│     └── S3  Detalle de receta     /receta/:id
│            ├── S7  Hoja "Escalar por ingrediente" (bottom sheet)
│            ├── S4  Editar receta  /receta/:id/editar
│            └── S5  Modo cocina    /receta/:id/cocinar
├── S2  Guardar                     /guardar
│     ├── pestaña Link   (por defecto)
│     ├── pestaña Texto
│     └── pestaña Fotos
│     └── (al guardar) → S3 Detalle de la receta nueva
├── S6  Ajustes                     /ajustes
│     └── S6b Ayuda / Cómo instalar /ajustes/ayuda
└── Share Target (Android)          /compartir?url=&title=&text=
      └── redirige a S2 con los datos precargados
```

Reglas de navegación:
- La barra inferior se ve en S1, S2 y S6. Se oculta en S4 (formulario largo, tiene su propio "Guardar" fijo) y en S5 (modo cocina, pantalla completa).
- S3, S4, S5 tienen botón "Volver" arriba a la izquierda; el botón "atrás" del sistema funciona igual (historial real con React Router).
- Toda pantalla tiene URL propia: se puede recargar sin perder el lugar (importante offline).

---

## 3. Flujos principales

Convención: **[toque]** = acción del usuario, *(sistema)* = respuesta de la app.

### F1 — Guardar desde un link

**Variante A: Android, desde "Compartir" (Flor)**
1. En TikTok, **[toca Compartir → Recetario]**.
2. *(sistema)* Se abre la app en Guardar → Link con el link ya cargado. Empieza a buscar título y miniatura (indicador "Buscando datos del link…"). Si en 3 s no responde, deja de esperar sin mostrar error.
3. *(sistema)* El título se completa solo (o queda el texto compartido, o vacío con foco en el campo).
4. **[toca Guardar]** (botón fijo abajo, al alcance del pulgar). Si el título está vacío, se usa "Receta de TikTok" + fecha y se avisa que se puede cambiar.
5. *(sistema)* Toast "Receta guardada" con acción "Completar". Se abre el Detalle.

Total: **2 toques**, ~4 s.

**Variante B: iPhone o cualquier navegador (Marta, Tomás)**
1. **[toca ➕ Guardar]** en la barra inferior.
2. *(sistema)* Pestaña Link activa, con un botón grande **"Pegar link"** arriba de todo.
3. **[toca Pegar link]** → *(sistema)* lee el portapapeles (el navegador puede pedir permiso). Si el portapapeles no tiene un link, muestra "No encontramos un link en el portapapeles. Pegalo a mano o escribilo." y pone el foco en el campo.
4. *(sistema)* Busca título y miniatura como en A.
5. **[toca Guardar]** → Detalle.

Total: **3 toques**, ~6–8 s.

### F2 — Guardar desde una foto (Marta)
1. **[toca ➕ Guardar → pestaña Fotos]**.
2. Dos botones grandes: **"Sacar foto"** (cámara) y **"Elegir de la galería"** (permite varias).
3. **[elige 2 fotos del cuaderno]** → *(sistema)* las comprime (indicador por foto) y muestra miniaturas; la primera es la portada (se puede cambiar tocando otra → "Usar de portada").
4. **[escribe el título: "Pastafrola de mamá"]**. El campo de título está debajo de las fotos con foco automático después de elegirlas.
5. (Opcional) **[toca "Agregar ingredientes"]** → se despliega un área de texto para pegar o escribir líneas.
6. **[toca Guardar]** → Detalle con las fotos en galería deslizable.

### F3 — Buscar "arroz" (Flor)
1. En Recetas, **[toca el buscador]** (arriba, siempre visible, también se enfoca con el atajo "/" en teclado físico).
2. **[escribe "arroz"]** → *(sistema)* resultados en vivo en cada tecla (sin botón Buscar). Encuentra "Arroz con pollo" (título), "Pollo al curry" (ingrediente: arroz basmati) y "Guarniciones" (etiqueta "arroz"). Insensible a tildes: "arróz" o "ARROZ" dan lo mismo.
3. *(sistema)* Orden: favoritas primero, luego "la hice", luego "por probar"; dentro de cada grupo, coincidencia en título antes que en ingrediente o etiqueta, y luego las más recientes.
4. Cada tarjeta muestra **por qué** apareció cuando no es por el título: "Lleva: arroz basmati".
5. (Opcional) **[toca el chip "Favoritas"]** para quedarse solo con esas. El contador dice "3 recetas".
6. **[toca una tarjeta]** → Detalle.
7. Sin resultados: "No encontramos recetas con 'arroz'." + botón "Borrar búsqueda" + botón "Guardar una receta nueva".

### F4 — Escalar a la mitad (Tomás)
1. En el Detalle de "Guiso de lentejas (6 porciones)".
2. Bajo el título, la **calculadora de porciones**: `[ − ] 6 porciones [ + ]` y chips **×¼ ×½ ×2 ×3**.
3. **[toca ×½]** → *(sistema)* "3 porciones". Todas las cantidades se recalculan al instante con una animación corta de resaltado:
   - "500 g de lentejas" → "250 g de lentejas"
   - "1 ½ taza de caldo" → "¾ taza de caldo"
   - "3 huevos" → "1–2 huevos" con un ícono ⓘ: "Resultado no exacto (1,5). Usá 1 o 2 según el tamaño."
   - "sal a gusto" → igual.
4. *(sistema)* Aviso discreto debajo de la lista: "Los tiempos de cocción y el tamaño del molde no cambian en la misma proporción."
5. Un chip "Volver a 6 porciones" aparece mientras la receta esté escalada.
6. La escala **no modifica la receta guardada**; se recuerda mientras está abierta (y en modo cocina).

**Variante: por ingrediente**
1. **[mantiene presionado o toca el ícono ⚖ junto a "1 kg de carne picada"]** → se abre la hoja S7.
2. "¿Cuánto tenés de carne picada?" con campo numérico y la unidad ya puesta (g/kg conmutable).
3. **[escribe 300 g → Aplicar]** → *(sistema)* factor 0,3, porciones "1,8 → ~2 porciones", todo recalculado. Muestra: "Escalado según 300 g de carne picada".

### F5 — Cocinar en modo cocina (Tomás)
1. En el Detalle, **[toca "Cocinar"]** (botón grande fijo abajo).
2. *(sistema)* Pantalla completa, letra grande, pantalla siempre encendida (Wake Lock). Si el navegador no lo soporta, aviso una sola vez: "Tu navegador no permite mantener la pantalla prendida. Tocala de vez en cuando."
3. Arriba: título + porciones activas (respeta el escalado que venía del Detalle).
4. Dos secciones: **Ingredientes** y **Pasos**. Cada ítem es una fila alta (≥ 56 px); **[toque]** = tachado + atenuado; otro toque = destachar.
5. Si la receta no tiene pasos: se muestra solo Ingredientes y, si hay link, botón "Ver video/receta original".
6. **[toca "Terminar"]** → pregunta (hoja inferior): "¿La hiciste? Marcala como 'La hice'" [Sí, la hice] [Ahora no]. Vuelve al Detalle.
7. Si sale sin terminar (botón atrás), el tachado se conserva por 6 horas para retomar.

### F6 — Exportar la copia de seguridad (Marta)
1. **[toca ⚙️ Ajustes]**. Arriba de todo, la tarjeta **"Copia de seguridad"**: "Última copia: hace 45 días" (en ámbar si pasaron más de 30 días).
2. **[toca "Descargar copia"]** → *(sistema)* genera `recetario-copia-2026-12-12.json` con todas las recetas e imágenes. En el celular se abre la hoja de compartir del sistema (si está disponible) para mandarla a Drive, WhatsApp o mail; si no, se descarga.
3. *(sistema)* Toast "Copia lista: 42 recetas, 18 fotos (12,3 MB)". Se guarda la fecha.
4. **Importar:** **[toca "Restaurar desde un archivo"]** → elige el archivo → *(sistema)* valida, muestra resumen "Se agregarán 5 recetas nuevas y se actualizarán 2. No se borra nada." [Importar] [Cancelar] → toast con resultado.
5. Archivo corrupto o de otra app: "Este archivo no es una copia de Recetario o está dañado. No se cambió nada."

**Recordatorio suave:** si hay ≥ 5 recetas y pasaron ≥ 30 días desde la última copia (o nunca se hizo), un banner chico y descartable arriba de la lista de Recetas: "Hace un tiempo que no hacés una copia. [Hacer copia] [✕]". Al descartarlo, no vuelve por 14 días.

### F7 — Primer uso
1. Primera apertura: Recetas muestra la tarjeta de bienvenida (no un tutorial de varias pantallas):
   > **¡Hola! Acá guardás tus recetas.**
   > 1. Tocá **➕ Guardar** y pegá un link, un texto o una foto.
   > 2. Buscalas después por nombre o ingrediente.
   > 3. Ajustá las porciones con un toque.
   > Te dejamos una receta de ejemplo para que pruebes. Podés borrarla cuando quieras.
2. Debajo, la receta de ejemplo "Panqueques (ejemplo)" con etiqueta "ejemplo", con ingredientes y pasos, para probar escalar y el modo cocina.
3. La tarjeta se cierra con "Entendido" y no vuelve. Desde Ajustes → Ayuda se puede releer.

---

## 4. Wireframes

Ancho de referencia: 360–390 px. `▓` = imagen, `[ ]` = botón, `( )` = chip, `___` = campo.

### S1 — Recetas (con contenido)

```
┌────────────────────────────────────┐
│ Recetario                          │
│ ┌────────────────────────────────┐ │
│ │ 🔍 Buscá por nombre, ingred... ✕│ │
│ └────────────────────────────────┘ │
│ (Todas)(★ Favoritas)(La hice)(Por  │
│  probar)(#pastas)(#rápidas) →      │  ← chips con scroll horizontal
│                                    │
│ ⚠ Hace un tiempo que no hacés una  │
│   copia. [Hacer copia]         [✕] │  ← sólo si corresponde
│                                    │
│ 12 recetas                         │
│ ┌────────────────────────────────┐ │
│ │▓▓▓▓▓▓│ Arroz con pollo       ★ │ │
│ │▓▓▓▓▓▓│ 4 porc · 45 min          │ │
│ │▓▓▓▓▓▓│ (#rápidas)(#pollo)       │ │
│ └────────────────────────────────┘ │
│ ┌────────────────────────────────┐ │
│ │▓▓▓▓▓▓│ Pollo al curry   La hice │ │
│ │▓▓▓▓▓▓│ Lleva: arroz basmati    │ │  ← motivo de coincidencia
│ └────────────────────────────────┘ │
│ ...                                │
├────────────────────────────────────┤
│  📖 Recetas  │ (➕ Guardar) │ ⚙️ Ajustes│
└────────────────────────────────────┘
```

Tarjeta sin imagen: placeholder con ícono según fuente (▶ YouTube, ♪ TikTok, ◎ Instagram, 🔗 web, 📝 texto, 📷 foto) sobre un color cálido derivado del título.

### S1 — Recetas (estado vacío / primer uso)

```
┌────────────────────────────────────┐
│ Recetario                          │
│ ┌────────────────────────────────┐ │
│ │ ¡Hola! Acá guardás tus recetas.│ │
│ │ 1. Tocá ➕ Guardar y pegá un    │ │
│ │    link, un texto o una foto.  │ │
│ │ 2. Buscalas por nombre o       │ │
│ │    ingrediente.                │ │
│ │ 3. Ajustá porciones con un     │ │
│ │    toque.                      │ │
│ │               [ Entendido ]    │ │
│ └────────────────────────────────┘ │
│ ┌────────────────────────────────┐ │
│ │▓▓▓▓▓▓│ Panqueques (ejemplo)    │ │
│ │▓▓▓▓▓▓│ 6 porc · (#ejemplo)     │ │
│ └────────────────────────────────┘ │
│                                    │
│  [ ➕ Guardar mi primera receta ]  │
├────────────────────────────────────┤
│  📖 Recetas  │ (➕ Guardar) │ ⚙️ Ajustes│
└────────────────────────────────────┘
```

Estado vacío sin ejemplo (el usuario lo borró y no tiene recetas): ilustración simple de una olla, "Todavía no tenés recetas" + botón "Guardar mi primera receta".

### S2 — Guardar (pestaña Link)

```
┌────────────────────────────────────┐
│ Guardar receta                     │
│ [ 🔗 Link ][ 📝 Texto ][ 📷 Fotos ] │  ← pestañas segmentadas
│                                    │
│ ┌────────────────────────────────┐ │
│ │       📋  Pegar link           │ │  ← botón grande (alto 56)
│ └────────────────────────────────┘ │
│ Link                               │
│ ┌────────────────────────────────┐ │
│ │ https://www.tiktok.com/@...    │ │
│ └────────────────────────────────┘ │
│ ┌──────┐ Buscando datos del link…  │
│ │ ▓▓▓▓ │ (esqueleto de carga)      │
│ └──────┘                           │
│ Título *                           │
│ ┌────────────────────────────────┐ │
│ │ Fideos con manteca y queso     │ │
│ └────────────────────────────────┘ │
│                                    │
│ ▸ Agregar más detalles (opcional)  │  ← desplegable: porciones,
│                                    │    ingredientes, etiquetas, estado
│                                    │
├────────────────────────────────────┤
│ ┌────────────────────────────────┐ │
│ │          Guardar               │ │  ← fijo sobre la barra inferior
│ └────────────────────────────────┘ │
│  📖 Recetas  │ (➕ Guardar) │ ⚙️ Ajustes│
└────────────────────────────────────┘
```

Si el usuario empezó a cargar algo y toca otra sección de la barra, el borrador se conserva (se guarda en `sessionStorage`) y al volver sigue ahí; se ofrece "Descartar borrador".

### S2 — Guardar (pestaña Texto)

```
│ [ 🔗 Link ][ 📝 Texto ][ 📷 Fotos ] │
│ Título *                           │
│ ┌────────────────────────────────┐ │
│ │ Budín de limón                 │ │
│ └────────────────────────────────┘ │
│ Pegá la receta                     │
│ ┌────────────────────────────────┐ │
│ │ Ingredientes:                  │ │
│ │ 3 huevos                       │ │
│ │ 1 taza de azúcar               │ │
│ │ ...                            │ │
│ │ Preparación:                   │ │
│ │ Batir los huevos...            │ │
│ └────────────────────────────────┘ │
│ ✓ Detectamos 7 ingredientes y 4    │
│   pasos. Podés corregirlos después.│
│ [ Pegar del portapapeles ]         │
```

Si el texto no tiene encabezados reconocibles ("Ingredientes", "Preparación", "Pasos", "Procedimiento"), las líneas que empiezan con número/fracción o tienen unidad se toman como ingredientes y el resto como pasos. Si el título está vacío, se propone la primera línea del texto.

### S2 — Guardar (pestaña Fotos)

```
│ [ 🔗 Link ][ 📝 Texto ][ 📷 Fotos ] │
│ ┌───────────────┐┌───────────────┐ │
│ │  📷 Sacar foto ││ 🖼 Galería    │ │
│ └───────────────┘└───────────────┘ │
│ ┌────┐┌────┐┌────┐                 │
│ │▓▓▓▓││▓▓▓▓││ ⏳ │  ← comprimiendo │
│ │★  ✕││   ✕││    │  ★ = portada    │
│ └────┘└────┘└────┘                 │
│ Título *                           │
│ ┌────────────────────────────────┐ │
│ │ Pastafrola de mamá             │ │
│ └────────────────────────────────┘ │
│ ▸ Agregar más detalles (opcional)  │
```

### S3 — Detalle de receta

```
┌────────────────────────────────────┐
│ ←                      ✏️   ⋮      │  ← ⋮: Compartir, Duplicar, Borrar
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ ▓▓▓▓▓▓▓▓▓▓ portada ▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ Guiso de lentejas                  │
│ ▶ Ver en YouTube ↗   ⏱ 1 h 30 min  │
│ ( Por probar | La hice | ★ Favorita)│  ← selector segmentado
│ (#invierno)(#guisos)               │
│                                    │
│ ┌ Porciones ─────────────────────┐ │
│ │ [ − ]    3 porciones     [ + ] │ │
│ │ (×¼)(×½)(×2)(×3)               │ │
│ │ Escalado ×½ · (Volver a 6)     │ │
│ └────────────────────────────────┘ │
│                                    │
│ Ingredientes                       │
│ • 250 g  lentejas              ⚖  │
│ • ¾ taza caldo                 ⚖  │
│ • 1–2    huevos ⓘ              ⚖  │
│ • 1      cebolla               ⚖  │
│ • sal a gusto                      │
│ ⓘ Los tiempos de cocción y el     │
│   tamaño del molde no cambian en   │
│   la misma proporción.             │
│                                    │
│ Pasos                              │
│ 1. Remojar las lentejas...         │
│ 2. ...                             │
│                                    │
│ Mis notas                          │
│ "Le puse más pimentón"             │
│ Guardada el 12/12/2026             │
├────────────────────────────────────┤
│ ┌────────────────────────────────┐ │
│ │        🍳 Cocinar               │ │  ← fijo abajo
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

Receta incompleta (solo link + título): en lugar de Ingredientes aparece una tarjeta "Esta receta todavía no tiene ingredientes. [Agregar ingredientes]" y el link original destacado. La calculadora se oculta si no hay ingredientes con cantidad.

### S4 — Editar receta

```
┌────────────────────────────────────┐
│ ✕ Cancelar   Editar      Guardar   │
│ Portada  ▓▓▓▓ [Cambiar] [Quitar]   │
│ Título * ________________________  │
│ Link     ________________________  │
│ Porciones [ − ] 4 [ + ]            │
│ Tiempo   ___ min                   │
│ Estado   (Por probar|La hice|★)    │
│ Etiquetas (#pastas ✕) + agregar___ │  ← sugiere etiquetas existentes
│                                    │
│ Ingredientes                       │
│ [ Pegar o escribir varias líneas ] │  ← abre área de texto → parsea
│ ┌──┬──────┬───────────┬───┬──┐     │
│ │2 │taza ▾│arroz      │nota│⋮│     │  ← fila editable
│ │½ │cdita▾│sal        │    │⋮│     │
│ │3 │unid ▾│huevos     │    │⋮│     │
│ │  │a gusto│pimienta  │    │⋮│     │
│ └──┴──────┴───────────┴───┴──┘     │
│ [ + Agregar ingrediente ]          │
│                                    │
│ Pasos                              │
│ 1. ______________________  ⋮       │
│ [ + Agregar paso ]                 │
│ Notas  __________________________  │
│                                    │
│ [ 🗑 Borrar receta ]               │
└────────────────────────────────────┘
```

Cada fila de ingrediente: cantidad (texto libre que acepta "1 1/2", "½", "1,5"), unidad (selector con las unidades argentinas), nombre, nota. ⋮ = subir, bajar, borrar. El "Guardar" de arriba y un botón "Guardar cambios" fijo abajo hacen lo mismo. Salir con cambios sin guardar → "¿Descartar los cambios?".

### S5 — Modo cocina

```
┌────────────────────────────────────┐
│ ✕ Salir     Guiso de lentejas      │
│             3 porciones  ☀ prendida│  ← indicador de Wake Lock
│                                    │
│ INGREDIENTES            2 de 5 ✓   │
│ ┌────────────────────────────────┐ │
│ │ ̶2̶5̶0̶ ̶g̶ ̶l̶e̶n̶t̶e̶j̶a̶s̶                 │ │  ← tachado, atenuado
│ ├────────────────────────────────┤ │
│ │ ¾ taza caldo                   │ │  ← letra 22–24 px, filas ≥ 56 px
│ ├────────────────────────────────┤ │
│ │ ...                            │ │
│ └────────────────────────────────┘ │
│ PASOS                   0 de 4 ✓   │
│ ┌────────────────────────────────┐ │
│ │ 1  Remojar las lentejas en     │ │
│ │    agua fría toda la noche.    │ │
│ └────────────────────────────────┘ │
│ ...                                │
│ ┌────────────────────────────────┐ │
│ │           Terminar             │ │
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

Sin barra inferior. Botón de tamaño de letra (A− / A+) en el encabezado. Toque en cualquier lugar de la fila tacha (no hace falta apuntar a un checkbox chico).

### S6 — Ajustes

```
┌────────────────────────────────────┐
│ Ajustes                            │
│ ┌ Copia de seguridad ────────────┐ │
│ │ Última copia: hace 45 días ⚠   │ │
│ │ Tus recetas viven solo en este │ │
│ │ celular. Guardá una copia por  │ │
│ │ si lo perdés o lo cambiás.     │ │
│ │ [ ⬇ Descargar copia ]          │ │
│ │ [ ⬆ Restaurar desde archivo ]  │ │
│ └────────────────────────────────┘ │
│ ┌ Apariencia ────────────────────┐ │
│ │ (Automático | Claro | Oscuro)  │ │
│ └────────────────────────────────┘ │
│ ┌ Almacenamiento ────────────────┐ │
│ │ 42 recetas · 18 fotos · 12 MB  │ │
│ │ ▓▓▓░░░░░░░ 3 % del espacio     │ │
│ │ Protegido contra borrado ✓     │ │
│ └────────────────────────────────┘ │
│ ┌ Ayuda ─────────────────────────┐ │
│ │ › Cómo instalar la app         │ │
│ │ › Cómo guardar desde TikTok/IG │ │
│ │ › Ver la bienvenida de nuevo   │ │
│ └────────────────────────────────┘ │
│ ┌ Zona peligrosa ────────────────┐ │
│ │ [ Borrar todas las recetas ]   │ │  ← pide escribir "BORRAR"
│ └────────────────────────────────┘ │
│ Recetario v1.0 · Privado: nada sale│
│ de tu celular.                     │
├────────────────────────────────────┤
│  📖 Recetas  │ (➕ Guardar) │ ⚙️ Ajustes│
└────────────────────────────────────┘
```

### S7 — Hoja "Escalar por ingrediente"

```
┌────────────────────────────────────┐
│              ───                   │  ← agarradera
│ ¿Cuánto tenés de carne picada?     │
│ La receta pide 1 kg.               │
│ ┌──────────────┐ ( g | kg )        │
│ │ 300          │                   │
│ └──────────────┘                   │
│ Vas a cocinar ×0,3 (~2 porciones)  │  ← vista previa en vivo
│ ┌────────────────────────────────┐ │
│ │          Aplicar               │ │
│ └────────────────────────────────┘ │
│            Cancelar                │
└────────────────────────────────────┘
```

Si el ingrediente es "a gusto" o no tiene cantidad, el ícono ⚖ no aparece.

### S6b — Ayuda: cómo instalar

Pantalla de texto con dos bloques ilustrados: **Android (Chrome)**: menú ⋮ → "Instalar app". **iPhone (Safari)**: botón Compartir → "Agregar a inicio". Si la app detecta que ya está instalada (`display-mode: standalone`), dice "¡Ya la tenés instalada!".

---

## 5. Microcopy y tono

- Voseo argentino, cálido y breve: "Guardá", "Buscá", "Tocá", "Pegá".
- Sin jerga técnica: nunca "IndexedDB", "JSON", "caché". Se dice "copia de seguridad", "archivo", "este celular".
- Errores que dicen qué pasó y qué hacer: "No pudimos leer el título del link. Escribilo vos." (no "Error 403").
- Confirmaciones con toast de 4 s y acción "Deshacer" cuando se puede (borrar receta, cambiar estado).

---

## 6. Revisión con las 10 heurísticas de Nielsen

Se recorrió cada flujo (F1–F7) contra cada heurística. Columna "Estado inicial" = cómo estaba el primer borrador del flujo; "Corrección" = qué se cambió (ya incorporado arriba).

| # | Heurística | Hallazgo en el borrador | Estado inicial | Corrección aplicada |
|---|---|---|---|---|
| 1 | **Visibilidad del estado del sistema** | Al pegar un link no se sabía si la app estaba buscando el título o si había fallado. | ❌ | Esqueleto de carga + "Buscando datos del link…"; tope de 3 s y luego sigue en silencio con el campo de título enfocado. Compresión de fotos con indicador por foto. Indicador "☀ prendida" en modo cocina. Contador "12 recetas" al filtrar. |
| 1 | | Al escalar no quedaba claro que la receta estaba modificada. | ❌ | Leyenda "Escalado ×½" + chip "Volver a 6" + resaltado breve de las cantidades que cambiaron. |
| 2 | **Relación con el mundo real** | Unidades y términos técnicos ("factor 0,5", "JSON", "exportar"). | ❌ | Unidades argentinas (cda, cdita, taza, pizca); "×½" en chips; "Descargar copia" / "Restaurar desde archivo" en vez de exportar/importar; fracciones ½ ¾ en lugar de 0,5. |
| 3 | **Control y libertad del usuario** | Borrar receta era irreversible; salir de Guardar perdía lo escrito. | ❌ | Toast con "Deshacer" (5 s) al borrar; borrador de Guardar persistido; "¿Descartar los cambios?" en Editar; chip "Volver a N porciones"; modo cocina se puede salir en cualquier momento y conserva tachados. |
| 4 | **Consistencia y estándares** | El botón principal estaba arriba en algunas pantallas y abajo en otras. | ❌ | Acción principal siempre en botón ancho fijo abajo (Guardar, Cocinar, Aplicar, Terminar). Volver siempre arriba a la izquierda. Mismos chips para estado y etiquetas en lista, detalle y edición. |
| 5 | **Prevención de errores** | Se podía guardar sin título; "Borrar todo" con un toque; importar podía pisar recetas. | ❌ | Título autocompletado (link → oEmbed → nombre de la fuente + fecha) para que nunca quede vacío; "Borrar todas" exige escribir BORRAR; importar muestra resumen previo y fusiona sin borrar; el parser nunca descarta texto (si no entiende, va al nombre). |
| 6 | **Reconocer antes que recordar** | Al agregar etiquetas había que acordarse cómo se habían escrito antes. | ❌ | Autocompletar con etiquetas existentes; chips de etiquetas frecuentes como filtros en Recetas; "Lleva: arroz basmati" explica por qué aparece un resultado. |
| 7 | **Flexibilidad y eficiencia** | El usuario frecuente de Android tenía que abrir la app para guardar. | ⚠ | Web Share Target (2 toques desde TikTok); pegado de varias líneas de ingredientes a la vez; atajo "/" para buscar con teclado; ×½ en un toque; escalar por ingrediente para expertos. |
| 8 | **Diseño estético y minimalista** | El formulario de Guardar mostraba los 12 campos de entrada. | ❌ | Solo Link + Título visibles; "Agregar más detalles (opcional)" desplegable. Barra inferior de 3 secciones. Bienvenida en una tarjeta, no un carrusel. |
| 9 | **Ayudar a reconocer y recuperarse de errores** | Mensajes genéricos ("Error al importar"). | ❌ | Mensajes en lenguaje simple con salida: "Este archivo no es una copia de Recetario o está dañado. No se cambió nada."; "No encontramos un link en el portapapeles. Pegalo a mano."; almacenamiento lleno: "No hay más espacio. Hacé una copia y borrá fotos que no uses." |
| 10 | **Ayuda y documentación** | No había forma de saber cómo instalar ni cómo usar "Compartir". | ❌ | Ajustes → Ayuda (instalar en Android/iPhone, guardar desde redes, ver bienvenida). Receta de ejemplo para practicar. Ícono ⓘ en "1–2 huevos" con explicación. |

### Verificación posterior

Con las correcciones aplicadas, se volvió a recorrer cada flujo:

| Flujo | H1 | H2 | H3 | H4 | H5 | H6 | H7 | H8 | H9 | H10 |
|---|---|---|---|---|---|---|---|---|---|---|
| F1 Guardar link | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| F2 Guardar foto | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| F3 Buscar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| F4 Escalar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| F5 Modo cocina | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| F6 Copia | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| F7 Primer uso | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

Pendiente de validar con usuarios reales en la Fase 4 (pruebas E2E y revisión visual): legibilidad del modo cocina en iPhone SE y comprensión de "1–2 huevos".
