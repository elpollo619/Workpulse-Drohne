// 🏠 Casa en 3D para CAD: convierte los faldones medidos (planos ajustados al
// modelo) en un volumen limpio de caras planas — tejado + paredes verticales
// hasta el terreno — como DXF de caras 3D (3DFACE). Es un modelo de masas
// (equivalente a un nivel de detalle LOD2): geometría exacta del tejado, sin
// ventanas ni aleros. Mucho más ligero y editable en Archicad/Vectorworks que
// una malla de miles de triángulos.

import { wgs84ToLV95 } from './swiss.js'
import { classifyEdges } from './roof.js'

const fmt = (v) => (Math.round(v * 1000) / 1000).toString()

/** Triangulación de un polígono simple por recorte de orejas (índices). */
export function earClip(pts) {
  const n = pts.length
  if (n < 3) return []
  const area = pts.reduce((s, p, i) => s + p.x * pts[(i + 1) % n].y - pts[(i + 1) % n].x * p.y, 0)
  const idx = pts.map((_, i) => i)
  if (area < 0) idx.reverse() // antihorario
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const inside = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0
  const tris = []
  let guard = 0
  while (idx.length > 3 && guard++ < 5000) {
    let cut = false
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length]
      const [a, b, c] = [pts[ia], pts[ib], pts[ic]]
      if (cross(a, b, c) <= 1e-12) continue // vértice cóncavo o degenerado
      if (idx.some((k) => k !== ia && k !== ib && k !== ic && inside(pts[k], a, b, c))) continue
      tris.push([ia, ib, ic])
      idx.splice(i, 1)
      cut = true
      break
    }
    if (!cut) break
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]])
  return tris
}

/**
 * @param {Array<object>} facets  faldones del proyecto (con vertices {lng,lat,x,y,z} y z ABSOLUTA)
 * @param {number} groundZ        cota del terreno al pie de la casa (m s.n.m.)
 * @returns {null|{dxf:string, roofFaces:number, wallFaces:number, origin:{e,n},
 *   eaveMinM:number, ridgeMaxM:number, heightM:number}}
 */
export function buildHouseDXF(facets, groundZ, { name = '' } = {}) {
  const usable = facets.filter((f) => f.source !== 'manual' && f.vertices?.length >= 3)
  if (!usable.length || !Number.isFinite(groundZ)) return null
  const lv = usable.map((f) => f.vertices.map((v) => ({ ...wgs84ToLV95(v.lng, v.lat), z: v.z })))
  const all = lv.flat()
  const origin = { e: Math.floor(Math.min(...all.map((p) => p.e)) / 100) * 100, n: Math.floor(Math.min(...all.map((p) => p.n)) / 100) * 100 }
  const E = []
  const face = (layer, a, b, c, d = c) => {
    E.push('0', '3DFACE', '8', layer)
    ;[a, b, c, d].forEach((p, i) => E.push(`1${i}`, fmt(p.e - origin.e), `2${i}`, fmt(p.n - origin.n), `3${i}`, fmt(p.z)))
  }
  let roofFaces = 0
  usable.forEach((f, k) => {
    for (const [a, b, c] of earClip(f.vertices)) {
      face('DACH', lv[k][a], lv[k][b], lv[k][c])
      roofFaces++
    }
  })
  // Paredes: bajo cada arista exterior (no compartida entre dos faldones).
  let wallFaces = 0
  for (const e of classifyEdges(usable)) {
    if (e.sharedWith != null) continue
    const ring = lv[e.facet]
    const p = ring[e.i]
    const q = ring[(e.i + 1) % ring.length]
    if (p.z <= groundZ + 0.05 && q.z <= groundZ + 0.05) continue
    face('WAND', p, q, { ...q, z: groundZ }, { ...p, z: groundZ })
    wallFaces++
  }
  const zs = all.map((p) => p.z)
  const note = `Workpulse Drohne - casa 3D (modelo de masas). LV95: E = X + ${origin.e}, N = Y + ${origin.n}. Z = m s.n.m. (LN02). Metros.`
  const layers = [['DACH', 1], ['WAND', 8], ['ORIGEN', 6]].flatMap(([n, c]) => ['0', 'LAYER', '2', n, '70', '0', '62', String(c), '6', 'CONTINUOUS'])
  const dxf = ['999', note, '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', '3', ...layers, '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ...E,
    '0', 'TEXT', '8', 'ORIGEN', '10', '0', '20', '-2', '30', fmt(groundZ), '40', '0.5', '1', `${name} ${note}`.trim(),
    '0', 'ENDSEC', '0', 'EOF'].join('\r\n')
  return { dxf, roofFaces, wallFaces, origin, eaveMinM: Math.min(...zs), ridgeMaxM: Math.max(...zs), heightM: Math.max(...zs) - groundZ }
}
