// 🏠 Medición automática de un edificio con la medición oficial (amtliche
// Vermessung, AV): la huella del edificio la han levantado geómetras y se
// publica como dato vectorial en geodienste.ch (servicio de los cantones).
// Con ella se obtienen, sin medir ni volar: lados, largo × ancho, superficie
// de planta y parcela. Las ALTURAS no están en la AV: se estiman con el modelo
// LiDAR oficial (swissSURFACE3D − swissALTI3D), con otra exactitud.
//
// Honestidad: la huella es dato oficial; largo/ancho y alturas son cálculos
// nuestros sobre ese dato. La huella es la del muro a nivel del terreno: no
// incluye aleros ni balcones. La disponibilidad del servicio depende del
// cantón (✅ comprobado en BE el 2026-12-03; ❓ resto sin verificar).

import { wgs84ToLV95, lv95ToWGS84 } from './swiss.js'

const AV_WFS = 'https://geodienste.ch/db/av_0/deu'

/** ¿Está el punto [x, y] dentro del anillo? (par-impar) */
export function pointInRing([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const openRing = (ring) => {
  const a = ring[0], b = ring[ring.length - 1]
  return ring.length > 1 && a[0] === b[0] && a[1] === b[1] ? ring.slice(0, -1) : ring
}

/**
 * Medidas de una huella en coordenadas métricas (LV95: [este, norte]).
 * @returns {{areaM2:number, perimeterM:number, lengthM:number, widthM:number, axisDeg:number,
 *   sides:{lengthM:number, azimuthDeg:number, from:number[], to:number[]}[], box:number[][]}}
 *   lengthM × widthM = rectángulo envolvente orientado según el lado más largo;
 *   axisDeg = acimut (0–180°, desde el norte) de ese lado; box = sus 4 esquinas.
 */
export function footprintMetrics(ringIn) {
  const ring = openRing(ringIn)
  const n = ring.length
  if (n < 3) return null
  let area2 = 0
  let perimeterM = 0
  const sides = []
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n]
    // Relativo al primer vértice: con coordenadas LV95 (millones) el producto pierde precisión.
    area2 += (a[0] - ring[0][0]) * (b[1] - ring[0][1]) - (b[0] - ring[0][0]) * (a[1] - ring[0][1])
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const lengthM = Math.hypot(dx, dy)
    perimeterM += lengthM
    sides.push({ lengthM, azimuthDeg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360, from: a, to: b })
  }
  const longest = sides.reduce((m, s) => (s.lengthM > m.lengthM ? s : m))
  const az = (longest.azimuthDeg * Math.PI) / 180
  const ux = Math.sin(az), uy = Math.cos(az) // eje largo
  const vx = uy, vy = -ux // perpendicular
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (const [x, y] of ring) {
    const u = x * ux + y * uy, v = x * vx + y * vy
    if (u < u0) u0 = u
    if (u > u1) u1 = u
    if (v < v0) v0 = v
    if (v > v1) v1 = v
  }
  const P = (u, v) => [u * ux + v * vx, u * uy + v * vy]
  return {
    areaM2: Math.abs(area2) / 2, perimeterM, sides,
    lengthM: u1 - u0, widthM: v1 - v0, axisDeg: longest.azimuthDeg % 180,
    box: [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)],
  }
}

/** Rectángulo envolvente ampliado `marginM` por cada lado (esquinas LV95). */
export function expandBox(ringIn, marginM) {
  const m = footprintMetrics(ringIn)
  if (!m) return null
  const az = (m.axisDeg * Math.PI) / 180
  const ux = Math.sin(az), uy = Math.cos(az), vx = uy, vy = -ux
  const us = m.box.map(([x, y]) => x * ux + y * uy), vs = m.box.map(([x, y]) => x * vx + y * vy)
  const u0 = Math.min(...us) - marginM, u1 = Math.max(...us) + marginM
  const v0 = Math.min(...vs) - marginM, v1 = Math.max(...vs) + marginM
  const P = (u, v) => [u * ux + v * vx, u * uy + v * vy]
  return [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]
}

/**
 * Separa las alturas (ya ordenadas) en dos cuerpos si el edificio los tiene:
 * umbral de Otsu; solo se acepta si la parte baja es claramente más baja
 * (≥ 3 m de diferencia y < 60 % de la alta) y cada parte ocupa ≥ 12 %.
 * @returns {null|{cut:number, low:number[], high:number[]}}
 */
export function splitHeightLevels(sorted) {
  const n = sorted.length
  if (n < 40) return null
  const total = sorted.reduce((a, b) => a + b, 0)
  let best = -1, cutI = -1, acc = 0
  for (let i = 1; i < n; i++) {
    acc += sorted[i - 1]
    const m0 = acc / i, m1 = (total - acc) / (n - i)
    const between = i * (n - i) * (m1 - m0) ** 2
    if (between > best) { best = between; cutI = i }
  }
  const low = sorted.slice(0, cutI), high = sorted.slice(cutI)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  const ml = mean(low), mh = mean(high)
  if (low.length < 0.12 * n || high.length < 0.12 * n || mh - ml < 3 || ml > 0.6 * mh) return null
  return { cut: (sorted[cutI - 1] + sorted[cutI]) / 2, low, high }
}

const pct = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]

/**
 * Alturas del edificio sobre el terreno a partir de dos muestreadores
 * (superficie y terreno) en LV95. Estimación: el LiDAR oficial tiene 0,5 m de
 * malla y ± 0,1–0,3 m en altura; chimeneas y árboles que tapan el tejado cuentan.
 * @returns {null|{topM:number, ridgeM:number, wallTopM:number|null, groundMinZ:number, groundMaxZ:number, samples:number}}
 *   topM = punto más alto; ridgeM = percentil 95 (cumbrera sin chimeneas);
 *   parts = si hay dos cuerpos de altura distinta: main {areaM2, ridgeM, roofLowM} y low {areaM2, heightM}.
 *   wallTopM = percentil 10 de la altura del tejado sobre la línea de fachada (parte más baja del tejado sobre el muro; el alero volado queda más bajo y por fuera).
 */
export function buildingHeights(ringIn, zSurface, zTerrain, stepM = 0.5) {
  const ring = openRing(ringIn)
  if (ring.length < 3) return null
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1])
  const hs = []
  let groundMinZ = Infinity, groundMaxZ = -Infinity
  for (let y = Math.min(...ys); y <= Math.max(...ys); y += stepM) {
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += stepM) {
      if (!pointInRing([x, y], ring)) continue
      const s = zSurface(x, y), g = zTerrain(x, y)
      if (s == null || g == null) continue
      hs.push(s - g)
      if (g < groundMinZ) groundMinZ = g
      if (g > groundMaxZ) groundMaxZ = g
    }
  }
  if (hs.length < 8) return null
  hs.sort((a, b) => a - b)
  // Línea de fachada: puntos a lo largo de los lados, 0,5 m hacia dentro.
  const cx = xs.reduce((a, b) => a + b, 0) / ring.length, cy = ys.reduce((a, b) => a + b, 0) / ring.length
  const wall = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 2) continue
    for (let d = 1; d < len - 0.5; d += 1) {
      const px = a[0] + ((b[0] - a[0]) * d) / len, py = a[1] + ((b[1] - a[1]) * d) / len
      const k = 0.5 / (Math.hypot(cx - px, cy - py) || 1)
      const x = px + (cx - px) * k, y = py + (cy - py) * k
      const s = zSurface(x, y), g = zTerrain(x, y)
      if (s != null && g != null) wall.push(s - g)
    }
  }
  wall.sort((a, b) => a - b)
  // Edificios con dos cuerpos (p. ej. casa + anexo bajo con terraza): alturas por separado.
  const sp = splitHeightLevels(hs)
  const cell = stepM * stepM
  const parts = sp && {
    main: { areaM2: sp.high.length * cell, ridgeM: pct(sp.high, 0.95), roofLowM: pct(sp.high, 0.1) },
    low: { areaM2: sp.low.length * cell, heightM: pct(sp.low, 0.5) },
  }
  return {
    topM: hs[hs.length - 1], ridgeM: pct(hs, 0.95), wallTopM: wall.length >= 4 ? pct(wall, 0.1) : null,
    groundMinZ, groundMaxZ, samples: hs.length, parts: parts || null,
  }
}

/** Muestreador (este, norte) → cota para un georaster en LV95 (EPSG:2056). */
export function lv95Sampler(g) {
  const band = g.values[0]
  return (e, n) => {
    const c = Math.floor((e - g.xmin) / g.pixelWidth), r = Math.floor((g.ymax - n) / g.pixelHeight)
    if (r < 0 || c < 0 || r >= g.height || c >= g.width) return null
    const z = band[r][c]
    return z == null || z === g.noDataValue || Number.isNaN(z) ? null : z
  }
}

async function wfs(type, e, n, half) {
  const url = `${AV_WFS}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ms:${type}&SRSNAME=EPSG:2056` +
    `&BBOX=${e - half},${n - half},${e + half},${n + half},urn:ogc:def:crs:EPSG::2056&OUTPUTFORMAT=geojson&COUNT=80`
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`geodienste.ch ${res.status}`)
  const data = await res.json()
  return Array.isArray(data?.features) ? data.features : []
}

const outerRings = (f) => {
  const g = f?.geometry
  if (g?.type === 'Polygon') return [g.coordinates[0]]
  if (g?.type === 'MultiPolygon') return g.coordinates.map((p) => p[0])
  return []
}

/** Elige el edificio que contiene el punto o, si no, el de huella más cercana (≤ maxDistM). */
export function pickBuilding(features, e, n, maxDistM = 12) {
  let best = null
  for (const f of features) {
    if (f?.properties?.Art !== 'Gebaeude') continue
    for (const ring of outerRings(f)) {
      if (ring.length < 4) continue
      let d = 0
      if (!pointInRing([e, n], ring)) {
        d = Infinity
        for (const [x, y] of ring) d = Math.min(d, Math.hypot(x - e, y - n))
      }
      if (d <= maxDistM && (!best || d < best.d)) best = { d, ring, props: f.properties }
    }
  }
  return best
}

/**
 * Huella oficial del edificio en (lng, lat) y su parcela.
 * @returns {Promise<null|{egid:string|null, quality:string|null, ringLV95:number[][], ring:number[][],
 *   metrics:object, parcel:null|{number:string, areaM2:number|null}}>} ring = [lng, lat]
 */
export async function fetchBuildingFootprint(lng, lat) {
  const { e, n } = wgs84ToLV95(lng, lat)
  const [cover, parcels] = await Promise.all([wfs('LCSF', e, n, 30), wfs('RESF', e, n, 2).catch(() => [])])
  const hit = pickBuilding(cover, e, n)
  if (!hit) return null
  const ringLV95 = openRing(hit.ring.map(([x, y]) => [x, y]))
  const c = ringLV95.reduce((a, p) => [a[0] + p[0] / ringLV95.length, a[1] + p[1] / ringLV95.length], [0, 0])
  const pf = parcels.find((f) => outerRings(f).some((r) => pointInRing(c, r))) ?? parcels.find((f) => outerRings(f).some((r) => pointInRing([e, n], r)))
  return {
    egid: hit.props.GWR_EGID ? String(hit.props.GWR_EGID) : null,
    quality: hit.props.Qualitaet ?? null,
    ringLV95,
    ring: ringLV95.map(([x, y]) => { const w = lv95ToWGS84(x, y); return [w.lng, w.lat] }),
    metrics: footprintMetrics(ringLV95),
    parcel: pf ? { number: String(pf.properties.Nummer ?? ''), areaM2: pf.properties.Flaeche ?? null } : null,
  }
}
