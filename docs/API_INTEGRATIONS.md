# Integraciones externas — Workpulse Drohne

Inventario de todos los endpoints que el código llama realmente (búsqueda de
`fetch(` y literales de URL en `src/`, `360/` y `server/`, 2026-12-03). Ninguna
llamada usa clave de API, cabeceras de autenticación ni cookies. La app 360 no
hace ninguna petición de red propia.

Convenciones: "Tiempo límite" = `AbortSignal.timeout` en el código; **ninguno**
significa que la petición depende del tiempo de espera del navegador. "Datos
enviados" incluye siempre, implícitamente, la IP del usuario y la cabecera
`Referer`/`Origin` de la app.

---

## 1. geo.admin.ch (Confederación Suiza)

### 1.1 Teselas WMTS — `https://wmts.geo.admin.ch/1.0.0/{capa}/default/current/3857/{z}/{x}/{y}.{jpeg|png}`

| Capa | Código | Uso | Atribución en código |
|---|---|---|---|
| `ch.swisstopo.swissimage` | `swiss.js:330-335`; `siteplan.js:51-52` | Capa base por defecto; textura de Suiza 3D; mapa del informe de inspección | `© swisstopo` |
| `ch.swisstopo.pixelkarte-farbe` | `swiss.js:336-341` | Mapa nacional | `© swisstopo` |
| `ch.kantone.cadastralwebmap-farbe` | `swiss.js:346-352`; `siteplan.js:15-16` | Overlay catastral; fondo del Situationsplan | `© swisstopo / cantones` |
| `ch.swisstopo.swissalti3d-reliefschattierung` | `swiss.js:353-359` | Sombreado | `© swisstopo` |
| `ch.bazl.einschraenkungen-drohnen` | `swiss.js:360-366` | Restricciones de drones | `© BAZL/OFAC` |
| `ch.bazl.hindernisbegrenzungsflaechen-kataster` | `swiss.js:388-394` | Superficies de obstáculos | `© BAZL/OFAC` |
| `ch.bfe.solarenergie-eignung-daecher` | `swiss.js:367-373` | Potencial solar de techos | `© BFE/OFEN` |
| `ch.bfe.solarenergie-eignung-fassaden` | `swiss.js:395-401` | Potencial solar de fachadas | `© BFE/OFEN` |
| `ch.bafu.wrz-wildruhezonen_portal` | `swiss.js:374-380` | Zonas de tranquilidad de fauna | `© BAFU/OFEV` |
| `ch.bafu.gefaehrdungskarte-oberflaechenabfluss` | `swiss.js:381-387` | Peligro de escorrentía | `© BAFU/OFEV` |

| Campo | Valor |
|---|---|
| Quién llama | Leaflet (`MapView.jsx:56-81`, sin `fetch` propio) y `fetchWMTSBackground` (`siteplan.js:58-99`) |
| Autenticación | Ninguna |
| Tiempo límite | Leaflet: ninguno. `fetchWMTSBackground`: 10 s por tesela (`siteplan.js:78`) |
| Fallo | Leaflet: tesela vacía. Compositor: tesela en blanco; si fallan todas devuelve `null` y el plano/informe se genera sin fondo (`siteplan.js:89-90,270-272`) |
| Límite propio | Máx. 80 teselas (Situationsplan) o 120 (inspección, Suiza 3D) por composición (`siteplan.js:65`, `inspection.js:35`, `Swiss3DView.jsx:107`) |
| Datos enviados | Índices z/x/y → revelan la zona que se está mirando con resolución de tesela (a z=18–19, decenas de metros) |
| Licencia | Geodatos de swisstopo: uso libre con mención de fuente (OGD desde 2021). Condiciones exactas por capa cantonal y límites de uso del servicio: **no verificado** |

### 1.2 API REST — `https://api3.geo.admin.ch/rest/services/...`

| Endpoint | Función (archivo:línea) | Propósito | Tiempo límite | Fallo | Datos enviados |
|---|---|---|---|---|---|
| `height?easting&northing&sr=2056` | `fetchSwissHeight` (`swiss.js:45-60`) | Cota swissALTI3D de un punto | 8 s | `null` (punto sin cota) | Coordenada LV95 con 0,1 m |
| ídem, en lote | `fetchSwissHeightGrid` (`swiss.js:96-124`) | Base de volumen "terreno oficial": 64 puntos en lotes de 8 | 8 s c/u | `null` si <4 respuestas → se usa cota mínima (`App.jsx:649-651`) | Rejilla de 64 coordenadas del acopio |
| `profile.json?geom=…&sr=2056&nb_points=N` | `fetchSwissProfile` (`swiss.js:68-86`) | Desnivel de una distancia; terrain-follow del plan de vuelo | 8 s | `null` (medición sin perfil / plan con altura fija) | Polilínea completa en LV95 (0,1 m) |
| `api/SearchServer?searchText=…&type=locations` | `searchSwissLocations` (`swiss.js:130-148`) | Buscador de direcciones | **ninguno** | `[]` | Texto tecleado (direcciones de clientes), con debounce de 300 ms (`App.jsx:220-222`) |
| `api/MapServer/identify?layers=all:{capa}` | `identifyAt` (`swiss.js:154-172`) | Consulta de atributos en un punto | 8 s | `[]` | Coordenada LV95 (0,1 m) |
| ↳ `ch.bfs.gebaeude_wohnungs_register` | `fetchBuildingInfo` (`swiss.js:216-231`) | Edificio GWR: dirección, EGID, parcela, año, superficie, plantas | 8 s | `null` | ídem |
| ↳ `ch.bazl.einschraenkungen-drohnen`, `ch.are.bauzonen`, `ch.bafu.wrz-wildruhezonen_portal`, `ch.bafu.bundesinventare-bln` | `fetchTerrainIntel` (`swiss.js:239-280`) | Radiografía del terreno | 8 s c/u | lista vacía por capa | ídem (7 peticiones en paralelo por clic) |
| ↳ `ch.kantone.cadastralwebmap-farbe` con `returnGeometry=true&geometryFormat=geojson` | `fetchParcelAt` (`swiss.js:178-210`) | Polígono, número de parcela, EGRID, cantón | 8 s | `null` | ídem |
| ↳ `ch.bfe.solarenergie-eignung-daecher` con `returnGeometry=true` | `fetchSolarRoof` (`swiss.js:287-326`) | Informe solar del techo | **ninguno** | `null` | ídem |

| Campo | Valor |
|---|---|
| Autenticación | Ninguna |
| Guardas | Todas las funciones salen sin llamar si el punto está fuera del rectángulo aproximado de Suiza (`isInSwitzerland`, `swiss.js:36-38`) |
| Licencia / atribución | Servicio público de la Confederación; mención de la oficina fuente (swisstopo, BFS, BAZL, ARE, BFE, BAFU). Límites de uso justo del API: **no verificado** |
| Privacidad | Coordenada exacta de la parcela del cliente + IP llegan a la administración federal suiza. No se envían imágenes ni nombres de proyecto |

### 1.3 Datos abiertos — `https://data.geo.admin.ch/...`

| Endpoint | Función | Propósito | Tiempo límite | Fallo | Datos enviados |
|---|---|---|---|---|---|
| `api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items?bbox=…&limit=100` | `fetchSwissTerrainDSM` (`terrain.js:48`) | Lista de tejas del terreno oficial | **ninguno** | `throw` → mensaje en la barra de estado (`App.jsx:153-155`) | BBox WGS84 de la vista del mapa |
| `href` de cada asset `*_2_2056_*.tif` (devuelto por el STAC) | `terrain.js:74-80` | Descarga de tejas COG de 2 m (~1 MB c/u según el propio mensaje, `terrain.js:73`) | **ninguno** | `throw` si una falla (se pierde todo el lote) | Identificador de teja (km²) |
| `ch.meteoschweiz.ogd-smn/ogd-smn_meta_stations.csv` | `loadStations` (`meteoswiss.js:17-47`) | Lista de estaciones SwissMetNet (una vez por sesión) | **ninguno** | `throw`; el llamador lo convierte en `null` (`App.jsx:123,333`) | Nada específico |
| `ch.meteoschweiz.ogd-smn/{abbr}/ogd-smn_{abbr}_t_now.csv` | `fetchStationNow` (`meteoswiss.js:67-110`) | Últimos valores de 10 min; hasta 3 estaciones | **ninguno** | `null` | Estación más cercana (revela región, no punto) |

Límite propio: máx. 6 km² por descarga de terreno (`terrain.js:19,41-45`).
Licencia: swissALTI3D — swisstopo OGD con mención de fuente. MeteoSuiza OGD —
CC BY 4.0, fuente "MeteoSwiss" (**no verificado** el texto exacto exigido).
Nota: el URL de descarga de cada teja procede de la respuesta del STAC y se usa
sin comprobar el host (`terrain.js:68-76`).

### 1.4 3D Tiles — `https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/tileset.json`

| Campo | Valor |
|---|---|
| Código | `Swiss3DView.jsx:17,77` (`TilesRenderer`), decodificador Draco local `./draco/` (`:79`) |
| Propósito | Edificios oficiales en 3D |
| Autenticación / tiempo límite | Ninguna / ninguno; a los 15 s sin tileset se muestra aviso y queda solo el terreno (`:169-173`) |
| Datos enviados | Teselas pedidas según la cámara → zona de interés |
| Atribución | swissBUILDINGS3D © swisstopo. **La vista 3D no muestra atribución en pantalla** (pendiente) |

---

## 2. ÖREB cantón de Berna — `https://www.oereb2.apps.be.ch/extract/json?EGRID=…&GEOMETRY=false`

| Campo | Valor |
|---|---|
| Código | `fetchOerebExtract` (`oereb.js:47-93`); base por cantón en `oereb.js:14-16` (solo `BE`) |
| Propósito | Restricciones de derecho público de la parcela |
| Autenticación | Ninguna |
| Tiempo límite | 12 s (`oereb.js:64`) |
| Fallo | `{available:false, restrictions:[]}`; fuera de BE no se llama |
| Datos enviados | EGRID de la parcela (identificador inequívoco del inmueble) |
| Licencia | Catastro ÖREB del cantón de Berna; condiciones de reutilización: **no verificado** |
| Nota | El `portalUrl` generado (`oereb.js:52`) lleva `E=&N=` vacíos y no se usa en la UI |

---

## 3. Open-Meteo — `https://api.open-meteo.com/v1/forecast?latitude&longitude&current=…&hourly=…`

| Campo | Valor |
|---|---|
| Código | `fetchFlightConditions` (`weather.js:84-131`), llamado desde `App.jsx:122,332` |
| Propósito | Viento, rachas, temperatura, precipitación y mejores horas |
| Autenticación | Ninguna |
| Tiempo límite | **ninguno** |
| Fallo | `throw` → "No se pudo consultar la meteo" (`App.jsx:126-127`); en la radiografía se ignora |
| Datos enviados | Lat/lng redondeadas a 3 decimales (~100 m) (`weather.js:86`) |
| Licencia | Datos CC BY 4.0 con atribución. El API gratuito está destinado a **uso no comercial**; el uso profesional requiere plan de pago según las condiciones de Open-Meteo (**comprobar condiciones vigentes**). La UI no muestra atribución a Open-Meteo en la tarjeta de meteo (solo en el pie de `printIntel`, `App.jsx:383`) |
| Privacidad | Servicio privado (no administración); ubicación del servidor: **no verificado** |

---

## 4. OpenStreetMap — `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`

| Campo | Valor |
|---|---|
| Código | `MapView.jsx:66-70` (capa base opcional, no activa por defecto) |
| Autenticación / tiempo límite | Ninguna / ninguno |
| Datos enviados | Índices de tesela de la zona vista |
| Licencia | ODbL. La atribución exigida es "© OpenStreetMap contributors" con enlace; el código pone `© OpenStreetMap` sin enlace (`MapView.jsx:69`). Los servidores de teselas de la OSMF tienen política de uso (sin garantías, no para uso intensivo) |

---

## 5. API de procesamiento (proxy propio + NodeODM)

### 5.1 Navegador → proxy (`src/lib/api.js`, `BASE = '/api'`)

| Método y ruta | Función cliente | Manejador servidor | Propósito | Fallo en cliente |
|---|---|---|---|---|
| `GET /api/health` | `checkHealth` (`api.js:22-30`) | `server/index.js:44-51` → `GET {NODEODM}/info` | Disponibilidad del motor | `false` → panel "motor no disponible" |
| `POST /api/tasks` (multipart: `images[]`, `gcp`, `name`, `options`) | `createTask` (`api.js:38-50`) | `server/index.js:56-96` → `POST {NODEODM}/task/new` | Crear tarea | `throw` con `detail`/`error` del servidor |
| `GET /api/tasks` | — (no se usa en el cliente) | `server/index.js:99-101` | Lista en memoria del proxy | — |
| `GET /api/tasks/:uuid` | `getTask` (`api.js:53-57`) | `server/index.js:104-111` → `GET {NODEODM}/task/:uuid/info` | Estado y progreso; sondeo cada 5 s (`ProcessPanel.jsx:24-40`) | Se ignora y se mantiene el último estado |
| `GET /api/tasks/:uuid/download/:asset` | `downloadAsset`, `saveAsset`, `openQualityReport` (`api.js:60-89`) | `server/index.js:114-122` → `GET {NODEODM}/task/:uuid/download/:asset` | Descarga de productos | `throw` "Asset no disponible" |

| Campo | Valor |
|---|---|
| Autenticación | **Ninguna** en ningún tramo |
| CORS | `Access-Control-Allow-Origin: *` (`server/index.js:33`) |
| Tiempo límite | Ninguno en cliente ni en `axios` |
| Límites de subida | Ninguno (`multer({ dest })`, `server/index.js:27`; `maxBodyLength: Infinity`, `:78-79`) |
| Datos enviados | Fotos originales completas (con EXIF/GPS), `gcp_list.txt`, nombre del proyecto |
| Assets que pide el cliente | `orthophoto.tif`, `dsm.tif`, `report.pdf`, `textured_model.zip`, `georeferenced_model.laz` (`ProcessPanel.jsx:114,117`, `api.js:86`, `ProcessPanel.jsx:138,152`) |
| Opciones ODM por defecto | `dsm: true`, `pc-quality: high` (`server/index.js:69-72`); el cliente no envía `options` |
| Estado en producción | Inalcanzable desde GitHub Pages: `/api` es ruta absoluta del origen `elpollo619.github.io` (ver `ARCHITECTURE.md` §6.3) |

**Compatibilidad de assets — no verificado.** Los nombres `dsm.tif`,
`report.pdf`, `textured_model.zip` y `georeferenced_model.laz` coinciden con los
del API de **WebODM**. La documentación del API de **NodeODM** para
`/task/{uuid}/download/{asset}` describe `all.zip` (y, en versiones antiguas,
`orthophoto.tif`). Hay que probar contra la imagen `opendronemap/nodeodm`
desplegada si esos nombres devuelven algo; si no, el proxy debe descargar
`all.zip` y extraer los archivos, o el cliente descomprimir con `fflate`.

### 5.2 Proxy → NodeODM (`NODEODM_URL`, por defecto `http://localhost:3000`)

| Llamada | Línea | Notas |
|---|---|---|
| `GET /info` | `server/index.js:46` | Devuelve versión, cola, RAM y núcleos (campos exactos según versión de NodeODM) |
| `POST /task/new` | `server/index.js:76-80` | `images` (incluye `gcp_list.txt` como un archivo más, `:65-67`), `options` (JSON), `name` |
| `GET /task/:uuid/info` | `server/index.js:106` | `uuid` sin validar |
| `GET /task/:uuid/download/:asset` | `server/index.js:116-118` | `uuid` y `asset` sin validar; se reenvía el cuerpo sin cabeceras de tipo/tamaño |

No se envía `?token=` a NodeODM; el `docker-compose.yml` no arranca NodeODM con
`--token`. NodeODM/ODM son AGPL-3.0 y se usan como servicio separado por HTTP.

---

## 6. Resumen de privacidad

| Dato | Sale del navegador hacia |
|---|---|
| Coordenadas de puntos, líneas y polígonos medidos | `api3.geo.admin.ch` (altura, perfil, identify) |
| Texto de búsqueda de direcciones | `api3.geo.admin.ch` |
| EGRID de la parcela | `www.oereb2.apps.be.ch` |
| Posición aproximada (~100 m) | `api.open-meteo.com` |
| Zona visualizada | `wmts.geo.admin.ch`, `3d.geo.admin.ch`, `data.geo.admin.ch`, `tile.openstreetmap.org` (si se elige OSM) |
| Fotos del vuelo | Solo al proxy/NodeODM propio, y solo en desarrollo o despliegue local |
| Proyectos, mediciones, miniaturas de inspección, notas | **No salen**: `localStorage` del navegador |

Recomendaciones de integración:

1. Añadir `AbortSignal.timeout` a las llamadas que no lo tienen (`swiss.js:134,298`,
   `weather.js:90`, `meteoswiss.js:20,71`, `terrain.js:48,76`).
2. Mostrar atribución a Open-Meteo y MeteoSwiss en la tarjeta de meteo y a
   swisstopo en `Swiss3DView`; corregir la de OSM.
3. Aclarar la licencia de Open-Meteo para uso profesional o sustituirlo por el
   pronóstico OGD de MeteoSwiss.
4. Validar que el `href` de cada teja STAC pertenece a `data.geo.admin.ch` antes de descargarla.
5. Hacer configurable la URL del motor de procesamiento y excluir `/api/` del service worker.


---

## Añadido en la v0.2 (2026-12-03)

| Servicio | URL | Archivo / función | Qué se envía | Tiempo límite | Si falla |
|---|---|---|---|---|---|
| swisstopo STAC — superficie con edificios | `data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swisssurface3d-raster/items?bbox=…` + teja `…_0.5_2056_5728.tif` (~13 MB) | `terrain.js` · `fetchSwissTerrainDSM(…, 'surface')` | Recuadro de la vista | 15 s (búsqueda) | Mensaje en la barra de estado |
| swisstopo REFRAME (geoide) | `geodesy.geo.admin.ch/reframe/ln02tobessel` y `/lv95towgs84` | `swiss.js` · `fetchGeoidOffset` | Coordenada y altura | 8 s | Se usa la media 49,6 m |
| SWISSIMAGE por año | `wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage-product/default/{año}/3857/{z}/{x}/{y}.jpeg` | `swiss.js` · `orthoYearURL`; `MapView.setOrthoYear` | Teselas de la vista | — | Teselas vacías |
| Años de vuelo reales | identify `ch.swisstopo.swissimage-product.metadata` | `swiss.js` · `fetchOrthoYears` | Coordenada | 8 s | Lista vacía |
| Dossier: terreno sísmico, radón, geología, ISOS, KGS | identify `ch.bafu.gefahren-baugrundklassen`, `ch.bag.radonkarte`, `ch.swisstopo.geologie-geocover`, `ch.bak.bundesinventar-schuetzenswerte-ortsbilder`, `ch.babs.kulturgueter` | `swiss.js` · `fetchTerrainIntel` | Coordenada | 8 s | El apartado se omite |
| ÖREB cantonal | BE, ZH, LU, UR, AG, TG, TI, VS, GE (`…/extract/json?EGRID=…`) | `oereb.js` · `CANTON_ENDPOINTS` | EGRID de la parcela | 20 s | «No disponible» + portal |
| Servidor de procesado propio | Configurable; por defecto `http://localhost:4000/api` desde la app publicada | `api.js` · `getServerConfig` | Fotos del vuelo (solo a ese servidor) | 6 s (salud) | Panel de conexión |

Todos los servicios de la Confederación usados son de libre acceso (OGD) y exigen citar la fuente («© swisstopo»,
etc.); condiciones en [SWISS_GEODATA.md](SWISS_GEODATA.md) §8. Privacidad: a estos servicios solo llega la
coordenada consultada; ninguna foto ni dato de cliente.

| Medición oficial: huella de edificio y parcela (v0.8) | `geodienste.ch/db/av_0/deu` WFS, capas `ms:LCSF` (Art = Gebaeude) y `ms:RESF`, GeoJSON, EPSG:2056 | `cadastre.js` · `fetchBuildingFootprint` | Recuadro de 30 m (edificios) y 2 m (parcela) alrededor del punto | 15 s | Aviso «no disponible (depende del cantón)» |
| Mapa de peligros naturales (v0.4) | `geodienste.ch/db/gefahrenkarten_v1_3_0/deu` WFS, capa `ms:synoptisches_gefahrengebiet`, GeoJSON | `swiss.js` · `fetchHazardAt` | Recuadro de 4 m alrededor del punto | 12 s | «Sin dato» |
| Seguridad de la ruta (v0.7) | identify por recuadro: `ch.swisstopo.swisstlm3d-gewaessernetz`, `ch.bfe.elektrische-anlagen_ueber_36`, `ch.bazl.luftfahrthindernis`; más el modelo de superficie de la ruta | `swiss.js` · `identifyEnvelope`; `safety.js` | Recuadro de la ruta | 8 s | El aviso correspondiente se omite |
