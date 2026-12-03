# Sistema de diseño

> **v2 (0.5.0, 2026-12-03).** Rediseño completo. La tabla de tokens de más abajo describe la v1; los valores vigentes
> están al final de `src/styles.css` (bloque «DISEÑO v2»): claro `--bg #f3f4fb`, `--panel #fff`, `--accent #5b5bf0`,
> `--warm #ff7a45`; oscuro `--bg #0c0e1a`, `--panel #14172a`, `--accent #8583ff`. Barra de iconos con degradado
> `--rail-a → --rail-b`. Radio base 14 px. Componentes nuevos: `.rail`, `.ws-head`, `.tool` (ficha), `.tool-banner`,
> `.home-*` (pantalla de inicio, `Launcher.jsx`). Principio añadido: **se empieza por la tarea, no por la herramienta**.

## Principios

1. **Una fase, una pantalla.** Cinco espacios de trabajo (📍 Sitio · 🛫 Vuelo · ⚙️ Procesar · 📐 Medir · 📄 Entregar);
   cada uno muestra solo sus herramientas. Nada de «todo a la vista».
2. **El mapa manda.** El panel lateral se pliega; los resultados aparecen sobre el mapa y en la barra de estado.
3. **Todo se encuentra con Ctrl+K.** La paleta lista cada función con su espacio de trabajo.
4. **Honestidad visible.** Cada resultado dice de dónde sale: 📡 medido en un modelo, ✍️ introducido a mano, 🇨🇭 dato
   oficial, ⚠️ dudoso. Las estimaciones llevan su aviso junto al número, no en letra pequeña aparte.
5. **Dos idiomas de primera.** Español y alemán suizo (ss, nunca ß; terminología de obra suiza: Dachaufmass, First,
   Traufe, Ortgang, Offerte, MWST).

## Tokens (src/styles.css)

| Variable | Oscuro | Claro | Uso |
|---|---|---|---|
| `--bg` | `#0f1418` | `#eef1f4` | Fondo |
| `--panel` | `#171f26` | `#ffffff` | Paneles |
| `--panel-2` | `#1f2a33` | `#f1f4f7` | Botones, campos |
| `--line` | `#2a3742` | `#d3dae1` | Bordes |
| `--text` | `#e6edf3` | `#16202a` | Texto |
| `--muted` | `#8b9aa7` | `#5b6875` | Texto secundario |
| `--accent` | `#34d399` | `#0f9d6c` | Acción, selección |
| `--accent-2` | `#1f8f6a` | `#0f8a60` | Fondo de elemento activo |
| `--danger` | `#f87171` | `#dc2626` | Borrar, error |
| `--float` | `rgba(23,31,38,.95)` | `rgba(255,255,255,.96)` | Paneles flotantes sobre el mapa |

El tema se guarda en `localStorage` (`workpulse.theme`) y se aplica con `data-theme` en `<html>`. El claro está
pensado para pantallas a pleno sol.

Colores de capa en el mapa: distancia `#34d399`, área `#60a5fa`, volumen `#f59e0b`, faldón `#f472b6`, curvas
`#fbbf24`. Pendiente: verde (0°) → amarillo (15°) → naranja (30°) → rojo (45°+).

## Componentes

| Clase | Qué es |
|---|---|
| `.block` + `.block-label` | Sección del panel con título en versalitas |
| `.tools` / `.tool.active` | Rejilla de herramientas |
| `.ws-tabs` | Pestañas de espacio de trabajo (icono + etiqueta) |
| `.row.small` | Etiqueta + control en una línea |
| `.plan-panel`, `.plan-stats` | Tarjeta de parámetros y fichas de resultado |
| `.list` | Listas de mediciones con botón ✕ |
| `.hint` | Explicación breve bajo un control |
| `.weather-card.weather-ok|warn|no` | Veredicto en verde, ámbar o rojo |
| `.spec-table` | Tablas de datos (perfiles, cantidades) |
| `.center-overlay` | Diálogo a pantalla completa (Centro del dron) |
| `.palette` | Paleta de comandos |
| `.status` | Barra de estado flotante |

## Reglas de interacción

- Las herramientas de medir siguen activas tras cada trazo; se sale con ✕, Esc reinicia, Enter termina y Retroceso
  deshace el último punto.
- Toda ventana de informe se abre en el mismo clic (si no, el navegador la bloquea) y se rellena después.
- Toda llamada de red lleva tiempo límite y un mensaje claro si falla.
- Un botón existe solo si la función detrás funciona; lo no validado en campo lo dice en su texto de ayuda.

## Pendiente

Formularios propios en vez de `prompt()`, iconografía vectorial en lugar de emojis, paneles redimensionables y
acoplables, vista dividida, menú contextual, deshacer/rehacer global, disposición revisada para móvil.
