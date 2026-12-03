// 🎛️ Perfiles de captura para el DJI Mini 4 Pro: traducen "qué quiero medir"
// en parámetros de vuelo concretos (altura, solapes, velocidad, intervalo de
// disparo, ángulo de cámara, n.º de fotos y baterías).
//
// Los valores son PUNTOS DE PARTIDA razonados con la geometría de la cámara y
// la práctica fotogramétrica habitual; no están validados aún con vuelos
// reales de este drone (ver docs/FIELD_TESTS.md). Las fuentes de cada dato de
// hardware están en docs/DJI_MINI_4_PRO.md.

import { MINI4PRO } from './mission.js'

/** Modos de foto. minIntervalS = intervalo mínimo del disparo temporizado. */
export const PHOTO_MODES = {
  12: { widthPX: 4032, heightPX: 3024, minIntervalS: 2 },
  48: { widthPX: 8064, heightPX: 6048, minIntervalS: 5 },
}

/** Minutos útiles de mapeo por batería (reserva del 25–30 % y trayectos ya descontados). */
export const USABLE_MIN_PER_BATTERY = 20

/** Desenfoque de movimiento admisible, en píxeles. */
const MAX_BLUR_PX = 1
/** Obturación de referencia para estimar la velocidad máxima (día claro). */
const REF_SHUTTER_S = 1 / 800

export const PROFILES = [
  {
    id: 'terrain', es: 'Terreno / parcela', de: 'Gelände / Parzelle',
    altitude: 60, front: 0.8, side: 0.7, gimbalPitch: -90, mp: 12, pattern: 'grid',
    es_note: 'Rejilla nadir. Con relieve marcado activa el seguimiento del terreno.',
    de_note: 'Nadir-Raster. Bei starkem Relief die Geländefolge aktivieren.',
  },
  {
    id: 'earthworks', es: 'Excavación / acopios (volúmenes)', de: 'Aushub / Depots (Volumen)',
    altitude: 50, front: 0.8, side: 0.75, gimbalPitch: -90, mp: 12, pattern: 'grid',
    es_note: 'Deja margen de una huella alrededor del acopio. Usa GCP o una distancia de control para volúmenes facturables.',
    de_note: 'Rundherum eine Bildbreite Rand lassen. Für verrechenbare Volumen Passpunkte oder eine Kontrollstrecke verwenden.',
  },
  {
    id: 'progress', es: 'Seguimiento de obra', de: 'Baufortschritt',
    altitude: 70, front: 0.75, side: 0.7, gimbalPitch: -90, mp: 12, pattern: 'grid',
    es_note: 'Repite SIEMPRE la misma misión y hora del día: las comparaciones entre fechas solo valen así.',
    de_note: 'IMMER dieselbe Mission und Tageszeit wiederholen: nur so sind Vergleiche gültig.',
  },
  {
    id: 'roof_flat', es: 'Cubierta plana', de: 'Flachdach',
    altitude: 30, front: 0.8, side: 0.75, gimbalPitch: -90, mp: 12, pattern: 'grid', aboveObject: true,
    es_note: 'Altura sobre la CUBIERTA (súmale la altura del edificio). Añade una vuelta oblicua a −60° para petos y remates.',
    de_note: 'Höhe über dem DACH (Gebäudehöhe addieren). Zusätzlich eine Schrägrunde mit −60° für Aufbordungen und Anschlüsse.',
  },
  {
    id: 'roof_pitched', es: 'Tejado inclinado', de: 'Steildach',
    altitude: 30, front: 0.8, side: 0.8, gimbalPitch: -70, mp: 12, pattern: 'crossgrid', aboveObject: true,
    es_note: 'Doble rejilla (dos direcciones cruzadas) con cámara a −70°: los faldones se ven desde ambos lados.',
    de_note: 'Kreuzraster (zwei gekreuzte Richtungen) mit Kamera −70°: die Dachflächen sind von beiden Seiten sichtbar.',
  },
  {
    id: 'building', es: 'Edificio completo (3D)', de: 'Ganzes Gebäude (3D)',
    altitude: 40, front: 0.8, side: 0.8, gimbalPitch: -90, mp: 12, pattern: 'grid+orbit', aboveObject: false,
    es_note: 'Rejilla nadir + la órbita de fachadas 🏠 (3 alturas). Procesa todas las fotos juntas.',
    de_note: 'Nadir-Raster + Fassaden-Orbit 🏠 (3 Höhen). Alle Fotos zusammen verarbeiten.',
  },
  {
    id: 'facade', es: 'Fachada', de: 'Fassade',
    altitude: 10, front: 0.8, side: 0.7, gimbalPitch: 0, mp: 48, pattern: 'facade',
    es_note: 'Aquí la "altura" es la DISTANCIA a la fachada. Vuela en franjas horizontales, cámara perpendicular al muro, luz difusa.',
    de_note: 'Die «Höhe» ist hier der ABSTAND zur Fassade. In horizontalen Bahnen fliegen, Kamera senkrecht zur Wand, diffuses Licht.',
  },
  {
    id: 'inspection', es: 'Inspección de detalle', de: 'Detailinspektion',
    altitude: 5, front: 0.6, side: 0.5, gimbalPitch: -45, mp: 48, pattern: 'manual',
    es_note: 'Vuelo manual a 3–6 m del elemento. 48 MP: grietas y juntas a escala milimétrica. No hace falta solape fotogramétrico.',
    de_note: 'Manueller Flug 3–6 m vom Bauteil. 48 MP: Risse und Fugen im Millimeterbereich. Keine photogrammetrische Überlappung nötig.',
  },
  {
    id: 'print3d', es: 'Maqueta para impresión 3D', de: 'Modell für 3D-Druck',
    altitude: 50, front: 0.8, side: 0.75, gimbalPitch: -75, mp: 12, pattern: 'crossgrid',
    es_note: 'Doble rejilla oblicua: paredes y volúmenes completos. La resolución sobra; importa la geometría cerrada.',
    de_note: 'Schräges Kreuzraster: vollständige Wände und Volumen. Auflösung ist reichlich; wichtig ist die geschlossene Geometrie.',
  },
]

/** GSD en cm/px a una distancia dada (altura o distancia a fachada). */
export function gsdCM(distanceM, mp = 12, cam = MINI4PRO) {
  return (cam.sensorWidthMM * distanceM * 100) / (cam.focalMM * PHOTO_MODES[mp].widthPX)
}

/** Distancia (m) necesaria para un GSD objetivo. */
export function distanceForGSD(targetCM, mp = 12, cam = MINI4PRO) {
  return (targetCM * cam.focalMM * PHOTO_MODES[mp].widthPX) / (cam.sensorWidthMM * 100)
}

/** Huella de una foto (m) a una distancia dada. */
export function footprint(distanceM, cam = MINI4PRO) {
  return {
    w: (cam.sensorWidthMM * distanceM) / cam.focalMM,
    h: (cam.sensorHeightMM * distanceM) / cam.focalMM,
  }
}

/**
 * Parámetros de captura recomendados.
 * @param {string} profileId
 * @param {object} [o]
 * @param {number} [o.areaM2]      superficie a cubrir (para fotos/tiempo/baterías)
 * @param {number} [o.altitude]    sobreescribe la altura del perfil
 * @param {number} [o.mp]          12 | 48
 * @param {number} [o.shutterS]    obturación prevista (def. 1/800 s)
 */
export function recommendCapture(profileId, o = {}) {
  const p = PROFILES.find((x) => x.id === profileId) ?? PROFILES[0]
  const mp = o.mp ?? p.mp
  const altitude = o.altitude ?? p.altitude
  const fp = footprint(altitude)
  const gsd = gsdCM(altitude, mp)
  const photoSpacingM = fp.h * (1 - p.front)
  const lineSpacingM = fp.w * (1 - p.side)
  const mode = PHOTO_MODES[mp]

  // Velocidad máxima: la menor entre (a) dar tiempo al disparo temporizado y
  // (b) no arrastrar más de 1 px durante la exposición.
  const vInterval = photoSpacingM / mode.minIntervalS
  const vBlur = (MAX_BLUR_PX * gsd) / 100 / (o.shutterS ?? REF_SHUTTER_S)
  const speedMS = Math.max(1, Math.min(8, Math.floor(Math.min(vInterval, vBlur) * 2) / 2))
  // Intervalo a esa velocidad, redondeado hacia abajo al segundo (más solape, nunca menos).
  const intervalS = Math.max(mode.minIntervalS, Math.floor(photoSpacingM / speedMS))
  const realFront = 1 - (speedMS * intervalS) / fp.h

  const passes = p.pattern === 'crossgrid' ? 2 : 1
  let photos = null
  let durationMin = null
  let batteries = null
  if (o.areaM2 > 0) {
    photos = Math.ceil((o.areaM2 / (photoSpacingM * lineSpacingM)) * passes * 1.15) // +15 % bordes
    const pathM = (o.areaM2 / lineSpacingM) * passes * 1.15
    durationMin = (pathM / speedMS + 90) / 60
    batteries = Math.max(1, Math.ceil(durationMin / USABLE_MIN_PER_BATTERY))
  }

  const warnings = []
  if (speedMS * mode.minIntervalS > photoSpacingM * 1.001) warnings.push('interval')
  if (altitude > 120) warnings.push('max120')
  if (mp === 48) warnings.push('mp48')

  return {
    profile: p, mp, altitude, gsdCM: gsd, footprint: fp,
    front: p.front, side: p.side, gimbalPitch: p.gimbalPitch,
    photoSpacingM, lineSpacingM, speedMS, intervalS, realFront,
    photos, durationMin, batteries, warnings,
  }
}
