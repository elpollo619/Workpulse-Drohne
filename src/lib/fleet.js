// 🚁 Centro del drone: datos del equipo, baterías, mantenimiento y checklist
// previa al vuelo. Se guarda en el navegador (clave propia, independiente de
// los proyectos) y se incluye en la copia de seguridad del centro.

const KEY = 'workpulse.fleet.v1'

export function defaultFleet() {
  return {
    drone: { model: 'DJI Mini 4 Pro', controller: 'DJI RC 2', serial: '', firmware: '', operatorId: '', insurance: '' },
    batteries: [], // { id, label, cycles, purchased, note }
    maintenance: [], // { id, date, type, note }
    checks: [], // { id, date, project, ok:[keys], missing:[keys] }
  }
}

export function loadFleet() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...defaultFleet(), ...JSON.parse(raw) } : defaultFleet()
  } catch {
    return defaultFleet()
  }
}

export function saveFleet(fleet) {
  localStorage.setItem(KEY, JSON.stringify(fleet))
}

/** Checklist previa al vuelo (clave → ES / DE-CH), agrupada. */
export const PREFLIGHT = [
  { group: { es: 'Legal y espacio aéreo', de: 'Recht und Luftraum' }, items: [
    { key: 'zones', es: 'Zonas de restricción comprobadas (mapa BAZL / capa 🚫)', de: 'Einschränkungszonen geprüft (BAZL-Karte / Layer 🚫)' },
    { key: 'operator', es: 'Número de operador UAS pegado en el drone', de: 'UAS-Betreibernummer an der Drohne angebracht' },
    { key: 'permission', es: 'Permiso del propietario / vecinos informados', de: 'Einwilligung Eigentümer / Nachbarn informiert' },
    { key: 'people', es: 'Sin concentraciones de personas en la zona', de: 'Keine Menschenansammlungen im Gebiet' },
  ] },
  { group: { es: 'Meteo', de: 'Wetter' }, items: [
    { key: 'wind', es: 'Viento y rachas dentro de límites (🌤️ ¿Puedo volar?)', de: 'Wind und Böen innerhalb der Limiten (🌤️ Kann ich fliegen?)' },
    { key: 'rain', es: 'Sin lluvia, niebla ni riesgo de hielo', de: 'Kein Regen, Nebel oder Vereisungsrisiko' },
    { key: 'light', es: 'Luz adecuada (sol alto o cielo cubierto uniforme)', de: 'Geeignetes Licht (hoher Sonnenstand oder gleichmässig bedeckt)' },
  ] },
  { group: { es: 'Equipo', de: 'Ausrüstung' }, items: [
    { key: 'batteries', es: 'Baterías del drone y del mando cargadas', de: 'Akkus von Drohne und Fernsteuerung geladen' },
    { key: 'props', es: 'Hélices sin muescas ni grietas, bien fijadas', de: 'Propeller ohne Kerben oder Risse, fest montiert' },
    { key: 'sd', es: 'Tarjeta microSD con espacio libre', de: 'microSD-Karte mit freiem Speicher' },
    { key: 'lens', es: 'Lente limpia, protector del gimbal retirado', de: 'Linse sauber, Gimbalschutz entfernt' },
    { key: 'firmware', es: 'Sin avisos de firmware ni de calibración', de: 'Keine Firmware- oder Kalibrierungswarnungen' },
  ] },
  { group: { es: 'Misión', de: 'Mission' }, items: [
    { key: 'mission', es: 'Misión cargada y revisada en DJI Fly (alturas, obstáculos)', de: 'Mission in DJI Fly geladen und geprüft (Höhen, Hindernisse)' },
    { key: 'camera', es: 'Cámara: modo foto, 12/48 MP y exposición según el perfil', de: 'Kamera: Fotomodus, 12/48 MP und Belichtung gemäss Profil' },
    { key: 'rth', es: 'Altura de retorno (RTH) por encima de los obstáculos', de: 'Rückkehrhöhe (RTH) über den Hindernissen' },
    { key: 'home', es: 'Punto de despegue despejado, GPS fijado y Home registrado', de: 'Startplatz frei, GPS-Fix und Home-Punkt gesetzt' },
    { key: 'gcp', es: 'Dianas GCP / distancia de control colocadas y medidas', de: 'Passpunkte / Kontrollstrecke ausgelegt und gemessen' },
    { key: 'emergency', es: 'Plan de emergencia: zona de aterrizaje alternativa', de: 'Notfallplan: alternativer Landeplatz' },
  ] },
]

export const PREFLIGHT_KEYS = PREFLIGHT.flatMap((g) => g.items.map((i) => i.key))

/** Totales de vuelo sumando el libro de vuelos de todos los proyectos. */
export function fleetTotals(projects) {
  let flights = 0
  let seconds = 0
  let distanceM = 0
  for (const p of projects) {
    for (const f of p.flights ?? []) {
      flights++
      seconds += f.durationS ?? 0
      distanceM += f.distanceM ?? 0
    }
  }
  return { flights, hours: seconds / 3600, distanceKM: distanceM / 1000 }
}

/** Avisos de mantenimiento sencillos y transparentes (umbrales orientativos). */
export function fleetWarnings(fleet, totals) {
  const out = []
  for (const b of fleet.batteries) {
    if ((b.cycles ?? 0) >= 200) out.push({ key: 'battery', label: b.label, cycles: b.cycles })
  }
  const lastProps = fleet.maintenance.filter((m) => m.type === 'props').map((m) => m.date).sort().pop()
  if (totals.hours >= 50 && !lastProps) out.push({ key: 'props' })
  return out
}
