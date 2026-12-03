# "Workpulse Processing Engine" — análisis

Fecha: 2026-12-03. Basado en la lectura de `server/` y del cliente
(`src/lib/api.js`, `src/components/ProcessPanel.jsx`). No se ejecutó nada: los
datos sobre NodeODM/ODM/WebODM proceden de su documentación pública y se marcan
como **aproximado** o **no verificado** cuando no se han comprobado contra la
versión desplegada.

Regla del propietario que guía la recomendación: *no construir un servicio
adicional si una alternativa más simple da el mismo resultado*.

---

## 1. Qué es `server/` hoy, exactamente

| Pieza | Contenido |
|---|---|
| `docker-compose.yml` | Un servicio: `opendronemap/nodeodm:latest`, puerto `3000:3000`, volumen `./data/nodeodm:/var/www/data`, `restart: unless-stopped`. Sin `--token`, sin límite de concurrencia (comentado) |
| `index.js` (127 líneas) | Express + multer + axios. Cinco rutas que reenvían a NodeODM |
| `install.sh` | Script **bash**: comprueba Docker y Node ≥ 18, `docker compose up -d`, espera `/info` (hasta 2 min), `npm install --no-audit`, `npm start` en primer plano |
| `package.json` | `express ^4.21.2`, `multer ^1.4.5-lts.1`, `axios ^1.7.9`, `form-data ^4.0.1`. Sin lockfile |
| `.env.example` | `PORT=4000`, `NODEODM_URL=http://localhost:3000`. **`index.js` no carga `.env`** (no usa `dotenv` ni `--env-file`); solo lee variables ya presentes en el entorno (`:21-22`) |

Rutas (`server/index.js`):

| Ruta | Hace | No hace |
|---|---|---|
| `GET /api/health` (`:44-51`) | Reenvía `GET /info` de NodeODM | — |
| `POST /api/tasks` (`:56-96`) | Guarda las fotos en `uploads/` (multer), las reenvía en un único `POST /task/new` junto con `gcp_list.txt`, opciones por defecto `dsm` + `pc-quality: high`; borra temporales si hubo éxito; anota la tarea en un `Map` en memoria | Sin límites, sin subida por trozos, sin reintentos, sin limpieza si falla |
| `GET /api/tasks` (`:99-101`) | Lista el `Map` en memoria | Se vacía al reiniciar el proxy; el cliente no la usa |
| `GET /api/tasks/:uuid` (`:104-111`) | Reenvía `/task/:uuid/info` | Sin validar `uuid` |
| `GET /api/tasks/:uuid/download/:asset` (`:114-122`) | Reenvía el stream de NodeODM | Sin validar, sin cabeceras, sin manejo de error de stream |

En resumen: un **proxy sin estado** cuyo único valor añadido real es (a) dar a
la app un origen/CORS utilizable y (b) renombrar el archivo GCP. No hay
autenticación, cola propia, persistencia, cancelación, reinicio, borrado,
registros ni selección de opciones.

Lado cliente:

- `api.js:6` usa `BASE = '/api'` fijo → **desde GitHub Pages el motor es inalcanzable**; solo funciona con `npm run dev` (proxy de Vite, `vite.config.js:38-40`).
- El UUID de la tarea vive en estado de React (`ProcessPanel.jsx:13`): si se recarga la página durante un proceso de horas, la UI pierde la tarea (sigue existiendo en NodeODM).
- La subida es un único `fetch` con todas las fotos (`api.js:38-50`): sin progreso ni reanudación.
- El cliente pide `orthophoto.tif`, `dsm.tif`, `report.pdf`, `textured_model.zip`, `georeferenced_model.laz`. Son nombres del API de **WebODM**; el endpoint de descarga de NodeODM documenta `all.zip` (**no verificado** contra la versión actual). Es posible que hoy solo funcione, como mucho, el ortomosaico.
- El orto y el DSM se descargan enteros a memoria del navegador (`api.js:60-64`) y se parsean en el hilo principal.

Conclusión: la integración "fotos → orto/DSM dentro de la app" está en estado
de prototipo de desarrollo. La vía que sí funciona hoy en producción es
**procesar fuera y cargar los GeoTIFF a mano** (`App.jsx:899-907`).

---

## 2. Opciones

### (a) NodeODM + proxy fino (lo actual, endurecido)

NodeODM ya ofrece por sí mismo: cola de tareas, estado y progreso, salida de
consola (`/task/{uuid}/output`), cancelar/reiniciar/borrar, subida por trozos
(`/task/new/init` → `upload` → `commit`), autenticación por `--token`,
`--max_concurrency`, `--max_images`, limpieza automática de tareas antiguas e
información de hardware en `/info`. Persiste su lista de tareas en el volumen de datos.

Para que sea utilizable habría que corregir en el proxy lo indicado en
`SECURITY.md` §4 (≈50 líneas) y, en el cliente, hacer configurable la URL,
guardar el UUID y resolver el asunto de los assets.

### (b) WebODM

Aplicación completa (Django + PostgreSQL + Redis + worker + NodeODM) con
usuarios y permisos, proyectos y tareas persistentes, interfaz para GCP,
visores 2D/3D, medición, plugins y API REST con token (`/api/token-auth/`) y
descarga por asset (`orthophoto.tif`, `dsm.tif`, `dtm.tif`,
`georeferenced_model.laz`, `textured_model.zip`, `report.pdf`…). Se instala con
Docker (`./webodm.sh start`) o con el instalador de pago para Windows. AGPL-3.0.

### (c) Job-runner propio (NodeODM + GDAL/PDAL + IA opcional)

Servicio nuevo con base de datos, cola, pasos de posproceso (COG, reproyección
a LV95, curvas de nivel, clasificación de nube, detección/anonimización por IA),
API y autenticación propias.

### Comparación

| Criterio | (a) NodeODM + proxy | (b) WebODM | (c) Job-runner propio |
|---|---|---|---|
| Código propio a mantener | ~130 líneas hoy, ~250 endurecido | 0 | Miles; servicio nuevo |
| Autenticación | Token único de NodeODM + cabecera en proxy | Usuarios y tokens integrados | A construir |
| Persistencia de tareas / reanudar tras reinicio | La de NodeODM (ver §8) | Sí, en base de datos | A construir |
| Interfaz de procesamiento | La pestaña *Procesar* (mínima) | Completa, madura | A construir |
| Assets con los nombres que usa la app | Dudoso (solo `all.zip` **no verificado**) | Sí | A definir |
| Consumo en reposo | 1 contenedor | 5–6 contenedores, más RAM y disco | Variable |
| Instalación en Windows | Docker Desktop + bash (Git Bash/WSL) | Docker Desktop + Git Bash, o instalador | La de (a) más lo propio |
| GDAL/PDAL | Ya dentro de la imagen de ODM | Ídem | Duplicado |
| IA | No | Plugins limitados | Sí, a medida |
| Integración con la PWA | Directa por HTTP | Por API de WebODM (otro contrato) o manual por archivos | A medida |
| Riesgo | Bajo si queda en `127.0.0.1` | Bajo; proyecto mantenido | Alto: tiempo y seguridad |
| Licencia | AGPL como servicio separado | AGPL como servicio separado | La propia + AGPL de ODM |

---

## 3. Recomendación

**No construir un "Processing Engine" nuevo (opción c).** Nada de lo que la app
necesita hoy —ortomosaico, DSM/DTM, nube LAZ, malla, informe de calidad—
requiere más que ODM, y ODM ya incluye GDAL y PDAL.

Camino propuesto, de menor a mayor esfuerzo:

1. **Ahora, cero código:** procesar con **WebODM** (o NodeODM solo) en el PC de
   Windows y cargar `orthophoto.tif` y `dsm.tif` en la PWA con los botones de
   carga manual. Da el mismo resultado final que la integración y funciona con
   la app publicada en GitHub Pages. WebODM aporta además lo que le falta al
   proxy (usuarios, persistencia, reanudación, editor de GCP, visor de nube).
2. **Si se quiere el botón "Procesar" dentro de la app:** mantener (a) con el
   endurecimiento mínimo y sin ampliar su alcance:
   - proxy y NodeODM en `127.0.0.1`, token, CORS por lista, límites y validación;
   - que el proxy sirva también el `dist/` de la app (mismo origen → sin CORS ni contenido mixto, §7);
   - URL del motor configurable y UUID de tarea persistido en el cliente;
   - resolver assets (extraer de `all.zip` en el proxy);
   - excluir `/api/` del service worker.
   Alternativa equivalente sin proxy: hablar con el API de WebODM desde la app
   (tiene token y los nombres de asset que el cliente ya usa). Requiere
   configurar CORS en WebODM (**no verificado**) o servir la app desde el mismo host.
3. **Reconsiderar (c) solo si aparece una necesidad concreta** que ni ODM ni el
   navegador cubran: anonimización automática de caras/matrículas a resolución
   completa antes de entregar, detección de defectos por IA sobre cientos de
   fotos, o sincronización multiusuario. Incluso entonces, empezar por un script
   por lotes sobre la carpeta de salida antes que por un servicio.

Criterio de decisión entre 1 y 2: si el flujo real es "vuelo → oficina → procesar
de noche → medir al día siguiente", el paso 1 basta. El paso 2 solo ahorra dos
clics de carga de archivo.

---

## 4. Instalación en Windows (Docker Desktop + WSL2)

| Paso | Detalle |
|---|---|
| Requisitos | Windows 10/11 de 64 bits, virtualización activada en BIOS, WSL2, Docker Desktop (backend WSL2). Licencia de Docker Desktop: gratuita para uso personal y pequeñas empresas según sus condiciones (**comprobar condiciones vigentes**) |
| Memoria de WSL2 | Por defecto WSL2 limita la RAM de la VM (en torno a la mitad de la RAM del equipo, **aproximado**). Ajustar en `%UserProfile%\.wslconfig`: `[wsl2]` `memory=24GB` `swap=32GB` y reiniciar con `wsl --shutdown` |
| Disco | Los datos de Docker viven en un disco virtual que crece y no se reduce solo; vigilar espacio. Montar `./data/nodeodm` desde una carpeta de Windows es más lento que un volumen con nombre o una ruta dentro de WSL |
| `install.sh` | Es bash y usa `curl`/`seq`: ejecutarlo desde Git Bash o una distro WSL. No hay `.ps1`/`.bat`. Equivalente manual en PowerShell: `docker compose up -d`, `npm install`, `npm start` dentro de `server\` |
| Node.js | Solo hace falta para el proxy; con WebODM o NodeODM solo, no |
| Arranque automático | Activar "Start Docker Desktop when you sign in". El proxy (`npm start`) no se instala como servicio: hay que lanzarlo a mano o crear una tarea programada |
| Suspensión | Desactivar suspensión/hibernación durante procesos largos; un proceso de ODM no sobrevive a una hibernación de la VM de forma fiable (**no verificado**) |

## 5. Actualizaciones

- Fijar la versión de la imagen (`opendronemap/nodeodm:<versión>` en lugar de `latest`, `docker-compose.yml:10`) y actualizar a propósito: `docker compose pull && docker compose up -d`.
- No actualizar con tareas en curso. Los resultados de una versión no siempre son reutilizables para reanudar con otra (**no verificado**).
- Proxy: añadir `package-lock.json`, `npm ci`, `npm audit`. WebODM: `./webodm.sh update`.
- Anotar en cada proyecto la versión de ODM usada (aparece en `/info` y en el informe de calidad) para poder reproducir resultados.

## 6. Autenticación y acceso local/remoto

| Escenario | Configuración |
|---|---|
| Mismo PC (recomendado) | NodeODM y proxy enlazados a `127.0.0.1`. NodeODM con `--token <secreto>`; el proxy añade `?token=` y exige a su vez `Authorization: Bearer` al navegador. Token en variable de entorno, nunca en el repo ni en el bundle |
| Otro equipo de la oficina | No abrir puertos en la LAN sin TLS. Usar una VPN de malla (Tailscale o WireGuard): el servidor solo escucha en la interfaz de la VPN |
| Desde fuera (obra, casa) | Tailscale/WireGuard, o Cloudflare Tunnel **con Cloudflare Access** (identidad obligatoria delante). Ambas dan HTTPS sin abrir puertos del router |
| Nunca | Publicar el puerto 3000 de NodeODM o el 4000 del proxy en Internet, con o sin token: el token de NodeODM viaja en la URL y sin TLS es legible; NodeODM no está pensado como servicio expuesto |

Con datos de clientes, un túnel de un tercero (Cloudflare) significa que las
fotos transitan por su red: valorar frente a una VPN extremo a extremo
(ver `SECURITY.md` §9).

## 7. Contenido mixto: página HTTPS llamando a `http://localhost`

La app publicada se sirve por HTTPS. Reglas de los navegadores:

| Destino de la petición | Resultado |
|---|---|
| `http://localhost:4000`, `http://127.0.0.1:4000` | Permitido en Chrome/Edge y Firefox: el loopback se trata como origen potencialmente fiable y no cuenta como contenido mixto. Safari: históricamente lo bloqueaba (**no verificado** en versiones actuales) |
| `http://192.168.x.x:4000`, `http://nombre-pc:4000` | **Bloqueado** como contenido mixto (un `fetch` no se "actualiza" a HTTPS) |
| Cualquier destino privado desde una página pública | Además del contenido mixto, Chrome aplica restricciones de acceso a red privada/local (preflight con `Access-Control-Allow-Private-Network` y/o permiso del usuario). Están en evolución: **comprobar en la versión actual** |

Además hace falta CORS correcto en el servidor (hoy `*`, a restringir).

Opciones, de más simple a más compleja:

1. **Servir la app desde el propio servidor local** (`express.static('dist')` en
   el proxy, o `npm run dev`): mismo origen `http://localhost:4000`, sin contenido
   mixto ni CORS. Inconveniente: `localStorage` es por origen, los proyectos de
   `github.io` no aparecen (exportar/importar copia JSON).
2. **GitHub Pages + `http://localhost`** con URL del motor configurable: funciona
   en Chrome/Edge/Firefox del mismo PC; no desde una tableta contra el PC.
3. **HTTPS real para el servidor**: `tailscale serve` (certificado para el nombre
   `*.ts.net`) o Cloudflare Tunnel + Access. Funciona desde cualquier dispositivo
   autorizado y elimina el problema.
4. Certificado propio en la LAN (Caddy con CA interna, `mkcert`): obliga a
   instalar la CA en cada dispositivo; frágil en tabletas.

Recomendado: 1 para trabajar en el PC de proceso; 3 si se quiere lanzar o
consultar procesos desde la tableta.

## 8. Hardware, RAM, GPU y almacenamiento

### Detección de hardware

No hay nada propio, ni hace falta: `GET /info` de NodeODM (ya reenviado por
`/api/health`, `server/index.js:44-51`) informa de núcleos, memoria total y
disponible, límite de imágenes, tareas en paralelo, longitud de cola y versión
del motor (nombres exactos de campos según versión: **no verificado**). La UI
puede usarlo para avisar "N fotos con X GB de RAM es arriesgado". La GPU no
aparece ahí; se comprueba en el host con `nvidia-smi`.

### RAM según número de fotos

Guía orientativa de la documentación de OpenDroneMap (RAM, o RAM + swap).
**Aproximado**: depende de resolución, solape, opciones de calidad y versión.

| Fotos | RAM + swap orientativa |
|---|---|
| ~40 | 4 GB |
| ~250 | 16 GB |
| ~500 | 32 GB |
| ~1500 | 64 GB |
| ~2500 | 128 GB |

Notas para el Mini 4 Pro: la guía supone imágenes de ~12–20 MP; en modo 48 MP
el consumo sube de forma notable (cifra **no verificada**). El número de fotos
que estima el planificador de la app (`plan.result.photoCount`, `App.jsx:1170`)
indica en qué tramo de la tabla cae cada vuelo. El swap
evita que el proceso muera por memoria a costa de tiempo. `--split` permite
trocear conjuntos grandes; `--pc-quality` y `--feature-quality` más bajos
reducen memoria. En Windows cuenta la RAM asignada a WSL2, no la del equipo (§4).

### GPU

- ODM tiene imágenes con soporte GPU (`opendronemap/odm:gpu`, `opendronemap/nodeodm:gpu`) basadas en NVIDIA CUDA.
- Lo documentado con claridad es la aceleración de la **extracción de características (SIFT)**. Si otras etapas (densificación) aprovechan la GPU en la versión actual: **no verificado**. El resto del pipeline (emparejado, reconstrucción, mallado, texturizado, ortofoto) es mayoritariamente CPU y RAM.
- Requiere GPU NVIDIA, controladores recientes y soporte de GPU en Docker Desktop/WSL2 (`--gpus all` o `deploy.resources.reservations.devices` en compose). GPU AMD/Intel: sin soporte (**no verificado**).
- Expectativa realista: mejora parcial del tiempo total, no un cambio de orden de magnitud. Para este uso conviene invertir antes en RAM y SSD.

### Almacenamiento

- Cada tarea guarda las fotos originales más todos los intermedios y productos. Orden de magnitud: varias veces el tamaño de las fotos de entrada; decenas de GB para unos cientos de fotos (**aproximado, no medido**).
- El proxy duplica temporalmente las fotos (`uploads/` + copia en NodeODM) durante la subida.
- NodeODM borra automáticamente tareas antiguas tras un plazo configurable (`--cleanup_tasks_after`, minutos; valor por defecto del orden de días, **no verificado**): descargar y archivar los productos antes.
- `--optimize-disk-space` elimina intermedios (impide reanudar etapas).
- SSD/NVMe para el volumen de datos; en Windows, mejor volumen con nombre que carpeta NTFS montada.
- Plazo de conservación y borrado de fotos de clientes: ver `SECURITY.md` §9.

## 9. Errores y reanudación tras reinicio

Estado actual:

| Situación | Comportamiento hoy |
|---|---|
| NodeODM caído | `/api/health` → 503; la UI muestra instrucciones (`ProcessPanel.jsx:69-79`) |
| Falla la creación de tarea | 500 con `err.message`; temporales sin borrar (`server/index.js:93-95`) |
| Tarea fallida en ODM | La UI muestra `status.errorMessage` (`ProcessPanel.jsx:32,111`); no hay acceso a la consola de ODM |
| Error de red durante el sondeo | Se ignora y se conserva el último estado (`ProcessPanel.jsx:37-39`) — correcto |
| Recarga de la página | Se pierde el UUID → la tarea queda huérfana para la UI |
| Reinicio del proxy | Se pierde el `Map` de tareas; las de NodeODM siguen |
| Reinicio del PC | `restart: unless-stopped` relanza el contenedor si Docker Desktop arranca; NodeODM recupera su lista de tareas del volumen. Una tarea que estaba en ejecución no continúa sola: queda cancelada/fallida y hay que reiniciarla (**comportamiento exacto no verificado**) |
| Falta de memoria | ODM termina con error genérico; la causa solo se ve en la salida de consola |

Mejoras mínimas (sin servicio nuevo):

1. Guardar `{uuid, nombre, fecha}` de la tarea en el proyecto (cliente) y reanudar el sondeo al abrir.
2. Exponer `GET /task/{uuid}/output` para mostrar las últimas líneas del registro cuando falla.
3. Botones cancelar / reiniciar (`POST /task/cancel`, `POST /task/restart`) / borrar (`POST /task/remove`).
4. Subida por trozos de NodeODM con barra de progreso y reintento por archivo.
5. Antes de lanzar: comparar número de fotos con `availableMemory` de `/info` y avisar.
6. `--max_concurrency 1` en equipos de un solo usuario.
7. Traducir los fallos frecuentes (memoria, pocas coincidencias, sin GPS) a un mensaje con la acción a tomar.

## 10. Preajustes ODM para DJI Mini 4 Pro

**Punto de partida, sin validar con vuelo real.** Solo se listan opciones que
existen en ODM actual; los valores son propuestas a ajustar con un conjunto de
prueba propio. En NodeODM se pasan como JSON
(`[{ "name": "dsm", "value": true }, …]`, campo `options`, `server/index.js:69-73`).

| Opción | Para qué | Nota Mini 4 Pro |
|---|---|---|
| `--rolling-shutter` | Corrige la deformación del obturador electrónico en vuelo | El Mini 4 Pro no tiene obturador mecánico. Si ODM no conoce el tiempo de lectura del modelo, indicarlo con `--rolling-shutter-readout` (valor para este dron: **no verificado**). Volar ≤ 5 m/s reduce el efecto |
| `--dsm` / `--dtm` | Modelo de superficie / de terreno | `--dsm` es lo que usa la app para volúmenes. `--dtm` clasifica suelo (más lento) |
| `--dem-resolution` | cm/px del DSM/DTM | 2–5 veces el GSD |
| `--orthophoto-resolution` | cm/px del ortomosaico | No pedir menos que el GSD real del vuelo (≈ 2–3 cm a 60–70 m según `planGrid`) |
| `--pc-quality` | Densidad de la nube (`ultra`…`lowest`) | `high` es el valor actual del proxy; `medium` si falta RAM |
| `--feature-quality` | Resolución para extraer características | `high` por defecto; `ultra` solo con RAM de sobra |
| `--auto-boundary` | Recorta al contorno de las posiciones de cámara | Evita bordes deformados en volúmenes |
| `--use-3dmesh` | Ortofoto a partir de la malla 3D | Útil con edificios/fachadas; más lento |
| `--mesh-octree-depth`, `--mesh-size` | Detalle de la malla | Subir para modelos de edificio |
| `--gcp` | Archivo de puntos de control | Vía NodeODM basta subir `gcp_list.txt` con las imágenes (lo hace el proxy, `:65-67`); **no verificado** con la versión actual |
| `--fast-orthophoto` | Orto rápido sin nube densa | Para comprobación en campo; sin DSM fiable |
| `--skip-3dmodel` | Omite la malla texturizada | Ahorra tiempo en trabajos de mapa |
| `--optimize-disk-space` | Borra intermedios | Impide reanudar etapas |
| `--pc-classify` | Clasifica la nube (suelo, etc.) | Opcional, necesario para un buen DTM |
| `--cog` | GeoTIFF optimizados para la nube | La app descarga el archivo completo: indiferente hoy |

Preajustes propuestos:

| Preajuste | Opciones | Uso |
|---|---|---|
| **Verificación rápida** | `fast-orthophoto: true`, `feature-quality: medium`, `orthophoto-resolution: 5`, `rolling-shutter: true` | Comprobar cobertura antes de irse del sitio |
| **Mapa + volúmenes** (terreno, acopios) | `dsm: true`, `dtm: true`, `pc-quality: high`, `feature-quality: high`, `orthophoto-resolution: 2`, `dem-resolution: 5`, `auto-boundary: true`, `rolling-shutter: true`, `skip-3dmodel: true` | Flujo principal de la app |
| **Edificio / fachadas** (rejilla + órbitas) | `dsm: true`, `pc-quality: high`, `feature-quality: high`, `use-3dmesh: true`, `mesh-octree-depth: 12`, `mesh-size: 300000`, `auto-boundary: true`, `rolling-shutter: true` | Modelo 3D texturizado y ortofoto de cubierta |
| **Equipo con poca RAM (≤ 16 GB)** | como "Mapa + volúmenes" con `pc-quality: medium`, `feature-quality: medium`, `orthophoto-resolution: 3`, y `--max_concurrency 1` en NodeODM | Portátil |

Con GCP: añadir `gcp_list.txt` (generado por el editor de la app,
`GcpEditor.jsx`) a cualquiera de los preajustes. Nota: la app exporta los GCP
en `EPSG:4326`; para precisión centimétrica en Suiza conviene trabajar en LV95
con alturas coherentes con el sistema usado (elipsoidal frente a LN02/LHN95):
pendiente de validar (ver `PRECISION-GCP.md`).

## 11. Licencias

ODM, NodeODM y WebODM son AGPL-3.0. Usados como programas separados a los que
la app accede por HTTP, no condicionan la licencia del código de la app (no es
asesoramiento jurídico). Si se modifican y se ofrecen a terceros por red, hay
que publicar las modificaciones. Ver `../THIRD_PARTY_NOTICES.md`.

## 12. Resumen

| Pregunta | Respuesta |
|---|---|
| ¿Qué es `server/` hoy? | Un proxy sin estado de 127 líneas delante de un NodeODM sin autenticación; prototipo de desarrollo |
| ¿Hace falta un servicio nuevo? | No |
| ¿Qué usar ya? | WebODM (o NodeODM) en el PC, y carga manual de GeoTIFF en la PWA |
| ¿Y el botón "Procesar"? | Endurecer el proxy actual sin ampliarlo; servir la app desde él; URL configurable |
| ¿Cuándo replantearlo? | Cuando haya una necesidad concreta de IA pesada o multiusuario que no cubra ODM |
