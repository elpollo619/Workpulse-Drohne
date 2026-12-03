// ⚖️ Catastro de restricciones de derecho público (ÖREB / RDPPF): las
// limitaciones legales OFICIALES sobre una parcela — plan de uso, zonas de
// protección de aguas, grados de sensibilidad al ruido, zonas de seguridad
// aérea, etc. Es la información que hay que revisar ANTES de comprometerse
// con un proyecto o un cliente.
//
// El ÖREB es federado: cada cantón hospeda su propio servicio REST (mismo
// estándar). Están cableados los 10 cantones cuyo servicio responde en JSON
// con CORS abierto (verificados); en el resto se devuelve el estado con
// enlace al portal en vez de fallar.

import { fetchParcelAt } from './swiss.js'

// Servicios cantonales de extracto (estándar ÖREB v2, JSON y CORS abierto).
// Verificados con una llamada real el 2026-12-03 (ver docs/SWISS_GEODATA.md §5).
// El resto de cantones no ofrece CORS o solo XML: se enlaza su portal.
export const CANTON_ENDPOINTS = {
  BE: 'https://www.oereb2.apps.be.ch',
  ZH: 'https://maps.zh.ch/oereb/v2',
  LU: 'https://svc.geo.lu.ch/oereb',
  UR: 'https://prozessor-oereb.ur.ch/oereb',
  AG: 'https://api.geo.ag.ch/v2/oereb',
  TG: 'https://map.geo.tg.ch/services/oereb',
  TI: 'https://crdpp.geo.ti.ch/oereb2',
  VS: 'https://rdppf.apps.vs.ch',
  GE: 'https://rdppf.app.ge.ch/oereb',
}

/**
 * Las implementaciones cantonales envuelven el extracto de formas distintas
 * ({GetExtractByIdResponse:{extract}}, {…:{Extract}}, {Extract}…): se localiza
 * el objeto RealEstate esté donde esté.
 */
export function findRealEstate(data) {
  const wrap = data?.GetExtractByIdResponse ?? data
  const ex = wrap?.extract ?? wrap?.Extract ?? wrap?.Auszug ?? wrap
  return ex?.RealEstate ?? ex?.realEstate ?? null
}

// Nombres legibles de los temas ÖREB más frecuentes.
const THEME_LABELS = {
  'ch.Nutzungsplanung': { es: 'Plan de uso / zona', de: 'Nutzungsplanung' },
  'ch.Gewaesserschutzbereiche': { es: 'Zona de protección de aguas', de: 'Gewässerschutzbereiche' },
  'ch.Grundwasserschutzzonen': { es: 'Zona de protección de aguas subterráneas', de: 'Grundwasserschutzzonen' },
  'ch.Grundwasserschutzareale': { es: 'Área de protección de aguas subterráneas', de: 'Grundwasserschutzareale' },
  'ch.Laermempfindlichkeitsstufen': { es: 'Grado de sensibilidad al ruido', de: 'Lärmempfindlichkeitsstufen' },
  'ch.Sicherheitszonenplan': { es: '✈️ Plan de zona de seguridad aérea', de: 'Sicherheitszonenplan' },
  'ch.ProjektierungszonenNationalstrassen': { es: 'Zona de proyecto de autopista', de: 'Projektierungszonen Nationalstrassen' },
  'ch.BaulinienNationalstrassen': { es: 'Alineación de autopista', de: 'Baulinien Nationalstrassen' },
  'ch.StatischeWaldgrenzen': { es: 'Límite estático de bosque', de: 'Statische Waldgrenzen' },
  'ch.Waldabstandslinien': { es: 'Distancia mínima al bosque', de: 'Waldabstandslinien' },
  'ch.BelasteteStandorte': { es: 'Sitio contaminado', de: 'Belastete Standorte' },
}

/** Texto del idioma pedido de una lista [{Language, Text}]. */
function pickText(arr, lang = 'de') {
  if (typeof arr === 'string') return arr
  if (!Array.isArray(arr)) return null
  return (arr.find((x) => x.Language === lang) ?? arr.find((x) => x.Language === 'de') ?? arr[0])?.Text ?? null
}

/**
 * Extracto ÖREB de la parcela en un punto.
 * @returns {Promise<null|{
 *   egrid:string, parcel:string|null, canton:string|null,
 *   available:boolean, portalUrl:string|null,
 *   restrictions:Array<{theme:string, themeLabel:{es,de}, text:string|null, office:string|null}>
 * }>}
 */
export async function fetchOerebExtract(lng, lat) {
  const parcel = await fetchParcelAt(lng, lat).catch(() => null)
  if (!parcel?.egrid) return null
  const canton = parcel.canton
  const base = CANTON_ENDPOINTS[canton]
  const portalUrl = `https://map.geo.admin.ch/?lang=de&topic=ech&layers=ch.swisstopo-vd.oereb-lex&E=&N=`

  if (!base) {
    // Cantón no cableado aún: se informa la disponibilidad sin bloquear.
    return {
      egrid: parcel.egrid, parcel: parcel.number, canton,
      available: false, portalUrl, restrictions: [],
    }
  }

  try {
    const res = await fetch(`${base}/extract/json?EGRID=${encodeURIComponent(parcel.egrid)}&GEOMETRY=false`, {
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) throw new Error(`ÖREB HTTP ${res.status}`)
    const data = await res.json()
    const realEstate = findRealEstate(data)
    if (!realEstate) throw new Error('extracto ÖREB con formato no reconocido')
    const raw = realEstate.RestrictionOnLandownership ?? []

    // Dedup por (tema + texto de leyenda).
    const seen = new Set()
    const restrictions = []
    for (const r of raw) {
      const themeText = pickText(r?.Theme?.Text)
      const theme = r?.Theme?.Code ?? r?.Theme?.SubCode ?? themeText ?? '—'
      const text = pickText(r.LegendText) ?? pickText(r.Information)
      const key = `${theme}|${text}`
      if (seen.has(key)) continue
      seen.add(key)
      // Los temas cantonales usan prefijo (ch.BE.Gewaesserschutzbereiche);
      // se normaliza a ch.Gewaesserschutzbereiche para la etiqueta.
      const normalized = theme.replace(/^ch\.[A-Z]{2}\./, 'ch.')
      restrictions.push({
        theme,
        themeLabel: THEME_LABELS[theme] ?? THEME_LABELS[normalized] ?? { es: themeText ?? theme, de: themeText ?? theme },
        text,
        office: pickText(r.ResponsibleOffice),
      })
    }
    return { egrid: parcel.egrid, parcel: parcel.number, canton, available: true, portalUrl, restrictions }
  } catch {
    return { egrid: parcel.egrid, parcel: parcel.number, canton, available: false, portalUrl, restrictions: [] }
  }
}
