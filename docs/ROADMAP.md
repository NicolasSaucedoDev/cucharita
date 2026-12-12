# Roadmap

## Plan de trabajo de la v1

| Fase | Entregables | Estado |
|---|---|---|
| 1. Producto y UX | `PRODUCTO.md`, `UX.md`, `DECISIONES.md`, `ROADMAP.md` | ✅ Terminada |
| 2. UI y sistema de diseño | `DISENO.md`, tokens, componentes base, nombre e ícono | ✅ Terminada |
| 3. Desarrollo | Modelo de datos, lógica de dominio con TDD, pantallas | ✅ Terminada |
| 4. QA | Unitarias (> 90 % dominio, ≥ 50 casos de parser), E2E Playwright, capturas, Lighthouse, axe, casos borde, `QA.md` | ✅ Terminada |
| 5. Publicación | GitHub Actions, GitHub Pages, `README.md`, licencia MIT | ✅ Publicada en https://nicolassaucedodev.github.io/cucharita/ |

## Después de la v1 (fuera de alcance por ahora)

Ordenado por valor estimado para el usuario vs. esfuerzo. Todo respeta los principios: gratis, privado y sin servidor salvo que se diga lo contrario.

### v1.1 — Mejoras chicas
- **Lista de compras**: elegir recetas y juntar sus ingredientes (sumando los que coinciden). Muy pedida; queda afuera de la v1 para mantener el foco.
- **Compartir una receta** como texto prolijo (WhatsApp) o como archivo para que otra persona la importe.
- **Web Share Target con fotos** (método POST): compartir una captura directamente desde la galería.
- **Ordenar** la lista por nombre, fecha o más cocinadas.
- **Historial "la hice"**: cuántas veces y cuándo.

### v1.2 — Cocina más inteligente
- **Conversión tazas ↔ gramos** por ingrediente (tabla de densidades: harina, azúcar, arroz, etc.).
- **Conversión de unidades** entre cucharadas, cucharaditas y tazas al escalar ("24 cditas" → "½ taza").
- **Temporizadores** en el modo cocina detectados de los pasos ("hornear 40 minutos").
- **Escalado de moldes** (de molde de 20 cm a 24 cm).

### v2 — Funciones que requieren repensar los principios
- **Lectura de texto en fotos (OCR)**: posible en el dispositivo con Tesseract.js (pesado, ~10 MB) o con APIs del sistema; evaluar costo/beneficio.
- **IA** para extraer ingredientes de un video o de una web: requiere un servicio externo → choca con "costo cero" y "privado". Solo como opción explícita del usuario.
- **Sincronización entre dispositivos**: opciones sin servidor propio (archivo en Google Drive/iCloud del usuario, o WebRTC entre dispositivos) antes que un backend.
- **Cuentas** y **parte social** (seguir, compartir públicamente): fuera de la visión actual; solo si hay demanda clara.

### Ideas sueltas para evaluar
- Importar desde otras apps de recetas (Paprika, notas de Google Keep).
- Leer datos estructurados (`schema.org/Recipe`) de páginas web, si en algún momento se acepta un intermediario.
- Sugerencias de "qué cocino con lo que tengo" a partir de ingredientes.
- Accesibilidad extra: lectura en voz alta de los pasos en modo cocina.
