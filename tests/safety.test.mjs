import test from 'node:test'
import assert from 'node:assert/strict'
import { clearanceAlongPath, pathBounds, safetyVerdict } from '../src/lib/safety.js'
import { wgs84ToLV95 } from '../src/lib/swiss.js'
import { mkRaster, ringM, near } from './helpers.mjs'

// Suelo a 500 m; un edificio de 12 m (x 40–50) y un árbol de 25 m (x 70–74).
const surface = mkRaster((x, y) => (x >= 40 && x <= 50 ? 512 : x >= 70 && x <= 74 ? 525 : 500), { w: 100, h: 40 })

test('margen sobre obstáculos a lo largo de la ruta', () => {
  const path = ringM([[5, 20], [95, 20]])
  const hi = clearanceAlongPath(surface, path, 500, { defaultAlt: 40 })
  assert.equal(hi.level, 'ok')
  assert.ok(near(hi.minClearanceM, 15, 0.01)) // 40 − 25
  assert.ok(near(hi.maxObstacleRelM, 25, 0.01))
  assert.equal(hi.rthAltM, 40) // 25 + 15 → redondeado a 5
  assert.equal(hi.riskyCount, 0)

  const mid = clearanceAlongPath(surface, path, 500, { defaultAlt: 28 })
  assert.equal(mid.level, 'warn')
  assert.ok(near(mid.minClearanceM, 3, 0.01))
  assert.ok(mid.riskyCount >= 1 && mid.riskyCount <= 3)

  const low = clearanceAlongPath(surface, path, 500, { defaultAlt: 20 })
  assert.equal(low.level, 'no')
  assert.ok(near(low.minClearanceM, -5, 0.01))
  const w = wgs84ToLV95(low.worst.lng, low.worst.lat)
  assert.ok(w.e - 2600000 >= 69.5 && w.e - 2600000 <= 74.5, 'el peor punto es el árbol')
})

test('alturas por waypoint, despegue más bajo y ruta fuera del modelo', () => {
  const pts = ringM([[5, 20], [45, 20], [95, 20]]).map(([lng, lat], i) => ({ lng, lat, alt: [30, 14, 30][i] }))
  const r = clearanceAlongPath(surface, pts, 500)
  assert.ok(r.minClearanceM < 5) // baja a 14 m justo sobre el edificio de 12 m
  // Despegando 10 m por debajo del suelo de referencia, todo queda 10 m más alto respecto al dron.
  const r2 = clearanceAlongPath(surface, ringM([[5, 20], [95, 20]]), 490, { defaultAlt: 40 })
  assert.ok(near(r2.minClearanceM, 5, 0.01))
  assert.equal(clearanceAlongPath(surface, ringM([[500, 500], [600, 500]]), 500), null)
})

test('recuadro de la ruta y veredicto global', () => {
  const b = pathBounds(ringM([[0, 0], [100, 50]]), 40)
  const sw = wgs84ToLV95(b.west, b.south)
  const ne = wgs84ToLV95(b.east, b.north)
  assert.ok(near(ne.e - sw.e, 180, 0.5) && near(ne.n - sw.n, 130, 0.5))
  const ok = safetyVerdict({ clearance: { level: 'ok', minClearanceM: 15, riskyCount: 0, rthAltM: 40 }, durationMin: 8, gustMS: 3, maxDistM: 90 })
  assert.equal(ok.level, 'ok')
  assert.deepEqual(ok.items.map((i) => i.key), ['clearanceOk', 'rth'])
  const w = safetyVerdict({ clearance: { level: 'ok', minClearanceM: 9, riskyCount: 0, rthAltM: 40 }, water: ['Aare', 'Aare'], powerLines: 2, durationMin: 22, gustMS: 9 })
  assert.equal(w.level, 'warn')
  assert.deepEqual(w.items.map((i) => i.key), ['clearanceOk', 'rth', 'water', 'power', 'battery', 'gusts'])
  assert.equal(w.items.find((i) => i.key === 'water').params.names, 'Aare')
  assert.equal(safetyVerdict({ clearance: { level: 'no', minClearanceM: -5, riskyCount: 2, rthAltM: 40 } }).level, 'no')
  assert.equal(safetyVerdict({ clearance: null }).items[0].key, 'noSurface')
  assert.equal(safetyVerdict({ clearance: null, gustMS: 12 }).level, 'no')
})
