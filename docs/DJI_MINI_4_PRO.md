# DJI Mini 4 Pro — ficha técnica para fotogrametría

> **Fecha de consulta: 2026-12-03.** Todas las URL se abrieron ese día salvo
> que se indique lo contrario. Equipo de referencia: **DJI Mini 4 Pro + DJI RC 2**.
>
> **Leyenda de estado**
> - ✅ **confirmado** — lo dice un documento oficial (DJI, BAZL, especificación).
> - 🟡 **reportado por la comunidad** — foro, repositorio de código, blog o
>   estudio de terceros; se cita la fuente. No es garantía de DJI.
> - ❓ **sin verificar** — no se encontró fuente fiable, o las fuentes se
>   contradicen. Requiere comprobarlo con el equipo propio.
> - ❌ **no compatible / no existe**.
>
> Documentos hermanos: [DJI_COMPATIBILITY.md](DJI_COMPATIBILITY.md) (matriz de
> compatibilidad) y [DJI_FLIGHT_WORKFLOWS.md](DJI_FLIGHT_WORKFLOWS.md) (flujos
> de campo).

---

## 1. Hardware relevante para la captura

Fuentes oficiales usadas en esta sección:
- Especificaciones: <https://www.dji.com/mini-4-pro/specs>
- Manual de usuario v1.0 (2023-09) y v1.4 (2024-06):
  <https://dl.djicdn.com/downloads/DJI_Mini_4_Pro/DJI_Mini_4_Pro_User_Manual_EN.pdf>,
  <https://terra-1-g.djicdn.com/6189933d30024fc1b331bffe4fe41837/mini-4-pro/UM/DJI_Mini_4_Pro_User_Manual_en.pdf>
- Notas de versión (2026-11-13):
  <https://terra-1-g.djicdn.com/6189933d30024fc1b331bffe4fe41837/mini-4-pro/RN/20261113/DJI_Mini_4_Pro_Release_Notes_EN.pdf>

### 1.1 Aeronave

| Dato | Valor | Estado y fuente |
|---|---|---|
| Peso al despegue | < 249 g con batería estándar, hélices y microSD | ✅ [specs](https://www.dji.com/mini-4-pro/specs) |
| Clase UE | **C0**, modelo MT4MFVD, MTOM 249 g. Deja de ser C0 si se añade carga o se usan baterías/hélices no listadas | ✅ manual, sección «C0 Certification» |
| Batería estándar | 34 min de vuelo máx. (30 min en estacionario), ~77,9 g | ✅ specs / manual |
| Batería Plus | 45 min máx. **No se vende en Europa** y el peso pasa de 249 g (deja de ser C0) | ✅ specs («not sold in Europe») y manual («maximum takeoff weight will be more than 249 g») |
| Autonomía realista en misión | ~21,6 min «tested value» que usa el proyecto drone-tm para planificar | 🟡 [hotosm/drone-tm `drone_type.py`](https://github.com/hotosm/drone-tm/blob/HEAD/src/backend/packages/drone-flightplan/drone_flightplan/drone_type.py). No hay cifra oficial de autonomía en misión |
| Velocidad horizontal máx. | 16 m/s (S), 12 m/s (N), 12 m/s (C) | ✅ specs |
| Velocidad vertical máx. | 5 m/s (S/N), 3 m/s (C), subida y bajada | ✅ specs |
| Resistencia al viento | 10,7 m/s | ✅ specs |
| Temperatura de operación | −10 °C a 40 °C | ✅ specs |
| Altitud máx. de despegue | 4000 m (batería estándar); 3000 m (Plus); 1500 m con protectores de hélice | ✅ manual |
| GNSS | GPS + Galileo + BeiDou (sin GLONASS, **sin RTK**) | ✅ specs |
| Precisión en estacionario | ±0,1 m con visión; ±0,5 m con GNSS (vertical y horizontal) | ✅ specs. **Ojo:** es estabilidad de estacionario, *no* la exactitud del geoetiquetado |
| Detección de obstáculos | Visión binocular omnidireccional + sensor infrarrojo 3D inferior. Alcance frontal 0,5–18 m | ✅ specs |
| Almacenamiento | microSD (UHS-I U3 o superior) + 2 GB internos | ✅ specs / manual |
| Firmware más reciente | Aeronave v01.00.1200 · RC 2 v10.00.0900 · RC-N2 v01.01.0300 · DJI Fly v1.21.18 (2026-11-13) | ✅ notas de versión |

### 1.2 Cámara

| Dato | Valor | Estado y fuente |
|---|---|---|
| Sensor | CMOS 1/1,3", 48 MP efectivos (Quad Bayer) | ✅ specs |
| Tamaño de píxel | 2,4 µm «4-in-1» (es decir, 2,4 µm en modo 12 MP; 1,2 µm en 48 MP) | ✅ página de producto <https://www.dji.com/mini-4-pro> (texto visto en el resultado de búsqueda; la página no se pudo abrir completa) |
| Dimensiones físicas del sensor | **DJI no las publica.** Derivado: 4032 px × 2,4 µm ≈ **9,68 mm**; 3024 px × 2,4 µm ≈ **7,26 mm** | ❓ cálculo propio. Los planificadores abiertos usan **9,6 × 7,2 mm** 🟡 ([FlyPath](https://github.com/dronnix-io/flypath_engine/blob/HEAD/src/flypath_engine/profiles/drones.json), [drone-tm](https://github.com/hotosm/drone-tm/blob/HEAD/src/backend/packages/drone-flightplan/drone_flightplan/drone_type.py)) |
| Focal equivalente | 24 mm | ✅ specs |
| Focal real | **6,72 mm** según el EXIF de fotos reales (FC8482) | 🟡 [SANS ISC diary 31014](https://isc.sans.edu/diary/31014), [foro Litchi](https://forum.flylitchi.com/t/can-someone-confirm-these-specs-for-teh-dji-mini-4-pro/16512). Otros usan 6,88–6,9 mm (FlyPath, Theta DroneModels), que es lo que cuadra con el FOV oficial |
| FOV | 82,1° (diagonal) | ✅ specs |
| Apertura | f/1,7 **fija** | ✅ specs |
| Enfoque | 1 m a ∞ | ✅ specs |
| ISO foto | 100–6400 (12 MP); 100–3200 (48 MP) | ✅ specs |
| Velocidad de obturación | 12 MP: 1/16000–2 s · 48 MP: 1/8000–2 s | ✅ specs |
| Tipo de obturador | DJI **no lo declara**. No hay obturador mecánico en la ficha. La base de datos de OpenDroneMap mide **rolling shutter** para `DJI FC8482`: lectura de **21 ms** (12 MP 4:3), 16 ms (12 MP 16:9), **58 ms** (48 MP 4:3), 43 ms (48 MP 16:9) | ❓ oficial · 🟡 [ODM `rollingshutter.py`](https://github.com/OpenDroneMap/ODM/blob/master/opendm/rollingshutter.py) |
| Tamaño máx. de imagen | 8064 × 6048 (48 MP) | ✅ specs |
| Tamaño en 12 MP (4:3) | 4032 × 3024 | 🟡 drone-tm («taken from actual files»), ODM («actual 12.2MP»). El perfil Mini 4 Pro de FlyPath pone 4000 × 3000 — **contradicción menor, comprobar en un JPEG propio** |
| Formato | JPEG / DNG (RAW) | ✅ specs |
| Identificador EXIF de modelo | `FC8482` | 🟡 SANS diary, ODM |

### 1.3 Modos de foto e intervalos

| Modo | Opciones | Estado |
|---|---|---|
| Disparo único | 12 MP y 48 MP | ✅ specs |
| Ráfaga | 12 MP: 3/5/7 · 48 MP: 3 (5 tras actualización de firmware) | ✅ specs + notas de versión |
| AEB | 12 MP: 3/5/7 · 48 MP: 3 (5 tras firmware), paso 0,7 EV | ✅ |
| **Temporizado (Timed Shot)** | **12 MP: 2 / 3 / 5 / 7 / 10 / 15 / 20 / 30 / 60 s** | ✅ specs y manual |
| | **48 MP: 5 / 7 / 10 / 15 / 20 / 30 / 60 s** | ✅ specs y manual |
| Intervalo mínimo con DNG / JPEG+DNG | La ficha no distingue JPEG de RAW | ❓ Un test de Pixpro avisa de que RAW+JPEG exige tarjeta rápida (A2) y que los DNG pesan ~100 MB a 48 MP — [pix-pro.com](https://www.pix-pro.com/mini4pro-waypoints) 🟡. **Comprobar en campo si 2 s se sostiene con DNG** |
| Hyperlapse | Free, Circle, Course Lock, Waypoint; puede guardar las fotos originales (Ajustes > Cámara > Hyperlapse) | ✅ manual. Intervalo mínimo del hyperlapse: ❓ no figura en el manual |

**Consecuencia directa:** con disparo por intervalo la separación entre fotos es
`velocidad × intervalo`. A 12 MP no se puede bajar de 2 s; a 48 MP, de 5 s.

---

## 2. Metadatos que escribe el dron

### 2.1 EXIF estándar

🟡 En un JPEG real del Mini 4 Pro se han visto: modelo `FC8482`, focal 6,72 mm,
focal equivalente 24 mm, fecha, y GPS (latitud, longitud, altitud, datum
WGS-84) — [SANS ISC diary 31014](https://isc.sans.edu/diary/31014). En ese
mismo volcado la **altitud GPS se leía como 4 294 927 m**, valor absurdo que el
autor atribuye a la herramienta (`exiftags`). ❓ No se sabe si es un fallo del
lector o del valor escrito; **no dar por buena la altitud EXIF sin contrastarla**.

### 2.2 XMP `drone-dji:*`

✅ ExifTool documenta el grupo XMP-drone-dji que usan los drones DJI
(<https://exiftool.org/TagNames/DJI.html>):

`AbsoluteAltitude`, `RelativeAltitude`, `GPSLatitude`, `GPSLongitude`
(y la errata histórica `GPSLongtitude`), `GimbalPitchDegree`,
`GimbalYawDegree`, `GimbalRollDegree`, `FlightPitchDegree`, `FlightYawDegree`,
`FlightRollDegree`, `FlightXSpeed`, `FlightYSpeed`, `FlightZSpeed`,
`CamReverse`, `GimbalReverse`, `SelfData`, `RtkFlag`, `RtkStdLon`, `RtkStdLat`,
`RtkStdHgt`, `CalibratedFocalLength`, `CalibratedOpticalCenterX/Y`,
`DewarpData`, `DewarpFlag`.

Esa lista es **genérica de DJI**, no específica del Mini 4 Pro.

| Etiqueta | ¿La escribe el Mini 4 Pro en fotos? | Estado |
|---|---|---|
| `GPSLatitude` / `GPSLongitude` | Sí (`GpsLatitude` / `GpsLongitude`) | ✅ confirmado con fotos del usuario, ver 2.4 |
| `AbsoluteAltitude` / `RelativeAltitude` | Muy probable (el vídeo sí las lleva, ver 2.3) | ❓ |
| `GimbalPitch/Yaw/RollDegree`, `FlightYaw/Pitch/RollDegree` | Probable | ❓ |
| `RtkFlag`, `RtkStd*` | Casi seguro que no (no hay hardware RTK) | ❓ |
| `CalibratedFocalLength`, `DewarpData` | Probablemente no (son típicas de la gama Enterprise/RTK) | ❓ |

**Cómo salir de dudas en 1 minuto** (hacerlo antes de diseñar nada que dependa
de estas etiquetas):

```
exiftool -a -G1 -s -XMP-drone-dji:all DJI_0001.JPG
exiftool -a -G1 -s -MakerNotes:all DJI_0001.JPG
```

ExifTool también documenta MakerNotes DJI (`SpeedX/Y/Z`, `Pitch`, `Yaw`, `Roll`,
`CameraPitch`, `CameraYaw`, `CameraRoll`) ✅ en la misma página, pero un hilo
del foro de ExifTool titulado «DJI Mini 4 Pro - Maker notes could not be
parsed» sugiere que no siempre se pueden interpretar 🟡
(<https://exiftool.org/forum/index.php?msg=83456>; el foro estaba caído el día
de la consulta y no se pudo leer el contenido).

### 2.3 Vídeo: metadatos temporizados y subtítulos SRT

- ✅ (documentado por ExifTool) Los MP4 del Mini 4 Pro llevan una pista
  protobuf `dvtm_Mini4_Pro` con: `SerialNumber`, `Model`, `FrameInfo`,
  `FrameNumber`, `ISO`, `ShutterSpeed`, `FNumber`, `ColorTemperature`,
  `DroneInfo`, `GPSInfo`, `AbsoluteAltitude`, `RelativeAltitude`, `GimbalInfo`
  — <https://exiftool.org/TagNames/DJI.html>. Se extraen con `exiftool -ee`.
- 🟡 DJI Fly puede generar un archivo **.SRT** junto al vídeo con la telemetría
  por fotograma; en el caso documentado el GPS estaba en el SRT y no en los
  metadatos básicos del MP4 — [SANS ISC diary 31014](https://isc.sans.edu/diary/31014).
  Los campos exactos del SRT del Mini 4 Pro ❓ no se han verificado aquí.

---

### 2.4 Volcado real de dos fotos del usuario (2026-12-03) — ✅ confirmado

Dos JPEG originales del Mini 4 Pro del usuario (48 MP, ≈ 30 MB), leídos con «Ver metadatos de una foto». Coordenadas
y número de serie omitidos a propósito.

- `tiff:Model="FC8482"`, `drone-dji:ProductName="Mini4 Pro"`, `drone-dji:Version="1.6"`.
- Presentes y leídas correctamente por `exif.js`: `GpsLatitude`, `GpsLongitude`, `AbsoluteAltitude`,
  `RelativeAltitude`, `GimbalRollDegree`, `GimbalYawDegree`, `GimbalPitchDegree`, `FlightRollDegree`,
  `FlightYawDegree`, `FlightPitchDegree`.
- También presentes: `GpsStatus="Normal"`, `AltitudeType="GpsFusionAlt"`, `SurveyingMode="0"`,
  `ShutterType="Electronic"`, `SensorTemperature`, `WhiteBalanceCCT`, `SensorFPS`, `FlightXSpeed/YSpeed/ZSpeed`
  (0.0 en ambas fotos, tomadas en estacionario).
- **La altitud absoluta no es fiable**: en las dos fotos `AbsoluteAltitude − RelativeAltitude` da 347,4 m, pero el
  terreno oficial (swissALTI3D) en ese punto está a 481,3 m: ≈ 134 m de diferencia. `RelativeAltitude` (barómetro,
  respecto al despegue) sí es coherente entre fotos. Consecuencias: la app no usa la altitud absoluta para nada
  (comprobado); un modelo procesado sin puntos de control tendrá las cotas absolutas desplazadas, aunque la forma y
  las medidas relativas no dependen de ello. Para cotas absolutas hay que ajustar con el terreno oficial o con GCP.
- `ShutterType="Electronic"` confirma obturador rodante: volar despacio en mapeo.

## 3. GSD: fórmula y tabla

### 3.1 Fórmula

```
GSD [cm/px] = (ancho_sensor [mm] × altura [m] × 100) / (focal_real [mm] × ancho_imagen [px])
huella_ancho [m] = ancho_sensor × altura / focal
huella_alto  [m] = alto_sensor  × altura / focal
```

### 3.2 Valores usados (y por qué)

| Parámetro | Valor usado | Origen |
|---|---|---|
| Ancho × alto de sensor | **9,6 × 7,2 mm** | 🟡 valor de consenso de FlyPath y drone-tm; coherente con 2,4 µm × 4032 px = 9,68 mm (✅ dato de píxel de DJI) |
| Focal real | **6,72 mm** | 🟡 EXIF de fotos reales |
| Ancho de imagen | 4032 px (12 MP) / 8064 px (48 MP) | 🟡 / ✅ |

**Incertidumbre honesta: ±2–3 %.** Con 6,72 mm el FOV diagonal sale 83,5°, no
los 82,1° oficiales; con 6,9 mm sale 82,0° (cuadra con DJI) pero no con el
EXIF. Ninguna combinación publicada cuadra con todo a la vez, y además el JPEG
lleva corrección de distorsión aplicada. El GSD **real** lo fija la
autocalibración de OpenDroneMap, no esta tabla.

### 3.3 Tabla (nadir, terreno plano)

| Altura AGL | GSD 12 MP | GSD 48 MP | Huella (ancho × alto) |
|---:|---:|---:|---:|
| 20 m | 0,71 cm/px | 0,35 cm/px | 28,6 × 21,4 m |
| 30 m | 1,06 | 0,53 | 42,9 × 32,1 m |
| 40 m | 1,42 | 0,71 | 57,1 × 42,9 m |
| 50 m | 1,77 | 0,89 | 71,4 × 53,6 m |
| 60 m | 2,13 | 1,06 | 85,7 × 64,3 m |
| 80 m | 2,83 | 1,42 | 114,3 × 85,7 m |
| 100 m | 3,54 | 1,77 | 142,9 × 107,1 m |
| 120 m | 4,25 | 2,13 | 171,4 × 128,6 m |

Rango según el juego de constantes, a 100 m y 12 MP: **3,45 cm** (9,6 mm /
6,9 mm, FlyPath) · **3,54 cm** (esta tabla) · **3,58 cm** (drone-tm) ·
**3,63 cm** (constantes actuales de `src/lib/mission.js`: 9,8 mm / 6,7 mm).

> **Sobre los 48 MP:** el sensor es Quad Bayer. El GSD nominal se divide por
> dos, pero la resolución real no se duplica. Pixpro, tras comparar ambos
> modos en nadir, recomienda 12 MP «nueve de cada diez veces» 🟡
> (<https://www.pix-pro.com/mini4pro-waypoints>). Además el intervalo mínimo
> sube a 5 s y la lectura del rolling shutter casi se triplica (58 ms).

---

## 4. Qué precisión esperar sin RTK

### 4.1 Cuatro conceptos que no hay que mezclar

| Concepto | Qué es | De qué depende |
|---|---|---|
| **GSD** | Tamaño de un píxel en el suelo | Altura, focal, sensor. Es geometría, no exactitud |
| **Resolución real** | Detalle más pequeño que se distingue | GSD + nitidez + desenfoque de movimiento + Quad Bayer + compresión. Siempre peor que el GSD |
| **Precisión relativa** | Error al medir una distancia *dentro* del modelo | Solape, geometría de la red, calibración de cámara. Es lo que importa para medir una fachada o un acopio |
| **Exactitud absoluta** | Error de posición respecto a un sistema oficial (LV95 / LN02) | GNSS del dron o, si se usan, los GCP |

### 4.2 Estudios publicados (drones de consumo comparables)

**No se encontró ningún artículo revisado por pares que evalúe específicamente
el Mini 4 Pro ni el Mini 3 Pro** ❓. Lo más cercano son estudios con el Mini 2
(mismo segmento < 250 g, sensor menor de 1/2,3") y cifras de blogs comerciales.

| Estudio | Dron y condiciones | Resultado en puntos de chequeo | Estado |
|---|---|---|---|
| Mugnai & Tucci (2022), *Remote Sensing* 14(3):726 — <https://www.mdpi.com/2072-4292/14/3/726> | DJI Mini 2, 60 m AGL, GSD 2,1 cm, 15 GCP + 12 chequeo, Metashape | Horizontal **3,6 cm**, vertical **4,7 cm**, 3D 5,9 cm (≈1,7× y 2,2× GSD) | 🟡 revisado por pares |
| ídem | DJI Mini 2, 30 m AGL, GSD 1,0 cm | Horizontal 5,8 cm, vertical 7,7 cm, 3D 9,7 cm — **peor que a 60 m**; los autores lo achacan a la geometría de la red de cámaras | 🟡 |
| Barbosa, Fargas & Narciso (2024), *ISPRS Archives* XLVIII-4/W8-2023 — <https://doi.org/10.5194/isprs-archives-XLVIII-4-W8-2023-31-2024> | DJI Mini 2, 80 m, GSD 2,58 cm, solapes 80/80, 8 m/s, 17 dianas | Horizontal **2,5 cm**, vertical **20,6 cm** (el Phantom 4 Pro V2 en el mismo vuelo: 2,4 cm y 3,6 cm) | 🟡 revisado por pares |
| SUAS News (2023), caso con Mini 3 Pro + Litchi + GCP GNSS + Pix4Dmapper — <https://www.suasnews.com/2023/11/precision-mapping-with-the-dji-mini-3-pro-and-litchi/> | Mini 3 Pro (mismo sensor 1/1,3" que el Mini 4 Pro) | RMSE 18,6 mm declarado | 🟡 nota de prensa de un distribuidor, **no** es un ensayo independiente |
| Guías comerciales (aerocartwright, rangepointgeo) | Mini 4 Pro con 6 GCP a 60 m | 5–8 cm horizontal según una; ~2 cm horizontal / 2,8 cm vertical según otra | 🟡 se contradicen entre sí y no citan estudio — <https://aerocartwright.com/library/dji-mini-mapping-accuracy-benchmarks/> |

**Lectura prudente para el arquitecto:**
- Con GCP bien medidos y repartidos, y vuelo correcto, lo documentado para esta
  clase de dron es **~3–6 cm en planta**. 🟡
- **La cota es el punto débil**: el vertical va de ~5 cm a ~20 cm según el
  estudio. No prometer volúmenes ni cotas «centimétricas» sin puntos de
  chequeo independientes en cada proyecto.
- La regla habitual «1–2× GSD en planta y 1–3× GSD en cota» encaja con Mugnai &
  Tucci, pero Barbosa et al. muestra un vertical de 8× GSD. ❓ No se pudo abrir
  la fuente primaria de esa regla (el artículo de Sanz-Ablanedo et al. 2018,
  <https://www.mdpi.com/2072-4292/10/10/1606>, sobre número y reparto de GCP,
  estaba inaccesible el día de la consulta).

### 4.3 Sin GCP

- ❓ **No hay cifra publicada de exactitud absoluta del geoetiquetado del
  Mini 4 Pro.** El ±0,5 m de la ficha es estabilidad en estacionario.
- Lo razonable para un GNSS de consumo sin correcciones es **orden de metros en
  planta y peor en cota** (❓ estimación general, no medida para este modelo).
  Barbosa et al. señalan expresamente el error en Z elevado del Mini 2 🟡.
- La **precisión relativa** (medir una longitud dentro del modelo) es mucho
  mejor que la absoluta, pero sin GCP ni barra de escala **no queda
  demostrada**: la escala del modelo depende entonces solo del GNSS del dron.
  Recomendación: como mínimo, medir en obra dos o tres distancias con cinta o
  distanciómetro láser y usarlas como comprobación.

### 4.4 Rolling shutter

- 🟡 El Mini 4 Pro está en la tabla de rolling shutter de ODM (21 ms a 12 MP,
  58 ms a 48 MP) — [`rollingshutter.py`](https://github.com/OpenDroneMap/ODM/blob/master/opendm/rollingshutter.py).
- 🟡 Vautherin et al. (2016), *ISPRS Annals* III-3, 139 —
  <https://doi.org/10.5194/isprs-annals-III-3-139-2016>: con drones de consumo
  en rejilla, modelar el rolling shutter mejora de forma significativa la
  exactitud en puntos de validación a velocidades altas (8 m/s); aun así el
  obturador global sigue siendo superior.
- Desplazamiento durante la lectura = `velocidad × tiempo_de_lectura / GSD`
  (cálculo propio con los 21 ms / 58 ms de ODM):

| Velocidad | 40 m, 12 MP | 60 m, 12 MP | 100 m, 12 MP | 60 m, 48 MP |
|---:|---:|---:|---:|---:|
| 3 m/s | 4,4 px | 3,0 px | 1,8 px | 16 px |
| 5 m/s | 7,4 px | 4,9 px | 3,0 px | 27 px |
| 8 m/s | 11,9 px | 7,9 px | 4,7 px | 44 px |

**Mitigación:**
1. Volar despacio, o **parar en cada foto** (lo que hace una misión con un
   waypoint por foto y parada en el punto).
2. ✅ Activar `--rolling-shutter` en ODM: «If the camera has a rolling shutter
   and the images were taken in motion, you can turn on this option to improve
   the accuracy of the results» —
   <https://docs.opendronemap.org/arguments/rolling-shutter/>. ODM toma el
   tiempo de lectura de su tabla según marca/modelo del EXIF.
3. No usar 48 MP en movimiento.
4. Obturación rápida (p. ej. 1/400 s o más corta) para el desenfoque de
   movimiento, que es un problema distinto del rolling shutter. 🟡 Un test con
   Mini 5 Pro al anochecer obtuvo 1/8–1/10 s en automático y fotos unas siete
   veces menos nítidas que con 1/400 s fijo —
   <https://www.anleggtech.no/en/mini5planner/guides/mini-5-pro-grid-mapping-dji-fly>.

### 4.5 Efecto cúpula («doming» / «bowl»)

- 🟡 James & Robson (2014), *Earth Surface Processes and Landforms* 39(10),
  <https://doi.org/10.1002/esp.3609>: los bloques de fotos casi paralelas
  (rejilla nadir) con autocalibración producen una deformación sistemática en
  cúpula por error en la distorsión radial; se nota sobre todo cuando no hay
  puntos de control en el ajuste. Resumen de los autores en EGU 2014:
  <https://meetingorganizer.copernicus.org/EGU2014/EGU2014-3120.pdf>.
- **Mitigación documentada:** añadir **imágenes oblicuas** (los autores lo
  proponen expresamente para multirrotores), rejilla **cruzada**, y **GCP
  repartidos por el borde y el interior**.
- 🟡 Dato práctico reciente con Mini 5 Pro: solo nadir dio volúmenes un
  3,4–5,5 % altos; añadiendo rejilla cruzada y fotos a −45° quedó dentro de
  ±1 % — <https://www.anleggtech.no/en/mini5planner/guides/mini-5-pro-grid-mapping-dji-fly>.
  Es un único test de un proveedor, con otro dron.

### 4.6 Autocalibración

El Mini 4 Pro no entrega una calibración métrica de fábrica (❓ no se ha visto
`CalibratedFocalLength` en sus fotos, ver 2.2). ODM estima focal, punto
principal y distorsión en cada proyecto. Eso funciona bien con geometría
variada (oblicuas, cruzada, alturas distintas) y mal con una sola pasada nadir
sobre terreno plano.

---

## 5. Normativa suiza esencial (dron < 250 g, clase C0, con cámara)

> Suiza aplica la normativa europea de drones desde el **1 de enero de 2023**.
> Esto es un resumen operativo, **no asesoría legal**. La fuente vinculante es
> el BAZL/OFAC y el mapa de restricciones del día del vuelo.

| Tema | Regla | Estado y fuente BAZL |
|---|---|---|
| Categoría | Abierta, subcategoría **A1** | ✅ <https://www.bazl.admin.ch/en/flight-rules-drones> |
| Registro del operador | **Obligatorio** aunque pese < 250 g, porque lleva cámara. Solo están exentos los < 250 g *sin* cámara, micrófono ni sensor capaz de captar datos personales. Hay que rotular el dron con el número de operador | ✅ <https://www.bazl.admin.ch/en/faq-drones-en> |
| Certificado de piloto | No se exige para < 250 g; el BAZL recomienda encarecidamente hacer al menos la formación A1/A3 | ✅ página A1 < 250 g del BAZL (texto visto en el resultado de búsqueda; la URL directa <https://www.bazl.admin.ch/bazl/en/home/drohnen/open1/bis_250.html> devolvía 404 el día de la consulta) |
| Edad mínima | 12 años en categoría abierta (menores, con supervisión de alguien > 16) | ✅ FAQ |
| Altura máxima | **120 m sobre el punto más cercano del terreno**. Junto a un obstáculo: hasta 15 m por encima de él, con permiso del propietario | ✅ FAQ / flight-rules |
| Línea de vista | VLOS siempre; BVLOS no permitido en abierta | ✅ flight-rules |
| Personas no implicadas | Con C0 / < 250 g **se permite sobrevolar** personas no implicadas | ✅ <https://www.bazl.admin.ch/drones-campaign> |
| Concentraciones de personas | **Prohibido** sobrevolarlas en categoría abierta | ✅ flight-rules |
| Remote ID | Los C0 están **exentos** | ✅ drones-campaign |
| Vuelo nocturno | Permitido en VLOS; activar luz verde intermitente | ✅ FAQ |
| Seguro | RC obligatoria con suma ≥ **CHF 1 millón** para drones de **más de 250 g**. Para los más ligeros el BAZL lo **recomienda**, no lo exige | ✅ FAQ |
| Mapa de restricciones | <https://map.geo.admin.ch> tema «aviation», capa `ch.bazl.einschraenkungen-drohnen`. «Must be consulted before each flight». Incluye CTR, perímetros de aeródromos, prisiones, reservas de fauna, centrales nucleares, zonas militares, infraestructuras de energía y gas, y restricciones cantonales | ✅ <https://www.bazl.admin.ch/en/geographical-flight-restrictions> |
| Quién autoriza en zona restringida | La autoridad competente de cada zona (aparece al pulsar la zona en el mapa), **no** el BAZL | ✅ ídem |
| DABS / NOTAM | Hay que respetar las restricciones del boletín diario DABS | ✅ ídem |
| Zonas cantonales | Los cantones pueden dictar normas para drones < 25 kg (art. 34 de la ordenanza OSCA/VLK) | ✅ leyenda oficial de la capa: <https://api3.geo.admin.ch/rest/services/api/MapServer/ch.bazl.einschraenkungen-drohnen/legend?lang=en> |
| Regla de 5 km de aeródromos | La FAQ del BAZL menciona la «zona de 5 km» en relación con drones de **más de 250 g** (los aeródromos pueden cobrar la autorización). | ❓ **No se encontró un texto del BAZL que diga expresamente qué aplica a un dron < 250 g dentro de esos 5 km ni dentro de una CTR.** Mirar siempre la zona concreta en el mapa y sus condiciones |
| Privacidad | Hay que respetar la esfera privada: no fotografiar ni filmar a desconocidos, no volar bajo sobre propiedad ajena sin consentimiento. Autoridad: PFPDT/FDPIC | ✅ FAQ / flight-rules |
| Prioridad | Ceder siempre el paso a aeronaves tripuladas; aterrizar si hay servicios de emergencia actuando cerca | ✅ flight-rules |

**Tres avisos prácticos para este equipo**
1. Con la **batería Plus** el dron supera 249 g ✅ (manual): deja de ser C0 y
   entra el seguro obligatorio. En Europa además no se vende ✅.
2. La altura de un waypoint en DJI Fly es **relativa al punto de despegue**
   ✅ (manual), mientras que el límite legal es 120 m sobre el terreno bajo el
   dron. En ladera no son lo mismo.
3. Que DJI Fly deje despegar no significa que sea legal: el sistema GEO de DJI
   «may not fully comply with local laws» ✅ (manual). Manda el mapa del BAZL.

---

## 6. Fuentes que no se pudieron abrir

Para que nadie tome por verificado lo que no lo está:

- `mavicpilots.com` (hilo «Waypoints: how to back up, export, import»), `support.dronelink.com`, `help.dronedeploy.com`, `support.dronesmadeeasy.com` y `sdk-forum.dji.net` devolvieron 403 o exigían sesión. Lo que se cita de ellos procede del extracto del buscador y está marcado 🟡.
- `mdpi.com/2072-4292/10/10/1606` (Sanz-Ablanedo 2018) estaba en mantenimiento.
- El foro de ExifTool estaba caído.
- No se localizó ningún volcado XMP público de una foto del Mini 4 Pro.
