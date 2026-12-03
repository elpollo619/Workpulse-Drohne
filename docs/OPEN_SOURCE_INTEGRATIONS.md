# Integraciones de código abierto — qué usamos de verdad

Catálogo completo de candidatos (219 repositorios): [GITHUB_RESEARCH.md](GITHUB_RESEARCH.md).
Licencias y avisos de lo que se distribuye: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## En uso

| Componente | Licencia | Para qué | Cómo se integra |
|---|---|---|---|
| React 18, Vite 6 | MIT | Interfaz y compilación | Dependencia |
| Leaflet + Geoman | BSD-2 / MIT | Mapa y dibujo | Dependencia |
| three.js, 3d-tiles-renderer | MIT / Apache-2.0 | Vistas 3D y edificios oficiales | Dependencia |
| Draco (decodificador) | Apache-2.0 | Mallas comprimidas | Binario en `public/draco/` |
| georaster, georaster-layer-for-leaflet | Apache-2.0 | Leer y pintar GeoTIFF | Dependencia (vigilar: sin mantenimiento desde 2023) |
| proj4js | MIT | LV95 ↔ WGS84 | Dependencia |
| Turf (boolean-point-in-polygon, helpers) | MIT | Punto en polígono | Dependencia |
| fflate | MIT | Crear el KMZ | Dependencia |
| OpenDroneMap / NodeODM | AGPL-3.0 | Fotogrametría | **Servicio aparte** en el ordenador del usuario; no se enlaza ni se distribuye con la app |

## Decisiones de la v0.2: reutilizar frente a escribir

| Necesidad | Candidato de GitHub | Decisión | Motivo |
|---|---|---|---|
| Curvas de nivel | `d3-contour` (ISC) | Implementación propia (120 líneas, «marching squares») | Necesitábamos líneas cosidas por arista exacta y cotas por curva para el DXF; con pruebas analíticas. `marchingsquares` es AGPL: descartado |
| Maqueta STL | `manifold-3d` (Apache-2.0), TouchTerrain (GPL) | Implementación propia | Un sólido de rejilla regular es cerrado por construcción; la prueba verifica la topología. `manifold-3d` queda para cuando haya que unir edificios y recortar por parcela |
| Formato de misión de DJI Fly | FlyPath (**GPL-3.0**), dronemap y open-flight-planner (MIT) | Reimplementado a partir de la especificación del formato | No se copió código GPL. El formato de archivo no es código. Fuentes en [DJI_WPML_NATIVE.md](DJI_WPML_NATIVE.md) |
| Metadatos EXIF/XMP | `exifr` (MIT, sin commits desde 2021) | Se amplió el lector propio | Solo hacen falta 8 etiquetas |
| Paleta de comandos | `cmdk`, `kbar` (MIT) | Componente propio (60 líneas) | Evita una dependencia para una lista filtrada |
| Paneles acoplables | `dockview`, `react-resizable-panels` (MIT) | Aplazado | Primero la navegación por espacios de trabajo; ver ROADMAP |

## Siguiente tanda recomendada (del Top 15 de la investigación)

| Prioridad | Componente | Licencia | Función que habilita |
|---|---|---|---|
| P1 | `idb` | ISC | Proyectos y rásters en IndexedDB (fin del límite de 5 MB) |
| P1 | `react-compare-slider` | MIT | Comparar dos fechas con deslizador |
| P1 | `three-mesh-bvh` | MIT | Medir sobre la malla 3D texturizada |
| P2 | `copc.js` + `laz-perf` | MIT / Apache-2.0 | Visor de nube de puntos |
| P2 | `manifold-3d` + `three-3mf-exporter` | Apache-2.0 / MIT | Maqueta con edificios separados y 3MF multicolor |
| P2 | `jsPDF` + `svg2pdf.js` | MIT | PDF vectorial sin pasar por la impresión del navegador |
| P2 | `pmtiles` | BSD-3 | Mapas sin conexión (respetando la licencia de cada fuente) |
| P3 | SAM 2 *tiny* sobre `onnxruntime-web` | Apache-2.0 / MIT | Selección asistida de tejados y huecos |
| P3 | `dji-log-parser-js` | MIT | Leer registros de vuelo nativos (los v13+ exigen una clave de API de DJI) |

## Trampas de licencia (no usar en el frontend)

- **No comercial:** `graphdeco-inria/gaussian-splatting`, Depth Anything V2 (Base/Large/Giant), DUSt3R.
- **AGPL/GPL:** `xeokit-sdk`, `marchingsquares`, `libredwg-web`, `leaflet-elevation`, Ultralytics YOLO, FlyPath, TouchTerrain.
- **Sin licencia:** `Terrain2STL`, `webgpu-sam2`, `khanhha/crack_segmentation`.
- **Licencia propia:** SAM 3, VGGT, Apple Depth Pro.
