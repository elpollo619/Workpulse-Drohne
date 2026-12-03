# Compatibilidad DJI Mini 4 Pro — mando, app, firmware, SDK

> **Nota (v0.2, 2026-12-03):** los puntos 1, 4, 5 y 6 de la tabla «posibles errores en la app» ya están corregidos
> (formato nativo, óptica 9,6 × 7,2 / 6,72 mm, aviso de intervalo < 2 s, límite de 200 waypoints). Ver
> [AUDIT.md](AUDIT.md).


> **Fecha de consulta: 2026-12-03.** Equipo real del proyecto: **DJI Mini 4 Pro
> + DJI RC 2** (mando con pantalla integrada). El RC-N2 aparece solo como
> alternativa de compra.
>
> **Leyenda** — ✅ confirmado (doc oficial) · 🟡 reportado por la comunidad
> (fuente citada) · ❓ sin verificar · ❌ no compatible.
>
> Regla de este documento: **si no está documentado, no se afirma.** Una
> compatibilidad 🟡 significa «alguien lo ha contado»; hay que repetirla con el
> equipo propio antes de depender de ella.

Versiones vigentes el día de la consulta ✅
([notas de versión DJI, 2026-11-13](https://terra-1-g.djicdn.com/6189933d30024fc1b331bffe4fe41837/mini-4-pro/RN/20261113/DJI_Mini_4_Pro_Release_Notes_EN.pdf)):
aeronave **v01.00.1200** · DJI RC 2 **v10.00.0900** · RC-N2 v01.01.0300 ·
RC-N3 v01.01.0400 · DJI Fly **v1.21.18** (iOS y Android).

---

## 1. Resumen en una tabla

| Capacidad | Mini 4 Pro + **RC 2** | Mini 4 Pro + **RC-N2/N3** + móvil Android |
|---|---|---|
| Volar con DJI Fly | ✅ | ✅ |
| Waypoint Flight nativo de DJI Fly | ✅ | ✅ |
| Importar un KMZ con un botón | ❌ («KML flight route import» no soportado) | ❌ |
| Sustituir el KMZ de una misión existente | 🟡 funciona según múltiples fuentes de 2026 | 🟡 (en Android 11+ el acceso a `Android/data` es problemático) |
| Instalar apps de terceros en el mando | ❌ | ✅ (en el móvil) |
| Apps basadas en DJI MSDK (Litchi Pilot, Dronelink, DroneDeploy…) | ❌ | ✅ / 🟡 según app |
| App propia con DJI Mobile SDK V5 | ❌ (RC 2 no está en la lista) | ✅ (solo Android) |
| DJI Cloud API / Pilot 2 / FlightHub 2 | ❌ | ❌ |
| Sacar registros de vuelo por USB | 🟡 | 🟡 |

**Conclusión para el diseño:** con RC 2 la **única** vía de vuelo automático es
el Waypoint Flight de DJI Fly, alimentado con un KMZ sustituido a mano. Todo lo
demás exige comprar un RC-N2/N3 y usar un móvil Android.

---

## 2. Waypoint Flight de DJI Fly en el Mini 4 Pro

Fuentes oficiales: manual de usuario del Mini 4 Pro, sección «Waypoint Flight»
([PDF v1.4](https://terra-1-g.djicdn.com/6189933d30024fc1b331bffe4fe41837/mini-4-pro/UM/DJI_Mini_4_Pro_User_Manual_en.pdf))
y el artículo de soporte «Introduction to Waypoint Flight Mode of DJI Fly»
(<https://support.dji.com/help/content?customId=en-us03400007343&spaceId=34&re=US&lang=en&documentType=artical&paperDocType=paper>).

> Nota de rigor: la lista «Applicable Products» de ese artículo de soporte
> **no incluye el Mini 4 Pro** (sí Air 3, Mavic 3, Mavic 4 Pro, Mini 5 Pro…),
> aunque el texto lo cita como ejemplo («the maximum global speed of DJI Mini 4
> Pro/DJI Air 3 is 12 m/s»). Los límites numéricos de abajo que vienen de ese
> artículo se marcan por eso como ✅ para DJI Fly en general y 🟡 para el
> Mini 4 Pro en concreto.

| Característica | Valor | Estado |
|---|---|---|
| Existe Waypoint Flight en el Mini 4 Pro | Sí | ✅ manual |
| Nº máximo de waypoints | **200** («You can pin up to 200 waypoints») | ✅ DJI Fly / 🟡 Mini 4 Pro |
| Fiabilidad cerca del máximo | Usuarios reportan que RC y RC 2 «struggle» al cargar ~200 waypoints; el mantenedor de FlyPath dice que misiones densas hacen que el mando no ejecute la misión | 🟡 hilo de mavicpilots (vía buscador), [FlyPath #3](https://github.com/dronnix-io/FlyPath/issues/3) |
| Velocidad por waypoint | 0,1–15,0 m/s, por defecto 2,5 m/s | ✅ DJI Fly |
| Velocidad global máx. en Mini 4 Pro | **12 m/s** | ✅ artículo de soporte |
| Altitud | Relativa al **punto de despegue**; 50 m por defecto al fijar en el mapa | ✅ manual |
| Altitud mínima / máxima de waypoint | No figura en el manual. Un proveedor reporta que DJI Fly no acepta alturas < 2 m | ❓ / 🟡 [altamiradrones](https://altamiradrones.com/guides/planning-flights-dji-mini-5-pro/) (Mini 5 Pro) |
| Acción de cámara por waypoint | None / **Take Photo** / Start Recording / Stop Recording (una por waypoint) | ✅ manual |
| Tiempo de espera en el waypoint | «Hovering Time», 0–30 s | ✅ manual (rango: artículo de soporte) |
| Rumbo | Follow Course / POI / Manual / Custom | ✅ manual |
| Inclinación del gimbal | POI / Manual / Custom | ✅ manual |
| Zoom | Digital 1–2× en foto 12 MP, Manual, Auto | ✅ manual |
| POI | Varios waypoints pueden enlazarse al mismo POI; el POI tiene altitud propia y el gimbal apunta a él | ✅ manual |
| POI frente a inclinación fija | Al enlazar un POI, rumbo **y** gimbal «will be reset to toward the POI»: no se puede fijar −90° y apuntar a un POI a la vez | ✅ manual (nota [1] de la tabla de ajustes) |
| Trayectoria | «The flight route will curve between waypoints», y la altitud entre puntos puede bajar por debajo de la de los waypoints | ✅ manual |
| Fin de vuelo | Hover / RTH / Land / Back to Start | ✅ manual |
| Pérdida de señal | RTH / Hover / Land / Continue — **en la UE no se puede elegir Continue** | ✅ manual |
| Control durante la misión | El stick de cabeceo **cambia la velocidad**; se pausa con el botón de pausa | ✅ manual |
| Obstáculos | Con Bypass o Brake el dron **frena y se queda en estacionario** si detecta un obstáculo | ✅ manual |
| Distancia al inicio | El dron debe estar a < 10 km del primer waypoint | ✅ artículo de soporte |
| Guardado | Automático cada minuto; biblioteca de rutas en la app | ✅ manual |
| Exportar / importar | «Waypoint flight missions currently do not support export»; «DJI Fly does not support KML flight route import» | ✅ artículo de soporte |
| Sincronización en la nube | Desde DJI Fly v1.17.0 se puede subir al servidor (no en EE. UU.) | ✅ artículo de soporte |
| Disparo por intervalo de tiempo o distancia **definido en la misión** | **No lo ejecuta.** WPML lo contempla (`multipleTiming`, `multipleDistance`) pero el motor de DJI Fly no; con un intervalo de distancia el dron hace una sola foto | 🟡 [FlyPath #3](https://github.com/dronnix-io/FlyPath/issues/3) (probado con Mini 4/5 Pro), [cabecera de `dji.py` en drone-tm](https://github.com/hotosm/drone-tm/blob/HEAD/src/backend/packages/drone-flightplan/drone_flightplan/output/dji.py) |
| Timed Shot de la cámara activado a mano **durante** la misión | Funciona según un proveedor que lo probó con Mini 4 Pro + RC-N2 | 🟡 [pix-pro.com](https://www.pix-pro.com/mini4pro-waypoints). ❓ **sin confirmar con RC 2** |

---

## 3. Importar un KMZ/WPML generado fuera

### 3.1 Método de sustitución

No hay importación oficial ✅. El método comunitario es crear una misión
«hueco» en DJI Fly y sobrescribir su archivo.

| Punto | Detalle | Estado |
|---|---|---|
| Ruta en el RC 2 | `Internal shared storage/Android/data/dji.go.v5/files/waypoint/<UUID>/<UUID>.kmz` | 🟡 lectura directa de un RC 2 por USB el 2026-09-12 ([Akamel01/drone-survey](https://github.com/Akamel01/drone-survey/blob/HEAD/docs/research/rc2-native-mission-2026-09-12.md)); coincide con [Litchi Utilities](https://www.litchiutilities.com/docs/import.php), [WaypointMap](https://www.waypointmap.com/Home/Tutorial), [DronePoint](https://dronepoint.app/blog/import-kmz-dji-fly), [Altamira](https://altamiradrones.com/guides/planning-flights-dji-mini-5-pro/), [Mini5Planner](https://www.anleggtech.no/en/mini5planner/guides/mini-5-pro-grid-mapping-dji-fly) |
| Nombre del paquete | `dji.go.v5`, **sin** prefijo `com.` | 🟡 Akamel01 |
| `Android/data` legible por USB en el RC 2 | Sí (MTP) | 🟡 Akamel01 y las guías anteriores |
| Otros archivos junto a la misión | `<UUID>/image/ShotSnap.json`, `map_preview/<UUID>/<UUID>.jpg` (miniatura), `capability/*.json` (límites de la aeronave) | 🟡 Akamel01 |
| Acceso por microSD + explorador del mando | Descrito paso a paso por dos fuentes | 🟡 [Litchi Utilities](https://www.litchiutilities.com/docs/import.php), [WaypointMap](https://www.waypointmap.com/Home/Tutorial). ❓ no verificado con firmware v10.00.0900 |
| ¿Sigue funcionando a finales de 2026? | Guías fechadas 2026-09, 2026-10 y 2026-11 lo describen como operativo en RC 2 | 🟡 (Akamel01, Altamira, Mini5Planner, DronePoint). ❓ **Nadie lo documenta con RC 2 v10.00.0900 + DJI Fly 1.21.18**, publicados el 2026-11-13 |
| ¿Verificado con Mini 4 Pro + RC 2? | FlyPath declara su perfil Mini 4 Pro «Verified with a mission made on the RC2» y su mantenedor reprodujo un fallo con Mini 4 Pro + RC 2 | 🟡 [README de FlyPath](https://github.com/dronnix-io/FlyPath), [issue #13](https://github.com/dronnix-io/FlyPath/issues/13) |
| Carpeta nueva con UUID inventado | DJI Fly **no la lista**: solo muestra misiones que creó él | 🟡 Altamira, Mini5Planner |
| Reutilizar una misión ya volada | Mini5Planner avisa: DJI Fly puede volar la ruta que tenía guardada y no el archivo nuevo. Usar un hueco nuevo por ruta | 🟡 Mini5Planner |
| Copia MTP interrumpida | Puede dejar un archivo de 0 bytes; comprobar tamaño | 🟡 Altamira |
| Android 11+/14 en **móviles** | `Android/data` puede no ser accesible. Es un problema de teléfonos, no documentado en RC 2 | 🟡 hilo de mavicpilots y Maps Made Easy (vía buscador), DronePoint |
| Mac | Hace falta OpenMTP o Android File Transfer | 🟡 varias |
| Tras actualizar firmware | Un usuario vio la lista vacía y la sesión cerrada; al volver a iniciar sesión reaparecieron | 🟡 Mini5Planner |

### 3.2 El dialecto WPML que escribe DJI Fly

La especificación oficial WPML de DJI
(<https://developer.dji.com/doc/cloud-api-tutorial/en/api-reference/dji-wpml/overview.html>,
fuente en [dji-sdk/Cloud-API-Doc](https://github.com/dji-sdk/Cloud-API-Doc/blob/master/docs/en/60.api-reference/00.dji-wpml/40.common-element.md))
está escrita para la gama **Enterprise / Pilot 2**. DJI Fly usa un dialecto
distinto que **DJI no documenta**. Lo que sigue sale de archivos reales
guardados por DJI Fly y publicados por terceros.

| Elemento | Lo que escribe DJI Fly | Estado y fuente |
|---|---|---|
| Contenido del KMZ | Zip con **dos** entradas: `wpmz/template.kml` y `wpmz/waylines.wpml` | 🟡 Akamel01 (RC 2), [FlyPath `consumer.py`](https://github.com/dronnix-io/FlyPath/blob/HEAD/wpml/consumer.py) (Mini 4 Pro + RC 2), [zhongyuqianlaw-alt/dronemap](https://github.com/zhongyuqianlaw-alt/dronemap/blob/HEAD/docs/wpml_notes.md) (Mavic 4 Pro), [open-flight-planner](https://github.com/LuisPCFialho/open-flight-planner) (Mini 5 Pro + RC 2) |
| Espacio de nombres | `xmlns:wpml="http://www.uav.com/wpmz/1.0.2"` — **no** `dji.com` | 🟡 las cuatro fuentes anteriores coinciden. La doc oficial usa `http://www.dji.com/wpmz/…` ✅ |
| `template.kml` | `author` (`fly`), `createTime`, `updateTime`, `missionConfig`. Sin waypoints en el archivo nativo | 🟡 Akamel01, dronemap. FlyPath ≥ 2.0.3 **sí** duplica los waypoints ahí para sobrevivir a un re-guardado |
| `missionConfig` | `flyToWaylineMode=safely`, `finishAction`, `exitOnRCLost=executeLostAction`, `executeRCLostAction=goBack`, `globalTransitionalSpeed`, `droneInfo` | 🟡 Akamel01 |
| `droneEnumValue` / `droneSubEnumValue` | **68 / 0**, sin `payloadInfo` | 🟡 valor leído de archivos nativos: Mini 4 Pro (FlyPath, «native RC2 mission dump»), Mini 5 Pro, Mavic 4 Pro. ❌ **No está en la tabla oficial**, que solo lista 89, 60, 67, 77 y 91 (Enterprise) ✅; el 68 oficial es un `payloadEnumValue` (cámara del Mavic 3M) |
| Valores discrepantes vistos | 67 + payload 53 (GeoFly «formato antiguo» para Mini 4 Pro), 100, 144, 97 | 🟡 recopilado en [dronemap `wpml_notes.md` §3](https://github.com/zhongyuqianlaw-alt/dronemap/blob/HEAD/docs/wpml_notes.md). ❓ no se sabe si DJI Fly valida este campo |
| `executeHeightMode` | `relativeToStartPoint` siempre | 🟡 Akamel01, dronemap |
| Modo de giro por defecto | `toPointAndStopWithContinuityCurvature` en primer y último punto, `toPointAndPassWithContinuityCurvature` en los intermedios, `useStraightLine=0` (ruta curva) | 🟡 Akamel01 |
| Líneas rectas | `toPointAndStopWithDiscontinuityCurvature` + `useStraightLine=1`: vuela recto y **para en cada punto**. Probado en Mini 5 Pro y repetido por el mantenedor con Mini 4 Pro | 🟡 [FlyPath PR #7 / issue #13](https://github.com/dronnix-io/FlyPath/issues/13) |
| ⚠️ Re-guardar una ruta recta | Si la misión recta se abre y se guarda en el mando, o se sincroniza por la nube, **DJI Fly reconecta los waypoints en desorden** | 🟡 [FlyPath #13](https://github.com/dronnix-io/FlyPath/issues/13), reproducido en Mini 4 Pro + RC 2 |
| Grupos de acción | `actionGroupMode=parallel`, disparador `reachPoint` | 🟡 Akamel01 («Both generators write `sequence`») |
| Acciones que DJI Fly escribe y ejecuta | `takePhoto`, `hover` (con duración), `gimbalRotate`, `gimbalEvenlyRotate`, `startRecord`, `stopRecord`; rumbo `towardPOI` | 🟡 Akamel01, open-flight-planner |
| Dónde va la inclinación del gimbal | En las **acciones** (`gimbalRotate` en el punto 0 con `gimbalPitchRotateEnable=1`, y `gimbalEvenlyRotate` por tramo). El campo `waypointGimbalPitchAngle` queda en 0 en los archivos nativos | 🟡 Akamel01 |
| `waypointHeadingPathMode` | `followBadArc` (literal) | 🟡 Akamel01 |
| Límites de la aeronave | `capability/SPEEDCapability.json` = 0,1–15 m/s; `GIMBAL_PITCHCapability.json` = −90…+55° en el caso leído | 🟡 Akamel01. ❓ el modelo de aeronave de ese volcado no es el Mini 4 Pro; leer el archivo del mando propio |
| Acción final | Un usuario reporta que DJI Fly aplicó su propio fin de misión e ignoró el del archivo (el dron se quedó sobre el último punto disparando) | 🟡 Mini5Planner |

### 3.3 ¿Y un KMZ con solo `waylines.wpml` y namespace `dji.com`?

Es exactamente lo que genera hoy `src/lib/mission.js`. Hay un precedente
abierto: **drone-tm** (HOT) escribe para DJI Fly únicamente `wpmz/waylines.wpml`
con `xmlns:wpml="http://www.dji.com/wpmz/1.0.2"`, con el Mini 4 Pro como dron
por defecto 🟡
([`dji.py`](https://github.com/hotosm/drone-tm/blob/HEAD/src/backend/packages/drone-flightplan/drone_flightplan/output/dji.py)).
Eso sugiere que DJI Fly lo tolera, pero:

- ❓ No hay ninguna fuente que diga «DJI Fly acepta `dji.com` sin
  `template.kml`» de forma explícita y fechada.
- 🟡 Quien leyó un RC 2 real concluye que ese formato es «structurally unlike
  anything DJI Fly produces» (Akamel01).
- ❓ No se sabe cómo se comporta ese archivo al re-guardarlo en el mando.

**Estado de nuestro export: ❓ sin verificar en campo.**

### 3.4 Herramientas que generan o instalan estos archivos

| Herramienta | Qué hace | Mini 4 Pro | Estado |
|---|---|---|---|
| [FlyPath](https://github.com/dronnix-io/FlyPath) (plugin QGIS, código abierto) | Rejilla, corredor, órbita, panorámica; escribe el dialecto `uav.com`; copia directa al RC 2 | «Verified with a mission made on the RC2» | 🟡 |
| [drone-tm / drone-flightplan](https://github.com/hotosm/drone-tm) (HOT, código abierto) | Rejilla con una foto por waypoint | Dron por defecto | 🟡 |
| [open-flight-planner](https://github.com/LuisPCFialho/open-flight-planner) (web, código abierto) | KMZ para DJI Fly y Pilot 2, seguimiento de terreno | Solo Mini 5 Pro verificado | 🟡 |
| [dronemap](https://github.com/zhongyuqianlaw-alt/dronemap) | Planificador + envío por adb + ODM | Verificado con Mavic 4 Pro | 🟡 |
| [DJI-Mission-Installer](https://github.com/Alos-no/DJI-Mission-Installer) | Instalador que copia el KMZ y regenera la miniatura | ❓ | 🟡 (citado en las notas de dronemap; no revisado aquí) |
| [Litchi Hub](https://forum.flylitchi.com/t/guide-how-to-use-litchi-hub-with-dji-fly/24332) + Litchi Hub Bridge | Exporta KMZ a DJI Fly; «Smart Export» sobrescribe el hueco | La guía lo lista, pero recomienda Litchi Pilot para este dron. La exportación rechaza giros curvos de Litchi | 🟡 |
| [Litchi Utilities](https://www.litchiutilities.com/docs/import.php) | Conversores y guía de sustitución (USB y microSD) | Genérico | 🟡 |
| [WaypointMap](https://www.waypointmap.com/Home/Tutorial) | Web de rejillas; tutorial para RC 2 por USB y microSD | Genérico; precio ❓ | 🟡 |
| [DronePoint](https://dronepoint.app/blog/import-kmz-dji-fly) | Planificador + «DronePoint Sync» para Windows | Lo lista | 🟡 |
| [Pixpro Waypoints](https://www.pix-pro.com/mini4pro-waypoints) | Rejilla + Timed Shot manual | Probado con Mini 4 Pro + **RC-N2** | 🟡 |
| Dronelink «Onboard DJI Waypoint Missions» | Convierte la misión a KMZ para DJI Fly | Con RC 2: «Onboard Waypoint Missions only» | 🟡 (vía buscador; la página devolvió 403) |
| Maps Made Easy / Map Pilot Pro | «Mini 4 Pro (Export Only)» | Solo exportación | 🟡 ficha del App Store (vía buscador) |
| Rainbow (iOS) | Rutas KMZ para Air 3 / Mavic 3 / Mini 4 Pro | iOS: no corre en el RC 2 | 🟡 ficha del App Store (vía buscador) |
| «DJI-Mapper», «dji_fly_wpml», herramientas de JamesBremner | — | ❓ **No se localizaron** en la búsqueda; no se afirma nada sobre ellas |

---

## 4. DJI Mobile SDK V5

Fuente oficial: notas de versión de MSDK V5,
<https://developer.dji.com/doc/mobile-sdk-tutorial/en>.

| Punto | Detalle | Estado |
|---|---|---|
| ¿MSDK V5 soporta el Mini 4 Pro? | **Sí.** Añadido en Android MSDK **v5.13.0** (2025-03-17). Sigue en la tabla de la v5.21.0 (2026-12-01), con firmware 01.00.1100 | ✅ |
| Mandos soportados | **DJI RC-N2** (v5.13.0) y **DJI RC-N3** (desde v5.17.0), firmware 01.01.0300 | ✅ |
| **DJI RC 2** | **No aparece** en ninguna fila de la tabla de compatibilidad | ❌ por ausencia en la lista oficial. DroneDJ lo dice expresamente: «DJI has not released MSDK support for the DJI RC 2 controller» 🟡 <https://dronedj.com/2025/03/21/dji-mini-4-pro-msdk/> |
| Plataforma | MSDK V5 es solo Android | ✅ |
| Qué funciones tiene el Mini 4 Pro en MSDK (misión de waypoints nativa, virtual stick, control de cámara…) | Las notas de versión no lo desglosan. Dronelink habla de «virtual stick missions» | ❓ / 🟡 |
| Problemas conocidos | v5.9.0/5.9.1: cierres ocasionales al arrancar en la región UE para la serie Mini 3 | ✅ (no confirma si sigue vigente) |

**Lo que implica para Workpulse Drohne:** es una PWA de navegador; MSDK es una
biblioteca nativa de Android. Incluso con RC-N2 haría falta una app Android
aparte. Con RC 2 no hay camino. La frase de `docs/ARQUITECTURA.md` «el MSDK v5
no incluye el Mini 4 Pro» **quedó desfasada en marzo de 2025**; lo correcto
hoy es «lo incluye, pero no con el RC 2».

---

## 5. Apps de terceros (estado 2026)

| App | ¿Mini 4 Pro? | Mando requerido | RC 2 | Precio | Estado y fuente |
|---|---|---|---|---|---|
| **Litchi Pilot (beta)** | Sí | RC-N2 o RC-N3 + Android (la app es solo Android) | ❌ | ❓ no encontrado | ✅ lista del proveedor <https://forum.flylitchi.com/t/supported-drone-models/27>; mando: 🟡 <https://forum.flylitchi.com/t/mini-4-pro-rc2-for-mission-planning-options/27737> |
| Litchi «clásico» | **No** (no detecta el dron) | — | ❌ | USD 24,99 en App Store | 🟡 mismo hilo; ficha App Store (vía buscador) |
| **Dronelink** | Sí, desde marzo de 2025 | RC-N2 + Android de 64 bits; iOS no | Solo «Onboard Waypoint Missions» (planificar y exportar KMZ a DJI Fly) | ❓ | 🟡 <https://support.dronelink.com/hc/en-us/articles/39718021407379-Mini-4-Pro-Support-Overview> (vía buscador; 403 al abrir) |
| **DroneDeploy** | Sí, con una app Android específica | RC-N2 / RC-N3; iOS no | ❌ («RC 2 with an integrated screen is not supported») | ❓ | 🟡 <https://help.dronedeploy.com/hc/en-us/articles/33534052002583> (vía buscador; 403 al abrir) |
| **UgCS** | Sí, a través de Litchi Pilot (y «Companion» desde UgCS 5.14) | «can only be used with DJI RC-N2 … but not with the DJI RC 2» | ❌ | ❓ | ✅ manual del proveedor <https://manuals-ugcs.sphengineering.com/docs/using-dji-mini-with-ugcs> |
| **Maps Made Easy / Map Pilot Pro** | «Mini 4 Pro (Export Only)» | Para volar: N2/N3 según su página de instalación | Solo exportación a DJI Fly | ❓ | 🟡 App Store y soporte (vía buscador) |
| **Pix4Dcapture Pro** | No, según personal de Pix4D en su foro | — | ❌ | — | 🟡 <https://community.pix4d.com/t/dji-mini-4-pro-supported/28303> (vía buscador; fecha del mensaje ❓, puede estar desfasado tras MSDK 5.13) |
| **Maven** | Citada por DroneDJ entre las apps que pueden usar el MSDK; «MavenBridge» citado por Litchi Utilities como herramienta de transferencia a DJI Fly (2026) | ❓ | ❓ | ❓ | 🟡 / ❓ sin documentación propia localizada |
| **Drone Harmony** | Citada por DroneDJ | ❓ | ❓ | ❓ | ❓ |
| **Rainbow** | Rutas KMZ para Mini 4 Pro | iOS | ❌ | ~USD 99,99/año según un rastreador de 2024 | 🟡 (vía buscador) |
| **Pixpro Waypoints** | Sí (planifica; se vuela con DJI Fly + Timed Shot) | Probado con RC-N2 | ❓ | Incluido con licencia o prueba de Pixpro | 🟡 <https://www.pix-pro.com/mini4pro-waypoints> |

Ningún precio de esta tabla se pudo confirmar en la web del proveedor el día de
la consulta.

---

## 6. DJI Cloud API, Pilot 2, FlightHub 2

| Plataforma | Mini 4 Pro | Estado y fuente |
|---|---|---|
| **DJI Cloud API** | ❌ | ✅ La tabla «Supported Model» solo lista Matrice 3D/3TD, M350 RTK, M300 RTK, M30/M30T y Mavic 3 Enterprise, siempre con Dock o con «DJI RC Plus / RC Pro + DJI Pilot 2» — <https://developer.dji.com/doc/cloud-api-tutorial/en/overview/product-support.html> ([fuente](https://github.com/dji-sdk/Cloud-API-Doc/blob/master/docs/en/10.overview/30.product-support.md)) |
| **DJI Pilot 2** | ❌ | ✅ por la misma tabla: Pilot 2 es la app de los mandos Enterprise. No hay Pilot 2 para el RC 2 |
| **FlightHub 2** | ❌ | 🟡 Las FAQ oficiales nombran solo equipos Enterprise/Dock (<https://enterprise.dji.com/flighthub-2/faq>, vía buscador). No se encontró ninguna mención al Mini 4 Pro |

---

## 7. Registros de vuelo

| Punto | Detalle | Estado |
|---|---|---|
| Registro de la app (DJI Fly) en el RC 2 | `Internal shared storage/Android/data/dji.go.v5/files/FlightRecord/DJIFlightRecord_AAAA-MM-DD_[hh-mm-ss].txt` | 🟡 [ayuda de Airdata](https://app.airdata.com/wiki/Help/DJI+RC%2C+RC+2%3A+Uploads+for+US+Users). (Esa misma página escribe una vez `dji.go.5`; parece errata.) |
| ¿En la microSD del mando? | No; solo en la memoria interna | 🟡 foro DJI <https://forum.dji.com/thread-314363-1-1.html> (vía buscador) |
| Formato | Binario con extensión `.txt`. Desde la **versión 13** los registros van cifrados con AES | 🟡 [dji-log-parser, `docs/encryption.md`](https://github.com/lvauvillier/dji-log-parser/blob/master/docs/encryption.md) |
| Clave para descifrar | Clave de app de DJI («Open API») creada en <https://developer.dji.com/user>; el parser pide a la API de DJI los *keychains* de cada registro. Se pueden guardar para uso sin conexión | 🟡 ídem |
| `lvauvillier/dji-log-parser` | Rust + CLI `dji-log` + **`dji-log-parser-js` (WebAssembly, Node y navegador)**; licencia MIT; versiones de registro 1–14; exporta JSON, CSV, GeoJSON, KML, GPX | 🟡 <https://github.com/lvauvillier/dji-log-parser> |
| Airdata UAV | Subida manual del `.txt`; después se descarga CSV. La sincronización automática vía DJI está desactivada para usuarios de EE. UU. | 🟡 ayuda de Airdata; CSV: usuarios de mavicpilots (vía buscador). ❓ situación de la sincronización automática para cuentas suizas |
| Flight Reader | Añadió soporte del Mini 4 Pro; «can decrypt any DJI flight log» | 🟡 mavicpilots (vía buscador). ❓ exportación CSV no confirmada |
| PhantomHelp Log Viewer | Visor en línea de registros DJI | 🟡 mavicpilots (vía buscador). ❓ descarga CSV no confirmada |
| Registro interno de la aeronave | «The data can be accessed using DJI Assistant 2 (Consumer Drones Series)» | ✅ manual, sección «Flight Recorder». Es un archivo distinto del `.txt` de la app |
| Telemetría desde vídeo | Pista `dvtm_Mini4_Pro` en el MP4 y/o archivo `.SRT` | ✅/🟡 ver [DJI_MINI_4_PRO.md §2.3](DJI_MINI_4_PRO.md) |

---

## 8. Lo que en la app o en los docs actuales puede estar mal

Revisado contra `src/lib/mission.js`, `docs/PLAN-DE-VUELO.md`,
`docs/ARQUITECTURA.md` y `README.md`.

| # | Afirmación o comportamiento actual | Problema | Gravedad |
|---|---|---|---|
| 1 | El KMZ lleva solo `wpmz/waylines.wpml` con `xmlns:wpml="http://www.dji.com/wpmz/1.0.2"` | DJI Fly escribe **dos** archivos y usa `http://www.uav.com/wpmz/1.0.2` 🟡. Nuestro formato tiene un precedente (drone-tm) pero no es el nativo y **no está probado por nosotros** ❓ | Alta |
| 2 | `actionGroupMode` = `sequence` | Los archivos nativos usan `parallel` 🟡. FlyPath tuvo que arreglar que la primera foto se disparaba antes de que el gimbal llegase a nadir ([commit 2d57174a](https://github.com/dronnix-io/FlyPath/commit/2d57174a)) | Media |
| 3 | `toPointAndStopWithDiscontinuityCurvature` + `useStraightLine=1` | Funciona 🟡, pero la ruta **se desordena si se guarda en el mando o se sincroniza por la nube** 🟡 (FlyPath #13). El doc no lo avisa | Alta |
| 4 | `globalRTHHeight` en `missionConfig` | No aparece en los archivos nativos de DJI Fly 🟡; ❓ si lo ignora o molesta | Baja |
| 5 | «DJI Fly acepta ~180 waypoints» | El límite oficial es **200** ✅; lo de 180 es un margen propio. Además hay reportes de fallos cerca del máximo 🟡 | Baja (texto) |
| 6 | «el stick cancela la misión» (`PLAN-DE-VUELO.md`) | El manual dice que el stick de cabeceo **cambia la velocidad**; se detiene con el botón de pausa ✅ | **Alta (seguridad)** |
| 7 | «Al terminar ejecuta goHome (vuelve solo)» | Hay un reporte de que DJI Fly aplicó su propio fin de misión e ignoró el del archivo 🟡. Comprobarlo en la pantalla de parámetros antes de pulsar GO | Media |
| 8 | Sensor 9,8 × 7,3 mm, focal 6,7 mm | Lo coherente con el píxel de 2,4 µm es ~9,6 × 7,2 mm con 6,72 mm. La app sobrestima GSD y huella ~2–4 %, así que el solape real queda algo por debajo del planificado (p. ej. 79 % en vez de 80 %) | Baja |
| 9 | No se comprueba el intervalo mínimo entre fotos | La cámara no dispara más rápido que cada 2 s (12 MP) o 5 s (48 MP) ✅. En Mini 5 Pro, waypoints muy juntos a 2 m/s perdían fotos hasta añadir 2 s de `hover` 🟡 <https://forum.flylitchi.com/t/lichi-hub-waypoint-flight-pictures-at-wrong-spots/28578> | Media |
| 10 | Seguimiento de terreno limitado a 20–120 m relativos al despegue | El límite legal es 120 m **sobre el terreno** ✅; en ladera, 120 m sobre el despegue puede ser más o menos que eso | Media |
| 11 | «DJI Mobile SDK v5 no incluye el Mini 4 Pro» (`ARQUITECTURA.md`, `REFERENCIAS.md`) | Desfasado: lo incluye desde v5.13.0, con RC-N2/N3 ✅. Con RC 2 sigue sin haber camino | Baja (texto) |
| 12 | README: plan de vuelo «✅ Funcional» | Honestamente es «genera un KMZ; **aceptación por DJI Fly sin verificar en campo**» hasta que se haga la prueba del flujo (a) | Media |
| 13 | Órbita de fachada con `gimbalPitchDeg` hasta +20° | El rango mecánico controlable hay que leerlo en `capability/GIMBAL_PITCHCapability.json` del mando propio ❓ | Baja |
