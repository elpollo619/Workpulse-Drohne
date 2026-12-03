# Revisión de seguridad y privacidad — Workpulse Drohne

Fecha: 2026-12-03. Método: lectura de código (sin ejecución, sin pruebas
dinámicas). Solo se listan problemas localizables en el código; lo que no pudo
comprobarse se marca **no verificado**. Las líneas corresponden al árbol leído
ese día (había edición concurrente en `src/`).

Severidad: **alta** = pérdida/exposición de datos de clientes realista en el uso
previsto · **media** = explotable con una condición adicional (archivo
malicioso, API comprometida, red compartida) · **baja** = impacto o
probabilidad reducidos · **info** = sin riesgo directo, conviene saberlo.

## 0. Modelo de amenaza

- Un usuario (el propietario), navegador de escritorio/tableta, datos en `localStorage`.
- Datos sensibles: coordenadas y direcciones de inmuebles de clientes, fotos de
  propiedades (miniaturas de inspección), notas, planos.
- La app publicada es pública; el servidor de procesamiento es opcional y local.
- Vectores realistas: (1) archivo recibido de un tercero (copia `.json`, foto
  con nombre manipulado); (2) otra web abierta en el mismo navegador mientras
  corre el servidor local; (3) red local/Wi-Fi compartida en obra u oficina;
  (4) respuesta manipulada de una API externa; (5) dependencia comprometida;
  (6) pérdida o acceso al dispositivo.

Todas las ventanas de informe se crean con `window.open('', '_blank')` +
`document.write`. Esa ventana **hereda el origen de la app**: cualquier script
inyectado en el HTML generado puede leer `localStorage` (todos los proyectos).

## 1. Tabla de hallazgos

| ID | Sev. | Hallazgo | Ubicación |
|---|---|---|---|
| S1 | **alta** | Proxy y NodeODM sin autenticación, escuchando en todas las interfaces | `server/index.js:124`; `server/docker-compose.yml:11-12` |
| S2 | **alta** | CORS `*` en el proxy: cualquier web abierta en el navegador puede listar tareas y descargar ortofotos | `server/index.js:32-38,99-101,114-122` |
| S3 | **media** | `printIntel`: la función `esc` no escapa nada; cadenas de APIs van a `document.write` | `src/App.jsx:345,355-381` |
| S4 | **media** | Informe de inspección: `d.image` sin escapar en atributo `src` | `src/lib/inspection.js:104` |
| S5 | **media** | Situationsplan: nombre de proyecto, etiquetas de punto, dirección GWR y n.º de parcela sin escapar en SVG | `src/lib/siteplan.js:176,201,234,237` |
| S6 | **media** | Popup de Leaflet con `p.label` como HTML | `src/components/MapView.jsx:322` |
| S7 | **media** | Restauración de proyecto casi sin validación (alimenta S4–S6, S9, S10) | `src/App.jsx:745-759` |
| S8 | **media** | Subidas sin límites y temporales no borrados si falla NodeODM | `server/index.js:27,56,82-83,93-95` |
| S9 | **media** | Plano de fachada: nombre de fachada/proyecto sin escapar (HTML, `<title>` y SVG descargable) | `src/lib/facade.js:114-115,201` |
| S10 | baja | Informe de medición: `g.elev` sin escapar | `src/lib/report.js:43` |
| S11 | baja | Popup de cobertura con nombre de archivo de foto como HTML | `src/components/MapView.jsx:442` |
| S12 | baja | Informe solar: valores de API sin escapar en popup | `src/App.jsx:400-409` → `MapView.jsx:422` |
| S13 | baja | Recorrido de ruta hacia NodeODM por `:uuid`/`:asset` sin validar | `server/index.js:106,116` |
| S14 | baja | Stream de descarga sin manejador de error ni cabeceras | `server/index.js:117-118` |
| S15 | baja | Servidor de desarrollo Vite expuesto a la LAN con proxy a `/api` | `vite.config.js:36,38-40` |
| S16 | baja | Service worker cachea respuestas de error y nunca purga | `public/sw.js:14-34` |
| S17 | baja | Origen compartido `elpollo619.github.io` entre todos los sitios Pages del usuario | despliegue |
| S18 | baja | Datos en `localStorage` en claro; sin cifrado ni caducidad | `src/lib/storage.js:15-17` |
| S19 | baja | Dependencias del servidor sin lockfile, instaladas con `--no-audit`; `multer` 1.x | `server/install.sh:41`; `server/package.json:14` |
| S20 | baja | Imagen Docker `opendronemap/nodeodm:latest` sin fijar versión | `server/docker-compose.yml:10` |
| S21 | baja | Sin Content-Security-Policy | `index.html`, `360/index.html` |
| S22 | info | Coordenadas de clientes enviadas a servicios externos | ver `API_INTEGRATIONS.md` §6 |
| S23 | info | Informes y copias incluyen posición GPS de las fotos | `src/lib/inspection.js:94,106-107`; `src/App.jsx:735-743` |
| S24 | info | Avisos de `npm audit` en la cadena de build | `package.json:24-27` |
| S25 | info | Acciones de GitHub fijadas por etiqueta, no por SHA; `contents: write` | `.github/workflows/deploy.yml:12-13,23-24` |
| S26 | info | URL de teja STAC usada sin comprobar host | `src/lib/terrain.js:68-76` |
| S27 | info | Sin secretos en el repositorio (comprobado) | §7 |

## 2. XSS en generadores de HTML e informes

### S3 — `printIntel` no escapa (media)

`src/App.jsx:345`: `const esc = (s) => String(s ?? '—')` — convierte a cadena
pero no sustituye `<`, `>`, `&`, `"`. Se usa para interpolar en HTML:

| Línea | Dato | Origen |
|---|---|---|
| 355 | `z.name`, `z.restriction` | BAZL (identify) |
| 358 | `z.name`, `z.period` | BAFU |
| 361 | `intel.bln.name`, `intel.bln.objNr` (este sin `esc`) | BAFU |
| 364 | dirección, municipio, parcela, EGID; `yearBuilt`, `areaM2`, `floors` sin `esc` | GWR (BFS) |
| 367 | tipo de zona, municipio, cantón | ARE |
| 370-373 | parcela, EGRID, `themeLabel.es` (código de tema del API si no está en la tabla, `oereb.js:84`), `r.text`, cantón | ÖREB BE / catastro |
| 381 | nombre de estación | CSV de MeteoSuiza |

Las fuentes son APIs oficiales por HTTPS, así que hace falta una respuesta
manipulada o un dato registral con HTML; pero la función se llama `esc` y da una
falsa sensación de seguridad. La misma tarjeta en React (`App.jsx:1436-1509`) sí es segura.

**Corrección:** sustituir por un escape real compartido y aplicarlo a todos los valores:

```js
// src/lib/html.js
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c])
```

### S4 — `d.image` en el informe de inspección (media)

`src/lib/inspection.js:104`: `` `<img src="${d.image}" …>` ``. El resto del
informe usa `esc`, pero `image` no. Normalmente es un `data:image/jpeg` generado
por canvas (`InspectionEditor.jsx:155`); sin embargo `restoreProject` acepta
cualquier JSON (S7). Un archivo de copia manipulado con
`"image": "x\" onerror=\"…"` ejecuta script en el origen de la app al pulsar
"Informe PDF".

**Corrección:** `esc(d.image)` y, además, aceptar solo valores que cumplan
`/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/`. Mismo criterio para
`photo.dataUrl` (`facade.js:60`) y `background.dataUrl` (`siteplan.js:155`),
hoy generados internamente.

### S5 — Situationsplan (media)

El ayudante `txt()` (`siteplan.js:162-163`) inserta el texto tal cual en `<text>`:

- `:234` `project.name` (usuario o JSON restaurado)
- `:201` `p.label` (usuario o JSON restaurado)
- `:237` `gwr.address`, `gwr.parcel`, `gwr.yearBuilt` (API GWR)
- `:176` `parcel.number` (API catastro)

El SVG va en línea dentro de `document.write` (`:262-267`); una etiqueta como
`</text></svg><img src=x onerror=…>` sale del SVG.

**Corrección:** escapar dentro de `txt()` (un solo punto). La función
`composeSitePlanSVG` es pura: añadir un test con nombres hostiles.

### S6 — Popups de Leaflet (media) · S11 · S12 (bajas)

Leaflet asigna el contenido de `bindPopup(string)` como HTML.

- `MapView.jsx:322`: `` `<b>${p.label || 'Punto'}</b>…` `` — etiqueta del punto
  (introducida con `prompt`, `App.jsx:664`, o restaurada). Con un proyecto
  restaurado, el script se ejecuta al abrir el popup del marcador.
- `MapView.jsx:442`: `` `📷 ${m.name}<br>…` `` — nombre de archivo de la foto
  (`App.jsx:426`). Un archivo recibido de un tercero puede llamarse
  `<img src=x onerror=…>.jpg` en macOS/Linux.
- `App.jsx:400-409` → `MapView.jsx:422`: `roof.tiltDeg`, `roof.orientationDeg`
  se interpolan sin conversión numérica (API BFE).

Los `bindPopup`/`bindTooltip` de `MapView.jsx:292-311,385` solo llevan números
formateados: correctos.

**Corrección:** pasar nodos DOM en lugar de cadenas
(`const el = document.createElement('div'); el.textContent = …; bindPopup(el)`),
o escapar con `escapeHtml`. Forzar `Number()` en los valores del informe solar.

### S9 — Plano de fachada (media) · S10 — Informe de medición (baja)

- `facade.js:114-115`: `projectName` y `facadeName` van a `txt()` sin escape;
  `facade.js:201`: `<title>${opts.facadeName}</title>`. En el editor el nombre
  sale de una lista fija (`FacadeEditor.jsx:21,50-52`), pero el estado inicial
  se toma de `facade.name` guardado (`FacadeEditor.jsx:30`), es decir, de un JSON
  restaurado. El SVG descargado (`facade.js:184-188`) conservaría el script si
  se abre directamente en un navegador.
- `report.js:8-9`: `esc` escapa `<>&` (suficiente en contexto de texto, no en
  atributos). `report.js:43` interpola `${g.elev} m` sin `esc`; con un GCP
  restaurado cuyo `elev` sea una cadena, hay inyección.

**Corrección:** mismo `escapeHtml` central; normalizar números al restaurar (S7).

### Generadores revisados sin hallazgo

- `inspection.js:90-146`: nombre, categoría, nota, `photoName`, etiquetas → `esc` con comillas (`:16`). Colores por tabla fija (`SEVERITIES`).
- `360/report360.js:7-8,26-35` y `360/plansvg.js:91-93`: etiquetas y nombres escapados. `360/FloorPlan.jsx:59` usa `dangerouslySetInnerHTML` con ese SVG; `m.unit` (`plansvg.js:78`) no se escapa pero solo procede del propio código/`localStorage`.
- `export.js:83-86`: `xmlEscape` completo en GPX/KML.
- JSX de `App.jsx` y componentes: React escapa por defecto; no hay `dangerouslySetInnerHTML` en `src/`.
- `swiss.js:141`: las etiquetas HTML del buscador se eliminan y se pintan como texto (`App.jsx:818`).

### Problema de fondo

Seis generadores con cuatro funciones `esc` distintas (una de ellas vacía) y
scripts en línea para imprimir. Recomendación estructural: un módulo
`lib/html.js`, plantillas con escape por defecto (función etiquetada
`` html`…` ``), y llamar a `win.print()` desde la ventana que abre en lugar de
inyectar `<script>`; eso permite una CSP sin `'unsafe-inline'` (S21).

## 3. Importación de proyectos y almacenamiento local

### S7 — `restoreProject` (media)

`App.jsx:749-751`: `JSON.parse`, comprobación de que existen `measurements` y
`points`, y `{ ...newProject(), ...data, id: uuid }`. No se valida tipo, tamaño
ni contenido; se conservan claves arbitrarias.

Efectos: vector de entrada para S4, S5, S6, S9, S10; un valor mal tipado
(`lat` como cadena) lanza en render (`App.jsx:1300`) y, sin error boundary, deja
la app en blanco; un archivo grande agota la cuota (ver `ARCHITECTURE.md` D2–D3).

**Corrección:** validador explícito por esquema (a mano o con una librería
pequeña tipo `valibot`): lista blanca de campos, `Number.isFinite` en
coordenadas y rangos (lat ±90, lng ±180), longitudes máximas de cadenas,
`type`/`severity` por enumeración, `image` por expresión regular (S4), tamaño
máximo de archivo, y descartar lo desconocido.

### S18 — Contenido de `localStorage` (baja)

`workpulse.projects.v1` guarda en claro: coordenadas de puntos y mediciones,
GCP, nombres de proyecto (a menudo dirección o cliente), notas de inspección,
nombres de archivo y miniaturas JPEG de las fotos. Accesible a cualquier script
del origen, a extensiones del navegador y a quien use el perfil del navegador.
No hay borrado automático ni función "borrar proyecto" en la UI (solo se pueden
borrar elementos).

**Corrección:** función de borrado de proyecto y de "borrar todo"; aviso de
privacidad en el manual; cifrado del disco del dispositivo (medida organizativa);
al pasar a IndexedDB valorar cifrado con WebCrypto y contraseña si el
dispositivo se comparte.

### S17 — Origen compartido de GitHub Pages (baja)

Todos los sitios `https://elpollo619.github.io/<repo>/` comparten origen y por
tanto `localStorage`, cuota e IndexedDB. Cualquier otro repositorio del usuario
publicado en Pages (o un XSS en él, o en `/360/`) puede leer los proyectos.

**Corrección:** dominio propio para esta app (p. ej. un subdominio dedicado),
que le da un origen aislado; o no publicar otros sitios bajo la misma cuenta.

### S16 — Service worker (baja)

`public/sw.js:14-22,24-34`: guarda toda respuesta GET del mismo origen sin
comprobar `r.ok`; caché de nombre fijo (`:4`) sin limpieza en `activate` (`:7`).
Riesgos: respuestas de error persistentes, crecimiento indefinido, y si en el
futuro `/api/` se sirve en el mismo origen, respuestas de tareas (incluidas
ortofotos) quedarían cacheadas en el dispositivo y el progreso se congelaría.

**Corrección:** cachear solo si `r.ok && r.type === 'basic'`; excluir `/api/`;
versionar el nombre de caché por build y borrar las antiguas en `activate`;
lista de precache generada en build.

### S21 — Sin CSP (baja)

`index.html` y `360/index.html` no declaran política. Una `<meta http-equiv="Content-Security-Policy">`
(GitHub Pages no permite cabeceras propias) limitaría el daño de S3–S12:
`default-src 'self'; img-src 'self' data: blob: https://*.geo.admin.ch https://*.tile.openstreetmap.org;
connect-src 'self' https://*.geo.admin.ch https://api.open-meteo.com https://www.oereb2.apps.be.ch;
script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:`.
Requiere antes eliminar los `<script>` en línea de los informes y probar
georaster/three/Draco (**no verificado** que funcionen con esta política exacta).

## 4. Servidor de procesamiento (`server/`)

El propio `server/README.md` lo declara "esqueleto" con autenticación
pendiente. Mientras corra solo en `localhost` de un equipo de un único usuario
el riesgo es acotado; los hallazgos importan en cuanto hay otra web abierta en
el navegador, una LAN compartida o exposición a Internet.

### S1 — Sin autenticación y enlazado a todas las interfaces (alta)

- `server/index.js:124`: `app.listen(PORT)` sin host → escucha en todas las interfaces.
- `server/docker-compose.yml:11-12`: `"3000:3000"` publica NodeODM en todas las
  interfaces del host; en Linux, los puertos publicados por Docker suelen
  saltarse reglas de `ufw`. NodeODM arranca sin `--token`.
- Ninguna ruta del proxy comprueba credenciales (`server/index.js:44-122`).

Cualquier equipo de la misma red (Wi-Fi de oficina, de obra, de hotel) puede
crear tareas, consultar y descargar resultados, y en NodeODM directamente
también cancelar y borrar tareas.

**Corrección mínima:**

```yaml
# docker-compose.yml
ports: ["127.0.0.1:3000:3000"]
command: ["--token", "${NODEODM_TOKEN}", "--max_concurrency", "1"]
```
```js
// index.js
app.listen(PORT, '127.0.0.1')
// + middleware: exigir Authorization: Bearer <TOKEN> (comparación en tiempo constante)
// + reenviar ?token= a NodeODM
```

Nunca exponer NodeODM ni el proxy a Internet sin autenticación; para acceso
remoto ver `PROCESSING_ENGINE.md` §6.

### S2 — CORS abierto (alta mientras el servidor esté en marcha)

`server/index.js:33`: `Access-Control-Allow-Origin: *`. Cualquier página web
abierta en el mismo navegador puede hacer `fetch('http://localhost:4000/api/tasks')`
(devuelve UUID y nombres, `:99-101`) y después descargar
`/api/tasks/<uuid>/download/orthophoto.tif` (`:114-122`) y leer la respuesta.
Las restricciones de acceso a red local de los navegadores pueden mitigar parte
(comportamiento actual por navegador: **no verificado**), pero el servidor no
debe depender de ello.

**Corrección:** lista blanca de orígenes (`https://elpollo619.github.io`,
`http://localhost:5173`) reflejando `Origin` solo si coincide, más el token de S1.

### S8 — Subidas sin límite y restos en disco (media)

- `server/index.js:27`: `multer({ dest })` sin `limits` ni `fileFilter`;
  `:56` `upload.fields([{ name: 'images' }])` sin `maxCount`.
- `:82-83`: los temporales solo se borran tras éxito; en el `catch` (`:93-95`)
  quedan en `server/uploads/` las fotos originales del cliente.
- `:69`: `req.body.options` se reenvía a NodeODM sin validar.

**Corrección:** `limits: { fileSize, files }`, filtro por tipo MIME/extensión,
borrado en `finally`, limpieza de `uploads/` al arrancar, lista blanca de opciones ODM.

### S13 — Recorrido de ruta hacia NodeODM (baja)

`server/index.js:106,116` interpolan `req.params.uuid` y `req.params.asset` en
la URL de NodeODM. Express decodifica `%2F` en parámetros, así que
`/api/tasks/x/download/..%2F..%2Flist` puede convertirse en otra ruta GET de
NodeODM tras la normalización de la URL (**probable; no probado en ejecución**).
No da acceso al sistema de archivos del proxy; permite alcanzar otros endpoints
GET de NodeODM, que hoy tampoco tienen autenticación.

**Corrección:** `uuid` contra `/^[0-9a-f-]{36}$/i` y `asset` contra una lista
blanca fija; `encodeURIComponent` al construir la URL.

### S14 — Descarga por stream (baja)

`server/index.js:117-118`: `stream.data.pipe(res)` sin `Content-Type`,
`Content-Length` ni manejador de `error`; un corte de NodeODM a mitad de
descarga puede producir un error no capturado en el proceso (**no probado**).
Usar `stream.pipeline(stream.data, res, cb)` y copiar cabeceras. Los mensajes
de error devuelven `err.message` (`:49,94,109,120`), que puede revelar URLs internas.

### S15 — Vite en la LAN (baja)

`vite.config.js:36` `host: true` publica el servidor de desarrollo en todas las
interfaces y `:38-40` reenvía `/api` al proxy: en una red compartida, otro
equipo llega al proxy a través del puerto 5173 aunque el 4000 esté protegido.
Usar `host: true` solo cuando se pruebe desde el móvil, en red de confianza.

### S19 · S20 — Cadena de suministro del servidor (bajas)

- `server/` no tiene `package-lock.json` y `install.sh:41` instala con
  `--no-audit --no-fund`: versiones no reproducibles y sin revisión.
- `multer ^1.4.5-lts.1` (`server/package.json:14`): la rama 1.x tiene avisos
  públicos de denegación de servicio corregidos en 2.x (**no verificado con
  `npm audit` en `server/`**). Actualizar a `multer@2`.
- `opendronemap/nodeodm:latest` (`docker-compose.yml:10`): fijar etiqueta o digest.
- `install.sh` no descarga ni ejecuta scripts remotos (correcto); requiere bash.

## 5. Fugas hacia terceros y metadatos

### S22 — Coordenadas a servicios externos (info)

Detalle por endpoint en `API_INTEGRATIONS.md`. Puntos a tener presentes:

- Cada punto, distancia y polígono medido en Suiza envía sus coordenadas con
  precisión de 0,1 m a `api3.geo.admin.ch` (`swiss.js:48,75,159-163`).
- El buscador envía lo que se teclea (direcciones de clientes) (`swiss.js:132`).
- El ÖREB recibe el EGRID (`oereb.js:63`).
- Open-Meteo (servicio privado) recibe la posición a ~100 m (`weather.js:86`).
- Las teselas revelan la zona consultada; OSM solo si se elige esa capa (`MapView.jsx:66`).
- No se envían fotos, nombres de proyecto ni notas a terceros. No hay analítica.

Mejoras: redondear coordenadas donde la precisión no aporta (meteo ya lo hace);
aviso de privacidad en el manual; sustituir Open-Meteo por datos OGD de
MeteoSwiss si se quiere limitar los destinatarios a la administración federal.

### S23 — Posición EXIF en informes y copias (info)

- Las miniaturas se recodifican por canvas (`InspectionEditor.jsx:147-156`), por
  lo que no arrastran el bloque EXIF original.
- Pero el informe imprime **explícitamente** las coordenadas LV95 de cada
  defecto, el nombre del archivo y un mapa con pines (`inspection.js:94,106-107,144`).
- La copia JSON incluye `lat`/`lng` de cada defecto y las miniaturas (`App.jsx:735-743`).
- Las fotos enviadas a NodeODM conservan todo su EXIF (necesario para procesar).

Es el comportamiento buscado, pero hay que saberlo antes de enviar un PDF o una
copia a terceros. Mejora: casilla "omitir coordenadas y nombres de archivo" al
generar el informe.

### S26 — Enlaces de teja del STAC (info)

`terrain.js:68-76` descarga el `href` que devuelve el STAC sin comprobar que
pertenece a `data.geo.admin.ch`. Validar el host antes de `fetch`.

## 6. Dependencias y CI

### S24 — `npm audit` (info)

Dato aportado en el encargo (no reejecutado aquí): `npm audit` informa de 23
avisos, la mayoría en la cadena de desarrollo (vite ≤ 6.4.3, terser), que se
corrigen con `npm audit fix`. Durante esta lectura `package-lock.json` ya fijaba
`vite 6.4.6`, así que el recuento puede haber cambiado. Esas herramientas no
viajan al bundle; el riesgo es para el equipo de desarrollo (servidor de
desarrollo expuesto, S15) y para el runner de CI.

Dependencias de ejecución con más superficie: `georaster 1.6.0` (incluye
`geotiff 1.0.0-beta.13`, analiza archivos binarios aportados por el usuario),
`three`/`3d-tiles-renderer` y el decodificador Draco wasm (analizan datos remotos de swisstopo).

**Recomendación:** `npm audit fix` y volver a probar el build; añadir
`.github/dependabot.yml` (npm raíz, `server/`, github-actions); paso
`npm audit --omit=dev --audit-level=high` en `deploy.yml`.

### S25 — Workflow (info)

`deploy.yml:23-24` usa `actions/checkout@v4` y `actions/setup-node@v4` por
etiqueta; fijar por SHA es más estricto. `permissions: contents: write`
(`:12-13`) es necesario para el push a `gh-pages`; el `GITHUB_TOKEN` es efímero
y GitHub lo enmascara en los registros (`:39`). No hay secretos adicionales.
Cualquier push a `main` publica en producción sin revisión ni pruebas:
proteger la rama `main`.

## 7. Secretos (S27)

Búsqueda de `api_key|secret|token|password|bearer|authorization|AKIA|ghp_|BEGIN … PRIVATE`
en el árbol (excluyendo `node_modules`, `.git`, `package-lock.json`): **sin
credenciales**. Únicas coincidencias: una variable local llamada `token`
(`App.jsx:467-479`) y `secrets.GITHUB_TOKEN` en los workflows. `.gitignore`
excluye `.env*` (salvo `.env.example`), `server/uploads/`, `server/data/` y
productos ráster. `server/.env.example` solo contiene `PORT` y `NODEODM_URL`.
No se revisó el historial de git.

## 8. GitHub Pages es público

- Todo lo que entra en `dist/` es legible por cualquiera: bundle JS (código
  fuente minificado), `public/` y la app 360. No incluir nunca datos de
  clientes, GeoTIFF, claves ni configuración privada en `public/` o `src/`.
- Los datos de proyecto **no** se despliegan: viven en el navegador del usuario.
- El repositorio fuente y sus `docs/` son visibles si el repo es público
  (visibilidad del repo: **no verificado**).
- GitHub (Microsoft, EE. UU.) recibe la IP de quien abre la app.
- Una clave metida en el frontend sería pública: cualquier integración futura
  con clave debe pasar por un backend.

## 9. Protección de datos en Suiza (nDSG / FADP)

No es asesoramiento jurídico; contrastar con un especialista y con las
publicaciones del EDÖB/PFPDT y del BAZL/OFAC.

**Cuándo hay datos personales.** La nDSG (en vigor desde el 1.9.2023) protege a
personas físicas identificadas o identificables. En este producto lo son o
pueden serlo: caras y matrículas en las fotos; imágenes de viviendas, jardines
y terrazas combinadas con dirección, EGID/EGRID o número de parcela; nombres de
proyecto con el nombre del cliente; coordenadas de un domicilio.

| Principio (nDSG) | Implicación práctica aquí |
|---|---|
| Licitud, buena fe, proporcionalidad y finalidad (art. 6) | Capturar solo lo necesario para el encargo; planificar altura, encuadre y horario para minimizar vecinos y vía pública; no reutilizar imágenes para otros fines sin base |
| Reconocibilidad y deber de informar (art. 6 y 19) | Informar al cliente y, cuando sea razonable, a vecinos afectados; ser identificable como operador durante el vuelo |
| Minimización y supresión (art. 6) | Recortar al perímetro del encargo; difuminar caras y matrículas antes de entregar; fijar plazos de borrado de fotos brutas, `server/uploads/`, `server/data/nodeodm/` y proyectos del navegador |
| Protección desde el diseño y por defecto (art. 7) | Procesamiento local por defecto (ya es así); informes sin coordenadas como opción (S23); sin analítica |
| Seguridad de los datos (art. 8) | Corregir S1–S9; cifrado de disco; no dejar el servidor en redes compartidas; copias JSON tratadas como confidenciales |
| Encargados del tratamiento (art. 9) | Si se usa un servicio de procesamiento en la nube o un VPS, hace falta contrato y garantías; con NodeODM en equipo propio no hay encargado |
| Comunicación al extranjero (art. 16) | Fotos: no salen. Coordenadas: a servidores federales suizos; Open-Meteo y OSM son terceros (ubicación **no verificada**). Alojar un backend fuera de Suiza/UE exigiría análisis adicional |
| Registro de actividades (art. 12) y evaluación de impacto (art. 22) | Las pymes tienen exenciones para el registro salvo tratamientos de alto riesgo; valorar si la captura sistemática de zonas habitadas lo es |
| Violaciones de seguridad (art. 24) | Pérdida del portátil con proyectos o exposición del servidor: evaluar notificación al EDÖB y a los afectados |
| Derecho de acceso (art. 25) | Poder localizar y entregar/borrar los datos de un cliente: hoy requiere exportar el proyecto a mano |

Además: derecho a la propia imagen y a la esfera privada (art. 28 CC suizo);
las imágenes de fincas vecinas pueden lesionarlo aunque el encargo sea legítimo.
Normativa de drones (BAZL, régimen UE adoptado por Suiza): un dron de menos de
250 g con cámara exige registro del operador; respetar zonas restringidas,
distancia a personas y prohibición de sobrevolar concentraciones (detalle
vigente: **no verificado**; la app muestra la capa BAZL, `swiss.js:360-366`).

Lo que la app todavía no ofrece y sería útil para cumplir: difuminado de
caras/matrículas, borrado de proyecto completo, aviso de privacidad integrado,
plazo de conservación configurable, informe sin coordenadas.

## 10. Reglas para el desarrollo futuro

1. Ningún dato (usuario, archivo, API) entra en HTML/SVG sin `escapeHtml`; una sola función en `lib/html.js`.
2. Prohibido `innerHTML`, `dangerouslySetInnerHTML`, `document.write` y `bindPopup(string)` con datos; usar nodos DOM o JSX.
3. Todo archivo importado (JSON, CSV, nombres de foto) se valida por esquema y tamaño antes de tocar el estado.
4. Valores numéricos de APIs se convierten con `Number()` y se comprueban con `Number.isFinite` antes de formatear.
5. Toda escritura en almacenamiento va en `try/catch` y avisa al usuario si falla.
6. Nada de claves, tokens ni datos de clientes en el repo, en `public/` ni en el bundle.
7. Cada `fetch` nuevo lleva `AbortSignal.timeout`, se documenta en `API_INTEGRATIONS.md` y se anota qué dato envía.
8. Ningún servicio externo nuevo que reciba fotos o datos de clientes sin decisión explícita del propietario.
9. El servidor escucha en `127.0.0.1`, exige token, limita subidas y valida parámetros; nunca se publica NodeODM directamente.
10. CORS por lista blanca; nunca `*` en un servicio con datos.
11. El service worker no cachea `/api/` ni respuestas que no sean `ok`.
12. Dependencias: lockfile en cada paquete, `npm audit` en CI, imágenes Docker con versión fijada.
13. Cada generador de informes tiene un test con cadenas hostiles (`<script>`, `"`, `</text>`).
14. Antes de entregar a un cliente: revisar caras, matrículas y coordenadas en el PDF.
15. Rama `main` protegida; lo que llega a `main` se publica.

## 11. Orden de corrección sugerido

| Prioridad | Acción | Cierra |
|---|---|---|
| 1 | `escapeHtml` único + aplicarlo en `App.jsx`, `siteplan.js`, `facade.js`, `inspection.js`, `report.js`, `MapView.jsx` | S3–S6, S9–S12 |
| 2 | Validador de `restoreProject` | S7 (y refuerza S4–S6, S9, S10) |
| 3 | Servidor: `127.0.0.1`, token, CORS por lista, límites de subida, validación de parámetros, borrado en `finally` | S1, S2, S8, S13, S14 |
| 4 | Service worker: solo `ok`, excluir `/api/`, versionado | S16 |
| 5 | `npm audit fix`, lockfile en `server/`, `multer@2`, Dependabot, imagen fijada | S19, S20, S24 |
| 6 | CSP por `<meta>` tras eliminar scripts en línea; dominio propio | S21, S17 |
| 7 | Borrado de proyecto, aviso de privacidad, opción de informe sin coordenadas | S18, S23, §9 |


---

## Estado de las correcciones (2026-12-03, v0.2 en la rama de trabajo)

La revisión de arriba describe el código de la v0.1 (`ebf1d09`); las referencias archivo:línea son de esa versión.

| Hallazgo | Estado | Dónde |
|---|---|---|
| Proxy y NodeODM sin autenticación, en todas las interfaces | **Corregido**: `HOST=127.0.0.1` por defecto; abrirlo a la red exige `WORKPULSE_TOKEN`; NodeODM publicado solo en `127.0.0.1` | `server/index.js`, `server/docker-compose.yml` |
| CORS `*` en el proxy | **Corregido**: lista `ALLOWED_ORIGINS` (por defecto la app publicada y localhost) + cabecera de Private Network Access | `server/index.js` |
| `printIntel` sin escape | **Corregido** | `src/App.jsx`, `src/lib/html.js` |
| `d.image` sin escapar en inspecciones | **Corregido** (`safeImgSrc`: solo `data:image/…`, `blob:`, `http(s)`) | `src/lib/inspection.js` |
| Situationsplan y plano de fachada sin escape | **Corregido** en el ayudante de texto SVG | `src/lib/siteplan.js`, `src/lib/facade.js` |
| Popups con etiqueta o nombre de archivo como HTML | **Corregido** | `src/components/MapView.jsx` |
| `restoreProject` sin validación | **Corregido** (`sanitizeProject`) | `src/lib/storage.js` |
| Subidas sin límite; temporales no borrados si falla | **Corregido** (`MAX_FILE_MB`, `MAX_FILES`, limpieza en error) | `server/index.js` |
| `g.elev` sin escapar | **Corregido** | `src/lib/report.js` |
| Recorrido de ruta hacia NodeODM | **Corregido** (identificadores validados con expresión regular) | `server/index.js` |
| `saveProjects` sin control de cuota; sin error boundary | **Corregido** | `src/lib/storage.js`, `src/components/ErrorBoundary.jsx` |
| Avisos de dependencias | **Parcial**: 23 → 17; los restantes entran por `georaster` → `worker-loader` → `webpack@4` (compilación, no llegan al navegador) | `package-lock.json` |
| Vite de desarrollo expuesto a la LAN (`host: true`) | Abierto (solo desarrollo) | `vite.config.js` |
| El service worker cachea respuestas de error y no purga | **Corregido en v0.3** | `public/sw.js` |
| `multer` 1.x sin lockfile en `server/` | Abierto | `server/package.json` |
| Sin CSP; origen `github.io` compartido | Abierto (GitHub Pages no permite cabeceras; valorar `<meta http-equiv>`) | `index.html` |

Pruebas que protegen estas correcciones: `tests/platform.test.mjs` (escapado, filtro de imágenes, informe de cubierta,
importación de proyectos).
