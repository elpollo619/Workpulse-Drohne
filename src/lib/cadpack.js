// 📦 Paquete CAD: un ZIP con el proyecto en los formatos que Archicad y
// Vectorworks importan directamente, más un LEEME con el desplazamiento de
// origen y los pasos de importación. Formatos verificados en la documentación
// de cada fabricante (docs/COMPETITOR_ANALYSIS.md §3): Archicad no importa
// LAZ ni OBJ; sí XYZ, DXF/DWG y STL. Vectorworks importa además LAS/LAZ y OBJ.

import { zipSync, strToU8 } from 'fflate'
import { buildDXF3D, buildXYZ } from './dxf3d.js'
import { buildTerrainSTL } from './stl.js'

/**
 * @returns {{zip:Uint8Array, files:string[], origin:{e:number,n:number}}}
 */
export function buildCADPackage({ name, dsm, measurements = [], points = [], gcps = [], contours = [], date = new Date() }) {
  const safe = (name || 'proyecto').replace(/[^a-zA-Z0-9-_]+/g, '-')
  const { dxf, faces, origin } = buildDXF3D({ dsm, measurements, points, gcps, contours })
  const files = { [`${safe}-3d.dxf`]: strToU8(dxf) }
  let xyzCount = 0
  let stl = null
  if (dsm) {
    const xyz = buildXYZ(dsm)
    if (xyz) {
      files[`${safe}-terreno-LV95.xyz`] = strToU8(xyz)
      xyzCount = xyz.split('\n').length
    }
    // Escala 1:1000 → 1 mm del archivo = 1 m real: se importa como metros.
    stl = buildTerrainSTL(dsm, { scale: 1000, baseMM: 2, maxDim: 200 })
    if (stl) files[`${safe}-terreno-solido.stl`] = new Uint8Array(stl.buffer)
  }
  const readme = `WORKPULSE DROHNE — PAQUETE CAD / CAD-PAKET
${name || ''} · ${date.toISOString().slice(0, 10)}

== ARCHIVOS / DATEIEN ==
${safe}-3d.dxf            DXF R12, metros. Capas: TERRENO (${faces} caras 3D), MEDICIONES, PUNTOS, GCP, CURVAS, ETIQUETAS, ORIGEN.
${dsm ? `${safe}-terreno-LV95.xyz   Nube de puntos "E N Z" en LV95 ABSOLUTO (EPSG:2056), alturas LN02, ${xyzCount} puntos.
${safe}-terreno-solido.stl Sólido cerrado del terreno. 1 unidad = 1 m. Origen local en la esquina suroeste; base de 2 m bajo el punto más bajo.` : '(sin modelo de terreno cargado: solo DXF)'}

== ORIGEN / URSPRUNG ==
El DXF usa un origen local para evitar el aviso de "lejos del origen":
  LV95 E = X + ${origin.e}      LV95 N = Y + ${origin.n}      Z = altura real (m s.n.m., LN02)
Das DXF verwendet einen lokalen Ursprung:
  LV95 E = X + ${origin.e}      LV95 N = Y + ${origin.n}      Z = wahre Höhe (m ü. M., LN02)
El XYZ está en coordenadas absolutas / Das XYZ ist in absoluten Koordinaten.

== ARCHICAD ==
ES: Terreno como malla: Diseño > Complementos de diseño > Crear malla desde datos de topógrafo… → elige el .xyz
    (al importar, usa "colocar en el origen del proyecto" y anota el desplazamiento). DXF: Archivo >
    Interoperabilidad > Combinar > DXF/DWG, unidad 1 m. Archicad NO importa LAZ ni OBJ.
DE: Gelände als Freifläche: Planung > Planungs-Extras > Freifläche aus Vermesserdaten erstellen… → .xyz wählen.
    DXF: Ablage > Interoperabilität > Dazuladen > DXF/DWG, Einheit 1 m.

== VECTORWORKS ==
ES: Archivo > Importar > Importar DXF/DWG (unidades: metros). Para el modelo de terreno: importa el .xyz como
    datos de topografía (o como nube de puntos) y crea el "Modelo del terreno" a partir de los puntos 3D.
    Si el programa lo ofrece, activa "centrar en el origen interno".
DE: Datei > Import > DXF/DWG importieren (Einheit: Meter). Für das Geländemodell: .xyz als Vermessungsdaten
    (oder Punktwolke) importieren und das Geländemodell aus den 3D-Punkten erzeugen.

Las rutas de menú pueden variar según la versión y el idioma del programa.
Die Menüpfade können je nach Programmversion und Sprache abweichen.

== EXACTITUD / GENAUIGKEIT ==
ES: La exactitud depende del modelo de origen (vuelo propio con o sin puntos de control, o modelo oficial de
    swisstopo). Este paquete no es un levantamiento topográfico certificado.
DE: Die Genauigkeit hängt vom Ausgangsmodell ab (eigener Flug mit oder ohne Passpunkte, oder amtliches Modell von
    swisstopo). Dieses Paket ist keine amtliche Vermessung.
`
  files['LEEME-LIESMICH.txt'] = strToU8(readme)
  return { zip: zipSync(files), files: Object.keys(files), origin }
}

export function downloadCADPackage(opts) {
  const res = buildCADPackage(opts)
  const url = URL.createObjectURL(new Blob([res.zip], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${(opts.name || 'proyecto').replace(/[^a-zA-Z0-9-_]+/g, '-')}-paquete-CAD.zip`
  a.click()
  URL.revokeObjectURL(url)
  return res
}
