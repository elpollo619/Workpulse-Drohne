# Auditoría de Workpulse Drohne — estado a 2026-12-03

Punto de restauración: commit `ebf1d09` de `main` (versión 0.1, la que está publicada). Todo el trabajo de la
v0.2 vive en la rama `claude/drone-measurement-software-xmigtg` y **no se ha publicado**.

Método: lectura completa del código (9 573 líneas en `src/`), `npm audit`, compilación, pruebas unitarias nuevas y
pruebas en navegador (Chromium, build de producción). Nada se ha probado con un vuelo real.

## 1. Inventario de funciones y estado real

Leyenda: ✅ comprobado con prueba automática de valor exacto · 🟢 comprobado en navegador con datos reales o
sintéticos · 🟡 funciona pero falta validación en campo · 🔴 defecto encontrado (y si se corrigió).

| Función (v0.1) | Estado | Evidencia / observación |
|---|---|---|
| Distancia, área, perímetro | 🔴→✅ | **Medían 0,3 % de menos** (Turf calcula sobre esfera: 29 cm cada 100 m). Corregido: elipsoide WGS84; prueba contra LV95 < 2 mm en 100 m |
| Puntos GPS en LV95 | ✅ | Ida y vuelta LV95↔WGS84 < 1 mm |
| Volumen (mín., media, perímetro, swissALTI3D) | ✅ | Prisma de 200 m³ exacto |
| Diferencia entre vuelos y mapa de calor | ✅ | 1 600 m³ exactos en sintético |
| Desmonte / terraplén | ✅ | 800 / 800 m³ exactos |
| Sol y sombras | 🟢 | Sin cambios |
| Plan de vuelo en rejilla + KMZ | 🔴→🟡 | Óptica corregida (9,6×7,2 mm, f 6,72 mm; antes sobrestimaba la huella 2–4 %). Límite 200 waypoints. **El formato del KMZ no era el que escribe DJI Fly**; ahora se emite el nativo. Nunca se ha volado |
| Órbita de fachadas | 🟡 | Geometría ✅ (radio y rumbo exactos); vuelo sin validar |
| Seguimiento del terreno | 🟡 | Aritmética ✅. El tope de 120 m es relativo al despegue, no sobre el terreno (ahora se avisa) |
| Control de calidad de fotos | ✅ / 🟡 | Solape, huecos y nitidez ✅ en sintético; ampliado con exposición, modelo y gimbal. Las etiquetas XMP reales del Mini 4 Pro no se han visto |
| Procesado con OpenDroneMap | 🔴→🟡 | **Desde la app publicada no podía alcanzar el servidor** (ruta fija `/api`). Ahora la dirección es configurable. Sin probar con NodeODM real en esta sesión |
| Libro de vuelos (CSV) | ✅ | Duración, distancia y altura exactas |
| Radiografía, ¿puedo volar?, techo solar | 🟢 | APIs oficiales respondiendo; ampliada |
| ÖREB | 🟢 | Berna + 8 cantones más verificados en vivo |
| Suiza 3D (edificios oficiales) | 🟡 | La constante de geoide erraba 0,65 m en Berna y hasta ~4 m en el Oberland: ahora se pide el valor del sitio. **La colocación visual sigue sin verificar por una persona** |
| Planos de fachada, Situationsplan, informes | 🟢 / 🔴→✅ | Funcionan; tenían inyección de HTML (corregida) |
| DXF 3D, XYZ | ✅ | Caras, origen y coordenadas exactas |
| Manual, tour, ES/DE | 🟢 | Tour adaptado a los espacios de trabajo; sin «ß» (prueba automática) |

## 2. Defectos encontrados

| # | Gravedad | Defecto | Estado |
|--:|---|---|---|
| 1 | Alta | Distancias y áreas 0,3 % cortas | Corregido |
| 2 | Alta | Procesado inalcanzable desde GitHub Pages | Corregido (servidor configurable) |
| 3 | Alta | Proxy y NodeODM sin autenticación, CORS `*`, escuchando en toda la red | Corregido (localhost por defecto, token, lista de orígenes) |
| 4 | Alta | La guía decía que mover el stick cancela la misión | Corregido en la guía y en la app |
| 5 | Media | KMZ en un dialecto que no es el de DJI Fly | Formato nativo implementado; **pendiente de vuelo** |
| 6 | Media | XSS en informes y popups (6 sitios) | Corregido + pruebas |
| 7 | Media | Importar un JSON de proyecto sin validar | Corregido + prueba |
| 8 | Media | Si se llena el almacenamiento, pantalla en blanco | Corregido (aviso + error boundary con copia de rescate) |
| 9 | Media | Óptica del dron 2–4 % optimista | Corregido |
| 10 | Baja | 23 avisos de `npm audit` | 17 quedan: todos en `webpack@4`, dependencia de compilación de `georaster` que no llega al navegador |
| 11 | Baja | Ninguna prueba en el repositorio; cada push publicaba | 40 pruebas; el despliegue exige que pasen |
| 12 | Baja | Herramientas de medir se desactivaban tras un trazo | Corregido (dibujo continuo) |

Detalle de seguridad: [SECURITY.md](SECURITY.md). Arquitectura: [ARCHITECTURE.md](ARCHITECTURE.md).

## 3. Deudas que siguen abiertas

- `App.jsx` sigue siendo monolítico (~1 900 líneas) y usa `prompt()` para varias entradas.
- Proyectos en `localStorage` (≈5 MB): las miniaturas de inspección lo llenan pronto. Migrar a IndexedDB.
- Los rásters viven solo en memoria: al recargar hay que volver a cargar el DSM.
- El cálculo de rásters corre en el hilo principal (zonas grandes congelan la interfaz unos segundos).
- El service worker no precachea: la primera visita no queda disponible sin conexión.
- Los cuerpos de los capítulos del manual siguen solo en español.
- El cliente pide a NodeODM nombres de producto que quizá solo sirve WebODM (sin verificar).

## 4. Dependencias

| Paquete | Versión | Nota |
|---|---|---|
| react / react-dom | 18.3 | 19 disponible; no hay motivo para migrar ahora |
| vite | 6.4.6 | Actualizado (avisos de seguridad del servidor de desarrollo) |
| leaflet 1.9, geoman 2.20, three 0.185, 3d-tiles-renderer 0.5 | — | Al día dentro de su rango |
| georaster 1.6 | sin commits desde 2023-08 | Arrastra `webpack@4` (origen de los avisos restantes). Candidato a sustituir por `geotiff.js` directo |
| @turf/* | 7.4 | Ya solo se usa para punto-en-polígono |

Licencias: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
