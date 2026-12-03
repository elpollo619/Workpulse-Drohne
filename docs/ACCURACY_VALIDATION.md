# Validación de exactitud — DJI Mini 4 Pro sin RTK

> **Fecha de redacción: 2026-12-03.** Estado: **nada validado todavía con
> nuestro equipo.** Las cifras de este documento proceden de estudios con
> **otros drones** (se indica en cada caso) o son estimaciones. Se sustituirán
> por valores propios al completar [FIELD_TESTS.md](FIELD_TESTS.md).
>
> Leyenda: ✅ doc oficial o norma · 🟡 estudio o comunidad (citado) · ❓ sin verificar.

## 1. Definiciones

| Término | Definición | Ejemplo |
|---|---|---|
| **GSD** | Tamaño en el terreno de un píxel de la imagen. Geometría pura | 1,42 cm/px a 40 m y 12 MP |
| **Resolución** | Detalle más pequeño realmente distinguible. Siempre peor que el GSD: enfoque, desenfoque de movimiento, Quad Bayer, compresión JPEG | A 48 MP el GSD se divide por 2, la resolución no |
| **Exactitud relativa** (interna) | Error de una medida *dentro* del modelo (distancia, área, volumen) respecto a su valor real | «Esta fachada mide 12,43 m ± 3 cm» |
| **Exactitud absoluta** | Error de posición respecto a un marco oficial (LV95 en planta, LN02 en cota) | «Este punto está en E/N ± 4 cm» |
| **Precisión / repetibilidad** | Dispersión entre mediciones repetidas del mismo objeto. Un resultado puede ser muy repetible y estar sesgado | Dos vuelos dan 12,43 y 12,44 m; el valor real es 12,60 m |
| **RMSE** | Raíz del error cuadrático medio en puntos de chequeo independientes. Incluye sesgo y dispersión | §5 |
| **GCP** | Punto de control: se **usa** en el ajuste | — |
| **Punto de chequeo** | Punto medido igual que un GCP pero **no usado** en el ajuste; solo sirve para evaluar | — |

Regla básica: **la exactitud solo se demuestra con puntos de chequeo.** El
residuo en los GCP mide el ajuste, no la exactitud, y la sobreestima
(Sanz-Ablanedo et al. 2018, <https://www.mdpi.com/2072-4292/10/10/1606> 🟡; solo
se leyó el resumen vía buscador).

## 2. Presupuesto de error

| Fuente | Afecta a | Magnitud | Mitigación | Estado |
|---|---|---|---|---|
| **GNSS de consumo** (GPS+Galileo+BeiDou, sin correcciones) | Absoluta, y la **escala** si no hay GCP | Metros en planta, más en cota (estimación general; **sin cifra publicada para este dron**) | GCP; o al menos una distancia conocida | ❓ |
| **Altitud en el EXIF** | Absoluta en cota | Desconocida; en un volcado público la altitud GPS era ilegible | Usar GCP con cota; no fiarse de la cota absoluta | ❓ / 🟡 [SANS diary](https://isc.sans.edu/diary/31014) |
| **Rolling shutter** | Relativa y absoluta | Desplazamiento durante la lectura: 5 px a 5 m/s y 60 m (12 MP, 21 ms); 27 px a 48 MP (58 ms) — cálculo propio con tiempos de ODM | Parar en cada foto o volar ≤ 3 m/s; `--rolling-shutter`; no usar 48 MP en movimiento | 🟡 [ODM](https://github.com/OpenDroneMap/ODM/blob/master/opendm/rollingshutter.py), [Vautherin et al. 2016](https://doi.org/10.5194/isprs-annals-III-3-139-2016) (otros drones) |
| **Autocalibración de la lente / efecto cúpula** | Cota sobre todo; volúmenes | Deformación sistemática en bloques nadir paralelos; +3,4…5,5 % en volumen en un test (Mini 5 Pro) | Rejilla cruzada, oblicuas, GCP repartidos (borde **e** interior) | 🟡 [James & Robson 2014](https://doi.org/10.1002/esp.3609); [Mini5Planner](https://www.anleggtech.no/en/mini5planner/guides/mini-5-pro-grid-mapping-dji-fly) |
| **Calidad de los GCP** | Absoluta | El modelo no puede ser mejor que sus GCP: RTK típico 1–2 cm en planta, 2–4 cm en cota (orden de magnitud general ❓) | Medir cada GCP dos veces; dianas ≥ 15 px; marcar el centro en ≥ 5 fotos | ❓ |
| **Identificación del punto en la imagen** | Todo | ~0,5–1 px por marcado | Dianas de alto contraste | ❓ regla práctica |
| **Datum vertical** | Absoluta en cota | La diferencia entre altura elipsoidal (GNSS) y altura de uso LN02 en Suiza es de **decenas de metros** (la app usa ~49,6 m como aproximación). LN02 tiene además distorsiones de decímetros respecto a LHN95 | Trabajar con GCP ya en LN02, o transformar con el geoide CHGeo2004 / servicio REFRAME de swisstopo, nunca con una constante | ✅ [swisstopo, geoide](https://www.swisstopo.admin.ch/en/geoid-en), [LN02](https://www.swisstopo.admin.ch/en/swiss-national-levelling-network-ln02) |
| **Marco planimétrico** | Absoluta en planta | WGS84/ETRS89 → LV95 es una transformación definida; el error grave típico es confundir LV03 con LV95 | Declarar siempre el marco en el entregable | ✅ [swisstopo](https://www.swisstopo.admin.ch/en/local-swiss-reference-frames) |
| **Objeto** | Relativa | Vidrio, agua, superficies lisas, vegetación, sombras: huecos y ruido | Luz difusa; no medir sobre esas zonas | práctica general |

Sin RTK ni GCP, el término dominante es el GNSS; con GCP, pasan a dominar la
calibración de la lente (cota) y el rolling shutter.

## 3. Qué exactitud cabe esperar en cada escenario

**Todas las cifras son de otros drones.** No existe, que yo haya encontrado,
ningún estudio revisado por pares con el Mini 4 Pro.

| Escenario | Relativa (distancias) | Absoluta planta | Absoluta cota | Base |
|---|---|---|---|---|
| **A. Sin GCP ni escala** | Desconocida; hipótesis ≤ 1 % | Metros | Metros o más | ❓ sin datos para este dron |
| **B. Solo barra de escala** (1–2 distancias conocidas) | La escala queda fijada al error de la referencia; forma interna sin controlar | Metros (no mejora) | Metros (no mejora) | ❓ razonamiento; a medir en Prueba 1 |
| **C. ≥ 5 GCP bien repartidos** | ~1–2 × GSD + error de GCP | **3–6 cm** | **5–20 cm** | 🟡 Mini 2: 3,6 / 4,7 cm a 60 m, GSD 2,1 cm ([Mugnai & Tucci 2022](https://www.mdpi.com/2072-4292/14/3/726)); Mini 2: 2,5 / **20,6 cm** a 80 m, GSD 2,6 cm ([Barbosa et al. 2024](https://doi.org/10.5194/isprs-archives-XLVIII-4-W8-2023-31-2024)) |
| **D. GCP + puntos de chequeo** | Igual que C | Igual que C, **pero demostrada** | Igual que C, **pero demostrada** | Es el único escenario que permite declarar una cifra |

Observaciones:
- En Mugnai & Tucci el mismo Mini 2 dio **peor** resultado a 30 m (5,8 / 7,7 cm)
  que a 60 m: bajar la altura no garantiza más exactitud.
- En Barbosa et al. el Phantom 4 Pro V2 (obturador mecánico) dio 3,6 cm en cota
  en el mismo vuelo en que el Mini 2 dio 20,6 cm. La cota de un dron de consumo
  sin obturador global **puede fallar mucho** aunque la planta sea buena.
- El Mini 4 Pro tiene mejor sensor que el Mini 2 (1/1,3" frente a 1/2,3"), lo
  que no permite deducir que sea más exacto ❓.
- Cifras comerciales para Mini 3 Pro / Mini 4 Pro (1,9 cm a 8 cm) existen pero
  se contradicen y no son ensayos independientes 🟡
  ([detalle](DJI_MINI_4_PRO.md#42-estudios-publicados-drones-de-consumo-comparables)).

## 4. Diseño de GCP y puntos de chequeo

| Punto | Recomendación | Base |
|---|---|---|
| Nº mínimo de GCP | 5 (4 esquinas + centro); mejor 6–8 | ✅ DJI Terra recomienda ≥ 5 GCP y ≥ 5 chequeos repartidos — <https://terra.dji.com/user-manual/en/accuracy-whitepaper/photogrammetry-accuracy.html> (vía buscador) |
| Reparto | Borde **y** interior; variar la cota si el terreno lo permite | 🟡 James & Robson; Sanz-Ablanedo |
| Nº de puntos de chequeo | **Norma ASPRS: mínimo 30** para declarar exactitud conforme a ella. En una obra pequeña es inviable: usar **≥ 5** y **declararlo** | ✅ ASPRS Ed. 2 (§5.3) |
| Independencia | Mismo instrumento que los GCP, pero nunca usados en el ajuste | ✅ |
| Exactitud de la referencia | ASPRS 2014: al menos **3 veces** mejor que la exactitud que se quiere demostrar; la Edición 2 lo relaja a **2 veces** e incorpora el error de la referencia en el cálculo | ✅ ASPRS (factores no reabiertos hoy en el PDF; comprobar antes de citarlos en un contrato) |
| Dianas | Lado ≥ 15 px (a 40 m: ≥ 21 cm; a 60 m: ≥ 32 cm) | regla práctica |

## 5. Cálculo del RMSE en puntos de chequeo

### 5.1 Fórmulas

Para *n* puntos de chequeo, con `Δx = x_modelo − x_ref` (ídem `y`, `z`):

```
RMSE_x  = sqrt( Σ Δx² / n )
RMSE_y  = sqrt( Σ Δy² / n )
RMSE_xy = sqrt( RMSE_x² + RMSE_y² )          (= RMSE_r en ASPRS 2014; RMSE_H en la Edición 2)
RMSE_z  = sqrt( Σ Δz² / n )
RMSE_3D = sqrt( RMSE_xy² + RMSE_z² )

media_x = Σ Δx / n        (sesgo; ídem y, z)
σ_x     = sqrt( Σ (Δx − media_x)² / (n − 1) )
```

Informar **siempre** también la media (sesgo) y el máximo: un RMSE de 4 cm con
media de 3,5 cm es un desplazamiento sistemático, no ruido.

### 5.2 Paso a nivel de confianza (solo con errores ~normales y sin sesgo)

| Magnitud | Fórmula | Origen |
|---|---|---|
| Horizontal al 95 % (CE95) | `1,7308 × RMSE_xy` (si `RMSE_x ≈ RMSE_y`) | ✅ NSSDA / ASPRS 2014 |
| Vertical al 95 % (LE95) | `1,9600 × RMSE_z` | ✅ NSSDA / ASPRS 2014 |
| Horizontal al 90 % (CE90) | `1,5175 × RMSE_xy` | ✅ estadística de la distribución circular normal |
| Vertical al 90 % (LE90) | `1,6449 × RMSE_z` | ✅ distribución normal |

Los factores 1,7308 y 1,9600 son los de la norma NSSDA (FGDC-STD-007.3-1998)
que adopta ASPRS 2014; **no los pude reverificar hoy en el documento original**
(el buscador no los devolvió). Son valores estándar, pero compruébalos antes
de un uso contractual.

Con n = 5–10 puntos estas conversiones son **poco fiables**: el RMSE de una
muestra tan pequeña tiene una incertidumbre propia de decenas de %. Con pocos
puntos, informar RMSE, media, máximo y *n*, sin convertir a 95 %.

### 5.3 Relación con las normas ASPRS

| Edición | Qué pide | Estado |
|---|---|---|
| **2014** (Ed. 1) | Clases por RMSE; exactitud al 95 % con los factores de 5.2; ≥ 20 puntos de chequeo | ✅ (resumen: <https://courses.ems.psu.edu/geog892/book/export/html/707>, no abierto hoy) |
| **2023** (Ed. 2 v1, aprobada 2023-08-23; v2 final en 2024) | **Elimina el nivel de confianza del 95 %**: la exactitud se declara solo como RMSE. `RMSE_x`/`RMSE_y` se unen en `RMSE_H`; aparece `RMSE_3D`. **Mínimo 30 puntos de chequeo**. La exactitud del propio levantamiento de referencia entra en el cálculo: `RMSE_H = sqrt(RMSE_H1² + RMSE_H2²)` (1 = producto, 2 = referencia) | ✅ <https://www.asprs.org/?p=27154>, <https://lidarmag.com/2023/10/06/the-asprs-positional-accuracy-standards-edition-2/> (vistos vía buscador; la fórmula combinada no se reabrió en el PDF) |

Con 5–10 puntos de chequeo **no se puede declarar conformidad ASPRS**. Sí se
puede decir «RMSE medido en *n* puntos», que es honesto y útil.

### 5.4 Procedimiento

1. Medir todos los puntos (GCP y chequeo) con el mismo equipo y en el mismo
   marco (LV95 / LN02). Anotar la exactitud declarada del equipo.
2. Decidir **antes de procesar** cuáles son de chequeo (los intercalados entre
   GCP, no los de las esquinas).
3. Procesar en ODM solo con los GCP.
4. Leer en 📐 Medir las coordenadas de cada punto de chequeo en la ortofoto
   (E, N) y en el DSM (H).
5. Calcular §5.1. Si un punto falla por > 3 × RMSE, revisar su marcado; **no**
   eliminarlo sin motivo documentado.
6. Rellenar el registro de §8.

## 6. Cómo declarar la exactitud en un entregable

Principios:
- Decir **qué** se midió, **cómo**, con **cuántos** puntos y en **qué marco**.
- Separar relativa de absoluta, y planta de cota.
- Sin puntos de chequeo: declararlo «no verificada».
- No usar «centimétrico» ni «topográfico» sin RMSE medido en ese proyecto.
- No presentar el GSD como exactitud.

### 6.1 Plantillas en español

**Sin GCP**
> Levantamiento fotogramétrico con dron de consumo (DJI Mini 4 Pro) sin puntos
> de control. Tamaño de píxel: [x,x] cm. Las medidas de distancia y superficie
> son orientativas; se comprobó una distancia de referencia de [xx,xx] m con
> una diferencia de [x,x] cm ([x,x] %). La posición absoluta y las cotas
> **no están verificadas** y no deben usarse para replanteo, lindes ni
> cálculo de volúmenes con valor contractual.

**Solo escala**
> Modelo escalado con [n] distancias medidas en obra con [instrumento,
> tolerancia]. Diferencia máxima en una distancia de comprobación
> independiente: [x,x] cm. Posición absoluta y cotas no verificadas.

**Con GCP y puntos de chequeo**
> Georreferenciado con [n] puntos de control medidos con [instrumento] en
> LV95 / LN02. Exactitud comprobada en [m] puntos de chequeo independientes:
> RMSE en planta [x,x] cm, RMSE en cota [x,x] cm, error máximo [x,x] cm.
> El número de puntos de chequeo es inferior al que exige la norma ASPRS (30),
> por lo que estas cifras son indicativas de este levantamiento y no una
> certificación.

**Volumen**
> Volumen calculado sobre el modelo de superficie respecto a [definición de
> la base]. Valor: [xxx] m³. Incertidumbre estimada: ± [x] %, basada en
> [prueba de validación n.º / fecha]. No sustituye a una medición oficial.

### 6.2 Vorlagen auf Deutsch (Schweiz)

**Ohne Passpunkte**
> Photogrammetrische Aufnahme mit einer Consumer-Drohne (DJI Mini 4 Pro) ohne
> Passpunkte. Bodenauflösung: [x,x] cm. Distanz- und Flächenmasse sind
> Richtwerte; eine Referenzdistanz von [xx,xx] m wurde mit einer Abweichung
> von [x,x] cm ([x,x] %) überprüft. Absolute Lage und Höhen sind **nicht
> überprüft** und dürfen nicht für Absteckungen, Grenzfragen oder vertraglich
> massgebende Volumenberechnungen verwendet werden.

**Nur Massstab**
> Das Modell wurde mit [n] vor Ort gemessenen Distanzen ([Instrument,
> Toleranz]) skaliert. Grösste Abweichung an einer unabhängigen
> Kontrolldistanz: [x,x] cm. Absolute Lage und Höhen sind nicht überprüft.

**Mit Passpunkten und Kontrollpunkten**
> Georeferenziert mit [n] Passpunkten, gemessen mit [Instrument] in
> LV95 / LN02. Genauigkeit überprüft an [m] unabhängigen Kontrollpunkten:
> RMSE Lage [x,x] cm, RMSE Höhe [x,x] cm, grösste Abweichung [x,x] cm.
> Die Anzahl Kontrollpunkte liegt unter der Anforderung der ASPRS-Norm (30);
> die Werte gelten deshalb als Richtwerte für diese Aufnahme und nicht als
> Zertifizierung.

**Volumen**
> Volumen berechnet aus dem Oberflächenmodell gegenüber [Definition der
> Bezugsfläche]. Wert: [xxx] m³. Geschätzte Unsicherheit: ± [x] %, gestützt
> auf [Validierungstest Nr. / Datum]. Ersetzt keine amtliche Vermessung.

## 7. Qué podemos prometer hoy

**Nada validado.** Esta tabla se rellena tras cada prueba de
[FIELD_TESTS.md](FIELD_TESTS.md). Hasta entonces, la app y sus documentos no
deben afirmar exactitudes para el Mini 4 Pro.

| Producto | Condición | Exactitud que podemos declarar | Respaldada por | Estado |
|---|---|---|---|---|
| El KMZ carga y vuela en DJI Fly | Mini 4 Pro + RC 2 | — | Prueba 0 | ⬜ pendiente |
| Distancia en ortofoto | Sin GCP | — | Prueba 1 | ⬜ pendiente |
| Distancia en ortofoto | Con GCP | — | Prueba 1 | ⬜ pendiente |
| Superficie y perímetro de cubierta | Con escala verificada | — | Prueba 2 | ⬜ pendiente |
| Dimensiones de edificio (planta / altura) | Nadir + órbitas | — | Prueba 3 | ⬜ pendiente |
| Medidas sobre fachada rectificada | 12–15 m de distancia | — | Prueba 4 | ⬜ pendiente |
| Volumen | Cruzada + oblicuas + escala | — | Prueba 5 | ⬜ pendiente |
| Detección de cambios | GCP comunes | — | Prueba 6 | ⬜ pendiente |
| Maqueta impresa a escala | — | — | Prueba 7 | ⬜ pendiente |
| Posición absoluta LV95 | Con GCP + chequeo | — | Pruebas 1, 6 | ⬜ pendiente |
| Cota absoluta LN02 | Con GCP + chequeo | — | Pruebas 1, 5, 6 | ⬜ pendiente |

Frases que hoy **no** están respaldadas y conviene retirar o matizar en la app
y en los docs: «instrumento de medición topográfica», «precisión
centimétrica», «GCP: precisión típica 2–5 cm» (en cota los estudios con Mini 2
llegan a 20 cm).

## 8. Registro de resultados

Una fila por levantamiento evaluado.

| Fecha | Prueba / proyecto | Altura (m) | GSD (cm) | MP | Captura (nadir / cruzada / oblicua) | `--rolling-shutter` | N.º GCP | N.º chequeo | Instrumento de referencia | RMSE_x (cm) | RMSE_y (cm) | RMSE_xy (cm) | RMSE_z (cm) | Sesgo z (cm) | Error máx. (cm) | Error de escala (%) | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | | | | | | | |
| | | | | | | | | | | | | | | | | | |
| | | | | | | | | | | | | | | | | | |

Hoja de cálculo por punto (copiar por levantamiento):

| Punto | Tipo (GCP / chequeo) | E ref | N ref | H ref | E modelo | N modelo | H modelo | ΔE (cm) | ΔN (cm) | ΔH (cm) |
|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | |
| | | | | | | | | | | |
