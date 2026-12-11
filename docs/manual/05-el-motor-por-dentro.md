# 5. El motor por dentro

[← Índice](README.md) · [Siguiente: Conversor de Word →](06-conversor-de-word.md)

El motor es un proyecto de **Google Apps Script** (runtime V8) en `motor/`, publicado como **Web App**. Todos los `.js` comparten el mismo espacio global (no hay `import`); las funciones que terminan en `_` son privadas por convención (Apps Script no las muestra en "Ejecutar"). Las que no tienen `_` (`crearIglesiaPrueba`, `registrarIBSI`, `importarPrueba`, …) se corren a mano desde el editor.

## 5.1 Archivos

| Archivo | Responsabilidad | Usa |
|---|---|---|
| `Api.js` | `doGet` / `doPost`, `responder_` (formato y tiempos), `apiError_`, `medir_` | todos |
| `Config.js` | Registro de iglesias (`iglesias_`, `iglesia_`, `registrarIglesia_`), `SOLO_PRUEBA`, `IBSI`, `GOOGLE_CLIENT_ID_`; funciones manuales `crearIglesiaPrueba`, `registrarIBSI`, `configurarClientId`, `nombrarDuenio`, `verIglesias`; disparador diario `anotarReunionesPasadas`, `activarRegistroDiario` | Store |
| `Seguridad.js` | Clave de 4 números (`hashPin_`, `nuevaClave_`, `verificarPin_`, bloqueo), `autorizar_`, `anotarAdmin_`, roles (`duenioDe_`, `rolDe_`), tokens (`verificarCuenta_`, `cuentaSinPerfil_`, `verificarAdmin_`, `verificarDuenio_`, `emailDeToken_`, `tokenInfo_`, `cuentaGoogle_`, `tokenInfoGoogle_`), `IG_PEDIDO_`, `FIN_TOKEN_GOOGLE_` | Sesiones, Perfiles |
| `Sesiones.js` | Llave de 60 días: `crearSesion_`, `cuentaDeLlave_`, `cerrarSesion_`, `sesionesLista_`, `cerrarSesionDe_`, `conLockSes_` | Store |
| `Store.js` | Caché, `Datos/`, cancionero, planilla (Registro, Personas, Reuniones), `conLock_`, respaldo, ítems de reunión, datos de canciones, novedades, planilla de datos, playlist, notas privadas | Tonos, Cargas, Links, Planilla, Banda, Push |
| `Tonos.js` | Tonos por parte, Modulante, partes al día (`itemAlDia_`, `arrAlDia_`), correcciones, `tonosTocados_` | — (puro) |
| `Convertir.js` | Word → `{ tono, lineas }` (capítulo 6) | — |
| `Importar.js` | Importación por tandas, `CONV_V`, `LECTOR_V`, `corregirCancion_`, `importarPrueba` | Convertir, Tonos, Store |
| `Cargas.js` | Canciones cargadas desde la app: publicar, revisiones, aprobar, rechazar | Convertir, Word, Planilla |
| `Word.js` | Armar el .docx de una carga aprobada (`docxDe_`, `textoParaWord_`, `wordDeCarga_`) | Importar |
| `Editar.js` | Guardar letra y acordes en el **mismo** Word, renombrar, sugerencias | Word, Drive v3 |
| `Borrar.js` | Borrar canciones y pedidos de borrar | Cargas, Avisos |
| `Planilla.js` | Escribir datos en la pestaña Canciones; datos de Usuarios a revisión | Store, Avisos |
| `Links.js` | Links con dueño y pedidos de cambio | Store |
| `Banda.js` | Banda de la reunión | Perfiles |
| `Perfiles.js` | Perfil (nombre, instrumentos); `conNombres_` | — |
| `Cuentas.js` | Pestaña Cuentas, `nombrarAdmin_` | Config |
| `Avisos.js` | Avisos al Dueño | — |
| `Push.js` | Notificaciones FCM | Banda |
| `appsscript.json` | Manifest (permisos, servicio avanzado, Web App) | — |

## 5.2 Formato de las respuestas

`{ "ok": true, "ms": <ms totales>, "t": { <paso>: ms }, "data": … }` o `{ "ok": false, "error": "<texto para mostrar>", "code": "<código>" }`. `ms` y `t` sirven para medir; la app no los usa. Un error que no es de la API (`e.api` falso) se registra en la consola de Apps Script ("Ejecuciones") y responde `Error interno del motor.` con código `interno`.

Códigos de error que existen en el código: `error`, `interno`, `accion`, `formato`, `iglesia`, `solo-prueba`, `acceso`, `sin-canciones`, `no-existe`, `clave`, `bloqueo`, `registrada`, `fecha-ocupada`, `cuenta`, `admin`, `duenio`, `sesion`, `ocupado`, `planilla`.

## 5.3 Acciones de la API

Todas llevan `iglesia=<id de carpeta raíz>`. "Cualquiera" = sin cuenta ni clave. "Cuenta" = `idToken` válido (llave `s1.…` o, hasta el corte, token de Google). Fuente: comentario de cabecera y `switch` de `motor/Api.js`.

### Lecturas (GET `?iglesia=…&a=…`)

| `a=` | Parámetros | Respuesta | Quién |
|---|---|---|---|
| `info` | — | `{ nombre, version, prueba, actualizado }` | Cualquiera |
| `canciones` | `fresco=1` opcional (relee la planilla si cambió) | `Song[]` con datos de la app y de la planilla, y `nov` | Cualquiera |
| `cancion` | `id` | `Song` | Cualquiera |
| `historial` | — | `[{ f, id, t, q, o }]` (pestaña Registro). Antes anota las reuniones pasadas. | Cualquiera |
| `personas` | — | `string[]` | Cualquiera |
| `reuniones` | — | `Reunion[]` públicas (sin clave, sin notas privadas, banda sin emails), con partes al día | Cualquiera |
| `todo` | `fresco=1` opcional | `{ info, canciones, historial, reuniones, personas }` (v181) | Cualquiera |

### Escrituras y cuenta (POST, cuerpo `{ iglesia, a, … }`)

| `a=` | Parámetros | Respuesta | Permiso |
|---|---|---|---|
| `crearReunion` | `nombre`, `fecha` (AAAA-MM-DD), `director`, `clave` (4 números) | reunión pública | Cualquiera |
| `verificarClave` | `id`, `clave` \| `idToken` | `true` | Clave de la reunión o Dueño/Admin |
| `editarReunion` | `id`, `clave` \| `idToken`, `yo?` (sesión de quien edita con clave), `cambios: { nombre?, fecha?, director?, canciones?, banda?, playlist?, privOk? }` | reunión pública (con las notas privadas de quien edita) | Clave o Dueño/Admin. No cambia la fecha si ya está en Registro (`registrada`) ni a una fecha ocupada (`fecha-ocupada`). Dispara avisos. |
| `bandaOpciones` | `id`, `clave` \| `idToken` | `[{ c, nombre, instrumentos }]` | Clave o Dueño/Admin |
| `adminReunion` | `id`, `idToken`, `clave?` (nueva), `director?` | `{ reunion, historial }` | Dueño/Admin |
| `borrarReunion` | `id`, `clave` \| `idToken` | `true` (borrado lógico) | Clave, o **solo el Dueño** sin clave |
| `registrarUso` | `id`, `clave` \| `idToken` | cantidad de filas agregadas a Registro (0 si ya estaba) | Clave o Dueño/Admin |
| `editarAcordes` | `id`, `item`, `parte`, `lineas` \| `null` (volver a la base) | parte guardada | Cualquiera (límites `LIM_ACORDES_`) |
| `elegirVariante` | `id`, `item`, `parte`, `src`, `label` | parte guardada | Cualquiera |
| `editarDatos` | `cancion`, `campos: { interprete?, tonoOriginal?, bpm?, link?, spotify? }`, `idToken?`, `version?`, `autor?` | canción | Vacío: cualquiera. Con valor: Dueño/Admin. Links: cuenta y dueño del link. Un Usuario queda a revisión. |
| `pedirCambioLink` | `idToken`, `cancion`, `campo`, `valor`, `motivo?` | pedido | Cuenta |
| `misPedidosLink` | `idToken` | pedidos sobre mis links | Cuenta |
| `resolverPedidoLink` | `idToken`, `pid`, `acepta` | resultado | Quien cargó el link o Dueño/Admin |
| `corregir` | `idToken`, `cancion`, `correccion` \| `null` | canción corregida | Dueño/Admin |
| `entrar` | `idToken` (**de Google**), `disp` | `{ llave, sid, email, nombre, rol }` | Cuenta de Google |
| `salir` | `idToken` (la llave) | `true` | — |
| `misNotas` | `idToken` | `{ rid: [{ pid, nota, priv, tras }] }` | Cuenta |
| `sesiones` | `idToken` | `[{ sid, email, nombre, creada, uso, disp }]` | Dueño |
| `cerrarSesion` | `idToken`, `sid` | lista nueva | Dueño |
| `cuenta` | `idToken`, `que: ['revisiones','avisos','sesiones']` | `{ email, rol, sid?, perfil, revisiones?, avisos?, sesiones? }` (v180) | Cuenta; revisiones solo Dueño/Admin; avisos y sesiones solo Dueño |
| `miRol` | `idToken` | `{ email, rol, sid? }` | Cuenta (anota la cuenta en Cuentas) |
| `perfil` | `idToken` | `{ nombre, instrumentos, opciones, google }` | Cuenta |
| `guardarPerfil` | `idToken`, `nombre`, `instrumentos` | igual que `perfil` | Cuenta (el suyo) |
| `push` | `idToken`, `token`, `quitar?` | — | Cuenta |
| `cuentas` | `idToken` | `[{ email, nombre, rol, primera, ultima, cargadas }]` | Dueño |
| `nombrarAdmin` | `idToken`, `email`, `admin` (bool) | cuentas | Dueño (el Dueño no se puede quitar) |
| `avisos` / `avisosLeidos` | `idToken` | avisos | Dueño |
| `borrarCancion` | `idToken`, `id` | — | Dueño/Admin, o quien la cargó mientras esté sin revisar |
| `misCargas` | `idToken`, `detalle?` | ids de mis cargas publicadas, o el detalle con estado y motivo | Cuenta |
| `pedirBorrar` | `idToken`, `id`, `motivo?` | — | Cuenta |
| `pedidos` | `idToken` | pedidos abiertos | Dueño/Admin |
| `resolverPedidoDato` | `idToken`, `pid`, `acepta` | — | Dueño/Admin |
| `descartarPedido` | `idToken`, `pid` | — | Dueño/Admin |
| `revisiones` | `idToken` | `{ cargas, pedidos, sugerencias }` | Dueño/Admin |
| `editarCancion` | `idToken`, `cancion`, `lineas`, `nota?` | `{ guardada, cancion? \| sugerencia? }` | Dueño/Admin: al Word (Admin avisa). Usuario: sugerencia. |
| `renombrarCancion` | `idToken`, `cancion`, `nombre` | `{ cancion }` | Dueño/Admin |
| `resolverSugerencia` | `idToken`, `sid`, `acepta`, `motivo?` | — | Dueño/Admin |
| `aprobarCarga` | `idToken`, `id`, y si se corrigió, el texto y datos nuevos | — (crea el Word) | Dueño/Admin |
| `rechazarCarga` | `idToken`, `id`, `motivo?` | — | Dueño/Admin |
| `publicar` | `idToken`, datos de la carga (texto armado, original, nombre, intérprete, tono, BPM, link) | la carga | Cuenta (10 por hora, 500 sin revisar, 20.000 caracteres: `LIM_CARGA_`) |
| `importar` | `idToken` | progreso de la tanda (repetir hasta completo) | Dueño/Admin |

Cualquier otro `a` → `Acción desconocida.` (código `accion`).

## 5.4 Permisos por rol (resumen)

| Acción | Cualquiera | Clave | Usuario | Admin | Dueño |
|---|:-:|:-:|:-:|:-:|:-:|
| Leer todo | ✓ | ✓ | ✓ | ✓ | ✓ |
| Crear reunión | ✓ | | ✓ | ✓ | ✓ |
| Editar reunión | | su reunión | | todas | todas |
| Borrar reunión | | su reunión | | con clave | sin clave |
| Acordes / variante del ensayo | ✓ | ✓ | ✓ | ✓ | ✓ |
| Completar dato vacío | ✓ | ✓ | ✓ (a revisión) | ✓ | ✓ |
| Cambiar dato con valor | | | | ✓ (avisa) | ✓ |
| Cargar / sugerir / pedir borrar | | | ✓ | ✓ | ✓ |
| Guardar en el Word, renombrar, borrar canción, revisiones, importar | | | | ✓ | ✓ |
| Usuarios, avisos, sesiones abiertas | | | | | ✓ |

## 5.5 El lock `conLock_` (reentrante)

`conLock_(fn)` en `motor/Store.js`:

```js
function conLock_(fn) {
  const lock = LockService.getScriptLock();
  if (lock.hasLock()) return fn();                   // reentrante
  if (!lock.tryLock(20000)) throw apiError_('El servidor está ocupado. Probá de nuevo en unos segundos.', 'ocupado');
  try { return fn(); } finally { lock.releaseLock(); }
}
```

- Un solo lock para **todo el script** (todas las iglesias). Espera hasta 20 s; si no lo consigue, **no escribió nada** y responde `ocupado` (la app reintenta, 4.15).
- **Reentrante**: si quien llama ya lo tiene (por ejemplo `guardarEnWord_` dentro de `renombrarCancion_` o `resolverSugerencia_`), usa ese.
- Desde v204, armar y subir el .docx (lo lento) va **sin** el lock; solo los JSON del motor van con él.
- `conLockSes_` (Sesiones) es igual pero espera 10 s.
- `importar` **no** usa el lock (una tanda dura ~4,5 min): usa una marca en la caché `importando:<iglesia>` por 6 min; si existe, responde `ocupado`.
- `anotarPasadas0_` intenta el lock 5 s y, si no puede, no hace nada (otro pedido ya lo está haciendo).

## 5.6 Caché y cómo se invalida

| Qué | Dónde | Duración | Se invalida |
|---|---|---|---|
| Cancionero, registro, personas, reuniones, datos de canciones, perfiles, sesiones, novedades, cuentas | `CacheService` del script, clave `v5:<iglesia>:<qué>` (`ck_`), en trozos de 90 KB | 6 h (`CACHE_TTL`) | `cacheDel_` al guardar: cambia la **generación** de la clave, así una lectura que se cruzó con un guardado no deja la copia vieja (v188) |
| Datos de la pestaña Canciones | `planilla-datos` | 10 min (`PLANILLA_TTL_`) | `revisarPlanilla_` con `fresco=1` si Drive dice que la planilla cambió |
| Acceso a la carpeta de la iglesia | `acceso:<iglesia>` | 10 min | vence solo |
| Token de Google ya verificado | `tok:<hash del token>` | hasta que vence (máx. 1 h) | vence solo |
| Intentos de clave / bloqueo | `int:` / `blq:<iglesia>:<reunión>` | 10 min | clave correcta |
| Importación en curso | `importando:<iglesia>` | 6 min | al terminar la tanda |
| Token de FCM | `fcm-token` | 50 min | vence solo |
| Límites por minuto | contadores de 120 s | 2 min | vencen solos |

El prefijo `v5:` se sube si cambia el formato de lo guardado en caché (v5 = reuniones con partes al día, 28-11-2026). "Actualizar" en Ajustes y F5 mandan `fresco=1`.

**Caso conocido:** si alguien edita la planilla **a mano**, Drive tarda unos segundos en actualizar la fecha de modificación; puede hacer falta otro "Actualizar" (`shortcut:` anotado en `revisarPlanilla_`).

## 5.7 Disparadores por tiempo

| Función | Cuándo | Cómo se crea | Qué hace |
|---|---|---|---|
| `anotarReunionesPasadas` | Todos los días entre las 3 y las 4 (zona `America/Argentina/Buenos_Aires`) | Correr **una vez** `activarRegistroDiario` desde el editor (repetirlo no duplica) | Anota en Registro las reuniones ya pasadas de todas las iglesias. Si falla, se anotan igual en la primera lectura de la app (`anotarPasadas_`). |
| `avisosPendientes` | Uno solo, ~3 min y 15 s después del último cambio de una reunión | Lo crea solo `programarAvisos_` al editar una reunión | Manda los avisos agrupados de `pushcola.json`; si queda algo, se reprograma a 1 min. |

Para verlos: editor de Apps Script → **Activadores** (reloj). [SIN VERIFICAR que hoy estén creados en el proyecto: no se puede ver desde el repo.]

## 5.8 Propiedades del script

Editor de Apps Script → **Configuración del proyecto** → **Propiedades del script**. **Nunca se copian al repo.**

| Propiedad | Qué guarda | Cómo se escribe |
|---|---|---|
| `IGLESIAS` | JSON: `{ "<rootId>": { nombre, planillaId, letrasId, datosId, duenio?, admins: [emails], version, prueba, respaldada } }`. Es el **registro maestro** (roles incluidos). | Con `crearIglesiaPrueba`, `registrarIBSI`, `nombrarDuenio`, `nombrarAdmin` (desde la app) o editándola a mano con cuidado (JSON válido). `verIglesias` la muestra en el registro. |
| `FCM_SA` | JSON de la **clave de la cuenta de servicio** de Firebase (incluye una clave privada). **Secreto.** | Se genera en Firebase/Google Cloud (capítulo 10) y se pega entera como valor. Si falta: `Falta FCM_SA en las Propiedades del script.` |
| `GOOGLE_CLIENT_ID` (opcional) | ID de cliente OAuth (público). Si existe, gana sobre `GOOGLE_CLIENT_ID_` del código. | `configurarClientId('<id>')` |

## 5.9 Servicio avanzado Drive API v3

`appsscript.json` habilita `{ userSymbol: "Drive", serviceId: "drive", version: "v3" }`. Lo usa `guardarEnWord_` (`motor/Editar.js`) con `Drive.Files.update(…)` para subir **una versión nueva del mismo archivo** (mismo id, mismo "Abrir" de la planilla, historial de versiones de Drive; v204). `DriveApp` no puede reemplazar el contenido de un .docx. Necesita la **Drive API habilitada** en el proyecto de Google Cloud del script (SPEC §0, v203) [SIN VERIFICAR la pantalla exacta de la consola].

## 5.10 Candado `SOLO_PRUEBA`

`const SOLO_PRUEBA = true;` en `motor/Config.js`. En `iglesia_()`: si está prendido y la iglesia no tiene `prueba: true` **o** es la carpeta de IBSI (`IBSI.rootId`), responde `Este motor es solo de prueba: no atiende esta iglesia.` (código `solo-prueba`). Se apaga **solo en el despliegue estable**, al pasar a IBSI, con aprobación (capítulo 12).

## 5.11 Otros detalles

- **Sesiones** (`Sesiones.js`): `entrar` verifica el token de Google y crea una llave `s1.` + 64 hex. Se guarda solo su hash SHA-256 en `Datos/sesiones.json`. Dura 60 días desde el último uso (se renueva una vez por día) con tope de 1 año. `sid` = primeros 12 del hash. Una llave de una iglesia no sirve en otra.
- **Corte del token de Google**: `FIN_TOKEN_GOOGLE_ = 2026-12-25 00:00 (-03:00)`. Desde ahí, mandar el token de Google directo responde `sesion`; Google sirve solo para `entrar`. Después del corte, borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`; PENDIENTES.md).
- **Verificación del token de Google**: `tokeninfo`, `aud` igual al ID de cliente, `email_verified`.
- **Respaldo**: antes de la primera escritura en la planilla se copia a `Datos/Respaldos/` (`respaldar_`); la iglesia de prueba tiene `respaldada: true` (no se respalda).
- **Reuniones guardadas** en la pestaña Reuniones; `limpiarItem_` valida cada ítem, conserva `pid`, variantes y acordes de los músicos; `notasPrivadas_` mantiene las notas privadas ajenas.
- **Partes al día**: al leer, `itemAlDia_` (`Tonos.js`) reubica por nombre las partes de una reunión si el Word cambió; la reunión guardada no se modifica.
- **Comentario viejo**: la cabecera de `Tonos.js` menciona `motor/test-tonos.js`, que no existe; los tests de tonos están en `pruebas/tonos.test.mjs`.

## 5.12 Índice de funciones del motor

Todas las funciones y constantes de primer nivel, por archivo (renglones del commit de la v210).

| Archivo | Nombres |
|---|---|
| `Api.js` | [`apiError_`](../../motor/Api.js#L44), [`json_`](../../motor/Api.js#L45), [`T_`](../../motor/Api.js#L48), [`medir_`](../../motor/Api.js#L49), [`responder_`](../../motor/Api.js#L50), [`doGet`](../../motor/Api.js#L62), [`doPost`](../../motor/Api.js#L81) |
| `Avisos.js` | [`avisos_`](../../motor/Avisos.js#L4), [`agregarAviso_`](../../motor/Avisos.js#L7), [`avisosLeidos_`](../../motor/Avisos.js#L15) |
| `Banda.js` | [`BANDA_MAX_`](../../motor/Banda.js#L7), [`cuentaId_`](../../motor/Banda.js#L10), [`opcionesBanda_`](../../motor/Banda.js#L16), [`cuentasBanda_`](../../motor/Banda.js#L20), [`limpiarBanda_`](../../motor/Banda.js#L31), [`bandaPublica_`](../../motor/Banda.js#L56), [`cuentasEnReunion_`](../../motor/Banda.js#L59), [`instrumentosEn_`](../../motor/Banda.js#L62) |
| `Borrar.js` | [`esCargaPropia_`](../../motor/Borrar.js#L10), [`pedidos_`](../../motor/Borrar.js#L15), [`borrarCancion_`](../../motor/Borrar.js#L18), [`pedirBorrar_`](../../motor/Borrar.js#L52), [`descartarPedido_`](../../motor/Borrar.js#L67) |
| `Cargas.js` | [`LIM_CARGA_`](../../motor/Cargas.js#L10), [`cargas_`](../../motor/Cargas.js#L12), [`cancionesCargadas_`](../../motor/Cargas.js#L18), [`convertirCarga_`](../../motor/Cargas.js#L24), [`publicarCarga_`](../../motor/Cargas.js#L51), [`SIN_REVISAR_`](../../motor/Cargas.js#L75), [`revisiones_`](../../motor/Cargas.js#L77), [`aprobarCarga_`](../../motor/Cargas.js#L82), [`rechazarCarga_`](../../motor/Cargas.js#L107), [`misCargasDetalle_`](../../motor/Cargas.js#L117) |
| `Config.js` | [`GOOGLE_CLIENT_ID_`](../../motor/Config.js#L9), [`SOLO_PRUEBA`](../../motor/Config.js#L13), [`IBSI`](../../motor/Config.js#L15), [`iglesias_`](../../motor/Config.js#L20), [`guardarIglesias_`](../../motor/Config.js#L24), [`iglesia_`](../../motor/Config.js#L27), [`registrarIglesia_`](../../motor/Config.js#L43), [`buscarSubcarpeta_`](../../motor/Config.js#L50), [`crearIglesiaPrueba`](../../motor/Config.js#L61), [`registrarIBSI`](../../motor/Config.js#L89), [`configurarClientId`](../../motor/Config.js#L101), [`nombrarDuenio`](../../motor/Config.js#L106), [`verIglesias`](../../motor/Config.js#L114), [`anotarReunionesPasadas`](../../motor/Config.js#L118), [`activarRegistroDiario`](../../motor/Config.js#L124) |
| `Convertir.js` | [`W_REG`](../../motor/Convertir.js#L7), [`W_BOLD`](../../motor/Convertir.js#L12), [`mkW_`](../../motor/Convertir.js#L18), [`ancho_`](../../motor/Convertir.js#L24), [`CH_RE`](../../motor/Convertir.js#L28), [`ALT_RE_`](../../motor/Convertir.js#L32), [`despegar_`](../../motor/Convertir.js#L34), [`parenSolo_`](../../motor/Convertir.js#L36), [`esGrupo_`](../../motor/Convertir.js#L43), [`parenLista_`](../../motor/Convertir.js#L54), [`parentesis_`](../../motor/Convertir.js#L70), [`LAB_RE`](../../motor/Convertir.js#L71), [`VOC`](../../motor/Convertir.js#L72), [`leerDocx_`](../../motor/Convertir.js#L76), [`texto_`](../../motor/Convertir.js#L108), [`cortarRuns_`](../../motor/Convertir.js#L110), [`xs_`](../../motor/Convertir.js#L115), [`chordy_`](../../motor/Convertir.js#L122), [`NOTA_RE`](../../motor/Convertir.js#L133), [`esNota_`](../../motor/Convertir.js#L134), [`sinNotas_`](../../motor/Convertir.js#L140), [`chordyNota_`](../../motor/Convertir.js#L142), [`FLECHA_RE`](../../motor/Convertir.js#L147), [`starts_`](../../motor/Convertir.js#L148), [`snap_`](../../motor/Convertir.js#L158), [`labels_`](../../motor/Convertir.js#L161), [`SEC_RE`](../../motor/Convertir.js#L171), [`PARTES_`](../../motor/Convertir.js#L175), [`LIBRE_RE`](../../motor/Convertir.js#L176), [`VECES_RE`](../../motor/Convertir.js#L177), [`acordesSueltos_`](../../motor/Convertir.js#L179), [`tituloLibre_`](../../motor/Convertir.js#L184), [`titAcordes_`](../../motor/Convertir.js#L204), [`ROMANOS_`](../../motor/Convertir.js#L216), [`tituloSuelto_`](../../motor/Convertir.js#L217), [`ultima_`](../../motor/Convertir.js#L225), [`convertirParrafos_`](../../motor/Convertir.js#L231), [`convertirDocx_`](../../motor/Convertir.js#L324) |
| `Cuentas.js` | [`CUENTAS_HEAD`](../../motor/Cuentas.js#L6), [`hojaCuentas_`](../../motor/Cuentas.js#L8), [`anotarCuenta_`](../../motor/Cuentas.js#L15), [`sumarCargada_`](../../motor/Cuentas.js#L29), [`filasCuentas_`](../../motor/Cuentas.js#L42), [`cuentas_`](../../motor/Cuentas.js#L52), [`nombrarAdmin_`](../../motor/Cuentas.js#L65) |
| `Editar.js` | [`LIM_SUG_`](../../motor/Editar.js#L11), [`textoWordDeLineas_`](../../motor/Editar.js#L17), [`parrafosDe_`](../../motor/Editar.js#L52), [`lineasValidas_`](../../motor/Editar.js#L55), [`wordDeCancion_`](../../motor/Editar.js#L71), [`guardarEnWord_`](../../motor/Editar.js#L85), [`partesNombreWord_`](../../motor/Editar.js#L122), [`renombrarCancion_`](../../motor/Editar.js#L133), [`sugerencias_`](../../motor/Editar.js#L150), [`editarCancion_`](../../motor/Editar.js#L153), [`sugerenciasPendientes_`](../../motor/Editar.js#L172), [`resolverSugerencia_`](../../motor/Editar.js#L180) |
| `Importar.js` | [`DOCX`](../../motor/Importar.js#L4), [`slug_`](../../motor/Importar.js#L6), [`catalogo_`](../../motor/Importar.js#L11), [`INTERPRETES_`](../../motor/Importar.js#L26), [`VERSIONES_`](../../motor/Importar.js#L28), [`nombreArchivo_`](../../motor/Importar.js#L33), [`TANDA_MS`](../../motor/Importar.js#L48), [`CONV_V`](../../motor/Importar.js#L51), [`LECTOR_V`](../../motor/Importar.js#L53), [`compactar_`](../../motor/Importar.js#L56), [`cancionDe_`](../../motor/Importar.js#L66), [`importarCanciones_`](../../motor/Importar.js#L82), [`importarPrueba`](../../motor/Importar.js#L199), [`corregirCancion_`](../../motor/Importar.js#L213) |
| `Links.js` | [`CAMPOS_LINK_`](../../motor/Links.js#L9), [`esCampoLink_`](../../motor/Links.js#L10), [`hashCuenta_`](../../motor/Links.js#L13), [`linkValido_`](../../motor/Links.js#L19), [`pedirCambioLink_`](../../motor/Links.js#L27), [`misPedidosLink_`](../../motor/Links.js#L47), [`resolverPedidoLink_`](../../motor/Links.js#L53) |
| `Perfiles.js` | [`INSTRUMENTOS_`](../../motor/Perfiles.js#L5), [`perfiles_`](../../motor/Perfiles.js#L7), [`perfilDe_`](../../motor/Perfiles.js#L12), [`guardarPerfil_`](../../motor/Perfiles.js#L16), [`conPerfil_`](../../motor/Perfiles.js#L28), [`conNombres_`](../../motor/Perfiles.js#L30) |
| `Planilla.js` | [`COL_PLANILLA_`](../../motor/Planilla.js#L7), [`COL_LINK_`](../../motor/Planilla.js#L8), [`hojaCanciones_`](../../motor/Planilla.js#L11), [`filaDe_`](../../motor/Planilla.js#L21), [`celdaLinks_`](../../motor/Planilla.js#L33), [`escribirEnPlanilla_`](../../motor/Planilla.js#L41), [`alimentarPlanilla_`](../../motor/Planilla.js#L58), [`agregarFilaPlanilla_`](../../motor/Planilla.js#L65), [`datoARevisar_`](../../motor/Planilla.js#L87), [`resolverPedidoDato_`](../../motor/Planilla.js#L101) |
| `Push.js` | [`FCM_PROYECTO_`](../../motor/Push.js#L8), [`TOKENS_POR_CUENTA_`](../../motor/Push.js#L9), [`guardarTokenPush_`](../../motor/Push.js#L12), [`cambiosReunion_`](../../motor/Push.js#L23), [`ORDEN_CAMBIOS_`](../../motor/Push.js#L32), [`textoCambios_`](../../motor/Push.js#L34), [`planAvisos_`](../../motor/Push.js#L44), [`ESPERA_MIN_`](../../motor/Push.js#L58), [`vencidos_`](../../motor/Push.js#L60), [`avisarReunion_`](../../motor/Push.js#L72), [`programarAvisos_`](../../motor/Push.js#L81), [`avisosPendientes`](../../motor/Push.js#L86), [`enviarPush_`](../../motor/Push.js#L106), [`tokenFcm_`](../../motor/Push.js#L127) |
| `Seguridad.js` | [`MAX_INTENTOS`](../../motor/Seguridad.js#L3), [`hashPin_`](../../motor/Seguridad.js#L5), [`nuevaClave_`](../../motor/Seguridad.js#L9), [`verificarPin_`](../../motor/Seguridad.js#L16), [`autorizar_`](../../motor/Seguridad.js#L37), [`anotarAdmin_`](../../motor/Seguridad.js#L43), [`duenioDe_`](../../motor/Seguridad.js#L54), [`rolDe_`](../../motor/Seguridad.js#L55), [`verificarCuenta_`](../../motor/Seguridad.js#L62), [`cuentaSinPerfil_`](../../motor/Seguridad.js#L66), [`verificarAdmin_`](../../motor/Seguridad.js#L71), [`verificarDuenio_`](../../motor/Seguridad.js#L78), [`emailDeToken_`](../../motor/Seguridad.js#L84), [`IG_PEDIDO_`](../../motor/Seguridad.js#L89), [`FIN_TOKEN_GOOGLE_`](../../motor/Seguridad.js#L92), [`tokenInfo_`](../../motor/Seguridad.js#L94), [`cuentaGoogle_`](../../motor/Seguridad.js#L100), [`tokenInfoGoogle_`](../../motor/Seguridad.js#L110) |
| `Sesiones.js` | [`SES_DIAS`](../../motor/Sesiones.js#L8), [`SES_PREF`](../../motor/Sesiones.js#L9), [`hashLlave_`](../../motor/Sesiones.js#L11), [`esLlave_`](../../motor/Sesiones.js#L15), [`sidDe_`](../../motor/Sesiones.js#L17), [`sesionesLeer_`](../../motor/Sesiones.js#L19), [`sesionesGuardar_`](../../motor/Sesiones.js#L23), [`vencida_`](../../motor/Sesiones.js#L28), [`conLockSes_`](../../motor/Sesiones.js#L32), [`crearSesion_`](../../motor/Sesiones.js#L40), [`cuentaDeLlave_`](../../motor/Sesiones.js#L51), [`cerrarSesion_`](../../motor/Sesiones.js#L63), [`sesionesLista_`](../../motor/Sesiones.js#L69), [`cerrarSesionDe_`](../../motor/Sesiones.js#L76) |
| `Store.js` | [`CACHE_TTL`](../../motor/Store.js#L7), [`FRESCO_`](../../motor/Store.js#L12), [`genDe_`](../../motor/Store.js#L13), [`cacheGet_`](../../motor/Store.js#L14), [`cachePut_`](../../motor/Store.js#L23), [`cacheDel_`](../../motor/Store.js#L32), [`ck_`](../../motor/Store.js#L33), [`datos_`](../../motor/Store.js#L36), [`subcarpeta_`](../../motor/Store.js#L43), [`leerJson_`](../../motor/Store.js#L45), [`escribirJson_`](../../motor/Store.js#L50), [`cancionero_`](../../motor/Store.js#L57), [`planilla_`](../../motor/Store.js#L71), [`norm_`](../../motor/Store.js#L72), [`col_`](../../motor/Store.js#L74), [`DIAS_`](../../motor/Store.js#L75), [`nombreDeFecha_`](../../motor/Store.js#L77), [`isoDe_`](../../motor/Store.js#L81), [`tabla_`](../../motor/Store.js#L90), [`idPorTitulo_`](../../motor/Store.js#L98), [`registro_`](../../motor/Store.js#L104), [`personas_`](../../motor/Store.js#L116), [`REU_HEAD`](../../motor/Store.js#L124), [`hojaReuniones_`](../../motor/Store.js#L126), [`filaAReunion_`](../../motor/Store.js#L131), [`reunionesTodas_`](../../motor/Store.js#L145), [`conPrivadas_`](../../motor/Store.js#L152), [`publica_`](../../motor/Store.js#L153), [`reuniones_`](../../motor/Store.js#L156), [`conLock_`](../../motor/Store.js#L166), [`respaldar_`](../../motor/Store.js#L174), [`agregarPersonas_`](../../motor/Store.js#L182), [`guardarReunion_`](../../motor/Store.js#L193), [`registrarUso_`](../../motor/Store.js#L208), [`anotarPasadas_`](../../motor/Store.js#L232), [`anotarPasadas0_`](../../motor/Store.js#L233), [`LIM_ACORDES_`](../../motor/Store.js#L252), [`nuevoPid_`](../../motor/Store.js#L253), [`TIPOS_LINEA_`](../../motor/Store.js#L254), [`limpiarLineas_`](../../motor/Store.js#L257), [`renglonesDin_`](../../motor/Store.js#L275), [`limpiarItem_`](../../motor/Store.js#L281), [`partesPorPid_`](../../motor/Store.js#L331), [`editarAcordes_`](../../motor/Store.js#L336), [`elegirVariante_`](../../motor/Store.js#L363), [`itemsPlanos_`](../../motor/Store.js#L382), [`CAMPOS_DATOS_`](../../motor/Store.js#L399), [`datosCanciones_`](../../motor/Store.js#L400), [`conDatos_`](../../motor/Store.js#L405), [`cancioneroConDatos_`](../../motor/Store.js#L415), [`NOV_DIAS_`](../../motor/Store.js#L422), [`novedadesLista_`](../../motor/Store.js#L423), [`novedades_`](../../motor/Store.js#L427), [`anotarNovedad_`](../../motor/Store.js#L433), [`filasCanciones_`](../../motor/Store.js#L451), [`PLANILLA_TTL_`](../../motor/Store.js#L459), [`TONO_ORIG_`](../../motor/Store.js#L460), [`CLAVES_PLANILLA_`](../../motor/Store.js#L467), [`revisarPlanilla_`](../../motor/Store.js#L468), [`datosPlanilla_`](../../motor/Store.js#L475), [`linkYoutubePlaylist_`](../../motor/Store.js#L513), [`limpiarPlaylist_`](../../motor/Store.js#L518), [`textoDePlaylist_`](../../motor/Store.js#L524), [`playlistDeTexto_`](../../motor/Store.js#L525), [`linkSpotify_`](../../motor/Store.js#L529), [`linkYoutube_`](../../motor/Store.js#L534), [`conPlanilla_`](../../motor/Store.js#L538), [`editarDatos_`](../../motor/Store.js#L568), [`propioPendiente_`](../../motor/Store.js#L635), [`notasPrivadas_`](../../motor/Store.js#L647), [`misNotas_`](../../motor/Store.js#L667) |
| `Tonos.js` | [`NOTA_PC_`](../../motor/Tonos.js#L4), [`NOMBRE_MAY_`](../../motor/Tonos.js#L5), [`NOMBRE_MEN_`](../../motor/Tonos.js#L6), [`TONO_RE_`](../../motor/Tonos.js#L7), [`tonoPc_`](../../motor/Tonos.js#L10), [`tonoMas_`](../../motor/Tonos.js#L16), [`intervalo_`](../../motor/Tonos.js#L22), [`secuenciaTitulo_`](../../motor/Tonos.js#L27), [`sinRepetidos_`](../../motor/Tonos.js#L32), [`bloques_`](../../motor/Tonos.js#L35), [`baseLabel_`](../../motor/Tonos.js#L50), [`repLabel_`](../../motor/Tonos.js#L51), [`arrBase_`](../../motor/Tonos.js#L53), [`nombreParte_`](../../motor/Tonos.js#L60), [`distancia_`](../../motor/Tonos.js#L61), [`partesNombre_`](../../motor/Tonos.js#L70), [`mismoNombre_`](../../motor/Tonos.js#L71), [`firmaArr_`](../../motor/Tonos.js#L77), [`alWord_`](../../motor/Tonos.js#L80), [`arrAlDia_`](../../motor/Tonos.js#L87), [`itemAlDia_`](../../motor/Tonos.js#L119), [`ACORDE_RE_`](../../motor/Tonos.js#L132), [`textoAcordes_`](../../motor/Tonos.js#L133), [`sinGrupos_`](../../motor/Tonos.js#L136), [`acordesDe_`](../../motor/Tonos.js#L137), [`puntaje_`](../../motor/Tonos.js#L149), [`PISTA_RE_`](../../motor/Tonos.js#L167), [`EN_TONO_RE_`](../../motor/Tonos.js#L168), [`TRANS_RE_`](../../motor/Tonos.js#L169), [`analizarTonos_`](../../motor/Tonos.js#L178), [`completarTonos_`](../../motor/Tonos.js#L264), [`aplicarCorreccion_`](../../motor/Tonos.js#L279), [`tonosTocados_`](../../motor/Tonos.js#L309) |
| `Word.js` | [`DOCX_CT_`](../../motor/Word.js#L9), [`DOCX_RELS_`](../../motor/Word.js#L12), [`docxDe_`](../../motor/Word.js#L20), [`tonoWord_`](../../motor/Word.js#L50), [`INSTR_RE_`](../../motor/Word.js#L51), [`textoParaWord_`](../../motor/Word.js#L59), [`wordDeCarga_`](../../motor/Word.js#L92) |
