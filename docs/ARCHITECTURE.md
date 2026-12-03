# Arquitectura — Workpulse Drohne

> **Nota (v0.2, 2026-12-03):** el análisis de abajo se hizo sobre la v0.1. Desde entonces: navegación por espacios de
> trabajo, módulos nuevos (`geo`, `surface`, `roof`, `stl`, `profiles`, `fleet`, `html`; componentes `RoofPanel`,
> `DroneCenter`, `CommandPalette`, `ErrorBoundary`), pruebas en `tests/`, servidor de procesado configurable y las
> correcciones listadas en [AUDIT.md](AUDIT.md). La «arquitectura objetivo» sigue vigente.


Estado: auditoría por lectura de código (2026-12-03). No se ejecutó build ni tests.
Las referencias `archivo:línea` corresponden al árbol leído ese día; otro
ingeniero estaba editando `src/` y `package.json` en paralelo, así que pueden
desplazarse unas líneas. Donde algo no se pudo comprobar se indica **no verificado**.

Documentos relacionados: [`API_INTEGRATIONS.md`](API_INTEGRATIONS.md),
[`SECURITY.md`](SECURITY.md), [`PROCESSING_ENGINE.md`](PROCESSING_ENGINE.md),
[`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md). El documento anterior
[`ARQUITECTURA.md`](ARQUITECTURA.md) describe la intención original (fases) y
está parcialmente desfasado respecto al código.

---

## 1. Resumen

| Aspecto | Realidad actual |
|---|---|
| Tipo | SPA React 18 sin router, sin backend propio en producción |
| Build | Vite 6 multipágina: `index.html` (Drohne) y `360/index.html` (Workpulse 360) — `vite.config.js:51-56` |
| Hosting | GitHub Pages, rama `gh-pages`, publicación en cada push a `main` — `.github/workflows/deploy.yml:7-10,39` |
| Estado | Un único componente `App` (`src/App.jsx`, 1577 líneas, 23 `useState`) |
| Persistencia | `localStorage`, clave `workpulse.projects.v1` — `src/lib/storage.js:4` |
| Rásters | Solo en memoria (refs de `MapView`); se pierden al recargar |
| Backend opcional | `server/` (proxy Express + NodeODM en Docker). **No es alcanzable desde la app publicada** (ver §6.3) |
| Tests / lint / tipos | Ninguno en el repo (no hay `*.test.*`, ESLint ni TypeScript) |
| Idiomas | ES (clave) / DE-CH por diccionario — `src/lib/i18n.js` |

---

## 2. Mapa de módulos

### 2.1 Entrada y shell

| Archivo | Responsabilidad | Exporta |
|---|---|---|
| `index.html` | Documento raíz; enlaza `manifest.webmanifest`; sin CSP | — |
| `src/main.jsx` | Monta `<App>` en StrictMode; registra `sw.js` solo en producción (`:13-14`) | — |
| `src/App.jsx` | Todo el estado, todos los manejadores, toda la barra lateral, tarjeta "Radiografía", informe `printIntel` | `default App` |
| `src/styles.css` | Estilos globales (715 líneas, sin fuentes externas) | — |

### 2.2 Componentes (`src/components/`)

| Archivo | Responsabilidad | Exporta |
|---|---|---|
| `MapView.jsx` | Mapa Leaflet + Geoman, capas base/overlays, geolocalización, lectura de coordenadas; API imperativa vía `ref` (cargar orto/DSM, heatmaps, sombras, plan de vuelo, `syncProject`) | `default MapView` (forwardRef) |
| `ProcessPanel.jsx` | Sube fotos a `/api`, sondea progreso cada 5 s, descarga productos | `default ProcessPanel` |
| `Dsm3DView.jsx` | Malla three.js del DSM cargado (submuestreo ≤256², color por cota) | `default Dsm3DView` |
| `Swiss3DView.jsx` | swissBUILDINGS3D (3D Tiles + Draco local) sobre swissALTI3D texturizado con SWISSIMAGE; medición 3D de dos toques | `default Swiss3DView` |
| `GcpEditor.jsx` | Marca píxel↔GCP sobre fotos; exporta `gcp_list.txt` | `default GcpEditor` |
| `FacadeEditor.jsx` | Rectificación por homografía, calibración, trazado de alzado; exporta PDF/DXF/SVG | `default FacadeEditor` |
| `InspectionEditor.jsx` | Anota fotos, registra defectos con miniatura JPEG (dataURL) y GPS EXIF | `default InspectionEditor` |
| `ProfileChart.jsx` | Mini-gráfico SVG de perfil de elevación | `default ProfileChart` |
| `Manual.jsx` | Manual integrado por capítulos con acciones "probar ahora" | `default Manual`, `CHAPTERS` |
| `GuidedTour.jsx` | Tour sobre elementos `data-tour` | `default GuidedTour` |
| `Pano360View.jsx` | Visor equirectangular con medición de suelo. **No lo usa `App.jsx`**; lo importa `360/App360.jsx:2` | `default Pano360View`, `MEASURE_COLORS` |

### 2.3 Librerías (`src/lib/`)

| Archivo | Responsabilidad | Exportaciones principales |
|---|---|---|
| `storage.js` | Lectura/escritura de proyectos en `localStorage`; fábrica de proyecto | `loadProjects`, `saveProjects`, `newProject` |
| `i18n.js` | gettext ligero ES→DE; idioma en `localStorage['workpulse.lang']` | `t`, `useLang`, `setLang`, `getLang`, `DE` |
| `measure.js` | Longitud/área geodésica (Turf) y formato | `lineLengthMeters`, `polygonMetrics`, `fmtDistance`, `fmtArea`, `fmtVolume` |
| `raster.js` | Parseo GeoTIFF y toda la matemática ráster: volumen, diferencia, cut/fill, heatmaps, sombras | `loadGeoRaster`, `computeVolume`, `computeVolumeDiff`, `computeCutFill`, `buildDiffGrid`, `buildDesignGrid`, `computeShadowGrid`, `sampleRasterAt`, `proj4defForEPSG` |
| `terrain.js` | Descarga y mosaico de tejas swissALTI3D (STAC) como DSM en memoria | `fetchSwissTerrainDSM`, `mosaicTiles`, `MAX_TERRAIN_KM2` |
| `swiss.js` | LV95, altura, perfil, búsqueda, identify (GWR, BAZL, ARE, BFE, BAFU), parcela, definición de capas WMTS | `wgs84ToLV95`, `lv95ToWGS84`, `isInSwitzerland`, `fetchSwissHeight`, `fetchSwissProfile`, `fetchSwissHeightGrid`, `searchSwissLocations`, `identifyAt`, `fetchParcelAt`, `fetchBuildingInfo`, `fetchTerrainIntel`, `fetchSolarRoof`, `SWISS_LAYERS`, `SWISS_OVERLAYS`, `BERN_CENTER`, `EPSG_2056` |
| `oereb.js` | Extracto ÖREB (solo cantón BE cableado) | `fetchOerebExtract` |
| `weather.js` | Open-Meteo + posición solar + veredicto de vuelo | `fetchFlightConditions`, `flightVerdict`, `sunPosition`, `sunElevation` |
| `meteoswiss.js` | Estación SwissMetNet más cercana y valores de 10 min | `fetchNearestLive`, `fetchStationNow`, `loadStations`, `distanceKM` |
| `mission.js` | Rejilla de mapeo, órbitas, terrain-follow, WPML/KMZ para DJI Fly | `planGrid`, `planOrbit`, `applyTerrainFollow`, `buildWaylinesWPML`, `downloadMissionKMZ`, `MINI4PRO` |
| `quality.js` | Solape real, huecos y nitidez (laplaciano) | `analyzeTrack`, `flagBlurry`, `blurScoreFromBitmap`, `laplacianVariance` |
| `exif.js` | Lector EXIF GPS + XMP DJI sin dependencias | `parsePhotoMeta` |
| `logbook.js` | Importa CSV de vuelo, estadísticas, exporta libro | `parseFlightLog`, `fmtDuration`, `exportLogbookCSV` |
| `export.js` | GeoJSON, CSV, GPX, KML, lista GCP | `exportGeoJSON`, `exportPointsCSV`, `exportGCP`, `exportGPX`, `exportKML` |
| `dxf3d.js` | DXF R12 3D y nube XYZ en LV95 | `downloadDXF3D`, `downloadXYZ`, `buildDXF3D`, `buildXYZ` |
| `report.js` | Informe imprimible del proyecto | `openPrintableReport` |
| `siteplan.js` | Situationsplan SVG a escala con fondo WMTS compuesto en canvas | `openSitePlanPDF`, `composeSitePlanSVG`, `fetchWMTSBackground`, `fetchCadastralBackground`, `fetchSwissimageBackground`, `lngLatToPixel`, `groundResolution`, `pickSiteScale`, `scaleBarMeters` |
| `facade.js` | Alzado acotado SVG/DXF/PDF | `buildFacadeSVG`, `buildFacadeDXF`, `downloadFacadeSVG`, `downloadFacadeDXF`, `openFacadePDF`, `elementsBBox`, `suggestScale` |
| `inspection.js` | Informe de inspección con mapa de defectos | `openInspectionReport`, `buildDefectMap`, `SEVERITIES` |
| `homography.js` | DLT de 4 puntos y remuestreo | `computeHomography`, `applyH`, `rectifyImage` |
| `pano.js` | Trigonometría de medición en foto 360° | `floorPointFromDirection`, `floorDistance`, `floorPathLength`, `floorPolygonArea`, `objectHeight` |
| `api.js` | Cliente del proxy de procesamiento (`BASE = '/api'`, `:6`) | `checkHealth`, `createTask`, `getTask`, `downloadAsset`, `saveAsset`, `openQualityReport`, `TASK_STATUS`, `STATUS_*` |

### 2.4 Fuera de `src/`

| Ruta | Qué es |
|---|---|
| `360/` | App hermana (cámara 360°): `App360.jsx`, `FloorPlan.jsx`, `plansvg.js`, `dxf.js`, `report360.js`. Reutiliza `src/components/Pano360View.jsx` y `src/styles.css`. Persiste en `localStorage` (`workpulse360.*`) |
| `migration-360/` | Copia de la app 360 preparada para vivir en repo propio (duplica `Pano360View.jsx`, `pano.js`, etc.). Código duplicado, no forma parte del build de Vite |
| `public/` | `sw.js`, `manifest.webmanifest`, `icon.svg`, `draco/` (decodificador Draco wasm) — se copian tal cual a `dist/` |
| `server/` | Proxy Express (`index.js`, 127 líneas) + `docker-compose.yml` (NodeODM) + `install.sh` |

---

## 3. Flujo de datos

### 3.1 Mapa ↔ estado de App ↔ localStorage

```
 Geoman (pm:create) ──► MapView.onDraw({tool, coords})        MapView.jsx:155-170
        │                    (la capa dibujada se elimina)
        ▼
 App.handleDraw ──► cálculo (measure/raster/swiss…)            App.jsx:286-324
        │
        ▼
 updateCurrent(mutator) ──► setProjects(...)                   App.jsx:272-276
        │                         │
        │                         ├─► useEffect → saveProjects(projects)   App.jsx:259
        │                         │      localStorage.setItem(JSON completo de TODOS los proyectos)
        │                         │
        ▼                         └─► useEffect → mapRef.syncProject(current)   App.jsx:268-270
 React re-render listas                 MapView borra y redibuja todo        MapView.jsx:282-325
```

- Fuente de verdad: `projects` en estado React; el mapa es una proyección
  (unidireccional). Cada cambio serializa **todos** los proyectos de una vez.
- La API de `MapView` es imperativa (`useImperativeHandle`, `MapView.jsx:185-478`);
  `App` la invoca ~40 veces mediante `mapRef.current?.…`.
- No se persisten: plan de vuelo, órbita, QA de cobertura, meteo, radiografía,
  traza de vuelo, techo solar, rásters, fotos, UUID de tarea de procesamiento.

### 3.2 Pipeline ráster

```
 <input type=file> / descarga de /api / tejas swissALTI3D
        │ ArrayBuffer
        ▼
 parseGeoraster()  (hilo principal; valores como arrays JS [banda][fila][col])
        │
        ├─ orto → GeoRasterLayer → Leaflet                    MapView.jsx:186-195
        └─ DSM  → dsmRef / dsmPrevRef (solo memoria)          MapView.jsx:196-221
                     │
                     ├─ computeVolume / computeVolumeDiff / computeCutFill
                     │    bucle por celda: bbox → proj4 → turf pointInPolygon   raster.js:520-545
                     ├─ buildDiffGrid / buildDesignGrid / computeShadowGrid
                     │    rejilla ≤400² → RGBA → canvas.toDataURL → L.imageOverlay  MapView.jsx:241-279
                     ├─ Dsm3DView (three.js)
                     └─ dxf3d (DXF/XYZ)
```

Todo se ejecuta en el hilo principal. `computeShadowGrid` es O(n²·pasos) sobre
la rejilla submuestreada (`raster.js:403-430`); con DSM grandes la UI se congela
mientras dura el cálculo (duración **no medida**).

### 3.3 Exportación de misión

`polígono → planGrid() → waypoints [→ fetchSwissProfile → applyTerrainFollow]
→ buildWaylinesWPML() → fflate.zipSync({'wpmz/waylines.wpml'}) → Blob → <a download>`
(`mission.js:329-371`, `App.jsx:457-489`). El KMZ contiene solo `waylines.wpml`.
El valor `droneEnumValue=68` procede de foros, no de documentación DJI (comentario
en `mission.js:12-14`).

### 3.4 Generación de informes

Todos siguen el mismo patrón: construir una cadena HTML/SVG → `window.open('', '_blank')`
→ `document.write(html)` → script en línea que llama a `window.print()`.

| Informe | Código | Datos interpolados |
|---|---|---|
| Informe de medición | `report.js:11-85` | nombre de proyecto, etiquetas, GCP |
| Radiografía del terreno | `App.jsx:343-390` | cadenas de APIs (BAZL, GWR, ÖREB, MeteoSuiza) |
| Situationsplan | `siteplan.js:252-274` | nombre de proyecto, etiquetas de punto, dirección GWR, n.º de parcela |
| Plano de fachada | `facade.js:197-211` | nombre de fachada/proyecto |
| Informe de inspección | `inspection.js:73-161` | nombre, categoría, nota, nombre de foto, miniatura |
| Informe 360 | `360/report360.js:14-72` | etiquetas, nombres de habitación |

La ventana abierta hereda el origen de la app, por lo que el escape de las
cadenas es relevante para seguridad (ver `SECURITY.md` §2).

---

## 4. Esquema del proyecto tal como se guarda

`localStorage['workpulse.projects.v1']` = `Project[]` (JSON). Definición base en
`storage.js:19-32`; los campos reales salen de `App.jsx` y los editores.

```jsonc
{
  "id": "uuid",
  "name": "Vuelo Berna",
  "createdAt": "ISO-8601",
  "measurements": [
    { "id": "uuid", "type": "distance", "coords": [[lng, lat], …],
      "result": { "lengthM": 0, "elevGainM": 0, "elevLossM": 0,
                  "profile": [{ "dist": 0, "alt": 0 }] } },      // perfil decimado ~60 pts (App.jsx:300-304)
    { "id": "uuid", "type": "area",   "coords": [[lng, lat], …],
      "result": { "areaM2": 0, "perimeterM": 0 } },
    { "id": "uuid", "type": "volume", "coords": [[lng, lat], …],
      "result": { "volumeM3": 0, "fillM3": 0, "cutM3": 0, "cellCount": 0,
                  "baseModeUsed": "min|mean|perimeter|swissALTI3D|diff|design",
                  // según modo: baseZ, minZ, maxZ, meanZ, sampledAreaM2 | coverage |
                  // designZ, slopePct, slopeDir, cutAreaM2, fillAreaM2
                } }
  ],
  "points":      [{ "id": "uuid", "label": "P1", "lng": 0, "lat": 0, "elev": 0, "note": "" }],
  "gcps":        [{ "id": "uuid", "name": "GCP1", "lat": 0, "lng": 0, "elev": 0, "note": "" }],
  "gcpMarks":    [{ "id": "uuid", "gcpId": "uuid", "image": "DJI_0001.JPG", "x": 0, "y": 0 }],
  "facades":     [{ "id": "uuid", "name": "Nordfassade", "metersPerPx": 0.004, "imgW": 0, "imgH": 0,
                    "elements": [{ "id": "uuid", "type": "outline|rect|line", "pts": [{ "x": 0, "y": 0 }] }] }],
  "inspections": [{ "id": "uuid", "name": "…", "createdAt": "ISO-8601",
                    "defects": [{ "id": "uuid", "photoName": "DJI_0001.JPG", "lat": 0, "lng": 0,
                                  "severity": "high|med|low", "category": "Grieta", "note": "…",
                                  "image": "data:image/jpeg;base64,…" }] }],   // ≤1000 px, q=0.82 (InspectionEditor.jsx:147-156)
  "flights":     [{ "id": "uuid", "name": "…", "date": "YYYY-MM-DD", "durationS": 0,
                    "maxAltM": 0, "distanceM": 0, "maxHomeDistM": 0 }]
}
```

Notas:
- No hay campo de versión por proyecto ni migraciones; la única versión es el sufijo `.v1` de la clave.
- La foto de la fachada **no** se guarda (solo geometría y tamaño de imagen).
- Las miniaturas de inspección sí se guardan dentro del JSON (base64).
- Otras claves: `workpulse.manual.seen` (`App.jsx:81-82`), `workpulse.lang`
  (`i18n.js:10`), `workpulse360.measurements.v1` y `workpulse360.roomnames.v1`
  (`360/App360.jsx:6-7`).
- La copia de seguridad es el JSON de un proyecto (`App.jsx:735-743`); la
  restauración solo comprueba que existan `measurements` y `points` (`App.jsx:750`).

---

## 5. Servicios externos llamados desde el navegador

Resumen (detalle completo, tiempos de espera y privacidad en `API_INTEGRATIONS.md`):

| Host | Uso |
|---|---|
| `wmts.geo.admin.ch` | Teselas base y overlays; fondo de planos |
| `api3.geo.admin.ch` | Altura, perfil, búsqueda, identify (GWR, BAZL, ARE, BFE, BAFU, catastro) |
| `data.geo.admin.ch` | STAC swissALTI3D + tejas COG; CSV de MeteoSuiza |
| `3d.geo.admin.ch` | 3D Tiles swissBUILDINGS3D |
| `www.oereb2.apps.be.ch` | Extracto ÖREB del cantón de Berna |
| `api.open-meteo.com` | Pronóstico |
| `{s}.tile.openstreetmap.org` | Capa base alternativa |
| `/api/*` (mismo origen) | Proxy de procesamiento — solo existe en desarrollo |

Ninguno usa clave ni autenticación. No hay telemetría ni analítica en el código.

---

## 6. Build, despliegue y PWA

### 6.1 Build

- `vite.config.js:8` `base: './'` (rutas relativas, válidas bajo `/Workpulse-Drohne/`).
- Alias a bundles precompilados de `proj4`, `georaster` y `georaster-layer-for-leaflet`
  para evitar un fallo de interoperabilidad CJS en producción (`vite.config.js:10-32`).
  Por el mismo motivo se desaconseja `manualChunks` para esas librerías (`:43-46`).
- `chunkSizeWarningLimit: 2000` (`:47`): el aviso de tamaño está silenciado. `three`,
  `3d-tiles-renderer`, `georaster` y el manual se importan estáticamente desde
  `App.jsx:2-11`, por lo que viajan en la carga inicial (tamaño real **no verificado**, no se ejecutó build).

### 6.2 Despliegue

`.github/workflows/deploy.yml`: `checkout@v4` → `setup-node@v4` (Node 22, caché npm)
→ `npm ci` → `npm run build` → `touch dist/.nojekyll` → `git push -f` de `dist/` a
`gh-pages` con `GITHUB_TOKEN` (`:23-39`). No hay pasos de test, lint ni `npm audit`.
Cada push a `main` es un despliegue a producción, sin entorno intermedio.

### 6.3 El backend no es alcanzable en producción

`src/lib/api.js:6` fija `BASE = '/api'` (ruta absoluta). En desarrollo Vite la
redirige a `http://localhost:4000` (`vite.config.js:38-40`). En GitHub Pages la
petición va a `https://elpollo619.github.io/api/health`, que no existe;
`checkHealth()` devuelve `false` y `ProcessPanel` muestra "motor no disponible"
(`ProcessPanel.jsx:69-79`). La pestaña *Procesar* solo sube fotos en `npm run dev`
o si se sirve la app detrás de un proxy que publique `/api` en el mismo origen.

### 6.4 Service worker: qué cachea de verdad

`public/sw.js` (36 líneas), una sola caché `workpulse-v1`, sin precache:

| Petición | Estrategia | Línea |
|---|---|---|
| No-GET o de otro origen | No se intercepta | `:11` |
| Navegación o `*.html` | Red primero; copia a caché; caché si falla la red | `:13-22` |
| Resto del mismo origen | Caché primero; si no está, red y se guarda | `:24-34` |

Consecuencias:

- **Primera visita no deja la app offline.** El SW toma control tras la carga
  (`skipWaiting` + `clients.claim`, `:6-7`), pero los recursos ya descargados no
  pasaron por él. Hace falta una segunda carga con conexión para poblar la caché.
- **Sin caducidad ni limpieza.** El nombre de caché es fijo y no hay borrado en
  `activate`; los bundles con hash de despliegues anteriores se acumulan.
- **Se cachea cualquier respuesta, incluidos 404/500** (no se comprueba `r.ok`, `:16-19,28-32`).
- Los recursos sin hash de `public/` (`manifest.webmanifest`, `icon.svg`, `draco/*`)
  quedan en caché-primero indefinidamente.
- Un GET a `/api/...` del mismo origen también sería caché-primero: si algún día
  el proxy se sirve en el mismo origen, el sondeo de progreso devolvería siempre
  la primera respuesta. Hay que excluir `/api/` del SW antes de hacerlo.
- `360/main.jsx` no registra el SW, pero el ámbito del SW cubre `/Workpulse-Drohne/360/`.

### 6.5 Qué funciona y qué no sin conexión

| Sin conexión | ¿Funciona? |
|---|---|
| Abrir la app (tras ≥2 cargas con red) | Sí |
| Proyectos, listas, exportaciones GeoJSON/CSV/GPX/KML/DXF/XYZ, copia JSON | Sí |
| Cargar GeoTIFF locales, volumen, cut/fill, heatmap, sombras, vista 3D del DSM | Sí |
| Plan de vuelo y KMZ (altura fija), órbita | Sí |
| Verificación de cobertura (EXIF + nitidez), editor GCP, fachada, inspección | Sí (cálculo local) |
| Mapa base (SWISSIMAGE, Landeskarte, OSM, overlays) | **No** (otro origen; solo lo que tenga la caché HTTP del navegador) |
| Elevación automática, perfil, terrain-follow, búsqueda, radiografía, solar, ÖREB, meteo | **No** |
| Terreno oficial swissALTI3D, Suiza 3D | **No** |
| Fondo catastral del Situationsplan y mapa del informe de inspección | **No** (el informe se genera sin fondo: `siteplan.js:270-272`, `inspection.js:157-159`) |
| Procesamiento fotogramétrico | **No** (y tampoco con conexión desde GitHub Pages, §6.3) |

---

## 7. Deudas estructurales conocidas

| # | Deuda | Evidencia | Efecto |
|---|---|---|---|
| D1 | `App.jsx` monolítico (1577 líneas, estado + lógica + vista) | `src/App.jsx` | Cualquier cambio de estado re-renderiza toda la barra lateral; difícil de probar y de dividir entre personas |
| D2 | Cuota de `localStorage` (~5 MB por origen, orden de magnitud; depende del navegador) | `storage.js:15-17`, `InspectionEditor.jsx:147-156` | Cada defecto guarda una miniatura base64 (100–300 KB estimados, **no medido**); unas decenas llenan la cuota. La cuota se comparte con `/360/` y con cualquier otro sitio de `elpollo619.github.io` |
| D3 | Fallo de escritura sin capturar | `saveProjects` no tiene `try/catch` (`storage.js:16`) y se llama en un `useEffect` (`App.jsx:259`) | Un `QuotaExceededError` se propaga a React; sin error boundary el árbol se desmonta (pantalla en blanco) y el último cambio no queda guardado |
| D4 | Sin error boundary | `src/main.jsx:6-10` | Cualquier excepción de render (p. ej. `p.lat.toFixed` sobre un proyecto restaurado mal formado, `App.jsx:1300`) deja la app en blanco |
| D5 | Rásters solo en memoria | `MapView.jsx:35-37` | Orto, DSM y DSM anterior se pierden al recargar; las mediciones de volumen quedan sin su fuente |
| D6 | Cálculo ráster en el hilo principal | `raster.js`, `terrain.js:92-131` | UI bloqueada durante volumen/sombras/mosaico con rásters grandes; GeoTIFF completo decodificado en arrays JS (memoria) |
| D7 | Entradas con `prompt()` | `App.jsx:623,626,629,664,675,709-713,762`; `FacadeEditor.jsx:180,252-253`; `360/App360.jsx:38,47` | Sin validación ni traducción (varios textos solo en español), bloqueantes, deshabilitables por el navegador, incómodos en móvil |
| D8 | Sin router ni URLs | `App.jsx:62-77` (pestañas y modales por `useState`) | No hay enlaces profundos, el botón atrás no cierra modales, no se puede dividir el código por ruta |
| D9 | Sin tests, lint ni tipos; despliegue directo a producción | `package.json:6-10`, `deploy.yml` | Las funciones puras (raster, mission, measure, homography, siteplan) son testeables pero no están cubiertas |
| D10 | Carga inicial única con three.js y visores | `App.jsx:6-10`, `vite.config.js:47` | Peor arranque en campo con mala cobertura |
| D11 | Cliente de procesamiento con base fija | `api.js:6` | Inoperante en producción (§6.3); el UUID de la tarea vive en estado de `ProcessPanel` (`:13`) y se pierde al recargar |
| D12 | API imperativa grande entre `App` y `MapView` | `MapView.jsx:185-478` | Acoplamiento alto; el estado del mapa (capas cargadas) no es observable desde React |
| D13 | Generadores de informes por concatenación de cadenas con escape inconsistente | ver `SECURITY.md` §2 | Riesgo XSS y difícil mantenimiento |
| D14 | Código duplicado `360/` ↔ `migration-360/src/` | ambos árboles | Dos copias que divergen |
| D15 | Service worker sin versión ni limpieza, cachea errores | `public/sw.js` | Crecimiento indefinido; estados obsoletos difíciles de diagnosticar |
| D16 | Sin migraciones de esquema | `storage.js` | Añadir campos depende de `?? []` repartidos por el código (`App.jsx:975,1318,1345,1554`) |
| D17 | Detalles funcionales | `export.js:20-37` omite los volúmenes en GeoJSON; `loadProjects()` se llama dos veces al iniciar (`App.jsx:57-58`); atribución OSM sin "contributors" (`MapView.jsx:69`) | Menores |

---

## 8. Arquitectura objetivo (incremental, sin reescritura)

Principio: la app sigue siendo estática en GitHub Pages y funciona sin servidor.
Cada paso es desplegable por separado y reversible.

### 8.1 Qué se queda solo en el navegador

Todo lo que ya funciona sin servidor y debe seguir así: medición, volumen y
cut/fill, heatmaps y sombras, plan de vuelo y KMZ, QA de cobertura, editores de
GCP/fachada/inspección, exportaciones CAD/GIS, informes imprimibles, consultas a
geo.admin.ch y meteo. Ninguna de estas funciones necesita backend.

### 8.2 Paso 1 — Red de seguridad (1–2 días)

1. `try/catch` en `saveProjects` con aviso visible y bloqueo de nuevas miniaturas cuando falle.
2. Un `ErrorBoundary` en `main.jsx` con botón "descargar copia JSON".
3. Módulo único `lib/html.js` con `escapeHtml`/`escapeAttr` y uso obligatorio en todos los generadores (cierra D13).
4. Validador de proyecto restaurado (tipos, rangos, `image` debe empezar por `data:image/`).
5. Vitest para las funciones puras + paso `npm test` en `deploy.yml`.

### 8.3 Paso 2 — IndexedDB para proyectos y blobs

- Librería: `idb` (envoltorio mínimo) es suficiente; Dexie solo si se necesitan
  índices/consultas. No hace falta más.
- Almacenes: `projects` (clave `id`, JSON sin binarios), `blobs` (clave `id`,
  `Blob`: miniaturas de inspección, foto rectificada de fachada, GeoTIFF de orto/DSM),
  `meta` (versión de esquema, idioma).
- Migración: al arrancar, si existe `workpulse.projects.v1` y no hay `meta.schema`,
  copiar proyectos, convertir cada `defect.image` dataURL a `Blob` en `blobs`,
  verificar el recuento y solo entonces renombrar la clave antigua a
  `workpulse.projects.v1.migrated` (no borrarla hasta una versión posterior).
- Llamar a `navigator.storage.persist()` y mostrar `navigator.storage.estimate()`.
- Guardado por proyecto modificado (no el array completo) y con debounce.
- Con esto los rásters pueden sobrevivir a la recarga (cierra D2, D3, D5). Límite:
  la cuota de IndexedDB depende del navegador y del espacio libre; iOS Safari puede
  desalojar datos de sitios no instalados (**no verificado** para las versiones actuales).

### 8.4 Paso 3 — Web Workers para matemática ráster

- Un worker (`raster.worker.js`) que reciba el `ArrayBuffer` (transferible), haga
  `parseGeoraster` y exponga `computeVolume`, `computeVolumeDiff`, `computeCutFill`,
  `build*Grid`, `computeShadowGrid`, `mosaicTiles`. Las funciones ya son puras;
  el cambio es de transporte. Comlink es opcional.
- El hilo principal conserva solo lo necesario para pintar (`GeoRasterLayer`).
- Riesgo a comprobar: el alias de Vite al bundle UMD de `georaster`/`proj4`
  dentro de un worker (`vite.config.js:10-32`) — **no verificado**.

### 8.5 Paso 4 — Code-splitting de vistas pesadas

`React.lazy` + `Suspense` para `Dsm3DView`, `Swiss3DView`, `Manual`, `GcpEditor`,
`FacadeEditor`, `InspectionEditor` (ya se montan condicionalmente, `App.jsx:1512-1573`).
three.js y 3d-tiles-renderer salen de la carga inicial. No tocar el agrupado de
proj4/georaster (nota de `vite.config.js:43-46`). El SW debe precachear los
chunks diferidos o esas vistas no abrirán sin conexión.

### 8.6 Paso 5 — Navegación por espacios de trabajo

Dividir `App.jsx` por áreas ya visibles en la UI, sin cambiar funciones:

| Workspace | Contenido actual |
|---|---|
| Planificar | búsqueda, meteo, radiografía, Suiza 3D, plan de vuelo, órbita |
| Capturar / verificar | cobertura, libro de vuelos, GCP |
| Procesar | panel de procesamiento, carga manual de GeoTIFF, terreno oficial |
| Medir | herramientas, listas, heatmaps, sombras, 3D |
| Entregar | exportaciones, informes, fachadas, inspecciones, Situationsplan |

Técnica: un store pequeño (contexto + `useReducer`, o Zustand) para
`projects/current`, y un router por hash (`#/medir`) — el hash evita el problema
de rutas 404 en GitHub Pages. Sustituir `prompt()` por un componente de diálogo
único. Añadir un Workbox/precache o una lista de precache generada en build
para que la primera visita ya quede offline.

### 8.7 Dónde se justifica un backend y dónde no

| Capacidad | ¿Necesita backend? | Motivo |
|---|---|---|
| Fotogrametría (fotos → orto/DSM/nube/malla) | **Sí** | SfM/MVS requiere decenas de GB de RAM, horas de CPU y binarios nativos (ODM); no es viable en una pestaña |
| IA pesada (detección de defectos, segmentación, anonimización automática de caras/matrículas a resolución completa) | **Sí**, o proceso local de escritorio | Modelos grandes y GPU; en navegador solo modelos pequeños (WebGPU/WASM), calidad **no verificada** |
| Sincronización entre dispositivos / trabajo en equipo | **Sí** (o almacenamiento del usuario) | El navegador no comparte estado entre dispositivos. Alternativa sin servidor propio: exportar/importar el JSON, o File System Access API sobre una carpeta sincronizada (solo Chromium) |
| Copia de seguridad automática | No estrictamente | Exportación periódica a archivo; un backend solo aporta comodidad |
| Reproyección, COG, curvas de nivel con GDAL/PDAL | No para lo actual | ODM ya entrega GeoTIFF/LAZ; el resto se resuelve en cliente o con las opciones de ODM |
| Medición, volúmenes, planes de vuelo, informes, consultas geo.admin.ch | **No** | Ya funciona en cliente; un backend añadiría coste, superficie de ataque y obligaciones de protección de datos sin beneficio |
| Proxy de APIs públicas | **No** | Todas las APIs usadas permiten CORS y no requieren clave |

Regla: el backend es opcional y local (ver `PROCESSING_ENGINE.md`). Si existe,
la app debe seguir funcionando sin él y la URL del motor debe ser configurable
por el usuario, no fija en el bundle.
