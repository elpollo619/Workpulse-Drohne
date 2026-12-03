# Pruebas

## Cómo ejecutarlas

```bash
npm test          # 45 pruebas unitarias (node:test, sin dependencias extra)
npm run build     # compilación de producción
```

El despliegue (`.github/workflows/deploy.yml`) ejecuta `npm test` antes de compilar: si una prueba falla, no se
publica nada.

## Qué cubren (tests/*.test.mjs)

| Archivo | Cubre | Tipo de comprobación |
|---|---|---|
| `core.test.mjs` | Geodesia, LV95, distancias/áreas, plan de vuelo, órbita, seguimiento del terreno, WPML (formato v0.1 y nativo), volumen, desmonte/terraplén, diferencia entre vuelos, homografía, libro de vuelos, nitidez/solape/exposición, DXF/XYZ, mosaico | Valores calculados a mano sobre rásters sintéticos en LV95 |
| `surface.test.mjs` | Curvas de nivel (plano y cono), equidistancia, pendientes, ajuste de planos con y sin atípicos | Geometría analítica (p. ej. plano del 10 % → 5,7106°) |
| `roof.test.mjs` | Tejado a dos aguas, a cuatro aguas, limahoya, cubierta plana, cantidades y precios | Longitudes y superficies exactas |
| `stl.test.mjs` | Escala automática, tamaño, volumen y **malla cerrada** (cada arista dirigida una vez y su inversa una vez) | Topología + volumen analítico |
| `platform.test.mjs` | Escapado HTML, informe de cubierta sin inyección, importación de proyectos, dirección del servidor, perfiles de captura, checklist, ÖREB, selección de tejas oficiales, ausencia de «ß» | Seguridad y coherencia |

| `delivery.test.mjs` | Control de cotas (RMSE), paquete CAD (contenido del ZIP, origen, STL en metros), almacén de modelos | Valores exactos |

`tests/helpers.mjs` genera rásters sintéticos (`mkRaster`) y anillos en metros locales (`ringM`).

## Pruebas en navegador

No están en el repositorio (dependen de Chromium y, en parte, de red). En esta sesión se ejecutaron contra el build
de producción (`vite preview`):

1. **Flujo completo sin red** con un DSM sintético de una casa con tejado a 30°: 5 espacios de trabajo, herramientas
   por espacio, Centro del dron (perfil → GSD 2,13 cm/px a 60 m), checklist, dos faldones (80,4 m² en planta, 92,8 m²
   reales, cumbrera 10,1 m, alero 20,1 m, Ortgang 18,4 m frente a 80 / 92,4 / 10 / 20 / 18,5 teóricos — la diferencia
   es la precisión de los clics, 5 cm/px), informe de cubierta, curvas de nivel, pendientes, STL coherente, DXF con
   capa CURVAS, paleta de comandos, tema claro, alemán sin «ß», tour completo y persistencia tras recargar.
2. **Con datos oficiales reales** (Bundeshaus, Berna): KMZ nativo con dos archivos, modelo de superficie
   swissSURFACE3D 2023 cargado, faldón medido sobre él, mapa de pendientes, 25 años de ortofotos históricas desde
   1931, radiografía con ISOS, clase sísmica y ÖREB. Sin errores de JavaScript.

## Lo que NO está probado

- Ningún vuelo real: carga y ejecución del KMZ en DJI Fly, exactitud de mediciones sobre un modelo propio, etiquetas
  XMP reales del Mini 4 Pro. Protocolo: [FIELD_TESTS.md](FIELD_TESTS.md).
- El procesado con NodeODM de extremo a extremo.
- Otros navegadores que no sean Chromium; pantallas de móvil solo de forma informal.
- La colocación visual de los edificios en Suiza 3D.
- Importar el STL en Bambu Studio y el DXF en Archicad/Vectorworks.

## Reglas

- Cada función de cálculo nueva llega con una prueba de **valor exacto**, no solo «no falla».
- Una función solo se declara validada si hay una prueba que lo demuestre; compilar no cuenta.
