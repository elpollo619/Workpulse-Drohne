# Matriz de funciones — estado a 2026-12-03 (v0.2, sin publicar)

Estados: **Disponible** (probado en navegador) · **Sin validar en campo** (funciona con datos sintéticos u oficiales,
falta un vuelo real) · **Necesita mejoras** · **Viable ya** · **Desde código abierto** · **Necesita infraestructura** ·
**Necesita hardware** · **No compatible**.

Comparación con competidores: matriz de 40 capacidades en [COMPETITOR_ANALYSIS.md](COMPETITOR_ANALYSIS.md) §5.

| Área | Función | Estado | Mini 4 Pro + RC 2 | Nota |
|---|---|---|---|---|
| Sitio | Radiografía oficial (elevación, zonas de drones, zona de construcción, GWR, fauna, BLN, solar, geología, terreno sísmico, radón, ISOS, KGS) | Disponible | — | Peligros naturales cantonales: pendiente |
| Sitio | Restricciones legales ÖREB | Disponible en 9 cantones | — | Otros cantones sin CORS: enlace al portal |
| Sitio | Ortofotos históricas por año real | Disponible | — | Mapas históricos: viable ya |
| Sitio | Suiza 3D con edificios oficiales | Sin validar visualmente | — | Geoide exacto del sitio |
| Sitio | ¿Puedo volar? (pronóstico + viento medido) | Disponible | ✅ | No es una autorización |
| Vuelo | Rejilla nadir → KMZ | Sin validar en campo | 🟡 por sustitución de archivo | Formato nativo nuevo; prueba 0 |
| Vuelo | Órbita de fachadas → KMZ | Sin validar en campo | 🟡 | Ídem |
| Vuelo | Seguimiento del terreno | Sin validar en campo | 🟡 | Alturas relativas al despegue |
| Vuelo | Modo manual asistido (velocidad, intervalo, líneas) | Disponible | ✅ | No depende de formatos no oficiales |
| Vuelo | Perfiles de captura (9 tipos de trabajo) | Disponible (valores de partida) | ✅ | Ajustar tras las pruebas |
| Vuelo | Doble rejilla, corredor, perímetro, inspección vertical | Viable ya | 🟡 | Roadmap |
| Vuelo | Simulación 3D de la misión y huellas | Viable ya | — | Roadmap |
| Vuelo | Centro del dron: equipo, baterías, mantenimiento, checklist | Disponible | ✅ | |
| Vuelo | Libro de vuelos desde CSV | Disponible | ✅ | Registros nativos v13+: necesitan clave de DJI |
| Vuelo | Control en vivo del dron desde la app | **No compatible** | ❌ con RC 2 | Solo RC-N2/N3 con SDK Android |
| Fotos | Solape, huecos, nitidez, exposición, modelo, gimbal | Disponible / sin validar con fotos reales | ✅ | Duplicados y galería: viable ya |
| Procesar | OpenDroneMap en tu ordenador | Necesita infraestructura | ✅ | Servidor configurable; perfiles ODM: roadmap |
| Procesar | Terreno oficial 2 m y superficie oficial 0,5 m | Disponible | — | Sin volar |
| Medir | Distancia, área, puntos LV95, perfil | Disponible | — | Corregido a elipsoide |
| Medir | Volumen (4 bases), diferencia entre vuelos, desmonte/terraplén | Disponible | — | Densidades y costes: viable ya |
| Medir | Curvas de nivel, mapa de pendientes | Disponible | — | Nuevo |
| Medir | Sol y sombras | Disponible | — | Año completo: roadmap |
| Medir | Medición de cubiertas (faldones, aristas, cantidades, precios) | Disponible con modelo oficial o a mano; sin validar con modelo propio | — | Nuevo |
| Medir | Detección automática de faldones | Desde código abierto | — | RANSAC sobre el DSM; P2 |
| Medir | Puntos de control y marcado en fotos | Disponible | ✅ | Checkpoints e informe RMSE: P1 |
| Medir | Medición sobre malla 3D / nube de puntos | Desde código abierto | — | `three-mesh-bvh`, `copc.js` |
| Entregar | Planos de fachada (PDF/DXF/SVG) | Disponible | — | Desde foto rectificada |
| Entregar | Situationsplan, informes de inspección, de proyecto y de cubierta | Disponible | — | |
| Entregar | DXF 3D (con curvas), XYZ, GeoJSON, KML, GPX, CSV | Disponible | — | Paquetes Archicad/Vectorworks: P1 |
| Entregar | Maqueta STL | Disponible | — | 3MF multicolor: P2 |
| Entregar | IFC, E57, GeoPackage | Desde código abierto | — | P3 |
| IA | Detección de grietas y defectos | Necesita infraestructura | — | Modelos locales; licencias revisadas en GITHUB_RESEARCH |
| IA | Selección asistida (SAM 2 tiny en navegador) | Desde código abierto | — | P3 |
| 3D | Gaussian splatting | Necesita infraestructura (GPU) | ✅ fotos | Solo visualización, no medición |
| Plataforma | 5 espacios de trabajo, Ctrl+K, tema claro/oscuro, ES/DE | Disponible | — | |
| Plataforma | Paneles acoplables, vista dividida, deshacer global | Viable ya | — | Roadmap |
| Plataforma | Funcionamiento sin conexión | Necesita mejoras | — | El service worker no precachea |
| Plataforma | Sincronización con el ecosistema Workpulse | Necesita infraestructura | — | Requiere conocer la arquitectura de las otras apps |
| Exactitud | Centimétrica absoluta sin puntos de control | **Necesita hardware** (RTK/PPK) | ❌ | Con GCP: sin validar |
