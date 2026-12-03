// Cliente del servidor de procesamiento (server/): sube fotos, consulta el
// progreso de NodeODM y descarga los productos (orto/DSM) al navegador.
//
// La dirección del servidor es configurable (se guarda en este navegador):
//  - en desarrollo, '/api' (Vite lo proxya a http://localhost:4000);
//  - desde la app publicada (HTTPS), 'http://localhost:4000/api' en el mismo
//    ordenador — los navegadores permiten llamar a localhost desde HTTPS.
// Un token opcional viaja como "Authorization: Bearer".

const KEY = 'workpulse.server'

export function getServerConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || '{}')
    return { url: c.url || defaultServerURL(), token: c.token || '' }
  } catch {
    return { url: defaultServerURL(), token: '' }
  }
}

export function setServerConfig({ url, token }) {
  localStorage.setItem(KEY, JSON.stringify({ url: normalizeServerURL(url), token: token || '' }))
}

function defaultServerURL() {
  const local = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  return local ? '/api' : 'http://localhost:4000/api'
}

/** Acepta "localhost:4000", "http://pc:4000/" o "…/api" y devuelve la base con /api. */
export function normalizeServerURL(input) {
  let u = String(input || '').trim()
  if (!u) return defaultServerURL()
  if (u.startsWith('/')) return u.replace(/\/+$/, '') || '/api'
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`
  u = u.replace(/\/+$/, '')
  return /\/api$/.test(u) ? u : `${u}/api`
}

const base = () => getServerConfig().url
const auth = () => {
  const { token } = getServerConfig()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Códigos de estado de NodeODM.
export const TASK_STATUS = {
  10: 'En cola',
  20: 'Procesando',
  30: 'Fallida',
  40: 'Completada',
  50: 'Cancelada',
}
export const STATUS_QUEUED = 10
export const STATUS_RUNNING = 20
export const STATUS_FAILED = 30
export const STATUS_COMPLETED = 40

/** ¿Está disponible el servidor de procesamiento (y NodeODM detrás)? */
export async function checkHealth() {
  try {
    const res = await fetch(`${base()}/health`, { headers: auth(), signal: AbortSignal.timeout(6000) })
    const data = await res.json()
    return Boolean(data.ok)
  } catch {
    return false
  }
}

/**
 * Sube imágenes (y opcionalmente un gcp_list.txt) y lanza el procesamiento.
 * @param {File[]} images
 * @param {{ name?: string, gcpFile?: File }} opts
 * @returns {Promise<string>} uuid de la tarea
 */
export async function createTask(images, opts = {}) {
  const form = new FormData()
  for (const f of images) form.append('images', f, f.name)
  if (opts.gcpFile) form.append('gcp', opts.gcpFile, 'gcp_list.txt')
  if (opts.name) form.append('name', opts.name)
  const res = await fetch(`${base()}/tasks`, { method: 'POST', body: form, headers: auth() })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || err.error || `Error HTTP ${res.status}`)
  }
  const data = await res.json()
  return data.uuid
}

/** Estado/progreso de una tarea NodeODM. */
export async function getTask(uuid) {
  const res = await fetch(`${base()}/tasks/${encodeURIComponent(uuid)}`, { headers: auth() })
  if (!res.ok) throw new Error(`Tarea no encontrada (${res.status})`)
  return res.json()
}

/** Descarga un producto del resultado como ArrayBuffer (p.ej. 'dsm.tif'). */
export async function downloadAsset(uuid, asset) {
  const res = await fetch(`${base()}/tasks/${encodeURIComponent(uuid)}/download/${encodeURIComponent(asset)}`, { headers: auth() })
  if (!res.ok) throw new Error(`Asset no disponible (${res.status})`)
  return res.arrayBuffer()
}

/**
 * Descarga un producto del resultado directamente a disco (modelo 3D
 * texturizado, nube de puntos LAZ…) sin cargarlo en memoria de la app.
 */
export async function saveAsset(uuid, asset, filename) {
  const buf = await downloadAsset(uuid, asset)
  const url = URL.createObjectURL(new Blob([buf]))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Abre el informe de calidad PDF que genera OpenDroneMap (report.pdf) en una
 * pestaña nueva: cobertura de fotos, calibración de cámaras, error de
 * reproyección, GSD real, etc.
 */
export async function openQualityReport(uuid) {
  const buf = await downloadAsset(uuid, 'report.pdf')
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' }))
  window.open(url, '_blank')
}
