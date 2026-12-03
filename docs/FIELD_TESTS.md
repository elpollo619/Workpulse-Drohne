# Protocolo de validación en vuelo real — DJI Mini 4 Pro + RC 2

> **Fecha de redacción: 2026-12-03.** Ninguna de estas pruebas se ha hecho
> todavía. Hasta que la tabla de resultados de cada una esté rellena, la app
> **no puede prometer ninguna exactitud** (ver
> [ACCURACY_VALIDATION.md](ACCURACY_VALIDATION.md)).
>
> Constantes usadas en todos los cálculos (de
> [DJI_MINI_4_PRO.md §3](DJI_MINI_4_PRO.md)): sensor 9,6 × 7,2 mm, focal
> 6,72 mm, 4032 × 3024 px a 12 MP; intervalo mínimo 2 s a 12 MP y 5 s a 48 MP;
> incertidumbre ±3 %.
>
> Leyenda: ✅ doc oficial · 🟡 comunidad · ❓ sin verificar.

## Normas comunes

### Seguridad y legalidad (recordatorio breve)

Resumen completo en
[DJI_MINI_4_PRO.md §5](DJI_MINI_4_PRO.md#5-normativa-suiza-esencial-dron--250-g-clase-c0-con-cámara).

- Operador registrado y dron rotulado; mapa
  [map.geo.admin.ch](https://map.geo.admin.ch) (capa
  `ch.bazl.einschraenkungen-drohnen`) consultado **el mismo día**.
- Máx. 120 m sobre el terreno, VLOS, nunca sobre concentraciones de personas.
- Batería estándar (con la Plus deja de ser C0 y pasa de 249 g).
- Permiso del propietario del terreno o edificio; avisar a vecinos si se
  fotografían fachadas.
- Viento medio < 8 m/s (límite técnico 10,7 m/s), sin lluvia, −10…40 °C.
- **Pausa = botón de pausa de vuelo.** El stick no cancela una misión.
- Volver con ≥ 30 % de batería.

### Configuración de cámara por defecto

| Ajuste | Valor | Motivo |
|---|---|---|
| Resolución | **12 MP, 4:3** | Intervalo de 2 s; lectura de rolling shutter 21 ms frente a 58 ms a 48 MP 🟡 |
| Formato | JPEG (o JPEG+DNG si se ha medido que sostiene el intervalo ❓) | ODM usa JPEG |
| Modo | Pro, obturación fija **≤ 1/400 s**, ISO automático (tope 800) | Desenfoque de movimiento |
| Balance de blancos | Fijo (soleado o nublado) | Textura uniforme |
| Enfoque | AF una vez a la altura de trabajo, luego no tocar | Calibración estable |
| Hora del RC 2 | Automática | Fechas EXIF correctas |

### Material común

Cinta métrica de 30–50 m **o** distanciómetro láser (anotar su tolerancia),
dianas GCP impresas (mín. 6; damero de 30–40 cm para vuelos a ≤ 60 m: ≥ 15 px
de lado), clavos o pesos, libreta o móvil, 3 baterías, 2 microSD, portátil con
NodeODM. Para pruebas con exactitud absoluta: receptor GNSS RTK (swipos o
similar) o estación total — **sin él no se puede medir la exactitud absoluta**.

### Flujo en la app (igual en todas las pruebas)

1. **📍 Sitio** — crear proyecto, localizar, comprobar restricciones.
2. **🛫 Vuelo** — dibujar zona, fijar parámetros, exportar KMZ (o anotarlos
   para vuelo manual).
3. **⚙️ Procesar** — subir fotos a NodeODM en el PC; opciones: `--rolling-shutter`
   siempre que se haya disparado en movimiento ✅
   ([doc ODM](https://docs.opendronemap.org/arguments/rolling-shutter/)); con
   GCP, adjuntar `gcp_list.txt`.
4. **📐 Medir** — tomar las medidas de la prueba.
5. **📄 Entregar** — exportar informe y datos.

Si la app no tiene la herramienta que pide una prueba, **anótalo como
carencia**; no lo sustituyas con otro programa sin decirlo en el resultado.

### Cómo informar de vuelta

Por cada prueba: la tabla de resultados rellena, la carpeta de fotos original,
el informe de calidad de ODM (PDF), el registro de vuelo `.txt`, versión de DJI
Fly y de firmware, meteorología, y dos o tres capturas de pantalla de la app.

---

## Prueba 0 — ¿Carga y vuela nuestro KMZ en DJI Fly?

**Requiere vuelo real.** Es previa a todo lo demás.

**Objetivo.** Saber si DJI Fly 1.21.18 en el RC 2 abre y ejecuta el KMZ que
genera la app, y obtener un KMZ nativo de referencia.

**Requisitos.** Campo abierto ≥ 100 × 100 m, sin árboles, cables, personas ni
edificios; ordenador con cable USB-C de datos; alguien que observe el dron
mientras tú miras la pantalla.

### Parte A — en casa, sin volar (30 min)

1. En DJI Fly crea una misión de 3 waypoints con: foto en uno, inclinación de
   gimbal −90° en uno, rumbo «Custom» en uno. Guarda.
2. Conecta el RC 2 por USB y copia al PC:
   `Android/data/dji.go.v5/files/waypoint/<UUID>/<UUID>.kmz` y la carpeta
   `waypoint/capability/`.
3. Descomprime el KMZ (es un zip) y compáralo con
   [DJI_WPML_NATIVE.md §2](DJI_WPML_NATIVE.md). Anota: namespace,
   `droneEnumValue`, si `template.kml` tiene waypoints, `actionGroupMode`,
   numeración de `actionGroupId`, `waypointGimbalPitchAngle`,
   `waypointHeadingAngleEnable`, formato de números.
4. Genera en la app una rejilla **mínima**: 2 pasadas, 6–10 waypoints, 30 m de
   altura, 2 m/s. Sustituye el KMZ del hueco
   ([flujo (a)](DJI_FLIGHT_WORKFLOWS.md)). Fuerza el cierre de DJI Fly y ábrelo.
5. ¿Aparece la misión? ¿Con cuántos waypoints? ¿Alturas, velocidad, «End of
   Flight» y «On Signal Lost» correctos?

Si en el paso 5 la misión sale vacía o no aparece, **no se vuela**: se informa
y se corrige el generador.

### Parte B — en campo

| Parámetro | Valor |
|---|---|
| Altura | 30 m (por encima de cualquier obstáculo del campo, por debajo de todo límite) |
| Velocidad | 2 m/s |
| Waypoints | 6–10, lados de ≥ 20 m |
| Evitación de obstáculos | Brake |
| RTH | Altura 40 m, punto de origen actualizado |

1. Despega a mano junto al WP0, sube a 30 m, comprueba GNSS y enlace.
2. Abre la misión **sin editar ni guardar**. Revisa la ruta sobre el mapa.
3. **Dedo sobre el botón de pausa.** Pulsa GO.
4. Observa y anota lo de la tabla.
5. Ante cualquier comportamiento inesperado: pausa, y vuelta manual.
6. Tras aterrizar: cuenta fotos en la microSD; copia el KMZ del mando otra vez
   y compáralo con el que subiste (¿lo reescribió DJI Fly?).
7. Segunda pasada opcional: abre la misión, pulsa *Save and Exit*, reábrela.
   ¿Sigue igual la ruta? (comprueba la trampa de
   [FlyPath #13](https://github.com/dronnix-io/FlyPath/issues/13)). **No la
   vueles si cambió.**

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| La misión aparece con todos los waypoints | 100 % | Requisito básico |
| Orden de recorrido | Igual al planificado | Seguridad |
| Altura en cada punto | ± 2 m de lo planificado (leída en pantalla) | Barómetro + lectura |
| Fotos en tarjeta / waypoints con foto | 100 % | Con 2 m/s y ≥ 20 m entre puntos hay 10 s entre fotos, muy por encima del mínimo de 2 s ✅ |
| Gimbal a −90° en la **primera** foto | Sí | Trampa conocida 🟡 |
| Fin de misión | El configurado | Hay un reporte de que DJI Fly lo ignora 🟡 |

**Resultados**

| Observación | Resultado |
|---|---|
| Fecha / lugar / meteo | |
| Firmware aeronave / RC 2 / DJI Fly | |
| A3: namespace del KMZ nativo | |
| A3: `droneEnumValue` / `SubEnum` | |
| A3: ¿waypoints en `template.kml`? | |
| A3: `actionGroupMode`; numeración de grupos | |
| A3: `capability` velocidad / gimbal | |
| A5: ¿carga nuestro KMZ? nº de waypoints | |
| B: ¿recto o curvo? ¿para en cada punto? | |
| B: fotos obtenidas / esperadas | |
| B: gimbal en la primera foto | |
| B: acción al terminar | |
| B6: ¿DJI Fly reescribió el KMZ? | |
| B7: ¿se desordena al guardar? | |
| **Veredicto** (apto / no apto / apto con cambios) | |

---

## Prueba 1 — Terreno pequeño → ortofoto y distancia conocida

**Pipeline: puede ensayarse ya con datasets públicos** (solo comprueba que
⚙️ Procesar y 📐 Medir funcionan, no la exactitud del Mini 4 Pro): la página
oficial de ODM <https://www.opendronemap.org/odm/datasets/> lista, entre otros,
`bellus` (122 imágenes, con GCP), `sheffield_cross` (172, con GCP), `copr` (41,
con GCP) y `brighton_beach` (18, sin GCP, útil como prueba rápida). ❓ No pude
abrir los repositorios para comprobar qué muestran ni con qué cámara.
**La validación requiere vuelo real.**

**Objetivo.** Medir en la ortofoto una distancia conocida y cuantificar el
error de escala, sin GCP y con GCP.

**Requisitos.** Parcela llana de ~50 × 50 m; cinta o láser; 6 dianas; (opcional)
GNSS RTK.

**Plan de captura**

| Parámetro | Valor |
|---|---|
| Altura | 40 m → GSD ≈ 1,42 cm/px; huella 57 × 43 m |
| Solapes | 80 % frontal / 70 % lateral → foto cada 8,6 m, pasadas cada 17,1 m |
| Velocidad | 3 m/s (máx. teórico a 2 s: 4,3 m/s) |
| Resolución / intervalo | 12 MP; una foto por waypoint, o Timed Shot 2 s |
| Extra | Segunda rejilla perpendicular (contra el efecto cúpula 🟡) |
| Fotos estimadas | ~60–90 con la rejilla cruzada |

**Datos de referencia a medir in situ**
- 3 distancias entre dianas: una de ~10 m, una de ~30 m, una diagonal de ~50 m.
  Medir cada una **dos veces**; anotar ambas.
- Si hay RTK: coordenadas LV95/LN02 de las 6 dianas (4 como GCP, 2 como chequeo).

**Checklist.** Dianas planas y visibles desde arriba · distancias medidas antes
de volar · cámara según tabla común · foto de cada diana desde el suelo con su
número.

**Procesamiento.** ODM dos veces con las mismas fotos: (a) sin GCP;
(b) con 4 GCP (si hay RTK). `--rolling-shutter` si se disparó en movimiento.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Error de distancia **con** GCP | ≤ máx(3 × GSD ≈ 4 cm; 0,2 %) | En Mini 2 a 60 m con GCP: 1,7 × GSD en planta 🟡 [Mugnai & Tucci 2022](https://www.mdpi.com/2072-4292/14/3/726); una distancia combina dos puntos (×√2) |
| Error de distancia **sin** GCP | ≤ 1 % (hipótesis a contrastar) | ❓ No hay dato publicado para este dron; el umbral es un objetivo, no una expectativa fundada |
| Repetibilidad de la medida de referencia | Las dos medidas de cinta difieren < 1 cm | Si no, la referencia no sirve |
| Informe ODM | Todas las fotos alineadas; error de reproyección < 1,5 px | Práctica habitual |

**Resultados esperados.** Con GCP, 2–5 cm. Sin GCP, error de escala de décimas
de % a ~1 %, y posición absoluta desplazada metros.

**Evaluación.** `error = medida_app − referencia`; error relativo
`= error / referencia`. Usar las 3 distancias; informar la peor.

| Distancia | Referencia 1 (m) | Referencia 2 (m) | App sin GCP (m) | Error (cm / %) | App con GCP (m) | Error (cm / %) |
|---|---|---|---|---|---|---|
| D1 (~10 m) | | | | | | |
| D2 (~30 m) | | | | | | |
| D3 (~50 m) | | | | | | |
| GSD según ODM (cm) | | | | | | |
| Error de reproyección (px) | | | | | | |
| **Veredicto** | | | | | | |

---

## Prueba 2 — Cubierta plana → superficie, perímetro, elementos

**Requiere vuelo real** (el pipeline puede ensayarse con los datasets de la
Prueba 1).

**Objetivo.** Medir superficie y perímetro de una cubierta plana y localizar
elementos (lucernarios, chimeneas, sumideros).

**Requisitos.** Cubierta plana accesible con seguridad **o** con plano fiable;
cinta o láser.

**Plan de captura**

| Parámetro | Valor |
|---|---|
| Altura | 30 m **sobre la cubierta** → GSD ≈ 1,06 cm/px; huella 43 × 32 m |
| Solapes | 80 / 75 → foto cada 6,4 m, pasadas cada 10,7 m |
| Velocidad | 2,5 m/s (máx. a 2 s: 3,2 m/s) |
| Resolución | 12 MP |
| Margen | Una huella más allá del borde por cada lado (para ver los petos) |
| Extra | Una vuelta oblicua a −60° alrededor |

Atención: la altura del waypoint es sobre el **despegue**. Si despegas en el
suelo y la cubierta está a 9 m, programa 39 m.

**Datos de referencia.** Longitud de cada lado (dos medidas); dimensiones de
2–3 elementos; superficie calculada con esas medidas.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Perímetro | ± 1 % | Suma de lados; errores de borde de ~2–3 px por vértice |
| Superficie | ± 2 % | Un 1 % lineal se propaga a ~2 % en área |
| Dimensión de elementos (≥ 0,5 m) | ± 3 cm | ≈ 3 × GSD |
| Elementos detectables | 100 % de los ≥ 30 cm | 30 cm ≈ 28 px |

**Resultados esperados.** Cumple con escala por GCP o por una distancia
conocida. Los bordes con peto alto pueden salir desplazados en la ortofoto
(efecto de relieve): medir sobre el borde superior de forma coherente.

| Magnitud | Referencia | App | Error abs. | Error % | ¿Cumple? |
|---|---|---|---|---|---|
| Lado A (m) | | | | | |
| Lado B (m) | | | | | |
| Perímetro (m) | | | | | |
| Superficie (m²) | | | | | |
| Elemento 1 (m) | | | | | |
| Elemento 2 (m) | | | | | |
| Elementos encontrados / existentes | | | | | |
| **Veredicto** | | | | | |

---

## Prueba 3 — Edificio completo → modelo 3D, fachadas, cobertura

**Requiere vuelo real.** ❓ No identifiqué un dataset público de edificio con
oblicuas cuya idoneidad pudiera verificar.

**Objetivo.** Obtener un modelo 3D completo y cuantificar cobertura y
dimensiones.

**Requisitos.** Edificio aislado de 1–3 plantas con ≥ 15 m libres alrededor;
láser; permiso; sin personas.

**Plan de captura**

| Bloque | Parámetros |
|---|---|
| Nadir | 40 m sobre el suelo, 80/70, 3 m/s, 12 MP |
| Órbita alta | Radio 20–25 m, altura = edificio + 10 m, gimbal ≈ −45°, foto cada ~10° (36 fotos), 1,5 m/s |
| Órbita media | Mismo radio, altura ≈ alero, gimbal −20…−30°, 36 fotos |
| Órbita baja | Radio 12–15 m, altura ≈ mitad de fachada (≥ 4 m), gimbal −5…−10°, 36–48 fotos |

A 15 m de la fachada el GSD es ≈ 0,53 cm/px. Usar
[flujo (c)](DJI_FLIGHT_WORKFLOWS.md): órbita nativa con POI (C1) o nuestro KMZ
de órbita (C2) **solo si la Prueba 0 fue apta**. Parada o `hover` de 1–2 s por
foto.

**Datos de referencia.** Longitud de 2 fachadas a nivel de suelo; altura de
alero o cumbrera en un punto (láser); 2 anchos de hueco.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Fotos alineadas | ≥ 95 % | Conexión entre nadir y oblicuas |
| Cobertura de fachadas | ≥ 90 % de la superficie visible sin huecos > 0,5 m | Criterio propio; los huecos bajo aleros y tras vegetación son esperables |
| Longitud de fachada | ± 1 % o ± 5 cm | Coherente con Prueba 1 |
| Altura | ± 2 % o ± 10 cm | La vertical es el eje débil 🟡 (5–20 cm en Mini 2: [Mugnai & Tucci](https://www.mdpi.com/2072-4292/14/3/726), [Barbosa et al.](https://doi.org/10.5194/isprs-archives-XLVIII-4-W8-2023-31-2024)) |

**Resultados esperados.** Cubierta y fachadas altas bien; zócalos, zonas bajo
voladizos, vidrio y superficies lisas con huecos o ruido.

| Magnitud | Referencia | App | Error | ¿Cumple? |
|---|---|---|---|---|
| Fotos alineadas / totales | | | | |
| Fachada 1 (m) | | | | |
| Fachada 2 (m) | | | | |
| Altura (m) | | | | |
| Cobertura estimada por fachada N/E/S/O (%) | | | | |
| Huecos mayores (dónde, tamaño) | | | | |
| ¿Frenó la evitación de obstáculos? ¿dónde? | | | | |
| **Veredicto** | | | | |

---

## Prueba 4 — Fachada → vista rectificada, ventanas, plano

**Requiere vuelo real.**

**Objetivo.** Producir una ortoimagen de fachada y medir huecos sobre ella.

**Requisitos.** Fachada plana de ≥ 10 m con ventanas accesibles para medir;
láser; ≥ 15 m libres delante; 4 dianas pegadas a la fachada (si se quiere
escala rigurosa) o 2 distancias conocidas sobre ella.

**Plan de captura**

| Parámetro | Valor |
|---|---|
| Distancia a fachada | 12–15 m → GSD ≈ 0,43–0,53 cm/px; huella a 15 m: 21 × 16 m |
| Patrón | Rejilla **vertical**: pasadas horizontales a alturas separadas 4–5 m (solape 70 %), fotos cada 4 m (solape 80 %) |
| Gimbal | 0° (perpendicular). Añadir una pasada a ±20–30° de guiñada por cada extremo y una desde arriba a −30° |
| Velocidad | Parar en cada foto, o ≤ 1 m/s con Timed Shot 2 s |
| Resolución | 12 MP. Opcional: repetir a 48 MP **parado** para comparar |

❓ La app genera órbitas, no rejillas verticales de fachada: probablemente haya
que volarla a mano. Anotar si fue así.

**Datos de referencia.** Ancho y alto de 3 ventanas; distancia entre ejes de 2
huecos; altura de un elemento conocido.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Ancho/alto de ventanas | ± 2 cm | ≈ 4 × GSD a 15 m; el borde real de una carpintería es ambiguo a ±1 cm |
| Distancias entre huecos (> 3 m) | ± 0,5 % o ± 2 cm | Escala |
| Rectitud | Una línea recta real se desvía < 2 cm en 10 m | Detecta deformación por calibración |
| Vidrios | Se aceptan huecos; **no** se aceptan ventanas desplazadas | El vidrio no se reconstruye bien |

| Magnitud | Referencia (cm) | App (cm) | Error (cm) | ¿Cumple? |
|---|---|---|---|---|
| Ventana 1 ancho / alto | | | | |
| Ventana 2 ancho / alto | | | | |
| Ventana 3 ancho / alto | | | | |
| Entre ejes | | | | |
| Desviación de rectitud en 10 m | | | | |
| ¿Volado a mano o con KMZ? | | | | |
| **Veredicto** | | | | |

---

## Prueba 5 — Acopio o excavación → volumen

**Pipeline: puede ensayarse ya** con cualquier dataset de terreno de la
Prueba 1 (calcular un volumen sobre el DSM comprueba la herramienta, no la
exactitud). **La validación requiere vuelo real y un volumen de referencia.**

**Objetivo.** Medir un volumen y compararlo con una referencia independiente.

**Requisitos.** Un cuerpo de volumen conocible: (a) acopio medido con GNSS
RTK/estación total; (b) zanja o foso de geometría simple medible con cinta;
(c) objeto de volumen conocido (contenedor, pila de palés). Mínimo ~5 m³.
5–6 dianas alrededor, fuera del acopio, sobre suelo firme.

**Plan de captura**

| Parámetro | Valor |
|---|---|
| Altura | 30–40 m sobre la base → GSD 1,06–1,42 cm/px |
| Solapes | 80 / 75 |
| Velocidad | 2,5–3 m/s, 12 MP |
| **Obligatorio** | Rejilla cruzada **y** una órbita a −45° |

Justificación del «obligatorio»: en una prueba de un proveedor con Mini 5 Pro,
solo nadir dio volúmenes 3,4–5,5 % altos; con rejilla cruzada y −45° quedó en
±1 % 🟡 ([Mini5Planner](https://www.anleggtech.no/en/mini5planner/guides/mini-5-pro-grid-mapping-dji-fly)).
Es un único test con otro dron.

**Datos de referencia.** Volumen de referencia y **su incertidumbre**; cotas
relativas de 3–4 puntos de la base; una distancia horizontal de control.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Volumen (nadir + cruzada + oblicua, con escala verificada) | ± 5 % | Margen sobre el ±1 % del proveedor; la cota es el eje débil |
| Volumen solo nadir | Se **registra**, no se exige | Cuantifica el sesgo en nuestro equipo |
| Diferencias de cota entre puntos de la base | ± 5 cm | Detecta el efecto cúpula |
| Incertidumbre de la referencia | < 2 % | Si no, la prueba no discrimina |

**Evaluación.** Definir la base igual en referencia y app (plano por los puntos
de base). Procesar dos veces: solo nadir, y todo. Anotar ambos.

| Magnitud | Referencia | App solo nadir | Error % | App completo | Error % | ¿Cumple? |
|---|---|---|---|---|---|---|
| Volumen (m³) | | | | | | |
| Incertidumbre de la referencia (%) | | | | | | |
| Δcota P1–P2 (cm) | | | | | | |
| Δcota P1–P3 (cm) | | | | | | |
| Distancia de control (m) | | | | | | |
| Definición de la base usada | | | | | | |
| **Veredicto** | | | | | | |

---

## Prueba 6 — Seguimiento de obra → dos fechas, cambios, informe

**Requiere vuelo real en dos fechas.** El mecanismo de comparación puede
ensayarse antes procesando dos veces un mismo dataset público con distinto
subconjunto de fotos (debe dar «sin cambios» dentro del ruido).

**Objetivo.** Comprobar que dos levantamientos se superponen lo bastante bien
como para detectar cambios reales, y saber cuál es el cambio mínimo detectable.

**Requisitos.** Misma zona en dos fechas (≥ 1 semana, o el mismo día con un
cambio **provocado**: mover un palé, añadir un montón de ~1 m³ medido);
≥ 5 marcas **permanentes** (clavos topográficos, pintura) fuera de la zona de
cambio; mismo KMZ, misma altura, hora similar.

**Plan de captura.** Idéntico en ambas fechas: 40 m, 80/70, 3 m/s, 12 MP,
rejilla cruzada. Despegar del **mismo punto** (las alturas son relativas al
despegue ✅).

**Datos de referencia.** Posición de las marcas permanentes (RTK si lo hay);
descripción y dimensiones del cambio provocado.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Desajuste en planta en marcas estables, con GCP comunes | ≤ 3 × GSD ≈ 4 cm | Dos levantamientos, cada uno ~1,7 × GSD 🟡, combinados |
| Desajuste en cota en zonas estables, con GCP comunes | ≤ 6 cm (mediana) | Vertical ≈ 2,2 × GSD por levantamiento 🟡, combinado |
| Sin GCP | Se **registra** el desajuste; se espera de metros | El GNSS de consumo no es repetible a cm ❓ |
| Cambio provocado detectado | Sí, con volumen ± 10 % | Demuestra utilidad práctica |
| Falsos cambios en zona estable | Ninguno > 10 cm de cota en superficies duras | Umbral de ruido |

**Resultados esperados.** Sin GCP comunes hará falta alinear manualmente una
fecha sobre la otra con las marcas. La vegetación y las sombras producen falsos
cambios.

| Magnitud | Fecha 1 | Fecha 2 | Diferencia | ¿Cumple? |
|---|---|---|---|---|
| Fecha / hora / meteo | | | | |
| Marca 1 (E, N, H) | | | | |
| Marca 2 (E, N, H) | | | | |
| Marca 3 (E, N, H) | | | | |
| Desajuste medio en planta (cm) | | | | |
| Desajuste mediano en cota, zona estable (cm) | | | | |
| Cambio provocado: volumen ref. / medido (m³) | | | | |
| Falsos cambios (dónde, magnitud) | | | | |
| ¿Informe generado en 📄 Entregar? | | | | |
| **Veredicto** | | | | |

---

## Prueba 7 — Impresión 3D → captura, STL, Bambu Lab P2S

**Captura: requiere vuelo real.** El paso malla → STL → laminador → impresión
**puede ensayarse ya** con la malla de cualquier dataset público procesado.

**Objetivo.** Llegar de un edificio real a una maqueta impresa a escala
conocida, y comprobar que la escala se conserva.

**Requisitos.** Captura de la Prueba 3; PC con el laminador de Bambu Lab;
impresora; calibre.
❓ **Volumen de impresión de la P2S: no verificado aquí.** Consultar la ficha
del fabricante antes de elegir escala.

**Plan de captura.** El de la Prueba 3, añadiendo fotos de la cubierta desde
varias direcciones: la maqueta se mira sobre todo desde arriba.

**Procesamiento**
1. ⚙️ Procesar → malla texturizada (`odm_textured_model`).
2. Exportar a STL desde 📄 Entregar. Si la app no exporta STL: anotarlo como carencia.
3. Limpiar: recortar el terreno, cerrar la malla (debe ser un sólido cerrado),
   añadir base plana, reducir a un número de triángulos razonable.
4. Escalar: elegir escala (p. ej. 1:100 o 1:200) de modo que quepa en la
   impresora y que el detalle mínimo sea ≥ 0,8 mm (dos anchos de boquilla de 0,4 mm).
5. Laminar e imprimir.

**Datos de referencia.** Las longitudes de fachada y la altura de la Prueba 3.

**Criterios de aceptación**

| Criterio | Umbral | Justificación |
|---|---|---|
| Malla cerrada | 0 errores en el laminador | Requisito de impresión |
| Escala | Dimensión impresa = real / escala, ± 0,5 mm o ± 1 % | Tolerancia típica de FDM + error del modelo |
| Detalle | Ventanas y cubierta reconocibles; se anota el detalle mínimo visible | Cualitativo |
| Tiempo de preparación manual | Se **registra** | Decide si el flujo es viable como servicio |

| Magnitud | Valor |
|---|---|
| Escala elegida | |
| Triángulos antes / después de limpiar | |
| Errores de malla en el laminador | |
| Fachada 1: real / esperada a escala / impresa (mm) | |
| Altura: real / esperada a escala / impresa (mm) | |
| Detalle mínimo reconocible (mm en maqueta) | |
| Tiempo de limpieza manual (min) | |
| Tiempo y material de impresión | |
| ¿STL exportado desde la app? | |
| **Veredicto** | |

---

## Orden y dependencias

```
Prueba 0 ──► 1 ──► 2
          │    └─► 5 ──► 6
          └──► 3 ──► 4
                 └─► 7
```

- Sin Prueba 0 apta, las demás se vuelan con el
  [flujo (b)](DJI_FLIGHT_WORKFLOWS.md) manual, y se anota.
- La Prueba 1 fija el error de escala base: sin ella no se interpretan las otras.
- Trasladar cada veredicto al registro de
  [ACCURACY_VALIDATION.md §8](ACCURACY_VALIDATION.md).
