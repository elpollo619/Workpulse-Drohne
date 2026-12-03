// 💾 Guarda el modelo (DSM) de cada proyecto en IndexedDB para que sobreviva
// a recargar la página o cerrar el navegador. localStorage no sirve (límite de
// ~5 MB); IndexedDB admite cientos de MB y guarda los Float32Array tal cual.
// Sin dependencias. Todas las funciones fallan en silencio (devuelven
// false/null): la app funciona igual sin almacenamiento.

const DB = 'workpulse'
const STORE = 'rasters'

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('sin IndexedDB'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx(mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => { db.close(); resolve(req?.result) }
    t.onerror = t.onabort = () => { db.close(); reject(t.error) }
  }))
}

const FIELDS = ['width', 'height', 'pixelWidth', 'pixelHeight', 'xmin', 'xmax', 'ymin', 'ymax', 'projection', 'noDataValue', 'official', 'surface', 'kind', 'year', 'tileCount']

/** Solo lo necesario del georaster (sin funciones ni referencias al archivo). */
export function packRaster(g) {
  const out = { values: [g.values[0]], numberOfRasters: 1, savedAt: Date.now() }
  for (const k of FIELDS) if (g[k] !== undefined) out[k] = g[k]
  return out
}

/** ¿Tiene la forma mínima de un ráster utilizable? */
export function isUsableRaster(g) {
  return !!g && Number.isFinite(g.width) && Number.isFinite(g.height) && g.width > 0 && g.height > 0 &&
    Array.isArray(g.values) && g.values[0]?.length === g.height && g.values[0][0]?.length === g.width &&
    Number.isFinite(g.xmin) && Number.isFinite(g.ymax) && g.pixelWidth > 0 && g.pixelHeight > 0
}

export async function saveRaster(projectId, g) {
  try {
    if (!isUsableRaster(g)) return false
    await tx('readwrite', (s) => s.put(packRaster(g), `dsm:${projectId}`))
    return true
  } catch {
    return false
  }
}

export async function loadRaster(projectId) {
  try {
    const g = await tx('readonly', (s) => s.get(`dsm:${projectId}`))
    return isUsableRaster(g) ? g : null
  } catch {
    return null
  }
}

export async function deleteRaster(projectId) {
  try {
    await tx('readwrite', (s) => s.delete(`dsm:${projectId}`))
    return true
  } catch {
    return false
  }
}
