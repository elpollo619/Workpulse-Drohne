// 🗻 Análisis de superficie sobre un DSM: curvas de nivel, mapa de pendientes y
// ajuste de planos (faldones de cubierta, plataformas). Todo puro y testeable,
// sin DOM: los overlays devuelven RGBA + bounds y el mapa los pinta.
//
// Método (documentado para que cada resultado sea verificable):
//  - Curvas: "marching squares" con interpolación lineal sobre la rejilla
//    (submuestreada a maxDim) y cosido de segmentos por arista compartida.
//  - Pendiente: diferencias centrales (gradiente) por celda.
//  - Plano: mínimos cuadrados z = a·x + b·y + c sobre las celdas dentro del
//    polígono, con una pasada de rechazo de atípicos (chimeneas, antenas).

import proj4module from 'proj4'
import { proj4defForEPSG } from './raster.js'
import { mPerDegLat, mPerDegLon as mLon } from './geo.js'

const proj4 = proj4module.default ?? proj4module


/** Conversores y tamaño de celda en metros para cualquier georaster soportado. */
export function rasterFrame(georaster) {
  const { projection, pixelWidth, pixelHeight, ymin, ymax } = georaster
  const isGeo = projection === 4326 || projection === '4326'
  const def = isGeo ? null : proj4defForEPSG(Number(projection))
  if (!isGeo && !def) return null
  const midLat = isGeo ? (ymin + ymax) / 2 : 0
  return {
    isGeo,
    toLngLat: def ? (x, y) => proj4(def, 'EPSG:4326', [x, y]) : (x, y) => [x, y],
    fromLngLat: def ? (lng, lat) => proj4('EPSG:4326', def, [lng, lat]) : (lng, lat) => [lng, lat],
    // metros por unidad del CRS en cada eje
    mx: isGeo ? mLon(midLat) : 1,
    my: isGeo ? mPerDegLat(midLat) : 1,
    cellX: pixelWidth * (isGeo ? mLon(midLat) : 1),
    cellY: pixelHeight * (isGeo ? mPerDegLat(midLat) : 1),
  }
}

const isNo = (z, noData) => z == null || z === noData || Number.isNaN(z)

/** Rejilla submuestreada de cotas (NaN = sin dato). */
function sampleGrid(georaster, maxDim) {
  const { width, height, noDataValue } = georaster
  const band = georaster.values[0]
  const step = Math.max(1, Math.ceil(Math.max(width, height) / maxDim))
  const gw = Math.floor(width / step)
  const gh = Math.floor(height / step)
  const Z = new Float32Array(gw * gh)
  for (let j = 0; j < gh; j++) {
    const row = band[j * step]
    for (let i = 0; i < gw; i++) {
      const z = row[i * step]
      Z[j * gw + i] = isNo(z, noDataValue) ? NaN : z
    }
  }
  return { Z, gw, gh, step }
}

/** Bounds Leaflet [[sur, oeste], [norte, este]] del raster completo. */
function rasterBounds(georaster, f) {
  const cs = [
    f.toLngLat(georaster.xmin, georaster.ymin), f.toLngLat(georaster.xmin, georaster.ymax),
    f.toLngLat(georaster.xmax, georaster.ymin), f.toLngLat(georaster.xmax, georaster.ymax),
  ]
  const lngs = cs.map((c) => c[0])
  const lats = cs.map((c) => c[1])
  return [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]]
}

/** Equidistancia "redonda" para ~12 curvas en el desnivel dado. */
export function niceContourInterval(rangeM) {
  const steps = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100]
  return steps.find((s) => rangeM / s <= 14) ?? 200
}

/**
 * Curvas de nivel del DSM.
 * @param {object} georaster
 * @param {object} [opts]
 * @param {number} [opts.interval]  equidistancia en m (def.: automática)
 * @param {number} [opts.maxDim=300] lado máx. de la rejilla de cálculo
 * @returns {null|{interval:number, minZ:number, maxZ:number,
 *   contours:Array<{level:number, major:boolean, lines:Array<Array<[number,number]>>}>,
 *   segmentCount:number}}  líneas en [lng, lat]
 */
export function buildContours(georaster, opts = {}) {
  const f = rasterFrame(georaster)
  if (!f) return null
  const { Z, gw, gh, step } = sampleGrid(georaster, opts.maxDim ?? 300)
  if (gw < 2 || gh < 2) return null
  let minZ = Infinity
  let maxZ = -Infinity
  for (const z of Z) {
    if (Number.isNaN(z)) continue
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }
  if (!Number.isFinite(minZ) || maxZ - minZ < 1e-6) return null
  const interval = opts.interval > 0 ? opts.interval : niceContourInterval(maxZ - minZ)

  // Coordenada CRS del nodo (i, j) de la rejilla (centro de la celda origen).
  const X = (i) => georaster.xmin + (i * step + 0.5) * georaster.pixelWidth
  const Y = (j) => georaster.ymax - (j * step + 0.5) * georaster.pixelHeight

  // Segmentos por nivel; cada extremo se identifica por su arista de rejilla
  // (exacto, sin tolerancias) para poder coserlos después.
  const byLevel = new Map()
  const hKey = (i, j) => `h${i},${j}` // arista horizontal (i,j)-(i+1,j)
  const vKey = (i, j) => `v${i},${j}` // arista vertical (i,j)-(i,j+1)
  let segmentCount = 0

  for (let j = 0; j + 1 < gh; j++) {
    for (let i = 0; i + 1 < gw; i++) {
      const a = Z[j * gw + i]           // arriba-izq
      const b = Z[j * gw + i + 1]       // arriba-der
      const c = Z[(j + 1) * gw + i + 1] // abajo-der
      const d = Z[(j + 1) * gw + i]     // abajo-izq
      if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c) || Number.isNaN(d)) continue
      const lo = Math.min(a, b, c, d)
      const hi = Math.max(a, b, c, d)
      if (hi === lo) continue
      for (let k = Math.ceil(lo / interval); k * interval <= hi; k++) {
        const L = k * interval
        if (L <= lo) continue // evita duplicar curvas que pasan justo por un mínimo
        const t = (z1, z2) => (L - z1) / (z2 - z1)
        // Cruces en las 4 aristas de la celda.
        const pts = []
        if ((a < L) !== (b < L)) pts.push({ key: hKey(i, j), p: [X(i) + t(a, b) * (X(i + 1) - X(i)), Y(j)], e: 0 })
        if ((b < L) !== (c < L)) pts.push({ key: vKey(i + 1, j), p: [X(i + 1), Y(j) + t(b, c) * (Y(j + 1) - Y(j))], e: 1 })
        if ((d < L) !== (c < L)) pts.push({ key: hKey(i, j + 1), p: [X(i) + t(d, c) * (X(i + 1) - X(i)), Y(j + 1)], e: 2 })
        if ((a < L) !== (d < L)) pts.push({ key: vKey(i, j), p: [X(i), Y(j) + t(a, d) * (Y(j + 1) - Y(j))], e: 3 })
        let pairs = []
        if (pts.length === 2) pairs = [[pts[0], pts[1]]]
        else if (pts.length === 4) {
          // Silla: se desambigua con la media del centro.
          const centerHigh = (a + b + c + d) / 4 >= L
          const aHigh = a >= L
          // pts en orden e=0,1,2,3 (arriba, derecha, abajo, izquierda)
          pairs = aHigh === centerHigh
            ? [[pts[0], pts[1]], [pts[2], pts[3]]]
            : [[pts[0], pts[3]], [pts[1], pts[2]]]
        }
        if (!pairs.length) continue
        if (!byLevel.has(k)) byLevel.set(k, [])
        for (const [p, q] of pairs) {
          byLevel.get(k).push([p, q])
          segmentCount++
        }
      }
    }
  }

  const majorEvery = 5
  const contours = [...byLevel.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([k, segs]) => ({
      level: Math.round(k * interval * 1000) / 1000,
      major: k % majorEvery === 0,
      lines: stitch(segs).map((line) => line.map(([x, y]) => f.toLngLat(x, y))),
    }))
  return { interval, minZ, maxZ, contours, segmentCount }
}

/** Cose segmentos [{key,p},{key,p}] en polilíneas siguiendo aristas compartidas. */
function stitch(segs) {
  const byKey = new Map()
  segs.forEach((s, idx) => {
    for (const end of s) {
      if (!byKey.has(end.key)) byKey.set(end.key, [])
      byKey.get(end.key).push(idx)
    }
  })
  const used = new Uint8Array(segs.length)
  const lines = []
  const walk = (startIdx, fromEnd) => {
    // Avanza desde el extremo `fromEnd` del segmento inicial.
    const out = []
    let idx = startIdx
    let end = segs[idx][fromEnd]
    for (;;) {
      out.push(end.p)
      const next = (byKey.get(end.key) ?? []).find((n) => n !== idx && !used[n])
      if (next == null) break
      used[next] = 1
      const s = segs[next]
      end = s[0].key === end.key ? s[1] : s[0]
      idx = next
    }
    return out
  }
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue
    used[i] = 1
    const fwd = walk(i, 1)
    const back = walk(i, 0)
    lines.push([...back.reverse(), ...fwd])
  }
  return lines
}

// Rampa de color de pendiente (grados → RGB): verde llano → amarillo → rojo.
const SLOPE_STOPS = [
  [0, [34, 197, 94]], [5, [132, 204, 22]], [15, [250, 204, 21]],
  [30, [249, 115, 22]], [45, [220, 38, 38]], [90, [127, 29, 29]],
]
export function slopeColor(deg) {
  for (let i = 1; i < SLOPE_STOPS.length; i++) {
    const [d1, c1] = SLOPE_STOPS[i]
    if (deg <= d1) {
      const [d0, c0] = SLOPE_STOPS[i - 1]
      const t = (deg - d0) / (d1 - d0)
      return c0.map((v, k) => Math.round(v + t * (c1[k] - v)))
    }
  }
  return SLOPE_STOPS[SLOPE_STOPS.length - 1][1]
}

/**
 * Mapa de pendientes del DSM.
 * @returns {null|{rgba:Uint8ClampedArray, gw:number, gh:number, bounds:Array,
 *   meanSlopeDeg:number, maxSlopeDeg:number, flatFrac:number}}
 *   flatFrac = fracción de superficie con pendiente < 3° (≈ 5 %)
 */
export function computeSlopeGrid(georaster, maxDim = 400) {
  const f = rasterFrame(georaster)
  if (!f) return null
  const { Z, gw, gh, step } = sampleGrid(georaster, maxDim)
  if (gw < 3 || gh < 3) return null
  const dx = f.cellX * step
  const dy = f.cellY * step
  const rgba = new Uint8ClampedArray(gw * gh * 4)
  let sum = 0
  let n = 0
  let max = 0
  let flat = 0
  for (let j = 1; j < gh - 1; j++) {
    for (let i = 1; i < gw - 1; i++) {
      const zc = Z[j * gw + i]
      const zl = Z[j * gw + i - 1]
      const zr = Z[j * gw + i + 1]
      const zu = Z[(j - 1) * gw + i]
      const zd = Z[(j + 1) * gw + i]
      if (Number.isNaN(zc) || Number.isNaN(zl) || Number.isNaN(zr) || Number.isNaN(zu) || Number.isNaN(zd)) continue
      const gx = (zr - zl) / (2 * dx)
      const gy = (zu - zd) / (2 * dy)
      const deg = (Math.atan(Math.hypot(gx, gy)) * 180) / Math.PI
      const [r, g, b] = slopeColor(deg)
      const o = (j * gw + i) * 4
      rgba[o] = r
      rgba[o + 1] = g
      rgba[o + 2] = b
      rgba[o + 3] = 170
      sum += deg
      n++
      if (deg > max) max = deg
      if (deg < 3) flat++
    }
  }
  if (!n) return null
  return {
    rgba, gw, gh, bounds: rasterBounds(georaster, f),
    meanSlopeDeg: sum / n, maxSlopeDeg: max, flatFrac: flat / n,
  }
}

/** Resuelve el sistema 3×3 simétrico de mínimos cuadrados (Cramer). */
function solve3(m, v) {
  const [a, b, c, d, e, f2, g, h, i] = m
  const det = a * (e * i - f2 * h) - b * (d * i - f2 * g) + c * (d * h - e * g)
  if (Math.abs(det) < 1e-12) return null
  const [p, q, r] = v
  return [
    (p * (e * i - f2 * h) - b * (q * i - f2 * r) + c * (q * h - e * r)) / det,
    (a * (q * i - f2 * r) - p * (d * i - f2 * g) + c * (d * r - q * g)) / det,
    (a * (e * r - q * h) - b * (d * r - q * g) + p * (d * h - e * g)) / det,
  ]
}

function lsqPlane(pts) {
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, sxz = 0, syz = 0, sz = 0
  for (const p of pts) {
    sxx += p.x * p.x; sxy += p.x * p.y; sx += p.x
    syy += p.y * p.y; sy += p.y
    sxz += p.x * p.z; syz += p.y * p.z; sz += p.z
  }
  return solve3([sxx, sxy, sx, sxy, syy, sy, sx, sy, pts.length], [sxz, syz, sz])
}

/** Área de un polígono plano (fórmula del cordón), en las unidades de entrada². */
function shoelace(pts) {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    s += p.x * q.y - q.x * p.y
  }
  return Math.abs(s) / 2
}

function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Geometría de un plano de pendiente conocida (sin DSM): entrada manual. */
export function planeFromPitch(ring, pitchDeg, aspectDeg = 180) {
  const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length
  const lng0 = ring.reduce((s, p) => s + p[0], 0) / ring.length
  const kx = mLon(lat0)
  const verts = ring.map(([lng, lat]) => ({ lng, lat, x: (lng - lng0) * kx, y: (lat - lat0) * mPerDegLat(lat0) }))
  const tan = Math.tan((pitchDeg * Math.PI) / 180)
  const az = (aspectDeg * Math.PI) / 180
  // z baja en la dirección del azimut (aspect = hacia dónde cae el agua).
  const a = -tan * Math.sin(az)
  const b = -tan * Math.cos(az)
  for (const v of verts) v.z = a * v.x + b * v.y
  const planAreaM2 = shoelace(verts)
  return {
    source: 'manual', slopeDeg: pitchDeg, slopePct: tan * 100, aspectDeg,
    planAreaM2, trueAreaM2: planAreaM2 / Math.cos((pitchDeg * Math.PI) / 180),
    rmsM: null, cellCount: 0, usedCount: 0, vertices: verts, a, b,
  }
}

/**
 * Ajusta un plano a las cotas del DSM dentro de un polígono (faldón de
 * cubierta, plataforma, talud). Devuelve pendiente, orientación, superficie en
 * planta y superficie REAL inclinada, más el residuo (rmsM): un residuo alto
 * avisa de que la zona no es plana (varios faldones, obstáculos, DSM ruidoso).
 *
 * @param {object} georaster
 * @param {Array<[lng,lat]>} ring
 * @returns {null|object}
 */
export function fitPlane(georaster, ring) {
  const f = rasterFrame(georaster)
  if (!f || ring.length < 3) return null
  const { width, height, pixelWidth, pixelHeight, xmin, ymax, noDataValue } = georaster
  const band = georaster.values[0]

  // Marco local métrico centrado en el polígono (estabilidad numérica).
  const crs = ring.map(([lng, lat]) => f.fromLngLat(lng, lat))
  const x0 = crs.reduce((s, p) => s + p[0], 0) / crs.length
  const y0 = crs.reduce((s, p) => s + p[1], 0) / crs.length
  const verts = ring.map(([lng, lat], k) => ({
    lng, lat, x: (crs[k][0] - x0) * f.mx, y: (crs[k][1] - y0) * f.my,
  }))
  const planAreaM2 = shoelace(verts)

  const xs = crs.map((p) => p[0])
  const ys = crs.map((p) => p[1])
  const c0 = Math.max(0, Math.floor((Math.min(...xs) - xmin) / pixelWidth))
  const c1 = Math.min(width - 1, Math.ceil((Math.max(...xs) - xmin) / pixelWidth))
  const r0 = Math.max(0, Math.floor((ymax - Math.max(...ys)) / pixelHeight))
  const r1 = Math.min(height - 1, Math.ceil((ymax - Math.min(...ys)) / pixelHeight))

  let pts = []
  for (let r = r0; r <= r1; r++) {
    const row = band[r]
    const y = (ymax - (r + 0.5) * pixelHeight - y0) * f.my
    for (let c = c0; c <= c1; c++) {
      const z = row[c]
      if (isNo(z, noDataValue)) continue
      const x = (xmin + (c + 0.5) * pixelWidth - x0) * f.mx
      if (pointInPoly(x, y, verts)) pts.push({ x, y, z })
    }
  }
  const cellCount = pts.length
  if (cellCount < 3) return null

  let sol = lsqPlane(pts)
  if (!sol) return null
  const residuals = (s, list) => list.map((p) => p.z - (s[0] * p.x + s[1] * p.y + s[2]))
  let res = residuals(sol, pts)
  let rms = Math.sqrt(res.reduce((s, v) => s + v * v, 0) / res.length)
  // Una pasada de rechazo de atípicos (> 2.5σ y > 5 cm): chimeneas, lucernarios.
  const thr = Math.max(2.5 * rms, 0.05)
  const kept = pts.filter((_, k) => Math.abs(res[k]) <= thr)
  if (kept.length >= 3 && kept.length < pts.length && kept.length >= cellCount * 0.5) {
    const sol2 = lsqPlane(kept)
    if (sol2) {
      sol = sol2
      pts = kept
      res = residuals(sol, pts)
      rms = Math.sqrt(res.reduce((s, v) => s + v * v, 0) / res.length)
    }
  }

  const [a, b, c] = sol
  const grad = Math.hypot(a, b)
  const slopeDeg = (Math.atan(grad) * 180) / Math.PI
  // Dirección de bajada (hacia donde cae el agua): opuesta al gradiente.
  let aspectDeg = (Math.atan2(-a, -b) * 180) / Math.PI
  if (aspectDeg < 0) aspectDeg += 360
  for (const v of verts) v.z = a * v.x + b * v.y + c
  const zs = verts.map((v) => v.z)

  return {
    source: georaster.official ? 'dsm-oficial' : 'dsm',
    slopeDeg, slopePct: grad * 100,
    aspectDeg: grad < 1e-4 ? null : aspectDeg,
    planAreaM2, trueAreaM2: planAreaM2 * Math.sqrt(1 + grad * grad),
    rmsM: rms, cellCount, usedCount: pts.length,
    zMinM: Math.min(...zs), zMaxM: Math.max(...zs),
    vertices: verts, a, b,
  }
}
