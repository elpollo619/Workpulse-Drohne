# Dialecto WPML nativo de DJI Fly (KMZ de Waypoint Flight)

> **Fecha de consulta: 2026-12-03.** Objetivo: que nuestro generador emita lo
> mismo que escribe DJI Fly. Este documento es la especificación de trabajo.
>
> **Leyenda** — ✅ documentación oficial de DJI · 🟡 visto en archivos reales o
> en código de terceros (fuente citada) · ❓ sin evidencia / inferido ·
> ❌ no aparece en ningún archivo de DJI Fly.
>
> **Aviso de alcance.** DJI **no documenta** este dialecto. La especificación
> oficial WPML describe el dialecto Enterprise/Pilot 2
> (`http://www.dji.com/wpmz/1.0.x`). Todo lo «nativo» de aquí sale de cuatro
> archivos reales publicados por terceros. **Ninguno de los que pude abrir
> byte a byte procede de un Mini 4 Pro**; el vínculo con el Mini 4 Pro es la
> declaración de FlyPath («verified against a DJI Mini 4 Pro + DJI RC2 native
> mission dump»). La comprobación definitiva es copiar un KMZ del RC 2 propio
> (ver [FIELD_TESTS.md](FIELD_TESTS.md), Prueba 0).

## 0. Fuentes y cómo se citan

| Sigla | Qué es | Equipo | Acceso |
|---|---|---|---|
| **N1** | KMZ guardado por DJI Fly 1.17.1, 2 waypoints, extraído con `adb pull`. XML sin modificar salvo las coordenadas (desplazadas) | Mavic 4 Pro + RC Pro 2 | 🟡 leído byte a byte: [dronemap `tests/fixtures/djifly_rcpro2_mavic4pro_20261017.kmz`](https://github.com/zhongyuqianlaw-alt/dronemap/tree/HEAD/tests/fixtures) |
| **N2** | KMZ guardado por DJI Fly (`author=fly`), 11 waypoints, rumbo `smoothTransition` | Modelo desconocido | 🟡 leído byte a byte: [dronemap `djifly_native_ptarmigan_20260306.kmz`](https://github.com/zhongyuqianlaw-alt/dronemap/tree/HEAD/tests/fixtures) |
| **N3** | Misión creada a mano en DJI Fly y leída por USB el 2026-09-12: 6 waypoints, foto, `hover` 5 s, POI, −90° | **DJI RC 2** (aeronave no nombrada en la nota) | 🟡 solo la descripción, no el XML: [Akamel01/drone-survey](https://github.com/Akamel01/drone-survey/blob/HEAD/docs/research/rc2-native-mission-2026-09-12.md) |
| **N4** | `OBRA_SEVER_v4_fotos_e_video_1.kmz`, 64 waypoints, 50 fotos, inicio y fin de vídeo, «extraído de un DJI RC 2 con Mini 5 Pro» | Mini 5 Pro + **RC 2** | 🟡 leído byte a byte: [open-flight-planner `docs/esquemas/fly-1.0.2-obra-sever-*`](https://github.com/LuisPCFialho/open-flight-planner/tree/HEAD/docs/esquemas). ❓ Las coordenadas redondeadas a 6 decimales sugieren que la ruta nació en un planificador y pasó por DJI Fly; el autor la trata como referencia nativa |
| **FP** | Código del escritor de FlyPath, `wpml/consumer.py` (commit `4d40fa1a`, 2026-11-24) | Declara Mini 4 Pro + RC 2 | 🟡 <https://github.com/dronnix-io/FlyPath/blob/HEAD/wpml/consumer.py> |
| **DOC** | Especificación oficial WPML (Cloud API) | Enterprise | ✅ [template.kml](https://github.com/dji-sdk/Cloud-API-Doc/blob/master/docs/en/60.api-reference/00.dji-wpml/20.template-kml.md), [waylines.wpml](https://github.com/dji-sdk/Cloud-API-Doc/blob/master/docs/en/60.api-reference/00.dji-wpml/30.waylines-wpml.md), [common-element](https://github.com/dji-sdk/Cloud-API-Doc/blob/master/docs/en/60.api-reference/00.dji-wpml/40.common-element.md) |

**Licencias.** FlyPath: **GNU GPL v3.0**
([LICENSE](https://github.com/dronnix-io/FlyPath/blob/HEAD/LICENSE)). No se
copia código suyo aquí ni debe copiarse en nuestra app (no es compatible con
publicar sin GPL); un formato de archivo no es código y sí puede
reimplementarse. dronemap y open-flight-planner: MIT.

**N1–N4 no coinciden en todo.** Hay dos «estilos» nativos (§4.1). Donde
discrepan se muestran ambos.

---

## 1. Contenedor

| Hecho | Estado |
|---|---|
| El `.kmz` es un zip con **dos** entradas, en este orden: `wpmz/template.kml`, `wpmz/waylines.wpml` | 🟡 N1, N2, N3, N4, FP |
| Compresión Deflate | 🟡 N1 (dronemap §9.1), N3 (2 039 bytes para 19 392 de XML) |
| Ambos XML: `<?xml version="1.0" encoding="UTF-8"?>`, raíz `<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:wpml="http://www.uav.com/wpmz/1.0.2">` | 🟡 N1, N2, N3, N4, FP |
| Sin carpeta `res/` ni otros archivos dentro del zip | 🟡 N1 |
| En el mando: `waypoint/<UUID>/<UUID>.kmz`, más `<UUID>/image/ShotSnap.json` y `map_preview/<UUID>/<UUID>.jpg`, que **no** van dentro del KMZ | 🟡 N3 |

---

## 2. Ejemplo completo (3 waypoints)

Construido con la gramática de N1/N2 («estilo A», §4.1). WP0: gimbal a −90° +
foto. WP1: rumbo fijo a 90° (este). WP2: último punto, sin acciones.

> Los comentarios `<!-- -->` son solo explicativos. **No los emitas**: los
> archivos nativos no llevan comentarios, y un comentario dentro de un campo
> hoja puede partir el valor para algunos analizadores.

### 2.1 `wpmz/template.kml`

Idéntico en N1, N2 y N4 (salvo valores). **No hay `Folder` ni waypoints.**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:wpml="http://www.uav.com/wpmz/1.0.2">
  <Document>
    <wpml:author>fly</wpml:author>
    <wpml:createTime>1796292000000</wpml:createTime>
    <wpml:updateTime>1796292000000</wpml:updateTime>
    <wpml:missionConfig>
      <wpml:flyToWaylineMode>safely</wpml:flyToWaylineMode>
      <wpml:finishAction>goHome</wpml:finishAction>
      <wpml:exitOnRCLost>executeLostAction</wpml:exitOnRCLost>
      <wpml:executeRCLostAction>goBack</wpml:executeRCLostAction>
      <wpml:globalTransitionalSpeed>2.5</wpml:globalTransitionalSpeed>
      <wpml:droneInfo>
        <wpml:droneEnumValue>68</wpml:droneEnumValue>
        <wpml:droneSubEnumValue>0</wpml:droneSubEnumValue>
      </wpml:droneInfo>
    </wpml:missionConfig>
  </Document>
</kml>
```

### 2.2 `wpmz/waylines.wpml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:wpml="http://www.uav.com/wpmz/1.0.2">
  <Document>
    <wpml:missionConfig>
      <wpml:flyToWaylineMode>safely</wpml:flyToWaylineMode>
      <wpml:finishAction>goHome</wpml:finishAction>
      <wpml:exitOnRCLost>executeLostAction</wpml:exitOnRCLost>
      <wpml:executeRCLostAction>goBack</wpml:executeRCLostAction>
      <wpml:globalTransitionalSpeed>2.5</wpml:globalTransitionalSpeed>
      <wpml:droneInfo>
        <wpml:droneEnumValue>68</wpml:droneEnumValue>
        <wpml:droneSubEnumValue>0</wpml:droneSubEnumValue>
      </wpml:droneInfo>
    </wpml:missionConfig>
    <Folder>
      <wpml:templateId>0</wpml:templateId>
      <wpml:executeHeightMode>relativeToStartPoint</wpml:executeHeightMode>
      <wpml:waylineId>0</wpml:waylineId>
      <wpml:distance>0</wpml:distance>
      <wpml:duration>0</wpml:duration>
      <wpml:autoFlightSpeed>2.5</wpml:autoFlightSpeed>
      <Placemark>
        <Point>
          <coordinates>
            8.54170000000000,47.3769000000000
          </coordinates>
        </Point>
        <wpml:index>0</wpml:index>
        <wpml:executeHeight>40.0</wpml:executeHeight>
        <wpml:waypointSpeed>2.5</wpml:waypointSpeed>
        <wpml:waypointHeadingParam>
          <wpml:waypointHeadingMode>followWayline</wpml:waypointHeadingMode>
          <wpml:waypointHeadingAngle>0</wpml:waypointHeadingAngle>
          <wpml:waypointPoiPoint>0.000000,0.000000,0.000000</wpml:waypointPoiPoint>
          <wpml:waypointHeadingAngleEnable>1</wpml:waypointHeadingAngleEnable>
          <wpml:waypointHeadingPathMode>followBadArc</wpml:waypointHeadingPathMode>
          <wpml:waypointHeadingPoiIndex>0</wpml:waypointHeadingPoiIndex>
        </wpml:waypointHeadingParam>
        <wpml:waypointTurnParam>
          <wpml:waypointTurnMode>toPointAndStopWithContinuityCurvature</wpml:waypointTurnMode>
          <wpml:waypointTurnDampingDist>0</wpml:waypointTurnDampingDist>
        </wpml:waypointTurnParam>
        <wpml:useStraightLine>0</wpml:useStraightLine>
        <!-- Grupo 1: acciones al llegar al punto (inicio = fin = índice) -->
        <wpml:actionGroup>
          <wpml:actionGroupId>1</wpml:actionGroupId>
          <wpml:actionGroupStartIndex>0</wpml:actionGroupStartIndex>
          <wpml:actionGroupEndIndex>0</wpml:actionGroupEndIndex>
          <wpml:actionGroupMode>parallel</wpml:actionGroupMode>
          <wpml:actionTrigger>
            <wpml:actionTriggerType>reachPoint</wpml:actionTriggerType>
          </wpml:actionTrigger>
          <wpml:action>
            <wpml:actionId>1</wpml:actionId>
            <wpml:actionActuatorFunc>gimbalRotate</wpml:actionActuatorFunc>
            <wpml:actionActuatorFuncParam>
              <wpml:gimbalHeadingYawBase>aircraft</wpml:gimbalHeadingYawBase>
              <wpml:gimbalRotateMode>absoluteAngle</wpml:gimbalRotateMode>
              <wpml:gimbalPitchRotateEnable>1</wpml:gimbalPitchRotateEnable>
              <wpml:gimbalPitchRotateAngle>-90</wpml:gimbalPitchRotateAngle>
              <wpml:gimbalRollRotateEnable>1</wpml:gimbalRollRotateEnable>
              <wpml:gimbalRollRotateAngle>0</wpml:gimbalRollRotateAngle>
              <wpml:gimbalYawRotateEnable>0</wpml:gimbalYawRotateEnable>
              <wpml:gimbalYawRotateAngle>0</wpml:gimbalYawRotateAngle>
              <wpml:gimbalRotateTimeEnable>0</wpml:gimbalRotateTimeEnable>
              <wpml:gimbalRotateTime>0</wpml:gimbalRotateTime>
              <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
            </wpml:actionActuatorFuncParam>
          </wpml:action>
          <wpml:action>
            <wpml:actionId>2</wpml:actionId>
            <wpml:actionActuatorFunc>takePhoto</wpml:actionActuatorFunc>
            <wpml:actionActuatorFuncParam>
              <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
              <wpml:useGlobalPayloadLensIndex>0</wpml:useGlobalPayloadLensIndex>
            </wpml:actionActuatorFuncParam>
          </wpml:action>
        </wpml:actionGroup>
        <!-- Grupo 2: giro uniforme del gimbal en el tramo 0 -> 1 -->
        <wpml:actionGroup>
          <wpml:actionGroupId>2</wpml:actionGroupId>
          <wpml:actionGroupStartIndex>0</wpml:actionGroupStartIndex>
          <wpml:actionGroupEndIndex>1</wpml:actionGroupEndIndex>
          <wpml:actionGroupMode>parallel</wpml:actionGroupMode>
          <wpml:actionTrigger>
            <wpml:actionTriggerType>reachPoint</wpml:actionTriggerType>
          </wpml:actionTrigger>
          <wpml:action>
            <wpml:actionId>3</wpml:actionId>
            <wpml:actionActuatorFunc>gimbalEvenlyRotate</wpml:actionActuatorFunc>
            <wpml:actionActuatorFuncParam>
              <wpml:gimbalPitchRotateAngle>-90</wpml:gimbalPitchRotateAngle>
              <wpml:gimbalRollRotateAngle>0</wpml:gimbalRollRotateAngle>
              <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
            </wpml:actionActuatorFuncParam>
          </wpml:action>
        </wpml:actionGroup>
        <wpml:waypointGimbalHeadingParam>
          <wpml:waypointGimbalPitchAngle>0</wpml:waypointGimbalPitchAngle>
          <wpml:waypointGimbalYawAngle>0</wpml:waypointGimbalYawAngle>
        </wpml:waypointGimbalHeadingParam>
      </Placemark>
      <Placemark>
        <Point>
          <coordinates>
            8.54210000000000,47.3769000000000
          </coordinates>
        </Point>
        <wpml:index>1</wpml:index>
        <wpml:executeHeight>40.0</wpml:executeHeight>
        <wpml:waypointSpeed>2.5</wpml:waypointSpeed>
        <wpml:waypointHeadingParam>
          <!-- Rumbo fijo: smoothTransition + ángulo. Ver §5.1 sobre AngleEnable -->
          <wpml:waypointHeadingMode>smoothTransition</wpml:waypointHeadingMode>
          <wpml:waypointHeadingAngle>90</wpml:waypointHeadingAngle>
          <wpml:waypointPoiPoint>0.000000,0.000000,0.000000</wpml:waypointPoiPoint>
          <wpml:waypointHeadingAngleEnable>1</wpml:waypointHeadingAngleEnable>
          <wpml:waypointHeadingPathMode>followBadArc</wpml:waypointHeadingPathMode>
          <wpml:waypointHeadingPoiIndex>0</wpml:waypointHeadingPoiIndex>
        </wpml:waypointHeadingParam>
        <wpml:waypointTurnParam>
          <wpml:waypointTurnMode>toPointAndPassWithContinuityCurvature</wpml:waypointTurnMode>
          <wpml:waypointTurnDampingDist>0</wpml:waypointTurnDampingDist>
        </wpml:waypointTurnParam>
        <wpml:useStraightLine>0</wpml:useStraightLine>
        <wpml:actionGroup>
          <wpml:actionGroupId>2</wpml:actionGroupId>
          <wpml:actionGroupStartIndex>1</wpml:actionGroupStartIndex>
          <wpml:actionGroupEndIndex>2</wpml:actionGroupEndIndex>
          <wpml:actionGroupMode>parallel</wpml:actionGroupMode>
          <wpml:actionTrigger>
            <wpml:actionTriggerType>reachPoint</wpml:actionTriggerType>
          </wpml:actionTrigger>
          <wpml:action>
            <wpml:actionId>4</wpml:actionId>
            <wpml:actionActuatorFunc>gimbalEvenlyRotate</wpml:actionActuatorFunc>
            <wpml:actionActuatorFuncParam>
              <wpml:gimbalPitchRotateAngle>-90</wpml:gimbalPitchRotateAngle>
              <wpml:gimbalRollRotateAngle>0</wpml:gimbalRollRotateAngle>
              <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
            </wpml:actionActuatorFuncParam>
          </wpml:action>
        </wpml:actionGroup>
        <wpml:waypointGimbalHeadingParam>
          <wpml:waypointGimbalPitchAngle>0</wpml:waypointGimbalPitchAngle>
          <wpml:waypointGimbalYawAngle>0</wpml:waypointGimbalYawAngle>
        </wpml:waypointGimbalHeadingParam>
      </Placemark>
      <Placemark>
        <Point>
          <coordinates>
            8.54250000000000,47.3769000000000
          </coordinates>
        </Point>
        <wpml:index>2</wpml:index>
        <wpml:executeHeight>40.0</wpml:executeHeight>
        <wpml:waypointSpeed>2.5</wpml:waypointSpeed>
        <wpml:waypointHeadingParam>
          <wpml:waypointHeadingMode>followWayline</wpml:waypointHeadingMode>
          <wpml:waypointHeadingAngle>0</wpml:waypointHeadingAngle>
          <wpml:waypointPoiPoint>0.000000,0.000000,0.000000</wpml:waypointPoiPoint>
          <wpml:waypointHeadingAngleEnable>1</wpml:waypointHeadingAngleEnable>
          <wpml:waypointHeadingPathMode>followBadArc</wpml:waypointHeadingPathMode>
          <wpml:waypointHeadingPoiIndex>0</wpml:waypointHeadingPoiIndex>
        </wpml:waypointHeadingParam>
        <wpml:waypointTurnParam>
          <wpml:waypointTurnMode>toPointAndStopWithContinuityCurvature</wpml:waypointTurnMode>
          <wpml:waypointTurnDampingDist>0</wpml:waypointTurnDampingDist>
        </wpml:waypointTurnParam>
        <wpml:useStraightLine>0</wpml:useStraightLine>
        <wpml:waypointGimbalHeadingParam>
          <wpml:waypointGimbalPitchAngle>0</wpml:waypointGimbalPitchAngle>
          <wpml:waypointGimbalYawAngle>0</wpml:waypointGimbalYawAngle>
        </wpml:waypointGimbalHeadingParam>
      </Placemark>
    </Folder>
  </Document>
</kml>
```

### 2.3 Qué partes del ejemplo son copia directa y cuáles inferencia

| Parte | Procedencia |
|---|---|
| `template.kml` completo; `missionConfig`; cabecera del `Folder`; esqueleto y orden de cada `Placemark` | 🟡 literal de N1 y N2 |
| Parámetros de `gimbalRotate` (11 hijos, ese orden, `gimbalRollRotateEnable=1`) | 🟡 literal de N1, N2, N4 |
| `gimbalEvenlyRotate` por tramo con `reachPoint`, inicio=i, fin=i+1, `actionGroupId=2` | 🟡 literal de N1 y N2 |
| Parámetros de `takePhoto` (`payloadPositionIndex`, `useGlobalPayloadLensIndex`) | 🟡 literal de N4 |
| **`takePhoto` en el mismo grupo que `gimbalRotate`, después de él** | 🟡 es el orden de N4. ❓ En el estilo A no vi un archivo con foto: N3 la tiene pero no publica el XML. La transcripción a mano de otro archivo en open-flight-planner pone `takePhoto` **antes** que `gimbalRotate` |
| WP1 `smoothTransition` con `AngleEnable=1` en un punto intermedio | ❓ N2 escribe `0` en los intermedios; FP escribe `1`. Ver §5.1 |
| Último waypoint sin acciones | 🟡 N1, N2, N3 |

---

## 3. Tabla de elementos

«T» = `template.kml`, «W» = `waylines.wpml`. «Oblig.» = aparece en **todos**
los archivos nativos vistos; no hay prueba de que DJI Fly rechace el archivo si
falta.

### 3.1 `Document` y `missionConfig`

| Elemento | Valores vistos | T | W | Oblig. | Fuente |
|---|---|:-:|:-:|:-:|---|
| `wpml:author` | `fly` (FP escribe el nombre de la misión) | ● | – | sí en T | 🟡 N1 N2 N4 / FP |
| `wpml:createTime`, `wpml:updateTime` | Epoch en **milisegundos**, iguales entre sí en los archivos vistos | ● | – | sí en T | 🟡 N1 N2 N4 |
| `wpml:missionConfig` | Bloque **idéntico** en T y W | ● | ● | sí | 🟡 N1 N2 N3 N4 |
| `wpml:flyToWaylineMode` | `safely`. DOC admite también `pointToPoint` ✅ | ● | ● | sí | 🟡 todos |
| `wpml:finishAction` | `goHome` (N1, N4, N3), `gotoFirstWaypoint` (N2). FP emite además `hover` y `autoLand` (❌ no vistos en nativo; DOC lista `goHome`, `noAction`, `autoLand`, `gotoFirstWaypoint` ✅) | ● | ● | sí | 🟡 |
| `wpml:exitOnRCLost` | `executeLostAction`. FP usa `goContinue` para «continuar» | ● | ● | sí | 🟡 |
| `wpml:executeRCLostAction` | `goBack` (N1 N3 N4), `hover` (N2). FP: `landing` también. En la UE la app no deja elegir «Continue» ✅ (manual) | ● | ● | sí | 🟡 |
| `wpml:globalTransitionalSpeed` | `2.5`, `2`, `8.0`. FP lo limita a ≤ 5 | ● | ● | sí | 🟡 |
| `wpml:droneInfo` › `droneEnumValue` | **`68`** | ● | ● | sí | 🟡 N1 N2 N3 N4 FP |
| `wpml:droneInfo` › `droneSubEnumValue` | **`0`** | ● | ● | sí | 🟡 ídem |
| `wpml:payloadInfo` | — | – | – | ❌ ausente | 🟡 N1 N2 N4. En DOC es obligatorio ✅ |
| `wpml:takeOffSecurityHeight` | — | – | – | ❌ ausente | 🟡. En DOC es obligatorio ✅ |
| `wpml:globalRTHHeight` | — | – | – | ❌ ausente | 🟡. Existe en DOC (waylines) ✅; **nuestro generador actual lo escribe** |

### 3.2 `Folder` (solo en W en los archivos nativos)

| Elemento | Valores vistos | T | W | Oblig. | Fuente |
|---|---|:-:|:-:|:-:|---|
| `Folder` | — | –* | ● | sí en W | 🟡 (*FP sí pone `Folder` en T, §4.2) |
| `wpml:templateId` | `0` | –* | ● | sí | 🟡 |
| `wpml:executeHeightMode` | `relativeToStartPoint` (único). DOC: también `WGS84`, `realTimeFollowSurface` ✅ | – | ● | sí | 🟡 |
| `wpml:waylineId` | `0` | – | ● | sí | 🟡 |
| `wpml:distance` | `0` siempre (DJI Fly no lo calcula) | – | ● | sí | 🟡 N1 N2 N4 |
| `wpml:duration` | `0` siempre | – | ● | sí | 🟡 |
| `wpml:autoFlightSpeed` | `2.5`, `8.0` (= velocidad global) | –* | ● | sí | 🟡 |

### 3.3 `Placemark` (en este orden exacto)

| # | Elemento | Valores vistos | Oblig. | Fuente |
|--:|---|---|:-:|---|
| 1 | `Point/coordinates` | `lon,lat` **sin altura**, en línea propia e indentada, 15 cifras significativas | sí | 🟡 N1 N2 N4 |
| 2 | `wpml:index` | 0…N−1 consecutivos | sí | 🟡 |
| 3 | `wpml:executeHeight` | m sobre el despegue: `50` (N1), `40.2` (N2), `60.8` (N4) | sí | 🟡 |
| 4 | `wpml:waypointSpeed` | `2.5`, `8.0`, `10.0` | sí | 🟡 |
| 5 | `wpml:waypointHeadingParam` | 6 hijos, §5.1 | sí | 🟡 |
| 6 | `wpml:waypointTurnParam` | `waypointTurnMode` + `waypointTurnDampingDist` (`0`; `12` en puntos de paso de N4) | sí | 🟡 |
| 7 | `wpml:useStraightLine` | `0` siempre en nativo. `1` solo en FP modo «Straight» | sí | 🟡 |
| 8 | `wpml:actionGroup` × 0..2 | §4 | no | 🟡 |
| 9 | `wpml:waypointGimbalHeadingParam` | `waypointGimbalPitchAngle`, `waypointGimbalYawAngle` (`0`) | sí | 🟡 |

**Ausentes en todos los `Placemark` nativos** (❌): `wpml:ellipsoidHeight`,
`wpml:height`, `wpml:useGlobalHeight`, `wpml:useGlobalSpeed`,
`wpml:useGlobalHeadingParam`, `wpml:useGlobalTurnParam`,
`wpml:gimbalPitchAngle`, `wpml:isRisky`. Son del `template.kml` Enterprise ✅ DOC.

---

## 4. Grupos de acción

### 4.1 Dos estilos nativos — **las fuentes discrepan**

| Aspecto | **Estilo A** — N1, N2 (y N3 por su recuento) | **Estilo B** — N4 (Mini 5 Pro + RC 2) |
|---|---|---|
| Inclinación del gimbal | `gimbalRotate` **solo en el WP0** + `gimbalEvenlyRotate` en cada tramo i→i+1 | `gimbalRotate` en **cada** waypoint; ningún `gimbalEvenlyRotate` |
| `waypointGimbalPitchAngle` | **`0` siempre**, aunque haya inclinación (N3 lo afirma expresamente) | **= la inclinación** del punto (`-20.0`, …) |
| `actionGroupId` | `1` = acciones en el punto, `2` = giro uniforme; **se repite en cada waypoint** | **Continuo** 1…N en todo el archivo |
| `actionId` | Continuo en todo el archivo | Continuo en todo el archivo |
| `waypointHeadingAngleEnable` | `1` en primer y último punto, `0` en los intermedios (N2); `1,1` con 2 puntos (N1) | `0` siempre, incluso con `towardPOI` |
| Números | N1: `50`, `2.5` · N2: `40.2` | Siempre un decimal: `8.0`, `60.8`, `-20.0` |
| `waypointTurnDampingDist` | `0` | `0` en paradas, `12` en puntos de paso |

❓ No sé si la diferencia es de versión de DJI Fly, de modelo, o de que N4 no
sea 100 % nativo. **Recomendación:** implementar el estilo A (dos archivos
independientes más el recuento de N3, este último sobre un RC 2) y **verificarlo
contra un KMZ del RC 2 propio** antes de darlo por cerrado.

FlyPath (🟡 FP) usa una tercera variante: un grupo por waypoint con id global,
`waypointGimbalPitchAngle` = inclinación real, sin `gimbalEvenlyRotate`. Vuela
(lo usan en campo) pero no es lo que escribe DJI Fly.

### 4.2 Campos del grupo

| Elemento | Nativo | DOC oficial | Notas |
|---|---|---|---|
| `actionGroupId` | ver 4.1 | Único en el archivo, [0, 65535] ✅ | El estilo A **incumple** la unicidad oficial |
| `actionGroupStartIndex` / `EndIndex` | i / i (en el punto); i / i+1 (tramo) | ✅ | 🟡 |
| `actionGroupMode` | **`parallel` siempre** (N1 N2 N3 N4) | **Solo `sequence`** ✅ | Contradicción directa DOC ↔ nativo. FP emite `sequence` cuando hay más de una acción en el grupo (y en el WP0 da 3,0 s al gimbal con `gimbalRotateTimeEnable=1`) para que la foto no salga antes de que el gimbal llegue 🟡 |
| `actionTrigger/actionTriggerType` | **`reachPoint` siempre**, también para `gimbalEvenlyRotate` | `reachPoint`, `betweenAdjacentPoints`, `multipleTiming`, `multipleDistance` ✅; `gimbalEvenlyRotate` «must be betweenAdjacentPoints» ✅ | Otra contradicción DOC ↔ nativo |
| `actionTriggerParam` | ❌ nunca | ✅ para `multiple*` | — |

**Disparadores en DJI Fly**

| Disparador | ¿Funciona en DJI Fly? |
|---|---|
| `reachPoint` | 🟡 sí (único visto) |
| `betweenAdjacentPoints` | ❓ nunca visto en nativo |
| `multipleTiming` | ❌ 🟡 no se ejecuta — [FlyPath #3](https://github.com/dronnix-io/FlyPath/issues/3), [drone-tm `dji.py`](https://github.com/hotosm/drone-tm/blob/HEAD/src/backend/packages/drone-flightplan/drone_flightplan/output/dji.py) |
| `multipleDistance` | ❌ 🟡 ídem: el dron hace una sola foto |

### 4.3 Funciones (`actionActuatorFunc`)

| Función | Parámetros en nativo | ¿Válida en DJI Fly? |
|---|---|---|
| `takePhoto` | `payloadPositionIndex=0`, `useGlobalPayloadLensIndex=0` (N4). FP solo el primero | 🟡 sí (N3, N4) |
| `startRecord` | solo `payloadPositionIndex=0` | 🟡 sí (N4) |
| `stopRecord` | solo `payloadPositionIndex=0` | 🟡 sí (N4) |
| `gimbalRotate` | `gimbalHeadingYawBase=aircraft`, `gimbalRotateMode=absoluteAngle`, `gimbalPitchRotateEnable=1`, `gimbalPitchRotateAngle`, `gimbalRollRotateEnable=1`, `gimbalRollRotateAngle=0`, `gimbalYawRotateEnable=0`, `gimbalYawRotateAngle=0`, `gimbalRotateTimeEnable=0`, `gimbalRotateTime=0`, `payloadPositionIndex=0` | 🟡 sí. FP pone `gimbalRollRotateEnable=0` |
| `gimbalEvenlyRotate` | `gimbalPitchRotateAngle`, `gimbalRollRotateAngle=0`, `payloadPositionIndex=0` | 🟡 sí (N1 N2 N3) |
| `hover` | N3 confirma que existe con duración (5 s) pero no publica el XML. DOC y FP: `<wpml:hoverTime>` en segundos ✅/🟡 | 🟡 sí; nombre del parámetro en nativo ❓ |
| `rotateYaw` | — (DOC: `aircraftHeading`, `aircraftPathMode`) | ❓ nunca visto |
| `zoom` | — | ❓ nunca visto; N3 muestra `ZOOMCapability.json` 1–4× pero no la acción |
| `focus`, `customDirName`, `accurateShoot`, `orientedShoot`, `panoShot`, `startTimeLapse` | — | ❓ no emitir |

En la interfaz, el Mini 4 Pro ofrece por waypoint: None / Take Photo / Start
Recording / Stop Recording, tiempo de espera, rumbo, inclinación y zoom ✅
([manual](https://terra-1-g.djicdn.com/6189933d30024fc1b331bffe4fe41837/mini-4-pro/UM/DJI_Mini_4_Pro_User_Manual_en.pdf)).

---

## 5. Rumbo y giro

### 5.1 `waypointHeadingParam` (6 hijos, este orden)

`waypointHeadingMode`, `waypointHeadingAngle`, `waypointPoiPoint`,
`waypointHeadingAngleEnable`, `waypointHeadingPathMode`, `waypointHeadingPoiIndex`.

| Modo | ¿Visto en nativo? | Cómo se escribe | Equivalente en la app ✅ |
|---|---|---|---|
| `followWayline` | 🟡 N1, N4 | `Angle=0`, `PoiPoint=0.000000,0.000000,0.000000` | Follow Course |
| `smoothTransition` | 🟡 N2 | `Angle` = rumbo en grados [−180, 180], entero o un decimal (`115.6`, `-100`) | Custom |
| `towardPOI` | 🟡 N3, N4 | `waypointPoiPoint` = **`lat,lon,alt`** (orden inverso a `coordinates`), 6 decimales; `Angle=0` | POI |
| `manually` | 🟡 N3 (un waypoint) | ❓ sin XML | Manual |
| `fixed` | ❌ nunca visto | — | No usar; el rumbo fijo se hace con `smoothTransition` |

- `waypointHeadingPathMode` = `followBadArc` siempre 🟡 (literal).
- `waypointHeadingPoiIndex` = `0` siempre 🟡.
- **`waypointHeadingAngleEnable` es el campo con más desacuerdo:** N1 `1,1`;
  N2 `1` solo en primero y último; N4 `0` siempre; FP `1` cuando hay rumbo y
  `0` con `followWayline`. dronemap voló más de 20 rutas `followWayline` con el
  patrón de N2 en un Mavic 4 Pro 🟡. ❓ No hay prueba de qué hace DJI Fly con
  un `smoothTransition` intermedio con `0` frente a `1`. Para órbitas, FP
  (que sí vuela órbitas) usa `1` en todos.
- Con `towardPOI` DJI Fly escribe la inclinación del gimbal a 0: el POI manda
  ✅ (manual) / 🟡 N3.

### 5.2 `waypointTurnMode`

| Modo | ¿Visto en nativo? | ¿Lo acepta DJI Fly? |
|---|---|---|
| `toPointAndStopWithContinuityCurvature` | 🟡 sí: primer y último punto (N1 N2 N3), y paradas (N4) | 🟡 sí |
| `toPointAndPassWithContinuityCurvature` | 🟡 sí: puntos intermedios | 🟡 sí |
| `toPointAndStopWithDiscontinuityCurvature` + `useStraightLine=1` | ❌ no en nativo | 🟡 **vuela** recto parando en cada punto (FlyPath PR #7 con Mini 5 Pro; el mantenedor lo repitió con Mini 4 Pro; dronemap con Mavic 4 Pro). **Pero se desordena al re-guardar** (§6) |
| `coordinateTurn` | ❌ no | ❓ sin evidencia; no usar |

---

## 6. Trampas conocidas

| # | Trampa | Estado y fuente |
|--:|---|---|
| 1 | **Ruta recta re-guardada = waypoints desordenados.** Si una misión con `…DiscontinuityCurvature` + `useStraightLine=1` se abre y se guarda en el mando, o pasa por la sincronización en la nube, DJI Fly reconecta los waypoints en otro orden. Reproducido en Mini 4 Pro + RC 2. La ruta curva nativa no lo sufre | 🟡 [FlyPath #13](https://github.com/dronnix-io/FlyPath/issues/13) |
| 2 | **¿Waypoints también en `template.kml`?** FP ≥ 2.0.3 añade a T un `Folder` con `templateType=waypoint`, `templateId`, `waylineCoordinateSysParam` {`coordinateMode=WGS84`, `heightMode`, `positioningType=GPS`}, `autoFlightSpeed`, `globalHeight`, `caliFlightEnable=0`, `gimbalPitchMode=usePointSetting` y **los mismos `Placemark` que W**, porque «DJI Fly rebuilds the mission from template.kml on save». Los archivos nativos **no** tienen nada de eso | 🟡 FP ↔ N1 N2 N3 N4: **desacuerdo**. ❓ no sabemos cuál sobrevive mejor a un re-guardado |
| 3 | DJI Fly solo lista misiones que creó él: hay que sobrescribir un hueco existente, no crear carpeta nueva | 🟡 Altamira, Mini5Planner (ver [DJI_COMPATIBILITY.md §3](DJI_COMPATIBILITY.md)) |
| 4 | El archivo es «vivo»: editar y guardar en DJI Fly lo reescribe de inmediato | 🟡 N3 |
| 5 | Primera foto antes de que el gimbal llegue a −90° | 🟡 FP (lo resuelve con grupo `sequence` y 3 s) |
| 6 | Waypoints muy juntos pierden fotos (mínimo 2 s entre fotos a 12 MP ✅). Un `hover` de 2 s lo arregló en Mini 5 Pro | 🟡 [foro Litchi](https://forum.flylitchi.com/t/lichi-hub-waypoint-flight-pictures-at-wrong-spots/28578) |
| 7 | Máx. 200 waypoints ✅; misiones densas pueden no ejecutarse | 🟡 FlyPath #3 |
| 8 | DJI Fly puede aplicar su propio «End of Flight» e ignorar `finishAction` | 🟡 Mini5Planner |
| 9 | `droneEnumValue`: 68 es lo nativo, pero circulan 67+payload 53, 100, 144, 97 | 🟡 [dronemap §3](https://github.com/zhongyuqianlaw-alt/dronemap/blob/HEAD/docs/wpml_notes.md). ❓ no se sabe si DJI Fly lo valida |
| 10 | Límites reales de la aeronave: `waypoint/capability/*.json` en el mando (velocidad 0,1–15; gimbal −90…+55 en N3) | 🟡 N3. Leer los del equipo propio |
| 11 | Alturas < 2 m rechazadas | 🟡 Altamira (Mini 5 Pro) |

---

## 7. Diferencias con nuestro generador actual (`src/lib/mission.js`)

| Hoy | Nativo |
|---|---|
| Solo `waylines.wpml` | + `template.kml` (autor, tiempos, `missionConfig`) |
| `xmlns:wpml="http://www.dji.com/wpmz/1.0.2"` | `http://www.uav.com/wpmz/1.0.2` |
| `globalRTHHeight` en `missionConfig` | No existe |
| `Folder` sin `distance` ni `duration` | Ambos, a `0` |
| `coordinates` en línea, 8 decimales | Línea propia, 15 cifras significativas |
| `waypointHeadingParam` con 1 hijo (`followWayline`) o 5 | Siempre 6 hijos |
| `…DiscontinuityCurvature` + `useStraightLine=1` | Continuity + `0` (curvo). Lo nuestro vuela 🟡 pero ver trampa 1 |
| `actionGroupMode=sequence` | `parallel` |
| `actionGroupId = i+1`, `actionId = i*10+n` | Estilo A: grupo 1/2 por punto, `actionId` continuo |
| `gimbalRotate` sin par `gimbalEvenlyRotate`; `gimbalRollRotateEnable=0` | Estilo A: + `gimbalEvenlyRotate` por tramo; `…RollRotateEnable=1` |
| `takePhoto` sin `useGlobalPayloadLensIndex` | Con él (N4) |
| Sin `waypointGimbalHeadingParam` | Siempre presente al final del `Placemark` |
| Último waypoint con foto | En nativo el último no lleva acciones (❓ si es obligatorio; N4 sí tiene acciones hasta el final) |

**Decisión de diseño pendiente (no resoluble con documentación):** para una
rejilla fotogramétrica interesa «recto + parar + foto», que no es nativo y se
rompe al re-guardar; lo nativo (curvo) sobrevive pero redondea los giros.
Opciones: (a) curvo con waypoint por foto (las pasadas quedan casi rectas con
puntos densos, según FP); (b) recto, con aviso bloqueante «no guardar en el
mando ni sincronizar». Decidir tras la Prueba 0.
