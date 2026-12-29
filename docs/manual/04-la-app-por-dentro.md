# 4. La app por dentro

[← Índice](README.md) · [Siguiente: El motor por dentro →](05-el-motor-por-dentro.md)

La app es un solo HTML (`index.html`) que carga `js/app.js` como módulo ES. No hay build: lo que está en el repo es lo que corre. Todos los colores y medidas salen de variables CSS (tokens) de `css/app.css` y `css/temas.css`.

## 4.1 Módulos de `js/`

| Módulo | Para qué | Funciones / exportaciones principales |
|---|---|---|
| `prefijo.js` | Copia de prueba en `/cancionero-prueba/`: prefijo `prueba:` en `localStorage` | (sin exportaciones; parchea `Storage.prototype`) |
| `config.js` | Configuración pública | `CONFIG` (`entorno`, `motor`, `googleClientId`, `versionMotor`, `firebase`, `vapid`, `iglesia`) |
| `datasource.js` | Interfaz de datos y **modo demo** | `ClaveError`, `LocalDataSource` (todo en `localStorage` con prefijo `cancionero:v1:`; helpers `read`, `write`, `hashClave`, `newSal`, `strip`, `MAX_TRIES`) |
| `apidatasource.js` | Pedidos al motor | `ApiDataSource`: `_get`, `_post`, `_todo`, `_pieza`, `guardado`, un método por acción (ver 4.15) |
| `demo.js` | Datos simulados | `demoSeed`, `demoNovedades` |
| `music.js` | Teoría musical | `KEYS`, `keyAt`, `shiftTo`, `keyOption`, `showKey`, `transposer`, `CHORD`, `tonoMas`, `intervalo`, `enTonos`, `tituloTransportado`, `tonosDelItem`, `acordesDeTexto`, `puntajeTono`, `mejorTono`, `sugerirTono` |
| `songs.js` | Canciones sin DOM | `prepare`, `blocksOf`, `variantesDe`, `contenidoDe`, `SUBA`, `defArr`, `mismoOrden`, `mismaEstructura`, `ordenCambiado`, `arrLines`, `blockText`, `norm`, `base`, `rOf`, `labOf`, `summary`, `historyOf`, `search`, `fmt`, `isoOf`, `tonosTocados`, `itemsPlanos` |
| `texto.js` | Parte ↔ texto (acordes arriba de la letra) | `lineasATexto`, `textoALineas`, `chordy`, `chordyNota`, `limpiarPegado`, `juntarAcordes`, `cambiosAlGuardar`, `parentesis`, `despegar` |
| `pegar.js` | "Pegar todo" | `partirCancion`, `etiquetas`, `tituloConAcordes`, `tituloLibre`, `tituloSuelto`, `tipoDe` |
| `limpiar.js` | Limpieza de páginas de acordes | `limpiarSitio` |
| `grupos.js` | Listas fijas por id | `CONSERVA`, `OCULTAS`, `TITULOS` |
| `vista-tema.js` | Vista previa de temas | `VISTA_CANCIONES`, `VISTA_REUNION` |
| `acordes.js` | Diagrama del acorde | `leerAcorde`, `notasDe`, `nombreNota`, `piano`, `bajo`, `guitarra`, `svgPiano`, `svgBajo`, `svgGuitarra`, `instrumentoDe` |
| `acordes-guitarra.js` | Tabla de guitarra (chords-db, MIT) | `GUITARRA` |
| `app.js` | Toda la interfaz | ver el índice completo en 4.16 |

**Arranque** (`js/app.js`, arriba de todo): lee `?c=` y `?demo`; `DEMO` es verdadero en `/cancionero-prueba/`, con `?demo=1`, sin iglesia o sin URL de motor. Con demo usa `LocalDataSource`; si no, `ApiDataSource` con `CONFIG.motor[CONFIG.entorno]`. Al final del archivo, `load()` muestra lo guardado y `porDetras()` pide lo nuevo.

## 4.2 Pantallas y navegación

La navegación es por **hash** (`#/…`), en `pantalla()` y `padre()` (`js/app.js`, sección "Navegación"):

| Ruta | Pantalla | Función | Nivel |
|---|---|---|---|
| `#/inicio` | Inicio (próxima reunión y Novedades) | `inicio()` | 0 |
| `#/canciones` | Lista y buscador | `songList()` | 1 |
| `#/canciones/cargar`, `#/canciones/corregir` | Cargar canción / corregir | `cargar()` | 2 |
| `#/cancion/<id>` | Elegir modo | `pickMode()` | 2 |
| `#/cancion/<id>/<modo>` | Hoja de la canción | `openSheet()` | 2 |
| `#/reuniones`, `#/reuniones/nueva` | Próximas reuniones / nueva | `sesList()`, `newSes()` | 1 / 2 |
| `#/historial` | Reuniones pasadas | `historial()` | 2 |
| `#/reunion/<id>` | Reunión | `openSes()` | 2 |
| `#/reunion/<id>/<n>` | Canción n de la reunión | `openSesSong()` | 3 |
| `#/reunion/<id>/editar` | Editar reunión: índice (v294) | `editSes()` | 3 |
| `#/reunion/<id>/editar/datos`, `/canciones`, `/banda`, `/playlist` | Sus apartados | `edDatos()`, `edCanciones()`, `edBanda()`, `edPlaylist()` | 4 |
| `#/reunion/<id>/editar/canciones/<n>` | Partes de un ítem | `parts()` | 5 |
| `#/ajustes` | Ajustes | `settings()` | 1 |
| `#/ajustes/revisiones[/corregir]` | Revisiones pendientes | `revisiones()`, `cargar()` | 2–3 |
| `#/ajustes/usuarios` | Usuarios (Dueño y Admin) | `usuarios()` | 2 |
| `#/ajustes/usuarios/<id>` | Detalle de una cuenta (v295) | `usuario(id)` | 3 |

- **Niveles** (v75): la flecha y el atrás del sistema suben siempre un nivel (`padre`, `nivel`, `irA`, `go`, `atras`). Excepción: a la próxima reunión abierta desde el Inicio se vuelve al Inicio (`DESDE_INICIO`); una canción abierta desde Revisiones vuelve a Revisiones (`DESDE_REV`).
- **Texto que se corta con "…"** (v312): con interlineado 1 y `overflow: hidden` se cortan las colas (g, j, p, q, y); darle `padding-block: .25em; margin-block: -.25em`. Lo cuida `colas.test.mjs`.
- **Con una hoja abierta el fondo no se desplaza** (v310): regla `html:has(…)` en `css/app.css`. Una hoja nueva tiene que colgar de `body` o de `#app` (`app.append(w)`); lo cuida `hojas-fondo.test.mjs`.
- **El atrás cierra primero lo de encima** (v84): hojas (`.tsheetw`), confirmaciones (`.askf`), menús (`.pop`) y la vista previa (`.vista`). Funciones `capas`, `sacarGuarda`, `revisarCapas` (sección "Ventanas encima de la pantalla y el atrás").
- **Barra de abajo** (v157): Inicio · Canciones · Reuniones · Ajustes, solo en esas cuatro pantallas (`setTabs`, `<nav id="tabbar">` de `index.html`). El numerito de revisiones va en la pestaña Ajustes (`pintarNumerito`).
- **Deslizar entre pantallas** (v208): en las cuatro principales, deslizar a la izquierda o derecha pasa a la siguiente o anterior. Bordes libres de 28 px (gesto de volver de Android), solo gestos claramente horizontales; cambia si pasó un cuarto del ancho o fue rápido (`PANT`, `PG`, `pantIdx`, `desplazaCostado`, `ponX`, `finGesto`, al final de `app.js`).
- **Deslizar entre canciones de una reunión y pedal Bluetooth** (v157): flechas cambian de canción; AvPág/RePág bajan y en el borde pasan (`pasar`).
- **Animaciones**: View Transitions del navegador, máx. 0,3 s, curva única `cubic-bezier(.32,.72,0,1)`; apagadas con "reducir movimiento" o `const ANIMACIONES = false` (sección "INTERRUPTOR DE ANIMACIONES").
- **Recarga en el mismo lugar**: `guardarRuta`/`esRecarga` (clave de sesión `cancionero:ruta`).

## 4.3 Modos Cantante y Músico; transporte y cifrados

- Al abrir una canción se elige **Músico** (letra con acordes) o **Cantante** (solo letra); queda recordado por canción en `P.modos` (preferencias).
- **Hoja**: `hojaHTML`, `sheetRows`, `drawSheet`, `fitSheet` (Músico) y `fitSinger` (Cantante) ajustan el tamaño de letra al ancho; **A− / A+** suman a `P.adj` / `P.sadj` dentro de `ADJ_RANGO`.
- **Transporte**: `transposer()` de `music.js`. Sin transporte, los acordes quedan como en el Word; con transporte, # o b según el tono de destino (F#, nunca Gb; Db, Eb, Ab, Bb). Botones −½ · tono · +½ · Orig. En una reunión, el tono de cada uno sigue a su cuenta (v326): `P.tonos` es lo que se ve en el aparato; `tonoCambiar` lo pone en la cola (`cancionero.tonosCola`), `tonosSync` la manda (`a=misTonos`) y `tonosPoner` aplica lo que devuelve el motor.
- **Cifrados** (`P.not`, botón "C"): `0` = americano (C), `1` = latino (Do), `2` = grados (I, ii, V…); `showKey` y `acordeEnLetras`.
- **Tono que se muestra** (SPEC §0, 28-11): original del intérprete → el más usado en el Registro → el del Word (`tonoRegla`, `tonoHabitual`). Tono original menor con Word en mayor: suena en la relativa pero se muestra el menor (`menorRel`, `enMenor`, v137-v138).
- **Tono por parte y Modulante**: `tonosDelItem` (`music.js`) calcula el tono de cada parte; el indicador "↑ E (+½)" reemplaza a "(Sube a X)".
- **Renglones de acordes largos**: se cortan en "|" o en el guion (`cortarAcordes`, excepciones en `NO_CORTAR`).
- **Una parte repetida** en el mismo tono muestra solo su título y su (xN) en Músico. **Intro e Inter repetidos** muestran al lado sus acordes de la primera vez (v205, `INTRO_INTER`).

## 4.4 Impresión

`hojaImpresa`, `ajustarHojas`, `imprimir`, `limpiarImpresion` (sección "Imprimir / PDF"). Desde la v321, Imprimir baja en todos los aparatos el PDF del motor (`imprimirPdf` → `a=pdfImprimir`), con el modo de la persona (v322: Cantante = solo letra). Desde la v334 el motor pone la letra más grande que entra, de 8 a 14 pt (`pdfEnUnaHoja_`), y escribe los títulos como la app (`pdfTitulos_`: acordes al lado, "[Coro] x2"); lo que sigue es el respaldo, solo si el motor falla o no hay conexión. Se arma una copia limpia para imprimir que queda hasta cambiar de pantalla (Safari y Firefox disparan `afterprint` antes de tiempo). Alto de hoja `HOJA_MM = 279.4` (el menor entre A4 y carta). Si entra, se achica hasta 7,5 pt; con `IMPRESION_GRANDE = true` las que entran cómodas se agrandan hasta 20 pt (`PT_MAX`). Nombre del PDF: "Bautismo - 29-11-2026" o "Clamo a Cristo [C]". **Las notas de la reunión no se imprimen nunca; las dinámicas sí** (v190). Las notas "Solo para mí" tampoco.

## 4.5 Temas y estilos

- **Zafiro** es el principal (tokens en `:root` de `css/app.css`, claro y oscuro). **Escenario** y **Cuaderno** son tokens en `css/temas.css` y se activan con `data-estilo` en `<html>`; sus fuentes se bajan solo si se eligen (`window.TEMAS` y `cargarFuentesTema` en `index.html`).
- Claro / oscuro / sistema: `data-theme`. Ambos se aplican **antes de pintar** desde `cancionero:prefs` (script en `index.html`) y se cambian con `aplicarTema`.
- Vista previa a pantalla completa con 6 tarjetas (`abrirVista`, datos de `vista-tema.js`).
- Regla: ningún color a mano en CSS ni JS; excepciones `theme-color` de `index.html` y el manifest (SPEC §0). Mapa del diseño: `DESIGN.md` y `.impeccable/design-full.md`.

## 4.6 Guardado en el dispositivo y actualización por detrás

- `ApiDataSource` guarda cada lectura en `localStorage` (`cancionero:api:<iglesia>:<pieza>`); `guardado()` devuelve lo último.
- `load()` muestra lo guardado al instante; `porDetras()` pide `a=todo` y, si `ds.cambio`, `aplicarNuevos()` redibuja la pantalla abierta **en el mismo lugar** y resalta lo que cambió (`resaltarCambios`).
- Si hay algo a medio hacer (`ocupada()`: escribiendo, hoja abierta, editando, guardando, copia para imprimir), los datos esperan. Si mientras tanto se guardó algo (`ds.escrituras`), lo de fondo se descarta.
- Lo que guardó el usuario se recuerda (`recordarDatos`, `ponerDatosLocales`, clave `cancionero.datosLocales`) hasta que el motor lo devuelve igual o más nuevo (v139).
- Editar reunión: nada se guarda solo; un pedido al tocar Guardar en el índice (`guardarEd`, v305).
- **F5 y "Actualizar"** piden todo fresco (`fresco=1`): el motor relee la planilla solo si Drive dice que cambió (v192).

## 4.7 Modo demo

`?demo=1`, sin iglesia o en la copia de prueba. Usa `LocalDataSource` con `data/songs.json` + `demoSeed()`; clave de las reuniones de ejemplo **1234**. No hay motor ni Google: no se carga canciones, no hay notificaciones ni ingreso. Todo queda en `localStorage` con prefijo `cancionero:v1:`.

## 4.8 Prefijo de almacenamiento

La copia `…/cancionero-prueba/` comparte dominio (y `localStorage`) con la app real. Por eso, ahí, toda clave `cancionero…` lleva `prueba:` adelante (`js/prefijo.js` y el script de `index.html`), y las cachés del SW llevan `prueba-` (`PFX` en `sw.js`). `prefijo.js` tiene un `shortcut:` anotado: si la copia pasa a otro dominio, sobra.

## 4.9 Service worker y caché

`sw.js`:
- `VERSION`: hay dos números, primero el de la beta y después el de la alpha; el service worker usa el de su dirección. **Cada publicación sube el de la app que se publica** (SPEC §0, 05-12 y 29-12). Un `sw.js` distinto hace que el navegador instale la versión nueva.
- `install`: guarda `FILES` en la caché `shell-<VERSION>` pidiendo al servidor (`cache: 'reload'`) y espera. Solo se adelanta (`skipWaiting`) sobre una instalación anterior a la v224 o al tocar Actualizar.
- `GRANDES`: número de la última versión grande de la beta y de la alpha. La app muestra el cartel solo si la versión abierta es anterior; una chica espera callada y entra al abrir la app después de cerrarla.
- Actualizar (`INSTALAR`, `js/app.js`) pregunta antes si hay algo sin guardar: reuniones, corregir, cargar (`cargaSucia`) o cualquier campo escrito (`campoSucio`).
- `activate`: borra los `shell-` viejos y `clients.claim()`. La página se recarga, en la misma pantalla, solo si se tocó Actualizar (y después de terminar los guardados).
- `fetch`: fuentes de Google → *stale-while-revalidate* (caché `fonts-v1`); `.json` del mismo origen → red primero (`data-v1`, con `cache: 'no-cache'` para saltar los 10 min de caché de GitHub Pages); el resto → caché primero (para navegar, ignora el `?…`). Los pedidos al motor (otro origen) no pasan por el SW.
- `message 'version'`: Ajustes muestra "v210 · motor @104" (`versionApp`).
- **Si agregás un archivo a la app, sumalo a `FILES`**; si no, no anda sin conexión.

## 4.10 Compartir

- **Compartir → Cancionero** (Android): `share_target` del manifest abre `./?st=título&sx=texto&su=link`; `compartido()` lo pone en el borrador de Cargar canción, limpio. Si llegó solo un link, se muestra y se pide pegar el texto. Sin sesión, queda el borrador y pide ingresar.
- **iPhone**: botón **Pegar** que lee el portapapeles.

## 4.11 Desplazamiento automático

Botón ▶ en los controles (v193). Pastilla con − · "Velocidad N" · + · ❚❚/▶ · ✕. Velocidades `VELS = [10, 16, 24, 34, 48]` px/s, arranca en la 3; la última por canción en `cancionero-autovel`. Tocar pausa; se detiene al final, al pasar de canción o salir. Mientras corre, la pantalla no se apaga. Funciones `autoPrender`, `autoParar`, `autoVel`, `autoPintar`, `autoSalir` (requestAnimationFrame con posición fraccionaria).

**Pantalla siempre encendida** (Ajustes → Pantalla): Wake Lock (`mantenerEncendida`, `LOCK`).

## 4.12 Diagramas de acordes

En Músico, tocar un acorde (el texto azul, hasta 8 px a los costados) abre una hojita (`hojaAcorde`, `acordeTocado`) con nombre, notas y el diagrama. Cada acorde de un grupo "(C/D D/F#)" abre la suya.

- **Instrumento**: el que la persona toca en la banda de esa reunión; si no, el de su perfil; si no, piano. Se cambia con los botones y queda recordado por reunión (`instrumentoDiagrama`, clave `cancionero-diagrama`).
- **Lectura** (`leerAcorde`): significados de los Word: `2` = add2, `9` = add9 sin 7.ª, `4` = add4 con 3.ª, `7dim` = dim7; `m711` = m11, `m79` = m9, `74` = 7sus4. Nombres de notas con # o b según el acorde (F# → A#, Bb → D F).
- **Piano** (`piano`, `svgPiano`): 2 octavas (3 si hace falta). Mano izquierda = raíz o bajo, en la octava de abajo; mano derecha = el acorde en **posición fundamental desde su raíz**, siempre arriba. Con bajo X/Y: MI solo Y, MD el acorde X entero (A/C# = C# | A C# E). Reglas de octavas del Dueño en `referencia/acordes-inventario.md` §0 (0–9 en la octava base; 10 y 11 suben si raíz + intervalo ≥ 12; 9.ª y 11.ª agrupadas arriba). Ejemplos: G7 = B D F arriba del G; G2/E = G A B D arriba del E.
- **Guitarra** (`guitarra`, `svgGuitarra`): hasta 3 posiciones de **chords-db** (repositorio `tombatossals/chords-db`, `lib/guitar.json`, **licencia MIT**, copiada entera en el encabezado de `js/acordes-guitarra.js`; hay que conservarla). add4 usa las de add11 y add2 las de add9. Con un bajo que la tabla no tiene: el acorde sin bajo y "Bajo en X".
- **Bajo** (`bajo`, `svgBajo`): 4 cuerdas E A D G, trastes 0–7, el bajo fuerte y las otras notas suaves.
- Test: `pruebas/acordes.test.mjs` (los acordes de los Word tienen sus tres dibujos).

## 4.13 Notificaciones (lado de la app)

Ajustes → "Avisos de mis reuniones" (`notifUI`). Necesita sesión iniciada. `pushPrender()` pide permiso, carga Firebase 13.5.0 desde gstatic (`fbMessaging`), saca el token con `CONFIG.vapid` y el `sw.js` registrado, y lo manda con `a=push`; lo guarda en `cancionero.push`. `pushApagar()` lo saca (también al cerrar sesión). En iPhone hace falta iOS 16.4+ y la app agregada a la pantalla de inicio. El `sw.js` muestra la notificación y al tocarla abre la reunión (`notificationclick` → `postMessage({ abrirReunion })` o `?r=<id>`).

## 4.14 Deshacer y Rehacer del editor (v210)

En Cargar canción y en ✎ Editar: ↶ ↷ fijos arriba a la derecha (`#cg-und`, `#cg-reh`), una sola historia de "fotos" del borrador (texto pegado, datos y partes). Lo escrito seguido es un paso (corta una pausa de 1 s, un espacio o salto tras una palabra, u otro campo). **Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z** y el deshacer del teclado del teléfono (`beforeinput` con `historyUndo`/`historyRedo`) usan la misma historia (`CG_TECLAS`, dentro de `cargar()`). Se pierde al guardar o salir.

## 4.15 Qué le pide la app al motor (`js/apidatasource.js`)

Cada método de `ApiDataSource` y la acción del motor que usa. Lecturas con `_get` / `_todo` (GET); escrituras con `_post` (POST). Parámetros y respuesta de cada acción en el [capítulo 5](05-el-motor-por-dentro.md#53-acciones-de-la-api).

| Método de la app | Acción (`a=`) | Tipo |
|---|---|---|
| `_todo()` (vía `getSongs`, `getRegistro`, `getPersonas`, `listReuniones`, `info`) | `todo` | GET |
| `_get(k)` (si el motor no conoce `todo`, código `accion`) | `canciones`, `historial`, `personas`, `reuniones`, `info` | GET |
| `createReunion` | `crearReunion` | POST |
| `checkClave` | `verificarClave` | POST |
| `updateReunion` | `editarReunion` | POST |
| `misNotas` | `misNotas` | POST |
| `misTonos` | `misTonos` | POST |
| `bandaOpciones` | `bandaOpciones` | POST |
| `deleteReunion` | `borrarReunion` | POST |
| `adminReunion` | `adminReunion` | POST |
| `elegirVariante` | `elegirVariante` | POST |
| `editarAcordes` | `editarAcordes` | POST |
| `editarDatos` | `editarDatos` | POST |
| `miRol` | `miRol` | POST |
| `cuenta` | `cuenta` | POST |
| `entrar` / `salir` | `entrar` / `salir` | POST |
| `sesiones` / `cerrarSesion` | `sesiones` / `cerrarSesion` | POST |
| `push` | `push` | POST |
| `perfil` / `guardarPerfil` | `perfil` / `guardarPerfil` | POST |
| `cuentas` / `nombrarAdmin` | `cuentas` / `nombrarAdmin` | POST |
| `cuentaDetalle` / `editarPerfil` (v332) / `eliminarCuenta` (v295) | las mismas | POST |
| `avisos` / `avisosLeidos` | `avisos` / `avisosLeidos` | POST |
| `misCargas` / `misCargasDetalle` | `misCargas` (con `detalle: true`) | POST |
| `borrarCancion` / `pedirBorrar` | `borrarCancion` / `pedirBorrar` | POST |
| `pedidos` / `descartarPedido` | `pedidos` / `descartarPedido` | POST |
| `pedirCambioLink` / `misPedidosLink` / `resolverPedidoLink` | ídem | POST |
| `resolverPedidoDato` | `resolverPedidoDato` | POST |
| `revisiones` | `revisiones` | POST |
| `editarCancion` / `renombrarCancion` / `resolverSugerencia` | ídem | POST |
| `aprobarCarga` / `rechazarCarga` | ídem | POST |
| `publicar` | `publicar` | POST |
| `registrarUso` | `registrarUso` | POST |
| `importar` (fetch propio, sin reintento) | `importar` | POST |

Detalles de `_post`:
- Sin conexión tira `ClaveError(…, 'offline')`; si falla la red, `'red'`.
- Código `sesion` → evento `sesion-cerrada` (la app cierra la sesión del teléfono).
- Código `ocupado` → **reintenta solo 2 veces, a los 2 s y a los 5 s** (v203), después muestra el error.
- Códigos `clave`, `bloqueo`, `formato`, `no-existe` → `ClaveError` (la UI los muestra en el campo de la clave).
- `SIN_CAMBIO`: acciones que no cuentan como escritura (no descartan los datos que llegan por detrás).
- `addPersona` no llama al motor: los nombres nuevos se agregan al guardar la reunión.

## 4.16 Índice de `js/app.js` por sección

Generado de los comentarios de sección (`// ---------- … ----------`) y de cada `function`, `const` o `let` de primer nivel. Los números de renglón son los del commit de la v210; cambian con cada edición (ver [capítulo 16](16-como-seguir-programando.md#mantener-este-manual)).

| Sección | Nombres |
|---|---|
| Arranque e imports | `qs`, `IGLESIA`, `DEMO`, `ds` |
| Estado | `prefs`, `P`, `ADJ_RANGO`, `ADJ_CORREGIDO`, `TEMAS`, `aplicarTema`, `savePrefs`, `SONGS`, `NOTAS_M`, `unlocked`, `view`, `lastQ`, `app`, `esc`, `$`, `VISTA_SONGS`, `songBy`, `sesBy`, `VARIANTE`, `claveT`, `varianteDe`, `GR`, `repDe`, `armarGrupos`, `LINK_YT`, `LINK_SP`, `linksDe`, `botonLinks`, `escuchar`, `LINK_YTL`, `plYt`, `linksPlaylist`, `botonPlaylist` |
| Diagrama del acorde (fase 7, v197) | `DEG_I`, `acordeEnLetras`, `MI_CUENTA`, `miCuenta`, `DIAG_K`, `instrumentoDiagrama`, `hojaAcorde`, `dentro`, `SEP_AC`, `acordeTocado`, `LOGO`, `tonoMeta`, `nombreVersion`, `repLista`, `porInterprete`, `buscar`, `versiones`, `perOf` |
| INTERRUPTOR DE ANIMACIONES | `ANIMACIONES`, `reduced`, `tonoHabitual`, `tonoRegla`, `relMayor`, `menorRel`, `enMenor`, `shOrig`, `tonoInicial`, `ENARM`, `raizIgual`, `escrito`, `corch`, `interp`, `rid`, `NOMBRES_VISTOS`, `AVISOS_X`, `avisoFaltan`, `esNota`, `tituloNota`, `CANDADO`, `notaPlegada`, `sinNotas`, `vecino`, `itemOk`, `tituloItem`, `cambiarInicio`, `tonoPersona`, `txtPersona`, `conDelta` |
| Fechas (siempre en español; la fecha de una reunión es solo día: AAAA-MM-DD) | `DIAS`, `diaDe`, `fechaLarga`, `nombreSes`, `fijarAlto` |
| Navegación | `NAVDIR`, `segs`, `INICIO`, `DESDE_INICIO`, `DESDE_REV`, `desdeRev`, `desdeInicio`, `esPasada`, `padre`, `nivel`, `nombreDe`, `NIVEL`, `st`, `irA`, `go`, `replaceHash`, `atras`, `atras0`, `RUTA_KEY`, `guardarRuta`, `esRecarga`, `compartido`, `ABRIR_R`, `destinoAviso`, `navInit` |
| Ventanas encima de la pantalla y el atrás (v84, SPEC §0) | `GUARD`, `tecleaEscape`, `abierta`, `capas`, `sacarGuarda`, `finGuarda`, `revisarCapas`, `REVISA` |
| Movimiento entre pantallas (SPEC §10; v78 29-11-2026, v79 30-11-2026) | `EASE`, `T`, `PREV`, `SCROLLS`, `num`, `movimiento`, `enPantalla`, `aCaja`, `animarVt`, `VT`, `cortarVt`, `transition`, `fundirVisibles`, `ACORDES`, `morphModo`, `fundir` |
| Hojas, confirmaciones, filas, resaltado y ✓ (v80) | `OJO`, `OJO_NO`, `hojaTexto`, `abrirHoja`, `cerrarHoja`, `abrirAviso`, `cerrarAviso`, `medirFilas`, `moverFilas`, `resaltar`, `FIRMAS`, `textoDe`, `firmas`, `resaltarCambios`, `listo`, `cruzarSello`, `render`, `pantalla`, `setTabs` |
| Estado de conexión | `statusEl`, `VER`, `paintStatus`, `actualizando` |
| Componentes | `songItem`, `back`, `personSelect`, `wirePerson`, `ICON`, `MESES`, `dateBlock`, `modeChooser` |
| Inicio (nivel 0) | `proxima`, `inicio` |
| Canciones | `verArriba`, `verVolver`, `songList`, `pickMode` |
| Datos de la canción (intérprete, tono original, BPM), globales: si está vacío lo completa cualquiera | `CAMPOS`, `ES_LINK`, `valorDato`, `sesionG`, `esMioLink`, `AUTOR`, `MIS_PEND`, `esMioPend`, `puedeLink`, `botonDato`, `fichaDatos`, `editarDato`, `baseWord`, `renombrar`, `pedirCambioLink`, `confirmHTML`, `stamp` |
| Hoja (músico / cantante) | `openSheet`, `gruposAcordes`, `xpose`, `dinH`, `dlH`, `INTRO_INTER`, `sheetRows`, `hojaHTML`, `drawSheet`, `hojaVariante`, `fechaHora`, `ultimaVezParte`, `ultimaVezItem`, `hojaComoUltima`, `hojaAcordes` |
| Editar la canción desde la lista (v143) | `puedeEditarWord`, `lineasConCambios`, `hojaParteW`, `editarConCarga`, `guardarEdicion`, `anchorMixes`, `fixChords`, `NO_CORTAR`, `cortarAcordes`, `tokenPx`, `TAM`, `TOPE`, `topesTam`, `marcarTopes`, `fitSheet`, `fitSinger` |
| Reuniones | `filaSes`, `sesList`, `historial`, `newSes`, `bandaVista`, `sesHTML`, `openSes` |
| Imprimir / PDF | `encabezadoSes`, `hojaImpresa`, `HOJA_MM`, `IMPRESION_GRANDE`, `PT_MAX`, `ajustarHojas`, `desbordes`, `tituloPrevio`, `limpiarImpresion`, `imprimir`, `FUENTES_HOJA`, `fuentesHoja`, `openAnim`, `openSesSong` |
| Editar reunión | `ED`, `ED_DATOS`, `difEd`, `edSucio`, `frenaEd`, `retenerEd`, `editarSec`, `activarPieEd`, `guardarEd`, `tomarIds` |
| Banda de la reunión (fase 4, v182) | `BANDA_OPC`, `playlistEd`, `bandaEd`, `avisoDeshacer`, `hojaDatos`, `esAdmin`, `editSes` |
| Arrastre de grupos | `deslizar`, `arrastrar` |
| Partes | `parts` |
| Ajustes (cuenta de Google y administración) | `ADM_KEY`, `jwtDe`, `ADMIN`, `MI_H`, `calcularMiHash`, `guardarAdmin`, `setAdmin`, `dispositivo`, `canjearGoogle`, `migrarSesion`, `alInstante` |
| Datos de la cuenta (v180) | `INSTRUMENTOS`, `CTA_K`, `CTA`, `guardarCta`, `ctaMia`, `datosCuenta`, `revisarSesion`, `cerrarSesionMia`, `ROLES`, `GLOG_HTML`, `botonGoogle`, `pedirRol`, `GSI`, `loadGsi`, `PEDIR_INSTALAR`, `comoApp` |
| Notificaciones (fase 5, v185) | `PUSH_K`, `pushSoporta`, `esIOS`, `FB_M`, `fbMessaging`, `pushPrender`, `pushApagar`, `notifUI`, `seccionInstalar`, `activarInstalar`, `versionApp`, `settings`, `perfilUI`, `IMP`, `importarEnFondo` |
| Borrar canción (01-12-2026, SPEC §13.1) | `MIAS_KEY`, `MIAS`, `guardarMias`, `esMia`, `zonaBorrar`, `quitarCancion`, `activarBorrar` |
| Revisiones pendientes (fase 7, SPEC §13.4) | `REV_N`, `ESTADO_CARGA`, `pintarNumerito`, `contarRevisiones`, `revisiones`, `difSugerencia`, `actualizarCancion`, `ESTADO_MIA`, `pedidoLinkHTML`, `activarPedidosLink`, `misPedidosLinkUI`, `misCargasUI` |
| Avisos (solo Dueño, SPEC §13.5, fase 3) | `CAMPO_AVISO`, `avisosDuenio` |
| Cuentas (SPEC §13.5, fase 2) | `usuarios`, `usuario`, `sesionesDuenio` |
| Cargar canción: armador por partes (SPEC §13.2, fase 4) | `CARGA_KEY`, `TIPOS_PARTE`, `QUITADO`, `cargaNueva`, `BORRADOR`, `leerCarga`, `guardarCarga`, `idParte`, `nombresPartes`, `conTitulos`, `guardarEditada`, `armarCancion`, `textoCanonico`, `transponerTexto`, `mismoTonoOrelativo`, `tonoSugerido`, `CG_TECLAS`, `cargar` |
| Vista previa de un tema (Ajustes → Tema, v82) | `TARJETAS`, `VISTA_AJUSTE`, `abrirVista` |
| Inicio | `traer`, `DATOS_KEY`, `DATOS_LOC`, `fechaDatos`, `recordarDatos`, `ponerDatosLocales`, `privDe`, `ponerNotasMias`, `pedirNotas`, `aplicar`, `NOV_DIAS`, `novedades`, `cuandoNov` |
| Desplazamiento automático (fase 6, v193) | `VELS`, `AUTO`, `velesGuardadas`, `autoPrender`, `autoParar`, `autoVel`, `autoPintar`, `autoSalir`, `LOCK`, `mantenerEncendida`, `enCancionReu`, `pasar`, `TOQUE`, `PANT`, `PG`, `pantIdx`, `desplazaCostado`, `ponX`, `finGesto`, `ESQ_LISTA`, `load`, `NUEVOS`, `porDetras`, `aplicarNuevos`, `ocupada`, `claveVista`, `redibujar`, `ponerIglesia` |
