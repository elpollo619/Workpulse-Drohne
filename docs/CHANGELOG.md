# Registro de cambios

## 0.10.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

- **Casa automática, alturas por cuerpos**: si el edificio tiene dos partes de altura claramente distinta (casa y
  anexo bajo con terraza, por ejemplo), la ficha da por separado el cuerpo principal (cumbrera y tejado sobre el
  muro) y el cuerpo bajo, con la superficie aproximada de cada uno. Antes un anexo bajaba el dato del conjunto.
- Aviso en la ficha: la foto aérea no es del todo vertical y el tejado puede verse desplazado respecto al contorno;
  el contorno (muro a nivel del suelo) es lo correcto.
- **Ver metadatos de una foto** (🛫 Vuelo → Verificación en campo): muestra lo que la app lee de una foto y su XMP
  en bruto, para confirmar las etiquetas reales del Mini 4 Pro. Se lee en el dispositivo; no se envía nada.

## 0.9.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

- **Inicio en tres pasos**: 1 · Medir una casa (se escribe la dirección y la app busca, vuela al sitio y saca las
  medidas oficiales sin más clics), 2 · Volar para comprobar (crea el vuelo de control sobre la casa medida; sin
  casa, abre el plan de vuelo con un aviso), 3 · Ver el resultado (procesar o cargar el modelo y medir).
- Las 17 tareas anteriores no se eliminan: quedan plegadas bajo «Todas las herramientas» (se recuerda si se abre).

## 0.8.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

- **Casa automática** (📐 Medir y pantalla de inicio): se toca un edificio y la app lee su huella en la medición
  oficial (amtliche Vermessung, WFS de geodienste.ch): longitud de cada lado rotulada en el mapa, largo × ancho,
  perímetro, superficie de planta, parcela y dirección (GWR por EGID). Las alturas (cumbrera, tejado sobre el muro,
  punto más alto, desnivel del terreno) se estiman con el LiDAR oficial (swissSURFACE3D − swissALTI3D 0,5 m).
- **Vuelo de control** con un clic desde esa ficha: rejilla doble sobre la casa con 15 m de margen y altura con
  al menos 25 m sobre el punto más alto; el dron pasa a servir para comprobar y para lo que el catastro no tiene
  (fachadas, estado actual, detalle del tejado).
- Límites: la huella es el muro a nivel del suelo (sin aleros ni balcones); las alturas son estimación (± 0,3 m,
  árboles y chimeneas cuentan); servicio comprobado solo en el cantón de Berna (✅ BE, ❓ resto). Nada validado
  todavía contra una medición con cinta.

## 0.7.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

- **Seguridad de la ruta** (🛫 Vuelo, con cualquier plan, órbita o barrido): compara la altura del dron en cada
  metro de la ruta con el modelo de superficie oficial (edificios y árboles), marca en el mapa los puntos con menos
  de 5 m de margen, recomienda la altura de regreso a casa (RTH), avisa de agua, líneas de alta tensión y obstáculos
  aeronáuticos en la zona, de rachas medidas, de duración excesiva y de distancia al despegue.
- Límites: el LiDAR tiene unos años; no ve cables finos, grúas ni obras nuevas; supone que se despega junto al primer
  punto; la red de aguas incluye arroyos canalizados bajo tierra (puede avisar de agua que no se ve). No sustituye
  mantener el dron a la vista.

## 0.6.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

- **Barrido de fachada**: nuevo tipo de vuelo. Trazas la línea del muro y el dron lo recorre en franjas, de frente,
  con cámara horizontal y solape; eliges distancia, altura y lado. Misión KMZ y cifras para volarlo a mano.
- **Casa 3D para CAD (DXF)**: a partir de los faldones medidos genera un modelo de masas limpio (tejado en caras
  planas + paredes hasta el terreno), ligero y editable en Archicad o Vectorworks.
- Guía `docs/CASA_3D_CAD.md`: los tres caminos para llevar una casa a CAD y qué volar para cada uno.
- Sin validar: ninguna misión se ha volado; el DXF de la casa no se ha abierto en Archicad ni Vectorworks.

## 0.5.0 — 2026-12-03 (rama de trabajo, **sin publicar**) — rediseño

- **Identidad nueva**: índigo + coral, tipografía más marcada, tarjetas redondeadas, paneles flotantes translúcidos
  sobre el mapa. Tema claro por defecto (el oscuro también se ha rehecho).
- **Barra lateral de iconos** con los cinco espacios de trabajo (iconos de línea propios); en el móvil pasa abajo.
- **Pantalla de inicio «¿Qué quieres hacer?»**: 16 tareas en cuatro grupos que abren el espacio de trabajo y la
  herramienta adecuados. Sustituye a la apertura automática del manual. Se vuelve a ella con el logotipo.
- **Herramientas como fichas** con icono grande, y **guía sobre el mapa** con la instrucción de la herramienta activa.
- Sin cambios en cálculos ni en datos guardados.

## 0.4.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

### Nuevo
- **Cortina antes/después**: al elegir una ortofoto histórica aparece un deslizador que la compara con la actual
  sobre el mismo mapa.
- **Doble rejilla** en el plan de vuelo: segunda pasada perpendicular para tejados inclinados y modelos 3D.
- **Peligros naturales** en la Radiografía y su PDF: nivel del mapa cantonal de peligros en el punto (servicio
  geodienste.ch; verificado en el cantón de Berna).
- **Aviso de versión nueva** cuando el navegador ha descargado una actualización.

### Sin validar
- El mapa de peligros solo se ha comprobado en Berna; otros cantones pueden no publicarlo por este servicio (la app
  lo indica como «sin dato»). El servicio no devuelve el proceso concreto (agua, deslizamiento…) en su capa resumen.
- La doble rejilla, como el resto de misiones, no se ha volado.

## 0.3.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

### Nuevo
- **El modelo cargado se conserva por proyecto** (IndexedDB): al recargar la página o volver otro día, el DSM
  reaparece solo. Se puede quitar desde 📐 Medir.
- **Control de cotas (RMSE)**: compara los puntos de cota conocida (GCP y puntos GPS) con el modelo y da RMSE,
  sesgo, error máximo y LE95.
- **Paquete CAD (ZIP)** para Archicad y Vectorworks: DXF 3D, nube XYZ en LV95 absoluto, sólido STL en metros y un
  LEEME bilingüe con el desplazamiento de origen y los pasos de importación.
- **Sin conexión de verdad**: el service worker descarga la app completa en la primera visita, ya no guarda
  respuestas de error y limpia versiones antiguas.

### Sin validar
- Las rutas de menú del LEEME para Archicad y Vectorworks no se han probado en los programas.
- El arranque sin conexión se probó en Chromium, no en Safari de iPhone.

## 0.2.0 — 2026-12-03 (rama de trabajo, **sin publicar**)

### Nuevo
- **Espacios de trabajo**: 📍 Sitio, 🛫 Vuelo, ⚙️ Procesar, 📐 Medir, 📄 Entregar. Paleta de comandos (Ctrl+K). Tema
  claro/oscuro.
- **Medición de cubiertas (Dachaufmass)**: faldones con plano ajustado al modelo o pendiente a mano; cumbrera,
  alero, borde lateral, limatesa, limahoya y borde de cubierta plana; cantidades con merma, precios e informe PDF.
- **Curvas de nivel** y **mapa de pendientes**; las curvas se exportan en el DXF 3D (capa CURVAS).
- **Maqueta STL** del modelo cargado, cerrada, a escala y en milímetros.
- **Centro DJI Mini 4 Pro**: equipo, baterías, mantenimiento, checklist previa al vuelo, 9 perfiles de captura con
  velocidad e intervalo para vuelo manual asistido.
- **Formato de misión nativo de DJI Fly** (recto o curvo), con el formato anterior como alternativa.
- **Modelo de superficie oficial con edificios** (swissSURFACE3D Raster, 0,5 m).
- **Ortofotos históricas** de swisstopo por año real de vuelo.
- Radiografía: geología, clase de terreno sísmico, radón, ISOS, bienes culturales. ÖREB en 9 cantones.
- Control de calidad de fotos: sobre/subexposición, modelo de cámara, inclinación del gimbal.
- Servidor de procesado configurable desde la app publicada (dirección y token).
- 40 pruebas unitarias (`npm test`), obligatorias para desplegar.

### Corregido
- Distancias y áreas medían un 0,3 % de menos (cálculo sobre esfera) → elipsoide WGS84.
- Óptica del Mini 4 Pro: 9,6 × 7,2 mm y 6,72 mm (antes 9,8 × 7,3 / 6,7; la huella salía 2–4 % optimista).
- Límite de waypoints: 200 (oficial). Aviso si quedan menos de 2 s entre fotos.
- Suiza 3D: ondulación del geoide del sitio en lugar de una constante.
- Las herramientas de medir permanecen activas tras cada trazo.
- La guía decía que mover el stick cancela la misión: se detiene con el botón de pausa.

### Seguridad
- Escapado de todo texto en informes y popups; filtro de URL de imagen.
- Importación de proyectos validada campo a campo.
- Proxy de procesado: solo `127.0.0.1` por defecto, token obligatorio para abrirlo a la red, CORS por lista de
  orígenes, límites de subida, borrado de temporales, validación de identificadores. NodeODM publicado solo en
  `127.0.0.1`.
- Almacenamiento lleno: aviso en vez de fallo; pantalla de error con copia de rescate.
- `npm audit fix`: de 23 a 17 avisos (los restantes, en herramientas de compilación de una dependencia).

### Cambios que notarás
- La barra lateral ya no tiene dos pestañas sino cinco. Fachadas, inspecciones y exportaciones están en 📄 Entregar;
  cobertura de fotos y libro de vuelos, en 🛫 Vuelo.
- Los planes de vuelo dan cifras algo distintas (óptica corregida).
- Los proyectos guardados siguen funcionando sin migración; se añade `roof` al proyecto y una clave nueva
  `workpulse.fleet.v1` para el Centro del dron.

## 0.1.0 — hasta 2026-11 (publicada)

31 entregas: mapa suizo, mediciones, volúmenes, plan de vuelo, órbita, control de calidad, OpenDroneMap, libro de
vuelos, radiografía, ÖREB (Berna), Suiza 3D, fachadas, Situationsplan, inspecciones, DXF/XYZ, manual, tour, ES/DE.
