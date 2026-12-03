// Metros por grado sobre el elipsoide WGS84 (serie estándar, error < 1 m/°).
// Sustituye a las constantes 110540/111320 que subestimaban ~0.6 % el eje
// norte-sur a la latitud de Suiza.

const rad = (d) => (d * Math.PI) / 180

/** Metros por grado de latitud a la latitud dada. */
export function mPerDegLat(lat) {
  const p = rad(lat)
  return 111132.92 - 559.82 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p) - 0.0023 * Math.cos(6 * p)
}

/** Metros por grado de longitud a la latitud dada. */
export function mPerDegLon(lat) {
  const p = rad(lat)
  return 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p) + 0.118 * Math.cos(5 * p)
}
