# Avisos de terceros — Workpulse Drohne

Estado: 2026-12-03. Versiones leídas de `package-lock.json` y
`node_modules/<paquete>/package.json`; licencias y líneas de copyright leídas
del campo `license` y del archivo `LICENSE` de cada paquete instalado. Otro
ingeniero estaba modificando `package.json` en paralelo: regenerar esta lista
tras cualquier cambio de dependencias.

Este archivo no sustituye a los textos de licencia. Las licencias MIT,
BSD-2-Clause y Apache-2.0 exigen conservar el aviso de copyright y el texto de
la licencia al redistribuir; el bundle minificado publicado en GitHub Pages es
una redistribución. Pendiente: comprobar que el build conserva los avisos o
publicar junto a la app un archivo de licencias generado (por ejemplo con
`rollup-plugin-license` o `license-checker`) — **no verificado**.

---

## 1. Dependencias de ejecución (`package.json` → `dependencies`)

| Paquete | Versión instalada | Licencia | Copyright (según `LICENSE`) | Proyecto |
|---|---|---|---|---|
| `@geoman-io/leaflet-geoman-free` | 2.20.0 | MIT | Copyright (c) 2017 Sumit Kumar | https://geoman.io · https://github.com/geoman-io/leaflet-geoman |
| `@turf/turf` | 7.4.0 | MIT | Copyright (c) 2017 TurfJS | https://github.com/Turfjs/turf |
| `3d-tiles-renderer` | 0.5.1 | Apache-2.0 | Autor en `package.json`: Garrett Johnson (repositorio NASA-AMMOS). El `LICENSE` es el texto Apache estándar, sin línea de copyright propia | https://github.com/NASA-AMMOS/3DTilesRendererJS |
| `fflate` | 0.8.3 | MIT | Copyright (c) 2026 Arjun Barrett | https://github.com/101arrowz/fflate |
| `georaster` | 1.6.0 | Apache-2.0 | Autores en `package.json`: Daniel Dufour y Steve Peyton. `LICENSE` Apache estándar, sin línea de copyright propia | https://github.com/GeoTIFF/georaster |
| `georaster-layer-for-leaflet` | 3.10.0 | Apache-2.0 | Autores en `package.json`: Daniel Dufour y Steve Peyton. `LICENSE` Apache estándar | https://github.com/GeoTIFF/georaster-layer-for-leaflet |
| `leaflet` | 1.9.4 | BSD-2-Clause | Copyright (c) 2010-2023, Volodymyr Agafonkin; Copyright (c) 2010-2011, CloudMade | https://leafletjs.com · https://github.com/Leaflet/Leaflet |
| `proj4` | 2.21.0 | MIT | Copyright (c) 2014, Mike Adair, Richard Greenwood, Didier Richard, Stephen Irons, Olivier Terral and Calvin Metcalf | https://proj4js.github.io/proj4js/ |
| `react` | 18.3.1 | MIT | Copyright (c) Facebook, Inc. and its affiliates | https://react.dev · https://github.com/facebook/react |
| `react-dom` | 18.3.1 | MIT | Copyright (c) Facebook, Inc. and its affiliates | https://github.com/facebook/react |
| `three` | 0.185.1 | MIT | Copyright © 2010-2026 three.js authors | https://threejs.org · https://github.com/mrdoob/three.js |

Notas:

- `docs/REFERENCIAS.md:44-45` indica MIT para `georaster` y
  `georaster-layer-for-leaflet`; los paquetes instalados declaran **Apache-2.0**. Corregir allí.
- Desde `three` se importan además `three/addons/controls/OrbitControls.js` y
  `three/addons/loaders/DRACOLoader.js` (misma licencia MIT de three.js).
- Con Leaflet se empaquetan sus iconos de marcador (`leaflet/dist/images/marker-icon.png`,
  `marker-shadow.png`, `MapView.jsx:12-13`) y sus hojas de estilo.

### 1.1 Dependencias transitivas incluidas en el bundle

`vite.config.js:10-32` hace que `proj4`, `georaster` y
`georaster-layer-for-leaflet` se tomen de sus **bundles precompilados**, que ya
contienen sus dependencias. Lista parcial comprobada en `node_modules` (no exhaustiva):

| Paquete | Versión | Licencia | Entra por |
|---|---|---|---|
| `geotiff` | 1.0.0-beta.13 | MIT | georaster |
| `pako` | 1.0.11 | MIT AND Zlib | geotiff |
| `txml` | 3.1.2 | MIT | georaster |
| `xml-utils` | 0.2.0 | CC0-1.0 | georaster |
| `mgrs` | 1.0.0 | MIT | proj4 |
| `wkt-parser` | 1.5.6 | MIT | proj4 |
| `reproject-bbox` | 0.4.2 | CC0-1.0 | georaster-layer-for-leaflet |
| `snap-bbox` | 0.2.0 | CC0-1.0 | georaster-layer-for-leaflet |
| `lodash` | 4.18.1 | MIT | leaflet-geoman |
| `polyclip-ts` | 0.16.8 | MIT | leaflet-geoman |
| `@turf/*` (módulos) | 7.4.0 | MIT | @turf/turf, leaflet-geoman |

Otras transitivas (`chroma-js`, `geocanvas`, `proj4-fully-loaded`, `threads`,
`pbf`, `pmtiles`, `@mapbox/vector-tile`, etc.): licencia **no verificada** en
esta revisión. Generar el inventario completo de forma automática antes de una
entrega formal.

## 2. Recursos incluidos en `public/`

| Recurso | Origen | Licencia | Notas |
|---|---|---|---|
| `public/draco/draco_decoder.wasm`, `public/draco/draco_wasm_wrapper.js` | Decodificador Draco de Google — https://github.com/google/draco | Apache-2.0 · Copyright The Draco Authors (Google) | Usado por `DRACOLoader` en `Swiss3DView.jsx:78-80`. Versión **no verificada**: los archivos no llevan cabecera de versión y difieren byte a byte de los que trae `three 0.185.1` en `examples/jsm/libs/draco/`. Conviene sustituirlos por los de la versión de three instalada y anotar la procedencia |
| `public/icon.svg` | Propio (**no verificado**) | — | Icono de la PWA |

No se cargan fuentes, scripts ni hojas de estilo desde CDN.

## 3. Herramientas de desarrollo (no se distribuyen con la app)

| Paquete | Versión instalada | Licencia |
|---|---|---|
| `vite` | 6.4.6 | MIT |
| `@vitejs/plugin-react` | 4.7.0 | MIT |

## 4. Servidor opcional (`server/`)

`server/` no tiene lockfile ni `node_modules` en el repositorio; versiones
según rangos de `server/package.json`. Licencias indicadas de memoria: **no
verificado** contra los paquetes instalados.

| Paquete | Rango | Licencia (no verificado) |
|---|---|---|
| `express` | ^4.21.2 | MIT |
| `multer` | ^1.4.5-lts.1 | MIT |
| `axios` | ^1.7.9 | MIT |
| `form-data` | ^4.0.1 | MIT |

### Servicios que se ejecutan aparte (no forman parte del código de la app)

| Software | Licencia | Relación |
|---|---|---|
| NodeODM — https://github.com/OpenDroneMap/NodeODM | AGPL-3.0 | Imagen Docker `opendronemap/nodeodm` (`server/docker-compose.yml:10`); la app y el proxy lo llaman por HTTP |
| OpenDroneMap (ODM) — https://github.com/OpenDroneMap/ODM | AGPL-3.0 | Motor dentro de la imagen NodeODM; incluye a su vez OpenSfM, OpenMVS, PDAL, GDAL y otros con sus propias licencias |
| WebODM — https://github.com/OpenDroneMap/WebODM | AGPL-3.0 | Solo si se adopta como alternativa (`docs/PROCESSING_ENGINE.md`) |

La AGPL obliga a ofrecer el código fuente (incluidas modificaciones) a quienes
usen el software por red. Usado sin modificar y como proceso separado, no se
extiende al código de la app (no es asesoramiento jurídico). Si se redistribuye
la imagen o se modifica ODM/NodeODM, cumplir la AGPL.

## 5. Datos y servicios externos que requieren atribución

Los endpoints exactos están en `docs/API_INTEGRATIONS.md`. "Atribución actual"
indica dónde aparece hoy en el código; donde falta, está pendiente.

| Fuente | Datos usados | Condiciones (resumen) | Atribución recomendada | Atribución actual |
|---|---|---|---|---|
| **swisstopo** (Oficina Federal de Topografía) | SWISSIMAGE, mapa nacional, swissALTI3D (altura, perfil, tejas, sombreado), swissBUILDINGS3D, servicios geo.admin.ch | Geodatos abiertos (OGD) de uso libre con mención de la fuente. Condiciones de uso del servicio y límites: **no verificado** | "© swisstopo" / "Fuente: Oficina Federal de Topografía swisstopo" | Control de atribución de Leaflet (`swiss.js:333,339,357`); pies de informe (`report.js:76`, `siteplan.js:239`, `inspection.js:149`, `App.jsx:383`). **Falta en `Swiss3DView`** |
| **Cantones / medición oficial** (vía geo.admin.ch) | Mapa catastral `ch.kantone.cadastralwebmap-farbe`, parcelas, EGRID | Datos de la medición oficial de los cantones; condiciones pueden variar por cantón: **no verificado** | "© swisstopo / cantones (medición oficial)" | `swiss.js:349`; Situationsplan "Kataster © swisstopo" (`siteplan.js:239`) |
| **BFS** (Oficina Federal de Estadística) | Registro de edificios y viviendas GWR | Datos de nivel público del GWR; condiciones de reutilización: **no verificado** | "Fuente: BFS, GWR" | Título de sección en `printIntel` (`App.jsx:363`); **no figura en el Situationsplan**, que imprime dirección y año |
| **BAZL / OFAC** (Oficina Federal de Aviación Civil) | Restricciones para drones, superficies de obstáculos | OGD con mención de fuente (**no verificado**) | "© BAZL/OFAC" | `swiss.js:363,391`; `App.jsx:383` |
| **BFE / OFEN** (Oficina Federal de Energía) | Aptitud solar de techos y fachadas (sonnendach.ch) | OGD con mención de fuente (**no verificado**) | "© BFE — sonnendach.ch" | `swiss.js:370,398`; popup solar (`App.jsx:408`) |
| **BAFU / OFEV** (Oficina Federal de Medio Ambiente) | Zonas de tranquilidad de fauna, inventario BLN, escorrentía | OGD con mención de fuente (**no verificado**) | "© BAFU/OFEV" | `swiss.js:377,384`; `App.jsx:383` |
| **ARE** (Oficina Federal de Desarrollo Territorial) | Zonas de construcción | OGD con mención de fuente (**no verificado**) | "© ARE" | `App.jsx:383` |
| **MeteoSwiss / MeteoSuiza** | Estaciones SwissMetNet (OGD) | Datos abiertos, CC BY 4.0 según su documentación (**no verificado** el texto exacto) | "Fuente: MeteoSwiss" | Solo en el pie de `printIntel` (`App.jsx:383`). **Falta en la tarjeta de meteo** (`App.jsx:1087-1098`) |
| **Open-Meteo** — https://open-meteo.com | Pronóstico | Datos CC BY 4.0 con atribución. API gratuito destinado a uso **no comercial**; uso profesional sujeto a sus condiciones/plan de pago (**comprobar**) | "Weather data by Open-Meteo.com" con enlace | Solo en el pie de `printIntel`. **Falta en la tarjeta de meteo** |
| **Cantón de Berna — catastro ÖREB** | Extracto de restricciones de derecho público | Condiciones de reutilización: **no verificado**. El extracto oficial con validez es el PDF del cantón, no este resumen | "Fuente: ÖREB-Kataster Kanton Bern" | Título de sección en `printIntel` (`App.jsx:369`), sin nombrar al cantón |
| **OpenStreetMap** | Teselas de la capa base opcional | Datos ODbL; atribución obligatoria con enlace a la página de copyright; política de uso de los servidores de teselas de la OSMF | "© OpenStreetMap contributors" enlazado a https://www.openstreetmap.org/copyright | `MapView.jsx:69` pone "© OpenStreetMap" sin "contributors" ni enlace: **corregir** |

## 6. Formatos y especificaciones

| Elemento | Nota |
|---|---|
| DJI WPML (`mission.js:329-358`) | La app genera archivos en el formato de misión de DJI; no incluye código ni SDK de DJI. "DJI" y "Mini 4 Pro" son marcas de su titular. Valores `droneEnumValue` tomados de foros (`mission.js:12-14`), no de documentación oficial |
| 3D Tiles, GeoTIFF, GPX, KML, DXF | Formatos abiertos o documentados; sin código de terceros más allá de las librerías listadas |
| Insta360, ArchiCAD, Vectorworks, AutoCAD | Mencionados como compatibilidad; marcas de sus titulares |

## 7. Tareas pendientes

1. Generar el inventario completo de licencias (directas + transitivas) en el build y publicarlo con la app.
2. Sustituir `public/draco/` por la versión que acompaña a la `three` instalada y anotar versión.
3. Añadir atribución visible a Open-Meteo, MeteoSwiss y swisstopo (Suiza 3D); corregir la de OSM.
4. Confirmar las condiciones de uso profesional de Open-Meteo.
5. Corregir las licencias indicadas en `docs/REFERENCIAS.md:44-45`.
6. Crear lockfile en `server/` y verificar las licencias de sus dependencias.
7. Añadir un archivo `LICENSE` propio al repositorio (hoy no existe; `package.json` no declara licencia).
