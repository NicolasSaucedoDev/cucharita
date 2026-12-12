# Diseño — Cucharita

Sistema de diseño de la app. Los tokens viven en `src/index.css` (variables CSS + `@theme` de Tailwind) y los componentes en `src/ui/`. El catálogo vivo está en la ruta **`/diseno`** de la app: ahí se ve cada componente en claro y oscuro.

## 1. Nombre e ícono

### Nombre: **Cucharita**

Candidatos evaluados (corto, fácil de decir, que entre debajo del ícono en el celular, ≤ 12 letras):

| Nombre | A favor | En contra |
|---|---|---|
| **Cucharita** ✅ | Cálido, argentino ("cdita"), evoca medir y ajustar cantidades, que es lo que diferencia a la app. 9 letras: entra entero bajo el ícono. | — |
| Recetario | Descriptivo | Genérico, imposible de distinguir en una búsqueda. |
| Sazón | Corto, lindo | Remite a condimentos, no a guardar recetas. |
| Fogón | Muy argentino | Remite a asado/campamento. |
| Tupper | Gracioso | Marca registrada. |
| PelaCocina | Es el nombre del proyecto | Más largo, menos claro para alguien nuevo. |

Lema: **"Tus recetas a mano."**

### Ícono

Una cuchara de madera crema, inclinada, sobre fondo terracota, con un corazón color miel ("lo que más te gusta"). Archivos:

- `public/favicon.svg` — fuente vectorial con esquinas redondeadas (favicon y base de los PNG "any").
- `public/icon-source.svg` — versión a sangre con zona segura del 80 % para el ícono **maskable** de Android y el de iPhone.
- PNG generados: `pwa-64x64`, `pwa-192x192`, `pwa-512x512`, `maskable-icon-512x512`, `apple-touch-icon-180x180`, `favicon.ico`.

![Ícono](capturas/fase2/icono.png)

## 2. Color

Paleta cálida y apetitosa: crema de fondo, terracota (tomate) como primario, albahaca para "la hice", miel para favoritas. Todos los pares texto/fondo verificados con la fórmula WCAG 2.1.

### Modo claro

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `bg` | `#FFF8F0` | Fondo de la app | — |
| `surface` | `#FFFFFF` | Tarjetas, campos, hojas | — |
| `surface-2` | `#F6EBDD` | Fondos secundarios, esqueletos | — |
| `line` | `#EAD9C6` | Bordes decorativos | (decorativo) |
| `line-strong` | `#A08A78` | Bordes de campos y botones secundarios | 3,28 : 1 sobre blanco ✅ (≥ 3) |
| `ink` | `#2A1A10` | Texto principal | 15,9 : 1 ✅ |
| `ink-muted` | `#6B5444` | Texto secundario | 6,7 : 1 ✅ |
| `primary` | `#B93A12` | Botón principal, links, foco de campos | blanco sobre él 5,71 : 1 ✅; sobre fondo 5,42 : 1 ✅ |
| `primary-soft` / `on-primary-soft` | `#FBE3D6` / `#8A2A0A` | Etiquetas, chips suaves | 7,06 : 1 ✅ |
| `accent` | `#3D6B21` | "La hice" | 6,0 : 1 ✅ |
| `fav` / `fav-star` | `#A55F00` / `#E8A317` | Texto favorita / estrella (ícono) | 4,71 : 1 ✅ |
| `danger` | `#B42318` | Errores, borrar | 6,24 : 1 ✅ |
| `warning-bg` / `warning-ink` | `#FEF3C7` / `#7A4A00` | Recordatorio de copia | 6,72 : 1 ✅ |
| `focus` | `#1D4ED8` | Anillo de foco | contrasta con todos los fondos |

### Modo oscuro

Fondo marrón muy oscuro (no negro puro, para que sea cálido y no "queme" en OLED).

| Token | Valor | Contraste |
|---|---|---|
| `bg` / `surface` / `surface-2` | `#17110D` / `#221913` / `#2E231B` | — |
| `ink` | `#F7EDE4` | 16,2 : 1 ✅ |
| `ink-muted` | `#C2AE9E` | 8,77 : 1 ✅ |
| `primary` (con texto `#2A1206`) | `#FF8A5C` | 7,61 : 1 ✅; sobre fondo 8,06 : 1 ✅ |
| `primary-soft` / `on-primary-soft` | `#4A2418` / `#FFC2A6` | 8,68 : 1 ✅ |
| `accent` | `#9BCB6E` | 9,94 : 1 ✅ |
| `fav` | `#F5B942` | 10,6 : 1 ✅ |
| `danger` | `#FF8A80` | 8,2 : 1 ✅ |
| `line-strong` | `#7A6656` | 3,18 : 1 sobre superficie ✅ |

El tema se elige en Ajustes: **Automático** (sigue al sistema, valor por defecto), **Claro** u **Oscuro**. Se aplica con una clase `dark` en `<html>` desde un script en línea en `index.html`, antes del primer pintado, para que no haya parpadeo.

## 3. Tipografía

**Fuente del sistema** (`system-ui`, San Francisco en iPhone, Roboto en Android). Cero bytes de descarga, se ve nativa y funciona offline desde el primer momento (ver D-023).

| Rol | Tamaño / peso | Uso |
|---|---|---|
| Título de pantalla | 24 px / 700–800 | Encabezado de cada pantalla |
| Título de receta (detalle) | 28–30 px / 800 | Detalle |
| Subtítulo | 18 px / 600 | Secciones ("Ingredientes") |
| Texto | 16 px / 400, interlineado 1,5 | Todo el contenido. **Nunca menos de 16 px en campos** (evita el zoom automático de iOS). |
| Secundario | 14 px / 400–500 | Metadatos, ayudas |
| Mínimo | 12 px / 500 | Solo etiquetas en tarjetas |
| Modo cocina | 22 px base, ajustable (A− / A+) hasta 30 px | Ingredientes y pasos |

Las fracciones (½ ¼ ¾ ⅓ ⅔ ⅛) se escriben con los caracteres Unicode, que todas las fuentes del sistema incluyen.

## 4. Espaciado, radios y sombras

- **Espaciado:** escala de 4 px de Tailwind. Márgenes laterales de pantalla: 16 px. Separación entre tarjetas: 12 px. Entre secciones: 24–32 px.
- **Radios:** `sm` 8 px · `md` 12 px (campos, miniaturas) · `lg` 16 px (tarjetas, botones) · `xl` 24 px (hoja inferior) · `full` (chips, botones de ícono).
- **Sombras:** `shadow-card` (sutil, para tarjetas) y `shadow-raised` (hojas y toasts). En oscuro las sombras son más densas y la jerarquía se marca sobre todo con el color de superficie.

## 5. Movimiento

- Duraciones cortas: 150 ms (colores, presión), 160–220 ms (entrada de hojas y toasts) con curva `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Al presionar un botón se achica al 98 % (respuesta táctil).
- **`prefers-reduced-motion: reduce`** anula animaciones y transiciones de forma global.

## 6. Reglas de accesibilidad

- **Áreas táctiles ≥ 44 × 44 px**: botones `min-h-11`, botones de ícono `size-11`, chips `min-h-11`, la ✕ de las etiquetas tiene un área de 44 px aunque el ícono sea de 16. En modo cocina las filas miden ≥ 56 px.
- **Contraste WCAG AA** en todo el texto (tablas de arriba) y ≥ 3 : 1 en bordes de controles.
- **Foco visible**: anillo de 3 px azul (`focus`) con separación de 2 px en todos los elementos enfocables, en claro y oscuro.
- Íconos decorativos con `aria-hidden`; botones de solo ícono con `aria-label` obligatorio (el componente no compila sin él).
- Errores de campos con `role="alert"` y `aria-invalid`; ayudas vinculadas con `aria-describedby`.
- Toasts dentro de una región `aria-live` siempre montada.
- La hoja inferior usa `<dialog>` nativo: atrapa el foco, cierra con Esc y devuelve el foco al cerrar.
- **axe-core sobre el catálogo: 0 violaciones** en claro y oscuro (ver `QA.md` en la Fase 4).

## 7. Componentes base (`src/ui/`)

| Componente | Archivo | Variantes / notas |
|---|---|---|
| Botón | `Button.tsx` | `primary`, `secondary`, `ghost`, `danger`; tamaños `md` (44 px) y `lg` (56 px, acción principal fija abajo); `block`; con ícono; estado `loading`. `IconButton` circular de 44 px. |
| Campo de texto | `TextField.tsx` | `TextField` (con ícono inicial, elemento final, ayuda, error) y `TextArea`. |
| Chip | `Chip.tsx` | `FilterChip` (conmutable, `aria-pressed`) para filtros y escalado rápido; `TagChip` para etiquetas, con quitar opcional. |
| Control segmentado | `SegmentedControl.tsx` | Grupo de radios accesible: estado de la receta, tema, pestañas de Guardar. |
| Tarjeta de receta | `RecipeCard.tsx` | Miniatura o marcador por fuente con color estable según el título; título de hasta 2 líneas; motivo de coincidencia; porciones y tiempo; etiquetas; insignia de estado. |
| Hoja inferior | `BottomSheet.tsx` | `<dialog>` modal con agarradera, título, descripción y cerrar. |
| Toast | `Toast.tsx` + `toast-context.ts` | Uno a la vez, arriba de la barra inferior; con acción ("Deshacer") y tono de error. |
| Estado vacío | `EmptyState.tsx` | Ícono en círculo, título, texto y acción. |
| Esqueleto | `Skeleton.tsx` | Bloque genérico y `RecipeCardSkeleton`. |
| Íconos | `Icon.tsx` | Set propio en SVG en línea (30 íconos, sin fuente de íconos). |

## 8. Revisión visual

Capturas en iPhone SE (375 × 667) del catálogo, revisadas en claro y oscuro:

| | Claro | Oscuro |
|---|---|---|
| Catálogo | [catalogo-claro.png](capturas/fase2/catalogo-claro.png) | [catalogo-oscuro.png](capturas/fase2/catalogo-oscuro.png) |
| Hoja inferior | [hoja-claro.png](capturas/fase2/hoja-claro.png) | [hoja-oscuro.png](capturas/fase2/hoja-oscuro.png) |
| Toast | [toast-claro.png](capturas/fase2/toast-claro.png) | [toast-oscuro.png](capturas/fase2/toast-oscuro.png) |

Correcciones hechas tras mirar las capturas:

1. **El primer ícono parecía una lupa** (cuchara redonda con un aro interior). Se rediseñó con una cuchara más alargada, cuello que se afina y mango que se ensancha, y se reemplazó el punto amarillo por un corazón.
2. **El texto de ayuda del buscador se cortaba** en 375 px ("Buscá por nombre, ingrediente o etic…"). Se acortó a "Buscá por nombre o ingrediente".
3. **El botón "Deshacer" del toast en oscuro** casi no se distinguía del texto. Se le dio un color propio para cada modo.
