# Análisis de competidores y herramientas profesionales (2026)

> Documento de investigación para **Workpulse Drohne** (PWA de levantamiento con dron, 100 % navegador).
> Usuario objetivo: arquitecto / jefe de obra / profesional de cubiertas e impermeabilización en Suiza,
> con un único dron: **DJI Mini 4 Pro + mando DJI RC 2**.

## 1. Método, fecha y advertencias

- **Fecha de consulta:** 2026-12-03. Todos los precios y compatibilidades son "a fecha de consulta".
- **Método:** búsqueda web y lectura de páginas oficiales (centros de ayuda, páginas de precios, notas de versión).
  Cuando la página oficial no se pudo abrir (bloqueo 403, redirección, contenido dinámico) se usó una fuente
  secundaria y se marca como tal.
- **Etiquetas de estado** (se usan sobre todo para "¿funciona con Mini 4 Pro?"):
  - ✅ **confirmado oficial**: lo dice una página del propio fabricante consultada hoy. En los centros de ayuda de
    DroneDeploy y Dronelink la apertura directa dio error 403, así que su contenido se leyó a través del extracto
    del buscador; el dato es del fabricante, pero conviene releer la página antes de decidir una compra.
  - 🟡 **reportado**: lo dice un foro, un directorio, un medio o un resumen de búsqueda; no lo vi en la página oficial.
  - ❓ **sin verificar**: no se encontró información fiable; procede de conocimiento general o es una suposición razonable.
  - ❌ **no**: el fabricante dice que no, o el producto no vuela/controla drones de consumo.
- **Advertencias:**
  - Los precios cambian a menudo (Pix4D subió precios el 2026-01-05; Matterport y SkyeBrowse cambiaron de modelo en otoño de 2026). Antes de comprar, comprobar siempre la página oficial.
  - "Compatible con Mini 4 Pro" tiene **dos significados distintos**: (a) la app *vuela* el dron, y (b) el software *procesa* sus fotos. Casi todo software de fotogrametría procesa JPG/DNG de cualquier dron (b); lo difícil es (a).
  - Las descripciones de funciones que no llevan enlace en la misma fila proceden de conocimiento general del producto y **no se re-verificaron hoy**; tratarlas como ❓.
  - No se ha copiado texto ni diseño propietario: las ideas están descritas con palabras propias.

### 1.1 Hallazgo clave: el mando RC 2 es el cuello de botella

| Hecho | Estado | Fuente |
|---|---|---|
| El SDK móvil de DJI (MSDK V5) admite el Mini 4 Pro desde la v5.13.0 (2025-03-17), **emparejado con el mando RC-N2**; el RC-N3 se añadió en la v5.17.0 (2025-11-04). Última versión vista: 5.21.0 (2026-12-01). El **DJI RC 2 no aparece** en la lista. | ✅ | https://developer.dji.com/doc/mobile-sdk-tutorial/en |
| El RC 2 (pantalla integrada) no permite instalar apps de terceros y no tiene soporte MSDK. | ✅ (DroneDeploy, Dronelink) | https://help.dronedeploy.com/hc/en-us/articles/33534052002583 · https://support.dronelink.com/hc/en-us/articles/39718021407379-Mini-4-Pro-Support-Overview |
| Con RC 2 la única vía automática es la **misión de waypoints de DJI Fly**; importar un KMZ externo se hace sustituyendo un archivo en `Android/data/dji.go.v5/files/waypoint/`. No es una función oficial de DJI y una actualización de DJI Fly puede romperla. | 🟡 | https://support.dronelink.com/hc/en-us/articles/4410621290387 · https://forum.flylitchi.com/t/guide-how-to-use-litchi-hub-with-dji-fly/24332 |

**Consecuencia para Workpulse Drohne:** el flujo actual (exportar WPML/KMZ y copiarlo al RC 2) es la *única* forma
de vuelo automático con el equipo del usuario, y es la misma que usan Litchi Hub y Dronelink para mandos sin SDK.
Nota: `docs/ARQUITECTURA.md` afirma que el Mini 4 Pro "no admite software de terceros"; eso ya solo es cierto
para el **RC 2**. Con un RC-N2/RC-N3 (aprox. 100–150 CHF de segunda mano, ❓) y un móvil Android sí se pueden usar
Litchi Pilot, Dronelink, DroneDeploy Flight y UgCS.

---

## 2. Tablas por categoría

### 2.1 Planificación y ejecución de vuelo

| Herramienta | Qué es | Precio (2026-12-03) | Mini 4 Pro | Ideas destacadas | Alternativa libre |
|---|---|---|---|---|---|
| **DJI Fly** (waypoints nativos) | App oficial del Mini 4 Pro; misiones de waypoints manuales en el mando | Gratis | ✅ con RC 2 y RC-N2 | Es el "motor" que ejecuta nuestros KMZ. Intervalo mínimo de foto automática de 2 s (🟡 guía de Hammer) → limita la velocidad para un solape dado | — |
| **Litchi Pilot** (beta) | App de waypoints sobre MSDK V5 | Precio no publicado (beta; ❓ si es de pago). Litchi clásico: 24,99 USD (🟡) | ✅ dron en la lista oficial; mando **RC-N2/N3 + Android** (🟡 foro); **RC 2 ❌** | Litchi Hub (web) planifica y exporta KMZ para DJI Fly en drones sin SDK; curvas suaves, POI, vista previa 3D | Workpulse (KMZ) · QGroundControl (no DJI) |
| **Dronelink** | Planificador web + app; mapas, fachadas, órbitas, 3D | Precio oficial no legible hoy (página dinámica). Directorios: Starter 18–24 USD/mes (🟡) | ✅ con **RC-N2/RC-N3 + Android** (APK desde su web, no Play Store); **RC 2: solo exportación KMZ "onboard"**; iOS ❌ | Componentes reutilizables de misión; vista previa 3D con estimación de fotos/tiempo; conversión de cualquier plan a KMZ de DJI | Workpulse (KMZ) |
| **DroneDeploy Flight** | App de captura de la plataforma DroneDeploy | Incluida en el plan (ver 2.2) | ✅ app Android independiente con **RC-N2/RC-N3**; **RC 2 ❌**; iOS ❌. Planes: mapa, fachada, corredor, foto, vídeo, órbita | Live Map; reanudar misión tras cambio de batería; plan de fachada vertical | Workpulse + WebODM |
| **UgCS** (SPH Engineering) | Estación de tierra de escritorio; fotogrametría, corredor, seguimiento de terreno, fachada | "Desde 59 USD/mes" (🟡 tienda oficial, nivel no identificado) | ✅ vía UgCS Companion ≥ 1.10 (UgCS 5.14) o vía Litchi; **solo RC-N2**, RC 2 ❌ | Seguimiento de terreno con DEM propio; importación de KML/edificios 3D; escaneo vertical de fachadas | Workpulse (terrain follow con swissALTI3D) |
| **SkyeBrowse** | Videogrametría: vídeo → modelo 3D en minutos | Por modelo desde sept. 2026; Commercial desde 24,99 USD/modelo (🟡), Pro 49,99 USD/modelo (🟡) | 🟡 la página oficial de drones lo lista como "Fully Supported" pero no indica mando; subida de vídeo de cualquier dron ✅ | Modelo desde vídeo (sin plan de fotos); "Roof Damage Analysis" con facetas y aristas (nov. 2026) | ODM acepta vídeo (extrae fotogramas) |
| **Map Pilot Pro / Maps Made Easy** | App iOS de mapeo + procesado en la nube por puntos | App gratis; procesado gratis hasta 325 imágenes de 12 MP (🟡); puntos/suscripción: precio no verificado | 🟡 "Export Only" (genera archivo de misión, no vuela) | Seguimiento de terreno, misiones multibatería, exportación a DJI | Workpulse + WebODM |
| **Hammer Missions** | Misiones de inspección (fachada, cubierta, torre) + plataforma de datos | Desde ~79 USD/mes (🟡 directorio) | ❓ no hay lista oficial; su guía de fachadas con Mini 4 Pro usa **DJI Fly manual** | Plantillas por tipo de activo; guía de inspección manual de fachada con checklist de seguridad | Workpulse (órbita de fachada) |
| **PIX4Dcapture Pro** | Planificador de Pix4D | Producto "legacy" | ❌ Pix4D indicó que no lo soporta; la app figura como legacy | (histórico) doble rejilla, misión circular | — |
| **DJI Pilot 2** | App de la gama Enterprise | Gratis con dron Enterprise | ❌ (solo Enterprise; ❓ no re-verificado hoy) | Importa KMZ/WPML directamente; "Smart Oblique"; terrain follow con DSM | — |
| **DJI FlightHub 2** | Gestión de flota y misiones en la nube | Precio no verificado | ❌ FAQ oficial lista solo Enterprise/Dock | Planificación de rutas sobre modelo 3D; anotaciones compartidas en mapa en vivo | — |
| **ArcGIS Flight** (sucesor de Site Scan Flight LE, retirada 2025-07-01) | App de vuelo de Esri | Con licencia ArcGIS | ❓ | Integración directa con SIG corporativo | QGIS + Workpulse |
| **Dronedesk / Aloft / AirHub** | Gestión de operaciones: planificación, riesgos, flota, logbook | Dronedesk: precio en su web (no verificado hoy) | No vuelan el dron; logbook independiente del modelo | Evaluación de riesgos por misión, checklist, registro de baterías y mantenimiento, datos de espacio aéreo | Logbook de Workpulse |

Fuentes: https://developer.dji.com/doc/mobile-sdk-tutorial/en · https://forum.flylitchi.com/t/supported-drone-and-remote-controller-models/27 · https://support.dronelink.com/hc/en-us/articles/39718021407379-Mini-4-Pro-Support-Overview · https://help.dronedeploy.com/hc/en-us/articles/33534052002583 · https://help.dronedeploy.com/hc/en-us/articles/11017358350487 · https://manuals-ugcs.sphengineering.com/docs/using-dji-mini-with-ugcs · https://www.sphengineering.com/news/ugcs-5-14-auto-l1-l2-calibrations-mini-4-pro-and-m400-support · https://shop.sphengineering.com/pages/ugcs-license-types-pricing · https://www.skyebrowse.com/supported-drones · https://dronelife.com/2026/09/17/skyebrowse-3d-drone-mapping-pricing/ · https://apps.apple.com/ch/app/map-pilot-pro/id1546656014 · https://community.pix4d.com/t/dji-mini-4-pro-supported/28303 · https://support.pix4d.com/hc/pix4dcapture-pro-legacy-product · https://enterprise.dji.com/flighthub-2/faq · https://support.esri.com/en-us/knowledge-base/deprecation-site-scan-flight-for-arcgis-limited-edition-000034234 · https://dronedesk.io/pricing

### 2.2 Fotogrametría y plataformas de datos de dron

| Herramienta | Qué es | Precio (2026-12-03) | Mini 4 Pro (procesado) | Ideas destacadas | Alternativa libre |
|---|---|---|---|---|---|
| **DroneDeploy** | Plataforma nube: captura aérea + 360 + análisis + informes | Flight & Analysis **4 188 USD/año** (1 usuario, 3 000 imágenes/mapa); Ag Lite 1 908 USD/año; Advanced y planes Aerial/Ground/Unified: precio no publicado | ✅ (tabla oficial de drones: vuelo y procesado) | Línea de tiempo por obra; cut/fill contra superficie de diseño; inspección de fachada vertical; GCP automáticos; Roof Report (PDF + DXF); Progress AI / Safety AI; superposición BIM y planos; integración Procore/Autodesk/Esri | WebODM + QGIS |
| **PIX4Dmatic** (absorbió PIX4Dsurvey el 2026-01-05) | Fotogrametría de escritorio de nueva generación + vectorización | Desde **125 USD/mes** (oficial). Desglose por planes Analyst/Standard/Pro: 229/399/499 USD/mes (🟡) | ✅ (tabla oficial de cámaras) | Informe de calidad con checkpoints; vectorización asistida de aristas sobre nube; fusión con escaneo móvil (PIX4Dcatch) | ODM/WebODM, COLMAP |
| **PIX4Dmapper** | Fotogrametría clásica | Desde **333 USD/mes** (oficial). Fin de venta anunciado 2027-01-01 (🟡) | ✅ | Ortoplano de fachada, editor de mosaico, rayCloud | ODM, MicMac |
| **PIX4Dcloud** | Procesado y visor en nube; línea de tiempo y comparación con diseño (Advanced) | Precio no publicado en la página oficial (se añade a un plan). Starter 129 USD/mes (🟡) | ✅ | Comparar levantamiento con plano/diseño superpuesto; compartir por enlace | WebODM |
| **PIX4Dcatch** | Escaneo 3D con iPhone/iPad (LiDAR + RTK) | Solo en kits con licencia anual (precio a consultar) | n/a (móvil) | Detalles a ras de suelo (zócalos, encuentros de impermeabilización) fusionados con el vuelo | Scaniverse / Polycam gratis (❓) |
| **DJI Terra** | Fotogrametría de escritorio de DJI (Windows, GPU NVIDIA) | Standard + Modify Flagship **2 780 USD/año** (tienda oficial). Standard 1 850 USD/año o 5 280 permanente; Flagship 3 700 / 10 580 (🟡). Prueba de 1 mes | ❓ fotos visibles de cualquier dron DJI deberían funcionar; el Mini 4 Pro no aparece nombrado | Reconstrucción muy rápida; licencias ligadas a cuenta + equipo; planificación de misión solo para drones Enterprise | ODM |
| **OpenDroneMap (ODM / NodeODM)** | Motor libre de fotogrametría | Gratis (AGPL-3.0); instalador de Windows de pago en opendronemap.org (🟡) | ✅ (cualquier JPG con EXIF/XMP) | Es nuestro motor. Split-merge, GCP, DSM/DTM, ortofoto, LAZ, malla texturizada | — |
| **WebODM** (desde 2026-04-06 proyecto independiente; usa **ODX / NodeODX**, bifurcaciones de ODM / NodeODM) | Interfaz web + API | Gratis (AGPL-3.0); instaladores oficiales gratuitos | ✅ | Ahora genera **Gaussian splats**; medición de volumen, perfiles, curvas, mapa de pendientes, interfaz de GCP, enlaces para compartir | — |
| **WebODM Lightning** | Procesado en la nube del equipo de WebODM | Starter **24 USD/mes**, Pro **35**, Business **99** (facturación anual); pago por mapa disponible; hasta 1 500 imágenes/mapa (3 000 en Business) | ✅ | Todos los planes incluyen GCP + checkpoints, splats, informes de calidad, máscaras de cielo, corrección de rolling shutter | NodeODM propio |
| **Agisoft Metashape** | Fotogrametría de escritorio, licencia perpetua | Standard **179 USD**, Professional **3 499 USD** (🟡 varios terceros coinciden; pago único) | ✅ | Standard se queda en malla texturizada; **Pro** añade georreferencia, GCP, ortomosaico, DEM, mediciones, scripts Python | ODM, COLMAP |
| **RealityScan 2.x** (antes RealityCapture, Epic) | Fotogrametría muy rápida | **Gratis** para personas y empresas con ingresos brutos < 1 M USD/año; por encima, suscripción por puesto (1 850 USD/puesto/año en 2024, ❓ vigente). El EULA permite a Epic usar los datos para entrenar salvo exclusión en ajustes (🟡) | ✅ | Alineación robusta de fachadas; máscaras con IA; exporta malla/ortofoto/nube | Meshroom, COLMAP |
| **COLMAP / GLOMAP** | SfM + MVS de investigación | Gratis (BSD) | ✅ | Base de casi todos los pipelines de splats | — |
| **Meshroom (AliceVision)** | Fotogrametría por nodos | Gratis (MPL-2.0) | ✅ | Pipeline visual editable | — |
| **Site Scan for ArcGIS** | Plataforma nube de Esri (sigue activa en 2026; anuncia capas de splats) | Precio no publicado | ❓ | Flota + procesado + publicación directa a ArcGIS | WebODM + QGIS |
| **Propeller Aero** | Plataforma de movimiento de tierras (AeroPoints, DirtMate) | Plataforma: precio no publicado (por obra/año). AeroPoints 10 uds: 8 000 USD (🟡 tienda) | ❓ orientado a drones RTK/PPK | Cut/fill contra diseño, seguimiento de acopios, secciones, informes de avance de tierras, GCP "inteligentes" que se autoposicionan | WebODM + QGIS + Workpulse volúmenes |
| **Polycam** | Captura 3D móvil + fotos de dron; incluye generador de informe de cubierta | Desde ~12 USD/mes (🟡) | ✅ (subida de fotos; ❓ límites) | Informe de cubierta desde modelo; planos de planta automáticos | Scaniverse (❓), WebODM |
| **Luma AI** | Captura NeRF/splat (hoy centrada en vídeo generativo) | Planes 30–300 USD/mes (🟡); estado de la captura 3D ❓ | ❓ | Splats compartibles por enlace | Brush, gsplat, Nerfstudio |
| **Postshot (Jawset)** | Entrenamiento local de Gaussian splats (Windows + NVIDIA) | Indie 17 €/mes anual (🟡; fuentes contradictorias sobre el nivel gratuito) | ✅ (fotos o vídeo) | Entrenamiento con vista previa en vivo | Brush, Nerfstudio/gsplat, WebODM (splats) |
| **Optelos** | Gestión de inspecciones visuales con IA | Precio no publicado | ❓ | Gemelo digital de inspección con hallazgos enlazados a posición | Workpulse informe de inspección |

Fuentes: https://dronedeploy.com/pricing · https://dronedeploy.com/product/supported-drones · https://pix4d.com/pricing · https://support.pix4d.com/hc/pix4dmatic-and-pix4dsurvey-unification · https://support.pix4d.com/hc/faq-pricing-increase-2026 · https://support.pix4d.com/hc/en-us/articles/6968200409501 · https://ent-store.dji.com/product/dji-terra-subscription · https://www.dji.com/en/dji-terra · https://github.com/WebODM/WebODM · https://github.com/WebODM/ODX · https://github.com/WebODM/NodeODX · https://webodm.net/pricing · https://www.agisoft.com/buy/online-store/ · https://www.realityscan.com/download · https://www.realityscan.com/news/realityscan-20-new-release-brings-powerful-new-features-to-a-rebranded-realitycapture · https://community.esri.com/cs/discussion/1691379/site-scan-q2-2026-faster-reality-mapping-at-scale · https://store.propelleraero.com · https://poly.cam/pricing · https://learn.poly.cam/hc/en-us/articles/48217070866452 · https://radiancefields.com/platforms/postshot

> **Aviso para nuestra arquitectura:** tras la separación WebODM / OpenDroneMap (abril 2026) existen dos líneas:
> `opendronemap/nodeodm` (ODM) y `webodm/nodeodx` (ODX). Según fuentes secundarias el código era idéntico en la
> fecha de la separación y la API de NodeODM se mantiene (🟡). Conviene probar Workpulse contra ambas imágenes.

### 2.3 SIG y visores 3D

| Herramienta | Qué es | Precio / licencia | Relación con Mini 4 Pro | Ideas destacadas | Alternativa libre |
|---|---|---|---|---|---|
| **QGIS 4.x** (4.0 publicada 2026-03-06, Qt6; 4.2 en julio 2026) | SIG de escritorio | Gratis (GPL) | Lee todo lo que exportamos (GeoTIFF, LAZ, GeoJSON, DXF) | Perfil de elevación, vista 3D, nubes de puntos COPC, procesamiento (curvas, pendiente, cuencas) | — |
| **ArcGIS** (Online / Pro / Reality / Drone2Map) | SIG comercial de Esri | Precio no verificado. Desde mayo 2026 la extensión de usuario "Reality Mapping" da acceso a Drone2Map y Reality for ArcGIS Pro; Reality Studio se licencia aparte | Procesa fotos de cualquier dron (❓) | Capas alojadas compartibles, paneles, escenas web | QGIS + MapLibre |
| **CesiumJS** | Globo 3D web (3D Tiles) | Gratis (Apache-2.0) | n/a | Soporte de **Gaussian splats** en 3D Tiles (`KHR_gaussian_splatting`, desde CesiumJS 1.139, marzo 2026, con LOD jerárquico) | — |
| **Cesium ion** | Teselado y alojamiento de 3D Tiles | Community gratis (uso no comercial); Commercial 149 USD/mes individual (🟡 lectura de la página) | n/a | Subir LAZ/OBJ y obtener teselas con streaming | py3dtiles, PDAL + entwine, 3d-tiles-tools |
| **MapLibre GL JS** | Mapas vectoriales web | Gratis (BSD-3) | n/a | Terreno 3D con raster-DEM, capas personalizadas WebGL | — |
| **Mapbox GL JS** | Igual, con servicios comerciales | Capa gratuita por cargas de mapa; precio no verificado hoy | n/a | Estilos, satélite global, Standard 3D | MapLibre + teselas swisstopo |
| **Google Earth Pro / Earth Studio** | Globo de escritorio / animación web | Gratis | Importa KML/KMZ, GeoTIFF | Imágenes históricas; animaciones de cámara para presentaciones | QGIS 3D, Cesium |
| **Potree** | Visor web de nubes de puntos masivas | Gratis (BSD-2) | n/a | Medición de distancia/área/altura/perfil sobre la nube; recorte; octree con streaming | — |
| **CloudCompare** | Edición y comparación de nubes/mallas | Gratis (GPL) | Lee LAZ/E57/PLY/OBJ | Distancia nube-nube y nube-malla (M3C2), ajuste de planos, secciones, conversión de formatos (LAZ → E57/XYZ para Archicad) | — |
| **Global Mapper (Pro)** | SIG todo-terreno con módulo de píxeles a puntos | Precio no verificado | Procesa fotos de dron (❓) | Cuencas y flujo de agua, líneas de rotura, volúmenes entre superficies, exportación a casi cualquier formato | QGIS + GDAL + PDAL |
| **OpenLayers** | Mapas web con fuerte soporte de proyecciones | Gratis (BSD-2) | n/a | Reproyección en cliente (EPSG:2056), WMTS/COG | — |
| **deck.gl** | Capas WebGL/WebGPU de alto rendimiento | Gratis (MIT) | n/a | PointCloudLayer, TerrainLayer, Tile3DLayer | — |

Fuentes: https://blog.qgis.org/2026/03/09/qgis-4-0-norrkoping-is-released/ · https://www.esri.com/arcgis-blog/products/arcgis-pro/imagery/expanding-access-to-reality-mapping-in-arcgis · https://cesium.com/blog/2026/04/27/3d-gaussian-splats-lod/ · https://cesium.com/learn/cesiumjs/ref-doc/GaussianSplat3DTileContent.html · https://cesium.com/platform/cesium-ion/pricing/ · https://maplibre.org · https://potree.github.io · https://www.cloudcompare.org · https://openlayers.org · https://deck.gl

### 2.4 AEC y documentación de obra

| Herramienta | Qué es | Precio (2026-12-03) | Relación con datos de dron | Ideas destacadas | Alternativa libre |
|---|---|---|---|---|---|
| **Archicad 29 / 30** | BIM de Graphisoft | Precio no verificado | Importa nube E57/XYZ, malla desde XYZ, DWG/DXF, IFC (ver sección 3) | Punto topográfico nativo; malla de terreno desde datos de topógrafo | BlenderBIM/Bonsai, FreeCAD |
| **Vectorworks 2026** (Architect / Landmark) | CAD/BIM | Precio no verificado | Importa LAS/LAZ/E57/PTS/XYZ/PLY, DXF/DWG, IFC, SHP, OBJ, imágenes georreferenciadas (ver sección 3) | Modelo de terreno desde loci 3D extraídos de nube; georreferencia por capa | QGIS + FreeCAD |
| **Revit** | BIM de Autodesk | Precio no verificado | Nubes vía ReCap (RCP/RCS); topografía desde CSV/DWG (❓) | Toposólidos; enlaces coordinados | Bonsai |
| **Civil 3D** | Ingeniería civil | Precio no verificado | Superficies TIN desde nube/DEM/LandXML (❓) | Volúmenes entre superficies, perfiles y secciones por alineación | QGIS + plugins |
| **Autodesk Construction Cloud** | Gestión documental y de incidencias | Precio no publicado | Integración con DroneDeploy | Incidencias sobre plano y modelo, RFI, formularios | OpenProject + BCF (❓) |
| **ReCap Pro** | Registro y limpieza de nubes | ~54 €/usuario/mes (🟡 Capterra, nov. 2025) | Convierte LAS/E57 a RCP para Revit/Civil 3D | Scan-to-mesh en nube con tokens | CloudCompare |
| **Trimble Connect** | CDE con visor BIM + nubes | Precio no verificado (existe nivel gratuito, ❓) | Sube IFC + nube y los superpone | Tareas (ToDo) ancladas al modelo, BCF | BIMcollab Zoom gratis (❓), xeokit |
| **Dalux** | Visor BIM móvil + Field + FM | Visor BIM gratuito (❓); resto no publicado | Superpone planos, modelo y fotos | BIM en móvil con localización en plano; captura de incidencias sin conexión | xeokit / That Open |
| **OpenSpace** | Captura 360 caminando + seguimiento de avance | Precio no publicado | Complementa al dron en interiores | Vista dividida entre fechas; comparación con BIM; seguimiento de avance por IA | Workpulse 360 (carpeta `360/`) |
| **HoloBuilder (FARO)** | Documentación 360 sobre plano | Precio no publicado | — | "Viaje en el tiempo" por punto de captura | Pannellum + plano |
| **Cupix** | Gemelo 3D desde vídeo 360 | Precio no publicado | — | Medición sobre 360; comparación con BIM | — |
| **Matterport** | Gemelos digitales de interiores | Planes Free / de pago por nº de espacios activos; fuentes contradictorias tras el cambio de octubre de 2026 (🟡) | — | Vista "casa de muñecas"; exportación E57/OBJ de pago | Polycam / RealityScan móvil |
| **Buildots** | Seguimiento de avance con IA frente a planning | Precio no publicado | — | % de avance por partida comparado con el programa | — |
| **PlanRadar** | Incidencias, actas y diario de obra | Basic **26 €**, Starter **89 €**, Pro **129 €** por usuario/mes con pago anual (29/99/149 € mensual); Enterprise a consultar | Se puede usar una ortofoto como "plano" | Ticket con foto/vídeo/voz sobre plano; plantillas de informe; exportación PDF/Excel; visor BIM; 360 | Workpulse informe de inspección |
| **Procore** | ERP de construcción | Precio no publicado (por volumen de obra) | Integración con DroneDeploy | Registro diario, punch list, fotos geolocalizadas | — |
| **Bentley iTwin Capture** (antes ContextCapture) | Modelado de realidad de gran escala | Precio no verificado | Procesa fotos de cualquier cámara (❓) | Mallas 3D teseladas; splats; detección de defectos con IA | ODM, RealityScan |
| **Leica Cyclone / FARO Scene / NavVis** | Software de escáner láser terrestre/móvil | Precio no publicado | Importan nubes de dron (LAS/E57) para fusionarlas | Registro nube-nube; inspección de planeidad de forjados y fachadas | CloudCompare |

Fuentes: https://help.graphisoft.com · https://app-help.vectorworks.net/2026/eng/ · https://www.planradar.com/pricing/ · https://www.planradar.com/report-templates/ · https://www.autodesk.com/products/recap/overview · https://matterport.com/plans · https://www.openspace.ai · https://www.holobuilder.com · https://www.cupix.com · https://buildots.com · https://www.dalux.com · https://connect.trimble.com · https://www.procore.com · https://www.bentley.com/software/itwin-capture/

### 2.5 Medición de cubiertas

| Herramienta | Qué es | Precio (2026-12-03) | Mini 4 Pro | Ideas destacadas | Alternativa libre |
|---|---|---|---|---|---|
| **Airteam Fusion Platform** (Berlín; muy usada en DACH) | Subes fotos de dron, en 24 h laborables recibes modelo 3D de cubierta/fachada clasificado por IA y revisado por personas | Base **62 €/mes** (3 créditos), Fast **146 €** (10), Pro **333 €** (30), Max **833 €** (90), con pago anual; +20 % aprox. con pago mensual; netos sin IVA. 1 crédito = 1 edificio hasta 1 000 m² (5 000 m² en Max). Kits de inicio con dron desde 1 950 € (🟡) | 🟡 su blog lo recomienda como dron de entrada (< 250 g) para edificios de hasta ~300 m²; no encontré lista oficial de compatibilidad ni mención al mando | Exporta en más de 15 formatos (DXF, IFC, PDF, CSV, GLB) e integra con PV*SOL, MF Dach, SEMA, Scaffmax, Eturnity; precisión declarada 1–3 cm en 40 m; módulos de planificación solar e "AI Inspection" (beta); red de pilotos por encargo | WebODM + informe de cubierta propio (idea n.º 1) |
| **EagleView** (EE. UU.) | Informes desde imagen aérea propia; producto de dron "Assess" | Informe residencial ~18–91 USD según tipo (🟡); Assess a consultar | n/a (no usa tu dron salvo Assess) | Estándar de facto del informe: diagrama de longitudes, de pendientes, de áreas, tabla de desperdicio | — |
| **Roofr** | Informe + CRM para techadores | Starter gratis con informes a 19 USD; plan Scale 299–349 USD/mes (🟡) | n/a (satélite) | Informe en 24 h; propuesta comercial generada desde la medición | — |
| **RoofSnap** | Croquis y medición | Pago por uso 13 USD/medición; suscripción ~105 USD/usuario/mes (🟡) | n/a | Dibujar sobre imagen y obtener presupuesto con lista de materiales | QGIS |
| **Hover** | Modelo 3D de vivienda desde fotos de móvil | 29–139 USD/proyecto (Starter); Pro 999 USD/año con 9–119 USD/proyecto (🟡) | n/a (móvil) | Medición de fachada con huecos; visualizador de materiales | — |
| **IMGING (Loveland Innovations)** | Vuelo automático + detección de daños + medición | Precio no verificado | ❓ | Detección de daños por IA con mapa de calor por faldón | — |
| **DroneDeploy Roof Report** | Informe bajo demanda sobre un mapa procesado | Históricamente 35 USD/informe (2018; ❓ actual) | ✅ (vía mapa) | PDF con informe de contratista + cuadrícula de medidas, y **DXF** | idea n.º 1 |
| **SkyeBrowse Roof Damage Analysis** (nov. 2026) | Informe desde un vuelo de vídeo | Pro 49,99 USD/modelo (🟡) | 🟡 | Cuadrados, área, pendiente principal, cada faldón, longitudes por tipo de arista y % de desperdicio sugerido | — |
| **Polycam Roof Report** | Informe desde modelo de dron/móvil | Incluido en planes de pago (❓) | ✅ (subida de fotos, ❓) | Aristas etiquetadas por tipo | — |
| **Scopito** | Gestión de inspecciones visuales | Precio no publicado | ❓ | Anotación de hallazgos con severidad e informes por activo | Workpulse informe de inspección |
| **"Dachaufmaß per Drohne" en DACH** (Airteam Roof-Inspector, Airclip, Wevolt/Wienerberger, servicios locales) | Servicio: un piloto vuela y entregan aufmaß | Ejemplo histórico Airteam: 1 €/m² hasta 1 000 m² (🟡 antiguo). No encontré tarifas en CHF de proveedores suizos | n/a | Entrega orientada al gremio: Spengler/techador/andamiaje/PV | — |

Fuentes: https://www.airteam.ai/en/pricing/subscriptions-compared · https://www.airteam.ai/en/blog/ratgeber-dachaufmass-drohnen-vermessung · https://www.airteam.ai/en/blog/the-best-drones-for-pv-planners-roofers-and-carpenters-2025 · https://www.airteam.ai/en/gewerk/roofer · https://www.eagleview.com · https://contractortoolstack.com/software/eagleview/ · https://roofr.com/pricing · https://hover.to/pricing · https://www.capterra.com/p/174071/RoofSnap/ · https://help.dronedeploy.com/hc/en-us/articles/1500004861021-Roof-Report · https://www.skyebrowse.com/roof-damage-analysis · https://www.wienerberger.de/content/dam/wienerberger/germany/marketing/documents-magazines/flyer/photovoltaic/Wevolt_Flyer_Drohnenservice_2026-02.pdf

### 2.6 Tecnología emergente

| Tema | Estado en 2026 | Herramientas | Viabilidad en navegador | Fuente |
|---|---|---|---|---|
| **3D Gaussian Splatting (3DGS)** | Ya es entregable estándar: WebODM, Pix4D (❓), DJI Terra (❓), Site Scan e iTwin lo ofrecen o anuncian; Khronos/OGC lo han llevado a glTF y 3D Tiles | Entrenar: Postshot, Brush (libre), Nerfstudio/gsplat, WebODM. Ver/editar: SuperSplat (PlayCanvas, libre), CesiumJS, visores three.js (Spark, GaussianSplats3D) | **Ver** sí (WebGL2/WebGPU). **Entrenar** no de forma práctica: requiere GPU dedicada; delegar en el servidor NodeODX | https://github.com/WebODM/WebODM · https://cesium.com/blog/2026/04/27/3d-gaussian-splats-lod/ · https://www.ogc.org/blog-article/ogc-khronos-and-geospatial-leaders-add-3d-gaussian-splats-to-the-gltf-asset-standard/ |
| **NeRF** | Desplazado por 3DGS en producto; sigue en investigación | Nerfstudio | Solo visualización de resultados convertidos | ❓ |
| **Anotación con SAM / SAM 2** | Segmentar por clic un faldón, una claraboya o una mancha es viable con modelos ligeros | MobileSAM / EfficientSAM / SAM 2 tiny en ONNX Runtime Web (WASM/WebGPU) | Sí; el codificador tarda segundos por imagen en portátil, el decodificador es instantáneo (❓ rendimiento en móvil) | ❓ (conocimiento general) |
| **Nubes de puntos en WebGPU / COPC** | COPC (LAZ optimizado para la nube) permite streaming por rangos HTTP sin servidor; QGIS y Potree lo leen | Potree, copc.js, loaders.gl, deck.gl | Sí: COPC + `laz-perf` WASM; millones de puntos en WebGL2 | ❓ |
| **BIM-SIG** | IFC 4.3 con georreferencia (`IfcMapConversion`); visores web de IFC maduros | web-ifc / That Open Engine, xeokit, Bonsai | Sí: `web-ifc` (WASM) lee y **escribe** IFC en el navegador | ❓ |
| **Detección de defectos con IA** | Add-ons de pago (DroneDeploy Safety/Progress AI, Airteam AI Inspection beta, iTwin, IMGING) | YOLO/segmentación exportados a ONNX | Inferencia sí; falta un modelo entrenado para patologías de cubierta (hay que crearlo o usar VLM externo) | https://dronedeploy.com/pricing · https://www.airteam.ai/en/pricing/subscriptions-compared |

---

## 3. Formatos que importan Archicad y Vectorworks

### 3.1 Archicad (verificado en la ayuda oficial de Archicad 28, 29 y 30)

| Tipo de dato | Formato aceptado | Comando | Notas | Estado |
|---|---|---|---|---|
| **Nube de puntos** | **`.e57`** y **`.xyz`** (nada más) | Archivo > Interoperabilidad > Importar nubes de puntos | E57 entra sin conversión. Para XYZ aparece un diálogo de conversión donde se asignan columnas **X, Y, Z, R, G, B**. Archicad convierte la nube en un objeto de biblioteca (archivo LCF). Se puede colocar en su origen propio o en el origen del proyecto. Las nubes **no salen en documentos publicados** | ✅ |
| LAS / LAZ / PLY / RCP | **No** se importan de forma nativa | — | Convertir antes con CloudCompare (LAZ → E57 o XYZ). Hay informes de E57 rechazados o en negro tras conversión; XYZ con color es la vía más segura | ✅ (ausencia en la ayuda) / 🟡 (problemas E57) |
| **Malla de terreno** | **`.xyz` o `.txt`** de topógrafo | Archivo > Interoperabilidad > Colocar malla desde datos de topógrafo | Tres valores numéricos por fila (x y z), opcionalmente un **ID numérico** delante. Separador coherente: punto y coma o espacio (coma o punto solo si no son el separador decimal). Las filas no numéricas se tratan como comentarios. Se indica la **unidad del topógrafo**, la colocación (clic o coordenadas del archivo) y la **cota del Cero de Proyecto sobre el nivel del mar** | ✅ |
| CAD 2D/3D | **DWG / DXF** | Abrir / Fusionar / XREF | Traductor DXF-DWG configurable | ✅ |
| BIM | **IFC** (.ifc, .ifcxml, .ifczip) | Abrir / Fusionar | | ✅ |
| Modelos 3D | **SKP**, **3DM** (Rhino), **STL** (entra como Forma/Morph), **FBX**, **KMZ**; 3DS solo con el complemento Goodies | Abrir / Fusionar | **OBJ no figura** en la lista oficial de formatos 3D → no contar con él | ✅ lista / ❓ OBJ |
| LandXML | No figura en la ayuda nativa | — | Un usuario del foro cita el complemento LAND4; sin verificar | 🟡 |
| Peso recomendado | Nubes de más de 2–4 GB dan problemas de rendimiento | — | Artículo de soporte de Graphisoft (no se pudo abrir hoy; dato de resumen) | 🟡 |

Fuentes: https://help.graphisoft.com/AC/29/INT/_AC29_Help/120_Interoperability/120_Interoperability-7.htm · https://help.graphisoft.com/AC/30/INT/Topics/120_Interoperability/120_Interoperability-7.html · https://help.graphisoft.com/AC/30/INT/Topics/120_Interoperability/120_Interoperability-34.html · https://help.graphisoft.com/AC/28/INT/_AC28_Help/120_Interoperability/120_Interoperability-32.htm · https://help.graphisoft.com/AC/28/INT/_AC28_Help/120_Interoperability/120_Interoperability-33.htm · https://help.graphisoft.com/AC/29/INT/_AC29_Help/120_Interoperability/120_Interoperability-6.htm · https://support.graphisoft.com/hc/en-us/articles/31780962211729-How-to-place-a-point-cloud-in-Archicad · https://support.graphisoft.com/hc/en-us/articles/23273530927377-How-to-import-an-XYZ-file · https://community.graphisoft.com/t5/Collaboration-with-other/Cloudcompare-e57-importing-point-cloud-quot-e57-is-invalid-and/td-p/622650

### 3.2 Vectorworks 2026 (verificado en la ayuda oficial 2026)

| Tipo de dato | Formato aceptado | Comando | Notas | Estado |
|---|---|---|---|---|
| **Nube de puntos** | **`.laz`, `.las`, `.pts`, `.e57`, `.xyz`, `.ply`** | Archivo > Importar > Importar nube de puntos (o arrastrar y soltar). Requiere Design Suite | Máximo **100 millones de puntos por objeto** (más → varios objetos). Opciones: capa, clase, **porcentaje a importar** (muestreo aleatorio), **unidades**, y **"Centrar la importación en el origen interno"** para coordenadas grandes | ✅ |
| Puntos para modelo de terreno | Nube → comando de **extraer loci 3D**; o **archivo de topografía** (Excel .xls/.xlsx, texto tabulado u otro delimitador) | AEC / Landmark > Survey Input > Import Survey File | Crea objetos estaca (con Este, Norte, Cota) o loci 3D (recomendado para muchos puntos). Después: Validar datos 3D → Modelo de terreno desde datos fuente. La ayuda pide que los datos queden centrados en el origen interno | ✅ |
| CAD | **DXF / DWG**, DWF | Importar DXF/DWG único | Opción "este archivo contiene geometría georreferenciada"; polígonos 3D con cota sirven como fuente del terreno | ✅ |
| BIM | **IFC** (.ifc, .ifcxml, .ifczip), Revit (.rvt, .rfa) | Importar | | ✅ |
| Modelos 3D | **OBJ**, 3DS, SKP, 3DM, STL, STEP, IGES, SAT, Parasolid, USD | Importar / arrastrar | | ✅ |
| SIG vectorial | **Shapefile (.shp)** | Importar | GeoJSON/KML no aparecen en la lista de arrastrar y soltar | ✅ / ❓ |
| Ráster georreferenciado | **GeoTIFF** (georreferencia interna) e imágenes con archivo world (.tfw, .jgw, .pgw, .wld…) | Importar imagen georreferenciada (Landmark) | Sirve para la **ortofoto**. No encontré importación de un **DEM ráster como elevaciones** → entregar el terreno como puntos XYZ o curvas DXF | ✅ ortofoto / ❓ DEM |

Fuentes: https://app-help.vectorworks.net/2026/eng/VW2026_Guide/Import/Importing_a_point_cloud_object.htm · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/Import/Drag_and_drop_importing.htm · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/SiteModel1/Importing_source_data_from_an_external_file.htm · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/SiteModel1/Workflow__Site_modeling.htm · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/Import/Importing_georeferenced_images.htm · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/QuickStart/Site/Quick_Start_Lets_create_a_site_model.htm

### 3.3 Qué significa para nuestras exportaciones

| Exportación actual de Workpulse | Archicad | Vectorworks | Acción recomendada |
|---|---|---|---|
| **LAZ** | ❌ | ✅ directo | Añadir exportación **XYZ con RGB** (y, si es viable, E57) para Archicad |
| **XYZ** | ✅ como nube (si lleva columnas X Y Z R G B) y ✅ como malla de terreno (3 columnas) | ✅ | Ofrecer **dos variantes**: "nube XYZRGB" y "terreno XYZ diezmado" |
| **DXF 3D** | ✅ | ✅ | Capas con nombre claro; curvas como polilíneas 3D con cota |
| **OBJ** | ❌ no listado | ✅ | Para Archicad ofrecer **STL** o **FBX/SKP** además de OBJ (❓ comprobar en una instalación real) |
| **GeoJSON / KML / GPX / CSV** | KMZ sí; GeoJSON no | no listados | Añadir **Shapefile** para Vectorworks y mantener DXF como formato común |
| **Ortofoto GeoTIFF** | como imagen (sin georreferencia, ❓) | ✅ georreferenciada | Incluir archivo world (`.tfw`) y un JPG/PNG ligero |
| **IFC** (aún no existe) | ✅ | ✅ | Idea n.º 13 |

### 3.4 Consejos de importación (unidades, origen lejano, LV95)

1. **Unidades: siempre metros** y decirlo en el nombre del archivo o en un `LEEME.txt`. Archicad pregunta la "unidad del topógrafo" y Vectorworks las "unidades" al importar; si el usuario elige milímetros, el modelo sale 1 000 veces más pequeño o más grande.
2. **Origen lejano.** En LV95 (EPSG:2056) las coordenadas rondan E ≈ 2 600 000 m y N ≈ 1 200 000 m. A esa distancia del origen los programas CAD/BIM pierden precisión gráfica (temblores, sombreado roto, snaps imprecisos). Solución estándar:
   - Exportar con un **desplazamiento local** redondo (por ejemplo, restar E₀ y N₀ redondeados a 100 m) y guardar ese desplazamiento en un archivo adjunto y en el pie del informe.
   - En **Archicad**: colocar el Punto Topográfico con las coordenadas LV95 reales del origen local; así el IFC sale georreferenciado aunque la geometría esté cerca de 0.
   - En **Vectorworks**: usar "Centrar la importación en el origen interno" o definir el origen de usuario con E₀/N₀; para DXF/DWG marcar la opción de geometría georreferenciada.
   - Ofrecer siempre las **dos versiones**: "LV95 absoluto" (para SIG y topógrafos) y "local + desplazamiento" (para BIM).
3. **Altura.** Indicar el marco: LN02 (alturas de uso oficial) frente a alturas elipsoidales del GNSS del dron. El Mini 4 Pro no tiene RTK: la Z absoluta de las fotos puede desviarse varios metros; anclarla a swissALTI3D o a puntos de control antes de exportar. En Archicad, introducir la cota del Cero de Proyecto sobre el mar al crear la malla.
4. **Tamaño.** Diezmar: para un terreno en Archicad bastan de 5 000 a 50 000 puntos (la malla nativa se vuelve lenta con más, ❓ límite exacto); para nubes, por debajo de 2–4 GB en Archicad y de 100 millones de puntos por objeto en Vectorworks.
5. **Formato del XYZ.** Sin cabecera o con cabecera no numérica (Archicad la trata como comentario); separador único (espacio o punto y coma); punto decimal; sin valores "sin dato" tipo −9999 (🟡 dan problemas); para nube en Archicad añadir R G B en 0–255.
6. **Líneas de rotura.** Un XYZ triangulado no respeta muros ni bordes de cubierta. Para cubiertas y taludes exportar además las **aristas como polilíneas 3D en DXF** (🟡 limitación citada por usuarios de Archicad).
7. **Orden de ejes.** Escribir siempre Este, Norte, Cota (X = E, Y = N). LV95 tiene 7 dígitos en ambos ejes: E empieza por 2 y N por 1, lo que permite validar el archivo automáticamente.

---

## 4. Anatomía de los informes profesionales

### 4.1 Informe de cubierta (roof report)

Estructura habitual en EagleView, DroneDeploy Roof Report, SkyeBrowse, Polycam y Airteam (descrita con palabras propias):

| Bloque | Contenido | Observaciones para Suiza / DACH |
|---|---|---|
| 1. Portada | Dirección, coordenadas, fecha de vuelo, imagen cenital y 3–4 oblicuas (N/E/S/O), autor, versión | Añadir EGID y parcela (ya los tenemos del GWR y catastro) |
| 2. Resumen | Superficie total real (inclinada) y en proyección, número de faldones, pendiente predominante, número de plantas/altura de alero y cumbrera | En m² y grados **y** porcentaje (los informes de EE. UU. usan "squares" y X/12) |
| 3. Diagrama de faldones | Planta con cada faldón numerado (A, B, C…) | Base para toda la tabla |
| 4. Tabla de faldones | Por faldón: área real, área proyectada, **pendiente**, **azimut/orientación**, perímetro | El azimut sirve también para solar |
| 5. Diagrama de longitudes | Cada arista acotada y coloreada por tipo | |
| 6. Totales por tipo de arista | **Cumbrera** (First), **limatesa** (Grat), **limahoya** (Kehle), **alero** (Traufe), **borde lateral / hastial** (Ort), encuentros con muro y remates escalonados (Wandanschluss), cambio de pendiente | Es la lista de corte del Spengler: metros de canalón, remates y chapas |
| 7. Penetraciones y elementos | Chimeneas, claraboyas/lucernarios, buhardillas, salidas de ventilación, sumideros, anclajes, paneles existentes: cantidad, dimensiones, perímetro y área a descontar | En cubierta plana: sumideros, rebosaderos, petos y altura de entrega de la impermeabilización |
| 8. Tabla de desperdicio | Área × (1 + 5 %, 10 %, 12 %, 15 %, 20 %…) y sugerencia según complejidad (número de limas) | Convertir a unidades de material: rollos de lámina, m² de aislamiento, tejas/m² |
| 9. Anexos | Ortofoto con norte y escala, precisión declarada y método (GSD, puntos de control), limitaciones (zonas ocultas por árboles) | Declarar la tolerancia: Airteam anuncia 1–3 cm en 40 m con sus planes altos y ~10–15 cm con drones sin RTK |
| 10. Archivos | PDF + **DXF** (DroneDeploy) + CSV/XML/IFC/GLB (Airteam) | Nosotros: PDF + DXF + CSV + (futuro) IFC |

**Específico de cubierta plana e impermeabilización** (no lo cubren los informes americanos; oportunidad de diferenciación): mapa de pendientes hacia sumideros, zonas con pendiente inferior a la mínima de proyecto, simulación de charcos, longitud y altura de petos, superficie por zonas de material y metros de juntas/remates.

Fuentes: https://help.dronedeploy.com/hc/en-us/articles/1500004861021-Roof-Report · https://www.skyebrowse.com/roof-damage-analysis · https://learn.poly.cam/hc/en-us/articles/48217070866452 · https://www.airteam.ai/en/blog/ratgeber-dachaufmass-drohnen-vermessung · https://www.airteam.ai/en/pricing/subscriptions-compared

### 4.2 Informe de inspección / incidencias (modelo PlanRadar)

| Bloque | Contenido |
|---|---|
| Portada | Proyecto, cliente, autor, fecha, logotipo, filtro aplicado (por gremio, por estado, por zona) |
| Índice | Lista de tickets con título, ID y página |
| Plano de situación | Plano u ortofoto con chinchetas numeradas |
| Ficha por ticket | ID, título, **estado** (abierto / en curso / resuelto / cerrado / rechazado), **prioridad**, responsable (empresa), plazo, categoría/tipo de defecto, descripción, **recorte del plano con la posición**, fotos con anotaciones, historial de comentarios y fechas |
| Resumen | Recuento por estado, por gremio y por prioridad |
| Cierre | Firmas, lista de distribución |
| Formatos | PDF maquetado con plantilla + Excel con una fila por ticket; plantillas propias (constructor de plantillas en planes Pro/Enterprise) |

Fuentes: https://www.planradar.com/report-templates/ · https://helpcenter-prd.planradar.com/en/create-basic-ticket-report-templates/ · https://helpcenter-prd.planradar.com/en/ticket-reports/ · https://planradar.com/digital-construction-log/

### 4.3 Informe de avance (modelo DroneDeploy / Propeller / OpenSpace)

| Bloque | Contenido |
|---|---|
| Cabecera | Obra, periodo, fecha de cada vuelo, meteorología |
| Comparación visual | Ortofoto anterior frente a actual (lado a lado o cortinilla), mismas vistas oblicuas en cada fecha |
| Cantidades | Volumen movido desde el vuelo anterior, corte/relleno restante contra diseño, acopios con volumen y, si se indica densidad, toneladas |
| Mapa de diferencias | Mapa de calor de cambio de cota |
| Avance por zonas | Áreas terminadas (m² de cubierta impermeabilizada, m² de fachada cerrada), % frente a planificación |
| Incidencias | Nuevas, abiertas y cerradas en el periodo, con enlace al informe de inspección |
| Calidad del dato | GSD, solape, error en puntos de control, limitaciones |
| Diario | Notas de obra, personal y maquinaria visibles (en PlanRadar es el "diario de obra") |

Fuentes: https://dronedeploy.com/pricing · https://www.propelleraero.com · https://www.openspace.ai (descripción general; ❓ no re-verificado en detalle hoy)

---

## 5. Matriz de funciones

Leyenda: ✅ sí · 🟡 parcial, de pago aparte o reportado · ❌ no · ❓ sin verificar. La columna Workpulse refleja la
lista de funciones actual del proyecto. Las celdas de competidores combinan sus páginas oficiales (precios y
compatibilidad, verificadas hoy) con conocimiento general del producto (❓ implícito donde no hay fuente en la sección 2).

| # | Capacidad | Workpulse Drohne | DroneDeploy | Pix4D (suite) | WebODM | DJI Terra | Propeller | PlanRadar | Airteam |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Plan de vuelo en rejilla (nadir) | ✅ KMZ | ✅ | 🟡 capture Pro es legacy | ❌ | 🟡 solo Enterprise | ❌ | ❌ | 🟡 guía de vuelo |
| 2 | Doble rejilla / oblicuas | ❓ no listado | ✅ | 🟡 | ❌ | 🟡 | ❌ | ❌ | 🟡 |
| 3 | Órbita / fachada | ✅ órbita de fachada | ✅ (fachada en Advanced) | 🟡 | ❌ | ❌ | ❌ | ❌ | 🟡 |
| 4 | Corredor | ❌ no listado | ✅ | 🟡 | ❌ | 🟡 | ❌ | ❌ | ❌ |
| 5 | Seguimiento de terreno | ✅ swissALTI3D | ✅ | 🟡 | ❌ | 🟡 | ❌ | ❌ | ❌ |
| 6 | Vuela Mini 4 Pro con **RC 2** | ✅ vía KMZ en DJI Fly | ❌ (solo RC-N2/N3) | ❌ | ❌ | ❌ | ❌ | ❌ | ❓ |
| 7 | Mapa en vivo durante el vuelo | ❌ | ✅ | ❌ | ❌ | 🟡 | ❌ | ❌ | ❌ |
| 8 | Control de calidad de fotos (solape, huecos, desenfoque) | ✅ | 🟡 | 🟡 informe de calidad | 🟡 informe | 🟡 | 🟡 | ❌ | 🟡 revisión humana |
| 9 | Fotogrametría (orto, DSM, nube, malla) | ✅ con NodeODM propio | ✅ nube | ✅ | ✅ | ✅ | ✅ nube | ❌ | ✅ servicio 24 h |
| 10 | Puntos de control (GCP) | 🟡 vía ODM (ver `PRECISION-GCP.md`) | ✅ | ✅ | ✅ | ✅ | ✅ AeroPoints | ❌ | 🟡 RTK en plan Max |
| 11 | Checkpoints + informe de exactitud | ❌ no listado | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❓ |
| 12 | Distancia / área / puntos | ✅ en LV95 | ✅ | ✅ | ✅ | ✅ | ✅ | 🟡 sobre plano | ✅ |
| 13 | Perfil de elevación | ✅ | ✅ | ✅ | ✅ | 🟡 | ✅ | ❌ | ❓ |
| 14 | Volúmenes | ✅ varias superficies base | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| 15 | Corte/relleno contra nivel o diseño | ✅ contra nivel | ✅ contra superficie (Advanced) | ✅ | ❌ | 🟡 | ✅ | ❌ | ❌ |
| 16 | **Curvas de nivel** | ❌ pendiente | ✅ | ✅ | ✅ | ❓ | ✅ | ❌ | ❌ |
| 17 | **Mapa de pendientes** | ❌ pendiente | 🟡 | ❓ | ✅ | ❓ | ✅ | ❌ | 🟡 pendiente por faldón |
| 18 | Comparación temporal | ✅ mapa de calor entre vuelos | ✅ línea de tiempo | ✅ (cloud) | 🟡 | ❌ | ✅ | 🟡 historial de tickets | ❌ |
| 19 | Sol y sombras | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | 🟡 módulo solar |
| 20 | Anotaciones / incidencias | ✅ fotos anotadas | ✅ | ✅ | ✅ | 🟡 | ✅ | ✅ núcleo del producto | 🟡 |
| 21 | Flujo de tickets (estado, responsable, plazo) | ❌ | 🟡 | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| 22 | **Informe de cubierta** | ❌ pendiente | ✅ de pago por informe | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ núcleo |
| 23 | Ortofoto / plano de fachada | ✅ foto rectificada → PDF/DXF/SVG | ✅ | ✅ ortoplano | ❌ | ❌ | ❌ | ❌ | ✅ |
| 24 | **Detección de defectos con IA** | ❌ pendiente | 🟡 add-ons | 🟡 | 🟡 | ❌ | ❌ | ❌ | 🟡 beta |
| 25 | Superposición de planos / BIM | 🟡 catastro oficial | ✅ | ✅ | ❌ | ❌ | ✅ diseño | ✅ visor BIM | ❌ |
| 26 | **IFC** (importar o exportar) | ❌ pendiente | ❓ | 🟡 | ❌ | ❌ | ❓ | ✅ | ✅ exporta |
| 27 | **Visor de nube de puntos** | ❌ pendiente | ✅ | ✅ | ✅ Potree | ✅ | ✅ | ❌ | ✅ visor de modelo |
| 28 | **Gaussian splats** | ❌ pendiente | ❓ | 🟡 | ✅ | 🟡 | ❓ | ❌ | ❌ |
| 29 | Integración 360 | 🟡 (carpeta `360/` en el repo) | ✅ | ❌ | ❌ | ❌ | ❓ | ✅ | ❌ |
| 30 | Datos oficiales del lugar (cota, zonas de dron, zona de construcción, GWR) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| 31 | Extracto legal (ÖREB) | ✅ cantón de Berna | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| 32 | Potencial solar | ✅ dato oficial | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ planificación PV |
| 33 | "¿Puedo volar ahora?" (meteo + viento medido) | ✅ | 🟡 | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| 34 | Edificios 3D oficiales y terreno oficial | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| 35 | Exportación CAD (DXF) | ✅ 2D y 3D | ✅ | ✅ | 🟡 curvas | 🟡 | ✅ | ❌ | ✅ |
| 36 | Exportación de nube/malla (LAZ, OBJ, XYZ) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | 🟡 GLB |
| 37 | Informes PDF | ✅ plano de fachada, situación, inspección | ✅ | ✅ | 🟡 | ✅ | ✅ | ✅ con plantillas | ✅ |
| 38 | Libro de vuelos | ✅ desde CSV | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| 39 | Sin conexión | 🟡 PWA | 🟡 vuelo | ✅ escritorio | ✅ autoalojado | ✅ escritorio | ❌ | ✅ app móvil | ❌ |
| 40 | Móvil | ✅ PWA | ✅ | ✅ PIX4Dcatch | 🟡 web | ❌ | ✅ | ✅ | 🟡 web |
| 41 | Compartir por enlace / multiusuario | ❌ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ |
| 42 | API | ❌ | ✅ (planes altos) | ✅ | ✅ REST | ❌ | ❓ | ✅ | ❓ |
| 43 | Idiomas es / gsw | ✅ | ❌ | ❌ | 🟡 es | ❌ | ❌ | 🟡 es, de | 🟡 de, en |
| 44 | **Precio** | **Gratis** | 4 188 USD/año (básico) | desde 125 USD/mes (matic) | Gratis; nube 24–99 USD/mes | ~1 850–3 700 USD/año | no publicado | 26–129 €/usuario/mes | 62–833 €/mes |

**Lectura de la matriz:** Workpulse es el único que cubre el contexto suizo (filas 30–34), el único gratuito con
flujo completo y el único que resuelve el vuelo con RC 2. Sus huecos frente al conjunto son las filas en negrita:
curvas, pendientes, informe de cubierta, visor de nube, IFC, splats e IA, más checkpoints (11) y tickets (21).

---

## 6. Ideas priorizadas para Workpulse Drohne

Ordenadas por valor para este usuario (cubiertas e impermeabilización, fachadas, movimiento de tierras y avance
de obra en Suiza). "Navegador" indica la viabilidad sin servidor propio, aparte del NodeODM que ya usa.
Todas funcionan con fotos del Mini 4 Pro salvo que se indique.

| # | Idea | Inspiración | Por qué importa aquí | Viabilidad solo navegador | Mini 4 Pro |
|---|---|---|---|---|---|
| 1 | **Informe de cubierta semiautomático.** El usuario marca (o confirma) faldones sobre ortofoto + DSM; la app ajusta un plano por faldón y calcula área real, pendiente, azimut, clasifica aristas (cumbrera, limatesa, limahoya, alero, lateral, encuentro con muro), descuenta penetraciones y genera PDF + DXF + CSV con tabla de desperdicio | EagleView, DroneDeploy Roof Report, Airteam, SkyeBrowse | Es el entregable por el que el gremio paga 15–90 USD por informe o 62–833 €/mes; hoy es nuestro mayor hueco | Alta: ajuste de planos por mínimos cuadrados/RANSAC sobre el ráster DSM en un Web Worker; el dibujo de polígonos ya existe | ✅ con GSD de 1–2 cm; precisión relativa centimétrica, absoluta limitada sin GCP |
| 2 | **Curvas de nivel y mapa de pendientes**, con exportación DXF (polilíneas con cota) y GeoTIFF/PNG | WebODM, Propeller, Global Mapper, QGIS | Topografía de parcela para anteproyecto; pendientes de taludes; pendiente de cubierta plana en % | Alta: marching squares (p. ej. `d3-contour`) y gradiente de Horn sobre el DSM | ✅ |
| 3 | **Análisis de drenaje de cubierta plana**: dirección de flujo hacia sumideros, zonas por debajo de la pendiente mínima configurable y simulación de charcos (relleno de depresiones) con volumen y calado | Herramientas de cuencas de Global Mapper/QGIS aplicadas a cubierta | Diferenciador único para impermeabilización: documenta contrapendientes antes y después de la obra | Alta: algoritmos D8 y "priority-flood" en un Worker | ✅ pero exige vuelo bajo (GSD ≤ 1 cm) y cubierta sin agua ni reflejos; avisar de la incertidumbre vertical (ruido de 1–3 cm) |
| 4 | **Paquetes de exportación "Archicad" y "Vectorworks"**: un botón que genera el conjunto correcto (Archicad: XYZRGB para nube + XYZ diezmado para malla + DXF de aristas + STL; Vectorworks: LAZ + DXF georreferenciado + GeoTIFF con `.tfw` + SHP), en metros, con variante de origen local y `LEEME` con el desplazamiento LV95 | Sección 3 de este documento; integraciones por gremio de Airteam | Evita el error más frecuente (unidades y origen lejano) y hace que el arquitecto abra el dato a la primera | Alta: son escritores de texto/binario sencillos; E57 opcional (requiere librería WASM, ❓) | ✅ |
| 5 | **Misión "cubierta completa"**: preajuste que combina rejilla nadir + una o dos órbitas oblicuas a distinta altura alrededor del edificio (huella tomada del modelo 3D oficial), con velocidad limitada por el intervalo mínimo de 2 s de DJI Fly | Recomendaciones de vuelo de Airteam; plan de fachada de DroneDeploy; Dronelink | Las oblicuas son lo que da aleros, petos y fachadas nítidos; hoy hay que planificar dos misiones a mano | Alta: es geometría sobre el generador WPML existente | ✅ vía KMZ en DJI Fly con RC 2 (límite de waypoints por misión ❓: dividir en varias) |
| 6 | **Checkpoints e informe de exactitud**: marcar puntos conocidos (GNSS, puntos fijos oficiales o medidas con cinta) y obtener error por punto y RMSE X/Y/Z; incluir "barras de escala" (distancias medidas en obra) como control barato | Informe de calidad de Pix4D, WebODM Lightning, Propeller | Sin RTK, declarar la precisión es lo que hace el plano defendible ante cliente y dirección de obra | Alta | ✅ (imprescindible precisamente porque no tiene RTK) |
| 7 | **Ortofoto de fachada desde el modelo 3D**: proyección ortográfica de la malla texturizada sobre el plano de fachada (ajustado automáticamente), en lugar de rectificar una sola foto | Ortoplano de Pix4D, Metashape, fachadas de Airteam | Fachadas largas o con retranqueos no caben en una foto; mejora nuestros planos acotados actuales | Media-alta: render ortográfico con three.js a lienzo de alta resolución por teselas | ✅ con órbita de fachada y cámara inclinada |
| 8 | **Visor de nube de puntos en la app** con medición, corte por caja y secciones | Potree, visor de WebODM, PIX4Dcloud | Medir alturas de alero/cumbrera y sacar secciones sin salir a CloudCompare | Alta: Potree o loaders.gl + COPC/LAZ (`laz-perf` WASM) | ✅ |
| 9 | **Incidencias con flujo de tickets** sobre ortofoto, fachada o plano: estado, prioridad, gremio responsable, plazo, fotos antes/después; exportación PDF + Excel/CSV | PlanRadar, Autodesk Construction Cloud, Dalux | Convierte el informe de inspección actual en una herramienta de seguimiento de repasos | Alta (IndexedDB); compartir entre personas requiere exportar/importar un archivo de proyecto | ✅ |
| 10 | **Selección asistida por IA (tipo SAM)**: un clic segmenta un faldón, una claraboya, una mancha o una fisura y devuelve el polígono para medir o anotar | SAM/SAM 2; "AI Inspection" de Airteam; IMGING | Acelera las ideas 1 y 9; reduce el dibujo manual en móvil | Media: MobileSAM/EfficientSAM con ONNX Runtime Web (WebGPU o WASM); modelos de 10–40 MB a descargar una vez | ✅ |
| 11 | **Comparador temporal con cortinilla** (dos ortofotos sincronizadas, deslizador y vista lado a lado) y selector de fecha por obra | Línea de tiempo de DroneDeploy, Propeller, OpenSpace | Complementa el mapa de calor existente con una comparación visual inmediata para el cliente | Alta | ✅ |
| 12 | **Informe de avance automático** del periodo: pares antes/después, delta de volumen, m² terminados por zona, incidencias abiertas/cerradas, meteo y calidad del dato | DroneDeploy, Propeller, diario de obra de PlanRadar | Entregable mensual típico de jefe de obra | Alta (reutiliza módulos existentes) | ✅ |
| 13 | **IFC**: (a) superponer un IFC de proyecto sobre el levantamiento; (b) exportar cubierta/terreno como IFC georreferenciado | Airteam (exporta IFC), PIX4Dcloud, Trimble Connect | Archicad y Vectorworks importan IFC; es el puente BIM neutro | Media: `web-ifc` (WASM) lee y escribe IFC | ✅ |
| 14 | **Corte/relleno contra superficie de diseño** importada (DXF 3D, XYZ o IFC) y no solo contra un nivel | DroneDeploy Advanced, Propeller, Civil 3D | Excavaciones con taludes y plataformas a varias cotas | Media-alta: triangulación Delaunay del diseño y resta de rásteres | ✅ |
| 15 | **Perfiles transversales en serie** a lo largo de un eje, cada N metros, con exportación DXF y áreas de corte/relleno por perfil | Propeller, Civil 3D | Zanjas, accesos y taludes; formato que entienden topógrafos e ingenieros | Alta | ✅ |
| 16 | **Etiquetado de GCP en el navegador** con sugerencia automática de la posición en cada foto y uso de **puntos fijos oficiales** o elementos del catastro como control gratuito | Interfaz GCP de WebODM, GCP automáticos de DroneDeploy, AeroPoints | Suple la falta de RTK con datos oficiales suizos, coherente con el enfoque de la app | Media: proyección con los parámetros de cámara de ODM; disponibilidad del servicio de puntos fijos ❓ | ✅ |
| 17 | **Estimador previo al vuelo**: GSD, número de fotos, baterías, tiempo, espacio en tarjeta y aviso si la velocidad supera la que permite el intervalo de 2 s | Vista previa de Dronelink, UgCS | Evita volver a obra por huecos de solape | Alta | ✅ (parámetros del sensor del Mini 4 Pro) |
| 18 | **Evaluación de riesgos y checklist** por misión (categoría abierta A1 para < 250 g, distancia a personas, zonas, NOTAM/restricciones ya consultadas, estado de baterías) guardada en el libro de vuelos | Dronedesk, Aloft, AirHub | Cumplimiento y trazabilidad ante cliente o aseguradora | Alta | ✅ |
| 19 | **Panoramas 360 del dron en el mapa**: colocar las panorámicas esféricas del Mini 4 Pro como puntos navegables y compararlas por fecha | 360 Walk de DroneDeploy, HoloBuilder, OpenSpace | Vista de contexto rápida sin procesar fotogrametría; ideal para actas | Alta: visor esférico WebGL (el repo ya tiene carpeta `360/`) | ✅ |
| 20 | **Visor de Gaussian splats** para presentar la obra (no para medir), cargando el resultado de un nodo ODX reciente | WebODM (2026), CesiumJS, SuperSplat | Visualización fotorrealista de cubiertas y fachadas con elementos finos (barandillas, antenas) | Ver: alta. Entrenar: no en navegador; depende del servidor | ✅ |
| 21 | **Distribución de módulos solares por faldón** usando las facetas de la idea 1, con retranqueos y obstáculos, y exportación de geometría para software fotovoltaico | Módulo solar de Airteam, PV*SOL | Enlaza con el dato de potencial solar que ya mostramos | Alta (empaquetado geométrico simple) | ✅ |
| 22 | **Mediciones por partida (Ausmass)**: fachada neta descontando huecos, superficie de andamio, metros de canalón, bajantes y remates, listas en CSV configurables por posición | Exportaciones por gremio de Airteam (MF Dach, Scaffmax), Hover | Pasa de "medir" a "presupuestar" | Alta | ✅ |
| 23 | **Seguimiento de acopios**: polígonos con nombre, volumen por fecha, densidad → toneladas y gráfica de evolución | Propeller, DroneDeploy | Control de tierras y materiales en obra | Alta | ✅ |
| 24 | **Paquete para el cliente**: exportar un visor HTML autónomo (ortofoto en teselas, mediciones, incidencias, 360) que se abre sin instalar nada | Enlaces para compartir de DroneDeploy y WebODM | Compartir sin backend ni cuentas, fiel al enfoque gratuito | Media: generar un ZIP o carpeta estática; el tamaño de las teselas es el límite | ✅ |
| 25 | **Modo campo sin conexión**: descargar por obra mapa base, catastro, plan de vuelo, checklist e incidencias para trabajar sin cobertura y sincronizar después | Dalux Field, PlanRadar móvil | Cubiertas y obras de montaña sin señal | Media: Service Worker + IndexedDB/OPFS; respetar las condiciones de uso de las teselas oficiales (❓) | ✅ |

### Notas de implementación transversales

- **Compatibilidad de motor:** probar contra `opendronemap/nodeodm` y `webodm/nodeodx` (ver aviso en 2.2).
- **Mensaje honesto de precisión:** sin RTK ni GCP, comunicar siempre precisión *relativa* (medidas dentro del modelo) frente a *absoluta* (posición en LV95). Las ideas 1, 3 y 6 deben mostrarlo en el propio informe.
- **Hardware barato que desbloquea apps de terceros:** un mando RC-N2/RC-N3 con móvil Android permitiría usar Litchi Pilot, Dronelink, DroneDeploy Flight o UgCS con el mismo dron. No es necesario para Workpulse, pero conviene mencionarlo en el manual.

---

## 7. Índice de fuentes principales

- DJI MSDK V5, notas de versión: https://developer.dji.com/doc/mobile-sdk-tutorial/en
- DroneDeploy, Mini 4 Pro: https://help.dronedeploy.com/hc/en-us/articles/33534052002583 · precios: https://dronedeploy.com/pricing · Roof Report: https://help.dronedeploy.com/hc/en-us/articles/1500004861021-Roof-Report
- Dronelink, Mini 4 Pro: https://support.dronelink.com/hc/en-us/articles/39718021407379-Mini-4-Pro-Support-Overview · KMZ: https://support.dronelink.com/hc/en-us/articles/4410621290387
- Litchi, modelos soportados: https://forum.flylitchi.com/t/supported-drone-and-remote-controller-models/27 · Litchi Hub con DJI Fly: https://forum.flylitchi.com/t/guide-how-to-use-litchi-hub-with-dji-fly/24332
- UgCS con DJI Mini: https://manuals-ugcs.sphengineering.com/docs/using-dji-mini-with-ugcs
- Pix4D precios: https://pix4d.com/pricing · cámaras soportadas: https://support.pix4d.com/hc/en-us/articles/6968200409501 · unificación matic/survey: https://support.pix4d.com/hc/pix4dmatic-and-pix4dsurvey-unification
- WebODM: https://github.com/WebODM/WebODM · Lightning: https://webodm.net/pricing
- DJI Terra: https://ent-store.dji.com/product/dji-terra-subscription
- RealityScan: https://www.realityscan.com/download
- Airteam: https://www.airteam.ai/en/pricing/subscriptions-compared · https://www.airteam.ai/en/blog/ratgeber-dachaufmass-drohnen-vermessung · https://www.airteam.ai/en/blog/the-best-drones-for-pv-planners-roofers-and-carpenters-2025
- PlanRadar: https://www.planradar.com/pricing/ · https://www.planradar.com/report-templates/
- Archicad (ayuda 28/29/30): https://help.graphisoft.com/AC/30/INT/Topics/120_Interoperability/120_Interoperability-7.html · https://help.graphisoft.com/AC/29/INT/_AC29_Help/120_Interoperability/120_Interoperability-6.htm
- Vectorworks 2026 (ayuda): https://app-help.vectorworks.net/2026/eng/VW2026_Guide/Import/Importing_a_point_cloud_object.htm · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/Import/Drag_and_drop_importing.htm
- Cesium y splats: https://cesium.com/blog/2026/04/27/3d-gaussian-splats-lod/
- QGIS 4.0: https://blog.qgis.org/2026/03/09/qgis-4-0-norrkoping-is-released/

**Páginas que no se pudieron abrir directamente hoy** (403, redirección o contenido dinámico; sus datos proceden de extractos del buscador):
help.dronedeploy.com y support.dronelink.com (contenido oficial leído por extracto, ver leyenda), app.dronelink.com/pricing, support.graphisoft.com, y las páginas de precios de Litchi, Propeller, Hammer, Maps Made Easy, Global Mapper, Autodesk y la mayoría de proveedores AEC (marcadas 🟡 o "no verificado").
