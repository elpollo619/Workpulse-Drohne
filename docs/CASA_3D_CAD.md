# Casas en 3D para CAD — cómo funciona y qué se obtiene

Hay tres caminos, de menos a más detalle. Ninguno está validado aún con un vuelo propio.

| Camino | Qué obtienes | Qué necesitas | Detalle | Estado |
|---|---|---|---|---|
| **A. Modelo de masas** (tejado + paredes) | DXF con caras planas: cada faldón del tejado y una pared vertical bajo cada alero y hastial, hasta el terreno | Un modelo con edificios: el oficial de swisstopo (sin volar) o el de tu vuelo | Geometría del tejado exacta al modelo; sin ventanas, aleros ni balcones | Probado con datos sintéticos y con el modelo oficial |
| **B. Malla del terreno y edificios** | DXF 3D / STL / XYZ del modelo completo (paquete CAD) | Igual que A | Forma real, pero «2,5D»: un solo valor de altura por punto, paredes como taludes | Probado |
| **C. Malla fotogramétrica texturizada** | OBJ con textura + nube de puntos LAZ, con fachadas reales | Vuelo propio (rejilla + órbita o barridos de fachada) y OpenDroneMap en tu ordenador | Ventanas, puertas y relieve de fachada visibles | Sin probar de extremo a extremo |

## Camino A paso a paso (el que da un resultado limpio en CAD)

1. **Carga un modelo con edificios.** Pantalla de inicio → «Medir sin volar» (modelo oficial, LiDAR de 0,5 m), o el DSM
   de tu vuelo en ⚙️ Procesar.
2. **Dibuja cada faldón** del tejado con 📐 Medir → 🏠 Faldón de cubierta. La app ajusta un plano a las cotas de cada
   uno: pendiente, orientación y altura salen del modelo. El aviso ⚠️ indica que la zona no es plana (divídela).
3. **Pulsa «🏠 Casa 3D para CAD (DXF)».** La app consulta la cota oficial del terreno al pie de la casa y genera:
   - capa `DACH`: los faldones como caras planas (triangulados),
   - capa `WAND`: una pared vertical bajo cada arista exterior, desde el tejado hasta el terreno. Las aristas
     compartidas entre dos faldones (cumbrera, limatesas, limahoyas) no llevan pared.
4. **Importa el DXF** en Archicad o Vectorworks (unidades: metros). El archivo usa un origen local; el desplazamiento a
   LV95 va escrito dentro del propio dibujo. Las alturas son reales (m s.n.m.).

### Límites del camino A
- La precisión es la del modelo: con el oficial de swisstopo (0,5 m por celda) los bordes del tejado se sitúan con
  una incertidumbre de unos decímetros; las pendientes de faldones grandes salen bien, las de faldones pequeños no.
- Las paredes bajan desde el borde del tejado: si el tejado vuela 60 cm, la casa sale 60 cm más ancha que sus muros.
- No hay ventanas ni puertas. Para eso: plano de fachada desde una foto (📄 Entregar) o el camino C.
- El modelo oficial tiene unos años: obras recientes no aparecen.

## Qué volar para el camino C (Mini 4 Pro)

| Vuelo | Para qué | En la app |
|---|---|---|
| Rejilla doble, cámara a −70° | Tejado y volumen general | 🛫 Plan de vuelo + «Doble rejilla» |
| Órbita a tres alturas | Fachadas en oblicuo, aleros | 🏠 Órbita de fachadas |
| Barrido vertical de cada fachada | Fotos frontales con solape: ventanas, puertas, plano de fachada | 🧱 Barrido de fachada |

Todas las fotos se procesan juntas. Con dianas o una distancia medida en obra el modelo queda a escala comprobable
(ver [ACCURACY_VALIDATION.md](ACCURACY_VALIDATION.md)). Archicad no importa OBJ ni LAZ: usa E57/XYZ para nubes y
DXF/STL para mallas; Vectorworks sí importa OBJ y LAZ ([COMPETITOR_ANALYSIS.md](COMPETITOR_ANALYSIS.md) §3).

## Alternativa oficial
swisstopo publica swissBUILDINGS3D 2.0 en DXF por hoja de mapa (8–16 MB; mallas de tejados y paredes de toda la
hoja). Sirve como referencia rápida del entorno; no está integrado en la app (ver [SWISS_GEODATA.md](SWISS_GEODATA.md) §1).
