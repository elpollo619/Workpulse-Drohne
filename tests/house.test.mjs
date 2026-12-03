import test from 'node:test'
import assert from 'node:assert/strict'
import { planFacadeScan, MINI4PRO } from '../src/lib/mission.js'
import { buildHouseDXF, earClip } from '../src/lib/house3d.js'
import { fitPlane } from '../src/lib/surface.js'
import { wgs84ToLV95 } from '../src/lib/swiss.js'
import { mkRaster, ringM, near } from './helpers.mjs'

test('barrido de fachada: distancia al muro, rumbo perpendicular, franjas y solape', () => {
  const [a, b] = ringM([[0, 0], [20, 0]]) // fachada de 20 m orientada este-oeste
  const r = planFacadeScan(a, b, { distance: 8, heightM: 9, overlap: 0.7 })
  const fw = (MINI4PRO.sensorWidthMM * 8) / MINI4PRO.focalMM
  const fh = (MINI4PRO.sensorHeightMM * 8) / MINI4PRO.focalMM
  assert.ok(near(r.footprintWM, fw, 1e-9) && near(r.lengthM, 20, 0.01))
  assert.equal(r.cols, Math.ceil(20 / (fw * 0.3)) + 1)
  assert.equal(r.photoCount, r.rows * r.cols)
  const A = wgs84ToLV95(...a)
  for (const w of r.waypoints) {
    const p = wgs84ToLV95(w.lng, w.lat)
    assert.ok(near(p.n - A.n, 8, 0.03), `separación ${p.n - A.n}`) // a la izquierda de a→b = norte
    assert.ok(Math.abs(Math.abs(w.headingDeg) - 180) < 1.5, `rumbo ${w.headingDeg}`) // mira al sur, hacia el muro
    assert.equal(w.gimbalPitchDeg, 0)
    assert.ok(w.alt >= 2.5 && w.alt <= 9)
  }
  // Solape real entre fotos y entre franjas ≥ 70 %.
  const p0 = wgs84ToLV95(r.waypoints[0].lng, r.waypoints[0].lat)
  const p1 = wgs84ToLV95(r.waypoints[1].lng, r.waypoints[1].lat)
  assert.ok(Math.abs(p1.e - p0.e) <= fw * 0.3 + 0.01)
  const alts = [...new Set(r.waypoints.map((w) => w.alt))]
  for (let i = 1; i < alts.length; i++) assert.ok(alts[i] - alts[i - 1] <= fh * 0.3 + 0.06)
  assert.ok(alts[alts.length - 1] + fh / 2 >= 9, 'la franja alta cubre el borde superior')
  // Serpentina: la segunda franja empieza donde acabó la primera.
  assert.ok(near(r.waypoints[r.cols].lng, r.waypoints[r.cols - 1].lng, 1e-9))
  const flipped = planFacadeScan(a, b, { distance: 8, flip: true })
  assert.ok(near(wgs84ToLV95(flipped.waypoints[0].lng, flipped.waypoints[0].lat).n - A.n, -8, 0.03))
  assert.ok(Math.abs(flipped.headingDeg) < 1.5)
  assert.equal(planFacadeScan(a, a), null)
})

test('triangulación por orejas: rectángulo, forma en L y sentido horario', () => {
  const sq = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }]
  assert.equal(earClip(sq).length, 2)
  assert.equal(earClip([...sq].reverse()).length, 2)
  const L = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 4 }, { x: 0, y: 4 }]
  const tris = earClip(L)
  assert.equal(tris.length, 4)
  const area = tris.reduce((s, [a, b, c]) => s + Math.abs((L[b].x - L[a].x) * (L[c].y - L[a].y) - (L[b].y - L[a].y) * (L[c].x - L[a].x)) / 2, 0)
  assert.ok(near(area, 12, 1e-9))
})

test('casa 3D: tejado a dos aguas medido en el modelo → 4 caras de tejado y 6 paredes', () => {
  const tan = Math.tan(Math.PI / 6)
  // Casa 10 × 8 m, alero a 546 m, cumbrera este-oeste en y = 14.
  const g = mkRaster((x, y) => (x >= 10 && x <= 20 && y >= 10 && y <= 18 ? 546 + (4 - Math.abs(y - 14)) * tan : 540), { w: 120, h: 120, px: 0.25 })
  const south = { ...fitPlane(g, ringM([[10, 10], [20, 10], [20, 14], [10, 14]])), ring: [] }
  const north = { ...fitPlane(g, ringM([[10, 14], [20, 14], [20, 18], [10, 18]])), ring: [] }
  const res = buildHouseDXF([south, north], 540, { name: 'Casa' })
  assert.equal(res.roofFaces, 4)
  assert.equal(res.wallFaces, 6) // 2 aleros + 4 hastiales; la cumbrera compartida no lleva pared
  assert.ok(near(res.eaveMinM, 546, 0.08), `alero ${res.eaveMinM}`)
  assert.ok(near(res.ridgeMaxM, 546 + 4 * tan, 0.08), `cumbrera ${res.ridgeMaxM}`)
  assert.ok(near(res.heightM, 6 + 4 * tan, 0.08))
  assert.equal((res.dxf.match(/3DFACE/g) ?? []).length, 10)
  assert.ok(res.dxf.includes('DACH') && res.dxf.includes('WAND') && res.dxf.endsWith('EOF'))
  // Los faldones con pendiente a mano no tienen cota: no generan casa.
  assert.equal(buildHouseDXF([{ ...south, source: 'manual' }], 540), null)
})
