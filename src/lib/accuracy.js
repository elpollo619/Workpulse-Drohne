// 🎯 Control de exactitud en cota: compara puntos de cota CONOCIDA (dianas
// medidas, puntos de control, puntos con elevación) con lo que dice el modelo
// en ese mismo sitio, y resume el error con las fórmulas habituales:
//   error_i = Z_modelo − Z_conocida
//   media (sesgo) = Σ error / n          RMSE_z = √(Σ error² / n)
//   LE95 ≈ 1,96 · RMSE_z  (si el error es aproximadamente normal y sin sesgo)
// Solo vale como medida de exactitud si los puntos NO se usaron para
// georreferenciar el modelo (puntos de comprobación independientes).

import { sampleRasterAt } from './raster.js'

/**
 * @param {object} georaster
 * @param {Array<{name:string, lng:number, lat:number, elev:number|null}>} points
 * @returns {null|{rows:Array<{name,known,model,dz}>, n:number, meanM:number,
 *   rmseM:number, maxAbsM:number, le95M:number, skipped:number}}
 */
export function heightCheck(georaster, points) {
  const rows = []
  let skipped = 0
  for (const p of points) {
    if (typeof p.elev !== 'number' || !Number.isFinite(p.elev)) { skipped++; continue }
    const z = sampleRasterAt(georaster, p.lng, p.lat)
    if (z == null) { skipped++; continue }
    rows.push({ name: p.name, known: p.elev, model: z, dz: z - p.elev })
  }
  if (!rows.length) return null
  const n = rows.length
  const meanM = rows.reduce((s, r) => s + r.dz, 0) / n
  const rmseM = Math.sqrt(rows.reduce((s, r) => s + r.dz * r.dz, 0) / n)
  return { rows, n, meanM, rmseM, maxAbsM: Math.max(...rows.map((r) => Math.abs(r.dz))), le95M: 1.96 * rmseM, skipped }
}
