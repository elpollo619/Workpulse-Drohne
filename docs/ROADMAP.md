# Hoja de ruta

Criterios de orden: utilidad en obra › compatible con Mini 4 Pro + RC 2 › sin costes mensuales › comprobable ›
esfuerzo. Estado a 2026-12-03.

## Hecho en la v0.2 (rama de trabajo, sin publicar)

Espacios de trabajo, paleta Ctrl+K, tema claro · medición de cubiertas · curvas de nivel y pendientes · maqueta STL ·
Centro del dron con perfiles y checklist · formato de misión nativo · modelo de superficie oficial · ortofotos
históricas · dossier ampliado · ÖREB en 9 cantones · geoide exacto · control de exposición · 40 pruebas · correcciones
de exactitud y de seguridad · documentación completa en `docs/`.

## Paso 0 — lo único que no puede hacer el software (tú, ~1 h en campo)

| Qué | Por qué | Cómo |
|---|---|---|
| **Prueba 0**: copiar un KMZ creado en tu RC 2 y probar el nuestro | Decide el formato de misión definitivo | [FIELD_TESTS.md](FIELD_TESTS.md) |
| 10 fotos originales del Mini 4 Pro | Confirmar etiquetas XMP y modelo de cámara | Enviarlas sin editar |
| Abrir Suiza 3D sobre tu casa | Confirmar que los edificios caen sobre el terreno | Captura de pantalla |

## Siguiente (P1): alto valor, sin infraestructura nueva

| # | Mejora | Utilidad | Esfuerzo | Depende de |
|--:|---|---|---|---|
| 1 | ✅ *Hecho en v0.3 para el modelo (DSM)*. Pendiente: proyectos e imágenes de inspección en IndexedDB, con migración | Fin del límite de 5 MB; el DSM sobrevive a recargar | Medio | — |
| 2 | ✅ *Hecho en v0.3 para la cota (Z)*. Pendiente: X/Y marcando las dianas sobre la ortofoto | Poder afirmar una exactitud con números | Bajo | Vuelo con dianas |
| 3 | ✅ *Hecho en v0.3 (ZIP único con LEEME)*. Paquetes de exportación «Archicad» y «Vectorworks» (XYZ con color, DXF, STL, LEEME con el desplazamiento LV95) | Importación directa en tu CAD | Bajo | — |
| 4 | ✅ *Cortina para ortofotos históricas hecha en v0.4*. Pendiente: comparar dos vuelos propios y línea de tiempo del proyecto | Seguimiento de obra para el cliente | Medio | `react-compare-slider` |
| 5 | Cubierta plana: zonas sin caída y cuencas de desagüe sobre el DSM | Impermeabilización | Medio | DSM propio de buena resolución |
| 6 | ✅ *Doble rejilla hecha en v0.4*. Pendiente: misión «cubierta completa» (nadir + oblicuas) | Mejores modelos de tejado | Bajo | Prueba 0 |
| 7 | ✅ *Mapa de peligros hecho en v0.4*. Pendiente: Bauinventar de Berna | Dossier del sitio | Bajo | — |
| 8 | Perfiles de procesado ODM para el Mini 4 Pro (rolling shutter, calidad) | Mejores resultados sin tocar opciones | Bajo | Servidor ODM en marcha |
| 9 | Formularios propios en lugar de `prompt()` y dividir `App.jsx` | Mantenibilidad y uso en tableta | Medio | — |
| 10 | ✅ Precaché (v0.3) y aviso de nueva versión (v0.4) | Uso sin conexión real en obra | Bajo | — |

## Después (P2)

Detección automática de faldones (RANSAC) · visor de nube de puntos con secciones · medición sobre malla 3D ·
maqueta con edificios separados y 3MF multicolor (AMS) · colocación virtual de paneles solares y producción mensual
(datos de sonnendach) · simulación 3D de la misión con huellas · vista dividida 2D/3D · informes con plantilla
(logotipo, firma, índice) y PDF vectorial · densidades y costes en movimientos de tierra · galería de fotos
georreferenciadas con exclusión manual · traducción completa del manual al alemán.

## Con infraestructura adicional (P3)

| Mejora | Qué necesita | Nota |
|---|---|---|
| Detección de grietas/defectos con IA | Modelo local (GPU recomendable) y datos con licencia apta | Siempre con confirmación humana |
| Gaussian splatting | GPU y entrenamiento fuera del navegador | Visualización, no medición |
| IFC/BIM sobre el terreno | `web-ifc` (MPL) | Comparar proyecto y realidad |
| Sincronización con Workpulse (proyectos, tareas, horas, documentos) | Conocer la API y la autenticación de las otras apps | Drohne debe seguir funcionando sola |
| Asistente con IA sobre los datos del proyecto | Modelo local o API externa (coste y privacidad) | Con fuentes y cálculos visibles |
| Difuminado de caras y matrículas | Modelo local | nDSG |

## Necesita hardware (fuera de alcance por decisión tuya)

Exactitud absoluta centimétrica sin dianas (RTK/PPK), térmica, LiDAR propio.

## No compatible hoy

Control en vivo del Mini 4 Pro desde la app con el RC 2; DJI Cloud API, Pilot 2 y FlightHub 2.

## Decisiones que te corresponden

1. **Publicar la v0.2** (sustituye la versión en línea; cambia la navegación).
2. Tras la prueba 0: formato de misión por defecto (recto con parada o curvo).
3. Si quieres un RC-N2 (≈ mando básico + teléfono Android) para abrir la puerta a apps de mapeo con SDK. No es
   necesario para nada de lo anterior.
