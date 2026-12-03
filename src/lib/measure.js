// Cálculos geodésicos de medición (distancia, área, perímetro) sobre el
// elipsoide WGS84. Cada tramo se mide en un plano local con los metros por
// grado EXACTOS de su latitud (serie del elipsoide): error < 1 mm por cada
// 100 m en mediciones de obra. (Antes se usaba Turf, que calcula sobre una
// esfera y medía ~0,3 % de menos en Suiza: 29 cm cada 100 m.)

import { mPerDegLat, mPerDegLon } from './geo.js'

/**
 * Longitud geodésica de una polilínea.
 * @param {Array<[lng, lat]>} coords
 * @returns {number} metros
 */
export function lineLengthMeters(coords) {
  if (!coords || coords.length < 2) return 0
  let total = 0
  for (let i = 1; i < coords.length; i++) {
    const [lng1, lat1] = coords[i - 1]
    const [lng2, lat2] = coords[i]
    const mid = (lat1 + lat2) / 2
    total += Math.hypot((lng2 - lng1) * mPerDegLon(mid), (lat2 - lat1) * mPerDegLat(mid))
  }
  return total
}

/**
 * Área y perímetro de un polígono cerrado.
 * @param {Array<[lng, lat]>} ring anillo exterior (sin repetir el último punto)
 * @returns {{ areaM2: number, perimeterM: number }}
 */
export function polygonMetrics(ring) {
  if (!ring || ring.length < 3) return { areaM2: 0, perimeterM: 0 }
  const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length
  const lng0 = ring.reduce((s, p) => s + p[0], 0) / ring.length
  const kx = mPerDegLon(lat0)
  const ky = mPerDegLat(lat0)
  let twice = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = [(ring[i][0] - lng0) * kx, (ring[i][1] - lat0) * ky]
    const j = (i + 1) % ring.length
    const [x2, y2] = [(ring[j][0] - lng0) * kx, (ring[j][1] - lat0) * ky]
    twice += x1 * y2 - x2 * y1
  }
  return {
    areaM2: Math.abs(twice) / 2,
    perimeterM: lineLengthMeters([...ring, ring[0]]),
  }
}

/** Formatea metros a m / km legibles. */
export function fmtDistance(m) {
  if (m == null || isNaN(m)) return '—'
  if (m >= 1000) return `${(m / 1000).toFixed(3)} km`
  return `${m.toFixed(2)} m`
}

/** Formatea m² a m² / ha legibles. */
export function fmtArea(m2) {
  if (m2 == null || isNaN(m2)) return '—'
  if (m2 >= 10000) return `${(m2 / 10000).toFixed(4)} ha (${m2.toFixed(1)} m²)`
  return `${m2.toFixed(2)} m²`
}

/** Formatea volumen en m³. */
export function fmtVolume(m3) {
  if (m3 == null || isNaN(m3)) return '—'
  return `${m3.toFixed(2)} m³`
}
