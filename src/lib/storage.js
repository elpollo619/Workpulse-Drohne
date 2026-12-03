// Persistencia local de proyectos en el navegador (localStorage).
// Un "proyecto" agrupa las mediciones, puntos GPS y GCP de un vuelo.

const KEY = 'workpulse.projects.v1'

export function loadProjects() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

/** Guarda sin lanzar: si la cuota (~5 MB) se llena, devuelve { ok:false }. */
export function saveProjects(projects) {
  try {
    localStorage.setItem(KEY, JSON.stringify(projects))
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err }
  }
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const isCoord = (c) => Array.isArray(c) && isNum(c[0]) && isNum(c[1]) && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90
const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')

/**
 * Valida y limpia un proyecto importado desde un archivo (copia JSON): solo
 * pasan las formas conocidas, con cadenas acotadas y coordenadas numéricas.
 * Un archivo manipulado no puede colar tipos inesperados en la app.
 * @returns {object|null} proyecto limpio, o null si no es un proyecto
 */
export function sanitizeProject(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.measurements) || !Array.isArray(data.points)) return null
  const arr = (v) => (Array.isArray(v) ? v : [])
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null)
  return {
    name: str(data.name, 120),
    createdAt: str(data.createdAt, 40) || new Date().toISOString(),
    measurements: arr(data.measurements)
      .filter((m) => ['distance', 'area', 'volume'].includes(m?.type) && Array.isArray(m.coords) && m.coords.every(isCoord) && obj(m.result))
      .map((m) => ({ id: crypto.randomUUID(), type: m.type, coords: m.coords.map((c) => [c[0], c[1]]), result: m.result })),
    points: arr(data.points).filter((p) => isNum(p?.lng) && isNum(p?.lat))
      .map((p) => ({ id: crypto.randomUUID(), label: str(p.label, 80), lng: p.lng, lat: p.lat, elev: isNum(p.elev) ? p.elev : null, note: str(p.note, 500) })),
    gcps: arr(data.gcps).filter((g) => isNum(g?.lng) && isNum(g?.lat))
      .map((g) => ({ id: str(g.id, 60) || crypto.randomUUID(), name: str(g.name, 80), lng: g.lng, lat: g.lat, elev: isNum(g.elev) ? g.elev : 0, note: str(g.note, 500) })),
    gcpMarks: arr(data.gcpMarks).filter((m) => isNum(m?.x) && isNum(m?.y))
      .map((m) => ({ id: crypto.randomUUID(), gcpId: str(m.gcpId, 60), image: str(m.image, 200), x: m.x, y: m.y })),
    facades: arr(data.facades).filter((f) => obj(f) && Array.isArray(f.elements)),
    inspections: arr(data.inspections).filter((i) => obj(i) && Array.isArray(i.defects)),
    flights: arr(data.flights).filter(obj),
    roof: obj(data.roof) && Array.isArray(data.roof.facets)
      ? { ...data.roof, facets: data.roof.facets.filter((f) => Array.isArray(f?.ring) && f.ring.every(isCoord) && isNum(f.slopeDeg) && isNum(f.trueAreaM2) && Array.isArray(f.vertices)) }
      : undefined,
  }
}

export function newProject(name) {
  return {
    id: crypto.randomUUID(),
    name: name || `Proyecto ${new Date().toLocaleDateString()}`,
    createdAt: new Date().toISOString(),
    measurements: [], // { id, type: 'distance'|'area'|'volume', coords, result }
    points: [],       // { id, label, lng, lat, elev, note }
    gcps: [],         // { id, name, lng, lat, elev, note }
    gcpMarks: [],     // { id, gcpId, image, x, y }  marca píxel<->terreno en una foto
    facades: [],      // { id, name, elements, metersPerPx, imgW, imgH }  planos de fachada
    inspections: [],  // { id, name, defects:[{category,severity,note,lat,lng,image}] }
    flights: [],      // { id, name, date, durationS, maxAltM, distanceM, maxHomeDistM }
  }
}
