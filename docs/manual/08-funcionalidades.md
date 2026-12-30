# 8. Funcionalidades, una por una

[← Índice](README.md) · [Siguiente: Despliegue →](09-despliegue.md)

Cada funcionalidad con su regla (y la decisión de SPEC §0 que la explica) y dónde está el código. Las funciones de `js/app.js` están en el índice del [capítulo 4.16](04-la-app-por-dentro.md#416-índice-de-jsappjs-por-sección); las del motor en el [5.12](05-el-motor-por-dentro.md#512-índice-de-funciones-del-motor).

## Canciones y versiones

- **Regla cerrada** (SPEC §0, 28-11): mismo título = misma canción; sus Word son la misma canción en otro tono. Versiones distintas solo por **otro intérprete** o una **variante con nombre** ("(Simple)", "(New)", "(Con subida)", "(Himno)"). Cada versión va en su propia fila (v75), por intérprete. Dentro de una versión se muestra un Word por la regla del tono; `CONSERVA` manda por encima. Ver también la memoria "distinto paréntesis = versión distinta".
- Código: `armarGrupos`, `varianteDe`, `repDe`, `porInterprete`, `versiones`, `nombreVersion` (`app.js`); `CONSERVA`, `OCULTAS`, `TITULOS` (`grupos.js`). Versiones que vienen de la planilla: `conPlanilla_` → `versiones` (motor).
- Datos compartidos en el grupo (v140): un dato que le falta a un Word se toma de otro del mismo grupo.
- **Datos de la canción** (intérprete, tono original, BPM, YouTube, Spotify): `fichaDatos`, `botonDato`, `editarDato` (app) → `editarDatos_` (motor). Vacío lo completa cualquiera; con valor, Dueño/Admin. Nombre ✎ (Dueño/Admin): `renombrar` → `renombrarCancion_`.

## Carga de canciones

Pantalla `#/canciones/cargar`, función `cargar()` (sección "Cargar canción: armador por partes"). Necesita sesión (cualquier rol). No hay carga en demo.

- **Pegar todo** (por defecto): se pega la canción entera; primero `limpiarSitio` (`js/limpiar.js`) saca lo que no es de la canción en copias de La Cuerda, Cifra Club y Ultimate Guitar (encabezado, pie, publicidad, tablaturas, diagramas, Tono/Capo, firma) y avisa "Saqué N renglones (ver)"; con **capo**, los acordes pasan al tono que suena. Después `partirCancion` (`js/pegar.js`) arma las partes con las reglas del conversor (y además `tituloPegado`, beta v352: "Intro - C F (x2)" sin corchetes); cada título cambia solo por su equivalencia (`equivalente`, v330: Verso → Estrofa, Estribillo → Coro, romanos a números comunes…), sin renumerar ni dejar dos partes distintas con el mismo título (`queChocan`, v331); lo de antes del primer título queda sin título, y "(xN)" va al campo de veces; dos partes son la misma solo si coinciden título, letra **y** acordes.
- **Armar por partes**: botones + Intro, + Estrofa, + PreCoro, + Coro, + Puente, + Interludio, + Final, + Otro…, "Repetir parte", arrastrar (⋮⋮), veces 1–99, vista previa en vivo Músico/Cantante. Funciones `cargaNueva`, `armarCancion`, `nombresPartes`, `idParte`, `TIPOS_PARTE`.
- **Tono sugerido**: `sugerirTono` (`music.js`, mismo puntaje que `puntaje_` del motor; 87 % de aciertos medido en PRUEBA) y aviso al publicar si no coincide (`mismoTonoOrelativo`, `tonoSugerido`, `transponerTexto`).
- **Limpiador al pegar**: `limpiarPegado` (`texto.js`) saca caracteres invisibles; `juntarAcordes` une renglones seguidos de solo acordes con " | ".
- **Borrador** en el teléfono (`cancionero.carga`, `leerCarga`, `guardarCarga`); "Empezar de nuevo", "Cancelar".
- **Publicar**: `textoCanonico` arma el texto con formato de Word → `publicar` → `publicarCarga_` (`Cargas.js`) lo convierte con `convertirParrafos_`. Resultado: con acordes → publicada; solo letra → publicada "sin acordes todavía"; sin letra → guardada para revisión. Se ve al instante con "Nueva · sin revisar". Dueño/Admin: queda aprobada en el mismo paso (v343).

## Revisiones

`#/ajustes/revisiones`, función `revisiones()` (Dueño/Admin), numerito `contarRevisiones`/`pintarNumerito`. Muestra: cargas sin revisar (Ver, **Corregir** → `cargar()` con lo cargado y "Guardar y aprobar", **Aprobar**, **Rechazar** con motivo), pedidos de borrar, datos cargados por Usuarios (`resolverPedidoDato_`), pedidos de cambio de link y cambios sugeridos (`difSugerencia` muestra qué renglones cambian; `resolverSugerencia_`). **Aprobar crea el Word** en "Letra y Acordes" con el formato de los Word actuales (`wordDeCarga_`, `docxDe_`: Times New Roman, título centrado 16 pt, acordes naranja FF7700 en negrita, modulación "(Sube a X)") y agrega la fila a la planilla (`agregarFilaPlanilla_`). Quien cargó ve el resultado en Ajustes → "Mis canciones cargadas" (`misCargasUI`).

## Editar = cargar, y guardar en el mismo Word

- El ✎ de la canción abre **el mismo editor de la carga** con la canción reconocida (v167): `editarConCarga`, `guardarEdicion`, `puedeEditarWord`, `lineasConCambios`.
- Guardar: **Dueño** → al Word; **Admin** → al Word y aviso al Dueño; **Usuario** → "Sugerir cambio" con comentario (va a Revisiones). Motor: `editarCancion_` → `guardarEnWord_`.
- `guardarEnWord_` arma el texto con las medidas de Times New Roman (`textoWordDeLineas_`), así cada acorde vuelve a caer en su sílaba, y sube **una versión nueva del mismo archivo** con Drive API v3 (v204): mismo id, mismo "Abrir", historial de versiones de Drive.
- Antes de guardar, `cambiosAlGuardar` avisa si algún renglón no se puede guardar tal cual (3 canciones en PRUEBA).
- Ocupado: la app reintenta 2 veces (v203).

## Reuniones

Pantallas `sesList`, `newSes`, `openSes`, `openSesSong`, `editSes`, `parts`, `historial`. Crear con nombre, fecha, director y clave (`createReunion` → `crearReunion`; el botón se desactiva mientras crea para no duplicar, v90).

- **Editar en apartados** (v294): `editSes` es el índice (como Ajustes: Datos, Canciones, Banda, Playlist, con `resumenEd` por fila) y `editarSec` abre cada uno. **Se guarda en dos niveles** (v305): se trabaja sobre copias en `ED` (`base`, `r` y la del apartado abierto, `sec.r`); el Guardar del apartado (`activarPieEd`) la pasa a `ED.r` y el del índice (`guardarEd`) manda un solo pedido con lo que cambió (`difEd`). El atrás con cambios lo frenan `go` y `popstate` (`frenaEd`, `retenerEd`).
- **Orden y partes**: `edCanciones` y `parts` (arrastrar con `arrastrar`/`deslizar`, ▲▼, ✕, duplicar ⧉). Se guarda con el Guardar del índice.
- **Tonos**: tono de inicio por ítem; Modulante y tono por parte (`tonosDelItem`). En la reunión, el recuadro "X · Reunión" / "Y · ↺ Volver a X".
- **Tono sugerido por persona** (v124-v125): al agregar una canción, el tono de la última vez que quien dirige la hizo ("Última vez en G (23-08-2026)"): `tonoPersona`, `txtPersona`, `historyOf`.
- **Como la última vez** y **Variantes**: `hojaComoUltima`, `ultimaVezItem`, `ultimaVezParte`, `hojaVariante` (`elegirVariante_`).
- **Acordes del ensayo** (sin clave, solo esa reunión): `hojaAcordes`, `hojaParteW` → `editarAcordes_`.
- **Dinámicas** (en el título de una parte, renglones antes o al final): `dinH`, `dlH`, campos `din`, `dinAntes`, `dinFin`. Se ven siempre y se imprimen.
- **Notas públicas** (renglones 📝 entre canciones, `{ pid, nota }`): se agregan, mueven y quitan en Editar; ojito 👁 para ocultarlas (`P.verNotas`); `notaPlegada`, `tituloNota`, `esNota`. No se imprimen (v190).
- **Notas "Solo para mí"** (v209, motor @104): `{ pid, nota, priv: true, de: email }`. Hace falta haber entrado con la cuenta (con la clave sola no se puede elegir). Solo su autor la ve, en cualquier dispositivo: la app las pide con `a=misNotas` (`pedirNotas`, `ponerNotasMias`, `privDe`) y las muestra con candado (`CANDADO`). La lista pública y la caché no las llevan (`conPrivadas_`); al guardar, una privada ajena no cambia ni se pierde (`notasPrivadas_`). No avisan ni se imprimen. Test: `pruebas/notas.test.cjs`.
- **Banda** (v182, v207): `bandaEd`, `bandaVista`, `BANDA_OPC` → `bandaOpciones` y `limpiarBanda_` (`Banda.js`). Cuentas con id opaco (sin emails) o nombres sueltos; instrumentos del perfil para elegir (ninguno marcado; con uno solo, directo).
- **Playlist** (v189): apartado de Editar (YouTube video o playlist; Spotify canción, álbum o playlist) y botón "▶ Playlist": `playlistEd`, `botonPlaylist`, `linksPlaylist` → `limpiarPlaylist_`.
- **"orden modificado"** (v206): cada canción guarda `ordenPropio` cuando se cambia la estructura a propósito en "Orden de las partes"; "Volver al orden original" lo quita. Sin `ordenPropio`, la reunión sigue al Word de hoy (`arrAlDia_` en `Tonos.js`; `ordenCambiado`, `mismaEstructura` en `songs.js`).
- **Canción borrada o rechazada** en una reunión: se quita y aparece un aviso cerrable (`avisoFaltan`, `cancionero.faltanX`).
- **Admin sobre reuniones**: editar sin clave; en Editar → Datos, "Clave nueva", reasignar director e historial del admin (`adminReunion`).
- **Borrar**: con la clave o (sin clave) solo el Dueño.
- **Registro**: al pasar la fecha (disparador diario o primera lectura).

## Historial de tonos y tono sugerido

- `historyOf`, `summary` (`songs.js`) y `historial()` (pantalla de reuniones pasadas). Tono habitual = el más usado en el Registro (`tonoHabitual`). Los Word ocultos con el mismo título suman sus usos.
- Tono sugerido al cargar: ver "Carga". Tono sugerido al armar reunión: ver "Reuniones".

## Búsqueda, ▶ Escuchar, importar

- **Búsqueda** (`search` en `songs.js`, `buscar`/`songList` en `app.js`): arriba las que coinciden por nombre o director, abajo las que coinciden solo por letra, con una línea divisoria (v153-v154).
- **▶ Escuchar** (`botonLinks`, `escuchar`, `linksDe`): con un solo link abre directo; con YouTube y Spotify, la hoja "¿Dónde la escuchás?". Sin links no hay botón (v191). Links con dueño y "Pedir cambio" (`pedirCambioLink`, `esMioLink`, `puedeLink`; motor `Links.js`).
- **Importar** (Ajustes, Dueño/Admin): `importarEnFondo` corre en segundo plano con aviso de progreso, repite tandas de ~4,5 min hasta completar y reintenta si está ocupado. Motor `importarCanciones_`.

## Sesión, perfil, usuarios y sesiones abiertas

- **Iniciar sesión**: sin sesión, la fila Mi perfil de Ajustes abre Google directo (`perfilGoogle`, v305); en Cargar canción y al abrir una invitación, botón propio "Iniciar sesión" (`botonGoogle`, `loadGsi`, `GLOG_HTML`) → token de Google → `canjearGoogle` → `a=entrar` → **llave** de 60 días guardada en `cancionero.admin`. `migrarSesion` pasa a llave las sesiones viejas (transición hasta el 24-12-2026). `revisarSesion`, `cerrarSesionMia`, evento `sesion-cerrada`.
- **Rol**: `pedirRol`, `ROLES`, `esAdmin`; un pedido `a=cuenta` trae rol, perfil, revisiones, avisos y sesiones (`datosCuenta`, `guardarCta`).
- **Perfil** (Ajustes → Mi perfil): nombre e instrumentos (`perfilUI` → `guardarPerfil_`). Lista de instrumentos: `INSTRUMENTOS_` (Voz, Piano, Teclado, Guitarra acústica, Guitarra eléctrica, Bajo, Batería, Saxo, Trompeta, Otro).
- **Usuarios** (`#/ajustes/usuarios`, Dueño y Admin): `usuarios` → `cuentas`; el Dueño además marca Administrador (`nombrarAdmin`) y oculta. Detalle (`usuario`, v295) → `cuentaDetalle`; solo el Dueño edita el nombre y los instrumentos ("Editar perfil", `editarPerfil`, v332: gana el último guardado y `piso` avisa si reemplazó otro cambio) o elimina la cuenta (`eliminarCuenta`: respaldo, la persona queda en las bandas sin cuenta; no la propia, ni la del Dueño, ni la de un Admin sin destildarlo antes). La persona tiene que haber iniciado sesión una vez.
- **Sesiones abiertas** (solo Dueño): `sesionesDuenio` → `sesiones`, `cerrarSesion`; la de este dispositivo marcada.
- **Instalar la app**: `seccionInstalar`, `activarInstalar`, `comoApp`.

## Notificaciones y su agrupado; avisos al Dueño

- **Notificaciones** (fase 5): lado de la app en el [capítulo 4.13](04-la-app-por-dentro.md#413-notificaciones-lado-de-la-app). Motor `Push.js`: al guardar una reunión, `avisarReunion_` → `planAvisos_`. "Te agregaron a la banda." sale enseguida; los demás cambios (canciones, tonos, fecha, banda) se juntan en `pushcola.json` por reunión y persona, y cuando la reunión lleva **3 minutos sin cambios** (`ESPERA_MIN_`) sale **un aviso por persona** con todo ("Cambiaron los tonos y la fecha."), enviado por `avisosPendientes` → `enviarPush_`. Nunca a quien hizo el cambio (la sesión de quien edita con clave viaja como `yo`). Solo a la banda con cuenta. Los tokens muertos se borran. Las notas privadas no avisan. Tests: `pruebas/push.test.cjs`.
- **Ensayo y sus avisos** (v307): Editar → Datos (`ensayoEd`, `hojaHora`, `hojaAviso` en `js/app.js`; las ruedas son `rueda` y `ruedasHora`, v308; minutos de 1 en 1, v309); renglón en la reunión (`ensayoHTML`). Motor: `limpiarEnsayo_` valida y guarda; `avisosEnsayo` (cada 5 min) manda cada aviso a su hora, una vez, a la banda y a quien dirige. Hasta 5 avisos (`ENSAYO_AVISOS_`); atrasado más de una hora no sale (`ENSAYO_TARDE_`); sin celular no se guarda para después.
- **Avisos al Dueño** (`Avisos.js`, pantalla `avisosDuenio`): un Administrador cambió un dato con valor, borró una canción, guardó en el Word, renombró o cargó desde un borrador; o falló escribir en la planilla. "Marcar como leídos". Lo de un Administrador les llega además al celular al Dueño y a los demás Administradores (`avisarCambioAdmin_`, tipo `adm`, v333), y `sw.js` lo junta (`juntarAdm`): "Ana cargó 2 canciones". Lo pendiente de Revisiones va aparte (`avisarRevision_`, tipo `rev`, `juntarRev`), al Dueño y a los Administradores.
- **Novedades del Inicio** (`novedades`, `cuandoNov`): canciones nuevas o actualizadas de los últimos 3 días, iguales para todos.
