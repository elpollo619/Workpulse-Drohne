import test from 'node:test'
import assert from 'node:assert/strict'
import { buildContours, computeSlopeGrid, fitPlane, planeFromPitch, niceContourInterval } from '../src/lib/surface.js'
import { wgs84ToLV95 } from '../src/lib/swiss.js'
import { mkRaster, ringM, near, E0 } from './helpers.mjs'

test('curvas de nivel: plano inclinado 10 % → 9 curvas rectas en la E exacta', () => {
  const g = mkRaster((x) => 500 + 0.1 * (x - 0.5)) // nodo i → 500 + 0.1·i
  const res = buildContours(g, { interval: 1 })
  assert.equal(res.interval, 1)
  assert.deepEqual(res.contours.map((c) => c.level), [501, 502, 503, 504, 505, 506, 507, 508, 509])
  for (const c of res.contours) {
    assert.equal(c.lines.length, 1, `nivel ${c.level}: una sola línea`)
    assert.equal(c.lines[0].length, 100)
    const expectE = E0 + (c.level - 500) * 10 + 0.5
    for (const [lng, lat] of c.lines[0]) {
      assert.ok(near(wgs84ToLV95(lng, lat).e, expectE, 0.02), `E ${wgs84ToLV95(lng, lat).e} ≠ ${expectE}`)
    }
  }
  assert.equal(res.contours.find((c) => c.level === 505).major, true)
  assert.equal(res.contours.find((c) => c.level === 504).major, false)
})

test('curvas de nivel: cono → anillos cerrados de radio correcto', () => {
  const g = mkRaster((x, y) => 100 - Math.hypot(x - 50, y - 50), { w: 100, h: 100 })
  const res = buildContours(g, { interval: 10 })
  const c80 = res.contours.find((c) => c.level === 80)
  assert.equal(c80.lines.length, 1)
  const line = c80.lines[0].map(([lng, lat]) => wgs84ToLV95(lng, lat))
  const first = line[0]
  const last = line[line.length - 1]
  assert.ok(Math.hypot(first.e - last.e, first.n - last.n) < 1.5, 'anillo cerrado')
  for (const p of line) assert.ok(near(Math.hypot(p.e - E0 - 50, p.n - 1200000 - 50), 20, 0.3))
})

test('equidistancia automática redonda', () => {
  assert.equal(niceContourInterval(10), 1)
  assert.equal(niceContourInterval(3), 0.25)
  assert.equal(niceContourInterval(120), 10)
})

test('mapa de pendientes: plano del 10 % → 5.71°', () => {
  const s = computeSlopeGrid(mkRaster((x) => 500 + 0.1 * x))
  assert.ok(near(s.meanSlopeDeg, 5.7106, 0.001))
  assert.ok(near(s.maxSlopeDeg, 5.7106, 0.001))
  assert.equal(s.flatFrac, 0)
  const flat = computeSlopeGrid(mkRaster(() => 500))
  assert.equal(flat.flatFrac, 1)
})

test('faldón: plano a 30° orientado al sur → pendiente, orientación y superficie real', () => {
  const tan30 = Math.tan(Math.PI / 6)
  const g = mkRaster((x, y) => 520 + tan30 * y, { w: 60, h: 60, px: 0.25 }) // sube hacia el norte → cae al sur
  const fp = fitPlane(g, ringM([[2, 3], [12, 3], [12, 9], [2, 9]]))
  assert.ok(near(fp.slopeDeg, 30, 0.01))
  assert.ok(near(fp.aspectDeg, 180, 0.1))
  assert.ok(near(fp.planAreaM2, 60, 0.05))
  assert.ok(near(fp.trueAreaM2, 60 / Math.cos(Math.PI / 6), 0.06))
  assert.ok(fp.rmsM < 0.001)
  assert.ok(near(fp.zMaxM - fp.zMinM, 6 * tan30, 0.01))
})

test('faldón: una chimenea no altera la pendiente (rechazo de atípicos)', () => {
  const tan = Math.tan((25 * Math.PI) / 180)
  const g = mkRaster((x, y) => 500 + tan * x + (x > 6 && x < 7 && y > 6 && y < 7 ? 1.5 : 0), { w: 60, h: 60, px: 0.25 })
  const fp = fitPlane(g, ringM([[2, 2], [12, 2], [12, 12], [2, 12]]))
  assert.ok(near(fp.slopeDeg, 25, 0.05), `pendiente ${fp.slopeDeg}`)
  assert.ok(near(fp.aspectDeg, 270, 0.2)) // sube al este → cae al oeste
  assert.ok(fp.usedCount < fp.cellCount)
  assert.ok(fp.rmsM < 0.01)
})

test('faldón: sin celdas → null; pendiente manual', () => {
  const g = mkRaster(() => 500, { w: 10, h: 10 })
  assert.equal(fitPlane(g, ringM([[500, 500], [510, 500], [510, 510]])), null)
  const m = planeFromPitch(ringM([[0, 0], [10, 0], [10, 5], [0, 5]]), 35, 180)
  assert.ok(near(m.planAreaM2, 50, 0.05))
  assert.ok(near(m.trueAreaM2, 50 / Math.cos((35 * Math.PI) / 180), 0.06))
  assert.equal(m.source, 'manual')
})
