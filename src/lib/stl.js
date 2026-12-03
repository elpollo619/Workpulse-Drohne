// 🖨️ Maqueta imprimible: convierte un DSM (vuelo propio, terreno oficial o
// modelo de superficie con edificios) en un sólido STL cerrado ("watertight")
// a escala arquitectónica, con base y exageración vertical opcional.
//
// El sólido es: superficie superior (rejilla de triángulos) + 4 paredes
// verticales + fondo plano. Cada arista pertenece exactamente a 2 triángulos,
// así el laminador (Bambu Studio / OrcaSlicer) lo acepta sin reparar.
// Unidades del archivo: milímetros (convención de los laminadores).

import { rasterFrame } from './surface.js'

/** Escalas de maqueta habituales. */
export const PRINT_SCALES = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 25000]

/** Escala "redonda" más grande cuyo modelo cabe en la cama (mm). */
export function fitPrintScale(widthM, heightM, bedMM = 250) {
  const need = (Math.max(widthM, heightM) * 1000) / bedMM
  return PRINT_SCALES.find((s) => s >= need) ?? Math.ceil(need / 5000) * 5000
}

/**
 * @param {object} georaster
 * @param {object} [opts]
 * @param {number} [opts.scale]        denominador de escala 1:N (def.: la que quepa)
 * @param {number} [opts.zExag=1]      exageración vertical
 * @param {number} [opts.baseMM=2]     grosor mínimo de base bajo el punto más bajo
 * @param {number} [opts.maxDim=220]   lado máx. de la rejilla (controla triángulos)
 * @param {number} [opts.bedMM=250]    lado útil de la cama para la escala automática
 * @returns {null|{buffer:ArrayBuffer, triangles:number, scale:number,
 *   sizeMM:{x:number,y:number,z:number}, cols:number, rows:number,
 *   filledNoData:number, volumeCM3:number}}
 */
export function buildTerrainSTL(georaster, opts = {}) {
  const f = rasterFrame(georaster)
  if (!f) return null
  const { width, height, noDataValue } = georaster
  const band = georaster.values[0]
  const { zExag = 1, baseMM = 2, maxDim = 220, bedMM = 250 } = opts
  const step = Math.max(1, Math.ceil(Math.max(width, height) / maxDim))
  const cols = Math.floor((width - 1) / step) + 1
  const rows = Math.floor((height - 1) / step) + 1
  if (cols < 2 || rows < 2) return null

  // Cotas; los huecos sin dato se rellenan con la cota mínima (base plana).
  const Z = new Float32Array(cols * rows)
  let minZ = Infinity
  let filled = 0
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const z = band[j * step][i * step]
      const bad = z == null || z === noDataValue || Number.isNaN(z)
      Z[j * cols + i] = bad ? NaN : z
      if (!bad && z < minZ) minZ = z
    }
  }
  if (!Number.isFinite(minZ)) return null
  for (let k = 0; k < Z.length; k++) {
    if (Number.isNaN(Z[k])) {
      Z[k] = minZ
      filled++
    }
  }

  const widthM = (cols - 1) * step * f.cellX
  const heightM = (rows - 1) * step * f.cellY
  const scale = opts.scale > 0 ? opts.scale : fitPrintScale(widthM, heightM, bedMM)
  const k = 1000 / scale // m reales → mm de maqueta
  const dx = step * f.cellX * k
  const dy = step * f.cellY * k
  const zmm = (j, i) => baseMM + (Z[j * cols + i] - minZ) * zExag * k

  const nTri = (cols - 1) * (rows - 1) * 4 + ((cols - 1) + (rows - 1)) * 4
  const buffer = new ArrayBuffer(84 + nTri * 50)
  const view = new DataView(buffer)
  const head = `Workpulse Drohne 1:${scale} zx${zExag}`
  for (let c = 0; c < Math.min(80, head.length); c++) view.setUint8(c, head.charCodeAt(c))
  view.setUint32(80, nTri, true)
  let off = 84
  let vol = 0
  const tri = (a, b, c) => {
    // Normal por producto vectorial (orden antihorario visto desde fuera).
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len; ny /= len; nz /= len
    view.setFloat32(off, nx, true); view.setFloat32(off + 4, ny, true); view.setFloat32(off + 8, nz, true)
    for (let m = 0; m < 3; m++) {
      const p = [a, b, c][m]
      view.setFloat32(off + 12 + m * 12, p[0], true)
      view.setFloat32(off + 16 + m * 12, p[1], true)
      view.setFloat32(off + 20 + m * 12, p[2], true)
    }
    off += 50
    // Volumen con signo (teorema de la divergencia) — sirve de autocomprobación.
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
  }
  // Nodo (i, j): x hacia el este, y hacia el norte (fila 0 = norte).
  const P = (j, i, z) => [i * dx, (rows - 1 - j) * dy, z]
  const top = (j, i) => P(j, i, zmm(j, i))
  const bot = (j, i) => P(j, i, 0)

  for (let j = 0; j + 1 < rows; j++) {
    for (let i = 0; i + 1 < cols; i++) {
      // Superior (normal hacia +z).
      tri(top(j, i), top(j + 1, i), top(j + 1, i + 1))
      tri(top(j, i), top(j + 1, i + 1), top(j, i + 1))
      // Fondo (normal hacia −z).
      tri(bot(j, i), bot(j + 1, i + 1), bot(j + 1, i))
      tri(bot(j, i), bot(j, i + 1), bot(j + 1, i + 1))
    }
  }
  // Paredes norte (j=0) y sur (j=rows-1).
  for (let i = 0; i + 1 < cols; i++) {
    tri(top(0, i), top(0, i + 1), bot(0, i + 1))
    tri(top(0, i), bot(0, i + 1), bot(0, i))
    const j = rows - 1
    tri(top(j, i), bot(j, i + 1), top(j, i + 1))
    tri(top(j, i), bot(j, i), bot(j, i + 1))
  }
  // Paredes oeste (i=0) y este (i=cols-1).
  for (let j = 0; j + 1 < rows; j++) {
    tri(top(j, 0), bot(j + 1, 0), top(j + 1, 0))
    tri(top(j, 0), bot(j, 0), bot(j + 1, 0))
    const i = cols - 1
    tri(top(j, i), top(j + 1, i), bot(j + 1, i))
    tri(top(j, i), bot(j + 1, i), bot(j, i))
  }

  let maxTop = 0
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) maxTop = Math.max(maxTop, zmm(j, i))
  return {
    buffer, triangles: nTri, scale, cols, rows, filledNoData: filled,
    sizeMM: { x: (cols - 1) * dx, y: (rows - 1) * dy, z: maxTop },
    volumeCM3: Math.abs(vol) / 1000,
  }
}

export function downloadSTL(name, result) {
  const url = URL.createObjectURL(new Blob([result.buffer], { type: 'model/stl' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name || 'maqueta'}-1-${result.scale}.stl`
  a.click()
  URL.revokeObjectURL(url)
}
