// Pruebas de regresión de los módulos existentes (valores calculados a mano).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mPerDegLat, mPerDegLon } from '../src/lib/geo.js'
import { wgs84ToLV95, lv95ToWGS84 } from '../src/lib/swiss.js'
import { planGrid, planOrbit, applyTerrainFollow, buildWaylinesWPML, buildFlyMission, buildMissionKMZ, MINI4PRO } from '../src/lib/mission.js'
import { unzipSync, strFromU8 } from 'fflate'
import { computeVolume, computeCutFill, computeVolumeDiff, sampleRasterAt } from '../src/lib/raster.js'
import { computeHomography, applyH } from '../src/lib/homography.js'
import { parseFlightLog } from '../src/lib/logbook.js'
import { laplacianVariance, analyzeTrack, flagBlurry, exposureStats } from '../src/lib/quality.js'
import { buildDXF3D, buildXYZ } from '../src/lib/dxf3d.js'
import { mosaicTiles } from '../src/lib/terrain.js'
import { lineLengthMeters, polygonMetrics } from '../src/lib/measure.js'
import { mkRaster, ringM, near, E0, N0 } from './helpers.mjs'

test('geodesia: metros por grado a 46.95° (Berna)', () => {
  assert.ok(near(mPerDegLat(46.95), 111170, 15))
  assert.ok(near(mPerDegLon(46.95), 76127, 5))
})

test('LV95: ida y vuelta < 1 mm y punto fundamental de Berna', () => {
  const { e, n } = wgs84ToLV95(7.438632, 46.951083)
  assert.ok(near(e, 2600000, 2) && near(n, 1200000, 2), `${e} ${n}`)
  const back = lv95ToWGS84(e, n)
  const again = wgs84ToLV95(back.lng, back.lat)
  assert.ok(near(again.e, e, 0.001) && near(again.n, n, 0.001))
})

test('medidas: distancia y área de un rectángulo de 100×50 m', () => {
  const ring = ringM([[0, 0], [100, 0], [100, 50], [0, 50]])
  // LV95 es conforme: junto al punto fundamental su escala es 1 → mismas medidas.
  assert.ok(near(lineLengthMeters([ring[0], ring[1]]), 100, 0.002))
  assert.ok(near(polygonMetrics(ring).areaM2, 5000, 0.2))
  assert.ok(near(polygonMetrics(ring).perimeterM, 300, 0.005))
})

test('plan de vuelo: GSD, espaciados y número de líneas', () => {
  const ring = ringM([[0, 0], [200, 0], [200, 150], [0, 150]])
  const p = planGrid(ring, { altitude: 70, frontOverlap: 0.8, sideOverlap: 0.7, speed: 5 })
  const fw = (MINI4PRO.sensorWidthMM * 70) / MINI4PRO.focalMM
  const fh = (MINI4PRO.sensorHeightMM * 70) / MINI4PRO.focalMM
  assert.ok(near(p.lineSpacingM, fw * 0.3, 1e-9))
  assert.ok(near(p.photoSpacingM, fh * 0.2, 1e-9))
  assert.ok(near(p.gsdCM, (MINI4PRO.sensorWidthMM * 70 * 100) / (MINI4PRO.focalMM * MINI4PRO.imageWidthPX), 1e-9))
  assert.equal(p.lines, Math.floor((150 - (fw * 0.3) / 2) / (fw * 0.3)) + 1)
  assert.equal(p.photoCount, p.waypoints.length)
  assert.ok(p.photoCount > 40 && !p.tooMany)
})

test('órbita: radio exacto, rumbo al centro y 3 niveles', () => {
  const c = ringM([[50, 50]])[0]
  const o = planOrbit(c, { radius: 15, buildingHeightM: 8, photosPerOrbit: 24 })
  assert.equal(o.photoCount, 72)
  assert.equal(o.levels.length, 3)
  const c95 = wgs84ToLV95(c[0], c[1])
  for (const w of o.waypoints) {
    const p = wgs84ToLV95(w.lng, w.lat)
    assert.ok(near(Math.hypot(p.e - c95.e, p.n - c95.n), 15, 0.05))
    let az = (Math.atan2(c95.e - p.e, c95.n - p.n) * 180) / Math.PI
    let d = Math.abs(az - w.headingDeg) % 360
    if (d > 180) d = 360 - d
    assert.ok(d < 1.5, `rumbo ${w.headingDeg} vs ${az}`) // convergencia de meridianos LV95 ≈ 0
  }
})

test('seguimiento del terreno: alturas relativas al primer waypoint, tope 20–120 m', () => {
  const wps = ringM([[0, 0], [100, 0], [200, 0]])
  const tf = applyTerrainFollow(wps, [{ dist: 0, alt: 500 }, { dist: 100, alt: 520 }, { dist: 200, alt: 600 }], 60)
  assert.deepEqual(tf.waypoints.map((w) => w.alt), [60, 80, 120])
  assert.equal(tf.clampedCount, 1)
  assert.ok(near(tf.rangeM, 100, 0.01))
})

test('WPML: estructura mínima que espera DJI Fly', () => {
  const xml = buildWaylinesWPML(ringM([[0, 0], [50, 0]]), { altitude: 60, speed: 4 })
  assert.equal((xml.match(/<Placemark>/g) ?? []).length, 2)
  assert.equal((xml.match(/<wpml:actionActuatorFunc>takePhoto</g) ?? []).length, 2)
  assert.match(xml, /<wpml:droneEnumValue>68<\/wpml:droneEnumValue>/)
  assert.match(xml, /<wpml:executeHeight>60<\/wpml:executeHeight>/)
  assert.match(xml, /relativeToStartPoint/)
})

test('volumen: prisma de 10×10×2 m sobre suelo plano = 200 m³', () => {
  const g = mkRaster((x, y) => (x > 20 && x < 30 && y > 20 && y < 30 ? 502 : 500), { w: 50, h: 50 })
  const ring = ringM([[15, 15], [35, 15], [35, 35], [15, 35]])
  const v = computeVolume(g, ring, { baseMode: 'min' })
  assert.ok(near(v.fillM3, 200, 0.01), `fill ${v.fillM3}`)
  assert.ok(near(v.sampledAreaM2, 400, 0.01))
  assert.equal(sampleRasterAt(g, ...ringM([[25, 25]])[0]), 502)
})

test('desmonte/terraplén contra cota 501 y diferencia entre vuelos', () => {
  const g = mkRaster((x) => (x < 25 ? 500 : 502), { w: 50, h: 50 })
  const ring = ringM([[5, 5], [45, 5], [45, 45], [5, 45]])
  const cf = computeCutFill(g, ring, { z: 501 })
  assert.ok(near(cf.cutM3, 800, 0.01) && near(cf.fillM3, 800, 0.01) && near(cf.netM3, 0, 0.01))
  const prev = mkRaster(() => 500, { w: 50, h: 50 })
  const d = computeVolumeDiff(g, prev, ring)
  assert.ok(near(d.volumeM3, 1600, 0.01), `diff ${d.volumeM3}`)
})

test('homografía: 4 puntos exactos y un punto interior', () => {
  const src = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]
  const dst = [{ x: 10, y: 20 }, { x: 210, y: 30 }, { x: 190, y: 240 }, { x: 0, y: 200 }]
  const H = computeHomography(src, dst)
  src.forEach((s, i) => {
    const p = applyH(H, s.x, s.y)
    assert.ok(near(p.x, dst[i].x, 1e-6) && near(p.y, dst[i].y, 1e-6))
  })
  assert.equal(computeHomography(src, [dst[0], dst[0], dst[0], dst[0]]), null)
})

test('libro de vuelos: CSV con tiempo en ms', () => {
  const p0 = ringM([[0, 0]])[0]
  const p1 = ringM([[300, 400]])[0]
  const csv = `time(millisecond),latitude,longitude,height\n0,${p0[1]},${p0[0]},0\n30000,${p1[1]},${p1[0]},80\n60000,${p0[1]},${p0[0]},2\n`
  const r = parseFlightLog(csv)
  assert.equal(r.stats.durationS, 60)
  assert.equal(r.stats.maxAltM, 80)
  assert.ok(near(r.stats.distanceM, 1000, 1.5), `dist ${r.stats.distanceM}`)
  assert.ok(near(r.stats.maxHomeDistM, 500, 0.8))
  assert.equal(parseFlightLog('a,b\n1,2\n3,4\n'), null)
})

test('calidad: laplaciano, solape de un vuelo en línea y fotos borrosas', () => {
  const flat = new Float32Array(100).fill(128)
  assert.equal(laplacianVariance(flat, 10, 10), 0)
  const checker = Float32Array.from({ length: 100 }, (_, i) => ((i % 10) + Math.floor(i / 10)) % 2 ? 255 : 0)
  assert.ok(laplacianVariance(checker, 10, 10) > 1000)
  const fh = (MINI4PRO.sensorHeightMM * 60) / MINI4PRO.focalMM
  const metas = Array.from({ length: 12 }, (_, i) => {
    const [lng, lat] = ringM([[i * fh * 0.2, 0]])[0]
    return { lng, lat, altAGL: 60, name: `DJI_${i}.JPG` }
  })
  const tr = analyzeTrack(metas)
  assert.ok(near(tr.avgOverlap, 0.8, 0.005), `solape ${tr.avgOverlap}`)
  assert.equal(tr.level, 'ok')
  assert.equal(exposureStats(new Float32Array(100).fill(128)).level, 'ok')
  assert.equal(exposureStats(Float32Array.from({ length: 100 }, (_, i) => (i < 12 ? 255 : 120))).level, 'over')
  assert.equal(exposureStats(new Float32Array(100).fill(20)).level, 'under')
  const bl = flagBlurry([100, 110, 95, 105, 12].map((score, i) => ({ name: `f${i}`, score })))
  assert.deepEqual(bl.map((b) => b.name), ['f4'])
})

test('DXF 3D y XYZ: caras, origen local y coordenadas absolutas', () => {
  const g = mkRaster(() => 512.25, { w: 10, h: 10 })
  const { dxf, faces, origin } = buildDXF3D({ dsm: g, points: [{ lng: ringM([[5, 5]])[0][0], lat: ringM([[5, 5]])[0][1], elev: 512, label: 'P1' }] })
  assert.equal(faces, 9 * 9 * 2)
  assert.deepEqual(origin, { e: E0, n: N0 })
  assert.match(dxf, /3DFACE/)
  assert.match(dxf, /P1 \(512\.00 m\)/)
  assert.ok(dxf.endsWith('EOF'))
  const xyz = buildXYZ(g).split('\n')
  assert.equal(xyz.length, 100)
  assert.equal(xyz[0], `${(E0 + 0.5).toFixed(2)} ${(N0 + 9.5).toFixed(2)} 512.25`)
})

test('mosaico de tejas swissALTI3D: recorte alineado al píxel', () => {
  const tile = (e, v) => ({ values: [Array.from({ length: 500 }, () => new Float32Array(500).fill(v))], xmin: e, xmax: e + 1000, ymin: N0, ymax: N0 + 1000, pixelWidth: 2, pixelHeight: 2, noDataValue: -9999 })
  const m = mosaicTiles([tile(E0, 100), tile(E0 + 1000, 200)], { e0: E0 + 990, n0: N0 + 10, e1: E0 + 1010, n1: N0 + 30 })
  assert.equal(m.width, 10)
  assert.equal(m.height, 10)
  assert.deepEqual([...m.values[0][0]], [100, 100, 100, 100, 100, 200, 200, 200, 200, 200])
  assert.equal(m.projection, 2056)
})

test('misión en dialecto nativo de DJI Fly: dos archivos, orden de elementos e ids únicos', () => {
  const c = ringM([[0, 0]])[0]
  const orbit = planOrbit(c, { radius: 12, buildingHeightM: 6, photosPerOrbit: 12 }).waypoints
  const { template, waylines } = buildFlyMission(orbit, { speed: 2.5, now: 1796292000000 })
  for (const xml of [template, waylines]) {
    assert.match(xml, /xmlns:wpml="http:\/\/www\.uav\.com\/wpmz\/1\.0\.2"/)
    assert.match(xml, /<wpml:droneEnumValue>68<\/wpml:droneEnumValue>/)
    assert.ok(!xml.includes('globalRTHHeight') && !xml.includes('payloadInfo') && !xml.includes('<!--'))
  }
  assert.match(template, /<wpml:author>fly<\/wpml:author>\s*<wpml:createTime>1796292000000</)
  assert.ok(!template.includes('<Folder>') && !template.includes('Placemark'))
  assert.match(waylines, /<wpml:distance>0<\/wpml:distance>\s*<wpml:duration>0<\/wpml:duration>\s*<wpml:autoFlightSpeed>2\.5</)
  const pms = waylines.split('<Placemark>').slice(1)
  assert.equal(pms.length, 36)
  const order = ['<Point>', '<wpml:index>', '<wpml:executeHeight>', '<wpml:waypointSpeed>', '<wpml:waypointHeadingParam>', '<wpml:waypointTurnParam>', '<wpml:useStraightLine>', '<wpml:actionGroup>', '<wpml:waypointGimbalHeadingParam>']
  for (const pm of pms) {
    const pos = order.map((tag) => pm.indexOf(tag))
    assert.ok(pos.every((v, i) => v >= 0 && (i === 0 || v > pos[i - 1])), 'orden de elementos del Placemark')
    assert.equal((pm.match(/<wpml:waypointHeading(Mode|Angle|AngleEnable|PathMode|PoiIndex)>|<wpml:waypointPoiPoint>/g) ?? []).length, 6)
    assert.match(pm, /<coordinates>\n\s+\d+\.\d{10,},\d+\.\d{10,}\n\s+<\/coordinates>/)
    assert.match(pm, /smoothTransition[\s\S]*<wpml:waypointHeadingAngleEnable>1</)
    assert.match(pm, /gimbalRotate[\s\S]*takePhoto/)
    assert.match(pm, /<wpml:actionGroupMode>sequence</)
  }
  const ids = (re) => [...waylines.matchAll(re)].map((m) => +m[1])
  const aIds = ids(/<wpml:actionId>(\d+)</g)
  const gIds = ids(/<wpml:actionGroupId>(\d+)</g)
  assert.deepEqual(aIds, aIds.map((_, i) => i + 1))
  assert.deepEqual(gIds, gIds.map((_, i) => i + 1))

  // Rejilla nadir: gimbal solo en el primer punto; trazado curvo nativo.
  const grid = buildFlyMission(ringM([[0, 0], [20, 0], [40, 0]]), { path: 'curved', altitude: 60 }).waylines
  assert.equal((grid.match(/gimbalRotate</g) ?? []).length, 1)
  assert.equal((grid.match(/takePhoto</g) ?? []).length, 3)
  assert.deepEqual([...grid.matchAll(/<wpml:waypointTurnMode>(\w+)</g)].map((m) => m[1]), ['toPointAndStopWithContinuityCurvature', 'toPointAndPassWithContinuityCurvature', 'toPointAndStopWithContinuityCurvature'])
  assert.ok(!grid.includes('<wpml:useStraightLine>1<') && grid.includes('<wpml:executeHeight>60<'))
  assert.match(buildFlyMission(ringM([[0, 0], [20, 0]])).waylines, /toPointAndStopWithDiscontinuityCurvature[\s\S]*<wpml:useStraightLine>1</)

  // KMZ: template.kml primero; el formato anterior sigue disponible.
  assert.deepEqual(Object.keys(unzipSync(buildMissionKMZ(orbit))), ['wpmz/template.kml', 'wpmz/waylines.wpml'])
  const legacy = unzipSync(buildMissionKMZ(orbit, { format: 'legacy' }))
  assert.deepEqual(Object.keys(legacy), ['wpmz/waylines.wpml'])
  assert.ok(strFromU8(legacy['wpmz/waylines.wpml']).includes('www.dji.com/wpmz'))
})
