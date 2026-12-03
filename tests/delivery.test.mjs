import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { heightCheck } from '../src/lib/accuracy.js'
import { buildCADPackage } from '../src/lib/cadpack.js'
import { packRaster, isUsableRaster } from '../src/lib/rasterStore.js'
import { mkRaster, ringM, near, E0, N0 } from './helpers.mjs'

test('control de cotas: RMSE, sesgo y máximo exactos', () => {
  const g = mkRaster(() => 500, { w: 40, h: 40 })
  const at = (x, y) => { const [lng, lat] = ringM([[x, y]])[0]; return { lng, lat } }
  const res = heightCheck(g, [
    { name: 'A', ...at(5, 5), elev: 499.9 },   // +0,10
    { name: 'B', ...at(10, 20), elev: 500.2 }, // −0,20
    { name: 'C', ...at(30, 30), elev: 500.2 }, // −0,20
    { name: 'sin cota', ...at(8, 8), elev: null },
    { name: 'fuera', ...at(500, 500), elev: 500 },
  ])
  assert.equal(res.n, 3)
  assert.equal(res.skipped, 2)
  assert.ok(near(res.meanM, -0.1, 1e-4))
  assert.ok(near(res.rmseM, Math.sqrt((0.01 + 0.04 + 0.04) / 3), 1e-4))
  assert.ok(near(res.maxAbsM, 0.2, 1e-4))
  assert.ok(near(res.le95M, 1.96 * res.rmseM, 1e-9))
  assert.equal(heightCheck(g, [{ name: 'x', ...at(5, 5), elev: null }]), null)
})

test('paquete CAD: DXF, XYZ absoluto, STL en metros y LEEME con el desplazamiento', () => {
  const g = mkRaster((x) => 500 + 0.1 * x, { w: 30, h: 20 })
  const { zip, files, origin } = buildCADPackage({ name: 'Obra <1>', dsm: g, date: new Date('2026-12-03T00:00:00Z') })
  const z = unzipSync(zip)
  assert.deepEqual(Object.keys(z).sort(), [...files].sort())
  assert.deepEqual(files, ['Obra-1--3d.dxf', 'Obra-1--terreno-LV95.xyz', 'Obra-1--terreno-solido.stl', 'LEEME-LIESMICH.txt'])
  assert.deepEqual(origin, { e: E0, n: N0 })
  const readme = strFromU8(z['LEEME-LIESMICH.txt'])
  assert.ok(readme.includes(`LV95 E = X + ${E0}`) && readme.includes(`LV95 N = Y + ${N0}`))
  assert.ok(!/ß/.test(readme))
  assert.ok(strFromU8(z['Obra-1--terreno-LV95.xyz']).startsWith(`${(E0 + 0.5).toFixed(2)} ${(N0 + 19.5).toFixed(2)} 500.05`))
  // STL 1:1000 → 1 unidad = 1 m: 29 × 19 m de huella.
  const stl = z['Obra-1--terreno-solido.stl']
  const dv = new DataView(stl.buffer, stl.byteOffset, stl.byteLength)
  assert.equal(stl.byteLength, 84 + dv.getUint32(80, true) * 50)
  let maxX = 0
  for (let t = 0; t < dv.getUint32(80, true); t++) for (let v = 0; v < 3; v++) maxX = Math.max(maxX, dv.getFloat32(84 + t * 50 + 12 + v * 12, true))
  assert.ok(near(maxX, 29, 1e-3))
  // Sin modelo: solo DXF + LEEME.
  const p = ringM([[1, 1]])[0]
  assert.deepEqual(buildCADPackage({ name: 'x', points: [{ lng: p[0], lat: p[1], elev: 1, label: 'P' }] }).files, ['x-3d.dxf', 'LEEME-LIESMICH.txt'])
})

test('almacén de modelos: empaquetado mínimo y validación', () => {
  const g = { ...mkRaster(() => 1, { w: 4, h: 3 }), official: true, surface: true, year: 2023, toCanvas() {}, _data: 'x' }
  const p = packRaster(g)
  assert.ok(isUsableRaster(p))
  assert.deepEqual([p.width, p.height, p.projection, p.official, p.surface, p.year], [4, 3, 2056, true, true, 2023])
  assert.equal(p.toCanvas, undefined)
  assert.equal(p._data, undefined)
  assert.doesNotThrow(() => structuredClone(p))
  assert.equal(isUsableRaster({ ...p, values: [[]] }), false)
  assert.equal(isUsableRaster(null), false)
})
