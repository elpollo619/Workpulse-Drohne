import test from 'node:test'
import assert from 'node:assert/strict'
import { esc, safeImgSrc } from '../src/lib/html.js'
import { sanitizeProject } from '../src/lib/storage.js'
import { normalizeServerURL } from '../src/lib/api.js'
import { planeFromPitch } from '../src/lib/surface.js'
import { roofTakeoff, buildRoofReportHTML, compass } from '../src/lib/roof.js'
import { recommendCapture, gsdCM, distanceForGSD, PROFILES, PHOTO_MODES } from '../src/lib/profiles.js'
import { PREFLIGHT, PREFLIGHT_KEYS, fleetTotals, fleetWarnings, defaultFleet } from '../src/lib/fleet.js'
import { DE } from '../src/lib/i18n.js'
import { MINI4PRO, MAX_WAYPOINTS, planGrid } from '../src/lib/mission.js'
import { ringM, near } from './helpers.mjs'

test('escapado HTML y filtro de imágenes', () => {
  assert.equal(esc('<img src=x onerror="a()">&\''), '&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;')
  assert.equal(esc(null), '')
  assert.equal(safeImgSrc('javascript:alert(1)'), '')
  assert.equal(safeImgSrc('data:text/html;base64,AAAA'), '')
  assert.equal(safeImgSrc('x" onerror="alert(1)'), '')
  assert.ok(safeImgSrc('data:image/jpeg;base64,/9j/4AAQ').startsWith('data:image/jpeg'))
})

test('informe de cubierta: el nombre del proyecto no puede inyectar HTML', () => {
  const f = planeFromPitch(ringM([[0, 0], [10, 0], [10, 5], [0, 5]]), 30, 180)
  for (const lang of ['es', 'de']) {
    const html = buildRoofReportHTML({ projectName: '<script>alert(1)</script>', facets: [f], takeoff: roofTakeoff([f]), lang })
    assert.ok(!html.includes('<script>alert(1)'))
    assert.ok(html.includes('&lt;script&gt;alert(1)'))
    assert.ok(!html.includes('ß'))
  }
  assert.equal(compass(180), 'S')
  assert.equal(compass(350), 'N')
  assert.equal(compass(null), '—')
})

test('importación de proyectos: solo formas conocidas', () => {
  assert.equal(sanitizeProject({ foo: 1 }), null)
  assert.equal(sanitizeProject('x'), null)
  const p = sanitizeProject({
    name: 'A'.repeat(500), __proto__: { hacked: true },
    measurements: [
      { type: 'distance', coords: [[7.4, 46.9], [7.5, 46.9]], result: { lengthM: 10 } },
      { type: 'evil', coords: [[7.4, 46.9]], result: {} },
      { type: 'area', coords: [['x', 1]], result: {} },
    ],
    points: [{ label: '<b>x</b>', lng: 7.4, lat: 46.9, elev: 'NaN' }, { lng: 'a', lat: 1 }],
    gcps: 'no-array', extra: { anything: true },
  })
  assert.equal(p.name.length, 120)
  assert.equal(p.measurements.length, 1)
  assert.equal(p.points.length, 1)
  assert.equal(p.points[0].elev, null)
  assert.deepEqual(p.gcps, [])
  assert.equal(p.extra, undefined)
})

test('dirección del servidor de procesamiento', () => {
  assert.equal(normalizeServerURL('localhost:4000'), 'http://localhost:4000/api')
  assert.equal(normalizeServerURL('https://pc.casa:4000/'), 'https://pc.casa:4000/api')
  assert.equal(normalizeServerURL('http://localhost:4000/api/'), 'http://localhost:4000/api')
  assert.equal(normalizeServerURL('/api'), '/api')
})

test('perfiles de captura: GSD, intervalo y velocidad coherentes', () => {
  // 9,6 mm · 60 m · 100 / (6,72 mm · 4032 px) = 2,126 cm/px
  assert.ok(near(gsdCM(60, 12), 2.1259, 0.0005))
  assert.ok(near(gsdCM(60, 48), 2.1259 / 2, 0.0005))
  assert.ok(near(distanceForGSD(1, 12), 28.224, 0.001))
  for (const p of PROFILES) {
    const r = recommendCapture(p.id, { areaM2: 10000 })
    assert.ok(r.intervalS >= PHOTO_MODES[r.mp].minIntervalS, `${p.id}: intervalo ${r.intervalS}`)
    assert.ok(r.speedMS >= 1 && r.speedMS <= 8)
    if (!r.warnings.includes('interval')) assert.ok(r.realFront >= p.front - 1e-9, `${p.id}: solape real ${r.realFront} < ${p.front}`)
    assert.ok(r.photos > 0 && r.batteries >= 1)
    assert.ok(p.de && p.de_note && !/ß/.test(p.de + p.de_note))
  }
  const t = recommendCapture('terrain', { areaM2: 10000 })
  // huella 85,7 × 64,3 m → fotos cada 12,86 m, líneas cada 25,7 m
  assert.ok(near(t.photoSpacingM, 12.857, 0.01) && near(t.lineSpacingM, 25.714, 0.01))
  assert.equal(t.speedMS, 6) // min(12,86/2 = 6,4; desenfoque 17 m/s) redondeado a 0,5
  assert.equal(t.intervalS, 2)
})

test('plan de vuelo: límite oficial de 200 waypoints y aviso de intervalo', () => {
  assert.equal(MAX_WAYPOINTS, 200)
  assert.deepEqual([MINI4PRO.sensorWidthMM, MINI4PRO.sensorHeightMM, MINI4PRO.focalMM], [9.6, 7.2, 6.72])
  const ring = ringM([[0, 0], [150, 0], [150, 100], [0, 100]])
  const fast = planGrid(ring, { altitude: 40, frontOverlap: 0.9, speed: 8 })
  assert.equal(fast.intervalTooShort, true)
  assert.ok(near(fast.photoIntervalS, (7.2 * 40 / 6.72) * 0.1 / 8, 1e-9))
  assert.equal(planGrid(ring, { altitude: 70, speed: 4 }).intervalTooShort, false)
})

test('centro del drone: checklist bilingüe y totales', () => {
  assert.equal(new Set(PREFLIGHT_KEYS).size, PREFLIGHT_KEYS.length)
  for (const g of PREFLIGHT) for (const it of g.items) assert.ok(it.es && it.de && !/ß/.test(it.de))
  const tot = fleetTotals([{ flights: [{ durationS: 1800, distanceM: 2000 }] }, { flights: [{ durationS: 5400, distanceM: 500 }] }, {}])
  assert.deepEqual(tot, { flights: 2, hours: 2, distanceKM: 2.5 })
  const fleet = { ...defaultFleet(), batteries: [{ label: 'B1', cycles: 210 }, { label: 'B2', cycles: 5 }] }
  assert.deepEqual(fleetWarnings(fleet, { hours: 60 }).map((w) => w.key), ['battery', 'props'])
})

test('alemán suizo: ninguna traducción contiene ß', () => {
  for (const [k, v] of Object.entries(DE)) assert.ok(!/ß/.test(v), `ß en la traducción de "${k}"`)
})
