import { useEffect, useMemo, useRef, useState } from 'react'
import MapView from './components/MapView.jsx'
import Manual from './components/Manual.jsx'
import GuidedTour from './components/GuidedTour.jsx'
import ProcessPanel from './components/ProcessPanel.jsx'
import Dsm3DView from './components/Dsm3DView.jsx'
import Swiss3DView from './components/Swiss3DView.jsx'
import GcpEditor from './components/GcpEditor.jsx'
import FacadeEditor from './components/FacadeEditor.jsx'
import InspectionEditor from './components/InspectionEditor.jsx'
import ProfileChart from './components/ProfileChart.jsx'
import RoofPanel from './components/RoofPanel.jsx'
import DroneCenter from './components/DroneCenter.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import Launcher from './components/Launcher.jsx'
import { buildContours, fitPlane, planeFromPitch } from './lib/surface.js'
import { buildTerrainSTL, downloadSTL, PRINT_SCALES } from './lib/stl.js'
import { saveRaster, loadRaster, deleteRaster } from './lib/rasterStore.js'
import { heightCheck } from './lib/accuracy.js'
import { downloadCADPackage } from './lib/cadpack.js'
import { loadProjects, saveProjects, newProject, sanitizeProject } from './lib/storage.js'
import { exportGeoJSON, exportPointsCSV, exportGCP, exportGPX, exportKML } from './lib/export.js'
import { openPrintableReport } from './lib/report.js'
import { fmtDistance, fmtArea, fmtVolume, lineLengthMeters, polygonMetrics } from './lib/measure.js'
import { computeVolume, computeVolumeDiff, computeCutFill } from './lib/raster.js'
import { planGrid, planOrbit, planFacadeScan, applyTerrainFollow, downloadMissionKMZ } from './lib/mission.js'
import { buildHouseDXF } from './lib/house3d.js'
import { clearanceAlongPath, pathBounds, safetyVerdict, MIN_CLEARANCE_M } from './lib/safety.js'
import { analyzeBitmap, analyzeTrack, flagBlurry } from './lib/quality.js'
import { parseFlightLog, fmtDuration, exportLogbookCSV } from './lib/logbook.js'
import { t, useLang, setLang, getLang } from './lib/i18n.js'
import { downloadDXF3D, downloadXYZ } from './lib/dxf3d.js'
import { fetchFlightConditions, sunPosition } from './lib/weather.js'
import { fetchNearestLive } from './lib/meteoswiss.js'
import { fetchSwissTerrainDSM } from './lib/terrain.js'
import {
  fetchSwissHeight, fetchSwissProfile, fetchSwissHeightGrid, fetchSolarRoof,
  fetchTerrainIntel, fetchBuildingInfo, fetchParcelAt, searchSwissLocations, wgs84ToLV95, lv95ToWGS84, fetchBuildingByEGID, isInSwitzerland, fetchOrthoYears, identifyEnvelope,
} from './lib/swiss.js'
import { openSitePlanPDF } from './lib/siteplan.js'
import { fetchBuildingFootprint, buildingHeights, lv95Sampler, expandBox } from './lib/cadastre.js'
import { fetchOerebExtract } from './lib/oereb.js'
import { parsePhotoMeta, extractXMP } from './lib/exif.js'
import { esc as escHTML } from './lib/html.js'
import { MINI4PRO } from './lib/mission.js'

const TOOLS = [
  { id: 'pan', label: '✋ Mover', hint: 'Navegar por el mapa' },
  { id: 'distance', label: '📏 Distancia', hint: 'Clic para trazar; doble clic para terminar' },
  { id: 'area', label: '⬛ Área', hint: 'Traza un polígono cerrado' },
  { id: 'volume', label: '⛰️ Volumen', hint: 'Requiere DSM cargado; traza el contorno del acopio' },
  { id: 'point', label: '📍 Punto GPS', hint: 'Clic para registrar coordenadas' },
  { id: 'autobuild', label: '🏡 Casa automática', hint: 'Toca una casa: medidas oficiales del catastro (lados, superficie, parcela) y alturas del LiDAR, sin medir ni volar' },
  { id: 'roof', label: '🏠 Faldón de cubierta', hint: 'Dibuja el contorno de un faldón: pendiente, orientación y superficie real (Dachaufmass)' },
  { id: 'plan', label: '🛫 Plan de vuelo', hint: 'Dibuja la zona a mapear; se genera la rejilla y la misión KMZ' },
  { id: 'orbit', label: '🏠 Órbita fachadas', hint: 'Toca el centro del edificio: 3 órbitas a distintas alturas para fachadas, ventanas y techo' },
  { id: 'facadefly', label: '🧱 Barrido de fachada', hint: 'Traza una línea a lo largo de la fachada (dos puntos): el dron la recorre en franjas, de frente y con solape' },
  { id: 'solar', label: '☀️ Techo solar', hint: 'Toca un techo: informe solar oficial (sonnendach.ch) al instante' },
  { id: 'intel', label: '🧠 Radiografía', hint: 'Toca cualquier punto: dossier oficial completo del sitio en un segundo' },
]

// Iconos de línea propios (24×24) para la barra lateral.
const I = (d) => <svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>
const WS_ICONS = {
  site: I(<><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.800 12 21 12 21z" /><circle cx="12" cy="9.500" r="2.500" /></>),
  fly: I(<><circle cx="5" cy="6" r="2.500" /><circle cx="19" cy="6" r="2.500" /><circle cx="5" cy="18" r="2.500" /><circle cx="19" cy="18" r="2.500" /><path d="M7 8l3 2.500M17 8l-3 2.500M7 16l3-2.500M17 16l-3-2.500" /><rect x="9.500" y="9.500" width="5" height="5" rx="1.200" /></>),
  process: I(<><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 12.500l9 5 9-5" /><path d="M3 17l9 5 9-5" /></>),
  measure: I(<><path d="M3 17L17 3l4 4L7 21l-4-4z" /><path d="M7 13l2 2M10 10l2 2M13 7l2 2" /></>),
  deliver: I(<><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>),
}
const LOGO = (
  <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round">
    <circle cx="8" cy="9" r="4" /><circle cx="24" cy="9" r="4" /><path d="M11 12l3 3M21 12l-3 3" />
    <rect x="12.500" y="14" width="7" height="6" rx="2" fill="#fff" stroke="none" /><path d="M16 20v3M12 26h8" />
  </svg>
)

// Espacios de trabajo: cada uno muestra solo lo que hace falta para esa fase.
const WORKSPACES = [
  { id: 'site', icon: '📍', label: 'Sitio', hint: 'Analizar el emplazamiento con datos oficiales', tools: ['pan', 'intel', 'solar'] },
  { id: 'fly', icon: '🛫', label: 'Vuelo', hint: 'Planificar, comprobar y registrar vuelos', tools: ['pan', 'plan', 'orbit', 'facadefly'] },
  { id: 'process', icon: '⚙️', label: 'Procesar', hint: 'Fotos → ortofoto y modelos; cargar datos', tools: ['pan'] },
  { id: 'measure', icon: '📐', label: 'Medir', hint: 'Distancias, superficies, volúmenes, cubiertas y análisis del terreno', tools: ['pan', 'autobuild', 'distance', 'area', 'volume', 'point', 'roof'] },
  { id: 'deliver', icon: '📄', label: 'Entregar', hint: 'Planos, informes, exportaciones y maquetas', tools: ['pan'] },
]
const wsOfTool = (toolId) => WORKSPACES.find((w) => w.id !== 'process' && w.id !== 'deliver' && w.tools.includes(toolId) && toolId !== 'pan')?.id ?? 'measure'

// Niveles y procesos del mapa de peligros (claves del servicio → texto).
const HAZARD_LABEL = {
  erheblich: 'peligro considerable (zona roja)', mittel: 'peligro medio (zona azul)', gering: 'peligro bajo (zona amarilla)',
  restgefaehrdung: 'peligro residual', nicht_gefaehrdet: 'sin peligro conocido',
}
const HAZARD_PROC = { wasser: 'agua / inundación', rutschung: 'deslizamiento', sturz: 'caída de rocas', lawine: 'aludes' }

// Textos de la comprobación de seguridad (clave → frase con parámetros).
const SAFETY_TEXT = {
  collision: 'La ruta CHOCA con un obstáculo: el dron pasa {m} m por debajo de su punto más alto ({n} zonas marcadas en rojo en el mapa). Sube la altura o cambia la zona.',
  lowClearance: 'Margen escaso: solo {m} m sobre el obstáculo más cercano ({n} zonas marcadas). Se recomiendan al menos 5 m.',
  clearanceOk: 'La ruta pasa con {m} m de margen mínimo sobre edificios y árboles.',
  rth: 'Altura de regreso a casa (RTH) recomendada: {m} m. Configúrala en DJI Fly antes de despegar.',
  noSurface: 'No se pudo comprobar la altura de los obstáculos (zona demasiado grande o sin conexión). Reduce la zona o revísalo a ojo.',
  water: 'Agua en la zona de vuelo: {names}. Sobre el agua los sensores inferiores fallan: no bajes de 3 m, despega y aterriza lejos de la orilla y no dejes que el regreso a casa cruce el agua con poca batería.',
  power: 'Líneas eléctricas de alta tensión en la zona ({n}). Los cables no se ven en el modelo ni los detecta bien el dron.',
  airObstacles: 'Obstáculos aeronáuticos registrados en la zona ({n}): grúas, antenas, cables o mástiles.',
  battery: 'El vuelo dura unos {min} min: demasiado para una batería con reserva. Divide la zona.',
  gusts: 'Rachas medidas ahora de {v} m/s en la estación más cercana: riesgo de deriva y de no poder volver contra el viento.',
  far: 'El punto más lejano está a {m} m del despegue: a esa distancia un dron tan pequeño se pierde de vista con facilidad.',
}

const BASE_MODES = [
  { id: 'min', label: 'Cota mínima' },
  { id: 'mean', label: 'Cota media' },
  { id: 'perimeter', label: 'Perímetro (interpolado)' },
  { id: 'swiss', label: '🇨🇭 Terreno oficial swissALTI3D' },
  { id: 'prev', label: '⏮️ Vuelo anterior (diferencia)' },
  { id: 'design', label: '🎯 Cota de diseño (desmonte/terraplén)' },
]

export default function App() {
  const lang = useLang() // re-renderiza toda la app al cambiar de idioma
  const [projects, setProjects] = useState(() => loadProjects())
  const [currentId, setCurrentId] = useState(() => loadProjects()[0]?.id ?? null)
  const [tool, setTool] = useState('pan')
  const [baseMode, setBaseMode] = useState('min')
  const [status, setStatus] = useState(null)
  const [tab, setTab] = useState('measure') // espacio de trabajo activo (WORKSPACES)
  const [showCenter, setShowCenter] = useState(false) // Centro DJI Mini 4 Pro
  const [showHome, setShowHome] = useState(() => !localStorage.getItem('workpulse.home.hide')) // pantalla de inicio por tareas
  const [showPalette, setShowPalette] = useState(false) // paleta de comandos (Ctrl+K)
  const [contours, setContours] = useState(null) // curvas de nivel calculadas
  const [slopeOn, setSlopeOn] = useState(false)
  const [stlOpts, setStlOpts] = useState({ scale: 0, zExag: 1 })
  const [orthoYears, setOrthoYears] = useState(null) // años con ortofoto real en el centro del mapa
  const [orthoYear, setOrthoYear] = useState(null)
  const [zCheck, setZCheck] = useState(null) // control de exactitud en cota
  const [swipe, setSwipe] = useState(0.5) // cortina antes/después (fracción de la vista)
  const [dsmInfo, setDsmInfo] = useState(null) // modelo cargado en este proyecto
  const [missionFormat, setMissionFormat] = useState(() => localStorage.getItem('workpulse.missionFormat') || 'fly-straight')
  const [theme, setTheme] = useState(() => localStorage.getItem('workpulse.theme') || 'light')
  const [show3D, setShow3D] = useState(false)
  const [shadowHour, setShadowHour] = useState(null) // hora del análisis de sombras
  const [swiss3D, setSwiss3D] = useState(null) // centro [lng,lat] del visor Suiza 3D
  const [showGcpEditor, setShowGcpEditor] = useState(false)
  const [facadeEditing, setFacadeEditing] = useState(null) // null | 'new' | facade obj
  const [inspectionEditing, setInspectionEditing] = useState(null) // null | 'new' | inspection obj
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [plan, setPlan] = useState(null) // { ring, params, result }
  const [orbit, setOrbit] = useState(null) // { center, params, result }
  const [fscan, setFscan] = useState(null) // barrido de fachada { a, b, params, result }
  const [safety, setSafety] = useState(null) // comprobación de seguridad de la ruta
  const [safetyBusy, setSafetyBusy] = useState(false)
  const [qa, setQa] = useState(null) // control de calidad del vuelo
  const [weather, setWeather] = useState(null) // condiciones de vuelo
  const [weatherBusy, setWeatherBusy] = useState(false)
  const [intel, setIntel] = useState(null) // radiografía del terreno
  const [metaDump, setMetaDump] = useState(null) // metadatos en bruto de una foto (diagnóstico)
  const [autoB, setAutoB] = useState(null) // casa automática (huella oficial + alturas)
  const [showManual, setShowManual] = useState(false)
  const [showTour, setShowTour] = useState(false)


  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('workpulse.theme', theme)
  }, [theme])

  // Aviso cuando el navegador ha descargado una versión nueva de la app.
  useEffect(() => {
    const onUpdate = () => setStatus(t('🆕 Hay una versión nueva de Workpulse Drohne: recarga la página para usarla.'))
    window.addEventListener('workpulse-update', onUpdate)
    return () => window.removeEventListener('workpulse-update', onUpdate)
  }, [])

  // Ctrl/⌘+K abre la paleta de comandos desde cualquier sitio.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setShowPalette((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const activeWs = WORKSPACES.find((w) => w.id === tab) ?? WORKSPACES[3]

  // 🏠 Pantalla de inicio: cada tarea abre su espacio de trabajo y herramienta.
  function pickTask(id) {
    setShowHome(false)
    const tools = { autobuild: 'autobuild', intel: 'intel', plan: 'plan', orbit: 'orbit', distance: 'distance', roof: 'roof', volume: 'volume' }
    if (tools[id]) return activateTool(tools[id])
    if (id === 'control') {
      if (autoB) return planAutoBuilding()
      activateTool('plan')
      return setStatus(t('Aún no hay ninguna casa medida: mídela primero (paso 1) o dibuja tú la zona a volar.'))
    }
    if (id === 'weather') { goWorkspace('site'); checkWeather() }
    else if (id === 'years') { goWorkspace('site'); loadOrthoYears() }
    else if (id === 'surface') { goWorkspace('measure'); loadOfficialTerrain('dsm', 'surface') }
    else if (id === 'center') { goWorkspace('fly'); setShowCenter(true) }
    else if (id === 'qa') { goWorkspace('fly'); setStatus(t('📷 Pulsa «Verificar cobertura del vuelo» y elige las fotos originales del dron.')) }
    else if (id === 'process') goWorkspace('process')
    else if (id === 'facade') { goWorkspace('deliver'); setFacadeEditing('new') }
    else if (id === 'inspection') { goWorkspace('deliver'); setInspectionEditing('new') }
    else if (id === 'deliver') goWorkspace('deliver')
    else if (id === 'stl') { goWorkspace('deliver'); setStatus(t('🖨️ Carga un modelo (⚙️ Procesar) y pulsa «Descargar maqueta STL».')) }
  }

  // Paso 1 de la pantalla de inicio: de la dirección a las medidas, sin más clics.
  async function measureAddress(text) {
    setShowHome(false)
    goWorkspace('measure')
    setStatus(t('Buscando la dirección…'))
    let hit = null
    try { hit = (await searchSwissLocations(text))[0] } catch { /* se avisa abajo */ }
    if (!hit) return setStatus(t('⚠️ No encuentro esa dirección en Suiza. Escríbela con calle, número y localidad.'))
    mapRef.current?.flyTo(hit.lat, hit.lng, 20)
    await handleAutoBuilding([hit.lng, hit.lat])
  }

  const wsTools = TOOLS.filter((tl) => WORKSPACES.find((w) => w.id === tab)?.tools.includes(tl.id))

  function goWorkspace(id) {
    setTab(id)
    setSidebarOpen(true)
    // Una herramienta que no pertenece al nuevo espacio se suelta.
    if (!WORKSPACES.find((w) => w.id === id)?.tools.includes(tool)) setTool('pan')
  }

  function activateTool(id) {
    setTab(wsOfTool(id))
    setSidebarOpen(true)
    setTool(id)
    setStatus(`▶️ ${t('Herramienta activada.')} ${t(TOOLS.find((x) => x.id === id)?.hint ?? '')}`)
  }

  // 🕰️ Ortofotos históricas (SWISSIMAGE «viaje en el tiempo»).
  async function loadOrthoYears() {
    const c = mapRef.current?.getCenter()
    if (!c) return
    setStatus(t('🕰️ Buscando vuelos históricos…'))
    const years = await fetchOrthoYears(c.lng, c.lat)
    setOrthoYears(years)
    setStatus(years.length ? `🕰️ ${years.length} ${t('vuelos históricos en este punto')} (${years[0].year}–${years[years.length - 1].year})` : t('⚠️ Sin ortofotos históricas aquí (¿fuera de Suiza o sin conexión?).'))
  }
  function pickOrthoYear(year) {
    setOrthoYear(year)
    mapRef.current?.setOrthoYear(year)
    mapRef.current?.setSwipe(year != null ? swipe : null)
    if (year != null) setStatus(`🕰️ ${t('Ortofoto de')} ${year} — © swisstopo`)
  }

  // 〰️ Curvas de nivel del DSM cargado (se incluyen después en el DXF 3D).
  function toggleContours() {
    if (contours) {
      setContours(null)
      mapRef.current?.showContours(null)
      return
    }
    const dsm = mapRef.current?.getDSM()
    if (!dsm) return setStatus(t('⚠️ Carga primero un DSM (vuelo procesado o terreno oficial) para este análisis.'))
    const res = buildContours(dsm)
    if (!res) return setStatus(t('⚠️ El DSM es plano o su proyección no está soportada.'))
    setContours(res)
    mapRef.current?.showContours(res)
    setStatus(`〰️ ${res.contours.length} ${t('curvas')} · ${t('Equidistancia')} ${res.interval} m`)
  }

  function toggleSlope() {
    if (slopeOn) {
      setSlopeOn(false)
      mapRef.current?.showSlope(null)
      return
    }
    const dsm = mapRef.current?.getDSM()
    if (!dsm) return setStatus(t('⚠️ Carga primero un DSM (vuelo procesado o terreno oficial) para este análisis.'))
    const res = mapRef.current?.showSlope(dsm)
    if (!res) return setStatus(t('⚠️ El DSM es plano o su proyección no está soportada.'))
    setSlopeOn(true)
    setStatus(`📐 ${t('Pendiente media')} ${res.meanSlopeDeg.toFixed(1)}° · ${t('máx')} ${res.maxSlopeDeg.toFixed(0)}° · ${(res.flatFrac * 100).toFixed(0)} % ${t('llano (< 3°)')} — ${t('verde llano, rojo escarpado')}`)
  }

  // 🖨️ Maqueta STL del DSM cargado.
  function printModel() {
    const dsm = mapRef.current?.getDSM()
    if (!dsm) return setStatus(t('⚠️ Carga primero un DSM (vuelo procesado o terreno oficial) para este análisis.'))
    const res = buildTerrainSTL(dsm, { scale: stlOpts.scale || undefined, zExag: stlOpts.zExag })
    if (!res) return setStatus(t('⚠️ El DSM es plano o su proyección no está soportada.'))
    downloadSTL(current.name, res)
    const s = res.sizeMM
    setStatus(
      `🖨️ STL 1:${res.scale} · ${s.x.toFixed(0)}×${s.y.toFixed(0)}×${s.z.toFixed(0)} mm · ${res.triangles.toLocaleString('de-CH')} ${t('triángulos')} · ~${res.volumeCM3.toFixed(0)} cm³` +
      (Math.max(s.x, s.y) > 256 ? ` · ⚠️ ${t('no cabe en una cama de 256 mm: elige una escala mayor o divide la zona')}` : '') +
      (res.filledNoData ? ` · ${res.filledNoData} ${t('celdas sin dato rellenadas')}` : '')
    )
  }

  // 🏠 Nuevo faldón de cubierta: plano ajustado al DSM o pendiente a mano.
  function handleRoof(ring) {
    const dsm = mapRef.current?.getDSM()
    // swissALTI3D es TERRENO (sin edificios): no sirve para medir tejados.
    const usable = dsm && (!dsm.official || dsm.surface)
    let fit = usable ? fitPlane(dsm, ring) : null
    let note = null
    if (!fit) {
      const pitchStr = prompt(
        (dsm && !usable ? t('El terreno oficial no contiene edificios.') + ' ' : '') +
        t('Pendiente del faldón en grados (0 = cubierta plana):'), '0')
      if (pitchStr === null) return
      const pitch = Math.min(80, Math.max(0, parseFloat(pitchStr.replace(',', '.')) || 0))
      let aspect = 180
      if (pitch >= 5) {
        const a = prompt(t('¿Hacia dónde cae el agua? (° desde el norte: 0 N, 90 E, 180 S, 270 O)'), '180')
        if (a === null) return
        aspect = ((parseFloat(a) || 0) % 360 + 360) % 360
      }
      fit = planeFromPitch(ring, pitch, aspect)
    } else if (fit.rmsM > 0.15) {
      note = `⚠️ ${t('La zona no es un plano')} (${t('Residuo del ajuste')} ${(fit.rmsM * 100).toFixed(0)} cm): ${t('divídela en faldones')}.`
    }
    const facet = {
      id: crypto.randomUUID(), ring, source: fit.source, slopeDeg: fit.slopeDeg, slopePct: fit.slopePct,
      aspectDeg: fit.aspectDeg, planAreaM2: fit.planAreaM2, trueAreaM2: fit.trueAreaM2, rmsM: fit.rmsM,
      a: fit.a, b: fit.b, vertices: fit.vertices.map((v) => ({ lng: v.lng, lat: v.lat, x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) })),
    }
    updateCurrent((p) => {
      const roof = p.roof ?? { facets: [], wastePct: 10, prices: {}, counts: {} }
      p.roof = { ...roof, facets: [...roof.facets, facet] }
      return p
    })
    setStatus(note ?? `🏠 ${t('Faldón')}: ${fit.slopeDeg.toFixed(1)}° · ${fit.trueAreaM2.toFixed(1)} m² ${t('reales')} (${fit.planAreaM2.toFixed(1)} m² ${t('en planta')})`)
  }

  // "Probar ahora" del manual: cierra y deja la herramienta real activada.
  function onManualAction(action) {
    setShowManual(false)
    if (action.tool) {
      setTab(wsOfTool(action.tool))
      setTool(action.tool)
      setStatus(`▶️ Herramienta activada. ${TOOLS.find((t) => t.id === action.tool)?.hint ?? ''}`)
    } else if (action.tab) {
      setTab(action.tab)
      setSidebarOpen(true)
    } else if (action.weather) {
      setTab('site')
      checkWeather()
    } else if (action.center) {
      setTab('fly')
      setShowCenter(true)
    } else if (action.gcp) {
      setShowGcpEditor(true)
    } else if (action.facade) {
      setTab('deliver')
      setFacadeEditing('new')
    } else if (action.inspection) {
      setTab('deliver')
      setInspectionEditing('new')
    } else if (action.href) {
      window.open(action.href, '_blank')
    }
  }

  async function checkWeather() {
    const c = mapRef.current?.getCenter()
    if (!c) return
    setWeatherBusy(true)
    setWeather(null)
    try {
      // Pronóstico (Open-Meteo) + medición real de la estación SwissMetNet
      // más cercana, en paralelo. La estación puede fallar sin romper nada.
      const [forecast, live] = await Promise.all([
        fetchFlightConditions(c.lat, c.lng),
        fetchNearestLive(c.lng, c.lat).catch(() => null),
      ])
      setWeather({ ...forecast, live })
    } catch (err) {
      setStatus(`No se pudo consultar la meteo: ${err.message}`)
    } finally {
      setWeatherBusy(false)
    }
  }

  // 🏔️ Terreno oficial swissALTI3D de la vista actual, como DSM medible
  // ('dsm') o como base de comparación contra el vuelo ('prev').
  async function loadOfficialTerrain(target, kind = 'terrain') {
    const b = mapRef.current?.getBounds()
    if (!b) return
    try {
      const g = await fetchSwissTerrainDSM(b, setStatus, kind)
      if (kind === 'surface') {
        mapRef.current.setDSMObject(g)
        setStatus(`🏘️ ${t('Modelo de superficie oficial cargado')} (swissSURFACE3D ${g.year}, 0.5 m/px, ${g.width}×${g.height}). ${t('Incluye edificios y árboles: ya puedes medir tejados 🏠, alturas, sombras y hacer la maqueta — sin volar.')}`)
        return
      }
      if (target === 'prev') {
        mapRef.current.setDSMPrevObject(g)
        setStatus(
          `🏔️ Terreno oficial cargado como base (${g.tileCount} teja(s), 2 m/px). ` +
          'Usa el modo de volumen "Vuelo anterior" o el 🔥 mapa de calor para ver qué cambió respecto al terreno oficial.'
        )
      } else {
        mapRef.current.setDSMObject(g)
        setStatus(
          `🏔️ Terreno oficial cargado (${g.tileCount} teja(s), 2 m/px, ${g.width}×${g.height} celdas). ` +
          'Ya puedes medir volúmenes y abrir la vista 3D — sin necesidad de vuelo.'
        )
      }
    } catch (err) {
      setStatus(`⚠️ ${err.message}`)
    }
  }

  // ☀️ Proyecta las sombras del DSM a la hora local elegida (fecha de hoy).
  function updateShadow(hour) {
    const dsm = mapRef.current?.getDSM()
    if (!dsm) { setStatus(t('⚠️ Carga primero un DSM para ver las sombras.')); return }
    const c = mapRef.current?.getCenter()
    if (!c) return
    setShadowHour(hour)
    // Hora local (aprox. UTC+1/+2 en Suiza) → Date en UTC restando el offset local.
    const d = new Date()
    d.setHours(hour, 0, 0, 0)
    const { elevation, azimuth } = sunPosition(c.lat, c.lng, d)
    const res = mapRef.current?.showShadow(dsm, elevation, azimuth)
    if (res) {
      setStatus(res.sunUp
        ? `☀️ ${hour}:00 · ${t('sol a')} ${elevation.toFixed(0)}° · ${(res.shadowFrac * 100).toFixed(0)}% ${t('en sombra')}`
        : `🌙 ${hour}:00 · ${t('el sol está bajo el horizonte')}`)
    }
  }
  function clearShadow() {
    setShadowHour(null)
    mapRef.current?.showShadow(null, null)
  }

  // 📒 Importa un CSV de vuelo, dibuja la traza y registra el vuelo.
  async function onFlightLog(e) {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const parsed = parseFlightLog(await f.text())
      if (!parsed) {
        setStatus(t('⚠️ No se reconoció el CSV. Necesita columnas de latitud, longitud (y tiempo/altura).'))
        e.target.value = ''
        return
      }
      mapRef.current?.showFlightTrack(parsed.points)
      const s = parsed.stats
      updateCurrent((p) => {
        p.flights = [...(p.flights ?? []), {
          id: crypto.randomUUID(),
          name: f.name.replace(/\.csv$/i, ''),
          date: new Date().toISOString().slice(0, 10),
          durationS: s.durationS, maxAltM: s.maxAltM, distanceM: s.distanceM, maxHomeDistM: s.maxHomeDistM,
        }]
        return p
      })
      setStatus(`📒 ${t('Vuelo registrado')}: ${fmtDuration(s.durationS)} min · ${t('máx')} ${s.maxAltM?.toFixed(0) ?? '?'} m · ${(s.distanceM / 1000).toFixed(2)} km · ${t('máx despegue')} ${s.maxHomeDistM.toFixed(0)} m`)
    } catch (err) {
      setStatus(`⚠️ ${err.message}`)
    }
    e.target.value = ''
  }
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const mapRef = useRef(null)
  const searchTimer = useRef(null)
  const planReqRef = useRef(null) // última petición de terrain-follow en curso

  // Buscador de direcciones/lugares suizos (geo.admin.ch), con debounce.
  function onQueryChange(text) {
    setQuery(text)
    clearTimeout(searchTimer.current)
    if (!text.trim()) return setResults([])
    searchTimer.current = setTimeout(async () => {
      setResults(await searchSwissLocations(text))
    }, 300)
  }

  function goToResult(r) {
    setResults([])
    setQuery(r.label)
    mapRef.current?.flyTo(r.lat, r.lng)
    if (window.innerWidth < 768) setSidebarOpen(false)
  }

  const isDrawingTool = ['distance', 'area', 'volume', 'plan', 'roof', 'facadefly'].includes(tool)

  // Atajos de teclado durante el dibujo: Esc reinicia, Retroceso deshace punto,
  // Enter termina.
  useEffect(() => {
    if (!isDrawingTool) return
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'Escape') mapRef.current?.cancelDraw(tool)
      else if (e.key === 'Backspace') {
        e.preventDefault()
        mapRef.current?.undoVertex()
      } else if (e.key === 'Enter') mapRef.current?.finishDraw()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tool, isDrawingTool])

  // Garantiza que exista al menos un proyecto.
  useEffect(() => {
    if (projects.length === 0) {
      const p = newProject('Vuelo Berna')
      setProjects([p])
      setCurrentId(p.id)
    }
  }, [])

  useEffect(() => {
    const res = saveProjects(projects)
    if (!res.ok) setStatus(t('⚠️ No se pudo guardar: el almacenamiento del navegador está lleno. Exporta una 💾 Copia del proyecto y borra inspecciones o proyectos antiguos.'))
  }, [projects])

  const current = useMemo(
    () => projects.find((p) => p.id === currentId) ?? projects[0],
    [projects, currentId]
  )

  // El mapa refleja siempre el estado guardado del proyecto (recargas,
  // cambios de proyecto, borrados).
  useEffect(() => {
    if (current) mapRef.current?.syncProject(current)
  }, [current])

  // 💾 El modelo cargado se guarda por proyecto (IndexedDB) y se recupera al
  // volver a abrir la app o cambiar de proyecto.
  const currentIdRef = useRef(null)
  useEffect(() => {
    if (!current) return
    currentIdRef.current = current.id
    setZCheck(null)
    let cancelled = false
    loadRaster(current.id).then((g) => {
      if (cancelled || currentIdRef.current !== current.id) return
      if (g) {
        mapRef.current?.setDSMObject(g, { silent: true })
        setDsmInfo(describeDSM(g))
        setStatus(`💾 ${t('Modelo recuperado de la última sesión')}: ${describeDSM(g)}`)
      } else {
        mapRef.current?.setDSMObject(null, { silent: true })
        setDsmInfo(null)
      }
    })
    return () => { cancelled = true }
  }, [current?.id])

  function describeDSM(g) {
    const kind = g.surface ? t('superficie oficial') : g.official ? t('terreno oficial') : t('modelo propio')
    return `${kind} · ${g.width}×${g.height} · ${g.pixelWidth < 0.01 ? (g.pixelWidth * 111000).toFixed(2) : g.pixelWidth} m/px`
  }

  async function onDSMChange(g) {
    const id = currentIdRef.current
    if (!id || !g) return
    setDsmInfo(describeDSM(g))
    setZCheck(null)
    const ok = await saveRaster(id, g)
    if (!ok) setStatus(t('⚠️ El modelo está cargado, pero no se pudo guardar en este navegador: habrá que cargarlo de nuevo tras recargar.'))
  }

  function forgetDSM() {
    deleteRaster(current.id)
    mapRef.current?.setDSMObject(null, { silent: true })
    setDsmInfo(null)
    setZCheck(null)
    setStatus(t('Modelo quitado de este proyecto.'))
  }

  // 🎯 Control de cotas: puntos de cota conocida frente al modelo cargado.
  function runHeightCheck() {
    const dsm = mapRef.current?.getDSM()
    if (!dsm) return setStatus(t('⚠️ Carga primero un DSM (vuelo procesado o terreno oficial) para este análisis.'))
    const pts = [
      ...current.gcps.map((g) => ({ name: g.name, lng: g.lng, lat: g.lat, elev: Number(g.elev) })),
      ...current.points.map((p) => ({ name: p.label, lng: p.lng, lat: p.lat, elev: p.elev })),
    ]
    const res = heightCheck(dsm, pts)
    setZCheck(res)
    if (!res) setStatus(t('⚠️ No hay puntos con cota conocida dentro del modelo. Añade puntos de control (GCP) o puntos GPS con elevación.'))
    else setStatus(`🎯 RMSE ${t('en cota')}: ${(res.rmseM * 100).toFixed(1)} cm · ${t('sesgo')} ${(res.meanM * 100).toFixed(1)} cm · n = ${res.n}`)
  }

  // 📦 Paquete CAD para Archicad / Vectorworks.
  function exportCADPackage() {
    const dsm = mapRef.current?.getDSM()
    const measurements = current.measurements.map((m) => ({
      coords: m.coords, closed: m.type !== 'distance',
      label: m.type === 'distance' ? fmtDistance(m.result?.lengthM) : m.type === 'area' ? fmtArea(m.result?.areaM2) : fmtVolume(m.result?.volumeM3 ?? m.result?.fillM3),
    }))
    const points = current.points.map((p) => ({ lng: p.lng, lat: p.lat, elev: p.elev, label: p.label }))
    if (!dsm && !measurements.length && !points.length) return setStatus(t('⚠️ No hay nada que exportar: mide algo o carga un modelo primero.'))
    const res = downloadCADPackage({ name: current.name, dsm, measurements, points, gcps: current.gcps, contours: contours?.contours })
    setStatus(`📦 ${t('Paquete CAD descargado')}: ${res.files.join(', ')}`)
  }

  function updateCurrent(mutator) {
    setProjects((prev) =>
      prev.map((p) => (p.id === current.id ? mutator({ ...p }) : p))
    )
  }

  function addMeasurement(type, coords, result) {
    updateCurrent((p) => {
      p.measurements = [...p.measurements, { id: crypto.randomUUID(), type, coords, result }]
      return p
    })
  }

  // --- Flujo de dibujo: el mapa entrega la geometría cruda y aquí se procesa ---
  async function handleDraw({ tool: drawTool, coords }) {
    if (drawTool === 'distance') {
      let result = { lengthM: lineLengthMeters(coords) }
      // Dentro de Suiza, se enriquece con el desnivel oficial (swissALTI3D).
      if (coords.every(([lng, lat]) => isInSwitzerland(lng, lat))) {
        setStatus('Consultando perfil de elevación oficial…')
        const profile = await fetchSwissProfile(coords)
        if (profile?.length) {
          let gain = 0, loss = 0
          for (let i = 1; i < profile.length; i++) {
            const dz = (profile[i].alt ?? 0) - (profile[i - 1].alt ?? 0)
            if (dz > 0) gain += dz
            else loss -= dz
          }
          // Perfil decimado (~60 puntos) para el mini-gráfico, sin inflar
          // el almacenamiento local.
          const step = Math.max(1, Math.floor(profile.length / 60))
          const decimated = profile.filter((_, i) => i % step === 0 || i === profile.length - 1)
          result = { ...result, elevGainM: gain, elevLossM: loss, profile: decimated }
        }
        setStatus(null)
      }
      addMeasurement('distance', coords, result)
    } else if (drawTool === 'area') {
      addMeasurement('area', coords, polygonMetrics(coords))
    } else if (drawTool === 'volume') {
      await handleVolume(coords)
    } else if (drawTool === 'point') {
      await handlePoint(coords)
    } else if (drawTool === 'roof') {
      handleRoof(coords)
    } else if (drawTool === 'facadefly') {
      if (coords.length >= 2) updateFscan(coords[0], coords[coords.length - 1], fscan?.params)
    } else if (drawTool === 'plan') {
      updatePlan(coords, plan?.params)
    } else if (drawTool === 'orbit') {
      updateOrbit(coords, orbit?.params)
    } else if (drawTool === 'solar') {
      await handleSolar(coords)
    } else if (drawTool === 'intel') {
      await handleIntel(coords)
    } else if (drawTool === 'autobuild') {
      await handleAutoBuilding(coords)
    }
  }

  // 🧠 Radiografía del terreno: todas las fuentes oficiales + meteo, a la vez.
  async function handleIntel([lng, lat]) {
    setStatus('🧠 Cruzando todas las fuentes oficiales…')
    try {
      const [terrain, wx, live, oereb] = await Promise.all([
        fetchTerrainIntel(lng, lat),
        fetchFlightConditions(lat, lng).catch(() => null),
        fetchNearestLive(lng, lat).catch(() => null),
        fetchOerebExtract(lng, lat).catch(() => null),
      ])
      setIntel({ ...terrain, weather: wx, live, oereb })
      setStatus(null)
    } catch (err) {
      setStatus(`No se pudo completar la radiografía: ${err.message}`)
    }
  }

  function printIntel() {
    if (!intel) return
    const esc = (s) => escHTML(s ?? '—')
    const w = intel.weather
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Radiografía del terreno</title>
<style>body{font-family:system-ui,sans-serif;color:#111;margin:32px;max-width:640px}h1{font-size:20px;margin:0 0 4px}
.sub{color:#666;font-size:12px;margin-bottom:18px}h2{font-size:14px;border-bottom:1px solid #ccc;padding-bottom:3px;margin-top:18px}
p{font-size:13px;margin:6px 0}.warn{color:#b45309}.no{color:#b91c1c}footer{margin-top:28px;color:#999;font-size:10px}</style></head><body>
<h1>🧠 Radiografía del terreno — Workpulse Drohne</h1>
<div class="sub">Generado: ${new Date().toLocaleString('es-CH')} · WGS84 ${intel.lat.toFixed(6)}, ${intel.lng.toFixed(6)} · LV95 ${intel.e.toFixed(1)} / ${intel.n.toFixed(1)}</div>
<h2>Terreno</h2><p>Elevación oficial (swissALTI3D): <b>${intel.heightM != null ? intel.heightM.toFixed(1) + ' m s.n.m.' : '—'}</b></p>
<h2>Drones (BAZL)</h2>${intel.droneZones.length
      ? intel.droneZones.map((z) => `<p class="no">🚫 <b>${esc(z.name)}</b>${z.restriction ? ' — ' + esc(z.restriction) : ''}</p>`).join('')
      : '<p>✅ Sin zonas de restricción registradas en este punto.</p>'}
<h2>Fauna (BAFU)</h2>${intel.wildZones?.length
      ? intel.wildZones.map((z) => `<p class="warn">🦌 <b>${esc(z.name)}</b>${z.period ? ' — período de protección: ' + esc(z.period) : ''}${z.binding ? ' (legalmente vinculante)' : ''}</p>`).join('')
      : '<p>✅ Fuera de zonas de tranquilidad para la fauna.</p>'}
<h2>Paisaje protegido (BLN)</h2><p>${intel.bln
      ? `🏞️ <b>${esc(intel.bln.name)}</b>${intel.bln.objNr ? ` (objeto n.º ${intel.bln.objNr})` : ''} — paisaje de importancia nacional: vuela con especial consideración.`
      : 'Fuera del inventario federal de paisajes (BLN).'}</p>
<h2>Edificio (registro federal GWR)</h2><p>${intel.building
      ? `🏘️ <b>${esc(intel.building.address)}</b> · ${esc(intel.building.municipality)}${intel.building.yearBuilt ? ` · construido ${intel.building.yearBuilt}` : ''}${intel.building.parcel ? ` · parcela n.º ${esc(intel.building.parcel)}` : ''}${intel.building.areaM2 ? ` · superficie de planta ${intel.building.areaM2} m²` : ''}${intel.building.floors ? ` · ${intel.building.floors} plantas` : ''}${intel.building.egid ? ` · EGID ${esc(intel.building.egid)}` : ''}`
      : 'Sin edificio registrado en este punto.'}</p>
<h2>Ordenación del territorio (ARE)</h2><p>${intel.bauzone
      ? `Zona de construcción: <b>${esc(intel.bauzone.tipo)}</b> · ${esc(intel.bauzone.municipio)} (${esc(intel.bauzone.canton)})`
      : 'Fuera de zona de construcción registrada.'}</p>
<h2>Restricciones legales de la parcela (ÖREB)</h2>${intel.oereb?.available && intel.oereb.restrictions.length
      ? `<p>Parcela n.º ${esc(intel.oereb.parcel)} · EGRID ${esc(intel.oereb.egrid)}</p>` +
        intel.oereb.restrictions.map((r) => `<p>⚖️ <b>${esc(r.themeLabel.es)}</b>${r.text ? ' — ' + esc(r.text) : ''}</p>`).join('')
      : intel.oereb
        ? `<p>Extracto no disponible aquí (cantón ${esc(intel.oereb.canton) || '—'}). Consulta el catastro ÖREB cantonal.</p>`
        : '<p>Sin datos ÖREB en este punto.</p>'}
<h2>Peligros naturales (mapa cantonal, geodienste.ch)</h2><p>${intel.hazard
      ? `Nivel sinóptico en el punto: <b>${esc(HAZARD_LABEL[intel.hazard.level])}</b>${Object.entries(intel.hazard.processes).filter(([, v]) => v).map(([k]) => ` · ${esc(HAZARD_PROC[k])}`).join('')}${intel.hazard.complete && intel.hazard.complete !== 'vollstaendig' ? ' (evaluación incompleta)' : ''}.`
      : 'Sin dato en este punto (el cantón no lo publica por este servicio o está fuera del perímetro evaluado). Consulta el geoportal cantonal.'}</p>
<h2>Suelo y riesgos (BAFU, BAG, swisstopo)</h2><p>${intel.geology?.litho || intel.geology?.description ? `Geología: ${esc(intel.geology.litho ?? intel.geology.description)}. ` : ''}${intel.soilClass ? `Clase de terreno de cimentación sísmica (SIA 261): <b>${esc(intel.soilClass)}</b>. ` : ''}${intel.radonPct != null ? `Probabilidad de superar el valor de referencia de radón: <b>${esc(intel.radonPct)} %</b>.` : ''}${!intel.geology && !intel.soilClass && intel.radonPct == null ? 'Sin datos.' : ''}</p>
<h2>Patrimonio (BAK, BABS)</h2><p>${intel.isos ? `Sitio ISOS a menos de 500 m: <b>${esc(intel.isos.name)}</b> (n.º ${esc(intel.isos.nr)}). ` : ''}${intel.heritage?.length ? `Bienes culturales (KGS) junto al punto: ${intel.heritage.map((h) => `${esc(h.name)}${h.category ? ` [${esc(h.category)}]` : ''}`).join(', ')}.` : ''}${!intel.isos && !intel.heritage?.length ? 'Sin sitios ISOS ni bienes culturales KGS registrados junto al punto.' : ''}</p>
<h2>Solar (BFE)</h2><p>${intel.solar
      ? `Techo: aptitud <b>${esc(intel.solar.klasseText)}</b> · ${intel.solar.areaM2?.toFixed(0)} m² · ${Math.round(intel.solar.yearlyKWh ?? 0).toLocaleString('es-CH')} kWh/año estimados`
      : 'Sin techo en el catastro solar en este punto.'}</p>
<h2>Meteo ahora</h2><p>${w
      ? `${w.verdict.level === 'ok' ? '✅' : w.verdict.level === 'warn' ? '⚠️' : '❌'} viento ${w.windMS.toFixed(1)} m/s · rachas ${w.gustMS.toFixed(1)} · ${w.tempC.toFixed(0)} °C · sol ${w.sunElev.toFixed(0)}°${w.windows.length ? ` · mejores horas: ${w.windows.join(', ')}` : ''}`
      : 'No disponible.'}</p>${intel.live
      ? `<p>📡 Medido por la estación <b>${esc(intel.live.station.name)}</b> (${intel.live.distanceKM.toFixed(0)} km, hace ${intel.live.data.ageMin ?? '?'} min): viento ${intel.live.data.windMS.toFixed(1)} m/s${intel.live.data.gustMS != null ? ` · rachas ${intel.live.data.gustMS.toFixed(1)} m/s` : ''}${intel.live.data.tempC != null ? ` · ${intel.live.data.tempC.toFixed(1)} °C` : ''}</p>`
      : ''}
<footer>Fuentes oficiales: swisstopo (swissALTI3D, GeoCover), BAZL/OFAC, ARE, BFE/sonnendach.ch, BAFU/OFEV (fauna, BLN, terreno sísmico), BAG (radón), BAK (ISOS), BABS (KGS), catastro ÖREB cantonal, MeteoSuiza (SwissMetNet), Open-Meteo. Consultado: ${new Date().toLocaleString('es-CH')}. Documento orientativo: no sustituye una comprobación urbanística o jurídica ni una autorización de vuelo.</footer>
<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`
    const win = window.open('', '_blank')
    if (win) {
      win.document.write(html)
      win.document.close()
    }
  }

  // 🏡 Casa automática: huella de la medición oficial + alturas del LiDAR oficial.
  async function handleAutoBuilding([lng, lat]) {
    if (!isInSwitzerland(lng, lat)) return setStatus(t('⚠️ La medición oficial solo cubre Suiza.'))
    setStatus(t('Consultando la medición oficial (geodienste.ch)…'))
    let fp
    try {
      fp = await fetchBuildingFootprint(lng, lat)
    } catch (err) {
      return setStatus(`⚠️ ${t('La medición oficial no está disponible aquí ahora mismo (depende del cantón).')} ${err.message}`)
    }
    if (!fp) return setStatus(t('⚠️ Ahí no hay ningún edificio en la medición oficial. Toca encima de la casa.'))
    setIntel(null)
    mapRef.current?.drawBuilding(fp.ring)
    const base = { ...fp, info: null, heights: null, heightsState: 'loading', year: null }
    setAutoB(base)
    setStatus(null)
    fetchBuildingByEGID(fp.egid).then((info) => setAutoB((b) => (b?.ringLV95 === fp.ringLV95 ? { ...b, info } : b))).catch(() => {})
    try {
      const lngs = fp.ring.map((p) => p[0]), lats = fp.ring.map((p) => p[1])
      const pad = 0.00008
      const b = { west: Math.min(...lngs) - pad, east: Math.max(...lngs) + pad, south: Math.min(...lats) - pad, north: Math.max(...lats) + pad }
      const [surface, terrain] = await Promise.all([fetchSwissTerrainDSM(b, () => {}, 'surface'), fetchSwissTerrainDSM(b, () => {}, 'terrain05')])
      const heights = buildingHeights(fp.ringLV95, lv95Sampler(surface), lv95Sampler(terrain))
      setAutoB((x) => (x?.ringLV95 === fp.ringLV95 ? { ...x, heights, heightsState: heights ? 'ok' : 'none', year: surface.year ?? null } : x))
    } catch {
      setAutoB((x) => (x?.ringLV95 === fp.ringLV95 ? { ...x, heightsState: 'none' } : x))
    }
  }

  function closeAutoBuilding() {
    setAutoB(null)
    mapRef.current?.drawBuilding(null)
  }

  // Guarda la huella oficial como medición de superficie del proyecto.
  function saveAutoBuilding() {
    if (!autoB) return
    addMeasurement('area', autoB.ring, polygonMetrics(autoB.ring))
    setStatus(t('💾 Huella guardada como medición de superficie del proyecto.'))
  }

  // Vuelo de control: rejilla doble sobre la casa + 15 m, a una altura con margen sobre el tejado.
  function planAutoBuilding() {
    if (!autoB) return
    const ring = expandBox(autoB.ringLV95, 15).map(([e, n]) => { const w = lv95ToWGS84(e, n); return [w.lng, w.lat] })
    const top = autoB.heights?.topM ?? 12
    const altitude = Math.max(40, Math.ceil((top + 25) / 5) * 5)
    setTab('fly')
    setTool('pan')
    updatePlan(ring, { altitude, frontOverlap: 0.8, sideOverlap: 0.75, speed: 3, cross: true })
    setStatus(`🛫 ${t('Vuelo de control creado: rejilla doble sobre la casa con 15 m de margen. Revisa la seguridad de la ruta antes de volar.')}`)
  }

  // Informe solar oficial del techo tocado (BFE/sonnendach.ch).
  async function handleSolar([lng, lat]) {
    setStatus('Consultando el catastro solar oficial…')
    const roof = await fetchSolarRoof(lng, lat)
    if (!roof) {
      setStatus('⚠️ Ahí no hay ningún techo en el catastro solar (¿tocaste un edificio en Suiza?).')
      return
    }
    const html =
      `<b>☀️ Informe solar oficial</b><br>` +
      `Aptitud: <b>${roof.klasseText}</b> (${roof.klasse}/5)<br>` +
      (roof.areaM2 != null ? `Superficie: ${roof.areaM2.toFixed(0)} m²<br>` : '') +
      (roof.tiltDeg != null ? `Inclinación: ${roof.tiltDeg}°· ` : '') +
      (roof.orientationDeg != null ? `Orientación: ${roof.orientationDeg}°<br>` : '') +
      (roof.radiationKWhM2 != null ? `Radiación: ${roof.radiationKWhM2.toFixed(0)} kWh/m²·año<br>` : '') +
      (roof.yearlyKWh != null ? `<b>Producción estimada: ${Math.round(roof.yearlyKWh).toLocaleString('es-CH')} kWh/año</b><br>` : '') +
      `<small>Fuente: BFE / sonnendach.ch</small>`
    mapRef.current?.drawSolarRoof(roof.rings, html)
    setStatus(null)
  }

  // Verificación de cobertura: lee el GPS EXIF de las fotos del vuelo y las
  // pinta sobre el mapa con su huella aproximada.
  // 🔎 Diagnóstico: muestra lo que la app lee de UNA foto y su XMP en bruto. Todo en local.
  async function onMetaFile(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const buf = await f.slice(0, 600000).arrayBuffer()
    let parsed = null
    try { parsed = parsePhotoMeta(buf) } catch { /* se indica abajo */ }
    const xmp = extractXMP(buf)
    setMetaDump(
      `Archivo: ${f.name}\nTamaño: ${(f.size / 1048576).toFixed(1)} MB\n\n` +
      `--- Lo que lee Workpulse ---\n${parsed ? JSON.stringify(parsed, null, 1) : 'Sin GPS legible (¿foto reenviada o editada?)'}\n\n` +
      `--- XMP en bruto ---\n${xmp ?? 'No hay paquete XMP en los primeros 512 KB.'}`
    )
  }

  async function onCoverageFiles(e) {
    const files = [...(e.target.files ?? [])]
    if (!files.length) return
    setQa(null)
    const metas = []
    const scores = []
    let noGPS = 0
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      setStatus(`✅ Analizando foto ${i + 1}/${files.length} (GPS + nitidez)…`)
      const meta = parsePhotoMeta(await f.arrayBuffer())
      if (meta) metas.push({ ...meta, name: f.name })
      else noGPS++
      // Nitidez: laplaciano sobre miniatura de 512 px.
      try {
        const bm = await createImageBitmap(f, { resizeWidth: 512 })
        const an = analyzeBitmap(bm)
        scores.push({ name: f.name, score: an.score, exposure: an.exposure.level })
        bm.close?.()
      } catch {
        scores.push({ name: f.name, score: null })
      }
    }
    if (!metas.length) {
      setStatus('⚠️ Ninguna foto tiene GPS. ¿Son originales del drone (sin editar)?')
      e.target.value = ''
      return
    }
    const footprintRadiusFor = (m) => {
      const alt = m.altAGL ?? 70
      return ((MINI4PRO.sensorWidthMM / 1000) * alt / (MINI4PRO.focalMM / 1000)) / 2
    }
    mapRef.current?.showFlightPhotos(metas, footprintRadiusFor)
    const track = analyzeTrack(metas)
    const blurry = flagBlurry(scores)
    const pitches = metas.map((m) => m.gimbalPitch).filter((v) => v != null)
    setQa({
      track, blurry, photoCount: metas.length, noGPS,
      over: scores.filter((x) => x.exposure === 'over').map((x) => x.name),
      under: scores.filter((x) => x.exposure === 'under').map((x) => x.name),
      model: metas.find((m) => m.model)?.model ?? null,
      avgPitch: pitches.length ? pitches.reduce((a, b) => a + b, 0) / pitches.length : null,
    })
    setStatus(null)
    e.target.value = ''
  }

  // Recalcula la rejilla del plan de vuelo y la dibuja en el mapa. Con
  // terrain-follow activo, el plan se muestra al instante con altura fija y
  // las alturas por waypoint llegan cuando responde el perfil oficial.
  async function updatePlan(ring, params) {
    const p = { altitude: 70, frontOverlap: 0.8, sideOverlap: 0.7, speed: 5, terrain: false, cross: false, ...params }
    const result = planGrid(ring, p)
    setPlan({ ring, params: p, result })
    mapRef.current?.drawFlightPlan(ring, result.waypoints)
    if (!p.terrain || result.waypoints.length < 2 || !isInSwitzerland(...result.waypoints[0])) return

    setStatus('⛰️ Consultando el perfil del terreno oficial…')
    // Solo se descarta una respuesta si llegó DESPUÉS de otra petición más
    // nueva (deslizadores movidos rápido).
    const token = Symbol('plan')
    planReqRef.current = token
    // Para la URL del perfil solo hacen falta los vértices (las fotos de una
    // línea recta son colineales); la distancia del camino no cambia.
    const corners = [result.waypoints[0]]
    for (let i = 1; i < result.waypoints.length - 1; i++) {
      const [a, b, c] = [result.waypoints[i - 1], result.waypoints[i], result.waypoints[i + 1]]
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
      if (Math.abs(cross) > 1e-12) corners.push(b)
    }
    corners.push(result.waypoints[result.waypoints.length - 1])
    const profile = await fetchSwissProfile(corners, 200)
    if (planReqRef.current !== token) return // llegó una petición más nueva
    const tf = profile ? applyTerrainFollow(result.waypoints, profile, p.altitude) : null
    if (tf) {
      const result2 = { ...result, waypoints: tf.waypoints, terrain: tf }
      setPlan({ ring, params: p, result: result2 })
      mapRef.current?.drawFlightPlan(ring, tf.waypoints)
      setStatus(null)
    } else {
      setStatus('⚠️ Perfil oficial no disponible — plan con altura fija.')
    }
  }

  function clearPlan() {
    setPlan(null)
    mapRef.current?.clearFlightPlan()
  }

  // Recalcula la misión de órbita alrededor del edificio y la dibuja.
  function updateOrbit(center, params) {
    const p = { radius: 15, buildingHeightM: 8, photosPerOrbit: 24, speed: 2.5, ...params }
    const result = planOrbit(center, p)
    setOrbit({ center, params: p, result })
    mapRef.current?.drawOrbit(center, p.radius, result.waypoints)
  }

  // 🛡️ Comprobación de seguridad de la ruta activa (plan, órbita o fachada).
  async function runSafetyCheck() {
    const m = plan ? { wps: plan.result.waypoints, alt: plan.params.altitude, dur: plan.result.durationMin }
      : orbit ? { wps: orbit.result.waypoints, alt: orbit.result.maxAlt, dur: orbit.result.durationMin }
      : fscan ? { wps: fscan.result.waypoints, alt: fscan.result.maxAlt, dur: fscan.result.durationMin } : null
    if (!m || !m.wps.length) return
    const first = { lng: m.wps[0].lng ?? m.wps[0][0], lat: m.wps[0].lat ?? m.wps[0][1] }
    if (!isInSwitzerland(first.lng, first.lat)) return setStatus(t('⚠️ La comprobación usa datos oficiales suizos: la ruta debe estar en Suiza.'))
    setSafetyBusy(true)
    setSafety(null)
    mapRef.current?.showRisk(null)
    try {
      const b = pathBounds(m.wps, 40)
      setStatus(t('🛡️ Descargando el modelo de superficie oficial de la ruta…'))
      const [surface, takeoffZ, water, power, air, live] = await Promise.all([
        fetchSwissTerrainDSM(b, () => {}, 'surface').catch(() => null),
        fetchSwissHeight(first.lng, first.lat),
        identifyEnvelope(b, 'ch.swisstopo.swisstlm3d-gewaessernetz'),
        identifyEnvelope(b, 'ch.bfe.elektrische-anlagen_ueber_36'),
        identifyEnvelope(b, 'ch.bazl.luftfahrthindernis'),
        fetchNearestLive(first.lng, first.lat).catch(() => null),
      ])
      const clearance = surface && takeoffZ != null ? clearanceAlongPath(surface, m.wps, takeoffZ, { defaultAlt: m.alt }) : null
      const kx = 111320 * Math.cos((first.lat * Math.PI) / 180)
      const maxDistM = Math.max(...m.wps.map((w) => Math.hypot(((w.lng ?? w[0]) - first.lng) * kx, ((w.lat ?? w[1]) - first.lat) * 110540)))
      const verdict = safetyVerdict({
        clearance, water: water.map((w) => w.attributes?.name).filter(Boolean), powerLines: power.length, obstacles: air.length,
        durationMin: m.dur, gustMS: live?.data?.gustMS ?? null, maxDistM,
      })
      setSafety({ ...verdict, clearance, year: surface?.year ?? null })
      mapRef.current?.showRisk(clearance?.risky ?? [])
      setStatus(null)
    } catch (err) {
      setStatus(`⚠️ ${err.message}`)
    } finally {
      setSafetyBusy(false)
    }
  }
  // La comprobación deja de valer en cuanto cambia la ruta.
  useEffect(() => { setSafety(null); mapRef.current?.showRisk(null) }, [plan, orbit, fscan])

  // 🧱 Barrido vertical de una fachada.
  function updateFscan(a, b, params) {
    const p = { distance: 8, heightM: 8, flip: false, speed: 1.5, ...params }
    const result = planFacadeScan(a, b, p)
    if (!result) return setStatus(t('⚠️ La línea de la fachada es demasiado corta.'))
    setFscan({ a, b, params: p, result })
    mapRef.current?.drawFlightPlan([a, b], result.waypoints)
  }
  function clearFscan() {
    setFscan(null)
    mapRef.current?.clearFlightPlan()
  }

  // 🏠 Casa en 3D para CAD: tejado (faldones medidos) + paredes hasta el terreno.
  async function exportHouse3D() {
    const facets = (current.roof?.facets ?? []).filter((f) => f.source !== 'manual')
    if (!facets.length) return setStatus(t('⚠️ Mide primero los faldones del tejado sobre un modelo (📡). Los faldones con pendiente a mano no tienen cota.'))
    const v = facets[0].vertices[0]
    setStatus(t('Consultando la cota del terreno…'))
    let ground = isInSwitzerland(v.lng, v.lat) ? await fetchSwissHeight(v.lng, v.lat) : null
    if (ground == null) {
      const eave = Math.min(...facets.flatMap((f) => f.vertices.map((q) => q.z)))
      const h = parseFloat((prompt(t('Altura del alero sobre el suelo (m):'), '6') ?? '').replace(',', '.'))
      if (!Number.isFinite(h)) return setStatus(null)
      ground = eave - h
    }
    const res = buildHouseDXF(facets, ground, { name: current.name })
    if (!res) return setStatus(t('⚠️ No se pudo generar la casa 3D.'))
    const url = URL.createObjectURL(new Blob([res.dxf], { type: 'application/dxf' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${current.name.replace(/[^a-zA-Z0-9-_]+/g, '-')}-casa-3d.dxf`
    a.click()
    URL.revokeObjectURL(url)
    setStatus(`🏠 ${t('Casa 3D descargada')}: ${res.roofFaces} ${t('caras de tejado')}, ${res.wallFaces} ${t('paredes')} · ${t('altura')} ${res.heightM.toFixed(1)} m · ${t('Origen local')} E+${res.origin.e} / N+${res.origin.n}`)
  }

  function clearOrbit() {
    setOrbit(null)
    mapRef.current?.clearFlightPlan()
  }

  // 🏗️ Exportación CAD: DXF 3D con terreno (si hay DSM), mediciones y puntos.
  function exportCAD() {
    const dsm = mapRef.current?.getDSM()
    const measurements = current.measurements.map((m) => ({
      coords: m.coords,
      closed: m.type !== 'distance',
      label:
        m.type === 'distance' ? fmtDistance(m.result?.lengthM)
        : m.type === 'area' ? fmtArea(m.result?.areaM2)
        : fmtVolume(m.result?.volumeM3 ?? m.result?.fillM3),
    }))
    const points = current.points.map((p) => ({ lng: p.lng, lat: p.lat, elev: p.elev, label: p.label }))
    if (!dsm && !measurements.length && !points.length && !contours) {
      setStatus('⚠️ No hay nada que exportar: mide algo o carga un DSM/terreno oficial primero.')
      return
    }
    const { faces, origin } = downloadDXF3D(current.name, {
      dsm, measurements, points, gcps: current.gcps, contours: contours?.contours,
    })
    setStatus(
      `🏗️ DXF 3D descargado (${faces ? `terreno de ${faces.toLocaleString('es-CH')} caras, ` : ''}` +
      `${measurements.length} mediciones, ${points.length + current.gcps.length} puntos). ` +
      `Origen local E+${origin.e}/N+${origin.n} (nota incluida en el archivo). Se importa en ArchiCAD, Vectorworks, AutoCAD…`
    )
  }

  // 🗺️ Situationsplan: recuadro = bbox de la geometría del proyecto (o vista
  // actual acotada), fondo catastral oficial y cajetín con datos GWR.
  async function exportSitePlan() {
    // La ventana debe abrirse AHORA (síncrono con el clic) o el navegador la
    // bloqueará como popup; se rellena cuando el plano esté compuesto.
    const win = window.open('', '_blank')
    if (!win) {
      setStatus('⚠️ El navegador bloqueó la ventana del plano — permite popups para esta página.')
      return
    }
    const geo = [
      ...current.measurements.flatMap((m) => m.coords),
      ...current.points.map((p) => [p.lng, p.lat]),
    ]
    let bounds
    if (geo.length >= 2 || (geo.length === 1 && current.points.length)) {
      const lngs = geo.map((c) => c[0])
      const lats = geo.map((c) => c[1])
      const dLng = Math.max(0.0012, (Math.max(...lngs) - Math.min(...lngs)) * 0.25)
      const dLat = Math.max(0.0008, (Math.max(...lats) - Math.min(...lats)) * 0.25)
      bounds = {
        west: Math.min(...lngs) - dLng,
        east: Math.max(...lngs) + dLng,
        south: Math.min(...lats) - dLat,
        north: Math.max(...lats) + dLat,
      }
    } else {
      // Sin geometría: recuadro de ~250 m alrededor del centro del mapa.
      const c = mapRef.current?.getCenter()
      if (!c) {
        win.close()
        return
      }
      bounds = { west: c.lng - 0.0016, east: c.lng + 0.0016, south: c.lat - 0.0011, north: c.lat + 0.0011 }
    }
    if (!isInSwitzerland(bounds.west, bounds.south)) {
      win.close()
      setStatus('⚠️ El Situationsplan usa el catastro suizo: la zona debe estar en Suiza.')
      return
    }
    const cLng = (bounds.west + bounds.east) / 2
    const cLat = (bounds.south + bounds.north) / 2
    const [gwr, parcel] = await Promise.all([
      fetchBuildingInfo(cLng, cLat).catch(() => null),
      fetchParcelAt(cLng, cLat).catch(() => null),
    ])
    await openSitePlanPDF({ project: current, bounds, gwr, parcel, win, onProgress: setStatus })
  }

  function exportXYZ() {
    const dsm = mapRef.current?.getDSM()
    if (!dsm) {
      setStatus('⚠️ Carga primero un DSM (vuelo procesado o 🏔️ terreno oficial) para exportar la nube XYZ.')
      return
    }
    const res = downloadXYZ(current.name, dsm)
    setStatus(res
      ? `☁️ Nube XYZ descargada (${res.points.toLocaleString('es-CH')} puntos, LV95 absoluto, precisión cm).`
      : '⚠️ No se pudo generar la nube (proyección del DSM no soportada).')
  }

  async function handleVolume(ring) {
    const dsm = mapRef.current?.getDSM()
    if (!dsm) {
      setStatus('⚠️ Carga primero un DSM (pestaña Procesar o archivo GeoTIFF) para medir volumen.')
      return
    }
    // Comparación entre vuelos: diferencia DSM actual − DSM anterior.
    if (baseMode === 'prev') {
      const dsmPrev = mapRef.current?.getDSMPrev()
      if (!dsmPrev) {
        setStatus('⚠️ Carga el DSM del vuelo anterior (pestaña Procesar) para comparar.')
        return
      }
      setStatus('Comparando vuelos…')
      const result = computeVolumeDiff(dsm, dsmPrev, ring)
      result.baseModeUsed = 'diff'
      if (result.coverage < 0.9) {
        setStatus(`⚠️ Solo el ${(result.coverage * 100).toFixed(0)}% de la zona existe en ambos vuelos — resultado parcial.`)
      } else {
        setStatus(null)
      }
      addMeasurement('volume', ring, result)
      return
    }

    // Cut/fill contra una rasante de diseño: desmonte (excavar) / terraplén (rellenar).
    if (baseMode === 'design') {
      const zStr = prompt(t('Cota de diseño (rasante objetivo, m s.n.m.):'), '')
      const z = parseFloat(zStr)
      if (isNaN(z)) { setStatus(t('⚠️ Cota de diseño no válida.')); return }
      const slopeStr = prompt(t('Pendiente (%, 0 = plano horizontal):'), '0')
      const slopePct = parseFloat(slopeStr) || 0
      let slopeDir = 0
      if (slopePct) slopeDir = parseFloat(prompt(t('Dirección de bajada (° desde el norte):'), '0')) || 0
      setStatus(t('Calculando desmonte/terraplén…'))
      const cf = computeCutFill(dsm, ring, { z, slopePct, slopeDir })
      const result = {
        baseModeUsed: 'design', designZ: z, slopePct, slopeDir,
        cutM3: cf.cutM3, fillM3: cf.fillM3, volumeM3: cf.netM3,
        cutAreaM2: cf.cutAreaM2, fillAreaM2: cf.fillAreaM2, cellCount: cf.cellCount,
      }
      addMeasurement('volume', ring, result)
      // Mapa de calor de desviación (rojo=excavar, azul=rellenar).
      const stats = mapRef.current?.showDesignHeatmap(dsm, { z, slopePct, slopeDir })
      setStatus(`🎯 ${t('Desmonte')} ${fmtVolume(cf.cutM3)} · ${t('Terraplén')} ${fmtVolume(cf.fillM3)} · ${t('neto')} ${fmtVolume(cf.netM3)}${stats ? ` · ${t('mapa de calor: rojo excavar, azul rellenar')}` : ''}.`)
      return
    }

    let opts = { baseMode }
    if (baseMode === 'swiss') {
      // Terreno oficial como superficie base: volumen = DSM − swissALTI3D.
      setStatus('Muestreando terreno oficial swissALTI3D…')
      const samples = await fetchSwissHeightGrid(ring)
      if (!samples) {
        setStatus('⚠️ swissALTI3D no disponible aquí (¿fuera de Suiza?). Usando cota mínima.')
        opts = { baseMode: 'min' }
      } else {
        opts = { baseMode: 'grid', baseSamples: samples }
      }
    }
    setStatus('Calculando volumen…')
    const result = computeVolume(dsm, ring, opts)
    result.baseModeUsed = opts.baseMode === 'grid' ? 'swissALTI3D' : opts.baseMode
    addMeasurement('volume', ring, result)
    setStatus(null)
  }

  async function handlePoint([lng, lat]) {
    const label = prompt('Nombre del punto:', `P${(current.points?.length ?? 0) + 1}`)
    if (label === null) return

    // Dentro de Suiza, la elevación se obtiene automáticamente del servicio
    // oficial swissALTI3D (~0.5 m); fuera, se pide a mano.
    let elev = null
    if (isInSwitzerland(lng, lat)) {
      setStatus('Consultando elevación oficial (swissALTI3D)…')
      elev = await fetchSwissHeight(lng, lat)
      setStatus(elev != null ? `Elevación oficial: ${elev.toFixed(2)} m s.n.m.` : null)
    } else {
      const elevStr = prompt('Elevación (m, opcional):', '')
      elev = elevStr ? parseFloat(elevStr) : null
    }

    updateCurrent((p) => {
      p.points = [...p.points, { id: crypto.randomUUID(), label, lng, lat, elev, note: '' }]
      return p
    })
  }

  // --- Carga de archivos GeoTIFF a mano ---
  async function onOrthoFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await mapRef.current.loadOrtho(await file.arrayBuffer())
    } catch (err) {
      setStatus('Error al cargar el ortomosaico: ' + err.message)
    }
    e.target.value = ''
  }

  async function onDSMFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await mapRef.current.loadDSM(await file.arrayBuffer())
    } catch (err) {
      setStatus('Error al cargar el DSM: ' + err.message)
    }
    e.target.value = ''
  }

  function addGCP() {
    const name = prompt('Nombre del GCP (p.ej. GCP1):', `GCP${(current.gcps?.length ?? 0) + 1}`)
    if (!name) return
    const lat = parseFloat(prompt('Latitud (grados decimales):', ''))
    const lng = parseFloat(prompt('Longitud (grados decimales):', ''))
    const elev = parseFloat(prompt('Elevación (m):', '') || '0')
    if (isNaN(lat) || isNaN(lng)) return setStatus('Coordenadas inválidas.')
    updateCurrent((p) => {
      p.gcps = [...p.gcps, { id: crypto.randomUUID(), name, lat, lng, elev, note: '' }]
      return p
    })
  }

  function deleteMeasurement(id) {
    updateCurrent((p) => {
      p.measurements = p.measurements.filter((m) => m.id !== id)
      return p
    })
  }

  function deletePoint(id) {
    updateCurrent((p) => {
      p.points = p.points.filter((pt) => pt.id !== id)
      return p
    })
  }

  function backupProject() {
    const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${current.name.replace(/[^a-zA-Z0-9-_]+/g, '-')}-backup.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function restoreProject(e) {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const data = sanitizeProject(JSON.parse(await f.text()))
      if (!data) throw new Error('formato no reconocido')
      const p = { ...newProject(data.name ? `${data.name} (restaurado)` : 'Restaurado'), ...data, id: crypto.randomUUID() }
      setProjects((prev) => [...prev, p])
      setCurrentId(p.id)
      setStatus(`Proyecto "${p.name}" restaurado con ${p.measurements.length} mediciones.`)
    } catch (err) {
      setStatus(`No se pudo restaurar: ${err.message}`)
    }
    e.target.value = ''
  }

  function createProject() {
    const name = prompt('Nombre del proyecto:', `Vuelo ${projects.length + 1}`)
    if (!name) return
    const p = newProject(name)
    setProjects((prev) => [...prev, p])
    setCurrentId(p.id)
  }

  if (!current) return null

  // Catálogo de la paleta de comandos: todo lo que la app sabe hacer.
  const commands = [
    ...WORKSPACES.map((w) => ({ id: `ws-${w.id}`, label: `${w.icon} ${t(w.label)}`, group: 'Espacio de trabajo', keywords: t(w.hint), run: () => goWorkspace(w.id) })),
    ...TOOLS.filter((x) => x.id !== 'pan').map((x) => ({ id: `tool-${x.id}`, label: x.label, group: 'Herramienta', keywords: t(x.hint), run: () => activateTool(x.id) })),
    { id: 'house3d', label: '🏠 Casa 3D para CAD (DXF)', group: 'Entregar', keywords: 'haus gebaude modell archicad', run: exportHouse3D },
    { id: 'weather', label: '🌤️ ¿Puedo volar ahora aquí?', group: 'Sitio', run: () => { goWorkspace('site'); checkWeather() } },
    { id: 'center', label: '🚁 Centro DJI Mini 4 Pro', group: 'Vuelo', keywords: 'checklist baterias perfiles akku profile', run: () => setShowCenter(true) },
    { id: 'terrain', label: '🏔️ Cargar terreno oficial (vista actual)', group: 'Procesar', run: () => { goWorkspace('process'); loadOfficialTerrain('dsm') } },
    { id: 'surface', label: '🏘️ Superficie oficial CON edificios (0.5 m)', group: 'Procesar', keywords: 'swisssurface3d lidar oberflachenmodell dom', run: () => { goWorkspace('process'); loadOfficialTerrain('dsm', 'surface') } },
    { id: 'autobuild', label: '🏡 Casa automática (medidas oficiales)', group: 'Medir', keywords: 'catastro vermessung gebaude haus automatico', run: () => activateTool('autobuild') },
    { id: 'years', label: '🕰️ ¿Cómo era este lugar antes?', group: 'Sitio', keywords: 'historico zeitreise luftbild', run: () => { goWorkspace('site'); loadOrthoYears() } },
    { id: 'contours', label: '〰️ Curvas de nivel', group: 'Medir', keywords: 'hohenlinien contour', run: () => { goWorkspace('measure'); toggleContours() } },
    { id: 'slope', label: '📐 Mapa de pendientes', group: 'Medir', keywords: 'neigung gefalle slope', run: () => { goWorkspace('measure'); toggleSlope() } },
    { id: '3d', label: '🧊 Vista 3D del terreno', group: 'Medir', run: () => (mapRef.current?.getDSM() ? setShow3D(true) : setStatus(t('⚠️ Carga primero un DSM (vuelo procesado o terreno oficial) para este análisis.'))) },
    { id: 'facade', label: '🏢 Planos de fachada', group: 'Entregar', run: () => { goWorkspace('deliver'); setFacadeEditing('new') } },
    { id: 'inspection', label: '📋 Inspecciones', group: 'Entregar', run: () => { goWorkspace('deliver'); setInspectionEditing('new') } },
    { id: 'dxf', label: '🏗️ DXF 3D (CAD)', group: 'Entregar', keywords: 'archicad vectorworks autocad', run: exportCAD },
    { id: 'cadpack', label: '📦 Paquete CAD (Archicad / Vectorworks)', group: 'Entregar', keywords: 'zip dxf xyz stl', run: exportCADPackage },
    { id: 'zcheck', label: '🎯 Control de cotas (RMSE)', group: 'Medir', keywords: 'exactitud genauigkeit checkpoint', run: () => { goWorkspace('measure'); runHeightCheck() } },
    { id: 'xyz', label: '☁️ Nube XYZ', group: 'Entregar', run: exportXYZ },
    { id: 'siteplan', label: '🗺️ Situationsplan', group: 'Entregar', run: exportSitePlan },
    { id: 'stl', label: '🖨️ Descargar maqueta STL', group: 'Entregar', keywords: '3d druck bambu print', run: () => { goWorkspace('deliver'); printModel() } },
    { id: 'gcp', label: '🎯 Editor de puntos de control GCP', group: 'Medir', run: () => setShowGcpEditor(true) },
    { id: 'home', label: '🏠 Inicio: ¿qué quieres hacer?', group: 'Ayuda', run: () => setShowHome(true) },
    { id: 'manual', label: '📖 Manual', group: 'Ayuda', run: () => setShowManual(true) },
    { id: 'tour', label: '🎓 Tour guiado', group: 'Ayuda', run: () => { setSidebarOpen(true); setShowTour(true) } },
    { id: 'theme', label: '🌗 Tema claro / oscuro', group: 'Ayuda', run: () => setTheme((v) => (v === 'dark' ? 'light' : 'dark')) },
    { id: 'lang-es', label: 'Idioma: Español', group: 'Ayuda', run: () => setLang('es') },
    { id: 'lang-de', label: 'Sprache: Deutsch (Schweiz)', group: 'Ayuda', run: () => setLang('de') },
  ]

  return (
    <div className="app">
      <button
        className="sidebar-toggle"
        title={sidebarOpen ? 'Ocultar panel' : 'Mostrar panel'}
        onClick={() => setSidebarOpen((v) => !v)}
      >
        {sidebarOpen ? '✕' : '☰'}
      </button>
      <nav className="rail" data-tour="tabs">
        <button className="rail-logo" title={t('Inicio: ¿qué quieres hacer?')} onClick={() => setShowHome(true)} data-testid="open-home">{LOGO}</button>
        <div className="ws-tabs">
          {WORKSPACES.map((w) => (
            <button key={w.id} className={tab === w.id ? 'active' : ''} title={t(w.hint)} onClick={() => goWorkspace(w.id)}>
              <span className="ws-icon">{WS_ICONS[w.id]}</span>
              <span className="ws-label">{t(w.label)}</span>
            </button>
          ))}
        </div>
        <div className="rail-spacer" />
        <button className="rail-mini" onClick={() => setShowPalette(true)} title={t('Buscar cualquier función (Ctrl+K)')} data-testid="open-palette">🔎</button>
        <button className="rail-mini" data-tour="manual" onClick={() => setShowManual(true)} title={t('📖 Manual')}>📖</button>
        <button className="rail-mini" onClick={() => { setSidebarOpen(true); setShowTour(true) }} title={t('🎓 Tour guiado')} data-testid="open-tour">🎓</button>
        <button className="rail-mini" onClick={() => setTheme((v) => (v === 'dark' ? 'light' : 'dark'))} title={t('Tema claro / oscuro')} data-testid="toggle-theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        <div className="rail-lang">
          <button className={lang === 'es' ? 'lang-active' : ''} onClick={() => setLang('es')} title="Español">ES</button>
          <button className={lang === 'de' ? 'lang-active' : ''} onClick={() => setLang('de')} title="Deutsch (Schweiz)">DE</button>
        </div>
      </nav>
      <aside className={sidebarOpen ? 'sidebar' : 'sidebar hidden'}>
        <header className="brand">
          <h1>Workpulse<span>Drohne</span></h1>
          <div className="row" data-tour="project">
            <select value={current.id} onChange={(e) => setCurrentId(e.target.value)} title={t('Proyecto')}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>📁 {p.name}</option>
              ))}
            </select>
            <button onClick={createProject} title={t('Nuevo proyecto')}>＋</button>
          </div>
        </header>

        <section className="block search-block" data-tour="search">
          <input
            type="text"
            placeholder={t('🔍 Buscar dirección o lugar en Suiza…')}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
          {results.length > 0 && (
            <ul className="search-results">
              {results.map((r, i) => (
                <li key={i} onClick={() => goToResult(r)}>{r.label}</li>
              ))}
            </ul>
          )}
        </section>

        <div className="ws-head">
          <span className="ws-head-icon">{WS_ICONS[activeWs.id]}</span>
          <div>
            <b>{t(activeWs.label)}</b>
            <small>{t(activeWs.hint)}</small>
          </div>
        </div>

        {wsTools.length > 1 && (
          <>
            <section className="block" data-tour="tools">
              <label className="block-label">{t('Herramienta')}</label>
              <div className="tools">
                {wsTools.map((tl) => (
                  <button
                    key={tl.id}
                    className={tool === tl.id ? 'tool active' : 'tool'}
                    title={t(tl.hint)}
                    onClick={() => setTool(tl.id)}
                  >
                    <span className="tool-icon">{t(tl.label).split(' ')[0]}</span>
                    <span className="tool-name">{t(tl.label).split(' ').slice(1).join(' ')}</span>
                  </button>
                ))}
              </div>
              {tool === 'volume' && (
                <div className="row small">
                  <span>{t('Base')}</span>
                  <select value={baseMode} onChange={(e) => setBaseMode(e.target.value)}>
                    {BASE_MODES.map((b) => (
                      <option key={b.id} value={b.id}>{t(b.label)}</option>
                    ))}
                  </select>
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'site' && (
          <>
            <section className="block">
              <label className="block-label">{t('🕰️ Ortofotos históricas')}</label>
              <button onClick={loadOrthoYears} data-testid="btn-years">
                {orthoYears ? t('🕰️ Actualizar años de este lugar') : t('🕰️ ¿Cómo era este lugar antes?')}
              </button>
              {orthoYears && (
                <div className="year-chips">
                  <button className={orthoYear == null ? 'mini lang-active' : 'mini'} onClick={() => pickOrthoYear(null)}>{t('hoy')}</button>
                  {orthoYears.map((y) => (
                    <button key={y.year} className={orthoYear === y.year ? 'mini lang-active' : 'mini'} title={`${y.gsd ?? ''} ${y.color ? '' : 'B/N'}`} onClick={() => pickOrthoYear(y.year)}>
                      {y.year}
                    </button>
                  ))}
                </div>
              )}
              {orthoYear != null && (
                <div className="row small" data-testid="swipe-row">
                  <span>◀ {orthoYear} | {t('hoy')} ▶</span>
                  <input type="range" min="0" max="1" step="0.01" value={swipe} data-testid="swipe"
                    onChange={(e) => { setSwipe(+e.target.value); mapRef.current?.setSwipe(+e.target.value) }} />
                </div>
              )}
              <p className="hint">{t('Vuelos fotográficos oficiales de swisstopo en este punto, desde 1926: ve cómo cambiaron la parcela, el tejado o la obra.')}</p>
            </section>

            <section className="block">
              <button
                onClick={() => {
                  const c = mapRef.current?.getCenter()
                  if (!c) return
                  if (!isInSwitzerland(c.lng, c.lat)) return setStatus('⚠️ Suiza 3D solo cubre Suiza.')
                  setSwiss3D([c.lng, c.lat])
                }}
                title="Todos los edificios oficiales de Suiza en 3D sobre el terreno con ortofoto — mide alturas y distancias antes de volar"
              >
                {t('🏙️ Suiza 3D — casas y terreno oficiales')}
              </button>
              <p className="hint">
                {t('Centra el mapa en la casa y ábrelo: la ves en 3D con su entorno y mides alturas reales — antes de volar.')}
              </p>
            </section>

            <section className="block" data-tour="weather">
              <button onClick={checkWeather} disabled={weatherBusy}>
                🌤️ {weatherBusy ? t('Consultando…') : t('¿Puedo volar ahora aquí?')}
              </button>
              {weather && (
                <div className={`weather-card weather-${weather.verdict.level}`}>
                  <div className="weather-head">
                    {weather.verdict.level === 'ok' && t('✅ Buenas condiciones')}
                    {weather.verdict.level === 'warn' && t('⚠️ Volable con precaución')}
                    {weather.verdict.level === 'no' && t('❌ No recomendado')}
                  </div>
                  <div className="weather-data">
                    <span>💨 {weather.windMS.toFixed(1)} m/s</span>
                    <span>💥 {t('rachas')} {weather.gustMS.toFixed(1)}</span>
                    <span>🌡️ {weather.tempC.toFixed(0)} °C</span>
                    <span>☀️ {t('sol')} {weather.sunElev.toFixed(0)}°</span>
                  </div>
                  {weather.live && (
                    <p className="hint">
                      <b>{t('📡 Medido ahora')}</b> · {weather.live.station.name}{' '}
                      ({weather.live.distanceKM.toFixed(0)} km
                      {weather.live.data.ageMin != null && `, ${t('hace {n} min', { n: weather.live.data.ageMin })}`}):{' '}
                      💨 {weather.live.data.windMS.toFixed(1)} m/s
                      {weather.live.data.gustMS != null && ` · ${t('rachas')} ${weather.live.data.gustMS.toFixed(1)}`}
                      {weather.live.data.tempC != null && ` · 🌡️ ${weather.live.data.tempC.toFixed(1)} °C`}
                      {weather.live.data.precipMM10 != null && weather.live.data.precipMM10 > 0 &&
                        ` · 🌧️ ${weather.live.data.precipMM10.toFixed(1)} mm/10min`}
                    </p>
                  )}
                  <ul className="weather-reasons">
                    {weather.verdict.reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                  {weather.windows.length > 0 && (
                    <p className="hint">{t('📸 Mejores horas hoy para mapear:')} {weather.windows.join(', ')}</p>
                  )}
                  <p className="hint">
                    {t('Activa la capa 🚫 (control de capas) para ver las zonas de restricción de drones oficiales (BAZL).')}
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'fly' && (
          <>
            <section className="block">
              <button onClick={() => setShowCenter(true)} data-testid="open-center">
                🚁 {t('Centro DJI Mini 4 Pro — perfiles, checklist, baterías')}
              </button>
              <p className="hint">
                {t('Elige 🛫 Plan de vuelo o 🏠 Órbita arriba y dibuja sobre el mapa. En el Centro tienes los perfiles de captura por tipo de trabajo y la checklist previa al vuelo.')}
              </p>
            </section>

            {plan && (
              <section className="block plan-panel">
                <label className="block-label">
                  {t('🛫 Plan de vuelo')}
                  <button className="mini" onClick={clearPlan}>{t('✕ quitar')}</button>
                </label>
                <div className="row small">
                  <span>{t('Altura:')} <b>{plan.params.altitude} m</b></span>
                  <input
                    type="range" min="40" max="120" step="5"
                    value={plan.params.altitude}
                    onChange={(e) => updatePlan(plan.ring, { ...plan.params, altitude: +e.target.value })}
                  />
                </div>
                <div className="row small">
                  <span>{t('Solape frontal:')} <b>{Math.round(plan.params.frontOverlap * 100)}%</b></span>
                  <input
                    type="range" min="70" max="90" step="5"
                    value={plan.params.frontOverlap * 100}
                    onChange={(e) => updatePlan(plan.ring, { ...plan.params, frontOverlap: +e.target.value / 100 })}
                  />
                </div>
                <div className="row small">
                  <span>{t('Solape lateral:')} <b>{Math.round(plan.params.sideOverlap * 100)}%</b></span>
                  <input
                    type="range" min="60" max="85" step="5"
                    value={plan.params.sideOverlap * 100}
                    onChange={(e) => updatePlan(plan.ring, { ...plan.params, sideOverlap: +e.target.value / 100 })}
                  />
                </div>
                <div className="row small">
                  <span>{t('Velocidad:')} <b>{plan.params.speed} m/s</b></span>
                  <input
                    type="range" min="2" max="8" step="1"
                    value={plan.params.speed}
                    onChange={(e) => updatePlan(plan.ring, { ...plan.params, speed: +e.target.value })}
                  />
                </div>
                <div className="row small">
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={plan.params.terrain}
                      onChange={(e) => updatePlan(plan.ring, { ...plan.params, terrain: e.target.checked })}
                    />
                    <span>{t('⛰️ Seguir el terreno (GSD constante)')}</span>
                  </label>
                </div>
                <div className="row small">
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox" data-testid="cross"
                      checked={!!plan.params.cross}
                      onChange={(e) => updatePlan(plan.ring, { ...plan.params, cross: e.target.checked })}
                    />
                    <span>{t('#️⃣ Doble rejilla (tejados inclinados, 3D)')}</span>
                  </label>
                </div>
                {plan.result.terrain && (
                  <p className="hint">
                    ⛰️ Desnivel del terreno: {plan.result.terrain.rangeM.toFixed(0)} m · alturas{' '}
                    {Math.min(...plan.result.waypoints.map((w) => w.alt)).toFixed(0)}–
                    {Math.max(...plan.result.waypoints.map((w) => w.alt)).toFixed(0)} m
                    {plan.result.terrain.clampedCount > 0 && ` · ⚠️ ${plan.result.terrain.clampedCount} waypoints limitados a 20–120 m`}
                    . <b>Despega junto al primer waypoint</b> (las alturas son relativas a su terreno).
                    {' '}{t('El tope de 120 m se aplica respecto al despegue; comprueba tú la altura sobre el terreno en laderas.')}
                  </p>
                )}
                <div className="plan-stats">
                  <span>📷 {plan.result.photoCount} {t('fotos')}</span>
                  <span>📏 GSD {plan.result.gsdCM.toFixed(1)} cm/px</span>
                  <span>➰ {plan.result.lines} {t('líneas')}</span>
                  <span>🛣️ {(plan.result.distanceM / 1000).toFixed(2)} km</span>
                  <span>⏱️ ~{Math.ceil(plan.result.durationMin)} min</span>
                </div>
                {plan.result.tooMany && (
                  <p className="hint">
                    {t('⚠️ Demasiados waypoints para DJI Fly (máx. 200). Sube la altura o reduce la zona.')}
                  </p>
                )}
                {plan.result.intervalTooShort && (
                  <p className="hint">
                    {t('⚠️ A esta velocidad habría menos de 2 s entre fotos: si vuelas a mano con disparo temporizado, baja la velocidad.')}
                  </p>
                )}
                <p className="hint">
                  {t('Vuelo manual asistido: líneas cada {l} m, disparo temporizado cada {s} s a {v} m/s.', {
                    l: plan.result.lineSpacingM.toFixed(0),
                    s: Math.max(2, Math.floor(plan.result.photoSpacingM / plan.params.speed)),
                    v: plan.params.speed,
                  })}
                </p>
                {plan.result.durationMin > 25 && (
                  <p className="hint">{t('⚠️ Supera una batería (~30 min reales). Divide la zona en dos vuelos.')}</p>
                )}
                <div className="row small">
                  <span>{t('Formato')}</span>
                  <select value={missionFormat} data-testid="mission-format" onChange={(e) => { setMissionFormat(e.target.value); localStorage.setItem('workpulse.missionFormat', e.target.value) }}>
                    <option value="fly-straight">{t('DJI Fly nativo · recto con parada')}</option>
                    <option value="fly-curved">{t('DJI Fly nativo · trazado curvo')}</option>
                    <option value="legacy">{t('Formato anterior (v0.1)')}</option>
                  </select>
                </div>
                <button
                  disabled={plan.result.tooMany}
                  onClick={() => downloadMissionKMZ(current.name, plan.result.waypoints, {
                    ...plan.params,
                    format: missionFormat,
                    altitude: plan.result.terrain
                      ? Math.max(...plan.result.waypoints.map((w) => w.alt))
                      : plan.params.altitude,
                  })}
                >
                  {t('💾 Descargar misión KMZ (DJI Fly)')}
                </button>
                <p className="hint">
                  {t('Instálala en el mando sustituyendo el archivo de una misión creada en DJI Fly. ⚠️ Formato reconstruido a partir de archivos reales de DJI Fly, aún SIN validar en nuestro Mini 4 Pro: haz primero la «prueba 0» (docs/FIELD_TESTS.md) en campo abierto, a baja altura y con el dedo en el botón de pausa. Con «recto con parada», no vuelvas a guardar la misión en el mando: DJI Fly puede desordenar los puntos.')}
                </p>
              </section>
            )}

            {(plan || orbit || fscan) && (
              <section className="block" data-testid="safety">
                <label className="block-label">{t('🛡️ Seguridad de la ruta')}</label>
                <button onClick={runSafetyCheck} disabled={safetyBusy} data-testid="btn-safety">
                  {safetyBusy ? t('Consultando…') : t('🛡️ Comprobar obstáculos, agua y retorno')}
                </button>
                {safety && (
                  <div className={`weather-card weather-${safety.level}`} data-testid="safety-card">
                    <div className="weather-head">
                      {safety.level === 'ok' && t('✅ Sin riesgos detectados en los datos oficiales')}
                      {safety.level === 'warn' && t('⚠️ Revisa estos puntos antes de volar')}
                      {safety.level === 'no' && t('❌ No vueles esta ruta tal cual')}
                    </div>
                    <ul className="weather-reasons">
                      {safety.items.map((it, i) => (
                        <li key={i}>{{ ok: '✅', warn: '⚠️', no: '❌', info: 'ℹ️' }[it.level]} {t(SAFETY_TEXT[it.key], it.params)}</li>
                      ))}
                    </ul>
                    <p className="hint">
                      {t('Comparado con el LiDAR oficial de swisstopo')}{safety.year ? ` (${safety.year})` : ''}. {t('No ve cables finos, grúas ni árboles crecidos desde entonces, y supone que despegas junto al primer punto. Mantén siempre el dron a la vista.')}
                    </p>
                  </div>
                )}
                <p className="hint">
                  {t('Compara la altura del dron en cada metro de la ruta con edificios y árboles reales, busca agua y líneas eléctricas en la zona y te dice a qué altura configurar el regreso a casa (RTH) en DJI Fly.')}
                </p>
              </section>
            )}

            {fscan && (
              <section className="block plan-panel" data-testid="fscan-panel">
                <label className="block-label">
                  {t('🧱 Barrido de fachada')}
                  <button className="mini" onClick={clearFscan}>{t('✕ quitar')}</button>
                </label>
                <div className="row small">
                  <span>{t('Distancia al muro')}: <b>{fscan.params.distance} m</b></span>
                  <input type="range" min="3" max="20" step="1" value={fscan.params.distance}
                    onChange={(e) => updateFscan(fscan.a, fscan.b, { ...fscan.params, distance: +e.target.value })} />
                </div>
                <div className="row small">
                  <span>{t('Altura de la fachada')}: <b>{fscan.params.heightM} m</b></span>
                  <input type="range" min="3" max="30" step="1" value={fscan.params.heightM}
                    onChange={(e) => updateFscan(fscan.a, fscan.b, { ...fscan.params, heightM: +e.target.value })} />
                </div>
                <div className="row small">
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="checkbox" checked={fscan.params.flip} data-testid="fscan-flip"
                      onChange={(e) => updateFscan(fscan.a, fscan.b, { ...fscan.params, flip: e.target.checked })} />
                    <span>{t('Volar por el otro lado de la línea')}</span>
                  </label>
                </div>
                <div className="plan-stats">
                  <span>📷 {fscan.result.photoCount} {t('fotos')}</span>
                  <span>📏 {(fscan.result.gsdCM * 10).toFixed(1)} mm/px</span>
                  <span>↔ {fscan.result.lengthM.toFixed(1)} m</span>
                  <span>≡ {fscan.result.rows} {t('franjas')}</span>
                  <span>⏱️ ~{Math.ceil(fscan.result.durationMin)} min</span>
                </div>
                {fscan.result.tooMany && <p className="hint">{t('⚠️ Demasiados waypoints (máx. 200). Aléjate del muro o divide la fachada.')}</p>}
                <button disabled={fscan.result.tooMany} data-testid="fscan-kmz"
                  onClick={() => downloadMissionKMZ(`${current.name}-fachada`, fscan.result.waypoints, { altitude: fscan.result.maxAlt, speed: fscan.params.speed, format: missionFormat })}>
                  {t('💾 Descargar misión de fachada (KMZ)')}
                </button>
                <p className="hint">
                  {t('Los puntos del mapa son la trayectoria del dron, a la distancia elegida del muro. ⚠️ Vuelo cerca de un edificio: comprueba que no haya árboles, cables ni balcones en esa franja, y que la franja más baja (2,5 m) esté libre. Misión sin validar en vuelo real; a mano, vuela las mismas franjas con disparo temporizado.')}
                </p>
              </section>
            )}

            {orbit && (
              <section className="block plan-panel">
                <label className="block-label">
                  {t('🏠 Órbita de fachadas')}
                  <button className="mini" onClick={clearOrbit}>{t('✕ quitar')}</button>
                </label>
                <div className="row small">
                  <span>{t('Radio:')} <b>{orbit.params.radius} m</b></span>
                  <input
                    type="range" min="8" max="40" step="1"
                    value={orbit.params.radius}
                    onChange={(e) => updateOrbit(orbit.center, { ...orbit.params, radius: +e.target.value })}
                  />
                </div>
                <div className="row small">
                  <span>{t('Altura edificio:')} <b>{orbit.params.buildingHeightM} m</b></span>
                  <input
                    type="range" min="3" max="25" step="1"
                    value={orbit.params.buildingHeightM}
                    onChange={(e) => updateOrbit(orbit.center, { ...orbit.params, buildingHeightM: +e.target.value })}
                  />
                </div>
                <div className="row small">
                  <span>{t('Fotos por vuelta:')} <b>{orbit.params.photosPerOrbit}</b></span>
                  <input
                    type="range" min="12" max="36" step="4"
                    value={orbit.params.photosPerOrbit}
                    onChange={(e) => updateOrbit(orbit.center, { ...orbit.params, photosPerOrbit: +e.target.value })}
                  />
                </div>
                <div className="plan-stats">
                  <span>📷 {orbit.result.photoCount} {t('fotos')}</span>
                  <span>📏 {orbit.result.gsdCM.toFixed(1)} cm/px {t('en fachada')}</span>
                  <span>⏱️ ~{Math.ceil(orbit.result.durationMin)} min</span>
                </div>
                <p className="hint">
                  Niveles: {orbit.result.levels.map((l) => `${l.alt} m (cámara ${l.pitch}°)`).join(' · ')}
                </p>
                {orbit.result.tooMany && (
                  <p className="hint">{t('⚠️ Demasiados waypoints (máx. 200). Baja las fotos por vuelta.')}</p>
                )}
                <button
                  disabled={orbit.result.tooMany}
                  onClick={() => downloadMissionKMZ(`${current.name}-orbita`, orbit.result.waypoints, {
                    altitude: orbit.result.maxAlt, speed: orbit.params.speed, format: missionFormat,
                  })}
                >
                  {t('💾 Descargar misión órbita (KMZ)')}
                </button>
                <p className="hint">
                  ⚠️ Comprueba que el radio libra árboles y cables — el drone vuela
                  el círculo completo a las 3 alturas mirando siempre al edificio.
                  Con radio ≤ 20 m y GCP consigues detalle de ventanas y puertas
                  a 1–3 cm/px.
                </p>
              </section>
            )}

            <section className="block">
            <label className="block-label">{t('Verificación en campo')}</label>
            <label className="filebtn">
              {t('📷 Verificar cobertura del vuelo')}
              <input type="file" accept="image/jpeg" multiple hidden onChange={onCoverageFiles} />
            </label>
            <label className="filebtn" title={t('Muestra las etiquetas que el dron escribe en la foto. No se envía nada: se lee en tu dispositivo.')}>
              {t('🔎 Ver metadatos de una foto')}
              <input type="file" accept="image/jpeg" hidden onChange={onMetaFile} data-testid="meta-file" />
            </label>
            <p className="hint">
              Selecciona las fotos recién sacadas: el mapa muestra dónde disparó
              el drone, y la app mide el <b>solape real</b>, busca <b>huecos</b> y
              detecta <b>fotos borrosas</b> — todo <b>antes de irte del sitio</b>.
            </p>
            {qa && (
              <div className={`weather-card weather-${qa.track?.level ?? 'warn'}`}>
                <div className="weather-head">
                  {(!qa.track || qa.track.level === 'warn') && '⚠️ Revisable antes de procesar'}
                  {qa.track?.level === 'ok' && '✅ Vuelo apto para procesar'}
                  {qa.track?.level === 'no' && '❌ Solape insuficiente — repite el vuelo'}
                </div>
                {qa.track ? (
                  <div className="weather-data">
                    <span>📷 {qa.photoCount} fotos</span>
                    <span>🔁 solape {Math.round(qa.track.avgOverlap * 100)}%</span>
                    <span>min {Math.round(qa.track.minOverlap * 100)}%</span>
                    {qa.track.avgAltM != null && <span>⬆️ {qa.track.avgAltM.toFixed(0)} m</span>}
                  </div>
                ) : (
                  <p className="hint">No se pudo derivar el solape (pocas fotos o sin patrón de rejilla).</p>
                )}
                {qa.track?.gaps.length > 0 && (
                  <ul className="weather-reasons">
                    {qa.track.gaps.map((g, i) => (
                      <li key={i}>🕳️ Hueco tras {g.after}: {g.distM.toFixed(0)} m entre fotos ({Math.round(g.overlap * 100)}% solape)</li>
                    ))}
                  </ul>
                )}
                {qa.blurry.length > 0 && (
                  <ul className="weather-reasons">
                    {qa.blurry.slice(0, 6).map((b, i) => (
                      <li key={i}>😵‍💫 Posible borrosa: {b.name}</li>
                    ))}
                    {qa.blurry.length > 6 && <li>… y {qa.blurry.length - 6} más</li>}
                  </ul>
                )}
                {qa.blurry.length === 0 && qa.track && (
                  <p className="hint">Nitidez uniforme en todas las fotos ✅</p>
                )}
                {(qa.over?.length > 0 || qa.under?.length > 0) && (
                  <ul className="weather-reasons">
                    {qa.over.length > 0 && <li>🔆 {t('{n} foto(s) sobreexpuestas (zonas quemadas)', { n: qa.over.length })}: {qa.over.slice(0, 3).join(', ')}{qa.over.length > 3 ? '…' : ''}</li>}
                    {qa.under.length > 0 && <li>🌑 {t('{n} foto(s) subexpuestas (demasiado oscuras)', { n: qa.under.length })}: {qa.under.slice(0, 3).join(', ')}{qa.under.length > 3 ? '…' : ''}</li>}
                  </ul>
                )}
                {(qa.model || qa.avgPitch != null) && (
                  <p className="hint">
                    {qa.model && <>📷 {t('Cámara')}: {qa.model} · </>}
                    {qa.avgPitch != null && <>{t('inclinación media de cámara')} {qa.avgPitch.toFixed(0)}° ({t('−90° = vertical')})</>}
                  </p>
                )}
                {qa.noGPS > 0 && <p className="hint">⚠️ {qa.noGPS} foto(s) sin GPS excluidas.</p>}
              </div>
            )}

            <label className="block-label">{t('📒 Libro de vuelos')} ({(current.flights ?? []).length})</label>
            <label className="filebtn">
              {t('📒 Importar registro de vuelo (CSV)')}
              <input type="file" accept=".csv,text/csv" hidden onChange={onFlightLog} />
            </label>
            {(current.flights ?? []).length > 0 && (
              <>
                <ul className="list">
                  {(current.flights ?? []).map((fl) => (
                    <li key={fl.id}>
                      <span className="mrow">
                        📒 {fl.date} · {fmtDuration(fl.durationS)} · {(fl.distanceM / 1000).toFixed(2)} km
                        {fl.maxAltM != null ? ` · ${fl.maxAltM.toFixed(0)} m` : ''}
                      </span>
                      <button className="del" onClick={() => updateCurrent((p) => {
                        p.flights = (p.flights ?? []).filter((x) => x.id !== fl.id)
                        return p
                      })}>✕</button>
                    </li>
                  ))}
                </ul>
                <button onClick={() => exportLogbookCSV(current.flights, current.name)}>
                  {t('💾 Exportar libro de vuelos (CSV)')}
                </button>
              </>
            )}
            <p className="hint">
              {t('Importa el CSV de Airdata/Litchi/registro de vuelo — se dibuja la traza y se registra duración, altura y distancia. Útil como libro de vuelos del operador.')}
            </p>
            </section>
          </>
        )}

        {tab === 'process' && (
          <section className="block">
            <label className="block-label">{t('Fotos del vuelo → orto + DSM')}</label>
            <ProcessPanel
              projectName={current.name}
              onLoadOrtho={(buf) => mapRef.current.loadOrtho(buf)}
              onLoadDSM={(buf) => mapRef.current.loadDSM(buf)}
              onStatus={setStatus}
            />
            <label className="block-label">{t('O carga GeoTIFF a mano')}</label>
            <label className="filebtn">
              {t('🗺️ Ortomosaico (GeoTIFF)')}
              <input type="file" accept=".tif,.tiff" onChange={onOrthoFile} hidden />
            </label>
            <label className="filebtn">
              {t('⛰️ DSM (GeoTIFF)')}
              <input type="file" accept=".tif,.tiff" onChange={onDSMFile} hidden />
            </label>
            <label className="filebtn">
              {t('⏮️ DSM del vuelo anterior (comparar)')}
              <input
                type="file" accept=".tif,.tiff" hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    await mapRef.current.loadDSMPrev(await f.arrayBuffer())
                  } catch (err) {
                    setStatus('Error al cargar el DSM anterior: ' + err.message)
                  }
                  e.target.value = ''
                }}
              />
            </label>
            <div className="row small">
              <span>{t('Opacidad orto')}</span>
              <input
                type="range" min="0" max="1" step="0.05" defaultValue="1"
                onChange={(e) => mapRef.current?.setOrthoOpacity(parseFloat(e.target.value))}
              />
            </div>

            <label className="block-label">{t('🇨🇭 Terreno oficial — sin volar')}</label>
            <button onClick={() => loadOfficialTerrain('dsm')}>
              {t('🏔️ Cargar terreno oficial (vista actual)')}
            </button>
            <button onClick={() => loadOfficialTerrain('prev')}>
              {t('🏔️→⏮️ Terreno oficial como base de comparación')}
            </button>
            <button onClick={() => loadOfficialTerrain('dsm', 'surface')} data-testid="btn-surface">
              {t('🏘️ Superficie oficial CON edificios (0.5 m)')}
            </button>
            <p className="hint">
              {t('swissSURFACE3D (LiDAR oficial, 0.5 m/px): tejados, edificios y árboles sin volar. Acerca el mapa a la casa (máx. 0.6 km²; ~13 MB por km²). Es un vuelo LiDAR de hace unos años: no refleja obras recientes.')}
            </p>
            <p className="hint">
              swissALTI3D (2 m/px): mide volúmenes, perfiles y 3D en cualquier
              punto de Suiza <b>sin necesidad de vuelo</b>. O cárgalo como base
              y compara tu vuelo contra el terreno oficial (🔥 mapa de calor)
              para ver acopios, edificios o excavaciones nuevas.
            </p>

            <label className="block-label">{t('Interiores / cámara 360°')}</label>
            <a className="filebtn applink" href="./360/">
              {t('📷 Abrir Workpulse 360 ↗')}
            </a>
            <p className="hint">
              {t('La medición con cámaras 360° (Insta360) es una app aparte, hecha para espacios interiores.')}
            </p>
          </section>
        )}

        {tab === 'measure' && (
          <>
            <RoofPanel
              roof={current.roof}
              projectName={current.name}
              active={tool === 'roof'}
              onChange={(mut) => updateCurrent((p) => { p.roof = mut(structuredClone(p.roof ?? { facets: [], wastePct: 10, prices: {}, counts: {} })); return p })}
              onStatus={setStatus}
              onHouse={exportHouse3D}
            />

            <section className="block">
              <label className="block-label">{t('Análisis del terreno (DSM)')}</label>
            <button
              onClick={() => {
                if (mapRef.current?.getDSM()) setShow3D(true)
                else setStatus('⚠️ Carga primero un DSM para ver el terreno en 3D.')
              }}
            >
              {t('🧊 Vista 3D del terreno')}
            </button>
            <button
              onClick={() => {
                const res = mapRef.current?.toggleDiffHeatmap()
                if (res === undefined) {
                  setStatus('⚠️ Carga el DSM actual y el del vuelo anterior para el mapa de calor.')
                } else if (res === null) {
                  setStatus('Mapa de calor retirado.')
                } else {
                  setStatus(`🔥 Cambios entre vuelos: de ${res.minDz.toFixed(1)} m (azul, retirado) a +${res.maxDz.toFixed(1)} m (rojo, añadido).`)
                }
              }}
            >
              {t('🔥 Mapa de calor de cambios')}
            </button>
              {dsmInfo && (
                <p className="hint" data-testid="dsm-info">
                  💾 {t('Modelo de este proyecto')}: <b>{dsmInfo}</b>{' '}
                  <button className="mini" onClick={forgetDSM}>{t('✕ quitar')}</button>
                </p>
              )}
              <button onClick={toggleContours} data-testid="btn-contours">
                {contours ? t('〰️ Quitar curvas de nivel') : t('〰️ Curvas de nivel')}
              </button>
              <button onClick={toggleSlope} data-testid="btn-slope">
                {slopeOn ? t('📐 Quitar mapa de pendientes') : t('📐 Mapa de pendientes')}
              </button>
              <button onClick={runHeightCheck} data-testid="btn-zcheck">{t('🎯 Control de cotas (RMSE)')}</button>
              {zCheck && (
                <div className="weather-card" data-testid="zcheck">
                  <div className="weather-data">
                    <span>RMSE <b>{(zCheck.rmseM * 100).toFixed(1)} cm</b></span>
                    <span>{t('sesgo')} {(zCheck.meanM * 100).toFixed(1)} cm</span>
                    <span>{t('máx')} {(zCheck.maxAbsM * 100).toFixed(1)} cm</span>
                    <span>LE95 ≈ {(zCheck.le95M * 100).toFixed(0)} cm</span>
                  </div>
                  <table className="spec-table">
                    <tbody>
                      {zCheck.rows.slice(0, 12).map((r, i) => (
                        <tr key={i}><td>{r.name}</td><td>{r.known.toFixed(2)} → {r.model.toFixed(2)} m</td><td>{r.dz >= 0 ? '+' : ''}{(r.dz * 100).toFixed(1)} cm</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="hint">
                    {t('Diferencia entre la cota conocida de cada punto y la del modelo en ese sitio. Solo mide la exactitud real si esos puntos NO se usaron para georreferenciar el modelo, y con menos de 5 puntos es solo orientativo.')}
                    {zCheck.skipped > 0 && ` ${zCheck.skipped} ${t('punto(s) sin cota o fuera del modelo')}.`}
                  </p>
                </div>
              )}
              {contours && (
                <p className="hint">
                  {t('Equidistancia')} {contours.interval} m · {contours.contours.length} {t('curvas')} ({contours.minZ.toFixed(1)}–{contours.maxZ.toFixed(1)} m). {t('Se incluyen en el 🏗️ DXF 3D (capa CURVAS).')}
                </p>
              )}

            <label className="block-label">{t('☀️ Sol y sombras')}</label>
            <div className="row small">
              <span>{t('Hora')}: <b>{shadowHour != null ? `${shadowHour}:00` : '—'}</b></span>
              <input
                type="range" min="5" max="21" step="1"
                value={shadowHour ?? 12}
                onChange={(e) => updateShadow(+e.target.value)}
              />
            </div>
            <button onClick={() => { if (shadowHour == null) updateShadow(12); else clearShadow() }}>
              {shadowHour != null ? t('☀️ Quitar sombras') : t('☀️ Ver sombras del terreno')}
            </button>
            <p className="hint">
              {t('Proyecta las sombras del DSM a la hora elegida (hoy) — ve qué techos y zonas reciben sol. Requiere un DSM cargado.')}
            </p>
            </section>

            <section className="block grow" data-tour="lists">
              <label className="block-label">{t('Mediciones')} ({current.measurements.length})</label>
              <ul className="list">
                {current.measurements.map((m) => (
                  <li key={m.id} className={m.type === 'distance' && m.result.profile ? 'with-chart' : ''}>
                    <div className="mitem">
                      <span className="mrow">
                        {m.type === 'distance' && `📏 ${fmtDistance(m.result.lengthM)}${
                          m.result.elevGainM != null
                            ? ` · ↗${m.result.elevGainM.toFixed(0)}m ↘${m.result.elevLossM.toFixed(0)}m`
                            : ''
                        }`}
                        {m.type === 'area' && `⬛ ${fmtArea(m.result.areaM2)}`}
                        {m.type === 'volume' && (m.result.baseModeUsed === 'diff'
                          ? `⏮️ Δ ${fmtVolume(m.result.volumeM3)} (＋${fmtVolume(m.result.fillM3)} −${fmtVolume(m.result.cutM3)})`
                          : m.result.baseModeUsed === 'design'
                            ? `🎯 ${t('Desmonte')} ${fmtVolume(m.result.cutM3)} / ${t('Terraplén')} ${fmtVolume(m.result.fillM3)}`
                            : `⛰️ ${fmtVolume(m.result.fillM3)}${
                                m.result.baseModeUsed === 'swissALTI3D' ? ' 🇨🇭' : ''
                              }`)}
                      </span>
                      {m.type === 'distance' && m.result.profile && (
                        <ProfileChart profile={m.result.profile} />
                      )}
                    </div>
                    <button className="del" onClick={() => deleteMeasurement(m.id)}>✕</button>
                  </li>
                ))}
                {current.measurements.length === 0 && (
                  <li className="muted">{t('Sin mediciones todavía.')}</li>
                )}
              </ul>

              <label className="block-label">{t('Puntos GPS')} ({current.points.length})</label>
              <ul className="list">
                {current.points.map((p) => {
                  const lv95 = isInSwitzerland(p.lng, p.lat) ? wgs84ToLV95(p.lng, p.lat) : null
                  return (
                    <li key={p.id}>
                      <span className="mrow" title={`${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`}>
                        📍 {p.label} — {lv95
                          ? `LV95 ${lv95.e.toFixed(1)}/${lv95.n.toFixed(1)}`
                          : `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}
                        {p.elev != null && ` · ${p.elev.toFixed(1)} m`}
                      </span>
                      <button className="del" onClick={() => deletePoint(p.id)}>✕</button>
                    </li>
                  )
                })}
                {current.points.length === 0 && <li className="muted">{t('Sin puntos todavía.')}</li>}
              </ul>

              <label className="block-label">
                {t('Puntos de control GCP')} ({current.gcps.length})
                <span>
                  <button className="mini" onClick={addGCP}>{t('+ añadir')}</button>{' '}
                  <button className="mini" onClick={() => setShowGcpEditor(true)}>{t('🎯 editor')}</button>
                </span>
              </label>
              <ul className="list">
                {current.gcps.map((g) => (
                  <li key={g.id}>
                    <span className="mrow">🎯 {g.name} — {g.lat.toFixed(5)}, {g.lng.toFixed(5)}, {g.elev} m</span>
                  </li>
                ))}
                {current.gcps.length === 0 && (
                  <li className="muted">{t('Sin GCP. Necesarios para precisión topográfica.')}</li>
                )}
              </ul>
            </section>
          </>
        )}

        {tab === 'deliver' && (
          <>
            <section className="block">
              <label className="block-label">
                {t('🏢 Planos de fachada')} ({(current.facades ?? []).length})
                <button className="mini" onClick={() => setFacadeEditing('new')}>{t('✏️ nuevo')}</button>
              </label>
              <ul className="list">
                {(current.facades ?? []).map((f) => (
                  <li key={f.id}>
                    <span className="mrow" style={{ cursor: 'pointer' }} onClick={() => setFacadeEditing(f)}>
                      🏢 {f.name} · {f.elements.filter((e) => e.type === 'rect').length} huecos
                      {f.metersPerPx ? ' · 📏✅' : ' · sin escala'}
                    </span>
                    <button
                      className="del"
                      onClick={() => updateCurrent((p) => {
                        p.facades = (p.facades ?? []).filter((x) => x.id !== f.id)
                        return p
                      })}
                    >
                      ✕
                    </button>
                  </li>
                ))}
                {(current.facades ?? []).length === 0 && (
                  <li className="muted">{t('Alzados acotados desde fotos de fachada (vuelo 🏠).')}</li>
                )}
              </ul>

              <label className="block-label">
                {t('📋 Inspecciones')} ({(current.inspections ?? []).length})
                <button className="mini" onClick={() => setInspectionEditing('new')}>{t('✏️ nuevo')}</button>
              </label>
              <ul className="list">
                {(current.inspections ?? []).map((ins) => (
                  <li key={ins.id}>
                    <span className="mrow" style={{ cursor: 'pointer' }} onClick={() => setInspectionEditing(ins)}>
                      📋 {ins.name} · {ins.defects.length} {t('defectos')}
                    </span>
                    <button
                      className="del"
                      onClick={() => updateCurrent((p) => {
                        p.inspections = (p.inspections ?? []).filter((x) => x.id !== ins.id)
                        return p
                      })}
                    >
                      ✕
                    </button>
                  </li>
                ))}
                {(current.inspections ?? []).length === 0 && (
                  <li className="muted">{t('Informe de defectos con fotos anotadas (tejados, fachadas).')}</li>
                )}
              </ul>
            </section>

            <section className="block export" data-tour="export">
              <label className="block-label">{t('Exportar')}</label>
              <div className="tools">
                <button onClick={() => exportGeoJSON(current)}>GeoJSON</button>
                <button onClick={() => exportGPX(current)}>GPX</button>
                <button onClick={() => exportKML(current)}>KML</button>
                <button onClick={() => exportPointsCSV(current)}>{t('CSV puntos')}</button>
                <button onClick={() => exportGCP(current)}>{t('Lista GCP')}</button>
                <button onClick={exportCAD} title="DXF 3D con terreno, mediciones y puntos — ArchiCAD, Vectorworks, AutoCAD, BricsCAD">
                  {t('🏗️ DXF 3D (CAD)')}
                </button>
                <button onClick={exportCADPackage} data-testid="btn-cadpack" title="ZIP con DXF 3D, nube XYZ, sólido STL y un LEEME con el desplazamiento de origen y los pasos de importación">
                  {t('📦 Paquete CAD (Archicad / Vectorworks)')}
                </button>
                <button onClick={exportXYZ} title="Nube de puntos XYZ del terreno en LV95 absoluto — ArchiCAD, Vectorworks, CloudCompare">
                  {t('☁️ Nube XYZ')}
                </button>
                <button onClick={exportSitePlan} title="Plano de situación a escala (1:200/1:500/1:1000) con fondo del catastro oficial, tus mediciones, norte, barra de escala y datos del edificio (GWR) — para solicitudes de obra">
                  {t('🗺️ Situationsplan')}
                </button>
                <button onClick={() => openPrintableReport(current) || setStatus('El navegador bloqueó la ventana del informe.')}>
                  {t('🖨️ Informe')}
                </button>
                <button onClick={backupProject} title="Descarga el proyecto completo como archivo JSON">
                  {t('💾 Copia')}
                </button>
                <label className="filebtn" style={{ flex: 1, padding: '8px 10px' }} title="Restaura un proyecto desde su copia JSON">
                  {t('📂 Restaurar')}
                  <input type="file" accept=".json" hidden onChange={restoreProject} />
                </label>
              </div>
            </section>

            <section className="block">
              <label className="block-label">{t('🖨️ Maqueta para impresión 3D')}</label>
              <div className="row small">
                <span>{t('Escala')}</span>
                <select value={stlOpts.scale} onChange={(e) => setStlOpts((o) => ({ ...o, scale: +e.target.value }))}>
                  <option value={0}>{t('Automática (cama 250 mm)')}</option>
                  {PRINT_SCALES.map((s) => <option key={s} value={s}>1:{s}</option>)}
                </select>
              </div>
              <div className="row small">
                <span>{t('Exageración vertical')}</span>
                <select value={stlOpts.zExag} onChange={(e) => setStlOpts((o) => ({ ...o, zExag: +e.target.value }))}>
                  {[1, 1.5, 2, 3].map((z) => <option key={z} value={z}>×{z}</option>)}
                </select>
              </div>
              <button onClick={printModel} data-testid="btn-stl">{t('🖨️ Descargar maqueta STL')}</button>
              <p className="hint">
                {t('Convierte el DSM cargado (vuelo, terreno oficial o superficie oficial con edificios) en un sólido cerrado con base, en milímetros, listo para Bambu Studio / OrcaSlicer.')}
              </p>
            </section>
          </>
        )}
      </aside>

      <main className="stage" data-tour="map">
        <MapView ref={mapRef} tool={tool} onDraw={handleDraw} onStatus={setStatus} onDSMChange={onDSMChange} />
        {isDrawingTool && (
          <div className="draw-toolbar">
            <button onClick={() => mapRef.current?.undoVertex()} title="Deshacer último punto (Retroceso)">
              {t('↩️ Deshacer punto')}
            </button>
            <button onClick={() => mapRef.current?.finishDraw()} title="Terminar con los puntos puestos (Enter)">
              {t('✔️ Terminar')}
            </button>
            <button onClick={() => mapRef.current?.cancelDraw(tool)} title="Borrar todo y empezar de nuevo (Esc)">
              {t('🗑️ Reiniciar')}
            </button>
            <button onClick={() => setTool('pan')} title="Salir del modo dibujo">
              {t('✕ Salir')}
            </button>
          </div>
        )}
        {metaDump && (
          <div className="home-overlay" data-testid="meta-dump" onMouseDown={(e) => e.target === e.currentTarget && setMetaDump(null)}>
            <div className="home" style={{ maxWidth: 720 }}>
              <button className="home-close" onClick={() => setMetaDump(null)}>✕</button>
              <h2 style={{ marginTop: 0 }}>{t('🔎 Metadatos de la foto')}</h2>
              <p className="hint">{t('Leído en tu dispositivo; no se ha enviado nada. Contiene las coordenadas de la foto: cópialo solo si quieres compartirlo.')}</p>
              <textarea readOnly value={metaDump} style={{ width: '100%', height: 320, fontFamily: 'monospace', fontSize: 12 }} />
              <div className="home-foot">
                <button className="mini home-go" onClick={() => navigator.clipboard?.writeText(metaDump).then(() => setStatus(t('📋 Metadatos copiados.')))}>{t('📋 Copiar')}</button>
              </div>
            </div>
          </div>
        )}
        {autoB && (
          <div className="intel-card" data-testid="autob">
            <div className="intel-head">
              <b>{t('🏡 Casa automática')}</b>
              <span><button className="mini" onClick={closeAutoBuilding}>✕</button></span>
            </div>
            {autoB.info?.address && <div className="intel-row"><b>{autoB.info.address}</b>{autoB.info.municipality ? ` · ${autoB.info.municipality}` : ''}{autoB.info.floors ? ` · ${autoB.info.floors} ${t('plantas')}` : ''}</div>}
            <div className="intel-row">
              {t('Superficie de planta')}: <b>{autoB.metrics.areaM2.toFixed(1)} m²</b> · {t('Perímetro')}: {autoB.metrics.perimeterM.toFixed(1)} m
            </div>
            <div className="intel-row">
              {t('Largo × ancho')}: <b>{autoB.metrics.lengthM.toFixed(2)} × {autoB.metrics.widthM.toFixed(2)} m</b>
            </div>
            <div className="intel-row">
              {t('Lados')}: {autoB.metrics.sides.filter((x) => x.lengthM >= 1).map((x) => x.lengthM.toFixed(2)).join(' · ')} m
            </div>
            {autoB.parcel && (
              <div className="intel-row">{t('Parcela')} {autoB.parcel.number}{autoB.parcel.areaM2 ? ` · ${autoB.parcel.areaM2} m²` : ''}</div>
            )}
            <div className="intel-row" data-testid="autob-heights">
              {autoB.heightsState === 'loading' && t('Calculando alturas con el modelo oficial…')}
              {autoB.heightsState === 'none' && t('Alturas no disponibles en este punto.')}
              {autoB.heights?.parts && (
                <>
                  {t('Cuerpo principal')} (≈ {autoB.heights.parts.main.areaM2.toFixed(0)} m²): {t('Cumbrera')} <b>≈ {autoB.heights.parts.main.ridgeM.toFixed(1)} m</b> · {t('Tejado sobre el muro')} ≈ {autoB.heights.parts.main.roofLowM.toFixed(1)} m<br />
                  {t('Cuerpo bajo (anexo o terraza)')} (≈ {autoB.heights.parts.low.areaM2.toFixed(0)} m²): <b>≈ {autoB.heights.parts.low.heightM.toFixed(1)} m</b><br />
                  {t('Punto más alto')}: ≈ {autoB.heights.topM.toFixed(1)} m
                  {' · '}{t('Desnivel del terreno')}: {(autoB.heights.groundMaxZ - autoB.heights.groundMinZ).toFixed(1)} m
                </>
              )}
              {autoB.heights && !autoB.heights.parts && (
                <>
                  {t('Cumbrera')}: <b>≈ {autoB.heights.ridgeM.toFixed(1)} m</b>
                  {autoB.heights.wallTopM != null && <> · {t('Tejado sobre el muro')}: ≈ {autoB.heights.wallTopM.toFixed(1)} m</>}
                  {' · '}{t('Punto más alto')}: ≈ {autoB.heights.topM.toFixed(1)} m
                  {' · '}{t('Desnivel del terreno')}: {(autoB.heights.groundMaxZ - autoB.heights.groundMinZ).toFixed(1)} m
                </>
              )}
            </div>
            <div className="intel-row">
              <button className="mini" onClick={saveAutoBuilding}>{t('💾 Guardar superficie')}</button>{' '}
              <button className="mini" onClick={planAutoBuilding} data-testid="autob-plan">{t('🛫 Vuelo de control')}</button>
            </div>
            <div className="intel-row"><small>
              {t('Huella: medición oficial (geodienste.ch)')}{autoB.quality ? `, ${autoB.quality}` : ''}. {t('Es el muro a nivel del suelo: sin aleros ni balcones.')}{' '}
              {t('Alturas: estimación con el LiDAR oficial')}{autoB.year ? ` ${autoB.year}` : ''} {t('(± 0,3 m; árboles y chimeneas cuentan). Orientativo.')}{' '}
              {t('La foto aérea no es del todo vertical: el tejado puede verse desplazado respecto al contorno. El contorno es lo correcto.')}
            </small></div>
          </div>
        )}
        {intel && (
          <div className="intel-card">
            <div className="intel-head">
              <b>{t('🧠 Radiografía del terreno')}</b>
              <span>
                <button className="mini" onClick={printIntel}>{t('🖨️ PDF')}</button>{' '}
                <button className="mini" onClick={() => setIntel(null)}>✕</button>
              </span>
            </div>
            <div className="intel-row">📍 LV95 {intel.e.toFixed(1)} / {intel.n.toFixed(1)} · {intel.heightM != null ? `${intel.heightM.toFixed(1)} m s.n.m.` : ''}</div>
            <div className="intel-row">
              {intel.droneZones.length
                ? intel.droneZones.map((z, i) => (
                    <div key={i} className="intel-no">🚫 {z.name}{z.restriction ? ` — ${z.restriction}` : ''}</div>
                  ))
                : <span className="intel-ok">{t('✅ Sin restricciones de drones registradas aquí')}</span>}
            </div>
            {intel.wildZones?.length > 0 && intel.wildZones.map((z, i) => (
              <div key={`w${i}`} className="intel-row">
                <span className="intel-no">🦌 {z.name}{z.period ? ` · protección ${z.period}` : ''}{z.binding ? ' · vinculante' : ''}</span>
              </div>
            ))}
            {intel.bln && (
              <div className="intel-row">
                🏞️ Paisaje protegido BLN: {intel.bln.name}
                {intel.bln.objNr ? ` (n.º ${intel.bln.objNr})` : ''}
              </div>
            )}
            {intel.building && (
              <div className="intel-row">
                🏘️ {intel.building.address ?? 'Edificio'}
                {intel.building.yearBuilt ? ` · ${t('construido')} ${intel.building.yearBuilt}` : ''}
                {intel.building.parcel ? ` · ${t('parcela')} ${intel.building.parcel}` : ''}
                {intel.building.areaM2 ? ` · ${intel.building.areaM2} m²` : ''}
              </div>
            )}
            <div className="intel-row">
              🏗️ {intel.bauzone
                ? `${intel.bauzone.tipo ?? 'Zona de construcción'} · ${intel.bauzone.municipio ?? ''} (${intel.bauzone.canton ?? ''})`
                : t('Fuera de zona de construcción registrada')}
            </div>
            {intel.oereb?.available && intel.oereb.restrictions.length > 0 && (
              <div className="intel-row">
                ⚖️ {t('Restricciones legales (ÖREB)')}:
                {intel.oereb.restrictions.slice(0, 4).map((r, i) => (
                  <div key={i} className="intel-sub">
                    · {getLang() === 'de' ? r.themeLabel.de : r.themeLabel.es}{r.text ? ` — ${r.text}` : ''}
                  </div>
                ))}
              </div>
            )}
            {intel.solar && (
              <div className="intel-row">
                ☀️ Techo: {intel.solar.klasseText} · {intel.solar.areaM2?.toFixed(0)} m² ·{' '}
                {Math.round(intel.solar.yearlyKWh ?? 0).toLocaleString('es-CH')} kWh/año
              </div>
            )}
            {intel.hazard && (
              <div className="intel-row">
                <span className={intel.hazard.rank <= 1 ? 'intel-no' : intel.hazard.rank === 4 ? 'intel-ok' : ''}>
                  ⚠️ {t('Peligros naturales (mapa cantonal)')}: <b>{t(HAZARD_LABEL[intel.hazard.level])}</b>
                  {Object.entries(intel.hazard.processes).filter(([, v]) => v).map(([k]) => ` · ${t(HAZARD_PROC[k])}`).join('')}
                </span>
              </div>
            )}
            {(intel.soilClass || intel.radonPct != null || intel.geology) && (
              <div className="intel-row">
                🪨 {intel.geology?.litho ?? intel.geology?.description ?? ''}
                {intel.soilClass ? ` · ${t('Clase de terreno sísmico (SIA 261)')}: ${intel.soilClass}` : ''}
                {intel.radonPct != null ? ` · ${t('radón')}: ${intel.radonPct} %` : ''}
              </div>
            )}
            {(intel.isos || intel.heritage?.length > 0) && (
              <div className="intel-row">
                🏛️ {intel.isos ? `ISOS ${intel.isos.name} (${t('sitio protegido a menos de 500 m')})` : ''}
                {intel.heritage?.length > 0 ? ` · ${t('Bienes culturales KGS')}: ${intel.heritage.map((h) => h.name).join(', ')}` : ''}
              </div>
            )}
            {intel.weather && (
              <div className="intel-row">
                {intel.weather.verdict.level === 'ok' ? '✅' : intel.weather.verdict.level === 'warn' ? '⚠️' : '❌'}{' '}
                💨 {intel.weather.windMS.toFixed(1)} m/s · 🌡️ {intel.weather.tempC.toFixed(0)} °C · ☀️ {intel.weather.sunElev.toFixed(0)}°
                {intel.weather.windows.length > 0 && ` · mejores horas: ${intel.weather.windows.join(', ')}`}
              </div>
            )}
            {intel.live && (
              <div className="intel-row">
                📡 {intel.live.station.name} ({intel.live.distanceKM.toFixed(0)} km
                {intel.live.data.ageMin != null && `, hace ${intel.live.data.ageMin} min`}):{' '}
                💨 {intel.live.data.windMS.toFixed(1)} m/s
                {intel.live.data.gustMS != null && ` · rachas ${intel.live.data.gustMS.toFixed(1)}`}
                {intel.live.data.tempC != null && ` · ${intel.live.data.tempC.toFixed(1)} °C`}
              </div>
            )}
          </div>
        )}
        {status && <div className="status">{status}</div>}
        {show3D && (
          <Dsm3DView georaster={mapRef.current.getDSM()} onClose={() => setShow3D(false)} />
        )}
        {swiss3D && <Swiss3DView center={swiss3D} onClose={() => setSwiss3D(null)} />}
        {showManual && (
          <Manual onClose={() => setShowManual(false)} onAction={onManualAction} />
        )}
        {facadeEditing && (
          <FacadeEditor
            projectName={current.name}
            facade={facadeEditing === 'new' ? null : facadeEditing}
            onSave={(f) => {
              if (!f.elements.length && !f.metersPerPx) return // nada que guardar
              updateCurrent((p) => {
                const rest = (p.facades ?? []).filter((x) => x.id !== f.id)
                p.facades = [...rest, f]
                return p
              })
            }}
            onClose={() => setFacadeEditing(null)}
          />
        )}
        {inspectionEditing && (
          <InspectionEditor
            projectName={current.name}
            inspection={inspectionEditing === 'new' ? null : inspectionEditing}
            onStatus={setStatus}
            onSave={(ins) => {
              if (!ins.defects.length) return // nada que guardar
              updateCurrent((p) => {
                const rest = (p.inspections ?? []).filter((x) => x.id !== ins.id)
                p.inspections = [...rest, ins]
                return p
              })
            }}
            onClose={() => setInspectionEditing(null)}
          />
        )}
        {showTour && <GuidedTour onClose={() => setShowTour(false)} onWorkspace={setTab} />}
        {tool !== 'pan' && (
          <div className="tool-banner" data-testid="tool-banner">
            <b>{t(TOOLS.find((x) => x.id === tool)?.label ?? '')}</b>
            <span>{t(TOOLS.find((x) => x.id === tool)?.hint ?? '')}</span>
            <button onClick={() => setTool('pan')} title={t('✕ Salir')}>✕</button>
          </div>
        )}
        {showHome && (
          <Launcher
            projectName={current.name}
            onPick={pickTask}
            onMeasureAddress={measureAddress}
            houseReady={!!autoB}
            onClose={() => { setShowHome(false); localStorage.setItem('workpulse.home.hide', '1') }}
            onManual={() => { setShowHome(false); setShowManual(true) }}
            onTour={() => { setShowHome(false); setSidebarOpen(true); setShowTour(true) }}
          />
        )}
        {showCenter && <DroneCenter projects={projects} projectName={current.name} onClose={() => setShowCenter(false)} />}
        {showPalette && <CommandPalette commands={commands} onClose={() => setShowPalette(false)} />}
        {showGcpEditor && (
          <GcpEditor
            gcps={current.gcps}
            marks={current.gcpMarks ?? []}
            onAddMark={(gcpId, image, x, y) =>
              updateCurrent((p) => {
                // Una marca por diana y foto: recolocar reemplaza.
                const rest = (p.gcpMarks ?? []).filter(
                  (m) => !(m.gcpId === gcpId && m.image === image)
                )
                p.gcpMarks = [...rest, { id: crypto.randomUUID(), gcpId, image, x, y }]
                return p
              })
            }
            onDeleteMark={(id) =>
              updateCurrent((p) => {
                p.gcpMarks = (p.gcpMarks ?? []).filter((m) => m.id !== id)
                return p
              })
            }
            onClose={() => setShowGcpEditor(false)}
          />
        )}
      </main>
    </div>
  )
}
