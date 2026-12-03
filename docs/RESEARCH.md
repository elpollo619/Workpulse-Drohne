# Investigación — índice y conclusiones (2026-12-03)

Cinco líneas de investigación, cada una en su documento, con fuentes enlazadas y cada afirmación etiquetada
(✅ documentación oficial · 🟡 comunidad o archivos reales de terceros · ❓ sin verificar · ❌ no compatible).

| Tema | Documento | Alcance |
|---|---|---|
| El dron | [DJI_MINI_4_PRO.md](DJI_MINI_4_PRO.md) | Cámara, metadatos, tabla de GSD, exactitud esperable, normativa suiza |
| Compatibilidad | [DJI_COMPATIBILITY.md](DJI_COMPATIBILITY.md) | RC 2 frente a RC-N2, DJI Fly, SDK, apps de terceros |
| Flujos de vuelo | [DJI_FLIGHT_WORKFLOWS.md](DJI_FLIGHT_WORKFLOWS.md) | KMZ en el mando, vuelo manual asistido, órbitas, registros |
| Formato de misión | [DJI_WPML_NATIVE.md](DJI_WPML_NATIVE.md) | Lo que escribe DJI Fly, elemento por elemento |
| Código abierto | [GITHUB_RESEARCH.md](GITHUB_RESEARCH.md) | 219 repositorios en 9 categorías, licencias, Top 15 |
| Competidores | [COMPETITOR_ANALYSIS.md](COMPETITOR_ANALYSIS.md) | ~70 productos, formatos de Archicad/Vectorworks, 25 ideas |
| Geodatos suizos | [SWISS_GEODATA.md](SWISS_GEODATA.md) | Servicios oficiales probados con llamadas reales |
| Exactitud | [ACCURACY_VALIDATION.md](ACCURACY_VALIDATION.md) | Definiciones, presupuesto de error, cómo calcular el RMSE |
| Pruebas de campo | [FIELD_TESTS.md](FIELD_TESTS.md) | Protocolo de 8 pruebas con el Mini 4 Pro |

## Las diez conclusiones que cambian el diseño

1. **Con el DJI RC 2 no hay control por software de terceros.** El SDK de DJI admite el Mini 4 Pro solo con RC-N2/N3
   y un teléfono Android. Con el RC 2 la única automatización es Waypoint Flight de DJI Fly con un KMZ sustituido a
   mano: no es una función oficial y una actualización de DJI Fly puede romperla. ⇒ La app necesita un **modo manual
   asistido** que funcione siempre (hecho: perfiles de captura con velocidad e intervalo).
2. **DJI Fly usa su propio dialecto de misión**, distinto del documentado. ⇒ Generador nativo implementado, con el
   formato anterior como alternativa. Sin validar hasta la prueba 0.
3. **DJI Fly no ejecuta disparos por tiempo o distancia escritos en el archivo.** ⇒ Una foto por waypoint (máx. 200) o
   disparo temporizado arrancado a mano.
4. **El stick no cancela una misión; el botón de pausa sí.** La guía anterior lo decía al revés.
5. **Intervalo mínimo: 2 s a 12 MP, 5 s a 48 MP.** Limita la velocidad en vuelo manual. ⇒ Aviso en el plan.
6. **No hay estudios publicados de exactitud del Mini 4 Pro.** Los datos disponibles son del Mini 2 (3–6 cm en planta
   y 5–20 cm en cota con puntos de control). ⇒ No se promete exactitud hasta medirla ([ACCURACY_VALIDATION.md](ACCURACY_VALIDATION.md)).
7. **swissSURFACE3D Raster (LiDAR, 0,5 m, con edificios) es de libre acceso** y se puede leer desde el navegador. ⇒
   Tejados, alturas, sombras y maquetas sin volar (hecho).
8. **La ondulación del geoide varía de 46,8 a 55,1 m en Suiza.** ⇒ Se consulta el valor del sitio (hecho).
9. **Archicad no importa LAZ ni OBJ**; sí E57, XYZ con color, DXF, IFC y STL. Vectorworks sí importa LAZ/LAS/OBJ. ⇒
   Paquetes de exportación por programa (pendiente; el STL ya existe).
10. **Licencias:** varias piezas atractivas son GPL/AGPL o no comerciales (FlyPath, TouchTerrain, xeokit, Gaussian
    Splatting de Inria, YOLO). ⇒ Se reimplementa o se usan como servicio aparte; nunca dentro del frontend.

## Límites de esta investigación

- Varias páginas devolvieron 403 al acceso automatizado (mavicpilots, centros de ayuda de DroneDeploy y Dronelink):
  lo citado de ellas procede de extractos de buscador y va marcado 🟡.
- La API de GitHub denegó metadatos de repos externos: estrellas e incidencias quedan «sin verificar»; licencias y
  fechas salen de clones y de npm.
- Muchos precios comerciales no se pudieron leer en la página oficial.
- El volumen de impresión de la Bambu Lab P2S no se verificó (la app usa 250 mm como lado seguro).
- Nada sustituye a las pruebas de campo.
