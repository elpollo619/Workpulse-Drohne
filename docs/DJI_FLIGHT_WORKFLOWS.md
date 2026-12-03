# Flujos de campo — DJI Mini 4 Pro + DJI RC 2

> **Nota (v0.2, 2026-12-03):** la app ya genera el KMZ en el dialecto nativo de DJI Fly
> ([DJI_WPML_NATIVE.md](DJI_WPML_NATIVE.md)), con trazado recto o curvo y el formato anterior como alternativa.
> Donde este documento dice que «nuestro KMZ no es nativo», se refiere a la v0.1. Sigue sin validar en vuelo.


> **Fecha de consulta: 2026-12-03.** Versiones vigentes ese día ✅: aeronave
> v01.00.1200, RC 2 v10.00.0900, DJI Fly v1.21.18
> ([notas de versión](https://terra-1-g.djicdn.com/6189933d30024fc1b331bffe4fe41837/mini-4-pro/RN/20261113/DJI_Mini_4_Pro_Release_Notes_EN.pdf)).
>
> **Leyenda** — ✅ confirmado (doc oficial) · 🟡 reportado por la comunidad ·
> ❓ sin verificar · ❌ no compatible.
>
> **Ninguno de estos flujos ha sido probado por nosotros con este equipo.**
> Están armados con documentación oficial y con informes de terceros. Cada
> flujo termina con una lista de «pendiente de prueba en campo». Hasta
> completarla, trátalo como experimental.
>
> Contexto técnico: [DJI_MINI_4_PRO.md](DJI_MINI_4_PRO.md) y
> [DJI_COMPATIBILITY.md](DJI_COMPATIBILITY.md).

## Qué flujo usar

| Necesidad | Flujo | Madurez |
|---|---|---|
| Rejilla nadir automática sobre una parcela | **(a)** KMZ sustituido en DJI Fly | 🟡 método comunitario, activo en 2026 |
| Lo mismo, sin tocar archivos del mando, o si (a) falla | **(b)** Rejilla manual asistida con Timed Shot | ✅ usa solo funciones documentadas |
| Fachadas / modelo 3D de un edificio | **(c)** Órbita o POI | ✅ con funciones nativas · ❓ con nuestro KMZ |
| Libro de vuelos, traza real | **(d)** Registros de vuelo a CSV | 🟡 |

Antes de cualquiera: mapa de restricciones del BAZL
(<https://map.geo.admin.ch>, capa `ch.bazl.einschraenkungen-drohnen`) ✅,
operador registrado y dron rotulado ✅, 120 m sobre el terreno ✅, VLOS ✅
([resumen normativo](DJI_MINI_4_PRO.md#5-normativa-suiza-esencial-dron--250-g-clase-c0-con-cámara)).

---

## (a) Misión KMZ sustituida dentro de DJI Fly

### Qué es

DJI Fly no importa rutas («does not support KML flight route import» ✅
[soporte DJI](https://support.dji.com/help/content?customId=en-us03400007343&spaceId=34&re=US&lang=en&documentType=artical&paperDocType=paper)).
El método es crear una misión «hueco» y sobrescribir su archivo `.kmz` 🟡.
DJI no lo ofrece ni lo soporta y una actualización puede romperlo.

### Requisitos

- Mini 4 Pro enlazado con el RC 2, sesión iniciada en DJI Fly.
- Ordenador con cable USB-C **de datos**. Windows: Explorador de archivos.
  Mac: OpenMTP 🟡. Linux: `jmtpfs`/libmtp (el RC 2 aparece como dispositivo
  desconocido `2ca3:1021` pero el modo Android genérico funciona 🟡
  [Akamel01](https://github.com/Akamel01/drone-survey/blob/HEAD/docs/research/rc2-native-mission-2026-09-12.md)).
- El KMZ generado por la app.
- Hora del RC 2 en automático (evita fechas erróneas en las fotos 🟡
  [Altamira](https://altamiradrones.com/guides/planning-flights-dji-mini-5-pro/)).

### Pasos

1. **Crear el hueco.** En DJI Fly > vista de cámara > Waypoint Flight ✅, fija
   2–3 waypoints en el mapa y pulsa *Save and Exit* ✅. Ponle un nombre
   reconocible. **Un hueco nuevo por cada ruta**; no reutilices uno ya volado
   🟡 ([Mini5Planner](https://www.anleggtech.no/en/mini5planner/guides/mini-5-pro-grid-mapping-dji-fly)).
2. **Conectar.** USB-C al ordenador; en el mando desliza hacia abajo y elige
   *File Transfer* 🟡.
3. **Ir a la carpeta** 🟡:
   `DJI RC 2 > Internal shared storage > Android > data > dji.go.v5 > files > waypoint`
4. **Localizar el hueco.** Cada misión es una carpeta con nombre UUID. Abre la
   de fecha de modificación más reciente; puedes confirmarlo con la miniatura
   en `waypoint/map_preview/<UUID>/` 🟡
   ([Litchi Utilities](https://www.litchiutilities.com/docs/import.php)).
5. **Copia de seguridad.** Copia `<UUID>.kmz` original al ordenador.
6. **Sustituir.** Renombra tu archivo exactamente a `<UUID>.kmz` (ojo con
   `.kmz.kmz`), borra el original del mando y copia el tuyo.
7. **Comprobar el tamaño** del archivo copiado: una copia MTP interrumpida
   puede dejar 0 bytes 🟡 (Altamira).
8. **Expulsar y desconectar. Forzar el cierre de DJI Fly** y reabrirlo 🟡
   ([DronePoint](https://dronepoint.app/blog/import-kmz-dji-fly)).
9. **Abrir la misión** desde la biblioteca. **No pulses guardar ni edites
   nada**: solo abrir y revisar. Con rutas rectas, DJI Fly desordena los
   waypoints al re-guardar 🟡
   ([FlyPath #13](https://github.com/dronnix-io/FlyPath/issues/13), reproducido
   con Mini 4 Pro + RC 2).
10. **Revisar en el mapa** antes de despegar: forma de la ruta, número de
    waypoints, altitudes, y en la pantalla de parámetros *End of Flight* y
    *On Signal Lost* ✅ (manual). No des por hecho que respeta los del archivo 🟡.
11. **Volar.** Despega junto al primer waypoint (las alturas son relativas al
    despegue ✅). Pulsa *GO*. El dron debe estar a menos de 10 km del primer
    punto ✅.

**Alternativa sin ordenador (microSD)** 🟡 — descrita por
[Litchi Utilities](https://www.litchiutilities.com/docs/import.php) y
[WaypointMap](https://www.waypointmap.com/Home/Tutorial): copia el KMZ a una
microSD, insértala en el RC 2, abre el explorador de archivos del mando
(deslizar hacia abajo > *explore*), renombra y sustituye igual que arriba.
❓ No verificado con el firmware actual.

### Durante el vuelo

- **Pausa = botón de pausa de vuelo** ✅. El stick de cabeceo **no cancela**:
  cambia la velocidad ✅ (manual). Esto corrige lo que dice
  `docs/PLAN-DE-VUELO.md`.
- Con evitación de obstáculos en Bypass o Brake, el dron frena y se queda en
  estacionario si detecta algo ✅.
- Mantén VLOS ✅.

### Riesgos

| Riesgo | Detalle |
|---|---|
| Formato no nativo | Nuestro KMZ lleva solo `waylines.wpml` con namespace `dji.com`; DJI Fly escribe `template.kml` + `waylines.wpml` con `http://www.uav.com/wpmz/1.0.2` 🟡. Puede cargar, cargar vacío, o comportarse distinto ❓ |
| Misión vacía o que no aparece | Nombre de archivo o carpeta que no coincide; DJI Fly abierto en segundo plano; archivo de 0 bytes 🟡 |
| Ruta desordenada | Guardar en el mando o sincronizar por la nube una ruta recta 🟡 |
| Fin de misión distinto del esperado | Un usuario vio al dron quedarse sobre el último punto disparando 🟡 (Mini5Planner) |
| Altura | Relativa al despegue ✅; despegar en alto puede dar alturas casi nulas sobre el terreno más abajo. DJI Fly rechaza < 2 m 🟡 |
| Fotos perdidas | La cámara no dispara más rápido que cada 2 s (12 MP) / 5 s (48 MP) ✅. Waypoints muy juntos pierden fotos 🟡 ([foro Litchi](https://forum.flylitchi.com/t/lichi-hub-waypoint-flight-pictures-at-wrong-spots/28578), Mini 5 Pro) |
| Demasiados waypoints | Máx. 200 ✅; reportes de fallo cerca del máximo 🟡 |
| Primera foto oblicua | Si el gimbal aún está girando a −90° cuando se dispara 🟡 (FlyPath) |
| Disparo por intervalo en el archivo | DJI Fly no lo ejecuta 🟡 ([FlyPath #3](https://github.com/dronnix-io/FlyPath/issues/3)) |
| Actualización | Firmware v10.00.0900 del RC 2 y DJI Fly 1.21.18 son del 2026-11-13; ❓ nadie documenta el método con ellos |

### Pendiente de prueba en campo

- [ ] ¿DJI Fly 1.21.18 en el RC 2 **abre** nuestro KMZ tal cual (solo
      `waylines.wpml`, namespace `dji.com`)? Si no: generar el dialecto nativo
      (dos archivos, `uav.com`, grupos `parallel`).
- [ ] Extraer un KMZ nativo del propio RC 2 (paso 5) y **compararlo campo a
      campo** con el nuestro. Es la prueba más barata y la que más aclara:
      confirma `droneEnumValue`, namespace y estructura para *este* dron.
- [ ] Leer `waypoint/capability/*.json` del RC 2 con el Mini 4 Pro conectado:
      límites reales de velocidad y de gimbal.
- [ ] Vuelo de prueba con 6–10 waypoints en campo abierto: ¿vuela recto, para
      en cada punto, dispara una foto por punto, gimbal a −90° desde la primera?
- [ ] Contar fotos en la tarjeta frente a waypoints.
- [ ] ¿Qué hace al terminar: lo del archivo (`goHome`) o lo de la app?
- [ ] ¿Cuántos waypoints aguanta de verdad (50, 100, 150, 200)?
- [ ] ¿Funciona la vía microSD con el firmware actual?
- [ ] ¿La sincronización en la nube altera la misión sustituida?

---

## (b) Rejilla manual asistida con disparo por intervalo

### Qué es

Volar las pasadas a mano (o con una ruta de pocos waypoints) con la cámara en
**Timed Shot**. Solo usa funciones documentadas por DJI, así que es el plan B
fiable, y el plan A si la sustitución de KMZ falla.

### Requisitos

- Modo de foto **Timed Shot** ✅ (manual: Single, AEB, Burst, Timed Shot).
- Intervalos disponibles ✅: 12 MP → 2/3/5/7/10/15/20/30/60 s;
  48 MP → 5/7/10/15/20/30/60 s
  ([specs](https://www.dji.com/mini-4-pro/specs)).
- microSD rápida. Si quieres DNG, comprueba antes que el intervalo se sostiene ❓.
- Rejilla dibujada en la app como referencia visual (líneas y separación).

### Cálculo: velocidad máxima para un solape frontal dado

`separación = huella_alto × (1 − solape)` y `v_máx = separación / intervalo`,
con la huella de [DJI_MINI_4_PRO.md §3](DJI_MINI_4_PRO.md) (sensor 9,6 × 7,2 mm,
focal 6,72 mm; ±3 %). El lado **corto** de la foto va en el sentido de avance.

**Solape frontal 80 %**

| Altura | Separación entre fotos | v máx. a 2 s (12 MP) | v máx. a 3 s (12 MP) | v máx. a 5 s (48 MP) |
|---:|---:|---:|---:|---:|
| 30 m | 6,4 m | 3,2 m/s | 2,1 m/s | 1,3 m/s |
| 40 m | 8,6 m | 4,3 m/s | 2,9 m/s | 1,7 m/s |
| 50 m | 10,7 m | 5,4 m/s | 3,6 m/s | 2,1 m/s |
| 60 m | 12,9 m | 6,4 m/s | 4,3 m/s | 2,6 m/s |
| 80 m | 17,1 m | 8,6 m/s | 5,7 m/s | 3,4 m/s |
| 100 m | 21,4 m | 10,7 m/s | 7,1 m/s | 4,3 m/s |
| 120 m | 25,7 m | 12 m/s (tope del modo N) | 8,6 m/s | 5,1 m/s |

**Solape frontal 70 %** (mínimo razonable): multiplica las velocidades por 1,5.

**Separación entre pasadas** (solape lateral 70 %): `huella_ancho × 0,3` →
30 m: 12,9 m · 40 m: 17,1 m · 60 m: 25,7 m · 80 m: 34,3 m · 100 m: 42,9 m.

**No vueles al máximo de la tabla.** A 5 m/s y 60 m el rolling shutter ya
desplaza ~5 px durante la lectura a 12 MP, y ~27 px a 48 MP (cálculo con los
tiempos de lectura de
[ODM](https://github.com/OpenDroneMap/ODM/blob/master/opendm/rollingshutter.py) 🟡).
Recomendación: **12 MP, 2–3 s, 3–5 m/s** y `--rolling-shutter` activado en ODM ✅
(<https://docs.opendronemap.org/arguments/rolling-shutter/>). Pixpro, tras
probar el Mini 4 Pro, recomienda 3 s y 2–7 m/s a 12 MP, y obtuvo 5 s / 2,5 m/s
a 48 MP para 80 % 🟡 (<https://www.pix-pro.com/mini4pro-waypoints>).

### Pasos — variante B1, totalmente manual

1. En la app, dibuja el polígono y anota: altura, separación entre pasadas,
   velocidad e intervalo.
2. En DJI Fly: foto 12 MP 4:3, JPEG (o JPEG+DNG si lo has validado), modo
   **Pro** con obturación fija rápida (p. ej. 1/400 s o más corta) e ISO
   automático 🟡 (Mini5Planner), balance de blancos fijo.
3. Despega, sube a la altura de vuelo, gimbal a −90°.
4. Colócate al inicio de la primera pasada, fuera del área (media huella de margen).
5. Inicia **Timed Shot** con el intervalo elegido.
6. Vuela la pasada en línea recta a velocidad constante. **Cruise Control**
   ✅ (función del manual) ayuda a mantenerla.
7. Al final, desplázate lateralmente la separación entre pasadas y vuelve en
   sentido contrario. Usa el mapa del mando como guía.
8. Deja el temporizador corriendo en los giros; sobran fotos, no faltan.
9. Opcional pero muy recomendable contra el efecto cúpula: una segunda rejilla
   **perpendicular** y/o una vuelta con el gimbal a −45…−60° 🟡
   ([James & Robson 2014](https://doi.org/10.1002/esp.3609)).

### Pasos — variante B2, «semi» (ruta automática + Timed Shot manual)

Es el modo «Semi» de FlyPath 🟡
([README](https://github.com/dronnix-io/FlyPath#capture-semi-or-full)):
waypoints **solo en los extremos de cada pasada**, sin acción de foto, y la
cámara en Timed Shot arrancada a mano.

1. Crea la ruta con waypoints en los giros: a mano en el mapa de DJI Fly ✅, o
   con un KMZ por el flujo (a).
2. Velocidad global = la de la tabla. Gimbal −90°.
3. Despega, pulsa *GO*, y **al llegar al primer waypoint arranca Timed Shot** 🟡
   (procedimiento de Pixpro con Mini 4 Pro + RC-N2).
4. Deténlo al terminar.

Ventajas: pocos waypoints (lejos del límite de 200) y velocidad constante.
Inconvenientes: con waypoints lejanos y ruta curva, DJI Fly **redondea los
giros en bucles** 🟡 (FlyPath), y vuela en movimiento (rolling shutter).

### Riesgos

- Solape irregular si la velocidad o el rumbo varían (B1).
- Altura sobre el terreno no constante en ladera: el GSD y el solape cambian.
- Desenfoque de movimiento con poca luz.
- Batería: ~34 min nominales ✅; planifica con ~20 min útiles 🟡.

### Pendiente de prueba en campo

- [ ] ¿Se puede **arrancar y mantener Timed Shot durante un Waypoint Flight en
      el RC 2**? (Reportado con RC-N2 🟡; con RC 2 ❓.)
- [ ] ¿El intervalo de 2 s se sostiene de verdad en JPEG? ¿Y en JPEG+DNG?
      Medirlo con las marcas de tiempo EXIF de 100 fotos.
- [ ] ¿El de 5 s a 48 MP se sostiene?
- [ ] Solape real conseguido: procesar un vuelo en ODM y mirar el informe.
- [ ] Comparar el mismo terreno con y sin `--rolling-shutter`.

---

## (c) Fachadas: órbita y POI

### Opciones

| Opción | Cómo | Estado |
|---|---|---|
| **C1. Waypoint Flight nativo con POI** | Waypoints alrededor del edificio, todos enlazados a un POI, *Take Photo* en cada uno | ✅ todo documentado en el manual |
| **C2. KMZ de órbita de la app** | `planOrbit()` → KMZ → flujo (a) | ❓ no probado |
| **C3. Hyperlapse Circle guardando originales** | Hyperlapse > Circle, con «guardar fotos originales» activado | ✅ la función existe (manual) · 🟡 Pixpro combinó una órbita en hyperlapse con una rejilla nadir para una malla 3D |
| **C4. Manual con Timed Shot** | Rodear el edificio a mano con Timed Shot | ✅ |

### C1 — pasos (recomendado para empezar)

1. Despega y colócate frente a la fachada a la distancia de trabajo.
2. Waypoint Flight > fija el primer waypoint **volando hasta el sitio**: así se
   guardan posición, altura, rumbo e inclinación reales ✅ (el manual lo
   recomienda frente a fijarlos en el mapa).
3. Rodea el edificio fijando un waypoint cada 15–20° de giro.
4. Pestaña POI: fija un POI en el centro del edificio y dale **altitud** (la
   del punto al que quieres que mire la cámara) ✅.
5. Enlaza todos los waypoints al POI ✅.
6. En cada waypoint: *Camera Action = Take Photo* ✅ y, si las fotos salen
   movidas o faltan, *Hovering Time* 1–2 s ✅.
7. Repite a otra altura (fachada baja, aleros, cubierta en oblicuo).
8. Velocidad global baja (1–2 m/s).

**Limitación clave ✅:** al enlazar un POI, rumbo e inclinación «will be reset
to toward the POI» (manual). **No se puede combinar POI con una inclinación
fija**; el encuadre vertical se controla con la altitud del POI.

### C2 — lo que hace nuestra órbita y lo que falta comprobar

`planOrbit()` genera tres niveles con rumbo `smoothTransition` hacia el centro
y una acción `gimbalRotate` + `takePhoto` por waypoint.

- 🟡 `smoothTransition` con ángulo por punto aparece en archivos nativos de DJI
  Fly ([notas de dronemap](https://github.com/zhongyuqianlaw-alt/dronemap/blob/HEAD/docs/wpml_notes.md)).
- 🟡 La inclinación se toma de las **acciones** de gimbal, no del campo por
  waypoint (Akamel01); nuestra órbita ya usa acciones.
- ❓ Nuestro grupo usa `sequence` (gimbal, luego foto); los nativos usan `parallel`.
- ❓ Con oblicuas, un proveedor observó que el gimbal no siempre mantenía el
  ángulo programado (Mini 5 Pro, 🟡 Altamira).
- 72 waypoints por órbita completa (3 × 24): dentro del límite de 200.

### Riesgos específicos de fachada

- **GNSS degradado junto a edificios** ✅: el manual pide despegar a más de
  10 m de edificios para que el punto de origen sea fiable. Una órbita de 15 m
  de radio vuela justo en esa zona.
- **Evitación de obstáculos**: frena y aborta el avance ✅. Árboles, andamios,
  grúas y cables son el caso típico en obra; los cables finos pueden no detectarse.
- **Ruta curva entre waypoints** ✅: la altitud puede bajar por debajo de la de
  los waypoints. Cuidado con cubiertas y antenas.
- **Privacidad** ✅: las fachadas tienen ventanas y vecinos. Avisar y encuadrar
  con criterio (FAQ del BAZL).
- **Sobrevuelo**: con C0 se puede sobrevolar a personas no implicadas, pero no
  concentraciones ✅.

### Pendiente de prueba en campo

- [ ] C1 completo en un edificio aislado: ¿todas las fotos, todas apuntando al POI?
- [ ] C2: ¿DJI Fly respeta rumbo e inclinación por waypoint de nuestro KMZ?
- [ ] ¿El gimbal llega al ángulo antes de disparar? Si no, añadir `hover` o
      pasar a grupos `parallel` con una espera.
- [ ] C3: ¿el hyperlapse Circle guarda los originales en JPEG a resolución
      completa y con GPS en el EXIF? ¿Cuál es su intervalo mínimo? ❓
- [ ] Radio mínimo utilizable antes de que la evitación de obstáculos frene.
- [ ] Calidad del posicionamiento GNSS a 10–15 m de la fachada.

---

## (d) Sacar los registros de vuelo y convertirlos a CSV

### Qué hay y dónde

| Registro | Ubicación | Estado |
|---|---|---|
| Registro de DJI Fly | RC 2: `Internal shared storage/Android/data/dji.go.v5/files/FlightRecord/DJIFlightRecord_AAAA-MM-DD_[hh-mm-ss].txt` — solo memoria interna, no microSD | 🟡 [Airdata](https://app.airdata.com/wiki/Help/DJI+RC%2C+RC+2%3A+Uploads+for+US+Users), [foro DJI](https://forum.dji.com/thread-314363-1-1.html) |
| Registro interno de la aeronave | Se extrae con DJI Assistant 2 (Consumer Drones Series) | ✅ manual |
| Telemetría del vídeo | Pista `dvtm_Mini4_Pro` en el MP4; archivo `.SRT` si se activan los subtítulos | ✅ [ExifTool](https://exiftool.org/TagNames/DJI.html) / 🟡 |
| EXIF/XMP de cada foto | En el propio JPEG/DNG | ver [DJI_MINI_4_PRO.md §2](DJI_MINI_4_PRO.md) |

El `.txt` **no es texto**: es binario y, desde la versión 13 del formato, va
cifrado con AES 🟡
([dji-log-parser](https://github.com/lvauvillier/dji-log-parser/blob/master/docs/encryption.md)).

### Pasos — copiar los registros

1. RC 2 por USB-C al ordenador, modo *File Transfer* (Mac: OpenMTP).
2. Navega a `…/dji.go.v5/files/FlightRecord/`.
3. Copia los `DJIFlightRecord_*.txt` al ordenador. No se pueden arrastrar
   directamente del mando a una web 🟡 (Airdata).
4. Si la carpeta no aparece: prueba otro cable (algunos solo cargan), retira la
   microSD del mando, reinicia el ordenador tras instalar OpenMTP 🟡. En casos
   raros los registros están en la raíz de la memoria interna 🟡.

### Vía 1 — Airdata UAV (la más simple)

1. Cuenta en <https://app.airdata.com>.
2. *Manual Upload* y arrastra los `.txt` 🟡.
3. Abre el vuelo y descarga el CSV 🟡 (lo describen usuarios de mavicpilots;
   ❓ no se comprobó qué plan de Airdata lo permite hoy).
4. Importa el CSV en la app (📒 Importar registro de vuelo).

Contras: los datos de vuelo salen a un tercero en EE. UU.; depende de su plan
de precios.

### Vía 2 — `dji-log-parser`, local y de código abierto

1. Crea una clave de app en <https://developer.dji.com/user> → *CREATE APP* →
   tipo **Open API** → activa por correo → copia la *App Key* 🟡.
2. Descarga el binario `dji-log` desde
   <https://github.com/lvauvillier/dji-log-parser/releases>.
3. Convierte:
   ```
   dji-log --api-key TU_CLAVE --csv vuelo.csv --kml traza.kml DJIFlightRecord_2026-12-03_[10-15-00].txt
   ```
   (La sintaxis de la clave es la del README del proyecto; confírmala con
   `dji-log --help`.) Exporta JSON, CSV, GeoJSON, KML y GPX 🟡.
4. Guarda los *keychains* para no depender de la red:
   `--save-keychains keychains.json`, y luego `--keychains keychains.json` 🟡.

Contras: el descifrado hace **una llamada a la API de DJI** por registro; hace
falta cuenta de desarrollador de DJI.

### Vía 3 — dentro de la propia app (idea de diseño, no implementada)

Existe `dji-log-parser-js`, el mismo parser compilado a WebAssembly, que
funciona en navegador 🟡. Permitiría importar el `.txt` directamente en la PWA
sin pasar por Airdata.

- ❓ No se ha comprobado que la llamada a la API de *keychains* de DJI funcione
  desde un navegador (CORS).
- ❓ No se ha comprobado la versión de registro que escribe DJI Fly 1.21.18 ni
  que el parser (declara soporte 1–14) la cubra.
- La clave de app es del usuario: no debe ir en el código público de GitHub Pages.

### Vía 4 — otros visores

- Flight Reader 🟡 (añadió soporte del Mini 4 Pro; exportación CSV ❓).
- PhantomHelp Log Viewer 🟡 (visor en línea; descarga CSV ❓).

### Vía 5 — telemetría desde el vídeo

- `exiftool -ee -G3 -s VIDEO.MP4` extrae la pista temporizada ✅ (ExifTool).
- Si activas los subtítulos en DJI Fly, cada vídeo genera un `.SRT` 🟡. Formato
  exacto del Mini 4 Pro ❓.
- Útil si se graba vídeo durante el vuelo; no sustituye al registro completo.

### Riesgos

- Los registros contienen posición del piloto, número de serie y cuenta DJI:
  son **datos personales**.
- Dependencia de terceros para descifrar (Airdata o la API de DJI). Si DJI
  cambia el cifrado, las herramientas abiertas tardan en ponerse al día.
- El registro de la app solo cubre lo que el mando recibió: con pérdidas de
  enlace hay huecos.

### Pendiente de prueba en campo

- [ ] ¿Existe y es visible `FlightRecord/` en este RC 2 con firmware v10.00.0900?
- [ ] ¿Qué versión de formato escribe DJI Fly 1.21.18? (`dji-log` la muestra
      sin necesidad de clave: los datos de cabecera no van cifrados 🟡.)
- [ ] ¿`dji-log` descifra un registro de este Mini 4 Pro? ¿Qué columnas trae el
      CSV (lat, lon, altura, velocidad, gimbal, batería)?
- [ ] ¿El importador CSV de la app reconoce esas columnas? ¿Y las del CSV de Airdata?
- [ ] ¿Airdata permite descargar CSV con una cuenta gratuita suiza?
- [ ] ¿La API de *keychains* responde desde un navegador (CORS)?

---

## Orden recomendado de pruebas

1. **En casa, sin volar (30 min):** copiar un KMZ nativo y un registro del
   RC 2; leer `capability/*.json`; `exiftool` sobre una foto y un vídeo.
   Resuelve la mayoría de los ❓ de los tres documentos.
2. **Campo abierto, sin obstáculos:** flujo (a) con 6–10 waypoints.
3. **Mismo sitio:** flujo (b) B1 a 60 m, 12 MP, 2 s, 4 m/s; procesar en ODM con
   `--rolling-shutter`.
4. **Edificio aislado:** flujo (c) C1.
5. Solo después: obra real, con GCP y puntos de chequeo.
