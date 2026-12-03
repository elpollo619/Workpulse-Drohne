import test from 'node:test'
import assert from 'node:assert/strict'
import { footprintMetrics, expandBox, buildingHeights, pointInRing, pickBuilding, splitHeightLevels } from '../src/lib/cadastre.js'
import { near } from './helpers.mjs'

// Casa en L: 20 × 10 m con un saliente de 5 × 4 m, girada 30° respecto al norte.
const rot = (pts, deg, o = [2600000, 1200000]) => {
  const a = (deg * Math.PI) / 180
  return pts.map(([x, y]) => [o[0] + x * Math.cos(a) + y * Math.sin(a), o[1] - x * Math.sin(a) + y * Math.cos(a)])
}
const L = [[0, 0], [0, 20], [10, 20], [10, 9], [14, 9], [14, 4], [10, 4], [10, 0]]

test('huella: superficie, perímetro, lados y rectángulo envolvente', () => {
  const m = footprintMetrics(rot(L, 30))
  assert.ok(near(m.areaM2, 220, 1e-6)) // 20·10 + 5·4
  assert.ok(near(m.perimeterM, 68, 1e-6))
  assert.equal(m.sides.length, 8)
  assert.ok(near(m.sides[0].lengthM, 20, 1e-6))
  assert.ok(near(m.sides[0].azimuthDeg, 30, 1e-6))
  assert.ok(near(m.lengthM, 20, 1e-6))
  assert.ok(near(m.widthM, 14, 1e-6))
  assert.ok(near(m.axisDeg, 30, 1e-6))
  // Anillo cerrado (primer punto repetido) da lo mismo.
  const r = rot(L, 30)
  assert.ok(near(footprintMetrics([...r, r[0]]).areaM2, 220, 1e-6))
  assert.equal(footprintMetrics([[0, 0], [1, 1]]), null)
})

test('rectángulo de vuelo: envolvente más margen', () => {
  const b = footprintMetrics(expandBox(rot(L, 30), 15))
  assert.ok(near(b.lengthM, 50, 1e-6))
  assert.ok(near(b.widthM, 44, 1e-6))
  assert.ok(near(b.areaM2, 2200, 1e-6))
})

test('alturas: cumbrera, alero y desnivel del terreno', () => {
  // Tejado a dos aguas sobre 20 × 10 m: alero a 6 m, cumbrera a 9 m (x = 5); chimenea de 11 m; terreno 500→502.
  const ring = [[0, 0], [0, 20], [10, 20], [10, 0]]
  const ground = (x, y) => 500 + y / 10
  const roof = (x, y) => (x > 4.4 && x < 5.1 && y > 9.9 && y < 10.6 ? 11 : 6 + 3 * (1 - Math.abs(x - 5) / 5))
  const h = buildingHeights(ring, (x, y) => ground(x, y) + roof(x, y), ground)
  assert.ok(near(h.topM, 11, 1e-6))
  assert.ok(h.ridgeM > 8.6 && h.ridgeM <= 9, `cumbrera ${h.ridgeM}`)
  assert.ok(h.wallTopM > 6 && h.wallTopM < 6.5, `tejado sobre el muro ${h.wallTopM}`) // 0,5 m hacia dentro del muro
  assert.ok(near(h.groundMinZ, 500, 0.06) && near(h.groundMaxZ, 502, 0.06))
  assert.equal(buildingHeights(ring, () => null, ground), null)
})

test('elige el edificio tocado o el más cercano, nunca otra cosa', () => {
  const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]
  const feats = [
    { properties: { Art: 'Gartenanlage' }, geometry: { type: 'Polygon', coordinates: [sq(-50, -50, 100)] } },
    { properties: { Art: 'Gebaeude', GWR_EGID: '1' }, geometry: { type: 'Polygon', coordinates: [sq(0, 0, 10)] } },
    { properties: { Art: 'Gebaeude', GWR_EGID: '2' }, geometry: { type: 'MultiPolygon', coordinates: [[sq(20, 0, 10)]] } },
  ]
  assert.ok(pointInRing([5, 5], sq(0, 0, 10)) && !pointInRing([15, 5], sq(0, 0, 10)))
  assert.equal(pickBuilding(feats, 5, 5).props.GWR_EGID, '1')
  assert.equal(pickBuilding(feats, 17, 5).props.GWR_EGID, '2') // fuera de ambos: el más cercano
  assert.equal(pickBuilding(feats, 5, 40), null) // jardín lejos de todo
})

test('dos cuerpos: casa de 9 m con anexo de 4 m se separan; un tejado solo, no', () => {
  // Casa 10 × 10 a 8–9 m y anexo 5 × 10 a 4 m, terreno llano.
  const ring = [[0, 0], [0, 10], [15, 10], [15, 0]]
  const roof = (x) => (x < 10 ? 8 + (1 - Math.abs(x - 5) / 5) : 4)
  const h = buildingHeights(ring, (x) => 500 + roof(x), () => 500)
  assert.ok(h.parts, 'detecta dos cuerpos')
  assert.ok(near(h.parts.low.heightM, 4, 1e-6))
  assert.ok(near(h.parts.low.areaM2, 50, 6) && near(h.parts.main.areaM2, 100, 6))
  assert.ok(h.parts.main.ridgeM > 8.8 && h.parts.main.ridgeM <= 9)
  assert.ok(h.parts.main.roofLowM >= 8 && h.parts.main.roofLowM < 8.3)
  // Un tejado a dos aguas empinado (6–11 m) es un solo cuerpo.
  const one = buildingHeights(ring, (x) => 506 + 5 * (1 - Math.abs(x - 7.5) / 7.5), () => 500)
  assert.equal(one.parts, null)
  assert.equal(splitHeightLevels([1, 2, 3]), null)
})
