# Workpulse Drohne — instrucciones permanentes

Aplicación web (PWA) de medición con dron para un profesional de arquitectura y construcción en Suiza (Berna).
Equipo del usuario: **DJI Mini 4 Pro + DJI RC 2**, cámara Insta360, impresora Bambu Lab P2S. El usuario escribe en
español; la interfaz es español + alemán suizo.

## Reglas del proyecto

1. **Mini 4 Pro primero.** Nada que solo funcione con drones Enterprise. Con el RC 2 no hay SDK: lo único
   automatizable es Waypoint Flight de DJI Fly sustituyendo un KMZ (no oficial). No inventar compatibilidades; cada
   afirmación sobre DJI lleva su estado (✅ oficial, 🟡 comunidad, ❓ sin verificar) — ver `docs/DJI_COMPATIBILITY.md`.
2. **No romper lo que hay.** No eliminar funciones; los proyectos guardados (`localStorage`, `workpulse.projects.v1`)
   deben seguir abriéndose. Campos nuevos siempre opcionales.
3. **Honestidad en los números.** Distinguir dato oficial, medición en un modelo, valor introducido a mano y
   estimación. No prometer exactitud centimétrica: nada está validado en vuelo (`docs/ACCURACY_VALIDATION.md`).
   Informes con su aviso de «orientativo».
4. **Sin botones decorativos.** Si una función no está validada en campo, lo dice su texto de ayuda.
5. **Alemán suizo:** «ss», nunca «ß» (hay una prueba que lo comprueba). Términos de obra suizos.
6. **Licencias:** MIT/BSD/Apache/ISC/MPL pueden empaquetarse; GPL/AGPL y «no comercial» nunca en el frontend (sí como
   servicio aparte, como OpenDroneMap). Registrar lo incorporado en `docs/OPEN_SOURCE_INTEGRATIONS.md` y
   `THIRD_PARTY_NOTICES.md`.
7. **Privacidad:** las fotos y coordenadas de clientes no salen a terceros. Solo se llama a servicios oficiales
   suizos, Open-Meteo y al servidor de procesado del propio usuario. Sin claves ni secretos en el repositorio.
8. **Publicación:** cada push a `main` despliega en GitHub Pages. Desde el 2026-12-03 el usuario pide **confirmar
   antes de publicar en producción** cambios importantes; trabajar en la rama y abrir PR en borrador.

## Cómo trabajar

- `npm test` (node:test, 57 pruebas) y `npm run build` antes de cada commit. Toda función de cálculo nueva lleva una
  prueba de valor exacto en `tests/`.
- Probar en navegador contra `npx vite preview --port 4173` con Playwright (Chromium en `/opt/pw-browsers/chromium`).
- Texto de interfaz: la cadena en español es la clave; añadir la traducción en `DE` de `src/lib/i18n.js`.
- Todo texto de usuario o de una API que acabe en HTML pasa por `esc()` de `src/lib/html.js`.
- Toda llamada de red lleva `AbortSignal.timeout`.
- `window.open` se llama en el mismo clic y se rellena después.
- Alias de Vite para `proj4`/`georaster`: no tocar (`vite.config.js` explica por qué).

## Mapa del código

- `src/App.jsx` — estado, espacios de trabajo (`WORKSPACES`), herramientas (`TOOLS`), catálogo de comandos.
- `src/components/` — `MapView` (Leaflet; API imperativa), `RoofPanel`, `DroneCenter`, `CommandPalette`,
  `ProcessPanel`, editores de fachada/inspección/GCP, vistas 3D, `Manual`, `GuidedTour`.
- `src/lib/` — cálculo puro y servicios: `measure`, `geo`, `raster`, `surface` (curvas, pendientes, planos), `roof`,
  `stl`, `mission` (rejilla, órbita, WPML nativo y v0.1), `profiles`, `fleet`, `quality`, `exif`, `terrain` (modelos
  oficiales), `swiss`, `cadastre` (huella oficial y alturas de un edificio), `oereb`, `meteoswiss`, `weather`, `dxf3d`, `facade`, `siteplan`, `inspection`, `report`,
  `storage`, `api` (servidor de procesado), `html`, `i18n`.
- `server/` — proxy opcional hacia NodeODM en el ordenador del usuario.
- `360/` — app hermana Workpulse 360 (pendiente de mudarse a su propio repositorio).

## Documentación (docs/)

Empezar por `AUDIT.md` (estado real), `ROADMAP.md` (qué sigue) y `RESEARCH.md` (conclusiones). Después:
`FEATURE_MATRIX`, `ARCHITECTURE`, `DESIGN_SYSTEM`, `API_INTEGRATIONS`, `SECURITY`, `TESTING`, `CHANGELOG`,
`DJI_MINI_4_PRO`, `DJI_COMPATIBILITY`, `DJI_FLIGHT_WORKFLOWS`, `DJI_WPML_NATIVE`, `SWISS_GEODATA`,
`GITHUB_RESEARCH`, `OPEN_SOURCE_INTEGRATIONS`, `COMPETITOR_ANALYSIS`, `PROCESSING_ENGINE`, `ACCURACY_VALIDATION`,
`FIELD_TESTS`, `CASA_3D_CAD`. Los documentos antiguos (`ARQUITECTURA`, `PLAN-DE-VUELO`, `FLUJO-DE-TRABAJO`, `PRECISION-GCP`,
`REFERENCIAS`) se conservan como historia; donde contradigan a los nuevos, valen los nuevos.

## Pendiente de validar por el usuario

(Etiquetas XMP del Mini 4 Pro: ✅ confirmadas el 2026-12-03, ver `docs/DJI_MINI_4_PRO.md` §2.4. La altitud absoluta
de las fotos no es fiable, ≈ 134 m de error; la relativa sí.)

- Prueba 0 de `docs/FIELD_TESTS.md`: ¿carga y vuela DJI Fly nuestro KMZ? ¿Qué formato?
- Colocación de los edificios en Suiza 3D.
- Importar el STL en Bambu Studio y el DXF/XYZ en Archicad y Vectorworks.
