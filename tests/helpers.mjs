// Rasters sintéticos en LV95 (EPSG:2056) para pruebas con valores exactos.
import { lv95ToWGS84 } from '../src/lib/swiss.js'

export const E0 = 2600000
export const N0 = 1200000

/** Raster w×h de `px` m/celda; fn(xM, yM) recibe metros al este/norte del origen SO (centro de celda). */
export function mkRaster(fn, { w = 100, h = 100, px = 1, noData = -9999 } = {}) {
  const values = []
  for (let r = 0; r < h; r++) {
    const row = new Float32Array(w)
    for (let c = 0; c < w; c++) row[c] = fn((c + 0.5) * px, (h - r - 0.5) * px, c, r)
    values.push(row)
  }
  return {
    values: [values], width: w, height: h, pixelWidth: px, pixelHeight: px,
    xmin: E0, xmax: E0 + w * px, ymin: N0, ymax: N0 + h * px,
    projection: 2056, noDataValue: noData,
  }
}

/** Anillo WGS84 a partir de vértices en metros locales [x este, y norte]. */
export function ringM(pts) {
  return pts.map(([x, y]) => {
    const { lng, lat } = lv95ToWGS84(E0 + x, N0 + y)
    return [lng, lat]
  })
}

export const near = (a, b, tol) => Math.abs(a - b) <= tol
