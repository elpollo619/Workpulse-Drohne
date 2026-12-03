# Geodatos oficiales suizos para Workpulse Drohne

**Fecha de la investigación: 2026-12-03.** Todas las llamadas se hicieron ese día con `curl`/Python enviando
`Origin: https://elpollo619.github.io` para comprobar CORS. La app es una PWA sólo-navegador (GitHub Pages), así que
un endpoint sólo sirve si responde por HTTPS con `Access-Control-Allow-Origin` y sin claves secretas.

Leyenda de la columna **Estado**:

- **VERIFICADO** = llamada real hecha hoy, respuesta 200 y cabecera CORS comprobada.
- **VERIFICADO sin CORS** = responde, pero el navegador bloqueará el `fetch` (sólo sirve como enlace o `<img>`).
- **DOCUMENTADO** = conocido por documentación, no probado hoy.
- **NO ACCESIBLE** = falló desde este entorno (se indica el error).

Puntos de prueba usados: Berna Bubenbergplatz `E=2600000 N=1199600` (LV95), Berna Matte (zona inundable de la Aare)
`E=2601150 N=1199420`, casco antiguo `E=2600700 N=1199650`, Guttannen `E=2665300 N=1167500`, Kandersteg, Brienz,
aeropuerto Bern-Belp `E=2604500 N=1195500`.

---

## 0. Ya integrado (no se repite la investigación básica)

| Fuente | Endpoint / id | Uso actual |
|---|---|---|
| geo.admin.ch height / profile | `api3.geo.admin.ch/rest/services/height`, `/profile.json` | Altura del terreno, perfiles |
| geo.admin.ch identify / SearchServer / WMTS | `api3.geo.admin.ch/rest/services/...`, `wmts.geo.admin.ch` | Consulta por punto, búsqueda, mapas base |
| STAC swissALTI3D 2 m (COG) | colección `ch.swisstopo.swissalti3d`, asset `_2_2056_5728.tif` | MDT para el visor 3D |
| MeteoSwiss OGD SwissMetNet | `data.geo.admin.ch/ch.meteoschweiz.ogd-smn/...` | Viento / meteo |
| Zonas de tranquilidad de fauna | `ch.bafu.wrz-wildruhezonen_portal` | Restricciones de vuelo |
| Inventario BLN | `ch.bafu.bundesinventare-bln` | Paisajes protegidos |
| Registro de edificios GWR | `ch.bfs.gebaeude_wohnungs_register` | EGID, dirección, año, plantas |
| Catastro (polígono de parcela) | `ch.kantone.cadastralwebmap-farbe` | Parcela, EGRID |
| Restricciones para drones | `ch.bazl.einschraenkungen-drohnen` | Geozonas UAS |
| Aptitud solar de tejados | `ch.bfe.solarenergie-eignung-daecher` | Capa (ver §3.6 para explotar los atributos) |
| ÖREB cantón de Berna | `https://www.oereb2.apps.be.ch/getegrid/json?EN=E,N`, `/extract/json?EGRID=…` | Restricciones de derecho público |
| swissBUILDINGS3D 3D Tiles | `https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/tileset.json` | Edificios en el visor 3D |

---

## 1. STAC de swisstopo (data.geo.admin.ch)

Existen **dos versiones** de la API, ambas verificadas con `200` y `access-control-allow-origin: *`, y con las mismas
515 colecciones:

- `https://data.geo.admin.ch/api/stac/v0.9/` (la que ya usamos)
- `https://data.geo.admin.ch/api/stac/v1/` (STAC 1.0.0; **usar esta en código nuevo**). Admite además
  `GET /search?collections=…&bbox=…` y `POST /search` con JSON (ambos verificados, 200).

Los ficheros (`https://data.geo.admin.ch/<colección>/<item>/<asset>`) responden con CORS `*` y aceptan
**peticiones `Range`** (verificado: `206`, `content-range: bytes 0-16383/13250868`; el preflight `OPTIONS` con
`Access-Control-Request-Headers: range` devuelve `204` y `access-control-allow-headers: range`). Es decir, se pueden
leer los COG por trozos con geotiff.js sin descargar el fichero entero.

**Nomenclatura de teselas de 1 km:** `<producto>_<año>_<Ekm>-<Nkm>` donde `Ekm = floor(E/1000)` y
`Nkm = floor(N/1000)` en LV95. Ejemplo: el punto `E=2600000 N=1199600` cae en `2600-1199`
(esquina inferior izquierda `2600000 / 1199000`). Los sufijos `_2056` = LV95 y `_5728` = alturas LN02.

| Producto | Id de colección exacto | Formato y patrón del asset | Tamaño medido (Berna) | CORS | Campos / notas | Idea de uso | Estado |
|---|---|---|---|---|---|---|---|
| **swissSURFACE3D Raster (MDS 0,5 m)** | `ch.swisstopo.swisssurface3d-raster` | COG `swisssurface3d-raster_<año>_<E>-<N>_0.5_2056_5728.tif`; también `.xyz.zip` | COG **13,1–13,4 MB**; xyz.zip 18,5–19 MB | sí (`*`, Range OK) | 2000×2000 px, Float32, LZW, bloques internos 512 px, `gsd 0.5`. En Berna sólo hay año **2023** | **Altura de edificios y árboles sin volar**: MDS − MDT | VERIFICADO |
| swissALTI3D 0,5 m | `ch.swisstopo.swissalti3d` (mismo item que el de 2 m) | COG `swissalti3d_<año>_<E>-<N>_0.5_2056_5728.tif` (y `_2_…tif`, `.xyz.zip`) | 0,5 m: **15,2–15,7 MB**; 2 m: ~1 MB | sí | En Berna hay items 2019 y 2025: **elegir el año más reciente** | MDT fino para restar al MDS | VERIFICADO |
| swissSURFACE3D (nube LiDAR) | `ch.swisstopo.swisssurface3d` | `swisssurface3d_<año>_<E>-<N>_2056_5728.las.zip` (`application/vnd.laszip`) | **120–139 MB** por km² | sí | Clasificada (suelo, vegetación, edificios…) | Demasiado pesada para móvil; sólo descarga puntual en escritorio | VERIFICADO (HEAD) |
| SWISSIMAGE 10 cm | `ch.swisstopo.swissimage-dop10` | COG `swissimage-dop10_<año>_<E>-<N>_0.1_2056.tif` y `_2_2056.tif` | 0,1 m: **66–70 MB**; 2 m: ~0,2 MB | sí | Años en Berna: 2018, 2021, 2024 | Ortofoto de referencia de alta resolución leída por Range (ventana pequeña) | VERIFICADO |
| SWISSIMAGE (mosaico completo) | `ch.swisstopo.swissimage` | `ch.swisstopo.swissimage_3857_0.5.tar` | 244 GB | sí | Un único item nacional | No usar | VERIFICADO (HEAD) |
| SWISSIMAGE HIST / Zeitreise | **No hay colección STAC** de ortofotos históricas | Se sirve por **WMTS con dimensión de tiempo** (§2) | — | — | — | — | VERIFICADO (ausencia en la lista de 515 colecciones) |
| Fotos aéreas históricas individuales (LUBIS) | `ch.swisstopo.lubis-luftbilder_schwarzweiss` (también `_farbe`, `_infrarot`, `_digital`, `_schraegaufnahmen`) | Por foto: `…_2056.tif` (COG), `…_op_2056.tif` (ortorrectificada), `.jpg` (miniatura), `.csv` | tif 115–160 MB; jpg ~5 KB | sí | `datetime` real del vuelo (p. ej. 1946-06-08) | Miniatura + fecha exacta de una foto antigua de la parcela | VERIFICADO |
| swissBUILDINGS3D 3.0 Beta | `ch.swisstopo.swissbuildings3d_3_0` | Teselas por hoja 1:25 000 (`…_<año>_1166-42_2056_5728.<fmt>.zip`): 2018 → **DWG, GDB**; 2021 → **CityGML, DWG, GDB**. 2023–2026 → sólo un **GDB nacional** | CityGML 92 MB, DWG 157–303 MB, GDB 30–45 MB por hoja; GDB nacional 14 GB | sí | **No hay glTF ni OBJ** en STAC. Para 3D en navegador seguir con los 3D Tiles ya integrados | Enlace de descarga CityGML/DWG para el arquitecto | VERIFICADO |
| swissBUILDINGS3D 2.0 | `ch.swisstopo.swissbuildings3d_2` | `…_2019-09_1166-42_2056_5728.dxf.zip` por hoja; GDB nacional | DXF **8–16 MB** por hoja; GDB 3,6 GB | sí | DXF = mallas de tejado y paredes | Descarga DXF ligera para CAD | VERIFICADO |
| swissTLM3D | `ch.swisstopo.swisstlm3d` | Sólo nacional: `swisstlm3d_2026-02_2056_5728.{gdb,gpkg,shp,xtf}.zip` | 2,9–4,8 GB | sí | Sin teselas | No usable en navegador. Alternativa: identify sobre capas TLM | VERIFICADO (HEAD) |
| Modelo de altura de vegetación (LFI) | `ch.bafu.landesforstinventar-vegetationshoehenmodell_lidar` | Un COG nacional por año, `…_lidar_2025_2056.tif` | 11–29 GB (pero `accept-ranges: bytes`) | sí | Altura de dosel ya calculada | Altura de árboles leyendo sólo una ventana por Range | VERIFICADO (HEAD) |

### Ejemplo real: buscar la tesela del MDS por bbox

```
GET https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swisssurface3d-raster/items?bbox=7.4470,46.9476,7.4478,46.9482
→ 200, application/json, access-control-allow-origin: *
{"features":[{"id":"swisssurface3d-raster_2023_2600-1199",
  "properties":{"datetime":"2023-01-01T00:00:00Z"},
  "assets":{"swisssurface3d-raster_2023_2600-1199_0.5_2056_5728.tif":{
     "type":"image/tiff; application=geotiff; profile=cloud-optimized","gsd":0.5,"proj:epsg":2056,
     "href":"https://data.geo.admin.ch/ch.swisstopo.swisssurface3d-raster/swisssurface3d-raster_2023_2600-1199/swisssurface3d-raster_2023_2600-1199_0.5_2056_5728.tif"}, …}}]}
```

```
GET …_0.5_2056_5728.tif   (Range: bytes=0-16383)
→ 206, content-range: bytes 0-16383/13250868, access-control-allow-origin: *
```

Receta para "altura de objeto": abrir ambos COG con geotiff.js (`fromUrl`), leer la misma ventana
(p. ej. 200×200 px = 100×100 m) y restar `MDS(2023) − MDT(0,5 m)`. Ambos están en LV95/LN02, así que no hace falta
ninguna conversión vertical. Ojo: el MDS es de 2023; un edificio posterior no aparece.

---

## 2. WMTS con dimensión de tiempo (ortofotos y mapas históricos)

Fuente: `https://wmts.geo.admin.ch/EPSG/3857/1.0.0/WMTSCapabilities.xml` (200, 1,8 MB, CORS `*`).
Todas las teselas probadas devolvieron `200` con `access-control-allow-origin: *`.

| Capa | Plantilla (EPSG:3857, esquema z/x/y de Web Mercator) | Formato | Zoom máx. | Valores de `{Time}` | Estado |
|---|---|---|---|---|---|
| **SWISSIMAGE Zeitreise** `ch.swisstopo.swissimage-product` | `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage-product/default/{Time}/3857/{z}/{x}/{y}.jpeg` | `jpeg` (también `.png`, ~7× más pesado) | 20 | `current` + **99 años: 1926, 1927, 1929–2025** (falta 1928). Formato `YYYY` | VERIFICADO (probados current, 2025, 2012, 1985, 1946, 1931) |
| Metadatos de la Zeitreise `ch.swisstopo.swissimage-product.metadata` | identify (ver abajo) o teselas `.png` | — | 18 | mismos años | VERIFICADO |
| **Mapas históricos "Zeitreise"** `ch.swisstopo.zeitreihen` | `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.zeitreihen/default/{Time}/3857/{z}/{x}/{y}.png` | **sólo `png`** | 18 | **178 valores: `18441231` … `20211231`** (uno por año, formato `YYYY1231`; por defecto `20211231`) | VERIFICADO (probados 18701231, 19501231, 20211231) |
| SWISSIMAGE actual `ch.swisstopo.swissimage` | `…/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg` | jpeg | 20 | `current` | VERIFICADO (z=20) |
| Relieve del MDS `ch.swisstopo.swisssurface3d-reliefschattierung-multidirektional` | `…/default/current/3857/{z}/{x}/{y}.png` | png | 18 | `current` | VERIFICADO |

Importante: un año de la lista no significa que haya vuelo en *ese* sitio ese año; el servidor rellena con el vuelo
más cercano. Para saber **qué años existen de verdad en un punto**:

```
GET https://api3.geo.admin.ch/rest/services/all/MapServer/identify?geometry=2600000,1199600&geometryType=esriGeometryPoint
    &layers=all:ch.swisstopo.swissimage-product.metadata&tolerance=0&mapExtent=0,0,1,1&imageDisplay=1,1,96&sr=2056&returnGeometry=false
→ {"results":[{"attributes":{"kbnum":"1166-42","flightyear":1998,"gsd":"50 cm","colormode":"RGB","bgdi_flugjahr":1998}},
              {"attributes":{"flightyear":2013,"gsd":"25 cm","colormode":"RGB"}},
              {"attributes":{"flightyear":1931,"gsd":"50 cm","colormode":"BW"}}, …]}
```

Campos útiles: `flightyear`, `gsd`, `colormode` (`RGB`/`BW`). Para la ortofoto actual de 10 cm:
`ch.swisstopo.images-swissimage-dop10.metadata` → `datenstand` ("2024"), `resolution` ("10 cm").

Idea de uso: deslizador de años en el mapa ("¿cómo era el tejado/la parcela en 1985, 2012, hoy?") alimentado con
los `flightyear` reales del punto.

---

## 3. Más capas de geo.admin (identify / find / GetFeatureInfo)

Ids reales obtenidos de `https://api3.geo.admin.ch/rest/services/all/MapServer/layersConfig?lang=de` (896 capas,
CORS `*`). Hay **dos mecanismos** de consulta por punto, ambos con CORS `*`:

**A) REST identify** (capas vectoriales con "tooltip"):

```
https://api3.geo.admin.ch/rest/services/all/MapServer/identify
  ?geometry=E,N&geometryType=esriGeometryPoint&layers=all:<id>&tolerance=<px>
  &mapExtent=E-500,N-500,E+500,N+500&imageDisplay=1000,1000,96&sr=2056&returnGeometry=false&lang=de
```

Con ese `mapExtent`/`imageDisplay`, 1 px = 1 m, así que `tolerance` equivale a metros.

**B) WMS GetFeatureInfo** para capas ráster/sin tabla (en ellas identify responde
`400 No GeoTable was found`):

```
https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=<id>&QUERY_LAYERS=<id>
  &CRS=EPSG:2056&BBOX=E-50,N-50,E+50,N+50&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/json
```

`INFO_FORMAT` admite `text/plain`, `application/json` (GeoJSON) y `application/vnd.ogc.gml`.

### 3.1 Peligros naturales y sismo

Los **mapas de peligros (Gefahrenkarten) son cantonales**: no existe capa federal `ch.bafu.showme-*` ni
`ch.bafu.gefahren-…erdrutsch` en la configuración actual. Para Berna usar §4. Lo federal disponible:

| Fuente | Id exacto | Método | CORS | Campos útiles (respuesta real) | Licencia | Idea de uso | Estado |
|---|---|---|---|---|---|---|---|
| Clases de terreno sísmico | `ch.bafu.gefahren-baugrundklassen` | identify | sí | `bgk` ("E" en Bubenbergplatz), `referenz` ("SIA261:2003") | OGD BAFU | Ficha del sitio: clase de suelo SIA 261 | VERIFICADO |
| Zonas sísmicas SIA 261 | `ch.bafu.gefahren-gefaehrdungszonen` | **GetFeatureInfo** (identify da 400) | sí | `Erdbebenzone_SIA_261` = "Z1b" en Berna | OGD BAFU | Zona sísmica para el cálculo estructural | VERIFICADO |
| Terremotos históricos | `ch.bafu.gefahren-historische_erdbeben` | identify (tolerancia grande) | sí | `epicentral`, `intensity`, `magnitude`, `date_time` | OGD | Curiosidad | VERIFICADO |
| Escorrentía superficial | `ch.bafu.gefaehrdungskarte-oberflaechenabfluss` | GetFeatureInfo | sí | Sólo indica acierto ("Feature n") **sin atributos**; la profundidad va en el color | OGD BAFU | Mostrar como capa WMTS; el acierto sirve de aviso sí/no | VERIFICADO (limitado) |
| Inundación Aquaprotect | `ch.bafu.aquaprotect_050` / `_100` / `_250` / `_500` | GetFeatureInfo | sí | Acierto sin atributos. **Poco fiable**: dio acierto en Bubenbergplatz y en la Matte, nada en el Gurten | OGD BAFU | Sólo capa visual; para Berna usar el mapa cantonal | VERIFICADO (limitado) |
| SilvaProtect (aludes, caída de rocas, flujos) | `ch.bafu.silvaprotect-lawinen`, `-sturz`, `-murgang`, `-hangmuren`, `-uebersarung` | GetFeatureInfo | sí | `id`, `bgdi_id` (acierto en Guttannen; nada en Kandersteg pueblo) | OGD BAFU | Indicio de proceso en zona alpina | VERIFICADO |
| Tormenta: racha / presión dinámica | `ch.bafu.sturm-boeenspitzen_{30,50,100,300}`, `ch.bafu.sturm-staudruck_{30,50,100,300}` | identify (tienen tooltip) | — | — | OGD BAFU | Carga de viento en cubierta | DOCUMENTADO (ids confirmados en layersConfig, sin llamada de datos) |
| Granizo | `ch.meteoschweiz.hagelgefaehrdung-korngroesse_{10,20,50,100}_jahre` | GetFeatureInfo | sí | `value_0` = tamaño de grano en cm (3,5–4 cm a 50 años en Berna) | MeteoSwiss | Riesgo de granizo para cubiertas y FV | VERIFICADO |
| Radón | `ch.bag.radonkarte` | identify | sí | `probability_prozent` (7 en Berna), `confidence` | OGD BAG | Ficha del sitio | VERIFICADO |

```
GET wms.geo.admin.ch … LAYERS=ch.bafu.gefahren-gefaehrdungszonen … INFO_FORMAT=text/plain
→ Layer 'ch.bafu.gefahren-gefaehrdungszonen'  Feature 12:  Erdbebenzone_SIA_261 = 'Z1b'
```

### 3.2 Geología y aguas subterráneas

| Fuente | Id exacto | CORS | Campos útiles | Idea de uso | Estado |
|---|---|---|---|---|---|
| GeoCover vectorial | `ch.swisstopo.geologie-geocover` | sí | `description_de` ("künstliche Ablagerung, undifferenziert"), `litho_de`, `chrono_de`, `tecto_de`, `erl_num` (PDF de la nota explicativa) | Tipo de terreno bajo la parcela | VERIFICADO |
| swissGEOCOVER2D sueltos | `ch.swisstopo.geologie-swissgeocover2d_unconsolidated` | sí | `runc_litho_de` ("Lockergestein"), `runc_chrono_combined_de`, `runc_glac_typ_de`, `erl_link` | Depósitos cuaternarios | VERIFICADO |
| swissGEOCOVER2D roca | `ch.swisstopo.geologie-swissgeocover2d_bedrock` | sí | `gmu_de` ("Gümmenen-Fm."), `litho_combined_de` ("Sandstein \| Mergelstein: siltig"), `chrono_combined_de`, `strati_link` | Roca base | VERIFICADO (con tolerancia 50 m) |
| Litología 1:500 000 | `ch.swisstopo.geologie-geotechnik-gk500-lithologie_hauptgruppen` | sí | `bgdi_tooltip_de` ("Sande, Kiese, Gerölle") | Resumen rápido | VERIFICADO |
| Cuerpos de agua subterránea | `ch.bafu.grundwasserkoerper` | sí | `gwkname` ("Aaretal Stadt Bern"), `grundwasserleitertyp`, `grundwasserregime` | Aviso de nivel freático | VERIFICADO |
| Acuíferos 1:500 000 | `ch.swisstopo.geologie-hydrogeologische_karte-grundwasservorkommen` | sí | `type_de` | Contexto | VERIFICADO |
| Potencial térmico de agua subterránea | `ch.bfe.grundwasserwaermenutzungspotential` | sí | `groundwater_depth_m` (9,7), `heat_potential_kw`, `reliability` | Bomba de calor | VERIFICADO |

No existe capa federal `ch.bafu.grundwasserschutz`; las **zonas de protección de aguas son cantonales** (§4).

### 3.3 Patrimonio

| Fuente | Id exacto | CORS | Campos útiles | Idea de uso | Estado |
|---|---|---|---|---|---|
| ISOS | `ch.bak.bundesinventar-schuetzenswerte-ortsbilder` | sí | `nummer` (499), `name` ("Bern"), `siedlungskategorie` ("Stadt"), `kantone`, `url` (`https://www.gisos.bak.admin.ch/sites/499`) | Aviso "sitio ISOS" | VERIFICADO. **Es capa de puntos**: usar tolerancia ~500 m; no devuelve el perímetro |
| KGS (bienes culturales) | `ch.babs.kulturgueter` | sí | `beschreibung`, `kgs_kategorie` ("A.A"), `adresse_list`, `objektart_de_list`, `bild_url_list` | Edificios protegidos cercanos | VERIFICADO (21 resultados a 200 m) |
| IVS (vías históricas) | `ch.astra.ivs-nat` (también `ch.astra.ivs-reg_loc`) | sí | `ivs_nummer`, `ivs_slaname`, `ivs_signatur_de` | Aviso en obras de vial | VERIFICADO |

### 3.4 Ruido

| Fuente | Id exacto | Método | CORS | Campo | Estado |
|---|---|---|---|---|---|
| Ruido de carretera día / noche | `ch.bafu.laerm-strassenlaerm_tag` / `_nacht` | GetFeatureInfo | sí | `value_0` en dB(A): **68,9** día y **59,9** noche en Bubenbergplatz | VERIFICADO |
| Ruido ferroviario día / noche | `ch.bafu.laerm-bahnlaerm_tag` / `_nacht` | GetFeatureInfo | sí | `value_0` (30,5 dB noche) | VERIFICADO |

```
GET wms.geo.admin.ch … LAYERS=ch.bafu.laerm-strassenlaerm_tag … INFO_FORMAT=application/json
→ {"type":"FeatureCollection","name":"ch.bafu.laerm-strassenlaerm_tag_full",
   "features":[{"type":"Feature","properties":{"value_0":"68.9"},"geometry":{"type":"Point","coordinates":[2600000.0,1199600.0]}}]}
```

### 3.5 Suelos contaminados (KbS)

El catastro general es **cantonal** (§4). Lo federal sólo cubre emplazamientos propios:

| Id exacto | CORS | Campos | Estado |
|---|---|---|---|
| `ch.bazl.kataster-belasteter-standorte-zivilflugplaetze` | sí | `katasternummer`, `standorttyp_de`, `statusaltlv_de`, `url_de` (PDF) | VERIFICADO (3 resultados en Bern-Belp) |
| `ch.bav.kataster-belasteter-standorte-oev` | sí | — | VERIFICADO: 200 con 0 resultados en los puntos probados |
| `ch.vbs.kataster-belasteter-standorte-militaer` | sí | — | VERIFICADO: 200 con 0 resultados en los puntos probados |

### 3.6 Solar: tejados y fachadas

`ch.bfe.solarenergie-eignung-daecher` devuelve **una entidad por faldón**. Nombres exactos comprobados:

| Campo | Significado | Ejemplo real |
|---|---|---|
| `flaeche` | Superficie del faldón (m²) | 728,2 |
| `ausrichtung` | Orientación en grados: 0 = sur, −90 = este, 90 = oeste, ±180 = norte | −180, 166, −14 |
| `neigung` | Inclinación (°) | 0, 38, 40 |
| `klasse` / `klasse_text` | Aptitud 1–5; texto en 5 idiomas separados por `##` | 3, `"Gut##Bonne##Buona##Good##Gut"` |
| `mstrahlung` | Irradiación media (kWh/m²/año) | 1160 |
| `gstrahlung` | Irradiación total del faldón (kWh/año) | 844718 |
| `stromertrag` | Producción eléctrica estimada (kWh/año) | 135155 |
| `stromertrag_sommerhalbjahr` / `stromertrag_winterhalbjahr` | Reparto verano / invierno (kWh) | 100157 / 34998 |
| `monats_ertrag` | 12 valores mensuales; el orden lo da `monate` (`[10,9,8,…,12,11]`) | array |
| `finanzertrag` | Ingreso estimado (CHF/año) | 13515,5 |
| `waermeertrag`, `flaeche_kollektoren`, `volumen_speicher`, `duschgaenge`, `dg_heizung`, `dg_waermebedarf`, `bedarf_heizung`, `bedarf_warmwasser` | Variante térmica | 32323 kWh … |
| `building_id`, `gwr_egid`, `df_nummer` | Edificio, EGID, n.º de faldón | 1225875, 2242425, 1 |
| `datum_erstellung`, `datum_aenderung`, `gs_serie_start` | Fechas del dato | 25.04.2020 |

No existe un campo `eignung` ni `ertrag` suelto: usar `klasse` y `stromertrag`.

`ch.bfe.solarenergie-eignung-fassaden` (VERIFICADO): mismos campos pero sin `neigung`, y `ff_nummer` en vez de
`df_nummer` (ej.: `flaeche` 60,9; `ausrichtung` −104; `stromertrag` 1121; `klasse` 1).

Irradiación en un punto cualquiera (GetFeatureInfo, VERIFICADO): `ch.bfe.solarenergie-einstrahlung_{0,30,75,90}_grad`
→ `globalstrahlung_jahressumme_kwhm2` (1488 a 30° sur en Berna), `globalstrahlung_wintersumme_kwhm2`,
`globalstrahlung_<mes>_kwhm2`.

Idea de uso: tabla de faldones con superficie, orientación, inclinación, kWh/año y CHF/año, sumada por `gwr_egid`,
contrastada con las medidas tomadas con el dron.

### 3.7 Direcciones, municipio, parcela, zonas de construcción

| Fuente | Id / endpoint | CORS | Campos útiles | Estado |
|---|---|---|---|---|
| Búsqueda oficial de direcciones | `https://api3.geo.admin.ch/rest/services/api/SearchServer?searchText=…&type=locations&origins=address&sr=2056&limit=5` | sí | `attrs.label`, `lat`, `lon`, `featureId` (= `EGID_EDID`), `num` | VERIFICADO |
| Directorio oficial de direcciones | `ch.swisstopo.amtliches-gebaeudeadressverzeichnis` | sí | `adr_egaid`, `bdg_egid`, `stn_label`, `adr_number`, `zip_label`, `com_fosnr`, `adr_official`, `bdg_category` | VERIFICADO |
| Directorio oficial de calles | `ch.swisstopo.amtliches-strassenverzeichnis` | sí | `str_esid`, `stn_label`, `str_type`, `str_status` | VERIFICADO |
| Municipio | `ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill` | sí | `gemname`, `gde_nr` (351), `kanton`, `jahr`, `is_current_jahr` | VERIFICADO. **Sin filtro devuelve 177 estados históricos**: añadir `&timeInstant=2026` (devuelve 1) |
| Cantón | `ch.swisstopo.swissboundaries3d-kanton-flaeche.fill` | sí | `ak` ("BE"), `name` | VERIFICADO |
| Parcela (medición oficial) | `ch.swisstopo-vd.amtliche-vermessung` | sí | `number`, `egris_egrid`, `identnd`, `bfsnr`, `geoportal_url` | VERIFICADO |
| Estado y URL del ÖREB del municipio | `ch.swisstopo-vd.stand-oerebkataster` | sí | **`oereb_webservice`**, `oereb_extract_pdf`, `oereb_status_de`, `egris_egrid`, `kanton` | VERIFICADO (clave para §5) |
| Zonas de construcción armonizadas | `ch.are.bauzonen` | sí | `ch_code_hn` ("12"), `ch_bez_d` ("Arbeitszonen"), `kt_kz`, `bfs_no`, `flaeche` | VERIFICADO |
| Buscar entidad por atributo | `…/MapServer/find?layer=<id>&searchText=…&searchField=egid&contains=false` | sí | — | VERIFICADO (GWR por EGID) |

### 3.8 Aviación: obstáculos, líneas eléctricas, aeródromos

| Fuente | Id exacto | CORS | Campos útiles | Idea de uso | Estado |
|---|---|---|---|---|---|
| Obstáculos aéreos | `ch.bazl.luftfahrthindernis` | sí | `obstacletype` ("CRANE"), `maxheightagl` (70), `topelevationamsl` (603), `lighting`, `marking`, `registrationnumber`, `effectivedate` | Aviso prevuelo: grúas, antenas, cables | VERIFICADO (2 a menos de 800 m) |
| Instalaciones eléctricas > 36 kV | `ch.bfe.elektrische-anlagen_ueber_36` | sí | `leitungtyp` ("Freileitung"), `spannung` ("S132kV"), `eigentuemer`, `stromnetztyp`, `frequenz` | Líneas de alta tensión cerca de la misión | VERIFICADO |
| Aeródromos y helipuertos | `ch.bazl.flugplaetze-heliports` | sí | `icao` ("LSZB"), `name`, `arp_east`, `arp_north`, `elevation` | Distancia al aeródromo más cercano | VERIFICADO |
| Plan de zonas de seguridad | `ch.bazl.sicherheitszonenplan` | sí | `zonetype_de`, `zone_name`, `legalstatus_de`, `weblink` | Contexto | VERIFICADO |
| Zonas de actividad UAS | `ch.bazl.uas-aktivitaetszonen` | sí | `routelocation_de`, `startdatetime`, `enddatetime`, `validity`, `lowerlimit`, `upperlimit`, `heightaboveground`, `description`, `coordination` | Otros operadores activos cerca | VERIFICADO |
| Superficies limitadoras de obstáculos | `ch.bazl.hindernisbegrenzungsflaechen-kataster` | sí | — | — | VERIFICADO: 200 con 0 resultados en el punto probado |

---

## 4. geodienste.ch y geoportal del cantón de Berna

### 4.1 geodienste.ch (portal intercantonal)

Catálogo legible por máquina (VERIFICADO, CORS `*`):
`https://geodienste.ch/info/services.json?cantons=BE&language=de` → 42 temas con campos `publication_data`,
`publication_wms`, `getcapabilities_wms`, `getcapabilities_wfs`, `ogc_api_features`, `opendata_terms_data`.

**Patrón de endpoints** (un servicio por tema, con todos los cantones abiertos dentro; filtrar por bbox o por el
atributo `kanton`/`Kanton`):

```
WMS : https://geodienste.ch/db/<tema>_<versión>/deu?SERVICE=WMS&REQUEST=GetCapabilities
WFS : https://geodienste.ch/db/<tema>_<versión>/deu?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature
        &TYPENAMES=ms:<capa>&BBOX=E1,N1,E2,N2,urn:ogc:def:crs:EPSG::2056&COUNT=n
        &OUTPUTFORMAT=application/json;%20subtype=geojson
OGC API Features: https://geodienste.ch/db/<tema>_<versión>/deu/ogcapi/collections/<capa>/items
```

**Sí hay salida GeoJSON por WFS** (`application/json; subtype=geojson`, VERIFICADO) y CORS `*` en WMS, WFS y OGC API.
El WMS también admite GetFeatureInfo `text/plain`.

Aviso sobre la OGC API: exige `crs=http://www.opengis.net/def/crs/EPSG/0/2056` (sin él, `403`) y en las pruebas el
filtro `bbox` devolvió demasiadas entidades (1040 para una caja de 20 m, frente a 2 del WFS). **Usar el WFS.**

Temas abiertos sin login para BE ("Frei erhältlich"):

| Tema | Servicio (`/db/…/deu`) | Capas / campos verificados | Términos BE | Estado |
|---|---|---|---|---|
| **Mapas de peligros** | `gefahrenkarten_v1_3_0` | `ms:synoptisches_gefahrengebiet` (`maximale_gefahrenstufe`, `wasser`, `rutschung`, `sturz`, `lawine`), `ms:gefahrengebiet_wasser` / `_sturz` / `_lawine` / `_ruschtung` (sic) (`hauptprozess`, `gefahrenstufe` = `erheblich`/`mittel`/`gering`/`nicht_gefaehrdet`), `ms:ueberschwemmung_tiefe`, intensidades por periodo de retorno… (40 capas) | "Freie Nutzung. Quellenangabe ist Pflicht." | VERIFICADO |
| **Planeamiento (zonas)** | `npl_nutzungsplanung_v1_2_0` | `ms:grundnutzung`: `typ_kommunal_code` ("OA"), `typ_kommunal_bezeichnung`, `typ_kantonal_bezeichnung` ("Kernzone städtisch"), `hauptnutzung_code` (14), `hauptnutzung_bezeichnung` ("Zentrumszonen"), `rechtsstatus`, `dokument` (JSON con normas y enlaces); más 3 capas `ueberlagernde_nutzungsplaninhalte_*` | ídem | VERIFICADO |
| **Medición oficial (AV)** | `av_0` | `ms:RESF` parcelas (`Nummer`, `EGRIS_EGRID`, `Flaeche`, `NBIdent`), `ms:LCSF` cobertura del suelo (`Art` = "Gebaeude"/"Strasse_Weg"/…, `GWR_EGID`), `ms:HADR` direcciones (`Strassenname`, `Hausnummer`, `GWR_EGID`), `SOSF`/`SOLI` objetos singulares, `CPPT` puntos fijos… | ídem | VERIFICADO |
| Suelos contaminados | `kataster_belasteter_standorte_v1_5_0` | `ms:belastete_standorte_flaechen` / `_punkte`: `katasternummer`, `parzellennummern`, `egrid`, `url_standort` | ídem | VERIFICADO |
| Protección de aguas | `planerischer_gewaesserschutz_v1_2_0` | `ms:gewaesserschutzbereich_au`, `ms:grundwasserschutzzone_s1/s2/s3_in_kraft`, … (30 capas) | ídem | VERIFICADO (200; 0 entidades Au en Bubenbergplatz) |
| Zonas de planificación | `planungszonen_v1_1_0` | — | ídem | VERIFICADO (catálogo; sin consulta de datos) |
| Grados de sensibilidad al ruido | `npl_laermempfindlichkeitsstufen_v1_2_0` | `ms:laermempfindlichkeitsstufen` | ídem | VERIFICADO (capabilities) |
| Otros abiertos | `gewaesserraum_v1_1_0`, `naturereigniskataster_v1_0_0`, `fixpunkte`, `npl_waldgrenzen`, `npl_waldabstandslinien`, `grundwasservorkommen`, `wildruhezonen`… | — | — | VERIFICADO (catálogo) |
| **Catastro de conducciones (Leitungskataster)** | — | BE: **"keine Daten / Bereitstellung"**. No disponible | — | NO DISPONIBLE para BE |

Ejemplo real (Berna Matte):

```
GET https://geodienste.ch/db/gefahrenkarten_v1_3_0/deu?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature
    &TYPENAMES=ms:gefahrengebiet_wasser&BBOX=2601100,1199370,2601200,1199470,urn:ogc:def:crs:EPSG::2056
    &COUNT=10&OUTPUTFORMAT=application/json;%20subtype=geojson
→ 200, access-control-allow-origin: *, numberMatched 6
  {"hauptprozess":"Wasser","gefahrenstufe":"erheblich","kanton":"BE",
   "kommentar":"Datenherr ist die zuständige Gemeinde des Kantons Bern", …}
```

Disponibilidad en otros cantones (del catálogo, hoy): mapas de peligros libres en AG AI AR BE BL FL FR GE GL GR JU
LU NE SG SH SO SZ TG TI VS ZG ZH (con autorización: NW OW UR VD); planeamiento libre en AG AI AR BE BL BS FR GE GR JU
LU NE SG SH SO SZ TG UR VS ZG; AV libre en 21 cantones (con autorización: JU LU NE NW OW VD); Leitungskataster libre
sólo en AG AI GE GL.

### 4.2 Geoportal del cantón de Berna

| Host | Resultado hoy |
|---|---|
| `https://www.geoservice.apps.be.ch/geoservice3/…` | **200**. ArcGIS Server 10.91. CORS **refleja el origen** (`access-control-allow-origin: https://elpollo619.github.io`) |
| `…/geoservice2/…`, `…/geoservice1/…` | **503 Service Unavailable** (parecen retirados) |
| `https://map.apps.be.ch/` | 503 |
| `https://www.geo.apps.be.ch/` | **NO ACCESIBLE desde este entorno** (502 del proxy de salida); sin verificar |
| `https://geofiles.be.ch/…` | 200, CORS `*` (descargas) |

Patrones de endpoint (todos VERIFICADOS con el servicio de Bauinventar):

```
REST identify: https://www.geoservice.apps.be.ch/geoservice3/rest/services/a42geo/<servicio>/MapServer/identify
               ?f=json&geometry=E,N&geometryType=esriGeometryPoint&sr=2056&tolerance=3
               &mapExtent=E-200,N-200,E+200,N+200&imageDisplay=800,800,96&layers=all&returnGeometry=false
REST query   : …/MapServer/<idCapa>/query?f=geojson&geometry=E1,N1,E2,N2&geometryType=esriGeometryEnvelope
               &inSR=2056&outSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*
WMS          : https://www.geoservice.apps.be.ch/geoservice3/services/a42geo/<servicio>_wms/MapServer/WMSServer
WFS          : https://www.geoservice.apps.be.ch/geoservice3/services/a42geo/<servicio>_wfs/MapServer/WFSServer   (ofrece GEOJSON)
```

Los servicios se llaman `of_<tema><nn>_de_ms_wms` / `_wfs` (y `_fr_`). Lista completa:
`…/geoservice3/rest/services/a42geo?f=json`. No se encontró WMTS propio del cantón.

| Producto | Servicio | Capa (id) | Campos reales | Idea de uso | Estado |
|---|---|---|---|---|---|
| **Bauinventar** (inventario de patrimonio) | `of_structure01_de_ms_wms` | `13644` objetos, `13691` grupos, `13596` perímetro | `EINSTUFUNG`, `BAUINVT_BEZ_DE` ("Schützenswertes Objekt"), `STRNAME`, `GEBNR`, `K_OBJEKT`, `ZUGHGRUPPE`, `GWR_EGID`, `DOKLINK_DE` (PDF); grupos: `NAMEGRUPPE`, `GRUPPENT_BEZ_DE` | **Aviso "edificio protegido"** antes de tocar un tejado; enlace por EGID | VERIFICADO (identify y `query?f=geojson`) |
| **Naturgefahrenkarte** | `of_geoscientificinformation04_de_ms_wms` | `28731` sinóptico, `28746` por proceso, `28762` intensidades, `28803` informes | `GEFSTUFT_GEFSTUF_DE` ("Erheblich" en la Matte), `HPROZT_HPROZ_DE` ("Wasser"), `INTENST_INTENS_DE`, `JAEHRLICHK` (30), `PROZQ_NAME` ("Aare"), `URL` (PDF del informe técnico) | Nivel de peligro de la parcela, con más detalle que geodienste | VERIFICADO |
| Altura de edificios | `of_elevation01_de_ms_wms` | `24830` | `GEBHOEHE` (27,7 m), `GWR_EGID`, `GUELTEINTR` | Altura oficial por edificio para contrastar con el dron | VERIFICADO |
| LiDAR DOM / DTM 50 cm (valor por píxel) | `of_elevation01_de_ms_wms` | `10727` (DOM), `5806` (DTM) | `Stretch.Pixel Value` (DOM 542,22 / DTM 542,18 en el punto probado); `FLUGJAHR` 2012 en la capa de hojas | Consulta puntual de altura; **vuelo de 2012**, más antiguo que swissSURFACE3D 2023 | VERIFICADO |
| LiDAR DOM / DTM (descarga) | `a42pub2/a42pub_download_d_bk` (índice de hojas) | `6` DOM50CM, `9` LDTM50CM | `BLATTNR` ("11664"), `ZIP` ("LDOM50CM_11664.zip"); descarga `https://geofiles.be.ch/geoportal/pub/download/LDOM50CM/LDOM50CM_11664.zip` | **1,33 GB por hoja**: inviable en navegador. Preferir swissSURFACE3D raster | VERIFICADO (HEAD 200, CORS `*`) |
| Planeamiento municipal (Zonenplan) | `of_planningcadastre07_de_ms_wms` | grupo `19911`; p. ej. `48050` zona base, `48049` superposiciones | `BEZ_DE` ("Obere Altstadt, Zone mit Planungspflicht"), `ABKRZ_DE` ("OA"), `NKANTART_BEZ_DE` ("Kernzone städtisch"), `NRESTATT_BEZ_DE` ("In Kraft"), `LEGENDE_DE` | Zona urbanística con abreviatura municipal | VERIFICADO |
| Übersichtszonenplan | `of_planningcadastre01_de_ms_wms` | `15850` | — | Vista general | DOCUMENTADO (capa listada, sin consulta) |
| Gewässerschutzkarte | `of_inlandwaters01_de_ms_wms` | grupo `18036`; `3275` zonas | `GSZ_NR`, `GSKT_BEZEICH_DE`, `GSZ_NAME`, `BESCHLUSS` | Zonas de protección de aguas | VERIFICADO (esquema de campos; 0 entidades en el punto probado) |
| KbS cantonal | `of_environment02_de_ms_wms` | `17635` | — | Mejor por geodienste (WFS GeoJSON) | VERIFICADO: 200 con 0 resultados |
| Clases de terreno (agrupadas) | `a42pub2/a42pub_frksedirasgp_d_fk` | `0` | `Pixel Value` (16) | Código sin leyenda: preferir la capa federal | VERIFICADO |
| Inventario arqueológico / sondas geotérmicas | `of_society01_de_ms_wms` (`20353`) / `of_utilitiescommunication01_de_ms_wms` (`16826`) | — | — | Avisos de obra | DOCUMENTADO (capas listadas) |

Licencia BE: "Freie Nutzung. Quellenangabe ist Pflicht." Condiciones:
`https://geofiles.be.ch/internet/geo/geodaten/agi-dv-nutzungsbedingungen-de.pdf` (no leído). Atribución sugerida:
"© Amt für Geoinformation des Kantons Bern".

---

## 5. ÖREB en otros cantones

**No hace falta mantener una lista a mano.** La capa federal `ch.swisstopo-vd.stand-oerebkataster` devuelve, para
cualquier punto, la URL base del servicio del cantón:

```
GET …/identify?geometry=2600000,1199600&layers=all:ch.swisstopo-vd.stand-oerebkataster&tolerance=0&…
→ {"gemeindename":"Bern","kanton":"Bern","oereb_status_de":"ÖREB-Kataster eingeführt",
   "oereb_webservice":"https://www.oereb2.apps.be.ch","egris_egrid":"CH627625463594",
   "oereb_extract_pdf":"https://www.oereb2.apps.be.ch/extract/pdf/?EGRID=CH627625463594"}
```

Con esa URL base se probó `GET <base>/getegrid/json/?EN=E,N` en la capital de cada cantón:

| Cantón | URL base (`oereb_webservice`) | getegrid | CORS | Notas |
|---|---|---|---|---|
| BE | `https://www.oereb2.apps.be.ch` | 200 | **sí `*`** | También `?GNSS=lat,lon`, `?POSTALCODE=&LOCALISATION=&NUMBER=`, `&GEOMETRY=true`, `/versions/json`, `/capabilities/json` (todos 200) |
| ZH | `https://maps.zh.ch/oereb/v2` | 200 | **sí `*`** | extract/json 200 |
| LU | `https://svc.geo.lu.ch/oereb` | 200 | **sí `*`** | JSON no estándar (`{"OrderedItems":[{"Value":"CH…"},…]}`) |
| UR | `https://prozessor-oereb.ur.ch/oereb` | 200 | **sí `*`** | extract/json es XML convertido (`{"?xml":…}`) |
| FR | `https://maps.fr.ch/RDPPF_ws/RdppfSVC.svc` | 200 | **sí `*`** | JSON propio (`{"Item":[…]}`) |
| SO | `https://geo.so.ch/api/oereb` | **sólo XML**: `/getegrid/xml/` 200 | **sí `*`** | `/getegrid/json/` → 500; `/extract/json/` → 415 |
| AG | `https://api.geo.ag.ch/v2/oereb` | 200 | **sí** (refleja el origen) | estándar |
| TG | `https://map.geo.tg.ch/services/oereb` | 200 | **sí `*`** | estándar |
| TI | `https://crdpp.geo.ti.ch/oereb2` | 200 | **sí `*`** | estándar |
| VS | `https://rdppf.apps.vs.ch` | 200 | **sí** (refleja el origen) | estándar |
| GE | `https://rdppf.app.ge.ch/oereb` | 200 | **sí `*`** | estándar |
| BS | `https://api.oereb.bs.ch` | 200 | **getegrid sin CORS**; extract/json con `*` | Sólo utilizable si el EGRID se obtiene por geo.admin |
| SZ | `https://map.geo.sz.ch/oereb` | 200 | no | — |
| OW / NW | `https://www.gis-daten.ch/oereb` | 200 | no | — |
| GL | `https://map.geo.gl.ch/oereb` | 200 | no | La URL de la capa (`…/oereb/wsgi/oereb`) da 404; funciona `…/oereb` |
| BL | `https://oereb.geo.bl.ch` | 200 | no | — |
| AR | `https://oereb.ar.ch/ktar/wsgi/oereb` | 200 | no | — |
| AI | `https://oereb.ai.ch/ktai/wsgi/oereb` | 200 | no | — |
| SG | `https://oereb.geo.sg.ch/ktsg/wsgi/oereb` | 200 | no | — |
| GR | `https://oereb.geo.gr.ch/oereb` | 200 | no | — |
| VD | `https://www.rdppf.vd.ch/ws/RdppfSVC.svc` | 200 | no | JSON propio (`Item`) |
| JU | `https://geo.jura.ch/crdppf_server` | 200 | no | La URL de la capa (`…/crdppf`) da 500 |
| ZG | `https://oereb.zg.ch/…` | **500 "Ihre Anfrage wurde blockiert"** (WAF) | — | NO ACCESIBLE desde este entorno |
| SH | `https://oereb.geo.sh.ch/…` | 404 / 500 | — | NO ACCESIBLE (ruta correcta no encontrada) |
| NE | `https://sitn.ne.ch/crdppf` | **403 Forbidden** | — | NO ACCESIBLE desde este entorno |

Conclusión: llamada directa desde el navegador posible en **BE, ZH, LU, UR, FR, SO (XML), AG, TG, TI, VS, GE**
(11 cantones). En el resto, el EGRID se saca de geo.admin (`egris_egrid`) y se ofrece el **enlace al PDF**
(`oereb_extract_pdf`), que como navegación normal no necesita CORS.

---

## 6. Referencias verticales (lo más importante para comparar dron ↔ swissALTI3D)

### 6.1 Conceptos

| Sistema | Qué es | Dónde aparece |
|---|---|---|
| **LN02** | Alturas "usuales" oficiales. Origen: Repère Pierre du Niton (373,6 m). Nivelación de 1902 sin corrección gravimétrica rigurosa | **swissALTI3D, swissSURFACE3D, medición oficial, planos, `height` de geo.admin** (sufijo `_5728` = EPSG:5728) |
| **LHN95** | Alturas ortométricas rigurosas (CHGeo2004). Aún no es marco oficial para la medición | Geodesia. Diferencia con LN02: centímetros en el Mittelland, decímetros en los Alpes |
| **Altura elipsoidal Bessel (CH1903+)** | Altura sobre el elipsoide local de Bessel | Paso intermedio del cálculo |
| **Altura elipsoidal WGS84 / ETRS89 (GRS80)** | Lo que mide el GNSS | RTK, swipos, EXIF de drones RTK |
| **CHGeo2004** | Modelo oficial de geoide suizo; enlaza LHN95 con las alturas elipsoidales | Dentro de REFRAME |

Valores medidos hoy con la API (Bubenbergplatz, H = 540 m LN02):

- `LHN95 − LN02` = −0,043 m. En la muestra de 23 puntos: de **−0,18 m** (Schaffhausen) a **+0,73 m** (Dufourspitze).
- `h_Bessel − H_LN02` = −0,68 m. En la muestra: de −3,6 m (Chiasso) a +4,9 m (Samnaun).
- `h_WGS84 − h_Bessel` = +49,63 m (cambio de datum puro). En la muestra: de +46,5 a +52,5 m.
- **`h_WGS84 − H_LN02` = +48,95 m en Berna** (lo que realmente hay que restar a una altura GNSS).

### 6.2 API REFRAME oficial

Base `https://geodesy.geo.admin.ch/reframe/`. Todo `GET`, CORS `*` (preflight `OPTIONS` 200), sin clave.
Parámetros: `easting`, `northing`, `altitude` (opcional), `format=json` (o `geojson`).
**La respuesta trae los números como cadenas** → usar `parseFloat`. Un error de parámetros da `400`.

| Endpoint | Entrada → salida | Ejemplo real |
|---|---|---|
| `lv95towgs84` | LV95 + **altura elipsoidal Bessel** → lon/lat + altura elipsoidal WGS84 | `?easting=2600000&northing=1199600&altitude=540` → `{"easting":"7.43863256494394","northing":"46.94748481518808","altitude":"589.6314245052636"}` |
| `wgs84tolv95` | lon/lat (`easting`=lon, `northing`=lat) + h WGS84 → LV95 + **altura Bessel** | `?easting=7.438632566&northing=46.947484817&altitude=589.63` → `2600000.0001 / 1199600.0002 / 539.9986` |
| `ln02tobessel` | LN02 → elipsoidal Bessel | 540 → `539.322500081835` |
| `besseltoln02` | elipsoidal Bessel → LN02 | 540 → `540.6774393900367` |
| `ln02tolhn95` / `lhn95toln02` | LN02 ↔ LHN95 | 540 → `539.9574…` / `540.0425…` |
| `lhn95tobessel` / `besseltolhn95` | LHN95 ↔ Bessel | 540 → `539.3650…` / `540.6349…` |
| `lv03tolv95` / `lv95tolv03` | Planimetría LV03 ↔ LV95 | 600000/199600 → 2600000.0768 / 1199600.0609 |
| `lv03towgs84` | LV03 → WGS84 | 200 |
| `ln02towgs84` | **No existe** (404) | — |

**Trampa:** `lv95towgs84` y `wgs84tolv95` **no aplican el geoide**; sólo cambian de datum (Bessel ↔ WGS84).
Si se pasa una altura LN02 directamente a `lv95towgs84`, el resultado en Berna queda 0,68 m mal, y varios metros
en los Alpes. La cadena correcta tiene dos pasos:

```
GNSS (RTK) → LN02:
  1) wgs84tolv95(lon, lat, h_WGS84)      → E, N, h_Bessel
  2) besseltoln02(E, N, h_Bessel)        → H_LN02      (comparable con swissALTI3D)

LN02 → WGS84 (p. ej. para colocar terreno en un visor en WGS84):
  1) ln02tobessel(E, N, H_LN02)          → h_Bessel
  2) lv95towgs84(E, N, h_Bessel)         → lon, lat, h_WGS84
```

Comprobado: h_WGS84 = 589,6314 → `wgs84tolv95` → 540,0000 (Bessel) → `besseltoln02` → **540,6774 m LN02**.

### 6.3 Qué error tiene la constante `GEOID_CH = 49.6`

Malla de 100 puntos sobre el rectángulo del cantón de Berna (cada 12 km) y 23 ciudades suizas, calculando
`N = h_WGS84 − H_LN02` con la cadena de arriba:

| Lugar | N (m) | Error al usar 49,6 |
|---|---|---|
| Berna ciudad | 48,95 | **0,65 m** |
| Langenthal | 48,42 | 1,18 m |
| Biel | 49,16 | 0,44 m |
| Thun | 49,66 | 0,06 m |
| Interlaken | 50,55 | 0,95 m |
| Meiringen | 50,78 | 1,18 m |
| Jungfraujoch | 53,05 | 3,45 m |
| Rectángulo del cantón de Berna | **47,50 … 53,42** | hasta 3,8 m |
| Suiza (muestra): St. Gallen 46,79 · Zürich 47,22 · Basel 48,81 · Genève 49,82 · Sion 52,10 · Zermatt 54,85 · Dufourspitze 55,10 | **≈ 46,8 … 55,1** | hasta ~5,5 m |

El intervalo "46–53 m" de la hipótesis inicial se queda corto por arriba: en el Valais alto se llega a ~55 m.
La constante 49,6 coincide casi exactamente con el cambio de datum puro en Berna (49,63), es decir, **ignora el
geoide de Bessel**; por eso falla 0,65 m incluso en Berna.

**Qué usar en su lugar:**

1. Con red: al abrir un proyecto, calcular `N` una vez en el centro del sitio con dos llamadas REFRAME y guardarlo
   con el proyecto. Dentro de un sitio es constante a efectos prácticos: entre Bubenbergplatz y 1 km / 5 km al este
   `N` cambió menos de 1 cm (48,954 / 48,947 / 48,959).
2. Sin red: incluir una pequeña malla de `N` precalculada con esta API (unos cientos de puntos para el cantón de
   Berna) e interpolar bilinealmente. Comprobar el error residual de la interpolación en zona alpina antes de fiarse.
3. Como último recurso, constante 48,95 sólo para Berna ciudad, marcando el resultado como aproximado.

### 6.4 Qué altura escribe DJI (DOCUMENTADO, no probado hoy con ficheros reales)

| Campo | Drones sin RTK (Mini, Air, Mavic) | Drones con RTK fijo (Mavic 3E, P4 RTK, M300/M350) |
|---|---|---|
| EXIF `GPSAltitude` / XMP `drone-dji:AbsoluteAltitude` | Altitud fusionada barómetro + GNSS, nominalmente sobre el nivel del mar (EGM96). **Error típico de varios metros a decenas de metros**, con deriva durante el vuelo | Altura **elipsoidal** en el datum de las correcciones RTK (con swipos: ETRS89/CHTRF95 ≈ WGS84), precisión centimétrica. Comprobar `drone-dji:RtkFlag` (50 = fijo) y `RtkStdHgt` |
| XMP `drone-dji:RelativeAltitude` | Altura barométrica sobre el punto de despegue; es el dato vertical más fiable sin RTK | Igual |

Conversión recomendada para comparar con swissALTI3D:

- **Sin RTK:** no usar la altitud absoluta. `H_foto ≈ swissALTI3D(punto de despegue) + RelativeAltitude`. Si el dron
  despegó desde un tejado o mesa, añadir esa altura. Etiquetar como aproximado (±1–2 m).
- **Con RTK fijo:** `H_LN02 = besseltoln02( wgs84tolv95(lon, lat, AbsoluteAltitude) )`, o `AbsoluteAltitude − N` con
  `N` del sitio. Añadir el desfase vertical antena–cámara si se busca precisión centimétrica.
- **Con puntos de control (GCP) medidos en LV95/LN02:** el modelo queda directamente en LN02; no restar nada.
- No aplicar EGM96 y CHGeo2004 a la vez: son geoides distintos y la diferencia entre ambos no se ha medido aquí.

---

## 7. Datos de drones BAZL / FOCA

| Fuente | Endpoint | Formato | Tamaño | CORS | Estado |
|---|---|---|---|---|---|
| Geozonas UAS (capa) | `ch.bazl.einschraenkungen-drohnen` (identify / WMTS) — ya integrado | — | — | sí | VERIFICADO |
| **Geozonas UAS (ED-269)** | `https://data.geo.admin.ch/ch.bazl.einschraenkungen-drohnen/einschraenkungen-drohnen/einschraenkungen-drohnen_4326.json` | JSON ED-269 v1.0 | 18,1 MB | sí `*` | VERIFICADO |
| Geozonas UAS (GeoJSON) | `…/einschraenkungen-drohnen_4326.geojson` | GeoJSON WGS84 | 13,9 MB | sí `*` | VERIFICADO |
| Otras variantes | `…_2056.json` (19,9 MB), `…_2056.gpkg` (8,0 MB), `…_2056.shp.zip` (2,7 MB), `…_2056.xtf.zip` (3,3 MB) | — | — | sí | VERIFICADO (HEAD) |
| Zonas de actividad UAS | `ch.bazl.uas-aktivitaetszonen` (identify; también colección STAC) | — | — | sí | VERIFICADO |
| Obstáculos aéreos (fichero) | `https://data.geo.admin.ch/ch.bazl.luftfahrthindernis/luftfahrthindernis/luftfahrthindernis_4326.kmz` (12 MB), `.aixm.zip` (19 MB), `luftfahrthindernis.zip` (1,1 MB) | KMZ / AIXM | — | sí | VERIFICADO (HEAD) |
| Riesgo intrínseco en tierra SORA | colección STAC `ch.bazl.intrinsisches-bodenrisiko_sora` | — | — | — | DOCUMENTADO (colección listada, no abierta) |
| **DABS** (boletín diario de espacio aéreo) | `https://www.skybriefing.com/o/dabs?today` | **PDF** (640 KB) | — | **no** | VERIFICADO sin CORS: sólo sirve como enlace |
| **NOTAM** | skybriefing.com (requiere cuenta) | — | — | — | **No es dato abierto.** No se encontró ninguna API pública con CORS |

**Frecuencia de actualización:** diaria. El fichero ED-269 de hoy dice
`"title":"SwissUASGeozones - created on 2026-12-03T04:05:11.180+01:00"`, el item STAC tiene
`datetime 2026-12-03T04:05:00Z` y la leyenda de la capa indica `Datenstand 03.12.2026 04:05`.
Si se cachea el GeoJSON sin conexión, guardar la fecha y avisar cuando tenga más de 24 h.

Estructura ED-269 (respuesta real): `features[].identifier`, `name`, `type`, `restriction`
(p. ej. `REQ_AUTHORISATION`), `restrictionConditions[]`, `reason[]` (`NATURE`, `AIR_TRAFFIC`…), `message`,
`applicability[]`, `zoneAuthority[]` (`name`, `service`, `email`, `siteURL`, `purpose`),
`geometry[]` (`lowerLimit`, `lowerVerticalReference` "AGL", `upperLimit`, `upperVerticalReference`,
`horizontalProjection`).

**Qué es según el texto oficial** (descripción de la capa, citada del servicio):

> "Ein geografisches UAS-Gebiet ist ein von der zuständigen Behörde festgelegter Teil des Luftraums, der den Betrieb
> unbemannter Luftfahrzeuge […] ermöglicht, einschränkt oder ausschließt […]. Gemäss den Art. 27 und 28 der
> Verordnung des UVEK über Luftfahrzeuge besonderer Kategorien (VLK) ist der Betrieb von unbemannten Luftfahrzeugen
> in den festgelegten UAS-Gebieten untersagt. Ausnahmen können von den zuständigen Stellen bewilligt werden
> (Art. 29 VLK). Ebenfalls können die Kantone gestützt auf Art. 34 VLK […] Vorschriften […] erlassen."

**Qué no es:** la capa contiene las geozonas permanentes y publicadas; **no incluye NOTAM ni las restricciones
temporales del DABS**, ni restricciones municipales, de propiedad privada o de protección de datos. No se pudo
recuperar hoy una página del BAZL con un aviso legal explícito sobre el valor jurídico del mapa (la URL antigua
`bazl.admin.ch/…/drohnenkarte.html` da 404), así que la app debe mostrar su propio aviso: "información orientativa;
consulte el DABS y los NOTAM del día antes de volar".

---

## 8. Licencias y condiciones de uso

| Proveedor | Condiciones (texto comprobado hoy) | Atribución | Fuente |
|---|---|---|---|
| **swisstopo OGD** | "Die kostenlosen Geodaten und Geodienste von swisstopo dürfen genutzt, verbreitet und zugänglich gemacht werden. Weiter dürfen sie angereichert, bearbeitet sowie auch kommerziell genutzt werden. **Eine Quellenangabe ist Pflicht.**" | Obligatoria: **"©swisstopo"** o "Bundesamt für Landestopografie swisstopo". Excepciones con otra fórmula: swissALTI Regio y swissEO | `swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste` |
| **BGDI / geo.admin.ch** (servicios) | Gratis bajo **Fair Use**: uso "in moderatem Masse"; swisstopo puede limitar o denegar el acceso. Prohibido el scraping intensivo con bots. "Die Einbindung der Geodienste in Webapplikationen mit im Schnitt 20'000 Nutzern pro Tag […] entspricht einer Fair-Use-Nutzung." | "© Data: swisstopo" (o el propietario del conjunto) | `geo.admin.ch/de/allgemeine-nutzungsbedingungen-bgdi` |
| Otros organismos federales en geo.admin (BAFU, BFE, BAZL, BAK…) | En STAC figuran con enlace a `opendata.swiss/en/terms-of-use/#terms_by` = "Open use. Must provide the source." (uso comercial permitido, fuente obligatoria) | "© BAFU", "© BFE", "© BAZL"… | opendata.swiss |
| **MeteoSwiss OGD** | "The 'Open Data' of MeteoSwiss are published […] under the Creative Commons Licence **CC BY 4.0**." Sin garantía; no debe parecer que MeteoSwiss avala el uso | "Fuente: MeteoSwiss" | `opendatadocs.meteoswiss.ch/general/terms-of-use` |
| **geodienste.ch** | Deben respetarse las condiciones de cada cantón. Límites Fair Use: **WMS 10 peticiones/min** (imagen de 360 000 px), **WFS 10 peticiones/min** (1 MB), web 20/min, descarga STAC/Atom 1 conjunto por oferta y día. Sin scraping | Según cantón. BE: "Freie Nutzung. Quellenangabe ist Pflicht." | `geodienste.ch/terms-of-use` (versión 15.10.2025) |
| **Cantón de Berna** | "Freie Nutzung. Quellenangabe ist Pflicht." (campo `opendata_terms_data` del catálogo) | "© Amt für Geoinformation des Kantons Bern" | PDF de condiciones AGI (no leído) |
| ÖREB cantonal | El extracto es información oficial; el propio extracto indica su valor y exenciones | Cantón correspondiente | — |

**¿Se pueden cachear teselas WMTS sin conexión para uso personal?** Los términos de swisstopo permiten usar,
difundir y reutilizar los datos, de modo que guardar las teselas de un sitio de obra en el dispositivo es compatible
con la licencia. Dos condiciones prácticas que salen del texto de la BGDI: (1) respetar el Fair Use, es decir,
descargar sólo la zona y los zooms necesarios, sin barridos masivos; (2) para uso offline a gran escala el texto
remite expresamente al servicio de descarga ("Für den Bezug der Datensätze ausserhalb des Kontextes der Webdienste
(Nutzung in offline Systemen, Datenbanken usw.) ist der Downloadservice zu nutzen"), o sea, los COG de STAC.
Mantener siempre visible "© swisstopo". Esto es una lectura de los términos, no asesoramiento jurídico.

Cuidado con geodienste: 10 peticiones/min es poco. Una consulta WFS por parcela está bien; un mapa WMS teselado
con muchas peticiones simultáneas superaría el límite. Para Berna, el WMS cantonal (`geoservice3`) no publica ese
límite.

---

## 9. Top 12 integraciones nuevas recomendadas

Ordenadas por valor / esfuerzo para un arquitecto o techador en Berna.

| # | Integración | Endpoint clave | Valor | Esfuerzo |
|---|---|---|---|---|
| 1 | **Sustituir `GEOID_CH = 49.6`** por `N` calculado por sitio con REFRAME (2 llamadas, guardado en el proyecto) | `geodesy.geo.admin.ch/reframe/ln02tobessel` + `lv95towgs84` (o inversas) | Corrige 0,65 m en Berna y hasta 3–4 m en el Oberland | Muy bajo |
| 2 | **Ficha solar por faldón** explotando los atributos de la capa ya integrada, más fachadas | `ch.bfe.solarenergie-eignung-daecher` / `-fassaden`: `flaeche`, `ausrichtung`, `neigung`, `klasse`, `stromertrag`, `finanzertrag`, `monats_ertrag` | Presupuesto FV inmediato; contraste con medidas del dron | Bajo |
| 3 | **Altura de edificios y árboles sin volar**: MDS − MDT por Range en COG | `ch.swisstopo.swisssurface3d-raster` (`…_0.5_2056_5728.tif`, ~13 MB) − `ch.swisstopo.swissalti3d` (`_0.5_`) | Altura de cumbrera y obstáculos antes de ir al sitio; altura segura de vuelo | Medio (geotiff.js) |
| 4 | **Deslizador temporal de ortofotos** con los años reales del punto | `…/ch.swisstopo.swissimage-product/default/{YYYY}/3857/{z}/{x}/{y}.jpeg` + identify `.metadata` (`flightyear`) | Historia del tejado y de la parcela; muy vistoso para el cliente | Bajo |
| 5 | **Aviso de patrimonio**: Bauinventar BE + ISOS + KGS | `geoservice3/…/of_structure01_de_ms_wms/MapServer/13644/query?f=geojson`; `ch.bak.bundesinventar-schuetzenswerte-ortsbilder`; `ch.babs.kulturgueter` | Evita proyectar sobre un edificio protegido sin saberlo | Bajo |
| 6 | **Mapa de peligros de la parcela** (BE) | geodienste WFS `gefahrenkarten_v1_3_0` → `ms:synoptisches_gefahrengebiet` / `ms:gefahrengebiet_wasser`; o identify cantonal `of_geoscientificinformation04_de_ms_wms` | Dato exigido en permisos de obra | Bajo-medio |
| 7 | **Zona urbanística** con abreviatura municipal y normas | geodienste WFS `npl_nutzungsplanung_v1_2_0` → `ms:grundnutzung` | Complementa el ÖREB ya integrado, en GeoJSON | Bajo |
| 8 | **Ficha del sitio en una pantalla**: ruido, zona sísmica, clase de terreno, radón, granizo, geología, agua subterránea | GetFeatureInfo `ch.bafu.laerm-strassenlaerm_tag/_nacht`, `ch.bafu.gefahren-gefaehrdungszonen`, `ch.meteoschweiz.hagelgefaehrdung-korngroesse_50_jahre`; identify `ch.bafu.gefahren-baugrundklassen`, `ch.bag.radonkarte`, `ch.swisstopo.geologie-geocover`, `ch.bafu.grundwasserkoerper` | Un informe previo completo con 8 llamadas | Bajo |
| 9 | **Prevuelo ampliado**: grúas y obstáculos, alta tensión, aeródromo más cercano, actividad UAS, enlace al DABS | `ch.bazl.luftfahrthindernis`, `ch.bfe.elektrische-anlagen_ueber_36`, `ch.bazl.flugplaetze-heliports`, `ch.bazl.uas-aktivitaetszonen`, enlace `skybriefing.com/o/dabs?today` | Seguridad de vuelo | Bajo |
| 10 | **Huella oficial del edificio y altura oficial** | geodienste WFS `av_0` → `ms:LCSF` (`Art='Gebaeude'`, `GWR_EGID`); BE `of_elevation01_de_ms_wms/MapServer/24830` (`GEBHOEHE`) | Polígono de planta para recortar el modelo del dron y validar alturas | Medio |
| 11 | **Mapas históricos** como capa opcional | `…/ch.swisstopo.zeitreihen/default/{YYYY}1231/3857/{z}/{x}/{y}.png` (1844–2021) | Contexto histórico | Muy bajo |
| 12 | **ÖREB multicantonal** con descubrimiento automático | `ch.swisstopo-vd.stand-oerebkataster` → `oereb_webservice`; JSON directo en 11 cantones, enlace PDF en el resto | Trabajos fuera de Berna | Medio (formatos JSON distintos en LU, FR, UR, SO) |

Descartado por ahora: nube LiDAR LAZ (120–139 MB por km²), LiDAR cantonal BE (1,33 GB por hoja), swissTLM3D
(sólo nacional, varios GB), Leitungskataster (no disponible para BE), NOTAM (no abierto), Aquaprotect por punto
(respuesta poco fiable).

---

## 10. Limitaciones de esta investigación

- "CORS verificado" significa que la respuesta al `curl` con cabecera `Origin` traía `Access-Control-Allow-Origin`.
  No se ha probado desde un navegador real en `elpollo619.github.io`.
- Hosts que fallaron desde este entorno y quedan sin verificar: `www.geo.apps.be.ch` (502 del proxy),
  `map.apps.be.ch` (503), `geoservice2` y `geoservice1` de Berna (503), ÖREB de ZG (bloqueo WAF), SH (404/500) y
  NE (403). Pueden funcionar desde una red suiza normal.
- La sección 6.4 (alturas DJI) se basa en documentación y práctica habitual; no se analizaron ficheros reales.
  Conviene comprobar `AbsoluteAltitude`, `RelativeAltitude` y `RtkFlag` con una foto propia de cada modelo.
- La malla de `N` cubre el rectángulo envolvente del cantón de Berna, no su contorno exacto, y se calculó con la
  altura del terreno en cada punto.
- Las capas `ch.bafu.sturm-*`, `ch.bazl.intrinsisches-bodenrisiko_sora` y algunas capas cantonales están sólo
  listadas, sin consulta de datos.
