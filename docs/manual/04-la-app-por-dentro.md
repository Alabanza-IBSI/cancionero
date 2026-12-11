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
| `#/reunion/<id>/editar[/<n>]` | Editar reunión / partes de un ítem | `editSes()`, `parts()` | 3–4 |
| `#/ajustes` | Ajustes | `settings()` | 1 |
| `#/ajustes/revisiones[/corregir]` | Revisiones pendientes | `revisiones()`, `cargar()` | 2–3 |
| `#/ajustes/usuarios` | Usuarios (solo Dueño) | `usuarios()` | 2 |

- **Niveles** (v75): la flecha y el atrás del sistema suben siempre un nivel (`padre`, `nivel`, `irA`, `go`, `atras`). Excepción: a la próxima reunión abierta desde el Inicio se vuelve al Inicio (`DESDE_INICIO`); una canción abierta desde Revisiones vuelve a Revisiones (`DESDE_REV`).
- **El atrás cierra primero lo de encima** (v84): hojas (`.tsheetw`), confirmaciones (`.askf`), menús (`.pop`) y la vista previa (`.vista`). Funciones `capas`, `sacarGuarda`, `revisarCapas` (sección "Ventanas encima de la pantalla y el atrás").
- **Barra de abajo** (v157): Inicio · Canciones · Reuniones · Ajustes, solo en esas cuatro pantallas (`setTabs`, `<nav id="tabbar">` de `index.html`). El numerito de revisiones va en la pestaña Ajustes (`pintarNumerito`).
- **Deslizar entre pantallas** (v208): en las cuatro principales, deslizar a la izquierda o derecha pasa a la siguiente o anterior. Bordes libres de 28 px (gesto de volver de Android), solo gestos claramente horizontales; cambia si pasó un cuarto del ancho o fue rápido (`PANT`, `PG`, `pantIdx`, `desplazaCostado`, `ponX`, `finGesto`, al final de `app.js`).
- **Deslizar entre canciones de una reunión y pedal Bluetooth** (v157): flechas cambian de canción; AvPág/RePág bajan y en el borde pasan (`pasar`).
- **Animaciones**: View Transitions del navegador, máx. 0,3 s, curva única `cubic-bezier(.32,.72,0,1)`; apagadas con "reducir movimiento" o `const ANIMACIONES = false` (sección "INTERRUPTOR DE ANIMACIONES").
- **Recarga en el mismo lugar**: `guardarRuta`/`esRecarga` (clave de sesión `cancionero:ruta`).

## 4.3 Modos Cantante y Músico; transporte y cifrados

- Al abrir una canción se elige **Músico** (letra con acordes) o **Cantante** (solo letra); queda recordado por canción en `P.modos` (preferencias).
- **Hoja**: `hojaHTML`, `sheetRows`, `drawSheet`, `fitSheet` (Músico) y `fitSinger` (Cantante) ajustan el tamaño de letra al ancho; **A− / A+** suman a `P.adj` / `P.sadj` dentro de `ADJ_RANGO`.
- **Transporte**: `transposer()` de `music.js`. Sin transporte, los acordes quedan como en el Word; con transporte, # o b según el tono de destino (F#, nunca Gb; Db, Eb, Ab, Bb). Botones −½ · tono · +½ · Orig.
- **Cifrados** (`P.not`, botón "C"): `0` = americano (C), `1` = latino (Do), `2` = grados (I, ii, V…); `showKey` y `acordeEnLetras`.
- **Tono que se muestra** (SPEC §0, 28-11): original del intérprete → el más usado en el Registro → el del Word (`tonoRegla`, `tonoHabitual`). Tono original menor con Word en mayor: suena en la relativa pero se muestra el menor (`menorRel`, `enMenor`, v137-v138).
- **Tono por parte y Modulante**: `tonosDelItem` (`music.js`) calcula el tono de cada parte; el indicador "↑ E (+½)" reemplaza a "(Sube a X)".
- **Renglones de acordes largos**: se cortan en "|" o en el guion (`cortarAcordes`, excepciones en `NO_CORTAR`).
- **Intro e Inter repetidos** muestran al lado sus acordes de la primera vez (v205, `INTRO_INTER`).

## 4.4 Impresión

`hojaImpresa`, `ajustarHojas`, `imprimir`, `limpiarImpresion` (sección "Imprimir / PDF"). Se arma una copia limpia para imprimir que queda hasta cambiar de pantalla (Safari y Firefox disparan `afterprint` antes de tiempo). Alto de hoja `HOJA_MM = 279.4` (el menor entre A4 y carta). Si entra, se achica hasta 7,5 pt; con `IMPRESION_GRANDE = true` las que entran cómodas se agrandan hasta 20 pt (`PT_MAX`). Nombre del PDF: "Bautismo - 29-11-2026" o "Clamo a Cristo [C]". **Las notas de la reunión no se imprimen nunca; las dinámicas sí** (v190). Las notas "Solo para mí" tampoco.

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
- Guardados de la reunión: cola en orden (`colaGuardar`), la pantalla cambia al instante.
- **F5 y "Actualizar"** piden todo fresco (`fresco=1`): el motor relee la planilla solo si Drive dice que cambió (v192).

## 4.7 Modo demo

`?demo=1`, sin iglesia o en la copia de prueba. Usa `LocalDataSource` con `data/songs.json` + `demoSeed()`; clave de las reuniones de ejemplo **1234**. No hay motor ni Google: no se carga canciones, no hay notificaciones ni ingreso. Todo queda en `localStorage` con prefijo `cancionero:v1:`.

## 4.8 Prefijo de almacenamiento

La copia `…/cancionero-prueba/` comparte dominio (y `localStorage`) con la app real. Por eso, ahí, toda clave `cancionero…` lleva `prueba:` adelante (`js/prefijo.js` y el script de `index.html`), y las cachés del SW llevan `prueba-` (`PFX` en `sw.js`). `prefijo.js` tiene un `shortcut:` anotado: si la copia pasa a otro dominio, sobra.

## 4.9 Service worker y caché

`sw.js`:
- `VERSION` (hoy `v210-2026-12-10`): **cada publicación la sube** (SPEC §0, 05-12). Un `sw.js` distinto hace que el navegador instale la versión nueva.
- `install`: guarda `FILES` en la caché `shell-<VERSION>` pidiendo al servidor (`cache: 'reload'`), y `skipWaiting`.
- `activate`: borra los `shell-` viejos y `clients.claim()`. La app escucha `controllerchange` y se recarga sola en la misma pantalla (después de terminar los guardados y nunca encima de una copia para imprimir).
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
- **Piano** (`piano`, `svgPiano`): 2 octavas (3 si hace falta). Mano izquierda = raíz o bajo, en la octava de abajo; mano derecha = el acorde en **posición fundamental desde su raíz**, siempre arriba. Con bajo X/Y: MI solo Y, MD el acorde X entero (A/C# = C# | A C# E). Reglas de octavas de Lautaro en `referencia/acordes-inventario.md` §0 (0–9 en la octava base; 10 y 11 suben si raíz + intervalo ≥ 12; 9.ª y 11.ª agrupadas arriba). Ejemplos: G7 = B D F arriba del G; G2/E = G A B D arriba del E.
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
| Arranque e imports | [`qs`](../../js/app.js#L17), [`IGLESIA`](../../js/app.js#L18), [`DEMO`](../../js/app.js#L20), [`ds`](../../js/app.js#L21) |
| Estado | [`prefs`](../../js/app.js#L25), [`P`](../../js/app.js#L26), [`ADJ_RANGO`](../../js/app.js#L30), [`ADJ_CORREGIDO`](../../js/app.js#L31), [`TEMAS`](../../js/app.js#L35), [`aplicarTema`](../../js/app.js#L36), [`savePrefs`](../../js/app.js#L47), [`SONGS`](../../js/app.js#L50), [`NOTAS_M`](../../js/app.js#L51), [`unlocked`](../../js/app.js#L52), [`view`](../../js/app.js#L53), [`lastQ`](../../js/app.js#L54), [`app`](../../js/app.js#L56), [`esc`](../../js/app.js#L57), [`$`](../../js/app.js#L58), [`VISTA_SONGS`](../../js/app.js#L60), [`songBy`](../../js/app.js#L61), [`sesBy`](../../js/app.js#L62), [`VARIANTE`](../../js/app.js#L68), [`claveT`](../../js/app.js#L69), [`varianteDe`](../../js/app.js#L70), [`GR`](../../js/app.js#L71), [`repDe`](../../js/app.js#L72), [`armarGrupos`](../../js/app.js#L84), [`LINK_YT`](../../js/app.js#L120), [`LINK_SP`](../../js/app.js#L121), [`linksDe`](../../js/app.js#L122), [`botonLinks`](../../js/app.js#L127), [`escuchar`](../../js/app.js#L129), [`LINK_YTL`](../../js/app.js#L132), [`plYt`](../../js/app.js#L133), [`linksPlaylist`](../../js/app.js#L134), [`botonPlaylist`](../../js/app.js#L136) |
| Diagrama del acorde (fase 7, v197) | [`DEG_I`](../../js/app.js#L158), [`acordeEnLetras`](../../js/app.js#L160), [`MI_CUENTA`](../../js/app.js#L167), [`miCuenta`](../../js/app.js#L168), [`DIAG_K`](../../js/app.js#L175), [`instrumentoDiagrama`](../../js/app.js#L176), [`hojaAcorde`](../../js/app.js#L183), [`dentro`](../../js/app.js#L219), [`SEP_AC`](../../js/app.js#L223), [`acordeTocado`](../../js/app.js#L224), [`LOGO`](../../js/app.js#L243), [`tonoMeta`](../../js/app.js#L267), [`nombreVersion`](../../js/app.js#L277), [`repLista`](../../js/app.js#L281), [`porInterprete`](../../js/app.js#L282), [`buscar`](../../js/app.js#L284), [`versiones`](../../js/app.js#L290), [`perOf`](../../js/app.js#L292) |
| INTERRUPTOR DE ANIMACIONES | [`ANIMACIONES`](../../js/app.js#L296), [`reduced`](../../js/app.js#L298), [`tonoHabitual`](../../js/app.js#L301), [`tonoRegla`](../../js/app.js#L305), [`relMayor`](../../js/app.js#L308), [`menorRel`](../../js/app.js#L311), [`enMenor`](../../js/app.js#L312), [`shOrig`](../../js/app.js#L314), [`tonoInicial`](../../js/app.js#L316), [`ENARM`](../../js/app.js#L318), [`raizIgual`](../../js/app.js#L319), [`escrito`](../../js/app.js#L320), [`corch`](../../js/app.js#L322), [`interp`](../../js/app.js#L323), [`rid`](../../js/app.js#L324), [`NOMBRES_VISTOS`](../../js/app.js#L329), [`AVISOS_X`](../../js/app.js#L330), [`avisoFaltan`](../../js/app.js#L331), [`esNota`](../../js/app.js#L341), [`tituloNota`](../../js/app.js#L343), [`CANDADO`](../../js/app.js#L344), [`notaPlegada`](../../js/app.js#L345), [`sinNotas`](../../js/app.js#L349), [`vecino`](../../js/app.js#L351), [`itemOk`](../../js/app.js#L352), [`tituloItem`](../../js/app.js#L353), [`cambiarInicio`](../../js/app.js#L357), [`tonoPersona`](../../js/app.js#L360), [`txtPersona`](../../js/app.js#L364), [`conDelta`](../../js/app.js#L365) |
| Fechas (siempre en español; la fecha de una reunión es solo día: AAAA-MM-DD) | [`DIAS`](../../js/app.js#L368), [`diaDe`](../../js/app.js#L369), [`fechaLarga`](../../js/app.js#L371), [`nombreSes`](../../js/app.js#L373), [`fijarAlto`](../../js/app.js#L377) |
| Navegación | [`NAVDIR`](../../js/app.js#L386), [`segs`](../../js/app.js#L387), [`INICIO`](../../js/app.js#L388), [`DESDE_INICIO`](../../js/app.js#L390), [`DESDE_REV`](../../js/app.js#L392), [`desdeRev`](../../js/app.js#L393), [`desdeInicio`](../../js/app.js#L394), [`esPasada`](../../js/app.js#L395), [`padre`](../../js/app.js#L396), [`nivel`](../../js/app.js#L408), [`nombreDe`](../../js/app.js#L410), [`NIVEL`](../../js/app.js#L420), [`st`](../../js/app.js#L421), [`irA`](../../js/app.js#L422), [`go`](../../js/app.js#L429), [`replaceHash`](../../js/app.js#L430), [`atras`](../../js/app.js#L434), [`atras0`](../../js/app.js#L435), [`RUTA_KEY`](../../js/app.js#L439), [`guardarRuta`](../../js/app.js#L440), [`esRecarga`](../../js/app.js#L441), [`compartido`](../../js/app.js#L448), [`ABRIR_R`](../../js/app.js#L463), [`destinoAviso`](../../js/app.js#L464), [`navInit`](../../js/app.js#L465) |
| Ventanas encima de la pantalla y el atrás (v84, SPEC §0) | [`GUARD`](../../js/app.js#L506), [`tecleaEscape`](../../js/app.js#L507), [`abierta`](../../js/app.js#L508), [`capas`](../../js/app.js#L510), [`sacarGuarda`](../../js/app.js#L522), [`finGuarda`](../../js/app.js#L523), [`revisarCapas`](../../js/app.js#L527), [`REVISA`](../../js/app.js#L533) |
| Movimiento entre pantallas (SPEC §10; v78 29-11-2026, v79 30-11-2026) | [`EASE`](../../js/app.js#L549), [`T`](../../js/app.js#L550), [`PREV`](../../js/app.js#L552), [`SCROLLS`](../../js/app.js#L553), [`num`](../../js/app.js#L554), [`movimiento`](../../js/app.js#L555), [`enPantalla`](../../js/app.js#L576), [`aCaja`](../../js/app.js#L578), [`animarVt`](../../js/app.js#L579), [`VT`](../../js/app.js#L602), [`cortarVt`](../../js/app.js#L603), [`transition`](../../js/app.js#L608), [`fundirVisibles`](../../js/app.js#L631), [`ACORDES`](../../js/app.js#L632), [`morphModo`](../../js/app.js#L638), [`fundir`](../../js/app.js#L667) |
| Hojas, confirmaciones, filas, resaltado y ✓ (v80) | [`OJO`](../../js/app.js#L673), [`OJO_NO`](../../js/app.js#L674), [`hojaTexto`](../../js/app.js#L676), [`abrirHoja`](../../js/app.js#L698), [`cerrarHoja`](../../js/app.js#L703), [`abrirAviso`](../../js/app.js#L717), [`cerrarAviso`](../../js/app.js#L721), [`medirFilas`](../../js/app.js#L731), [`moverFilas`](../../js/app.js#L736), [`resaltar`](../../js/app.js#L758), [`FIRMAS`](../../js/app.js#L764), [`textoDe`](../../js/app.js#L765), [`firmas`](../../js/app.js#L766), [`resaltarCambios`](../../js/app.js#L770), [`listo`](../../js/app.js#L779), [`cruzarSello`](../../js/app.js#L789), [`render`](../../js/app.js#L800), [`pantalla`](../../js/app.js#L810), [`setTabs`](../../js/app.js#L832) |
| Estado de conexión | [`statusEl`](../../js/app.js#L835), [`VER`](../../js/app.js#L836), [`paintStatus`](../../js/app.js#L837), [`actualizando`](../../js/app.js#L854) |
| Componentes | [`songItem`](../../js/app.js#L860), [`back`](../../js/app.js#L865), [`personSelect`](../../js/app.js#L868), [`wirePerson`](../../js/app.js#L871), [`ICON`](../../js/app.js#L890), [`MESES`](../../js/app.js#L899), [`dateBlock`](../../js/app.js#L900), [`modeChooser`](../../js/app.js#L901) |
| Inicio (nivel 0) | [`proxima`](../../js/app.js#L907), [`inicio`](../../js/app.js#L908) |
| Canciones | [`verArriba`](../../js/app.js#L932), [`verVolver`](../../js/app.js#L935), [`songList`](../../js/app.js#L937), [`pickMode`](../../js/app.js#L958) |
| Datos de la canción (intérprete, tono original, BPM), globales: si está vacío lo completa cualquiera | [`CAMPOS`](../../js/app.js#L989), [`ES_LINK`](../../js/app.js#L990), [`valorDato`](../../js/app.js#L991), [`sesionG`](../../js/app.js#L992), [`esMioLink`](../../js/app.js#L993), [`AUTOR`](../../js/app.js#L995), [`MIS_PEND`](../../js/app.js#L996), [`esMioPend`](../../js/app.js#L998), [`puedeLink`](../../js/app.js#L999), [`botonDato`](../../js/app.js#L1000), [`fichaDatos`](../../js/app.js#L1006), [`editarDato`](../../js/app.js#L1015), [`baseWord`](../../js/app.js#L1064), [`renombrar`](../../js/app.js#L1065), [`pedirCambioLink`](../../js/app.js#L1098), [`confirmHTML`](../../js/app.js#L1130), [`stamp`](../../js/app.js#L1131) |
| Hoja (músico / cantante) | [`openSheet`](../../js/app.js#L1134), [`gruposAcordes`](../../js/app.js#L1147), [`xpose`](../../js/app.js#L1160), [`dinH`](../../js/app.js#L1170), [`dlH`](../../js/app.js#L1171), [`INTRO_INTER`](../../js/app.js#L1172), [`sheetRows`](../../js/app.js#L1173), [`hojaHTML`](../../js/app.js#L1274), [`drawSheet`](../../js/app.js#L1338), [`hojaVariante`](../../js/app.js#L1415), [`fechaHora`](../../js/app.js#L1453), [`ultimaVezParte`](../../js/app.js#L1457), [`ultimaVezItem`](../../js/app.js#L1468), [`hojaComoUltima`](../../js/app.js#L1474), [`hojaAcordes`](../../js/app.js#L1502) |
| Editar la canción desde la lista (v143) | [`puedeEditarWord`](../../js/app.js#L1586), [`lineasConCambios`](../../js/app.js#L1588), [`hojaParteW`](../../js/app.js#L1609), [`editarConCarga`](../../js/app.js#L1656), [`guardarEdicion`](../../js/app.js#L1662), [`anchorMixes`](../../js/app.js#L1684), [`fixChords`](../../js/app.js#L1697), [`NO_CORTAR`](../../js/app.js#L1716), [`cortarAcordes`](../../js/app.js#L1718), [`tokenPx`](../../js/app.js#L1743), [`TAM`](../../js/app.js#L1747), [`TOPE`](../../js/app.js#L1748), [`topesTam`](../../js/app.js#L1749), [`marcarTopes`](../../js/app.js#L1751), [`fitSheet`](../../js/app.js#L1758), [`fitSinger`](../../js/app.js#L1775) |
| Reuniones | [`filaSes`](../../js/app.js#L1790), [`sesList`](../../js/app.js#L1792), [`historial`](../../js/app.js#L1804), [`newSes`](../../js/app.js#L1813), [`bandaVista`](../../js/app.js#L1848), [`sesHTML`](../../js/app.js#L1856), [`openSes`](../../js/app.js#L1874) |
| Imprimir / PDF | [`encabezadoSes`](../../js/app.js#L1925), [`hojaImpresa`](../../js/app.js#L1926), [`HOJA_MM`](../../js/app.js#L1932), [`IMPRESION_GRANDE`](../../js/app.js#L1936), [`PT_MAX`](../../js/app.js#L1937), [`ajustarHojas`](../../js/app.js#L1939), [`desbordes`](../../js/app.js#L1958), [`tituloPrevio`](../../js/app.js#L1966), [`limpiarImpresion`](../../js/app.js#L1967), [`imprimir`](../../js/app.js#L1972), [`FUENTES_HOJA`](../../js/app.js#L1991), [`fuentesHoja`](../../js/app.js#L1992), [`openAnim`](../../js/app.js#L1998), [`openSesSong`](../../js/app.js#L2000) |
| Editar reunión | [`colaGuardar`](../../js/app.js#L2012), [`tomarIds`](../../js/app.js#L2014) |
| Banda de la reunión (fase 4, v182) | [`BANDA_OPC`](../../js/app.js#L2025), [`playlistEd`](../../js/app.js#L2027), [`persistBanda`](../../js/app.js#L2047), [`bandaEd`](../../js/app.js#L2056), [`persist`](../../js/app.js#L2124), [`avisoDeshacer`](../../js/app.js#L2136), [`hojaDatos`](../../js/app.js#L2147), [`esAdmin`](../../js/app.js#L2197), [`editSes`](../../js/app.js#L2198) |
| Arrastre de grupos | [`deslizar`](../../js/app.js#L2330), [`arrastrar`](../../js/app.js#L2357) |
| Partes | [`parts`](../../js/app.js#L2394) |
| Ajustes (cuenta de Google y administración) | [`ADM_KEY`](../../js/app.js#L2632), [`jwtDe`](../../js/app.js#L2633), [`ADMIN`](../../js/app.js#L2634), [`MI_H`](../../js/app.js#L2640), [`calcularMiHash`](../../js/app.js#L2641), [`guardarAdmin`](../../js/app.js#L2647), [`setAdmin`](../../js/app.js#L2650), [`dispositivo`](../../js/app.js#L2658), [`canjearGoogle`](../../js/app.js#L2663), [`migrarSesion`](../../js/app.js#L2671), [`alInstante`](../../js/app.js#L2680) |
| Datos de la cuenta (v180) | [`INSTRUMENTOS`](../../js/app.js#L2692), [`CTA_K`](../../js/app.js#L2693), [`CTA`](../../js/app.js#L2694), [`guardarCta`](../../js/app.js#L2695), [`ctaMia`](../../js/app.js#L2696), [`datosCuenta`](../../js/app.js#L2697), [`revisarSesion`](../../js/app.js#L2712), [`cerrarSesionMia`](../../js/app.js#L2717), [`ROLES`](../../js/app.js#L2720), [`GLOG_HTML`](../../js/app.js#L2721), [`botonGoogle`](../../js/app.js#L2723), [`pedirRol`](../../js/app.js#L2732), [`GSI`](../../js/app.js#L2737), [`loadGsi`](../../js/app.js#L2738), [`PEDIR_INSTALAR`](../../js/app.js#L2747), [`comoApp`](../../js/app.js#L2748) |
| Notificaciones (fase 5, v185) | [`PUSH_K`](../../js/app.js#L2754), [`pushSoporta`](../../js/app.js#L2755), [`esIOS`](../../js/app.js#L2756), [`FB_M`](../../js/app.js#L2757), [`fbMessaging`](../../js/app.js#L2758), [`pushPrender`](../../js/app.js#L2764), [`pushApagar`](../../js/app.js#L2773), [`notifUI`](../../js/app.js#L2779), [`seccionInstalar`](../../js/app.js#L2795), [`activarInstalar`](../../js/app.js#L2800), [`versionApp`](../../js/app.js#L2812), [`settings`](../../js/app.js#L2820), [`perfilUI`](../../js/app.js#L2895), [`IMP`](../../js/app.js#L2940), [`importarEnFondo`](../../js/app.js#L2941) |
| Borrar canción (01-12-2026, SPEC §13.1) | [`MIAS_KEY`](../../js/app.js#L2979), [`MIAS`](../../js/app.js#L2980), [`guardarMias`](../../js/app.js#L2981), [`esMia`](../../js/app.js#L2982), [`zonaBorrar`](../../js/app.js#L2983), [`quitarCancion`](../../js/app.js#L2989), [`activarBorrar`](../../js/app.js#L2993) |
| Revisiones pendientes (fase 7, SPEC §13.4) | [`REV_N`](../../js/app.js#L3031), [`ESTADO_CARGA`](../../js/app.js#L3032), [`pintarNumerito`](../../js/app.js#L3033), [`contarRevisiones`](../../js/app.js#L3041), [`revisiones`](../../js/app.js#L3047), [`difSugerencia`](../../js/app.js#L3147), [`actualizarCancion`](../../js/app.js#L3167), [`ESTADO_MIA`](../../js/app.js#L3173), [`pedidoLinkHTML`](../../js/app.js#L3175), [`activarPedidosLink`](../../js/app.js#L3180), [`misPedidosLinkUI`](../../js/app.js#L3190), [`misCargasUI`](../../js/app.js#L3198) |
| Avisos (solo Dueño, SPEC §13.5, fase 3) | [`CAMPO_AVISO`](../../js/app.js#L3209), [`avisosDuenio`](../../js/app.js#L3210) |
| Cuentas (solo Dueño, SPEC §13.5, fase 2) | [`usuarios`](../../js/app.js#L3236), [`cuentasDuenio`](../../js/app.js#L3242), [`sesionesDuenio`](../../js/app.js#L3267) |
| Cargar canción: armador por partes (SPEC §13.2, fase 4) | [`CARGA_KEY`](../../js/app.js#L3302), [`TIPOS_PARTE`](../../js/app.js#L3303), [`QUITADO`](../../js/app.js#L3305), [`cargaNueva`](../../js/app.js#L3306), [`BORRADOR`](../../js/app.js#L3307), [`leerCarga`](../../js/app.js#L3308), [`guardarCarga`](../../js/app.js#L3309), [`idParte`](../../js/app.js#L3310), [`nombresPartes`](../../js/app.js#L3313), [`guardarEditada`](../../js/app.js#L3325), [`armarCancion`](../../js/app.js#L3347), [`textoCanonico`](../../js/app.js#L3372), [`transponerTexto`](../../js/app.js#L3390), [`mismoTonoOrelativo`](../../js/app.js#L3396), [`tonoSugerido`](../../js/app.js#L3404), [`CG_TECLAS`](../../js/app.js#L3411), [`cargar`](../../js/app.js#L3412) |
| Vista previa de un tema (Ajustes → Tema, v82) | [`TARJETAS`](../../js/app.js#L3739), [`VISTA_AJUSTE`](../../js/app.js#L3741), [`abrirVista`](../../js/app.js#L3742) |
| Inicio | [`traer`](../../js/app.js#L3811), [`DATOS_KEY`](../../js/app.js#L3822), [`DATOS_LOC`](../../js/app.js#L3823), [`fechaDatos`](../../js/app.js#L3824), [`recordarDatos`](../../js/app.js#L3825), [`ponerDatosLocales`](../../js/app.js#L3826), [`privDe`](../../js/app.js#L3834), [`ponerNotasMias`](../../js/app.js#L3835), [`pedirNotas`](../../js/app.js#L3842), [`aplicar`](../../js/app.js#L3848), [`NOV_DIAS`](../../js/app.js#L3869), [`novedades`](../../js/app.js#L3870), [`cuandoNov`](../../js/app.js#L3872) |
| Desplazamiento automático (fase 6, v193) | [`VELS`](../../js/app.js#L3879), [`AUTO`](../../js/app.js#L3880), [`velesGuardadas`](../../js/app.js#L3881), [`autoPrender`](../../js/app.js#L3882), [`autoParar`](../../js/app.js#L3896), [`autoVel`](../../js/app.js#L3901), [`autoPintar`](../../js/app.js#L3907), [`autoSalir`](../../js/app.js#L3931), [`LOCK`](../../js/app.js#L3935), [`mantenerEncendida`](../../js/app.js#L3936), [`enCancionReu`](../../js/app.js#L3945), [`pasar`](../../js/app.js#L3946), [`TOQUE`](../../js/app.js#L3957), [`PANT`](../../js/app.js#L3969), [`PG`](../../js/app.js#L3970), [`pantIdx`](../../js/app.js#L3971), [`desplazaCostado`](../../js/app.js#L3972), [`ponX`](../../js/app.js#L3973), [`finGesto`](../../js/app.js#L3988), [`ESQ_LISTA`](../../js/app.js#L4003), [`load`](../../js/app.js#L4005), [`NUEVOS`](../../js/app.js#L4016), [`porDetras`](../../js/app.js#L4017), [`aplicarNuevos`](../../js/app.js#L4027), [`ocupada`](../../js/app.js#L4035), [`claveVista`](../../js/app.js#L4039), [`redibujar`](../../js/app.js#L4040), [`ponerIglesia`](../../js/app.js#L4057) |
