# Investigación GitHub: proyectos reutilizables para Workpulse Drohne

Fecha de la investigación: **2026-12-03**. Complementa a [`REFERENCIAS.md`](./REFERENCIAS.md) con metadatos verificados y una clasificación de integración.

## 1. Método y límites

**Cómo se verificó cada dato**

- **Licencia y fecha**: clon superficial (`git clone --depth 1 --filter=blob:none --no-checkout`) de cada repositorio el 2026-12-03 y lectura del fichero `LICENSE`/`COPYING` en `HEAD`, más el campo `license` de `package.json` / `pyproject.toml` cuando existe. La columna «Últ. commit» es la fecha del último commit de la **rama por defecto** (no la de la última *release*).
- **Paquetes npm**: versión, fecha, licencia y tamaño descomprimido leídos de `registry.npmjs.org` el mismo día (sección 5).
- **Lenguaje**: recuento de extensiones del árbol de ficheros (dominante primero).
- **Lectura de código**: 11 proyectos, sección 4. No se ejecutó código de terceros.

**Lo que no se pudo verificar**

- **Estrellas, issues abiertas y estado «archived»**: la API REST de GitHub devolvió 403 para repos ajenos a la sesión. No se usan estrellas como criterio; figuran como *sin verificar*.
- **Rendimiento, tamaño de bundle real tras tree-shaking y compatibilidad con three 0.185**: no medidos. Donde se da un tamaño es el «unpacked size» de npm (incluye fuentes, tipos y varios builds; sobreestima el bundle).
- **Requisitos de hardware** de los motores de fotogrametría: tomados de los README, no medidos.
- **Comportamiento de DJI Fly con KMZ generados externamente**: no probado con un Mini 4 Pro real.

**Criterio de estado** (por fecha del último commit): **activo** = desde 2026-06; **lento** = entre 2024-12 y 2026-05; **abandonado** = anterior a 2024-12. Un proyecto pequeño y «terminado» puede ser abandonado y aun así utilizable; se indica en Riesgos.

**Clasificación (columna Cl.)**

| Cl. | Significado |
|---|---|
| 1 | Integrar como dependencia npm |
| 2 | Integrar vía API |
| 3 | Ejecutar como servicio/Docker separado |
| 4 | Adaptar código (licencia compatible) |
| 5 | Fork |
| 6 | Solo referencia conceptual |
| 7 | Descartar (se indica motivo) |

**Prioridad**: P1 = aporta ya a tejados, fachadas, movimiento de tierras, avance de obra, geodatos suizos, impresión 3D o al flujo Mini 4 Pro; P2 = útil a medio plazo; P3 = marginal o solo referencia.

**Columna «Pruebas»**: «solo lectura» = *no ejecutado — solo lectura de código*; «no probado» = solo metadatos y README.

## 2. Licencias: qué implica cada una para nosotros

La app es propietaria (por ahora) pero el repositorio es público y el bundle se sirve desde GitHub Pages; distribuir el bundle es distribuir el código de las dependencias.

| Licencia | ¿Se puede empaquetar en el frontend? | Obligaciones prácticas |
|---|---|---|
| MIT, ISC, BSD-2/3 | Sí | Conservar el aviso de copyright (Vite lo hace si no se eliminan los comentarios `@license`; conviene un `THIRD_PARTY_LICENSES`). BSD-3: no usar el nombre del autor para promoción. |
| Apache-2.0 | Sí | Conservar `NOTICE` si existe; concesión de patentes explícita. |
| MPL-2.0 | Sí | Copyleft **por fichero**: si se modifican ficheros MPL hay que publicar esos ficheros. Usar sin modificar (p. ej. `web-ifc`) no afecta al resto. |
| LGPL-2.1/3 | Con cuidado | Hay que permitir sustituir la biblioteca. Un módulo WASM cargado aparte y sin modificar suele cumplirlo; empaquetarlo fusionado en el bundle es discutible. Evitar salvo necesidad. |
| EPL/EDL (JSTS) | Sí, eligiendo EDL-1.0 (tipo BSD) | Aviso de copyright. |
| CeCILL-B (MicMac; iTowns ofrece además MIT) | Sí (tipo BSD con cita obligatoria) | Citar la autoría. |
| GPL-2/3 | **No** | Empaquetarlo obligaría a licenciar toda la app como GPL. Sí se puede usar como proceso aparte (CLI/servicio) intercambiando ficheros. |
| AGPL-3.0 | **No** | Como GPL, y además obliga a ofrecer el código a quien use el servicio por red. Usar solo como servicio separado sin modificar (ODM/NodeODM) o publicar las modificaciones. |
| No comercial (CC-BY-NC, licencia Inria, PolyForm-NC, «research only») | **No** para un producto profesional | Afecta a código **y a pesos de modelos**. Un modelo entrenado con datos NC puede heredar la restricción. |
| Licencias propias (SAM License, VGGT License, Apple, Fair Source, tldraw) | Caso por caso | Leer el texto; no asumir MIT aunque el metadato del paquete lo diga. |
| Sin fichero de licencia | **No** | Por defecto «todos los derechos reservados». Solo referencia conceptual. |

## 3. Catálogo por categoría

### 3.1 DJI y planificación de misiones

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [fcsonline/droneroute](https://github.com/fcsonline/droneroute) | Planificador de waypoints web que genera KMZ WPML → `packages/backend/src/lib/wpml.ts` (plantillas `template.kml` + `waylines.wpml`) y tabla de modelos | TS | MIT | 2026-07-13 | activo | El generador son cadenas XML; portable a navegador con `fflate` | Alta: lista Mini 4 Pro (`droneEnumValue: 100`) | media | Código en el backend (Express + `archiver`); el valor de enum no está contrastado con DJI | 4 | P1 | solo lectura |
| [YLabs-FPV/YMapper](https://github.com/YLabs-FPV/YMapper) (antes `YarosMallorca/DJI-Mapper`) | App Flutter que planifica misiones de fotogrametría para DJI Fly y Litchi → lógica de rejilla/solape y formato aceptado por DJI Fly | Dart | MIT | 2026-11-11 | activo | No (Flutter); hay que portar a JS | Alta: README lista Mini 4 Pro en DJI Fly | media | Port manual de Dart | 4 | P1 | no probado |
| [hotosm/drone-flightplan](https://github.com/hotosm/drone-flightplan) | Generador de planes de vuelo con seguimiento de terreno y WPML → fórmulas de GSD/solape del README | Python | AGPL-3.0-only | 2025-08-20 | lento (README: archivado, movido a drone-tm) | No | Media | — | AGPL: no copiar código | 6 | P2 | no probado |
| [hotosm/drone-tm](https://github.com/hotosm/drone-tm) | Drone Tasking Manager; contiene ahora el paquete `drone-flightplan` | TS/Python | AGPL-3.0 | 2026-12-02 | activo | Necesita servidor | Media | alta | AGPL; plataforma completa | 6 | P3 | no probado |
| [zhzyx/djikmz](https://github.com/zhzyx/djikmz) | Biblioteca Python (Pydantic) para construir KMZ WPML → modelo de datos de acciones | Python | MIT | 2026-05-14 | lento | No | Baja: el README lista solo M350/M300/M30/M3E/M3D | media | Autor avisa de pruebas de vuelo parciales | 6 | P3 | solo lectura |
| [dronnix-io/FlyPath](https://github.com/dronnix-io/FlyPath) | Plugin QGIS que exporta KMZ WPML para DJI Fly | Python | GPL-3.0 | 2026-11-24 | activo | No | Alta (según su ficha de plugin) | — | GPL | 6 | P3 | no probado |
| [revozzy/waypoint-planner](https://github.com/revozzy/waypoint-planner) | Planificador de waypoints de un solo fichero JS | JS | MIT | 2026-04-18 | lento | JS puro | sin verificar | baja | Funcionalidad sin verificar | 6 | P3 | no probado |
| [banaankiamanesh/WayPoint](https://github.com/banaankiamanesh/WayPoint) | Conversor web de waypoints KML/KMZ/CSV | JS | MIT | 2026-09-05 | activo | JS puro | sin verificar | baja | Funcionalidad sin verificar | 6 | P3 | no probado |
| [YarostheLaunchpadder/MissionPlanner-to-Litchi](https://github.com/YarostheLaunchpadder/MissionPlanner-to-Litchi) | Conversor waypoints Mission Planner → CSV Litchi | Python | sin licencia | 2026-08-22 | activo | No | Baja | — | Sin fichero de licencia | 7 | P3 | no probado |
| [lvauvillier/dji-log-parser](https://github.com/lvauvillier/dji-log-parser) (npm apunta a `dji-log-toolkit`) | Parser de registros de vuelo DJI `.txt` en Rust con build WASM `dji-log-parser-js` → trayectoria, batería, cámara | Rust | MIT | 2026-12-02 | activo | WASM en un módulo ES, sin loader | Alta: importar el registro de DJI Fly; su versión de formato no se ha comprobado (v13+ va cifrada) | media | v13+ exige una API key de DJI y una llamada a su API para obtener el *keychain*; CORS desde Pages sin verificar | 1 | P2 | solo lectura |
| [JuanIrache/DJI_SRT_Parser](https://github.com/JuanIrache/DJI_SRT_Parser) | Parser de telemetría SRT de vídeo DJI | JS | MIT (`package.json`: ISC) | 2025-03-04 | lento | JS puro | Formato SRT del Mini 4 Pro sin verificar | baja | Paquete npm de ~20 MB descomprimido (muestras) | 4 | P2 | no probado |
| [MikeKovarik/exifr](https://github.com/MikeKovarik/exifr) | Lector EXIF/GPS/XMP rápido → XMP `drone-dji` (cabeceo del gimbal, altitud relativa) | JS | MIT | 2021-08-05 | abandonado (estable) | JS puro; build «lite» 45 kB / 12 kB gzip según README | Alta: metadatos de cada foto | baja | Sin mantenimiento desde 2021; XMP en HEIC no soportado | 1 | P1 | solo lectura |
| [photostructure/exiftool-vendored.js](https://github.com/photostructure/exiftool-vendored.js) | Envoltorio Node de ExifTool | TS | MIT | 2026-11-16 | activo | No: lanza un proceso ExifTool | Alta, pero solo en servidor | — | No funciona en navegador | 7 | P3 | no probado |
| [hMatoba/piexifjs](https://github.com/hMatoba/piexifjs) | Lectura/escritura de EXIF en JPEG → reinyectar GPS corregido | JS | MIT | 2019-06-22 | abandonado | JS puro (83 kB) | Media | baja | Sin mantenimiento | 4 | P3 | no probado |
| [arpanghosh8453/open-dronelog](https://github.com/arpanghosh8453/open-dronelog) | Panel de registros de vuelo DJI | Rust/TS | AGPL-3.0-only | 2026-11-25 | activo | App propia | Alta | — | AGPL | 6 | P3 | no probado |
| [DroneDB/DroneDB](https://github.com/DroneDB/DroneDB) | Gestión/indexado de datos aéreos (huellas de imagen, miniaturas) | C++ | MPL-2.0 | 2026-12-03 | activo | No (nativo) | Media | alta | Binario nativo | 3 | P3 | no probado |
| [zsiki/Find-GCP](https://github.com/zsiki/Find-GCP) | Detección de GCP con marcadores ArUco y salida para ODM | Python | GPL-2.0 | 2025-05-09 | lento | No | Alta: sin RTK los GCP son la vía a precisión | media | GPL: solo como CLI aparte | 3 | P2 | no probado |
| [uav4geo/GCPEditorPro](https://github.com/uav4geo/GCPEditorPro) | Editor web de GCP para ODM | TS | Fair Source 0.9 (1 usuario) | 2026-10-26 | activo | Sí | Alta | — | Licencia no libre | 6 | P2 | no probado |
| [Fields2Cover/Fields2Cover](https://github.com/Fields2Cover/Fields2Cover) | Planificación de cobertura (bustrofedón, giros) | C++ | BSD-3-Clause | 2026-10-27 | activo | No | Baja | alta | Excesivo para rejillas simples | 6 | P3 | no probado |
| [mavlink/qgroundcontrol](https://github.com/mavlink/qgroundcontrol) | Estación de tierra; patrón «Survey» de referencia | C++ | Apache-2.0 / GPL-3.0 (dual) | 2026-12-02 | activo | No | Nula (MAVLink) | — | — | 6 | P3 | no probado |
| [ArduPilot/MissionPlanner](https://github.com/ArduPilot/MissionPlanner) | Estación de tierra con planificador de rejilla | C# | GPL-3.0 | 2026-12-03 | activo | No | Nula | — | GPL | 7 | P3 | no probado |

### 3.2 Motores de fotogrametría y *Gaussian splatting*

Notas de hardware según README, no medidas. El Mini 4 Pro no tiene RTK ni obturador mecánico: la precisión absoluta depende de GCP.

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [OpenDroneMap/ODM](https://github.com/OpenDroneMap/ODM) | Motor fotos → orto/DSM/nube/malla | Python | AGPL-3.0 | 2026-11-30 | activo | Servidor (CPU; mucha RAM) | Alta | — | AGPL: no copiar | 3 | P1 | no probado |
| [OpenDroneMap/NodeODM](https://github.com/OpenDroneMap/NodeODM) | API REST de ODM (ya es el backend opcional) | JS | AGPL-3.0 | 2026-09-17 | activo | Servidor; la app solo llama a la API | Alta | baja | AGPL si se modifica | 3 | P1 | no probado |
| [OpenDroneMap/WebODM](https://github.com/OpenDroneMap/WebODM) | Interfaz y gestión de proyectos sobre NodeODM | Python/JS | AGPL-3.0 | 2026-12-02 | activo | Servidor | Alta | — | AGPL: solo referencia de UX | 6 | P2 | no probado |
| [OpenDroneMap/ClusterODM](https://github.com/OpenDroneMap/ClusterODM) | Balanceador de varios NodeODM | JS | AGPL-3.0 | 2026-01-08 | lento | Servidor | Baja | media | Innecesario con un nodo | 3 | P3 | no probado |
| [OpenDroneMap/PyODM](https://github.com/OpenDroneMap/PyODM) | Cliente Python de NodeODM → forma de la API | Python | BSD-3-Clause | 2025-01-20 | lento | No | Media | baja | — | 6 | P3 | no probado |
| [OpenDroneMap/obj2tiles](https://github.com/OpenDroneMap/obj2tiles) | OBJ → 3D Tiles (para `3d-tiles-renderer`) | C# | AGPL-3.0 | 2026-12-02 | activo | CLI aparte | Media | media | AGPL: solo como CLI | 3 | P2 | no probado |
| [colmap/colmap](https://github.com/colmap/colmap) | SfM/MVS de referencia; entrada de los entrenadores de splats | C++ | BSD-3-Clause | 2026-12-02 | activo | No; MVS denso pide CUDA | Alta (fachadas oblicuas) | alta | Dependencias con otras licencias | 3 | P2 | no probado |
| [colmap/glomap](https://github.com/colmap/glomap) | SfM global | C++ | BSD-3-Clause | 2026-01-30 | lento | No | — | — | README: obsoleto, migrado a COLMAP | 7 | P3 | solo lectura (README) |
| [mapillary/OpenSfM](https://github.com/mapillary/OpenSfM) | SfM usado por ODM | Python/C++ | BSD-2-Clause | 2026-11-30 | activo | No | Media | alta | Ya incluido en ODM | 6 | P3 | no probado |
| [cdcseacave/openMVS](https://github.com/cdcseacave/openMVS) | Densificación, mallado y texturizado | C++ | AGPL-3.0 | 2026-11-26 | activo | No | Media | alta | AGPL | 3 | P3 | no probado |
| [alicevision/AliceVision](https://github.com/alicevision/AliceVision) | *Framework* de fotogrametría | C++ | MPL-2.0 | 2026-12-02 | activo | No; GPU recomendada | Media | alta | — | 3 | P3 | no probado |
| [alicevision/Meshroom](https://github.com/alicevision/Meshroom) | GUI por nodos de AliceVision | Python | MPL-2.0 | 2026-12-02 | activo | No | Media | alta | — | 3 | P3 | no probado |
| [micmacIGN/micmac](https://github.com/micmacIGN/micmac) | Fotogrametría del IGN francés | C++ | CeCILL-B | 2026-06-19 | activo | No | Baja | alta | Curva de aprendizaje | 6 | P3 | no probado |
| [openMVG/openMVG](https://github.com/openMVG/openMVG) | Biblioteca SfM | C++ | MPL-2.0 | 2026-11-06 | activo | No | Baja | alta | — | 6 | P3 | no probado |
| [nmoehrle/mvs-texturing](https://github.com/nmoehrle/mvs-texturing) | Texturizado de mallas (lo usa ODM) | C++ | BSD-3-Clause | 2026-03-11 | lento | No | Baja | alta | — | 6 | P3 | no probado |
| [nerfstudio-project/gsplat](https://github.com/nerfstudio-project/gsplat) | Rasterizador/entrenador de splats | Python/CUDA | Apache-2.0 | 2026-09-19 | activo | No; GPU NVIDIA CUDA | Media | alta | Hardware | 3 | P3 | no probado |
| [nerfstudio-project/nerfstudio](https://github.com/nerfstudio-project/nerfstudio) | *Framework* NeRF/splats | Python | Apache-2.0 | 2025-07-28 | lento | No; GPU NVIDIA | Media | alta | Hardware | 3 | P3 | no probado |
| [graphdeco-inria/gaussian-splatting](https://github.com/graphdeco-inria/gaussian-splatting) | Implementación original 3DGS | Python | Licencia Inria/MPII **no comercial** | 2024-10-30 | abandonado | No | — | — | Uso comercial prohibido sin acuerdo | 7 | P3 | no probado |
| [hbb1/2d-gaussian-splatting](https://github.com/hbb1/2d-gaussian-splatting) | 2DGS (mejor geometría) | Python | Licencia Inria/MPII **no comercial** | 2026-08-25 | activo | No | — | — | Hereda la licencia NC | 7 | P3 | no probado |
| [Anttwo/SuGaR](https://github.com/Anttwo/SuGaR) | Malla a partir de splats | Python | Licencia Inria/MPII **no comercial** | 2024-09-24 | abandonado | No | — | — | NC | 7 | P3 | no probado |
| [pierotofy/OpenSplat](https://github.com/pierotofy/OpenSplat) | Entrenador de splats portable | C++ | AGPL-3.0 | 2026-11-23 | activo | No; GPU NVIDIA/AMD/Metal o CPU (~100× más lento, README) | Media: no exige NVIDIA | media | AGPL: solo como CLI | 3 | P2 | solo lectura (README) |
| [ArthurBrussee/brush](https://github.com/ArthurBrussee/brush) | Entrenador y visor de splats sobre WebGPU | Rust | Apache-2.0 | 2026-11-22 | activo | Sí: entrena en navegador (README: solo Chrome 134+ en Windows/macOS) | Media: entrada COLMAP o Nerfstudio | alta | Requiere poses previas (COLMAP); WebGPU | 2 | P2 | solo lectura (README) |
| [MrNeRF/LichtFeld-Studio](https://github.com/MrNeRF/LichtFeld-Studio) | Entrenador 3DGS nativo | C++/CUDA | GPL-3.0 + excepción NVIDIA | 2026-12-03 | activo | No; NVIDIA | Baja | alta | GPL; hardware | 3 | P3 | no probado |
| [facebookresearch/vggt](https://github.com/facebookresearch/vggt) | Reconstrucción *feed-forward* | Python | «VGGT License v1» (propia) | 2026-05-18 | lento | No; GPU | — | — | Licencia propia con política de uso | 7 | P3 | no probado |
| [naver/dust3r](https://github.com/naver/dust3r) | Reconstrucción sin calibración | Python | CC-BY-NC-SA | 2025-07-01 | lento | No | — | — | NC | 7 | P3 | no probado |
| [facebookresearch/map-anything](https://github.com/facebookresearch/map-anything) | Reconstrucción métrica *feed-forward* | Python | Apache-2.0 (código; pesos sin verificar) | 2026-08-07 | activo | No; GPU | Baja | alta | Licencia de pesos sin verificar | 6 | P3 | no probado |

### 3.3 SIG en navegador y geodatos suizos

Ya en uso según `package.json`: Leaflet, Geoman, turf, georaster, georaster-layer-for-leaflet, proj4.

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [Leaflet/Leaflet](https://github.com/Leaflet/Leaflet) | Mapa 2D (en uso) | JS | BSD-2-Clause | 2026-12-02 | activo | JS puro | — | — | — | 1 | P1 | no probado |
| [geoman-io/leaflet-geoman](https://github.com/geoman-io/leaflet-geoman) | Dibujo/edición (en uso) | TS | MIT | 2026-11-19 | activo | JS puro | — | — | Funciones avanzadas en la edición Pro | 1 | P1 | no probado |
| [Turfjs/turf](https://github.com/Turfjs/turf) | Geometría (en uso) → `isobands`, `interpolate`, `tin` | TS | MIT | 2026-12-02 | activo | JS puro | — | baja | Planar/WGS84: áreas y volúmenes mejor en LV95 | 1 | P1 | no probado |
| [proj4js/proj4js](https://github.com/proj4js/proj4js) | Reproyección (en uso) | JS | MIT | 2026-11-13 | activo | JS puro | — | — | — | 1 | P1 | no probado |
| [GeoTIFF/georaster](https://github.com/GeoTIFF/georaster) | Lectura de GeoTIFF en memoria (en uso) | JS | Apache-2.0 | 2023-08-08 | abandonado | JS puro | Media | — | Sin commits desde 2023; plan B: `geotiff.js` directo | 1 | P1 | no probado |
| [GeoTIFF/georaster-layer-for-leaflet](https://github.com/GeoTIFF/georaster-layer-for-leaflet) | Capa Leaflet para ráster (en uso) | TS | Apache-2.0 | 2025-09-03 | lento | JS puro | Media | — | Ritmo lento | 1 | P1 | no probado |
| [geotiffjs/geotiff.js](https://github.com/geotiffjs/geotiff.js) | Lector GeoTIFF/COG con peticiones por rango | JS | MIT | 2026-11-26 | activo | JS puro | Media: ortos grandes sin cargarlos enteros | baja | COG exige servidor con `Range` (Pages lo admite, sin verificar) | 1 | P1 | no probado |
| [GeoTIFF/geoblaze](https://github.com/GeoTIFF/geoblaze) | Estadísticas zonales sobre georaster | JS | MIT | 2024-08-05 | abandonado (por 4 meses) | JS puro | Media | baja | 52 MB descomprimido en npm; mejor código propio | 6 | P3 | no probado |
| [d3/d3-contour](https://github.com/d3/d3-contour) | *Marching squares* → curvas de nivel desde un DSM | JS | ISC | 2026-11-02 | activo | JS puro (38 kB) | Media | baja | Devuelve coordenadas de rejilla; hay que georreferenciar | 1 | P1 | no probado |
| [onthegomap/maplibre-contour](https://github.com/onthegomap/maplibre-contour) | Curvas de nivel desde teselas `raster-dem` | TS | BSD-3-Clause | 2026-11-22 | activo | JS puro, pero para MapLibre | Baja | media | Atado a MapLibre | 6 | P3 | solo lectura (README) |
| [RaumZeit/MarchingSquares.js](https://github.com/RaumZeit/MarchingSquares.js) | Isolíneas/isobandas | JS | AGPL-3.0 | 2020-12-02 | abandonado | JS puro | — | — | **AGPL** | 7 | — | no probado |
| [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) | Mapa vectorial WebGL con terreno 3D | TS | BSD-3-Clause | 2026-12-02 | activo | JS puro (WebGL) | Baja | alta | Migrar desde Leaflet es caro | 6 | P3 | no probado |
| [openlayers/openlayers](https://github.com/openlayers/openlayers) | Mapa con reproyección nativa (LV95) y WMTS | JS | BSD-2-Clause | 2026-12-01 | activo | JS puro | Baja | alta | Migración | 6 | P3 | no probado |
| [CesiumGS/cesium](https://github.com/CesiumGS/cesium) | Globo 3D | JS | Apache-2.0 | 2026-12-02 | activo | JS puro (79 MB descomprimido) | Baja | alta | Peso; duplica three.js | 6 | P3 | no probado |
| [openlayers/ol-cesium](https://github.com/openlayers/ol-cesium) | Puente OpenLayers ↔ Cesium | TS | BSD-2-Clause | 2026-11-30 | activo | JS puro | Baja | alta | Requiere ambos | 6 | P3 | no probado |
| [visgl/deck.gl](https://github.com/visgl/deck.gl) | Capas WebGL de datos masivos | TS | MIT | 2026-12-03 | activo | JS puro | Baja | media | Solapa con three.js | 6 | P3 | no probado |
| [visgl/loaders.gl](https://github.com/visgl/loaders.gl) | Cargadores (LAS/LAZ, 3D Tiles, shapefile…) | TS | MIT | 2026-12-02 | activo | JS + WASM | Media | media | Muchos subpaquetes | 1 | P2 | no probado |
| [flatgeobuf/flatgeobuf](https://github.com/flatgeobuf/flatgeobuf) | Formato vectorial con índice espacial y lectura por rango | TS y otros | BSD-3-Clause | 2026-12-02 | activo | JS puro | Baja | baja | — | 1 | P3 | no probado |
| [ngageoint/geopackage-js](https://github.com/ngageoint/geopackage-js) | Lectura/escritura GeoPackage | TS | MIT | 2026-09-14 | activo | JS + WASM (SQLite), ~13 MB descomprimido | Baja | media | Peso | 1 | P3 | no probado |
| [mapbox/shp-write](https://github.com/mapbox/shp-write) | GeoJSON → Shapefile zip | JS | BSD-2-Clause | 2025-09-05 | lento | JS puro | Baja | baja | Solo WGS84 por defecto | 1 | P2 | no probado |
| [calvinmetcalf/shapefile-js](https://github.com/calvinmetcalf/shapefile-js) | Shapefile → GeoJSON (con `.prj`) | JS | MIT | 2025-10-01 | lento | JS puro | Baja | baja | — | 1 | P2 | no probado |
| [mapbox/tokml](https://github.com/mapbox/tokml) | GeoJSON → KML | JS | BSD-2-Clause | 2026-06-29 | activo | JS puro | Media (intercambio con Google Earth) | baja | npm 0.4.0 de 2016 | 1 | P2 | no probado |
| [placemark/togeojson](https://github.com/placemark/togeojson) (`@tmcw/togeojson`) | KML/GPX → GeoJSON | TS | BSD-2-Clause | 2026-11-27 | activo | JS puro | Media: importar KML de parcela | baja | — | 1 | P2 | no probado |
| [protomaps/PMTiles](https://github.com/protomaps/PMTiles) | Archivo único de teselas leído por rango → mapas offline en la PWA | TS/Python | BSD-3-Clause | 2026-12-01 | activo | JS puro; sirve desde Pages o Cache Storage | Alta: obra sin cobertura | media | Condiciones de swisstopo para copias offline sin verificar | 1 | P2 | no probado |
| [protomaps/basemaps](https://github.com/protomaps/basemaps) | Mapa base OSM en PMTiles | Java/TS | BSD-3-Clause (datos: licencia aparte) | 2026-09-11 | activo | Sí | Baja | media | Atribución OSM | 2 | P3 | no probado |
| [mapterhorn/mapterhorn](https://github.com/mapterhorn/mapterhorn) | Teselas públicas de terreno | Python | BSD-3-Clause | 2026-11-23 | activo | Consumo por HTTP | Media | media | Cobertura swissALTI3D citada por terceros, sin verificar | 2 | P2 | no probado |
| [geoadmin/web-mapviewer](https://github.com/geoadmin/web-mapviewer) | Código de map.geo.admin.ch → configuración de capas, uso de la API | JS/Vue | BSD-3-Clause | 2026-12-01 | activo | Sí (Vue) | Media | — | Vue, no React | 6 | P1 | no probado |
| [geoadmin/mf-geoadmin3](https://github.com/geoadmin/mf-geoadmin3) | Visor antiguo de geo.admin | JS | BSD (variante sin verificar) | 2024-07-17 | abandonado | — | — | — | Obsoleto | 7 | — | no probado |
| [rkaravia/swissgrid](https://github.com/rkaravia/swissgrid) | WGS84 ↔ LV95/LV03 sin dependencias | JS | MIT | 2020-08-30 | abandonado (completo) | JS puro (109 kB) | Media | baja | Ya resuelto con proj4; sirve como test cruzado | 6 | P3 | solo lectura (README) |
| [ValentinMinder/Swisstopo-WGS84-LV03](https://github.com/ValentinMinder/Swisstopo-WGS84-LV03) | Fórmulas aproximadas de swisstopo en varios lenguajes | varios | MIT | 2017-01-06 | abandonado | — | — | — | Solo LV03, aproximadas | 7 | — | no probado |
| [geoblocks/proj](https://github.com/geoblocks/proj) | Definiciones de proyecciones suizas para OpenLayers | JS | BSD (`package.json`; sin fichero LICENSE) | 2024-07-29 | abandonado | JS puro | Baja | baja | Licencia poco precisa | 6 | P3 | no probado |
| [camptocamp/ngeo](https://github.com/camptocamp/ngeo) | Biblioteca de GeoMapFish (OpenLayers) | JS | MIT | 2026-12-01 | activo | Sí | Baja | alta | AngularJS heredado | 6 | P3 | no probado |
| [bjornharrtell/jsts](https://github.com/bjornharrtell/jsts) | Port de JTS → *buffer* y *overlay* robustos | JS | EDL-1.0 o EPL-1.0 | 2024-11-16 | abandonado (por semanas) | JS puro | Baja | media | Peso | 1 | P3 | no probado |
| [mfogel/polygon-clipping](https://github.com/mfogel/polygon-clipping) | Booleanas de polígonos (lo usa turf) | JS | MIT | 2024-04-18 | abandonado | JS puro | Baja | baja | Sucesor: [luizbarboza/polyclip-ts](https://github.com/luizbarboza/polyclip-ts) (MIT, 2025-11-09) | 6 | P3 | no probado |

### 3.4 Visores 3D en navegador

Ya en uso: three 0.185 y `3d-tiles-renderer`.

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | Motor 3D (en uso) → `STLExporter`, `GLTFExporter`, `3MFLoader`, `PLYLoader` | JS | MIT | 2026-12-03 | activo | JS puro | — | — | Cambios de API entre versiones | 1 | P1 | no probado |
| [NASA-AMMOS/3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS) | 3D Tiles para three (en uso) | JS | Apache-2.0 | 2026-11-29 | activo | JS puro | Media | — | — | 1 | P1 | no probado |
| [gkjohnson/three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | BVH → raycast rápido, distancia punto-malla, intersección de mallas | JS | MIT | 2026-11-24 | activo | JS puro; *peer* three ≥ 0.159 | Alta: medir sobre la malla de ODM | baja | — | 1 | P1 | no probado |
| [gkjohnson/three-bvh-csg](https://github.com/gkjohnson/three-bvh-csg) | Booleanas de mallas | JS | MIT | 2026-11-23 | activo | JS puro; *peer* three ≥ 0.179 | Media | media | Resultado no garantizado *manifold* | 1 | P2 | no probado |
| [gkjohnson/three-edge-projection](https://github.com/gkjohnson/three-edge-projection) | Proyección de aristas visibles a 2D → alzados/plantas vectoriales desde la malla | JS | MIT | 2026-10-29 | activo | JS puro | Alta: alzado de fachada a DXF/SVG | media | Coste en mallas densas de fotogrametría | 1 | P2 | solo lectura (README) |
| [potree/potree](https://github.com/potree/potree) | Visor de nubes de puntos masivas | JS | BSD-2-Clause | 2026-11-20 | activo | JS puro, pero app completa con su three propio | Media | alta | Difícil de incrustar en React/three 0.185 | 6 | P3 | no probado |
| [tentone/potree-core](https://github.com/tentone/potree-core) | Cargador Potree como objeto three | TS | MIT | 2026-11-24 | activo | JS puro; *peer* three > 0.125 | Media | media | Requiere convertir con PotreeConverter | 1 | P2 | no probado |
| [pnext/three-loader](https://github.com/pnext/three-loader) | Cargador Potree para three | TS | MIT | 2026-05-28 | lento | JS puro | Media | media | Ritmo lento | 6 | P3 | no probado |
| [connormanning/copc.js](https://github.com/connormanning/copc.js) | Lector COPC/EPT/LAS con *getter* por rango | TS | MIT | 2026-08-10 | activo | JS + WASM (`laz-perf`); 76 kB + 1,2 MB | Alta: nube LAZ de ODM sin conversión propietaria | media | Solo lectura; hay que escribir el *renderer* LOD | 1 | P1 | solo lectura |
| [hobuinc/laz-perf](https://github.com/hobuinc/laz-perf) | Descompresor LAZ con build WASM | C++ | Apache-2.0 | 2026-12-01 | activo | WASM | Media | media | npm 0.0.7 de 2025-02 | 1 | P2 | no probado |
| [giro3d/giro3d](https://gitlab.com/giro3d/giro3d) (GitLab) | *Framework* geoespacial sobre three (COG, COPC, 3D Tiles) | TS | MIT | 2026-12-01 | activo | JS puro; *peer* three ^0.180, `ol` ~10.8 | Media | alta | Fija versiones de three y OpenLayers | 6 | P2 | no probado |
| [iTowns/itowns](https://github.com/iTowns/itowns) | *Framework* 3D geoespacial sobre three | JS | CeCILL-B o MIT | 2026-11-19 | activo | JS puro (28 MB descomprimido) | Baja | alta | Peso; gestiona su propia escena | 6 | P3 | no probado |
| [BabylonJS/Babylon.js](https://github.com/BabylonJS/Babylon.js) | Motor 3D alternativo | TS | Apache-2.0 | 2026-12-03 | activo | JS puro | — | — | Duplica three.js | 7 | — | no probado |
| [sparkjsdev/spark](https://github.com/sparkjsdev/spark) | *Renderer* de *Gaussian splats* para three | TS/Rust | MIT | 2026-11-19 | activo | JS + WASM; *peer* three ≥ 0.180; 17 MB descomprimido | Media | media | Peso; WebGL2 | 1 | P2 | no probado |
| [mkkellogg/GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D) | Visor de splats para three | JS | MIT | 2025-10-19 | lento | JS puro | Media | — | README: sin desarrollo activo, recomienda Spark | 7 | — | solo lectura (README) |
| [antimatter15/splat](https://github.com/antimatter15/splat) | Visor de splats WebGL mínimo (1 fichero) | JS | MIT | 2025-11-16 | lento | JS puro | Baja | baja | Sin three | 6 | P3 | no probado |
| [playcanvas/supersplat](https://github.com/playcanvas/supersplat) | Editor de splats (recortar, limpiar) | TS | MIT | 2026-12-02 | activo | Web app aparte | Media | — | Motor PlayCanvas | 2 | P3 | no probado |
| [playcanvas/splat-transform](https://github.com/playcanvas/splat-transform) | Conversor de formatos de splats | TS | MIT | 2026-12-02 | activo | CLI/biblioteca | Baja | media | 53 MB descomprimido | 3 | P3 | no probado |
| [nianticlabs/spz](https://github.com/nianticlabs/spz) | Formato comprimido de splats | C++ | MIT | 2026-11-13 | activo | — | Baja | media | — | 6 | P3 | no probado |
| [ThatOpen/engine_web-ifc](https://github.com/ThatOpen/engine_web-ifc) | Lectura/escritura IFC en WASM | C++/TS | MPL-2.0 | 2026-12-02 | activo | WASM; 25 MB descomprimido | Baja (superponer modelo de proyecto al levantamiento) | media | Peso; cargar bajo demanda | 1 | P2 | no probado |
| [ThatOpen/engine_components](https://github.com/ThatOpen/engine_components) | Componentes BIM (medición, cortes, planos) sobre three | TS | MIT | 2026-11-23 | activo | JS puro; *peer* three ≥ 0.182 | Baja | alta | Impone su arquitectura y versiones | 6 | P2 | no probado |
| [xeokit/xeokit-sdk](https://github.com/xeokit/xeokit-sdk) | Visor BIM de alto rendimiento | JS | AGPL-3.0 | 2026-12-02 | activo | JS puro | — | — | **AGPL** (o licencia comercial) | 7 | — | no probado |
| [kovacsv/Online3DViewer](https://github.com/kovacsv/Online3DViewer) | Visor/importador multi-formato (OBJ, 3DS, STL, PLY, IFC…) | JS | MIT | 2026-06-24 | activo | JS puro + WASM opcionales | Baja | media | Trae su propio three | 4 | P3 | no probado |
| [kovacsv/occt-import-js](https://github.com/kovacsv/occt-import-js) | Importar STEP/IGES/BREP en WASM | C++ | LGPL-2.1 | 2024-12-03 | lento | WASM (11 MB) | Nula | media | LGPL; cargar como módulo separado | 6 | P3 | no probado |
| [mistic100/Photo-Sphere-Viewer](https://github.com/mistic100/Photo-Sphere-Viewer) | Visor de panorámicas 360° sobre three | TS | MIT | 2026-11-30 | activo | JS puro | Alta: panoramas esféricos de DJI Fly | baja | Versión de three sin verificar | 1 | P2 | no probado |
| [CesiumGS/3d-tiles-tools](https://github.com/CesiumGS/3d-tiles-tools) | Utilidades para 3D Tiles (convertir, validar) | TS | Apache-2.0 | 2026-10-20 | activo | Node | Baja | media | — | 3 | P3 | no probado |
| [cityjson/cityjson-threejs-loader](https://github.com/cityjson/cityjson-threejs-loader) | Cargador CityJSON para three | JS | Apache-2.0 (`LICENSE`; `package.json` dice MIT) | 2025-07-22 | lento | JS puro | Baja (edificios vecinos) | media | Metadato de licencia incoherente | 4 | P3 | no probado |

### 3.5 Intercambio CAD/BIM e informes

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [dxfjs/writer](https://github.com/dxfjs/writer) (`@tarikjabiri/dxf`) | Escritor DXF tipado: capas, polilíneas, texto, cotas, sombreados, 3DFACE | TS | MIT | 2026-11-14 | activo | JS puro (433 kB descomprimido) | Media: entregable para el arquitecto | baja | Rama por defecto es 3.0.0-alpha; npm estable 2.10.1 | 1 | P1 | solo lectura |
| [ognjen-petrovic/js-dxf](https://github.com/ognjen-petrovic/js-dxf) (`dxf-writer`) | Escritor DXF mínimo | JS | MIT | 2022-11-07 | abandonado | JS puro (60 kB) | Media | baja | Sin mantenimiento; DXF R12 básico | 6 | P3 | no probado |
| [gdsestimating/dxf-parser](https://github.com/gdsestimating/dxf-parser) | DXF → JSON | TS | MIT | 2023-03-15 | abandonado | JS puro | Baja (importar planos) | baja | Entidades modernas incompletas | 4 | P3 | no probado |
| [bjnortier/dxf](https://github.com/bjnortier/dxf) (npm `dxf`) | DXF → SVG/polilíneas | JS | MIT | 2025-09-01 | lento | JS puro | Baja | baja | — | 1 | P2 | no probado |
| [vagran/dxf-viewer](https://github.com/vagran/dxf-viewer) | Visor DXF WebGL sobre three para planos grandes | JS | MPL-2.0 | 2026-11-11 | activo | JS puro (891 kB) | Baja (plano sobre ortofoto) | media | MPL por fichero si se modifica | 1 | P2 | no probado |
| [gdsestimating/three-dxf](https://github.com/gdsestimating/three-dxf) | Visor DXF simple para three | JS | MIT | 2021-10-21 | abandonado | JS puro | — | — | Obsoleto | 7 | — | no probado |
| [mozman/ezdxf](https://github.com/mozman/ezdxf) | DXF completo en Python | Python | MIT | 2026-11-29 | activo | No (servicio o Pyodide, sin verificar) | Baja | media | Requiere Python | 3 | P3 | no probado |
| [LibreDWG/libredwg](https://github.com/LibreDWG/libredwg) | Lectura/escritura DWG | C | GPL-3.0 | 2026-12-03 | activo | CLI | Baja | media | GPL: solo CLI aparte | 3 | P3 | no probado |
| [mlightcad/libredwg-web](https://github.com/mlightcad/libredwg-web) | LibreDWG en WASM | C/TS | GPL-3.0 | 2026-12-01 | activo | WASM (9 MB) | — | — | **GPL en el bundle** | 7 | — | no probado |
| [IfcOpenShell/IfcOpenShell](https://github.com/IfcOpenShell/IfcOpenShell) | Kit IFC de referencia | Python/C++ | LGPL-3.0 | 2026-12-02 | activo | Servicio (hay build WASM/Pyodide, sin verificar) | Baja | alta | Peso | 3 | P3 | no probado |
| [parallax/jsPDF](https://github.com/parallax/jsPDF) | Generación de PDF | JS | MIT | 2026-09-13 | activo | JS puro (29 MB descomprimido con todos los builds) | Media: informe de vuelo/medición | baja | Texto UTF-8 exige incrustar fuente | 1 | P1 | no probado |
| [simonbengtsson/jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) | Tablas para jsPDF | TS | MIT | 2026-10-15 | activo | JS puro | Media | baja | — | 1 | P2 | no probado |
| [yWorks/svg2pdf.js](https://github.com/yWorks/svg2pdf.js) | SVG → PDF vectorial con jsPDF | TS | MIT | 2026-10-29 | activo | JS puro | Media: perfiles y secciones vectoriales | baja | — | 1 | P2 | no probado |
| [bpampuch/pdfmake](https://github.com/bpampuch/pdfmake) | PDF declarativo | JS | MIT | 2026-12-02 | activo | JS puro (12 MB descomprimido) | Media | baja | Alternativa a jsPDF: elegir una | 6 | P3 | no probado |
| [Hopding/pdf-lib](https://github.com/Hopding/pdf-lib) | Crear/modificar PDF existentes | TS | MIT | 2021-11-11 | abandonado | JS puro | Baja | baja | Sin mantenimiento desde 2021 | 6 | P3 | no probado |

### 3.6 Algoritmos de medición y análisis

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [mapbox/delatin](https://github.com/mapbox/delatin) | DSM → TIN con error máximo acotado | JS | ISC | 2025-07-15 | lento (completo) | JS puro (477 líneas, 24 kB) | Alta: malla ligera de terreno | baja | Sin *skirts* ni base: añadirlos para imprimir | 1 | P1 | solo lectura |
| [mapbox/martini](https://github.com/mapbox/martini) | Malla RTIN de terreno | JS | ISC | 2025-07-15 | lento (completo) | JS puro (18 kB) | Media | baja | Exige rejilla 2ⁿ+1 | 6 | P3 | no probado |
| [mapbox/delaunator](https://github.com/mapbox/delaunator) | Triangulación de Delaunay 2D | JS | ISC | 2026-10-31 | activo | JS puro | Media: TIN desde puntos topográficos | baja | — | 1 | P2 | no probado |
| [mapbox/earcut](https://github.com/mapbox/earcut) | Triangulación de polígonos | JS | ISC | 2026-10-23 | activo | JS puro (ya incluido en three) | — | — | — | 1 | P3 | no probado |
| [mapbox/concaveman](https://github.com/mapbox/concaveman) | Envolvente cóncava | JS | ISC | 2026-11-26 | activo | JS puro | Media: contorno de acopio o cubierta | baja | — | 1 | P2 | no probado |
| [mapbox/pixelmatch](https://github.com/mapbox/pixelmatch) | Diferencia de imágenes píxel a píxel | JS | ISC | 2026-11-24 | activo | JS puro | Alta: cambios entre ortos de dos fechas | baja | Sensible a luz/sombras | 1 | P2 | no probado |
| [3dgeo-heidelberg/py4dgeo](https://github.com/3dgeo-heidelberg/py4dgeo) | Detección de cambios M3C2 en nubes multitemporales | C++/Python | MIT | 2026-12-02 | activo | No: servicio Python | Alta: avance de obra y asientos | media | Requiere nubes bien corregistradas | 3 | P2 | solo lectura (README) |
| [isl-org/Open3D](https://github.com/isl-org/Open3D) | Registro ICP, RANSAC de planos, mallado | C++/Python | MIT | 2026-11-13 | activo | No: servicio Python | Alta: planos de cubierta | media | Peso de instalación | 3 | P2 | no probado |
| [PDAL/PDAL](https://github.com/PDAL/PDAL) | *Pipelines* de nubes (filtrar, clasificar suelo, rasterizar) | C++ | BSD-3-Clause | 2026-12-01 | activo | No (ODM ya lo incluye) | Media | media | — | 3 | P2 | no probado |
| [CloudCompare/CloudCompare](https://github.com/CloudCompare/CloudCompare) | Comparación nube-nube/malla, M3C2, volúmenes 2.5D | C++ | GPL-2.0 o posterior | 2026-12-02 | activo | No: escritorio/CLI | Alta | media | GPL: solo herramienta externa | 3 | P2 | no probado |
| [leomariga/pyRANSAC-3D](https://github.com/leomariga/pyRANSAC-3D) | RANSAC de planos/cilindros → algoritmo fácil de portar | Python | Apache-2.0 | 2026-08-28 | activo | Portable a JS | Alta: faldones de tejado | media | Port propio | 4 | P2 | no probado |
| [3DBAG/roofer](https://github.com/3DBAG/roofer) | Reconstrucción LoD2 automática desde nube + huella | C++ | GPL-3.0 | 2026-11-27 | activo | No: CLI | Alta: tejados LoD2.2 a CityJSON | alta | GPL; calibrado para LiDAR aéreo | 3 | P2 | solo lectura (README) |
| [tudelft3d/City3D](https://github.com/tudelft3d/City3D) | Reconstrucción de edificios desde nubes | C++ | GPL-3.0 | 2026-11-24 | activo | No | Media | alta | GPL | 6 | P3 | no probado |
| [LiangliangNan/PolyFit](https://github.com/LiangliangNan/PolyFit) | Superficies poligonales desde nubes | C++ | GPL-3.0 | 2026-11-25 | activo | No | Media | alta | GPL; solver | 6 | P3 | no probado |
| [uav4geo/OpenPointClass](https://github.com/uav4geo/OpenPointClass) | Clasificación semántica de nubes | C++ | AGPL-3.0 | 2026-06-11 | activo | No | Media | media | AGPL: solo CLI | 3 | P3 | no probado |
| [jblindsay/whitebox-tools](https://github.com/jblindsay/whitebox-tools) | Geomorfometría (pendiente, orientación, hidrología) | Rust | MIT | 2026-05-26 | lento | No (CLI) | Media | media | Pendiente/orientación son triviales en JS | 6 | P3 | no probado |
| [r-barnes/richdem](https://github.com/r-barnes/richdem) | Análisis de DEM | C++ | GPL-3.0 | 2026-12-01 | activo | No | — | — | GPL | 7 | — | no probado |
| [hobuinc/untwine](https://github.com/hobuinc/untwine) | Generador de COPC | C++ | GPL-3.0 | 2026-11-12 | activo | CLI | Media | baja | GPL: solo CLI | 3 | P3 | no probado |
| [cityjson/cjio](https://github.com/cityjson/cjio) | CLI CityJSON (recortar, convertir, exportar OBJ/STL) | Python | MIT | 2025-05-09 | lento | No | Media: swissBUILDINGS3D → STL | media | — | 3 | P2 | no probado |
| [PointCloudLibrary/pcl](https://github.com/PointCloudLibrary/pcl) | Biblioteca de nubes | C++ | BSD-3-Clause | 2026-11-14 | activo | No | Baja | alta | — | 6 | P3 | no probado |
| [CGAL/cgal](https://github.com/CGAL/cgal) | Geometría computacional | C++ | GPL/LGPL según paquete (detalle sin verificar) | 2026-12-01 | activo | No | — | — | GPL en muchos paquetes | 6 | P3 | no probado |
| [Raruto/leaflet-elevation](https://github.com/Raruto/leaflet-elevation) | Perfil de elevación para Leaflet | JS | GPL-3.0 | 2026-11-16 | activo | JS puro | — | — | **GPL** | 7 | — | no probado |
| [leeoniya/uPlot](https://github.com/leeoniya/uPlot) | Gráficas rápidas y pequeñas → perfil longitudinal | JS | MIT | 2026-12-03 | activo | JS puro | Media | baja | — | 1 | P2 | no probado |

### 3.7 IA y visión por computador local o en navegador

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [microsoft/onnxruntime](https://github.com/microsoft/onnxruntime) (`onnxruntime-web`) | Inferencia ONNX con WASM/WebGPU | C++/TS | MIT (npm 1.31.1, 2026-10-26) | sin verificar (clon fallido) | activo (por npm) | WASM/WebGPU; 147 MB descomprimido, se cargan solo los `.wasm` usados | Base de todo lo demás | media | Los `.wasm` deben servirse desde Pages; hilos requieren COOP/COEP, que Pages no envía | 1 | P2 | no probado |
| [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | *Pipelines* de modelos en navegador | JS | Apache-2.0 | 2026-12-02 | activo | WASM/WebGPU; descarga modelos de Hugging Face | Media | media | La licencia de cada modelo va aparte | 1 | P2 | no probado |
| [geronimi73/next-sam](https://github.com/geronimi73/next-sam) | SAM 2 *tiny* en navegador con `onnxruntime-web`, worker y caché OPFS | JS | MIT | 2026-08-19 | activo | Sí: WebGPU con caída a CPU | Alta: segmentar faldón o hueco con un clic sobre la orto | media | Es Next.js; OPFS falla en Safari e iOS (README); pesos alojados en la cuenta del autor | 4 | P2 | solo lectura |
| [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | SAM 2 (código y pesos) | Python | Apache-2.0 | 2024-12-15 | lento | Vía export ONNX | Alta | media | — | 2 | P2 | solo lectura (README) |
| [facebookresearch/sam3](https://github.com/facebookresearch/sam3) | SAM 3 (segmentación por concepto/texto) | Python | «SAM License» (propia) | 2026-11-17 | activo | No verificado | Media | alta | `pyproject` declara MIT pero `LICENSE` es propia: leer antes de usar | 6 | P3 | solo lectura (LICENSE) |
| [ChaoningZhang/MobileSAM](https://github.com/ChaoningZhang/MobileSAM) | SAM ligero | Python | Apache-2.0 | 2026-05-05 | lento | Vía ONNX | Media | media | — | 6 | P3 | no probado |
| [lucasgelfond/webgpu-sam2](https://github.com/lucasgelfond/webgpu-sam2) | SAM 2 con WebGPU | TS | sin licencia | 2026-01-10 | lento | Sí | — | — | Sin licencia | 7 | — | no probado |
| [opengeos/segment-geospatial](https://github.com/opengeos/segment-geospatial) | SAM sobre GeoTIFF → polígonos georreferenciados | Python | MIT | 2026-11-27 | activo | No: servicio Python | Media | media | GPU recomendada | 3 | P3 | no probado |
| [opencv/opencv](https://github.com/opencv/opencv) | Visión clásica; build `opencv.js` | C++ | Apache-2.0 | 2026-12-03 | activo | WASM (paquete npm de 14 MB descomprimido) | Media: nitidez (varianza del laplaciano), ArUco para GCP | media | Peso; la nitidez puede hacerse en JS propio | 1 | P3 | no probado |
| [TechStark/opencv-js](https://github.com/TechStark/opencv-js) | Paquete npm de OpenCV.js con tipos | TS | Apache-2.0 | 2026-08-01 | activo | WASM (14 MB descomprimido) | Media | media | Build de terceros | 1 | P3 | no probado |
| [ORB-HD/deface](https://github.com/ORB-HD/deface) | Anonimizado de caras con CenterFace (ONNX) | Python | MIT (modelo CenterFace: MIT según README) | 2024-10-13 | abandonado (por semanas) | El modelo ONNX es portable a `onnxruntime-web` | Alta: nLPD/RGPD al fotografiar obra y vecinos | media | No cubre matrículas | 4 | P2 | solo lectura (README) |
| [understand-ai/anonymizer](https://github.com/understand-ai/anonymizer) | Anonimizado de caras y matrículas | Python | Apache-2.0 | 2022-04-11 | abandonado | No (TensorFlow 1) | Media | alta | Obsoleto; pesos en Google Drive | 6 | P3 | solo lectura (README) |
| [akanametov/yolo-face](https://github.com/akanametov/yolo-face) | Detectores de caras YOLO | Python | GPL-3.0 | 2026-11-16 | activo | — | — | — | GPL/AGPL (familia Ultralytics) | 7 | — | no probado |
| [ultralytics/ultralytics](https://github.com/ultralytics/ultralytics) | YOLO detección/segmentación | Python | AGPL-3.0 | 2026-12-03 | activo | Export ONNX | — | — | **AGPL**; alcanza a los modelos entrenados salvo licencia comercial | 7 | — | no probado |
| [DepthAnything/Depth-Anything-V2](https://github.com/DepthAnything/Depth-Anything-V2) | Profundidad monocular | Python | Código Apache-2.0; modelo Small Apache-2.0; **Base/Large/Giant CC-BY-NC-4.0** | 2026-03-24 | lento | Small vía ONNX/transformers.js | Baja: profundidad relativa, no métrica | media | Solo el modelo Small es utilizable | 6 | P3 | solo lectura (README) |
| [apple/ml-depth-pro](https://github.com/apple/ml-depth-pro) | Profundidad métrica | Python | Licencia Apple (propia) | 2026-09-11 | activo | No | — | — | Licencia propia; pesos aparte | 7 | — | no probado |
| [rievil/crackenpy](https://github.com/rievil/crackenpy) | Segmentación de fisuras con modelo preentrenado en Hugging Face | Python | BSD-3-Clause | 2026-11-22 | activo | No: Python (CUDA opcional) | Media: fotos de fachada cercanas | media | Entrenado con probetas de laboratorio | 3 | P2 | solo lectura (README) |
| [CHDyshli/HrSegNet4CrackSegmentation](https://github.com/CHDyshli/HrSegNet4CrackSegmentation) | Red ligera de fisuras en tiempo real | Python | Apache-2.0 | 2024-12-01 | lento | Exigiría convertir de Paddle a ONNX | Media | alta | PaddlePaddle; licencia de los datos de entrenamiento sin verificar | 6 | P3 | solo lectura (README) |
| [Arenops/CrackSegNet](https://github.com/Arenops/CrackSegNet) | Segmentación de fisuras en túneles | Python | MIT | 2019-08-19 | abandonado | No | Baja | alta | Obsoleto | 7 | — | no probado |
| [khanhha/crack_segmentation](https://github.com/khanhha/crack_segmentation) | U-Net de fisuras muy citada | Python | sin licencia | 2020-03-18 | abandonado | — | — | — | Sin licencia | 7 | — | no probado |
| [cuilimeng/CrackForest-dataset](https://github.com/cuilimeng/CrackForest-dataset) | Conjunto de datos de fisuras | — | «non-commercial research purposes only» (README) | 2017-05-10 | abandonado | — | — | — | **No comercial**: contamina modelos entrenados con él | 7 | — | solo lectura (README) |
| [lck1201/win_det_heatmaps](https://github.com/lck1201/win_det_heatmaps) | Detección de ventanas en fachadas | Python | MIT | 2023-09-15 | abandonado | No | Media: despiece de fachada | alta | Pesos en BaiduYun/Drive; datos de entrenamiento sin verificar | 6 | P3 | no probado |
| [DimitrisMantas/RoofSense](https://github.com/DimitrisMantas/RoofSense) | Segmentación multimodal de materiales de cubierta | Python | MIT | 2025-07-03 | lento | No | Media | alta | Entrenado con datos neerlandeses | 6 | P3 | no probado |
| [SarahwXU/HiSup](https://github.com/SarahwXU/HiSup) | Extracción de huellas de edificio poligonales | Python | MIT | 2024-10-11 | abandonado | No | Baja | alta | — | 6 | P3 | no probado |
| [chaofengc/IQA-PyTorch](https://github.com/chaofengc/IQA-PyTorch) | Métricas de calidad de imagen | Python | Mixta: `pyproject` declara PolyForm-Noncommercial | 2026-11-23 | activo | No | — | — | **No comercial** | 7 | — | no probado |
| [idealo/image-quality-assessment](https://github.com/idealo/image-quality-assessment) | NIMA: calidad estética/técnica | Python | Apache-2.0 | 2019-11-08 | abandonado | No | Baja | alta | Obsoleto | 7 | — | no probado |

### 3.8 Impresión 3D

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / Pages | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [elalish/manifold](https://github.com/elalish/manifold) (`manifold-3d`) | Booleanas robustas y garantía *manifold* en WASM | C++/TS | Apache-2.0 | 2026-12-02 | activo | WASM (2,7 MB descomprimido) | Alta: malla de ODM → sólido imprimible, corte de base | media | La malla de entrada debe ser cerrada; las de fotogrametría no lo son | 1 | P1 | solo lectura (árbol) |
| [littlesound/bekuto3d](https://github.com/littlesound/bekuto3d) (`three-3mf-exporter`) | Exportador 3MF para three con metadatos de Bambu Studio (extrusor por malla, `project_settings.config`) | TS | MIT | 2026-11-23 | activo | JS puro (35 kB + `jszip`, `fast-xml-parser`) | Alta: terreno/edificios multicolor para la P2S | baja | Perfil por defecto `Bambu PLA Basic @BBL A1`: hay que dar el de la P2S; usa `jszip`, no `fflate` | 1 | P1 | solo lectura |
| [Polar3D/threejs-exporter-pc](https://github.com/Polar3D/threejs-exporter-pc) | Variante con `paint_color` por triángulo (pintura MMU) | JS | MIT | 2026-11-04 | activo | JS puro (43 kB) | Media: color por vértice → multicolor | media | Su código dice replicar el algoritmo de BambuStudio (AGPL): procedencia a revisar | 6 | P2 | solo lectura |
| [whidrubeld/three-map-terrain](https://github.com/whidrubeld/three-map-terrain) | Terreno real + edificios OSM en three con base sólida y exportación STL/GLB | TS | MIT | 2026-11-27 | activo | JS puro; *peer* three ≥ 0.152 | Media: maqueta de contexto | media | Fuentes en teselas XYZ; swissALTI3D no viene de serie | 4 | P2 | solo lectura |
| [ChHarding/TouchTerrain_for_CAGEO](https://github.com/ChHarding/TouchTerrain_for_CAGEO) | DEM → STL por teselas, con base y escala | Python | GPL-3.0 (`LICENSE`; `setup.py` dice MIT) | 2026-04-08 | lento | No: servicio | Media | media | GPL; metadato incoherente | 3 | P3 | no probado |
| [ThatcherC/Terrain2STL](https://github.com/ThatcherC/Terrain2STL) | Servicio web HGT → STL | C/JS | sin fichero LICENSE (`package.json`: ISC) | 2026-10-03 | activo | Servidor | Baja | — | Licencia ambigua; datos SRTM de 30–90 m | 6 | P3 | no probado |
| [fgebhart/mapa](https://github.com/fgebhart/mapa) | GeoTIFF/área → STL | Python | MIT | 2024-10-27 | abandonado | No | Baja | media | — | 6 | P3 | no probado |
| [StrandedKitty/streets-gl](https://github.com/StrandedKitty/streets-gl) | Ciudad 3D OSM con *renderer* WebGL2 propio → generación de tejados desde etiquetas OSM | TS | MIT | 2025-08-21 | lento | Sí, pero app completa | Baja | alta | No exporta STL; *renderer* propio | 6 | P3 | solo lectura (README) |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | Simplificación y optimización de mallas, con build WASM | C++/JS | MIT | 2026-12-02 | activo | WASM (306 kB) | Alta: aligerar la malla de ODM | baja | La simplificación puede abrir huecos | 1 | P1 | no probado |
| [donmccurdy/glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | Procesado de glTF (soldar, simplificar, comprimir) | TS | MIT | 2026-10-16 | activo | JS puro | Media | media | — | 1 | P2 | no probado |
| [3MFConsortium/lib3mf](https://github.com/3MFConsortium/lib3mf) | Implementación de referencia de 3MF | C++ | BSD-2-Clause | 2026-03-02 | lento | No (nativo) | Baja | alta | — | 6 | P3 | no probado |
| [mikedh/trimesh](https://github.com/mikedh/trimesh) | Mallas en Python (reparar, estanqueidad, volumen) | Python | MIT | 2026-11-21 | activo | No: servicio | Media | media | — | 3 | P2 | no probado |
| [cnr-isti-vclab/PyMeshLab](https://github.com/cnr-isti-vclab/PyMeshLab) | Filtros de MeshLab (Poisson, cierre de huecos) | C++/Python | GPL-3.0 | 2026-02-03 | lento | No | Media | media | GPL: solo servicio aparte | 3 | P3 | no probado |
| [jscad/OpenJSCAD.org](https://github.com/jscad/OpenJSCAD.org) | CAD paramétrico en JS → peanas, rótulos, marcos | JS | MIT | 2026-11-29 | activo | JS puro | Baja | media | Manifold cubre casi lo mismo | 6 | P3 | no probado |
| [bambulab/BambuStudio](https://github.com/bambulab/BambuStudio) | *Slicer*; fuente de las convenciones 3MF de Bambu | C++ | AGPL-3.0 | 2026-12-03 | activo | — | — | — | AGPL: solo leer el formato, no copiar código | 6 | P2 | no probado |
| [SoftFever/OrcaSlicer](https://github.com/SoftFever/OrcaSlicer) | *Slicer* derivado; lee el 3MF de Bambu | C++ | AGPL-3.0 | 2026-12-03 | activo | — | — | — | AGPL | 6 | P3 | no probado |
| [skarkkai/touch-mapper](https://github.com/skarkkai/touch-mapper) | Mapas táctiles OSM imprimibles | Java/JS | AGPL-3.0 | 2026-10-04 | activo | — | — | — | AGPL | 7 | — | no probado |
| [tunelko/gridfinity-BambuLab-3D](https://github.com/tunelko/gridfinity-BambuLab-3D) | Generador con exportación 3MF para Bambu | TS | sin licencia | 2026-11-16 | activo | Sí | — | — | Sin licencia | 7 | — | no probado |

**Convenciones 3MF de Bambu/Orca** (extraídas del código de `three-3mf-exporter`, no de documentación oficial): el paquete lleva `3D/3dmodel.model` más `Metadata/model_settings.config` (un `<metadata key="extruder" value="N"/>` por objeto o parte, numerado desde 1) y `Metadata/project_settings.config` (JSON con `filament_colour`, `filament_settings_id`, `filament_diameter`…). El multicolor por triángulo se expresa con el atributo `paint_color` (cadena hexadecimal).

### 3.9 Componentes de UI/UX (React 18)

Compatibilidad con React 18 leída de `peerDependencies` en npm.

| Repo | Qué es → qué reutilizar | Leng. | Licencia | Últ. commit | Estado | Navegador / React 18 | Mini 4 Pro | Dif. | Riesgos | Cl. | Prio | Pruebas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [mathuo/dockview](https://github.com/mathuo/dockview) | Paneles acoplables, pestañas, ventanas flotantes | TS | MIT (paquetes `dockview*`; el monorepo avisa de que no todos comparten licencia) | 2026-11-29 | activo | Sí | — | media | Comprobar el `LICENCE.md` del paquete instalado | 1 | P2 | solo lectura (LICENCE) |
| [caplin/FlexLayout](https://github.com/caplin/FlexLayout) | *Layout* acoplable | TS | MIT | 2026-11-16 | activo | Sí (^18 o ^19) | — | media | Alternativa a dockview | 6 | P3 | no probado |
| [bvaughn/react-resizable-panels](https://github.com/bvaughn/react-resizable-panels) | Paneles redimensionables | TS | MIT | 2026-11-29 | activo | Sí (^18 o ^19) | — | baja | — | 1 | P1 | no probado |
| [johnwalley/allotment](https://github.com/johnwalley/allotment) | *Split panes* estilo VS Code | TS | MIT | 2026-10-13 | activo | Sí | — | baja | Alternativa a la anterior | 6 | P3 | no probado |
| [ticlo/rc-dock](https://github.com/ticlo/rc-dock) | *Layout* acoplable | TS | Apache-2.0 | 2026-12-02 | activo | Sí (≥ 18) | — | media | Arrastra componentes `rc-*` | 6 | P3 | no probado |
| [golden-layout/golden-layout](https://github.com/golden-layout/golden-layout) | *Layout* acoplable sin React | TS | MIT | 2026-01-25 | lento | Sin *bindings* React oficiales | — | alta | npm 2.6.0 de 2022 | 7 | — | no probado |
| [dip/cmdk](https://github.com/dip/cmdk) (antes `pacocoursey/cmdk`) | Paleta de comandos | TS | MIT | 2025-10-28 | lento | Sí (^18 o ^19) | — | baja | Depende de Radix | 1 | P2 | no probado |
| [timc1/kbar](https://github.com/timc1/kbar) | Paleta de comandos con atajos | TS | MIT | 2026-08-10 | activo | Sí | — | baja | Más pesado (598 kB) | 6 | P3 | no probado |
| [nerdyman/react-compare-slider](https://github.com/nerdyman/react-compare-slider) | Deslizador antes/después para cualquier componente | TS | MIT | 2026-03-20 | lento | Sí (≥ 16.8), sin dependencias | Alta: comparar ortos de dos fechas | baja | — | 1 | P1 | no probado |
| [sneas/img-comparison-slider](https://github.com/sneas/img-comparison-slider) | *Web component* de comparación | TS | MIT | 2026-08-20 | activo | Sí | Alta | baja | Alternativa | 6 | P3 | no probado |
| [visjs/vis-timeline](https://github.com/visjs/vis-timeline) | Línea de tiempo interactiva | JS | Apache-2.0 o MIT | 2026-12-03 | activo | Sí, sin React; muchas *peer deps* (moment…) | Media: cronología de vuelos | media | Peso | 6 | P3 | no probado |
| [lucide-icons/lucide](https://github.com/lucide-icons/lucide) | Iconos | TS | ISC | 2026-12-03 | activo | Sí | — | baja | Importar por icono | 1 | P1 | no probado |
| [tabler/tabler-icons](https://github.com/tabler/tabler-icons) | Iconos | JS | MIT | 2026-12-01 | activo | Sí | — | baja | Elegir un solo juego | 6 | P3 | no probado |
| [phosphor-icons/react](https://github.com/phosphor-icons/react) | Iconos | TS | MIT | 2026-01-06 | lento | Sí | — | baja | — | 6 | P3 | no probado |
| [jamiebuilds/tinykeys](https://github.com/jamiebuilds/tinykeys) | Atajos de teclado diminutos | TS | MIT | 2026-09-25 | activo | Sí, sin React | — | baja | — | 1 | P2 | no probado |
| [JohannesKlauss/react-hotkeys-hook](https://github.com/JohannesKlauss/react-hotkeys-hook) | *Hook* de atajos | TS | MIT | 2026-11-30 | activo | Sí | — | baja | Alternativa | 6 | P3 | no probado |
| [pmndrs/zustand](https://github.com/pmndrs/zustand) | Estado global mínimo | TS | MIT | 2026-12-03 | activo | Sí | — | baja | — | 1 | P2 | no probado |
| [charkour/zundo](https://github.com/charkour/zundo) | Deshacer/rehacer para zustand | TS | MIT | 2025-04-29 | lento | Sí (*peer* zustand ^4.3 o ^5) | — | baja | Exige zustand | 1 | P2 | no probado |
| [immerjs/immer](https://github.com/immerjs/immer) | Inmutabilidad y *patches* para historial | TS | MIT | 2026-11-29 | activo | Sí | — | baja | — | 1 | P2 | no probado |
| [TanStack/virtual](https://github.com/TanStack/virtual) | Virtualización de listas y rejillas | TS | MIT | 2026-11-30 | activo | Sí (64 kB) | Alta: galerías de cientos de fotos | baja | — | 1 | P1 | no probado |
| [petyosi/react-virtuoso](https://github.com/petyosi/react-virtuoso) | Listas/rejillas virtualizadas | TS | MIT (npm; sin LICENSE en la raíz) | 2026-11-27 | activo | Sí | Alta | baja | Alternativa | 6 | P3 | no probado |
| [igordanchenko/react-photo-album](https://github.com/igordanchenko/react-photo-album) | Galería justificada | TS | MIT | 2026-11-30 | activo | Sí (^18 o ^19) | Media | baja | — | 1 | P2 | no probado |
| [igordanchenko/yet-another-react-lightbox](https://github.com/igordanchenko/yet-another-react-lightbox) | *Lightbox* con zoom | TS | MIT | 2026-11-30 | activo | Sí | Media | baja | — | 1 | P2 | no probado |
| [jakearchibald/idb](https://github.com/jakearchibald/idb) | IndexedDB con promesas | TS | ISC | 2026-10-06 | activo | Sí (81 kB) | Media: persistir proyectos y fotos offline | baja | — | 1 | P1 | no probado |
| [dexie/Dexie.js](https://github.com/dexie/Dexie.js) | IndexedDB con consultas y esquemas | TS | Apache-2.0 | 2026-11-28 | activo | Sí | Media | baja | Más pesado que `idb` | 6 | P2 | no probado |
| [i18next/react-i18next](https://github.com/i18next/react-i18next) | Internacionalización | JS | MIT | 2026-11-30 | activo | Sí (≥ 18) | — | baja | — | 1 | P2 | no probado |
| [lingui/js-lingui](https://github.com/lingui/js-lingui) | Internacionalización con extracción | TS | MIT | 2026-11-19 | activo | Sí | — | media | Alternativa | 6 | P3 | no probado |
| [tldraw/tldraw](https://github.com/tldraw/tldraw) | Lienzo de anotación | TS | Licencia tldraw (propia) | 2026-12-02 | activo | Sí | — | — | Licencia propia con condiciones comerciales | 7 | — | solo lectura (LICENSE) |
| [annotorious/annotorious](https://github.com/annotorious/annotorious) | Anotación de imágenes | TS | BSD-3-Clause | 2026-11-18 | activo | Sí | Media: marcar daños sobre fotos | media | — | 1 | P2 | no probado |

## 4. Notas de lectura de código

Ninguno de estos proyectos se ejecutó.

**fcsonline/droneroute — generador WPML** ([`wpml.ts`](https://github.com/fcsonline/droneroute/blob/main/packages/backend/src/lib/wpml.ts), [`kmzGenerator.ts`](https://github.com/fcsonline/droneroute/blob/main/packages/backend/src/services/kmzGenerator.ts), [`types.ts`](https://github.com/fcsonline/droneroute/blob/main/packages/shared/src/types.ts)). `wpml.ts` tiene 317 líneas y exporta `buildTemplateKml(mission)` y `buildWaylinesWpml(mission)`: plantillas de cadena, sin dependencias. El KMZ es un zip con `template.kml`, `waylines.wpml` y una carpeta `res/` vacía, creado con `archiver` en Node; en navegador basta `fflate`. Cubre acciones `takePhoto`, `gimbalRotate`, `rotateYaw`, `hover`, `zoom`, `focus` y rumbo `towardPOI`. `types.ts` declara «DJI Mini 4 Pro» con `droneEnumValue: 100` y `payloadEnumValue: 100`. Hace lo que dice el README, pero es un planificador de waypoints sueltos: no calcula rejillas de fotogrametría ni solapes; eso hay que añadirlo.

**lvauvillier/dji-log-parser — bindings JS** ([`dji-log-parser-js/src/lib.rs`](https://github.com/lvauvillier/dji-log-parser/blob/master/dji-log-parser-js/src/lib.rs)). API: `new DJILog(bytes: Uint8Array)`, propiedades `version`, `isTruncated`, `details`, y métodos `keychainsRequest()`, `keychainsRequestWithCustomParams()` y obtención de *keychains* con API key. El README del paquete confirma un único módulo ES con el WASM en línea (805 kB descomprimido, sin dependencias). Limitación real: los registros versión 13 o posterior están cifrados con AES y el *keychain* se obtiene de la API de DJI con una API key de desarrollador; puede guardarse para uso offline.

**littlesound/bekuto3d — `three-3mf-exporter`** ([`src/index.ts`](https://github.com/littlesound/bekuto3d/blob/main/packages/three-3mf-exporter/src/index.ts), 703 líneas). `exportTo3MF(object, printConfig)` recorre las mallas, asigna un extrusor por material distinto y escribe `Metadata/model_settings.config` y `Metadata/project_settings.config`. Exporta además `computeFlushVolumesMatrix`. Depende de `jszip` y `fast-xml-parser`. El color es **por malla**, no por triángulo: para un terreno multicolor hay que separar la geometría en una malla por color. El perfil por defecto es de la A1. Tiene pruebas de compatibilidad de salida y de modelos grandes.

**Polar3D/threejs-exporter-pc** ([`mmu-segmentation.mjs`](https://github.com/Polar3D/threejs-exporter-pc/blob/main/mmu-segmentation.mjs)). Añade `paint_color` por triángulo subdividiendo hasta profundidad 4 y asignando extrusor por distancia RGB. Su comentario de cabecera afirma que «coincide exactamente» con `TriangleSelector::serialize` de BambuStudio, que es AGPL: antes de adoptarlo conviene aclarar si es reimplementación del formato o traducción del código.

**connormanning/copc.js** ([`src/`](https://github.com/connormanning/copc.js/tree/master/src)). `Copc.create(filename | getter)` devuelve cabecera LAS, VLR e info COPC; después se cargan páginas de jerarquía y nodos bajo demanda. El *getter* es una función `(begin, end) => Promise<Uint8Array>`, así que funciona sobre HTTP `Range` o sobre un `File` local. Incluye también lectores EPT y LAS. Depende de `laz-perf` (WASM) y `cross-fetch`. No trae *renderer*: hay que convertir cada nodo en un `THREE.Points` y gestionar el LOD.

**mapbox/delatin** ([`index.js`](https://github.com/mapbox/delatin/blob/master/index.js), 477 líneas). `new Delatin(alturas, ancho, alto)`, `tin.run(errorMax)`, y se leen `tin.coords` y `tin.triangles`. Port de *hmm* de Fogleman. Sin dependencias. El código no contiene tratamiento de `NaN`/*nodata*: hay que rellenarlos antes.

**dxfjs/writer** ([README](https://github.com/dxfjs/writer#readme)). `new Writer()`, `writer.document.modelSpace.addLine({start, end})`, `writer.stringify()`. El árbol tiene entidades de cotas (alineada, angular, radial, de arco), sombreados, `face`, `mtext`, bloques y tablas, con pruebas por entidad. La rama por defecto (`next`) es `3.0.0-alpha.14`; npm publica `2.10.1` como estable y su API puede diferir.

**geronimi73/next-sam** ([`app/SAM2.js`](https://github.com/geronimi73/next-sam/blob/main/app/SAM2.js)). Carga codificador y decodificador de SAM 2 *tiny* desde `huggingface.co/g-ronimo/sam2-tiny`, los guarda en OPFS y crea sesiones probando `webgpu` y luego `cpu` dentro de un *web worker*. Incluye el cuaderno de conversión a ONNX. Es Next.js, pero `SAM2.js` y `worker.js` son independientes del *framework*. El README reconoce fallos en iOS.

**whidrubeld/three-map-terrain** ([`src/export/model.ts`](https://github.com/whidrubeld/three-map-terrain/blob/master/src/export/model.ts)). `exportModel()` delega en `STLExporter`, `GLTFExporter` y `USDZExporter` de three; mantiene STL en Z arriba y unidades en metros. La parte valiosa es la «base de diorama» (bloque sólido bajo el terreno) y el encaje de edificios y carreteras sobre el relieve. Fuentes de elevación: AWS Terrain Tiles, Mapterhorn, Mapbox, MapTiler o una función `load` propia.

**MikeKovarik/exifr** ([README](https://github.com/MikeKovarik/exifr#readme)). Tres builds (full 73 kB, lite 45 kB, mini 29 kB sin gzip). XMP con *parser* propio sin dependencias, en JPEG, TIFF y PNG, no en HEIC. Opción para leer solo el segmento XMP. Sin commits desde 2021-08.

**rkaravia/swissgrid** ([README](https://github.com/rkaravia/swissgrid#readme)). `swissgrid.project([lon, lat])` y `unproject([E, N])` para LV95 y LV03, con variantes «exacta» y «rápida». Útil como prueba cruzada de la definición proj4 de EPSG:2056.

## 5. Paquetes npm verificados

Versión `latest` el 2026-12-03, de `registry.npmjs.org`.

| Paquete | Versión | Fecha | Licencia | Descomprimido |
|---|---|---|---|---|
| `exifr` | 7.1.3 | 2021-08-05 | MIT | 1,3 MB |
| `dji-log-parser-js` | 0.7.0 | 2026-11-30 | MIT | 0,8 MB |
| `d3-contour` | 4.0.3 | 2026-11-03 | ISC | 38 kB |
| `@tarikjabiri/dxf` | 2.10.1 | 2026-11-14 | MIT | 0,4 MB |
| `three-mesh-bvh` | 0.10.0 | 2026-11-24 | MIT | 2,6 MB |
| `three-bvh-csg` | 0.0.19 | 2026-11-24 | MIT | 1,4 MB |
| `manifold-3d` | 3.5.5 | 2026-11-13 | Apache-2.0 | 2,7 MB |
| `meshoptimizer` | 1.3.0 | 2026-09-25 | MIT | 0,3 MB |
| `three-3mf-exporter` | 45.2.1 | 2026-10-20 | MIT | 35 kB |
| `threejs-exporter-pc` | 1.1.0 | 2026-11-04 | MIT | 43 kB |
| `delatin` | 0.2.0 | 2019-10-04 | ISC | 24 kB |
| `delaunator` | 5.1.0 | 2026-03-23 | ISC | 65 kB |
| `copc` | 0.0.9 | 2026-08-10 | MIT | 76 kB |
| `laz-perf` | 0.0.7 | 2025-02-19 | Apache-2.0 | 1,2 MB |
| `potree-core` | 2.0.17 | 2026-10-26 | MIT | 0,3 MB |
| `geotiff` | 3.0.5 | 2026-03-11 | MIT | 3,7 MB |
| `georaster` | 1.6.0 | 2023-08-01 | Apache-2.0 | 7,0 MB |
| `pmtiles` | 4.5.0 | 2026-08-10 | BSD-3-Clause | 0,4 MB |
| `@tmcw/togeojson` | 7.1.4 | 2026-11-16 | BSD-2-Clause | 0,4 MB |
| `@mapbox/shp-write` | 0.4.3 | 2023-08-23 | BSD-2-Clause | 0,2 MB |
| `web-ifc` | 0.0.81 | 2026-11-23 | MPL-2.0 | 25 MB |
| `@sparkjsdev/spark` | 2.4.0 | 2026-10-20 | MIT | 17 MB |
| `onnxruntime-web` | 1.31.1 | 2026-10-26 | MIT | 147 MB |
| `@huggingface/transformers` | 4.3.2 | 2026-10-27 | Apache-2.0 | 9,8 MB |
| `jspdf` | 4.2.1 | 2026-03-17 | MIT | 29 MB |
| `svg2pdf.js` | 2.9.0 | 2026-10-29 | MIT | 2,4 MB |
| `react-resizable-panels` | 4.27.0 | 2026-11-28 | MIT | 2,9 MB |
| `dockview` | 8.11.0 | 2026-11-29 | MIT | 1,7 MB |
| `cmdk` | 1.1.1 | 2025-03-14 | MIT | 80 kB |
| `react-compare-slider` | 4.0.0 | 2026-03-20 | MIT | 0,2 MB |
| `@tanstack/react-virtual` | 3.14.31 | 2026-11-30 | MIT | 64 kB |
| `idb` | 8.0.4 | 2026-10-06 | ISC | 81 kB |
| `zundo` | 2.3.0 | 2024-11-17 | MIT | 60 kB |
| `tinykeys` | 4.0.1 | 2026-09-25 | MIT | 76 kB |
| `swissgrid` | 1.0.5 | 2020-08-30 | MIT | 0,1 MB |
| `marchingsquares` | 1.3.3 | 2019-04-28 | **AGPL-3.0** | 1,7 MB |
| `@mlightcad/libredwg-web` | 0.9.7 | 2026-12-01 | **GPL-3.0** | 9,3 MB |
| `occt-import-js` | 0.0.23 | 2024-12-03 | LGPL-2.1 | 11 MB |

## 6. Top 15 oportunidades (valor / esfuerzo)

Ordenadas de mayor a menor relación valor/esfuerzo para las necesidades reales: tejados, fachadas, movimiento de tierras, avance de obra, geodatos suizos, impresión 3D y Mini 4 Pro.

### 1. Metadatos de vuelo de cada foto — `exifr` (MIT, clase 1, dificultad baja)

Leer EXIF y XMP `drone-dji` de los JPEG al importarlos: posición, altitud relativa, cabeceo y guiñada del gimbal.

- `exifr.parse(file, {xmp: true, gps: true, tiff: true})` en un *worker*; guardar el resultado junto a la foto.
- Derivar GSD por foto (altitud, focal, tamaño de sensor), huella proyectada en el mapa y solape real entre fotos consecutivas con turf.
- Semáforo de calidad antes de enviar a NodeODM: solape insuficiente, fotos sin GPS, cabeceo inesperado.
- Riesgo: biblioteca sin mantenimiento desde 2021. Si falla con un firmware nuevo, el XMP es texto dentro del JPEG y se puede extraer con un *parser* propio de pocas líneas.

### 2. Exportar misiones KMZ para DJI Fly — adaptar `droneroute` + lógica de `YMapper` (MIT ambos, clase 4, dificultad media)

El Mini 4 Pro vuela waypoints desde DJI Fly, que no ofrece misiones de mapeo.

- Portar `buildTemplateKml` y `buildWaylinesWpml` de [`wpml.ts`](https://github.com/fcsonline/droneroute/blob/main/packages/backend/src/lib/wpml.ts) a `src/lib/`, conservando el aviso MIT, y comprimir con `fflate` (ya en el proyecto).
- Generar la rejilla en LV95 a partir del polígono de Geoman: separación entre pasadas y entre fotos desde GSD y solape (fórmulas descritas en el [README de drone-flightplan](https://github.com/hotosm/drone-flightplan#readme), sin copiar su código AGPL).
- Seguimiento de terreno: muestrear el servicio de altura de geo.admin (ya integrado) en cada waypoint.
- Añadir misiones de fachada (pasadas verticales con gimbal a 0°) y de órbita para tejados.
- Riesgos: el enum del Mini 4 Pro procede del código de droneroute y no está contrastado; la carga del KMZ en el RC 2 se describe en foros como sustitución manual de un fichero de misión existente. Probar en campo abierto antes de confiar en ello.

### 3. Curvas de nivel desde el DSM — `d3-contour` (ISC, clase 1, dificultad baja)

- Tomar la banda del DSM ya cargada con georaster, submuestrear a la resolución deseada y llamar a `contours().size([w, h]).thresholds(niveles)(valores)`.
- Transformar coordenadas de rejilla a LV95 con la geotransformación del ráster; simplificar con `turf.simplify`.
- Pintar en Leaflet y alimentar los puntos 4 y 7.
- Riesgo: el ruido de fotogrametría produce curvas dentadas; suavizar el DSM antes.

### 4. Entregables CAD y PDF — `@tarikjabiri/dxf`, `jsPDF`, `svg2pdf.js` (MIT, clase 1, dificultad baja)

- DXF en LV95 con capas separadas: curvas de nivel con elevación, perímetros medidos, perfiles, puntos acotados y, opcionalmente, el TIN como `3DFACE`.
- Informe PDF: ficha del vuelo, ortofoto recortada, tabla de mediciones (`jspdf-autotable`) y perfiles vectoriales con `svg2pdf.js`.
- Usar la versión estable 2.x de npm, no la rama alpha.
- Riesgo: comprobar la apertura en AutoCAD, ArchiCAD y Vectorworks; cada uno tolera el DXF de forma distinta.

### 5. Medición 3D sobre la malla — `three-mesh-bvh` (MIT, clase 1, dificultad baja)

- `computeBoundsTree()` sobre las geometrías cargadas (malla de ODM o teselas 3D) y sustituir el `raycast` para obtener *picking* fluido.
- Herramientas: distancia entre dos puntos, altura, pendiente de faldón (normal media de los triángulos tocados), superficie real de cubierta frente a superficie proyectada.
- Compatible con three 0.185 según `peerDependencies` (≥ 0.159).

### 6. Cubicación y TIN — `delatin` + código propio (ISC, clase 1, dificultad baja)

- Volumen de desmonte/terraplén por diferencia de rejillas entre dos DSM, o entre un DSM y un plano de referencia, dentro de un polígono. No necesita biblioteca: suma de celdas por área de píxel.
- `delatin` para convertir el DSM en una malla ligera de visualización, exportación y base de impresión.
- Mostrar siempre la incertidumbre: sin GCP el error vertical del Mini 4 Pro domina el resultado.

### 7. Maqueta imprimible para la Bambu P2S — `manifold-3d`, `meshoptimizer`, `three-3mf-exporter` (Apache-2.0 / MIT / MIT, clase 1, dificultad media)

- Terreno: DSM o swissALTI3D → `delatin` → añadir paredes y base plana → validar con `Manifold` y escalar (1:200, 1:500).
- Edificio u obra: simplificar la malla de ODM con `meshoptimizer`. Como no es cerrada, regenerarla como campo de alturas 2.5D o repararla en un servicio aparte con `trimesh`.
- Multicolor: una malla por color (terreno, edificio existente, obra nueva, vegetación) y `exportTo3MF` con el perfil de la P2S. Alternativa sin dependencias: `STLExporter` de three, un STL por color.
- Riesgos: sustituir el perfil por defecto de la A1; verificar la apertura en Bambu Studio; `threejs-exporter-pc` solo tras revisar su procedencia.

### 8. Comparador de avance de obra — `react-compare-slider` + `pixelmatch` (MIT / ISC, clase 1, dificultad baja)

- Deslizador antes/después entre dos ortofotos o dos mapas Leaflet sincronizados (el componente acepta cualquier nodo React).
- Mapa de diferencias de altura entre dos DSM (reutiliza el punto 6) con paleta divergente.
- `pixelmatch` para resaltar cambios visuales, a sabiendas de que las sombras generan falsos positivos.

### 9. Nube de puntos en el visor — `copc.js` + `laz-perf` (MIT / Apache-2.0, clase 1, dificultad media)

- Pedir a NodeODM la nube en COPC (opción de ODM a confirmar) o convertirla con `untwine` como CLI aparte.
- Cargar la jerarquía con `Copc.create(getter)` y pintar nodos como `THREE.Points` según distancia a cámara.
- Alternativa más rápida de integrar: `potree-core`, a cambio de un paso de conversión con PotreeConverter.

### 10. Alzados vectoriales de fachada — `three-edge-projection` (MIT, clase 1, dificultad media)

- Orientar la malla para que la fachada mire al eje de proyección, generar las aristas visibles y exportarlas a SVG y DXF (punto 4).
- Combinar con una ortoimagen de fachada renderizada con cámara ortográfica en three.
- Riesgo: las mallas de fotogrametría son ruidosas; hará falta simplificar y filtrar aristas por ángulo.

### 11. Persistencia offline y galería — `idb` + `@tanstack/react-virtual` (ISC / MIT, clase 1, dificultad baja)

- Guardar proyectos, mediciones y miniaturas en IndexedDB; los originales pesados, en OPFS.
- Rejilla virtualizada para cientos de fotos de 12–48 MP con miniaturas generadas mediante `createImageBitmap`.
- Añadir `react-resizable-panels`, `cmdk`, `tinykeys` y `lucide-react` según haga falta: todos pequeños y sin riesgo de licencia.

### 12. Mapas offline en obra — `pmtiles` (BSD-3-Clause, clase 1, dificultad media)

- Preparar un `.pmtiles` del entorno de la obra y guardarlo en Cache Storage u OPFS desde la PWA.
- En Leaflet, una `GridLayer` que lea teselas del archivo.
- Pendiente: revisar las condiciones de uso de swisstopo para copias offline de SWISSIMAGE antes de empaquetar sus teselas.

### 13. Segmentación asistida con un clic — SAM 2 *tiny* vía `onnxruntime-web` (Apache-2.0 / MIT, clase 4, dificultad media-alta)

- Adaptar [`SAM2.js` y `worker.js` de next-sam](https://github.com/geronimi73/next-sam/tree/main/app) (MIT): codificar el recorte visible de la ortofoto y decodificar la máscara por clic.
- Vectorizar la máscara a polígono LV95 (los contornos de `d3-contour` sirven) y pasarla a Geoman para edición. Usos: faldones, lucernarios, acopios, huecos de fachada.
- Alojar los pesos propios en lugar de depender de la cuenta de Hugging Face del autor; cargar bajo demanda.
- Riesgos: decenas de MB de modelo; sin WebGPU es lento; no funciona en iOS según el autor. No usar SAM 3 sin leer su licencia.

### 14. Servicio de análisis junto a NodeODM — `py4dgeo`, `Open3D`, `PDAL`, `roofer` (MIT / MIT / BSD-3 / GPL-3.0, clase 3, dificultad media-alta)

- Un contenedor Python con API mínima: corregistro ICP y distancias M3C2 entre dos fechas; RANSAC de planos de cubierta; `roofer` como CLI para LoD2 a partir de la nube y la huella.
- La app solo envía y recibe ficheros, así que GPL y AGPL no alcanzan al frontend.
- Mismo patrón para anonimizar caras antes de compartir fotos (modelo CenterFace de `deface`, MIT) o reparar mallas con `trimesh`.

### 15. Registro de vuelo — `dji-log-parser-js` (MIT, clase 1, dificultad media)

- Importar el `.txt` de DJI Fly: trayectoria real, alturas, batería y avisos, para el diario de obra y para comparar ruta planificada y ejecutada.
- Requiere una API key de DJI por usuario; guardar el *keychain* con el registro para reabrirlo offline.
- Pendiente: comprobar si la API de DJI admite llamadas desde el navegador (CORS). Si no, hará falta un *proxy* mínimo.

## 7. Trampas de licencia detectadas

| Proyecto | Trampa |
|---|---|
| `graphdeco-inria/gaussian-splatting`, `hbb1/2d-gaussian-splatting`, `Anttwo/SuGaR` | Licencia Inria/MPII: solo investigación y evaluación, no uso comercial |
| `DepthAnything/Depth-Anything-V2` | Código Apache-2.0, pero los modelos Base/Large/Giant son CC-BY-NC-4.0; solo Small es libre |
| `facebookresearch/sam3` | `LICENSE` es la «SAM License» propia aunque `pyproject.toml` declara MIT |
| `facebookresearch/vggt`, `naver/dust3r`, `apple/ml-depth-pro` | Licencias propias o no comerciales |
| `ultralytics/ultralytics` y derivados (`yolo-face`) | AGPL/GPL, extensible a modelos entrenados |
| `chaofengc/IQA-PyTorch` | Declara PolyForm-Noncommercial |
| `cuilimeng/CrackForest-dataset` | Solo investigación no comercial; afecta a modelos entrenados con él |
| `xeokit/xeokit-sdk`, `RaumZeit/MarchingSquares.js` | AGPL en bibliotecas pensadas para el navegador |
| `mlightcad/libredwg-web`, `Raruto/leaflet-elevation` | GPL en paquetes npm de frontend |
| `hotosm/drone-flightplan`, `hotosm/drone-tm`, `pierotofy/OpenSplat`, `OpenDroneMap/obj2tiles`, `uav4geo/OpenPointClass`, `arpanghosh8453/open-dronelog` | AGPL: usar como proceso aparte, no copiar código |
| `ChHarding/TouchTerrain_for_CAGEO` | `LICENSE` dice GPL-3.0 y `setup.py` dice MIT: prevalece la más restrictiva |
| `cityjson/cityjson-threejs-loader`, `JuanIrache/DJI_SRT_Parser` | `LICENSE` y `package.json` no coinciden (ambas permisivas) |
| `Polar3D/threejs-exporter-pc` | MIT, pero declara replicar un algoritmo de BambuStudio (AGPL) |
| `uav4geo/GCPEditorPro` | Fair Source 0.9, limitada a un usuario |
| `tldraw/tldraw` | Licencia propia |
| `mathuo/dockview` | El monorepo avisa de licencias distintas por paquete; `dockview`, `dockview-core` y `dockview-react` son MIT |
| `kovacsv/occt-import-js` | LGPL-2.1: cargar como módulo separado y sin modificar |
| `khanhha/crack_segmentation`, `lucasgelfond/webgpu-sam2`, `tunelko/gridfinity-BambuLab-3D`, `YarostheLaunchpadder/MissionPlanner-to-Litchi`, `ThatcherC/Terrain2STL` | Sin fichero de licencia |

## 8. Pendiente de verificar

- Estrellas, issues abiertas y estado «archived» de todos los repos.
- Valor de `droneEnumValue` del Mini 4 Pro y procedimiento de carga de KMZ en DJI Fly con RC 2.
- Si ODM/NodeODM entrega COPC directamente.
- CORS de la API de *keychains* de DJI.
- Compatibilidad real de cada dependencia propuesta con three 0.185 y con el build de Vite.
- Condiciones de swisstopo para almacenar teselas offline.
- Formato SRT del Mini 4 Pro frente a `DJI_SRT_Parser`.
- Licencia de los datos de entrenamiento de los modelos de fisuras y fachadas.
