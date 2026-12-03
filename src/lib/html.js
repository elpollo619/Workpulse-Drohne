// Escapado de texto para los informes que se generan como cadenas HTML
// (document.write / popups de Leaflet). TODO texto que venga del usuario, de
// un archivo importado o de una API externa debe pasar por aquí.

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escapa un valor para insertarlo como texto o atributo HTML. */
export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => MAP[c])
}

/** Solo permite URLs de imagen seguras (data:image/…, blob:, http/https). */
export function safeImgSrc(src) {
  const s = String(src ?? '')
  return /^(data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+|blob:|https?:\/\/)/i.test(s) ? esc(s) : ''
}
