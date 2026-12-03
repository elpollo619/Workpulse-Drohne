import test from 'node:test'
import assert from 'node:assert/strict'
import { planeFromPitch } from '../src/lib/surface.js'
import { classifyEdges, roofTakeoff } from '../src/lib/roof.js'
import { ringM, near } from './helpers.mjs'

const cos35 = Math.cos((35 * Math.PI) / 180)

test('tejado a dos aguas 10×10 m a 35°: First, Traufe, Ortgang y superficie', () => {
  const south = planeFromPitch(ringM([[0, 0], [10, 0], [10, 5], [0, 5]]), 35, 180)
  const north = planeFromPitch(ringM([[0, 5], [10, 5], [10, 10], [0, 10]]), 35, 0)
  const t = roofTakeoff([south, north], { wastePct: 10, prices: { abdichtung: 80, first: 45 }, counts: { ablauf: 2 } })
  assert.ok(near(t.lengths.first, 10, 0.03), `first ${t.lengths.first}`)
  assert.ok(near(t.lengths.traufe, 20, 0.05))
  assert.ok(near(t.lengths.ort, (4 * 5) / cos35, 0.08))
  assert.equal(t.lengths.grat, 0)
  assert.equal(t.lengths.kehle, 0)
  assert.ok(near(t.planAreaM2, 100, 0.1))
  assert.ok(near(t.trueAreaM2, 100 / cos35, 0.15))
  const abd = t.items.find((i) => i.key === 'abdichtung')
  assert.ok(near(abd.qty, (100 / cos35) * 1.1, 0.2))
  assert.ok(near(abd.total, abd.qty * 80, 1e-6))
  assert.equal(t.items.find((i) => i.key === 'ablauf').qty, 2)
  assert.ok(near(t.totalCost, abd.qty * 80 + t.lengths.first * 45, 1e-6))
})

test('tejado a cuatro aguas (pirámide): 4 limatesas y 4 aleros', () => {
  const c = [5, 5]
  const tri = (a, b, aspect) => planeFromPitch(ringM([a, b, c]), 30, aspect)
  const facets = [tri([0, 0], [10, 0], 180), tri([10, 0], [10, 10], 90), tri([10, 10], [0, 10], 0), tri([0, 10], [0, 0], 270)]
  const t = roofTakeoff(facets)
  const types = classifyEdges(facets).map((e) => e.type)
  assert.equal(types.filter((x) => x === 'traufe').length, 4)
  assert.equal(types.filter((x) => x === 'grat').length, 8) // 4 aristas × 2 faldones
  assert.ok(near(t.lengths.traufe, 40, 0.1))
  // Limatesa: diagonal en planta √50 y desnivel 5·tan30.
  const grat = Math.hypot(Math.sqrt(50), 5 * Math.tan(Math.PI / 6))
  assert.ok(near(t.lengths.grat, 4 * grat, 0.1), `grat ${t.lengths.grat}`)
})

test('limahoya: dos faldones que caen hacia la arista común', () => {
  const a = planeFromPitch(ringM([[0, 0], [10, 0], [10, 5], [0, 5]]), 20, 0) // cae al norte, hacia y=5
  const b = planeFromPitch(ringM([[0, 5], [10, 5], [10, 10], [0, 10]]), 20, 180) // cae al sur, hacia y=5
  const t = roofTakeoff([a, b])
  assert.ok(near(t.lengths.kehle, 10, 0.03))
  assert.equal(t.lengths.traufe, 0)
  assert.ok(near(t.lengths.first, 20, 0.05)) // los dos bordes altos exteriores
})

test('cubierta plana: todo el perímetro es Dachrand', () => {
  const f = planeFromPitch(ringM([[0, 0], [20, 0], [20, 12], [0, 12]]), 1.5, 90)
  const t = roofTakeoff([f])
  assert.ok(near(t.lengths.dachrand, 64, 0.1))
  assert.ok(near(t.perimeterM, 64, 0.1))
  assert.equal(t.totalCost, null) // sin precios no se inventa un total
})
