// 🛡️ Comprobación de seguridad de una ruta ANTES de volar: ¿pasa el dron por
// encima de todo (edificios, árboles) con margen? ¿Hay agua o líneas
// eléctricas en la zona? ¿A qué altura debe volver a casa?
//
// Se compara la altura del dron en cada metro de la ruta con el modelo de
// superficie oficial (swissSURFACE3D, LiDAR con edificios y vegetación).
// Límites que la app repite al usuario: el LiDAR tiene unos años (árboles
// crecidos, grúas y obras nuevas no están), no ve cables finos, y la altura
// del dron depende de despegar donde se ha supuesto. Es una ayuda, no una
// garantía: el piloto mantiene siempre el dron a la vista.

import { sampleRasterAt } from './raster.js'
import { mPerDegLat, mPerDegLon } from './geo.js'

/** Margen vertical por debajo del cual un tramo se marca como arriesgado. */
export const MIN_CLEARANCE_M = 5
/** Margen que se suma al obstáculo más alto para la altura de retorno (RTH). */
export const RTH_MARGIN_M = 15

/**
 * @param {object} surface   georaster del modelo de superficie
 * @param {Array} waypoints  [lng,lat] u objetos {lng,lat,alt}
 * @param {number} takeoffZ  cota del punto de despegue (m s.n.m.)
 * @param {object} [o]
 * @param {number} [o.defaultAlt=70]  altura sobre el despegue si el punto no trae la suya
 * @param {number} [o.stepM=1]        distancia entre muestras a lo largo de la ruta
 * @param {number} [o.margin=5]
 */
export function clearanceAlongPath(surface, waypoints, takeoffZ, o = {}) {
  const { defaultAlt = 70, stepM = 1, margin = MIN_CLEARANCE_M } = o
  const pts = waypoints.map((w) => ({ lng: w.lng ?? w[0], lat: w.lat ?? w[1], alt: w.alt ?? defaultAlt }))
  if (pts.length < 1) return null
  // La ruta incluye la subida desde el despegue (junto al primer punto) y el regreso.
  const lat0 = pts[0].lat
  const kx = mPerDegLon(lat0)
  const ky = mPerDegLat(lat0)
  let minClear = Infinity
  let worst = null
  let maxSurfaceRel = -Infinity
  let samples = 0
  let noData = 0
  const risky = []
  const check = (lng, lat, alt) => {
    const z = sampleRasterAt(surface, lng, lat)
    samples++
    if (z == null) { noData++; return }
    const rel = z - takeoffZ
    if (rel > maxSurfaceRel) maxSurfaceRel = rel
    const c = alt - rel
    if (c < minClear) { minClear = c; worst = { lng, lat, clearanceM: c, obstacleRelM: rel, droneAltM: alt } }
    if (c < margin) {
      const last = risky[risky.length - 1]
      // Un punto marcado cada ~4 m como mucho, para no saturar el mapa.
      if (!last || Math.hypot((lng - last.lng) * kx, (lat - last.lat) * ky) > 4) risky.push({ lng, lat, clearanceM: c })
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (!b) { check(a.lng, a.lat, a.alt); break }
    const d = Math.hypot((b.lng - a.lng) * kx, (b.lat - a.lat) * ky)
    const n = Math.max(1, Math.ceil(d / stepM))
    for (let k = 0; k < n; k++) {
      const t = k / n
      check(a.lng + (b.lng - a.lng) * t, a.lat + (b.lat - a.lat) * t, a.alt + (b.alt - a.alt) * t)
    }
  }
  if (!Number.isFinite(minClear)) return null
  return {
    minClearanceM: minClear, worst, risky, riskyCount: risky.length,
    maxObstacleRelM: maxSurfaceRel,
    // Altura de retorno recomendada: por encima del obstáculo más alto de la ruta.
    rthAltM: Math.max(30, Math.ceil((maxSurfaceRel + RTH_MARGIN_M) / 5) * 5),
    samples, noDataFrac: noData / samples,
    level: minClear < 0 ? 'no' : minClear < margin ? 'warn' : 'ok',
  }
}

/** Recuadro WGS84 de una ruta, con margen en metros. */
export function pathBounds(waypoints, padM = 40) {
  const lngs = waypoints.map((w) => w.lng ?? w[0])
  const lats = waypoints.map((w) => w.lat ?? w[1])
  const lat0 = (Math.min(...lats) + Math.max(...lats)) / 2
  const dx = padM / mPerDegLon(lat0)
  const dy = padM / mPerDegLat(lat0)
  return { west: Math.min(...lngs) - dx, east: Math.max(...lngs) + dx, south: Math.min(...lats) - dy, north: Math.max(...lats) + dy }
}

/**
 * Veredicto global a partir de las comprobaciones disponibles.
 * @returns {{level:'ok'|'warn'|'no', items:Array<{level:string, key:string, params:object}>}}
 */
export function safetyVerdict({ clearance, water = [], powerLines = 0, obstacles = 0, durationMin, gustMS, maxDistM }) {
  const items = []
  if (clearance) {
    items.push({ level: clearance.level, key: clearance.level === 'no' ? 'collision' : clearance.level === 'warn' ? 'lowClearance' : 'clearanceOk', params: { m: clearance.minClearanceM.toFixed(1), n: clearance.riskyCount } })
    items.push({ level: 'info', key: 'rth', params: { m: clearance.rthAltM } })
  } else items.push({ level: 'warn', key: 'noSurface', params: {} })
  if (water.length) items.push({ level: 'warn', key: 'water', params: { names: [...new Set(water)].slice(0, 3).join(', ') } })
  if (powerLines) items.push({ level: 'warn', key: 'power', params: { n: powerLines } })
  if (obstacles) items.push({ level: 'warn', key: 'airObstacles', params: { n: obstacles } })
  if (durationMin != null && durationMin > 20) items.push({ level: durationMin > 28 ? 'no' : 'warn', key: 'battery', params: { min: Math.ceil(durationMin) } })
  if (gustMS != null && gustMS > 8) items.push({ level: gustMS > 10.7 ? 'no' : 'warn', key: 'gusts', params: { v: gustMS.toFixed(1) } })
  if (maxDistM != null && maxDistM > 300) items.push({ level: 'warn', key: 'far', params: { m: Math.round(maxDistM) } })
  const level = items.some((i) => i.level === 'no') ? 'no' : items.some((i) => i.level === 'warn') ? 'warn' : 'ok'
  return { level, items }
}
