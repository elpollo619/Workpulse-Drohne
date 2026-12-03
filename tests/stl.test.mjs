import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTerrainSTL, fitPrintScale } from '../src/lib/stl.js'
import { mkRaster, near } from './helpers.mjs'

function parse(buffer) {
  const v = new DataView(buffer)
  const n = v.getUint32(80, true)
  const tris = []
  for (let t = 0; t < n; t++) {
    const o = 84 + t * 50
    const p = []
    for (let m = 0; m < 3; m++) p.push([0, 4, 8].map((d) => v.getFloat32(o + 12 + m * 12 + d, true)))
    tris.push(p)
  }
  return tris
}

test('escala automática para una cama de 250 mm', () => {
  assert.equal(fitPrintScale(49, 39), 200)
  assert.equal(fitPrintScale(250, 100), 1000)
  assert.equal(fitPrintScale(600, 600), 2500)
})

test('STL de terreno plano: tamaño, volumen y malla cerrada', () => {
  const g = mkRaster(() => 510, { w: 50, h: 40 })
  const r = buildTerrainSTL(g, { scale: 200, baseMM: 2 })
  assert.equal(r.buffer.byteLength, 84 + r.triangles * 50)
  assert.equal(r.triangles, 49 * 39 * 4 + (49 + 39) * 4)
  assert.ok(near(r.sizeMM.x, 245, 1e-3) && near(r.sizeMM.y, 195, 1e-3) && near(r.sizeMM.z, 2, 1e-4))
  assert.ok(near(r.volumeCM3, (245 * 195 * 2) / 1000, 0.01))
  // Variedad cerrada y orientada: cada arista dirigida aparece una vez y su inversa también.
  const key = (p) => p.map((x) => x.toFixed(3)).join(',')
  const dir = new Map()
  for (const [a, b, c] of parse(r.buffer)) {
    for (const [p, q] of [[a, b], [b, c], [c, a]]) dir.set(`${key(p)}>${key(q)}`, (dir.get(`${key(p)}>${key(q)}`) ?? 0) + 1)
  }
  for (const [k, n] of dir) {
    assert.equal(n, 1, `arista duplicada ${k}`)
    const [p, q] = k.split('>')
    assert.equal(dir.get(`${q}>${p}`), 1, `arista sin pareja ${k}`)
  }
})

test('STL inclinado con exageración: altura y volumen analíticos', () => {
  const g = mkRaster((x) => 500 + 0.2 * (x - 0.5), { w: 51, h: 51 }) // desnivel 10 m en 50 m
  const r = buildTerrainSTL(g, { scale: 500, zExag: 2, baseMM: 3 })
  assert.ok(near(r.sizeMM.x, 100, 1e-3))
  assert.ok(near(r.sizeMM.z, 3 + 10 * 2 * 2, 1e-3)) // 10 m → 20 mm ×2
  assert.ok(near(r.volumeCM3, (100 * 100 * (3 + 20)) / 1000, 0.05))
})

test('STL: huecos sin dato se rellenan y se informan', () => {
  const g = mkRaster((x, y, c, r) => (c === 5 && r === 5 ? -9999 : 400 + c), { w: 20, h: 20 })
  const r = buildTerrainSTL(g, { scale: 100 })
  assert.equal(r.filledNoData, 1)
})
