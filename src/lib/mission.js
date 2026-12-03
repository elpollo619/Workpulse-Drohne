// Planificador de misiones de mapeo para DJI Mini 4 Pro.
//
// A partir de un polígono dibujado en el mapa genera una rejilla "cortacésped"
// con los solapes correctos para fotogrametría, y la exporta como misión
// waypoint KMZ en formato DJI WPML — el mismo que usa DJI Fly.
//
// Instalación en el mando (DJI RC 2): crear una misión cualquiera en DJI Fly,
// conectar el mando por USB, y reemplazar su archivo KMZ en
// /Android/data/dji.go.v5/files/waypoint/<uuid>/<uuid>.kmz por el generado
// (manteniendo el nombre). Ver docs/PLAN-DE-VUELO.md.
//
// Nota: droneEnumValue=68/subEnumValue=0 es el valor que la comunidad ha
// verificado que DJI Fly acepta para drones de consumo (Litchi Utilities,
// foros MavicPilots); DJI no documenta oficialmente valores para el Mini 4 Pro.

import { zipSync, strToU8 } from 'fflate'
import { mPerDegLat, mPerDegLon } from './geo.js'

// Óptica del DJI Mini 4 Pro (sensor 1/1.3", 24 mm equivalentes). DJI no
// publica las dimensiones del sensor: se derivan del píxel de 2,4 µm × 4032 px
// y de la focal real del EXIF (6,72 mm). Incertidumbre ±3 % — ver
// docs/DJI_MINI_4_PRO.md. (Hasta la v0.1 se usaban 9,8 × 7,3 / 6,7 mm, que
// sobrestimaban la huella un 2–4 %.)
export const MINI4PRO = {
  sensorWidthMM: 9.6,
  sensorHeightMM: 7.2,
  focalMM: 6.72,
  imageWidthPX: 4032, // modo 12 MP (por defecto)
  imageHeightPX: 3024,
}

/** Límite oficial de waypoints por misión en DJI Fly. */
export const MAX_WAYPOINTS = 200
/** Intervalo mínimo entre fotos a 12 MP (disparo temporizado). */
export const MIN_PHOTO_INTERVAL_S = 2

// Latitud media de Suiza: exacto aquí (±0.03 %), < 0.6 % en el resto del mundo.
const METERS_PER_DEG_LAT = mPerDegLat(46.8)
const metersPerDegLon = mPerDegLon

/**
 * Calcula la rejilla de vuelo dentro de un polígono.
 *
 * @param {Array<[lng,lat]>} ring        polígono en WGS84
 * @param {object} opts
 * @param {number} opts.altitude         altura de vuelo AGL en m (def. 70)
 * @param {number} opts.frontOverlap     solape frontal 0-1 (def. 0.8)
 * @param {number} opts.sideOverlap      solape lateral 0-1 (def. 0.7)
 * @param {number} opts.speed            velocidad m/s (def. 5)
 * @param {boolean} [opts.cross]         doble rejilla: añade una pasada perpendicular
 * @returns {{ waypoints:Array<{lng,lat}>, lines:number, photoCount:number,
 *            gsdCM:number, distanceM:number, durationMin:number,
 *            lineSpacingM:number, photoSpacingM:number, tooMany:boolean }}
 */
export function planGrid(ring, opts = {}) {
  const { altitude = 70, frontOverlap = 0.8, sideOverlap = 0.7, speed = 5 } = opts
  const cam = MINI4PRO

  // Huella de una foto en el suelo, en metros.
  const footprintW = (cam.sensorWidthMM / 1000) * altitude / (cam.focalMM / 1000)
  const footprintH = (cam.sensorHeightMM / 1000) * altitude / (cam.focalMM / 1000)
  const lineSpacing = footprintW * (1 - sideOverlap)
  const photoSpacing = footprintH * (1 - frontOverlap)
  const gsdCM = ((cam.sensorWidthMM * altitude * 1000) / (cam.focalMM * cam.imageWidthPX)) / 10

  // Proyección local equirectangular (suficiente para zonas de mapeo pequeñas).
  const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length
  const lng0 = ring.reduce((s, p) => s + p[0], 0) / ring.length
  const kx = metersPerDegLon(lat0)
  const toXY = ([lng, lat]) => [(lng - lng0) * kx, (lat - lat0) * METERS_PER_DEG_LAT]
  const toLngLat = ([x, y]) => [lng0 + x / kx, lat0 + y / METERS_PER_DEG_LAT]

  // Una pasada de serpentina sobre un polígono en metros. swap=true intercambia
  // los ejes: las líneas van norte-sur (segunda pasada de la doble rejilla).
  const waypoints = []
  let distance = 0
  let lineCount = 0
  const pass = (swap) => {
    const pts = ring.map(toXY).map(([x, y]) => (swap ? [y, x] : [x, y]))
    const ys = pts.map((p) => p[1])
    const minY = Math.min(...ys)
    const maxY = Math.max(...ys)

    // Escaneo: líneas separadas lineSpacing, recortadas al polígono.
    const rows = []
    for (let y = minY + lineSpacing / 2; y <= maxY; y += lineSpacing) {
      const xs = []
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i]
        const [x2, y2] = pts[(i + 1) % pts.length]
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
        }
      }
      xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2) {
        // Margen de media huella para cubrir el borde del polígono.
        rows.push({ y, x1: xs[k] - photoSpacing / 2, x2: xs[k + 1] + photoSpacing / 2 })
      }
    }

    // Serpentina: fotos equiespaciadas a lo largo de cada línea, alternando sentido.
    rows.forEach((row, i) => {
      const len = row.x2 - row.x1
      const n = Math.max(2, Math.ceil(len / photoSpacing) + 1)
      const xsRow = Array.from({ length: n }, (_, j) => row.x1 + (j * len) / (n - 1))
      if (i % 2 === 1) xsRow.reverse()
      for (const x of xsRow) waypoints.push(toLngLat(swap ? [row.y, x] : [x, row.y]))
      distance += len
      if (i > 0) distance += lineSpacing
    })
    lineCount += rows.length
  }
  pass(false)
  // Doble rejilla: segunda pasada perpendicular (tejados inclinados, modelos 3D).
  if (opts.cross) pass(true)
  const rows = { length: lineCount }

  const durationMin = (distance / speed + rows.length * 4 + 90) / 60

  return {
    waypoints,
    lines: rows.length,
    photoCount: waypoints.length,
    gsdCM,
    distanceM: distance,
    durationMin,
    lineSpacingM: lineSpacing,
    photoSpacingM: photoSpacing,
    tooMany: waypoints.length > MAX_WAYPOINTS,
    // Tiempo entre fotos a la velocidad elegida (relevante si se vuela a mano
    // con disparo temporizado: por debajo de 2 s la cámara no llega).
    photoIntervalS: photoSpacing / speed,
    intervalTooShort: photoSpacing / speed < MIN_PHOTO_INTERVAL_S,
  }
}

/**
 * ⛰️ Terrain-follow: adapta la altura de cada waypoint al terreno oficial
 * para mantener la altura sobre el suelo (y por tanto el GSD) constante.
 * El Mini 4 Pro interpreta executeHeight relativo al punto de despegue, así
 * que las alturas se calculan respecto al terreno del PRIMER waypoint —
 * despega cerca de él.
 *
 * @param {Array<[lng,lat]>} waypoints  rejilla de planGrid
 * @param {Array<{dist:number, alt:number}>} profile  perfil oficial a lo largo
 *        de la serpentina (fetchSwissProfile(waypoints))
 * @param {number} agl  altura deseada sobre el terreno en m
 * @returns {null|{waypoints:Array<{lng,lat,alt}>, terrainMinM:number,
 *          terrainMaxM:number, rangeM:number, clampedCount:number}}
 */
export function applyTerrainFollow(waypoints, profile, agl) {
  if (!profile?.length || waypoints.length < 2) return null
  const valid = profile.filter((p) => p.alt != null)
  if (valid.length < 2) return null

  // Distancia acumulada de cada waypoint a lo largo de la ruta.
  const lat0 = waypoints[0][1]
  const kx = metersPerDegLon(lat0)
  const cum = [0]
  for (let i = 1; i < waypoints.length; i++) {
    const dx = (waypoints[i][0] - waypoints[i - 1][0]) * kx
    const dy = (waypoints[i][1] - waypoints[i - 1][1]) * METERS_PER_DEG_LAT
    cum.push(cum[i - 1] + Math.hypot(dx, dy))
  }

  // Terreno interpolado linealmente en el perfil para una distancia dada.
  const terrainAt = (d) => {
    if (d <= valid[0].dist) return valid[0].alt
    for (let i = 1; i < valid.length; i++) {
      if (d <= valid[i].dist) {
        const a = valid[i - 1]
        const b = valid[i]
        const t = b.dist === a.dist ? 0 : (d - a.dist) / (b.dist - a.dist)
        return a.alt + t * (b.alt - a.alt)
      }
    }
    return valid[valid.length - 1].alt
  }

  const terr0 = terrainAt(0)
  let terrainMin = Infinity
  let terrainMax = -Infinity
  let clampedCount = 0
  const out = waypoints.map((wp, i) => {
    const t = terrainAt(cum[i])
    if (t < terrainMin) terrainMin = t
    if (t > terrainMax) terrainMax = t
    // Altura relativa al despegue (junto al primer waypoint).
    let alt = Math.round((agl + (t - terr0)) * 10) / 10
    const clamped = Math.min(120, Math.max(20, alt))
    if (clamped !== alt) clampedCount++
    return { lng: wp[0], lat: wp[1], alt: clamped }
  })

  return {
    waypoints: out,
    terrainMinM: terrainMin,
    terrainMaxM: terrainMax,
    rangeM: terrainMax - terrainMin,
    clampedCount,
  }
}

/**
 * 🏠 Misión de órbita para fachadas: círculos a varias alturas alrededor de un
 * edificio, con el drone siempre mirando al centro y el gimbal apuntando a la
 * fachada o al techo según el nivel. Es lo que capta ventanas, puertas y
 * aleros que una rejilla nadir (mirando hacia abajo) nunca ve.
 *
 * @param {[number, number]} center   centro del edificio [lng, lat]
 * @param {object} opts
 * @param {number} opts.radius            radio de órbita en m (def. 15)
 * @param {number} opts.buildingHeightM   altura del edificio en m (def. 8)
 * @param {number} opts.photosPerOrbit    fotos por vuelta (def. 24)
 * @param {number} opts.speed             velocidad m/s (def. 2.5)
 */
export function planOrbit(center, opts = {}) {
  const { radius = 15, buildingHeightM = 8, photosPerOrbit = 24, speed = 2.5 } = opts
  const [lng0, lat0] = center
  const kx = metersPerDegLon(lat0)
  const H = buildingHeightM
  const cam = MINI4PRO

  // Tres niveles: fachada baja (cámara casi horizontal), fachada alta/aleros,
  // y techo en oblicuo. "aim" es la altura del edificio a la que apunta.
  const levels = [
    { alt: Math.max(4, H * 0.45), aim: H * 0.45 },
    { alt: H + 3, aim: H * 0.8 },
    { alt: H + Math.max(6, radius * 0.6), aim: H },
  ]

  const round1 = (v) => Math.round(v * 10) / 10
  const waypoints = []
  for (let li = 0; li < levels.length; li++) {
    const lv = levels[li]
    const pitch = round1(-(Math.atan2(lv.alt - lv.aim, radius) * 180) / Math.PI)
    lv.pitch = pitch
    for (let k = 0; k < photosPerOrbit; k++) {
      // Sentido alterno por nivel: ahorra el retorno al punto inicial.
      const dir = li % 2 === 0 ? 1 : -1
      const theta = dir * ((2 * Math.PI * k) / photosPerOrbit)
      const x = radius * Math.sin(theta)
      const y = radius * Math.cos(theta)
      // Rumbo hacia el centro: vector (-x, -y); ángulo horario desde el norte.
      let heading = (Math.atan2(-x, -y) * 180) / Math.PI
      if (heading > 180) heading -= 360
      waypoints.push({
        lng: lng0 + x / kx,
        lat: lat0 + y / METERS_PER_DEG_LAT,
        alt: round1(lv.alt),
        headingDeg: round1(heading),
        gimbalPitchDeg: Math.max(-90, Math.min(20, pitch)),
        level: li,
      })
    }
  }

  // GSD sobre la fachada a la distancia del radio (mejor que en nadir).
  const gsdCM = ((cam.sensorWidthMM * radius * 1000) / (cam.focalMM * cam.imageWidthPX)) / 10
  const distanceM =
    levels.length * 2 * Math.PI * radius +
    levels.reduce((s, lv, i) => s + (i ? Math.abs(lv.alt - levels[i - 1].alt) : lv.alt), 0)
  const durationMin = (distanceM / speed + waypoints.length * 3 + 90) / 60
  const maxAlt = Math.max(...levels.map((l) => l.alt))

  return {
    waypoints,
    photoCount: waypoints.length,
    gsdCM,
    distanceM,
    durationMin,
    maxAlt,
    levels: levels.map((l) => ({ alt: round1(l.alt), pitch: l.pitch })),
    tooMany: waypoints.length > MAX_WAYPOINTS,
  }
}

/**
 * 🧱 Barrido vertical de fachada: el dron recorre un plano paralelo al muro en
 * franjas horizontales (serpentina), siempre mirando perpendicular a la
 * fachada y con la cámara horizontal. Da fotos frontales con solape, que son
 * las que sirven para el plano de fachada y para reconstruir el muro en 3D.
 *
 * @param {[number,number]} a  un extremo de la fachada [lng, lat]
 * @param {[number,number]} b  el otro extremo
 * @param {object} [o]
 * @param {number} [o.distance=8]   separación del muro en m
 * @param {number} [o.heightM=8]    altura de la fachada en m
 * @param {number} [o.minAlt=2.5]   altura de la franja más baja
 * @param {number} [o.overlap=0.7]  solape entre fotos (horizontal y vertical)
 * @param {boolean} [o.flip=false]  volar por el otro lado de la línea
 * @param {number} [o.speed=1.5]
 */
export function planFacadeScan(a, b, o = {}) {
  const { distance = 8, heightM = 8, minAlt = 2.5, overlap = 0.7, flip = false, speed = 1.5 } = o
  const cam = MINI4PRO
  const lat0 = (a[1] + b[1]) / 2
  const kx = metersPerDegLon(lat0)
  const ky = mPerDegLat(lat0)
  const dx = (b[0] - a[0]) * kx
  const dy = (b[1] - a[1]) * ky
  const len = Math.hypot(dx, dy)
  if (len < 0.5) return null
  const ux = dx / len
  const uy = dy / len
  // Normal hacia el lado de vuelo (izquierda del sentido a→b; flip = derecha).
  const side = flip ? -1 : 1
  const nx = -uy * side
  const ny = ux * side
  // El dron mira hacia el muro: rumbo = dirección opuesta a la normal.
  let heading = (Math.atan2(-nx, -ny) * 180) / Math.PI
  if (heading > 180) heading -= 360

  const fw = (cam.sensorWidthMM * distance) / cam.focalMM // huella horizontal sobre el muro
  const fh = (cam.sensorHeightMM * distance) / cam.focalMM // huella vertical
  const stepH = fw * (1 - overlap)
  const stepV = fh * (1 - overlap)
  const cols = Math.max(2, Math.ceil(len / stepH) + 1)
  const top = Math.max(minAlt, heightM - fh / 2 + stepV / 2) // la franja alta cubre el borde superior
  const rows = Math.max(1, Math.ceil((top - minAlt) / stepV) + 1)
  const round1 = (v) => Math.round(v * 10) / 10

  const waypoints = []
  for (let r = 0; r < rows; r++) {
    const alt = rows === 1 ? Math.max(minAlt, heightM / 2) : minAlt + (r * (top - minAlt)) / (rows - 1)
    for (let c = 0; c < cols; c++) {
      const cc = r % 2 === 0 ? c : cols - 1 - c
      const t = (cc * len) / (cols - 1)
      const x = ux * t + nx * distance
      const y = uy * t + ny * distance
      waypoints.push({ lng: a[0] + x / kx, lat: a[1] + y / ky, alt: round1(alt), headingDeg: round1(heading), gimbalPitchDeg: 0, level: r })
    }
  }
  const distanceM = rows * len + (rows > 1 ? top - minAlt : 0)
  return {
    waypoints, rows, cols, photoCount: waypoints.length,
    gsdCM: (cam.sensorWidthMM * distance * 100) / (cam.focalMM * cam.imageWidthPX),
    footprintWM: fw, footprintHM: fh, lengthM: len, headingDeg: round1(heading),
    distanceM, durationMin: (distanceM / speed + waypoints.length * 3 + 60) / 60,
    maxAlt: Math.max(...waypoints.map((w) => w.alt)),
    tooMany: waypoints.length > MAX_WAYPOINTS,
  }
}

const gimbalActionXML = (id, pitch) => `        <wpml:action>
          <wpml:actionId>${id}</wpml:actionId>
          <wpml:actionActuatorFunc>gimbalRotate</wpml:actionActuatorFunc>
          <wpml:actionActuatorFuncParam>
            <wpml:gimbalHeadingYawBase>aircraft</wpml:gimbalHeadingYawBase>
            <wpml:gimbalRotateMode>absoluteAngle</wpml:gimbalRotateMode>
            <wpml:gimbalPitchRotateEnable>1</wpml:gimbalPitchRotateEnable>
            <wpml:gimbalPitchRotateAngle>${pitch}</wpml:gimbalPitchRotateAngle>
            <wpml:gimbalRollRotateEnable>0</wpml:gimbalRollRotateEnable>
            <wpml:gimbalRollRotateAngle>0</wpml:gimbalRollRotateAngle>
            <wpml:gimbalYawRotateEnable>0</wpml:gimbalYawRotateEnable>
            <wpml:gimbalYawRotateAngle>0</wpml:gimbalYawRotateAngle>
            <wpml:gimbalRotateTimeEnable>0</wpml:gimbalRotateTimeEnable>
            <wpml:gimbalRotateTime>0</wpml:gimbalRotateTime>
            <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
          </wpml:actionActuatorFuncParam>
        </wpml:action>`

// Un waypoint puede ser [lng, lat] (rejilla nadir) u objeto
// { lng, lat, alt?, headingDeg?, gimbalPitchDeg? } (órbita de fachadas).
const wpXML = (wp, i, altitude, speed, isFirst) => {
  const lng = wp.lng ?? wp[0]
  const lat = wp.lat ?? wp[1]
  const height = wp.alt ?? altitude
  // Rumbo: por defecto sigue la línea; con headingDeg gira suavemente hasta
  // ese rumbo (apuntando al edificio en las órbitas).
  const headingXML = wp.headingDeg != null
    ? `      <wpml:waypointHeadingParam>
        <wpml:waypointHeadingMode>smoothTransition</wpml:waypointHeadingMode>
        <wpml:waypointHeadingAngle>${wp.headingDeg}</wpml:waypointHeadingAngle>
        <wpml:waypointPoiPoint>0.000000,0.000000,0.000000</wpml:waypointPoiPoint>
        <wpml:waypointHeadingAngleEnable>1</wpml:waypointHeadingAngleEnable>
        <wpml:waypointHeadingPathMode>followBadArc</wpml:waypointHeadingPathMode>
      </wpml:waypointHeadingParam>`
    : `      <wpml:waypointHeadingParam>
        <wpml:waypointHeadingMode>followWayline</wpml:waypointHeadingMode>
      </wpml:waypointHeadingParam>`

  // Acciones al llegar: gimbal (si procede) y foto, en secuencia.
  const actions = []
  if (wp.gimbalPitchDeg != null) {
    actions.push(gimbalActionXML(i * 10 + 1, wp.gimbalPitchDeg))
  } else if (isFirst) {
    actions.push(gimbalActionXML(100, -90)) // rejilla nadir: cámara vertical
  }
  actions.push(`        <wpml:action>
          <wpml:actionId>${i * 10 + 2}</wpml:actionId>
          <wpml:actionActuatorFunc>takePhoto</wpml:actionActuatorFunc>
          <wpml:actionActuatorFuncParam>
            <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
          </wpml:actionActuatorFuncParam>
        </wpml:action>`)

  return `    <Placemark>
      <Point><coordinates>${lng.toFixed(8)},${lat.toFixed(8)}</coordinates></Point>
      <wpml:index>${i}</wpml:index>
      <wpml:executeHeight>${height}</wpml:executeHeight>
      <wpml:waypointSpeed>${speed}</wpml:waypointSpeed>
${headingXML}
      <wpml:waypointTurnParam>
        <wpml:waypointTurnMode>toPointAndStopWithDiscontinuityCurvature</wpml:waypointTurnMode>
        <wpml:waypointTurnDampingDist>0</wpml:waypointTurnDampingDist>
      </wpml:waypointTurnParam>
      <wpml:useStraightLine>1</wpml:useStraightLine>
      <wpml:actionGroup>
        <wpml:actionGroupId>${i + 1}</wpml:actionGroupId>
        <wpml:actionGroupStartIndex>${i}</wpml:actionGroupStartIndex>
        <wpml:actionGroupEndIndex>${i}</wpml:actionGroupEndIndex>
        <wpml:actionGroupMode>sequence</wpml:actionGroupMode>
        <wpml:actionTrigger><wpml:actionTriggerType>reachPoint</wpml:actionTriggerType></wpml:actionTrigger>
${actions.join('\n')}
      </wpml:actionGroup>
    </Placemark>`
}

/** Genera el XML de waylines.wpml para la misión. */
export function buildWaylinesWPML(waypoints, { altitude = 70, speed = 5 } = {}) {
  const placemarks = waypoints
    .map((wp, i) => wpXML(wp, i, altitude, speed, i === 0))
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:wpml="http://www.dji.com/wpmz/1.0.2">
  <Document>
    <wpml:missionConfig>
      <wpml:flyToWaylineMode>safely</wpml:flyToWaylineMode>
      <wpml:finishAction>goHome</wpml:finishAction>
      <wpml:exitOnRCLost>executeLostAction</wpml:exitOnRCLost>
      <wpml:executeRCLostAction>goBack</wpml:executeRCLostAction>
      <wpml:globalTransitionalSpeed>${speed}</wpml:globalTransitionalSpeed>
      <wpml:globalRTHHeight>${Math.max(altitude, 60)}</wpml:globalRTHHeight>
      <wpml:droneInfo>
        <wpml:droneEnumValue>68</wpml:droneEnumValue>
        <wpml:droneSubEnumValue>0</wpml:droneSubEnumValue>
      </wpml:droneInfo>
    </wpml:missionConfig>
    <Folder>
      <wpml:templateId>0</wpml:templateId>
      <wpml:executeHeightMode>relativeToStartPoint</wpml:executeHeightMode>
      <wpml:waylineId>0</wpml:waylineId>
      <wpml:autoFlightSpeed>${speed}</wpml:autoFlightSpeed>
${placemarks}
    </Folder>
  </Document>
</kml>
`
}

// ---------------------------------------------------------------------------
// Dialecto NATIVO de DJI Fly (ver docs/DJI_WPML_NATIVE.md).
// DJI no lo documenta: se reconstruyó a partir de archivos reales guardados
// por DJI Fly (dos de ellos leídos de un DJI RC 2). Diferencias clave con el
// formato v0.1 de arriba: dos archivos (template.kml + waylines.wpml),
// espacio de nombres uav.com, 6 hijos en el rumbo, coordenadas en línea
// propia y waypointGimbalHeadingParam al final de cada punto.
// ⚠️ Sin validar todavía en nuestro Mini 4 Pro (docs/FIELD_TESTS.md, prueba 0).
// ---------------------------------------------------------------------------

const NS_FLY = 'http://www.uav.com/wpmz/1.0.2'
const num1 = (v) => (Math.round(v * 10) / 10).toString()

function flyMissionConfig(speed) {
  return `    <wpml:missionConfig>
      <wpml:flyToWaylineMode>safely</wpml:flyToWaylineMode>
      <wpml:finishAction>goHome</wpml:finishAction>
      <wpml:exitOnRCLost>executeLostAction</wpml:exitOnRCLost>
      <wpml:executeRCLostAction>goBack</wpml:executeRCLostAction>
      <wpml:globalTransitionalSpeed>${num1(speed)}</wpml:globalTransitionalSpeed>
      <wpml:droneInfo>
        <wpml:droneEnumValue>68</wpml:droneEnumValue>
        <wpml:droneSubEnumValue>0</wpml:droneSubEnumValue>
      </wpml:droneInfo>
    </wpml:missionConfig>`
}

const flyGimbalAction = (id, pitch) => `          <wpml:action>
            <wpml:actionId>${id}</wpml:actionId>
            <wpml:actionActuatorFunc>gimbalRotate</wpml:actionActuatorFunc>
            <wpml:actionActuatorFuncParam>
              <wpml:gimbalHeadingYawBase>aircraft</wpml:gimbalHeadingYawBase>
              <wpml:gimbalRotateMode>absoluteAngle</wpml:gimbalRotateMode>
              <wpml:gimbalPitchRotateEnable>1</wpml:gimbalPitchRotateEnable>
              <wpml:gimbalPitchRotateAngle>${num1(pitch)}</wpml:gimbalPitchRotateAngle>
              <wpml:gimbalRollRotateEnable>1</wpml:gimbalRollRotateEnable>
              <wpml:gimbalRollRotateAngle>0</wpml:gimbalRollRotateAngle>
              <wpml:gimbalYawRotateEnable>0</wpml:gimbalYawRotateEnable>
              <wpml:gimbalYawRotateAngle>0</wpml:gimbalYawRotateAngle>
              <wpml:gimbalRotateTimeEnable>0</wpml:gimbalRotateTimeEnable>
              <wpml:gimbalRotateTime>0</wpml:gimbalRotateTime>
              <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
            </wpml:actionActuatorFuncParam>
          </wpml:action>`

const flyPhotoAction = (id) => `          <wpml:action>
            <wpml:actionId>${id}</wpml:actionId>
            <wpml:actionActuatorFunc>takePhoto</wpml:actionActuatorFunc>
            <wpml:actionActuatorFuncParam>
              <wpml:payloadPositionIndex>0</wpml:payloadPositionIndex>
              <wpml:useGlobalPayloadLensIndex>0</wpml:useGlobalPayloadLensIndex>
            </wpml:actionActuatorFuncParam>
          </wpml:action>`

/**
 * Archivos de una misión en el dialecto nativo de DJI Fly.
 *
 * @param {Array} waypoints  [lng,lat] u objetos {lng,lat,alt?,headingDeg?,gimbalPitchDeg?}
 * @param {object} [o]
 * @param {number} [o.altitude=70]  altura (m sobre el despegue) si el punto no trae la suya
 * @param {number} [o.speed=5]
 * @param {'straight'|'curved'} [o.path='straight']
 *   straight: recto, parando en cada punto (lo han volado terceros con Mini 4
 *             Pro, pero DJI Fly desordena la ruta si se vuelve a guardar en el
 *             mando o se sincroniza);
 *   curved:   trazado curvo nativo (sobrevive a guardados; redondea los giros).
 * @param {number} [o.now]  marca de tiempo en ms (inyectable para pruebas)
 * @returns {{template:string, waylines:string}}
 */
export function buildFlyMission(waypoints, { altitude = 70, speed = 5, path = 'straight', now = Date.now() } = {}) {
  const n = waypoints.length
  let actionId = 0
  let groupId = 0
  const placemarks = waypoints.map((wp, i) => {
    const lng = wp.lng ?? wp[0]
    const lat = wp.lat ?? wp[1]
    const height = wp.alt ?? altitude
    // Rejilla nadir: la cámara baja a −90° en el primer punto y se queda así.
    const pitch = wp.gimbalPitchDeg ?? -90
    const setGimbal = wp.gimbalPitchDeg != null || i === 0
    const hasHeading = wp.headingDeg != null
    const turnMode = path === 'straight'
      ? 'toPointAndStopWithDiscontinuityCurvature'
      : (i === 0 || i === n - 1 ? 'toPointAndStopWithContinuityCurvature' : 'toPointAndPassWithContinuityCurvature')

    const actions = []
    if (setGimbal) actions.push(flyGimbalAction(++actionId, pitch))
    actions.push(flyPhotoAction(++actionId))

    return `      <Placemark>
        <Point>
          <coordinates>
            ${lng.toPrecision(15)},${lat.toPrecision(15)}
          </coordinates>
        </Point>
        <wpml:index>${i}</wpml:index>
        <wpml:executeHeight>${num1(height)}</wpml:executeHeight>
        <wpml:waypointSpeed>${num1(speed)}</wpml:waypointSpeed>
        <wpml:waypointHeadingParam>
          <wpml:waypointHeadingMode>${hasHeading ? 'smoothTransition' : 'followWayline'}</wpml:waypointHeadingMode>
          <wpml:waypointHeadingAngle>${hasHeading ? num1(wp.headingDeg) : 0}</wpml:waypointHeadingAngle>
          <wpml:waypointPoiPoint>0.000000,0.000000,0.000000</wpml:waypointPoiPoint>
          <wpml:waypointHeadingAngleEnable>${hasHeading ? 1 : 0}</wpml:waypointHeadingAngleEnable>
          <wpml:waypointHeadingPathMode>followBadArc</wpml:waypointHeadingPathMode>
          <wpml:waypointHeadingPoiIndex>0</wpml:waypointHeadingPoiIndex>
        </wpml:waypointHeadingParam>
        <wpml:waypointTurnParam>
          <wpml:waypointTurnMode>${turnMode}</wpml:waypointTurnMode>
          <wpml:waypointTurnDampingDist>0</wpml:waypointTurnDampingDist>
        </wpml:waypointTurnParam>
        <wpml:useStraightLine>${path === 'straight' ? 1 : 0}</wpml:useStraightLine>
        <wpml:actionGroup>
          <wpml:actionGroupId>${++groupId}</wpml:actionGroupId>
          <wpml:actionGroupStartIndex>${i}</wpml:actionGroupStartIndex>
          <wpml:actionGroupEndIndex>${i}</wpml:actionGroupEndIndex>
          <wpml:actionGroupMode>${actions.length > 1 ? 'sequence' : 'parallel'}</wpml:actionGroupMode>
          <wpml:actionTrigger>
            <wpml:actionTriggerType>reachPoint</wpml:actionTriggerType>
          </wpml:actionTrigger>
${actions.join('\n')}
        </wpml:actionGroup>
        <wpml:waypointGimbalHeadingParam>
          <wpml:waypointGimbalPitchAngle>${num1(pitch)}</wpml:waypointGimbalPitchAngle>
          <wpml:waypointGimbalYawAngle>0</wpml:waypointGimbalYawAngle>
        </wpml:waypointGimbalHeadingParam>
      </Placemark>`
  }).join('\n')

  const head = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:wpml="${NS_FLY}">
  <Document>`
  const template = `${head}
    <wpml:author>fly</wpml:author>
    <wpml:createTime>${now}</wpml:createTime>
    <wpml:updateTime>${now}</wpml:updateTime>
${flyMissionConfig(speed)}
  </Document>
</kml>
`
  const waylines = `${head}
${flyMissionConfig(speed)}
    <Folder>
      <wpml:templateId>0</wpml:templateId>
      <wpml:executeHeightMode>relativeToStartPoint</wpml:executeHeightMode>
      <wpml:waylineId>0</wpml:waylineId>
      <wpml:distance>0</wpml:distance>
      <wpml:duration>0</wpml:duration>
      <wpml:autoFlightSpeed>${num1(speed)}</wpml:autoFlightSpeed>
${placemarks}
    </Folder>
  </Document>
</kml>
`
  return { template, waylines }
}

/** Formatos de misión disponibles (el usuario elige; por defecto el nativo recto). */
export const MISSION_FORMATS = ['fly-straight', 'fly-curved', 'legacy']

/** Contenido del KMZ (nombre de entrada → bytes) para el formato elegido. */
export function buildMissionKMZ(waypoints, opts = {}) {
  const format = opts.format ?? 'fly-straight'
  if (format === 'legacy') return zipSync({ 'wpmz/waylines.wpml': strToU8(buildWaylinesWPML(waypoints, opts)) })
  const { template, waylines } = buildFlyMission(waypoints, { ...opts, path: format === 'fly-curved' ? 'curved' : 'straight' })
  // El orden importa: template.kml primero, como en los archivos de DJI Fly.
  return zipSync({ 'wpmz/template.kml': strToU8(template), 'wpmz/waylines.wpml': strToU8(waylines) })
}

/** Empaqueta la misión como KMZ y la descarga. */
export function downloadMissionKMZ(name, waypoints, opts = {}) {
  const kmz = buildMissionKMZ(waypoints, opts)
  const blob = new Blob([kmz], { type: 'application/vnd.google-earth.kmz' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name || 'mision'}.kmz`
  a.click()
  URL.revokeObjectURL(url)
}
