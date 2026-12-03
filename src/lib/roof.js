// 🏠 Dachaufmass: cuantificación de cubiertas a partir de faldones (polígonos
// con un plano ajustado — ver surface.js). Clasifica cada arista con la
// terminología suiza (First, Traufe, Ortgang, Grat, Kehle, Dachrand), suma
// longitudes REALES (3D) y superficies inclinadas, y genera la lista de
// cantidades con merma y precios unitarios para una oferta preliminar.
//
// Límites honestos: solo geometría visible. Las capas ocultas (Dämmung,
// Dampfbremse…) se cuantifican por superficie, nunca se "deducen" de fotos.

import { mPerDegLat, mPerDegLon } from './geo.js'

/** Tipos de arista (clave → etiqueta ES / DE-CH). */
export const EDGE_TYPES = {
  first: { es: 'Cumbrera', de: 'First' },
  traufe: { es: 'Alero', de: 'Traufe' },
  ort: { es: 'Borde lateral', de: 'Ortgang' },
  grat: { es: 'Limatesa', de: 'Grat' },
  kehle: { es: 'Limahoya', de: 'Kehle' },
  dachrand: { es: 'Borde de cubierta plana', de: 'Dachrand' },
}

/** Por debajo de esta pendiente el faldón se trata como cubierta plana. */
export const FLAT_MAX_DEG = 5
const SHARED_TOL_M = 0.6 // dos aristas son "la misma" si sus extremos distan menos
const HORIZ_MAX = 0.06 // |dz|/longitud por debajo → arista horizontal (~3.4°)

/** Posición absoluta (m, marco local común) de un vértice: lng/lat → metros. */
function absXY(v, lat0) {
  return { X: v.lng * mPerDegLon(lat0), Y: v.lat * mPerDegLat(lat0) }
}

/**
 * Aristas de todos los faldones con longitud real y tipo.
 * @param {Array<object>} facets  resultados de fitPlane/planeFromPitch
 * @returns {Array<{facet:number, i:number, lenPlanM:number, len3dM:number,
 *   dzM:number, type:string, sharedWith:number|null}>}
 */
export function classifyEdges(facets) {
  if (!facets.length) return []
  const lat0 = facets[0].vertices[0].lat
  const edges = []
  facets.forEach((fc, fi) => {
    const vs = fc.vertices
    const cx = vs.reduce((s, v) => s + v.x, 0) / vs.length
    const cy = vs.reduce((s, v) => s + v.y, 0) / vs.length
    for (let i = 0; i < vs.length; i++) {
      const p = vs[i]
      const q = vs[(i + 1) % vs.length]
      const lenPlan = Math.hypot(q.x - p.x, q.y - p.y)
      if (lenPlan < 0.05) continue
      const dz = q.z - p.z
      // ¿El interior del faldón queda por debajo (arista alta) o por encima?
      const mx = (p.x + q.x) / 2
      const my = (p.y + q.y) / 2
      const t = 0.2 // 20 % hacia el centroide
      const ix = mx + (cx - mx) * t
      const iy = my + (cy - my) * t
      const zEdge = (p.z + q.z) / 2
      const zIn = fc.a * (ix - mx) + fc.b * (iy - my) + zEdge
      edges.push({
        facet: fi, i, lenPlanM: lenPlan, len3dM: Math.hypot(lenPlan, dz), dzM: dz,
        horizontal: Math.abs(dz) / lenPlan < HORIZ_MAX,
        edgeIsHigh: zIn < zEdge - 1e-6,
        flat: fc.slopeDeg < FLAT_MAX_DEG,
        A: absXY(p, lat0), B: absXY(q, lat0),
        sharedWith: null, type: null,
      })
    }
  })

  // Aristas compartidas entre faldones distintos (extremos coincidentes).
  const d = (u, v) => Math.hypot(u.X - v.X, u.Y - v.Y)
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const e = edges[i]
      const g = edges[j]
      if (e.facet === g.facet || e.sharedWith != null || g.sharedWith != null) continue
      const same = (d(e.A, g.A) < SHARED_TOL_M && d(e.B, g.B) < SHARED_TOL_M) ||
        (d(e.A, g.B) < SHARED_TOL_M && d(e.B, g.A) < SHARED_TOL_M)
      if (same) {
        e.sharedWith = j
        g.sharedWith = i
      }
    }
  }

  for (const e of edges) {
    const shared = e.sharedWith != null
    if (e.flat && !shared) e.type = 'dachrand'
    else if (shared) {
      // Arista alta respecto a su faldón → cumbrera (horizontal) o limatesa.
      if (e.edgeIsHigh) e.type = e.horizontal ? 'first' : 'grat'
      else e.type = 'kehle'
    } else if (e.horizontal) e.type = e.edgeIsHigh ? 'first' : 'traufe'
    else e.type = 'ort'
  }
  return edges.map(({ A, B, ...rest }) => rest)
}

/** Posiciones por defecto de la lista de cantidades (clave → definición). */
export const DEFAULT_ITEMS = [
  { key: 'abdichtung', es: 'Impermeabilización / cubrición', de: 'Abdichtung / Eindeckung', unit: 'm²', from: 'area', waste: true },
  { key: 'daemmung', es: 'Aislamiento térmico', de: 'Wärmedämmung', unit: 'm²', from: 'area', waste: true },
  { key: 'dampfbremse', es: 'Barrera de vapor', de: 'Dampfbremse', unit: 'm²', from: 'area', waste: true },
  { key: 'first', es: 'Cumbrera', de: 'First', unit: 'm', from: 'first' },
  { key: 'traufe', es: 'Alero / canalón', de: 'Traufe / Dachrinne', unit: 'm', from: 'traufe' },
  { key: 'ort', es: 'Borde lateral', de: 'Ortgang', unit: 'm', from: 'ort' },
  { key: 'grat', es: 'Limatesa', de: 'Grat', unit: 'm', from: 'grat' },
  { key: 'kehle', es: 'Limahoya', de: 'Kehle', unit: 'm', from: 'kehle' },
  { key: 'dachrand', es: 'Borde / peto (chapa)', de: 'Dachrand / Aufbordung (Spenglerarbeit)', unit: 'm', from: 'dachrand' },
  { key: 'ablauf', es: 'Desagües', de: 'Dachabläufe', unit: 'ud', from: 'count' },
  { key: 'notueberlauf', es: 'Rebosaderos de emergencia', de: 'Notüberläufe', unit: 'ud', from: 'count' },
  { key: 'durchdringung', es: 'Penetraciones (chimeneas, tubos, lucernarios)', de: 'Durchdringungen', unit: 'ud', from: 'count' },
]

/**
 * Lista de cantidades de una cubierta.
 * @param {Array<object>} facets
 * @param {object} [opts]
 * @param {number} [opts.wastePct=10]  merma sobre superficies (%)
 * @param {Record<string, number>} [opts.counts]  unidades contadas a mano
 * @param {Record<string, number>} [opts.prices]  precio unitario por clave
 */
export function roofTakeoff(facets, opts = {}) {
  const { wastePct = 10, counts = {}, prices = {} } = opts
  const edges = classifyEdges(facets)
  const lengths = { first: 0, traufe: 0, ort: 0, grat: 0, kehle: 0, dachrand: 0 }
  edges.forEach((e, idx) => {
    // Las compartidas se cuentan una sola vez (media de las dos mediciones).
    if (e.sharedWith != null) {
      if (e.sharedWith < idx) return
      lengths[e.type] += (e.len3dM + edges[e.sharedWith].len3dM) / 2
    } else lengths[e.type] += e.len3dM
  })
  const planAreaM2 = facets.reduce((s, f) => s + f.planAreaM2, 0)
  const trueAreaM2 = facets.reduce((s, f) => s + f.trueAreaM2, 0)
  const perimeterM = edges.filter((e) => e.sharedWith == null).reduce((s, e) => s + e.len3dM, 0)

  const items = DEFAULT_ITEMS.map((it) => {
    let qty
    if (it.from === 'area') qty = trueAreaM2 * (it.waste ? 1 + wastePct / 100 : 1)
    else if (it.from === 'count') qty = counts[it.key] ?? 0
    else qty = lengths[it.from]
    const price = prices[it.key] ?? null
    return { ...it, qty, price, total: price != null ? qty * price : null }
  })
  const totalCost = items.reduce((s, it) => s + (it.total ?? 0), 0)
  const hasPrices = items.some((it) => it.price != null)

  return { edges, lengths, planAreaM2, trueAreaM2, perimeterM, wastePct, items, totalCost: hasPrices ? totalCost : null }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

/** Rumbo en grados → punto cardinal (N, NE, E…). */
export function compass(deg) {
  if (deg == null) return '—'
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8]
}

const SOURCE_LABEL = {
  dsm: { es: 'modelo del vuelo (DSM)', de: 'Flugmodell (DSM)' },
  'dsm-oficial': { es: 'modelo de superficie oficial', de: 'amtliches Oberflächenmodell' },
  manual: { es: 'pendiente introducida a mano', de: 'Neigung manuell eingegeben' },
}

/**
 * Informe imprimible "Dachaufmass". Todo texto libre se escapa (XSS).
 * @param {object} o
 * @param {string} o.projectName
 * @param {Array<object>} o.facets
 * @param {object} o.takeoff  resultado de roofTakeoff
 * @param {'es'|'de'} o.lang
 */
export function buildRoofReportHTML({ projectName, facets, takeoff, lang = 'es', date = new Date() }) {
  const de = lang === 'de'
  const T = (es, d) => (de ? d : es)
  const n1 = (v) => v.toFixed(1)
  const n2 = (v) => v.toFixed(2)
  const facetRows = facets.map((f, i) => `<tr><td>F${i + 1}</td><td>${n1(f.slopeDeg)}° (${n1(f.slopePct)} %)</td><td>${f.aspectDeg != null ? `${Math.round(f.aspectDeg)}° ${compass(f.aspectDeg)}` : '—'}</td><td>${n2(f.planAreaM2)}</td><td><b>${n2(f.trueAreaM2)}</b></td><td>${f.rmsM != null ? `${(f.rmsM * 100).toFixed(1)} cm` : '—'}</td><td>${esc(SOURCE_LABEL[f.source]?.[lang] ?? f.source)}</td></tr>`).join('')
  const edgeRows = Object.entries(takeoff.lengths).filter(([, v]) => v > 0.005)
    .map(([k, v]) => `<tr><td>${esc(EDGE_TYPES[k][lang])}</td><td>${n2(v)} m</td></tr>`).join('')
  const itemRows = takeoff.items.filter((it) => it.qty > 0.005)
    .map((it) => `<tr><td>${esc(it[lang])}</td><td>${it.unit === 'ud' ? it.qty : n2(it.qty)} ${it.unit === 'ud' ? T('ud', 'Stk') : it.unit}</td><td>${it.price != null ? n2(it.price) : '—'}</td><td>${it.total != null ? n2(it.total) : '—'}</td></tr>`).join('')
  const manual = facets.some((f) => f.source === 'manual')
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${T('Medición de cubierta', 'Dachaufmass')} — ${esc(projectName)}</title>
<style>body{font-family:system-ui,sans-serif;color:#111;margin:32px;max-width:780px}h1{font-size:20px;margin:0 0 4px}.sub{color:#666;font-size:12px;margin-bottom:16px}
h2{font-size:14px;border-bottom:1px solid #ccc;padding-bottom:3px;margin-top:20px}table{border-collapse:collapse;width:100%;font-size:12px}
td,th{border-bottom:1px solid #e5e5e5;padding:5px 6px;text-align:left}th{background:#f4f4f4}.kpi{display:flex;gap:24px;font-size:13px;margin:10px 0}
.kpi b{font-size:18px;display:block}footer{margin-top:24px;color:#777;font-size:10px;line-height:1.5}</style></head><body>
<h1>🏠 ${T('Medición de cubierta', 'Dachaufmass')} — ${esc(projectName)}</h1>
<div class="sub">${T('Generado', 'Erstellt')}: ${date.toLocaleString(de ? 'de-CH' : 'es-CH')} · Workpulse Drohne</div>
<div class="kpi"><div><b>${n1(takeoff.trueAreaM2)} m²</b>${T('superficie real (inclinada)', 'Dachfläche (geneigt)')}</div>
<div><b>${n1(takeoff.planAreaM2)} m²</b>${T('superficie en planta', 'Grundrissfläche')}</div>
<div><b>${n1(takeoff.perimeterM)} m</b>${T('perímetro exterior', 'Aussenumfang')}</div>
<div><b>${facets.length}</b>${T('faldones', 'Dachflächen')}</div></div>
<h2>${T('Faldones', 'Dachflächen')}</h2><table><tr><th>#</th><th>${T('Pendiente', 'Neigung')}</th><th>${T('Orientación (caída)', 'Ausrichtung (Gefälle)')}</th><th>${T('Planta m²', 'Grundriss m²')}</th><th>${T('Real m²', 'Geneigt m²')}</th><th>${T('Residuo del ajuste', 'Restfehler')}</th><th>${T('Origen', 'Quelle')}</th></tr>${facetRows}</table>
<h2>${T('Longitudes de aristas (reales, 3D)', 'Kantenlängen (wahre Längen, 3D)')}</h2><table>${edgeRows}</table>
<h2>${T('Lista de cantidades', 'Mengenliste')} (${T('merma', 'Verschnitt')} ${takeoff.wastePct} %)</h2>
<table><tr><th>${T('Posición', 'Position')}</th><th>${T('Cantidad', 'Menge')}</th><th>${T('Precio unit. CHF', 'Einheitspreis CHF')}</th><th>${T('Total CHF', 'Total CHF')}</th></tr>${itemRows}
${takeoff.totalCost != null ? `<tr><th colspan="3">${T('Total (sin IVA)', 'Total (exkl. MWST)')}</th><th>${n2(takeoff.totalCost)}</th></tr>` : ''}</table>
<footer>${T(
    'Medición preliminar para preparar ofertas. Las superficies reales se calculan con el plano ajustado a cada faldón; el «residuo del ajuste» indica cuánto se aparta el modelo de un plano perfecto. La exactitud depende del modelo de origen (resolución, puntos de control). Las capas no visibles (aislamiento, barrera de vapor) se cuantifican por superficie y no se han inspeccionado. No sustituye una medición en obra.',
    'Vorläufiges Ausmass für die Offertstellung. Die geneigten Flächen werden aus der an jede Dachfläche angepassten Ebene berechnet; der «Restfehler» zeigt die Abweichung des Modells von einer perfekten Ebene. Die Genauigkeit hängt vom Ausgangsmodell ab (Auflösung, Passpunkte). Nicht sichtbare Schichten (Wärmedämmung, Dampfbremse) werden über die Fläche ermittelt und wurden nicht geprüft. Ersetzt kein Ausmass am Bau.'
  )}${manual ? ' ' + T('Hay faldones con pendiente introducida a mano.', 'Einzelne Dachflächen mit manuell eingegebener Neigung.') : ''}</footer>
<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`
}
