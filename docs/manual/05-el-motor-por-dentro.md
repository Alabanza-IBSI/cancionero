# 5. El motor por dentro

[← Índice](README.md) · [Siguiente: Conversor de Word →](06-conversor-de-word.md)

El motor es un proyecto de **Google Apps Script** (runtime V8) en `motor/`, publicado como **Web App**. Todos los `.js` comparten el mismo espacio global (no hay `import`); las funciones que terminan en `_` son privadas por convención (Apps Script no las muestra en "Ejecutar"). Las que no tienen `_` (`crearIglesiaPrueba`, `registrarIBSI`, `importarPrueba`, …) se corren a mano desde el editor.

## 5.1 Archivos

| Archivo | Responsabilidad | Usa |
|---|---|---|
| `Api.js` | `doGet` / `doPost`, `responder_` (formato y tiempos), `apiError_`, `medir_` | todos |
| `Config.js` | Registro de iglesias (`iglesias_`, `iglesia_`, `registrarIglesia_`), `HASH_ESTABLE_`, `enEstable_`, `pase_`, `revisarPase_`, `IBSI`, `GOOGLE_CLIENT_ID_`; funciones manuales `crearIglesiaPrueba`, `registrarIBSI`, `configurarClientId`, `nombrarDuenio`, `verIglesias`; disparador diario `anotarReunionesPasadas`, `activarRegistroDiario` | Store |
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
| `editarReunion` | `id`, `clave` \| `idToken`, `yo?` (sesión de quien edita con clave), `cambios: { nombre?, fecha?, director?, canciones?, banda?, playlist?, ensayo?, privOk?, clave? }` (v305: todo junto; `clave` nueva, solo Dueño/Admin) | reunión pública (con las notas privadas de quien edita) | Clave o Dueño/Admin. No cambia la fecha si ya está en Registro (`registrada`) ni a una fecha ocupada (`fecha-ocupada`). Dispara avisos. |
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
| `misTonos` | `idToken`, `cambios?`, `subir?`: `{ clave: [d, t] }`, `movil`, `ahora` | `{ clave: [d, t, movil] }`, todos los de la cuenta (v326) | Cuenta |
| `sesiones` | `idToken` | `[{ sid, email, nombre, creada, uso, disp }]` | Dueño |
| `cerrarSesion` | `idToken`, `sid` | lista nueva | Dueño |
| `cuenta` | `idToken`, `que: ['revisiones','avisos','sesiones']` | `{ email, rol, sid?, perfil, revisiones?, avisos?, sesiones? }` (v180) | Cuenta; revisiones solo Dueño/Admin; avisos y sesiones solo Dueño |
| `miRol` | `idToken` | `{ email, rol, sid? }` | Cuenta (anota la cuenta en Cuentas) |
| `perfil` | `idToken` | `{ nombre, instrumentos, opciones, google }` | Cuenta |
| `guardarPerfil` | `idToken`, `nombre`, `instrumentos`, `base` (lo que se veía); o solo `disponible` | igual que `perfil`, + `piso` si reemplazó un cambio posterior a `base` (v332) | Cuenta (el suyo) |
| `push` | `idToken`, `token`, `quitar?` | — | Cuenta |
| `cuentas` | `idToken` | `[{ c, email, nombre, rol, primera, ultima, cargadas, instrumentos, bandas }]` | Dueño y Admin |
| `cuentaDetalle` | `idToken, c` | la cuenta más `director, reuniones, cargas, canciones, invitaciones` | Dueño y Admin |
| `borrarInvitacion` (v289) | `idToken`, `id` o `'*'`; o `id`, `mias` (v311) | saca del registro anuladas y vencidas (Dueño); con `mias`, solo de la lista de quien la creó | Dueño; con `mias`, Usuario |
| `misInvitaciones` (v305) | `idToken` | invitaciones que creó la cuenta, con el link de las vigentes (`invitaciones`: las de todos, solo el Dueño) | Usuario |
| `editarPerfil` (v332) | `idToken, c, nombre, instrumentos, base` | el detalle nuevo, + `piso` (los instrumentos de las bandas no cambian; la persona no recibe aviso) | Dueño |
| `eliminarCuenta` | `idToken, c` | `true`; respalda antes en Datos/Respaldos lo que cambia (`motor/Cuentas.js`, v300: unos 6 s) | Dueño |
| `nombrarAdmin` | `idToken`, `email`, `admin` (bool) | cuentas | Dueño (el Dueño no se puede quitar) |
| `avisos` / `avisosLeidos` | `idToken` | avisos | Dueño |
| `borrarCancion` | `idToken`, `id` | — (Word a la papelera y su fila de Canciones, v343) | Dueño/Admin, o quien la cargó mientras esté sin revisar |
| `misCargas` | `idToken`, `detalle?` | ids de mis cargas publicadas, o el detalle con estado y motivo | Cuenta |
| `pedirBorrar` | `idToken`, `id`, `motivo?` | — | Cuenta |
| `pedidos` | `idToken` | pedidos abiertos | Dueño/Admin |
| `resolverPedidoDato` | `idToken`, `pid`, `acepta` | — | Dueño/Admin |
| `descartarPedido` | `idToken`, `pid` | — | Dueño/Admin |
| `revisiones` | `idToken` | `{ cargas, pedidos, sugerencias }` | Dueño/Admin |
| `editarCancion` | `idToken`, `cancion`, `lineas`, `nota?` | `{ guardada, cancion? \| sugerencia? }` | Dueño/Admin: al Word (Admin avisa). Usuario: sugerencia. |
| `renombrarCancion` | `idToken`, `cancion`, `nombre` | `{ cancion }` | Dueño/Admin |
| `resolverSugerencia` | `idToken`, `sid`, `acepta`, `motivo?` | — (aceptada: avisa a quien la hizo, v344) | Dueño/Admin |
| `aprobarCarga` | `idToken`, `id`, y si se corrigió, el texto y datos nuevos | — (crea el Word) | Dueño/Admin |
| `rechazarCarga` | `idToken`, `id`, `motivo?` | — | Dueño/Admin |
| `publicar` | `idToken`, datos de la carga (texto armado, original, nombre, intérprete, tono, BPM, link) | la carga; Dueño/Admin: ya aprobada, con su Word (v343) | Cuenta (10 por hora, 500 sin revisar, 20.000 caracteres: `LIM_CARGA_`) |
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
| Ver usuarios y su detalle, avisos | | | | ✓ | ✓ |
| Nombrar admins, quitar instrumento, eliminar cuenta, sesiones abiertas | | | | | ✓ |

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
| Cancionero, registro, personas, reuniones, datos de canciones, perfiles, sesiones, novedades, cuentas, notas | `CacheService` del script, clave `<CACHE_V_>:<iglesia>:<qué>` (`ck_`), en trozos de 90 KB | 6 h (`CACHE_TTL`); `calentarCache` la renueva cada 4 h (v302) | `cacheDel_` al guardar: cambia la **generación** de la clave, así una lectura que se cruzó con un guardado no deja la copia vieja (v188) |
| Datos de la pestaña Canciones | `planilla-filas`, con la fecha de la planilla | 6 h; cada 10 min (`planilla-rev`) se pregunta a Drive si cambió y solo entonces se relee (v302) | `revisarPlanilla_` con `fresco=1`; al importar o editar datos |
| Acceso a la carpeta de la iglesia | `acceso:<iglesia>` | 10 min | vence solo |
| Token de Google ya verificado | `tok:<hash del token>` | hasta que vence (máx. 1 h) | vence solo |
| Intentos de clave / bloqueo | `int:` / `blq:<iglesia>:<reunión>` | 10 min | clave correcta |
| Importación en curso | `importando:<iglesia>` | 6 min | al terminar la tanda |
| Token de FCM | `fcm-token` | 50 min | vence solo |
| Límites por minuto | contadores de 120 s | 2 min | vencen solos |

El prefijo (`CACHE_V_`, hoy v7) se sube si cambia el formato de lo guardado en caché.

**Leer y escribir junto (v302):** `precargar_` trae en un viaje los archivos de Datos/ que la acción usa (`PRECARGA_`); `juntar_` escribe en un viaje, antes de responder, los que cambian (`escribirJuntos_`; si uno falla o está en la papelera, por el camino de siempre). `MEM_` recuerda lo leído dentro del pedido y se vacía al tomar el candado, para no pisar lo que guardó otro. "Actualizar" en Ajustes y F5 mandan `fresco=1`.

**Guardar una canción (v335):** aprobar, cambiar el nombre y corregir pasan por `todoONada_`. Lo que se escribe queda en memoria y sale en un viaje (`guardarTodo_`, `mandarJuntos_`). Si falla, los archivos vuelven a como estaban y se deshace el Word (`alDeshacer_`). `trasGuardar_` corre con la canción ya guardada (la fila de la planilla). Dentro de `conLock_`, los avisos se juntan y salen con el candado suelto. `cacheDel_` olvida varias claves en dos viajes; con `sola`, sin lo que arrastran (`ARRASTRA_`).

**Medición (v335):** `medir_` suma por paso y `anotarMedida_` deja un renglón por pedido en las propiedades del usuario (`med:`, y `medL:` si pasó 10 s). Lo lee `a=mediciones`, solo el Dueño.

**Caso conocido:** si alguien edita la planilla **a mano**, Drive tarda unos segundos en actualizar la fecha de modificación; puede hacer falta otro "Actualizar" (`shortcut:` anotado en `revisarPlanilla_`).

## 5.7 Disparadores por tiempo

| Función | Cuándo | Cómo se crea | Qué hace |
|---|---|---|---|
| `anotarReunionesPasadas` | Todos los días entre las 3 y las 4 (zona `America/Argentina/Buenos_Aires`) | Correr **una vez** `activarRegistroDiario` desde el editor (repetirlo no duplica) | Anota en Registro las reuniones ya pasadas de todas las iglesias. Si falla, se anotan igual en la primera lectura de la app (`anotarPasadas_`). |
| `avisosPendientes` | Uno solo, ~3 min y 15 s después del primer cambio de una reunión | Lo crea solo `programarAvisos_` al editar una reunión | Manda los avisos agrupados de `pushcola.json` de las reuniones que llevan 3 min sin cambios; si queda algo, se reprograma a 1 min. |
| `calentarCache` (v302) | Cada 4 h | Solo: `activarCalentar_`, con la caché vacía o al Actualizar | Renueva la caché de todas las iglesias. Pasa a `invitaciones.json` las invitaciones que esperaban en las Propiedades (v305); no escribe nada más. |
| `avisosEnsayo` (v307) | Cada 5 min (`ENSAYO_CADA_`, v327) | Solo: `activarEnsayos_`, al guardar un ensayo; deja uno solo y cambia el que tenga otra frecuencia (propiedad `ensayo-cada`) | Manda los avisos de los ensayos que cumplieron su hora, una vez cada uno. |

Para verlos: editor de Apps Script → **Activadores** (reloj). [SIN VERIFICAR que hoy estén creados en el proyecto: no se puede ver desde el repo.]

## 5.8 Propiedades del script

Editor de Apps Script → **Configuración del proyecto** → **Propiedades del script**. **Nunca se copian al repo.**

| Propiedad | Qué guarda | Cómo se escribe |
|---|---|---|
| `IGLESIAS` | JSON: `{ "<rootId>": { nombre, planillaId, letrasId, datosId, duenio?, admins: [emails], version, prueba, respaldada } }`. Es el **registro maestro** (roles incluidos). | Con `crearIglesiaPrueba`, `registrarIBSI`, `nombrarDuenio`, `nombrarAdmin` (desde la app) o editándola a mano con cuidado (JSON válido). `verIglesias` la muestra en el registro. |
| `FCM_SA` | JSON de la **clave de la cuenta de servicio** de Firebase (incluye una clave privada). **Secreto.** | Se genera en Firebase/Google Cloud (capítulo 10) y se pega entera como valor. Si falta: `Falta FCM_SA en las Propiedades del script.` |
| `invNuevas:<iglesia>` (v304) | Invitaciones recién creadas (hasta 15) que todavía no pasaron a `invitaciones.json`: escribir acá es inmediato. No vence: pasan con la próxima escritura o con `calentarCache` (v305). | La maneja el motor. |
| `invSecreto` (v304) | Secreto con el que se arma el link de cada invitación a partir de su id. **Secreto.** Si se borra, los links ya mandados siguen sirviendo, pero "Compartir" en la lista daría un link que no sirve. | Se crea solo. |
| `GOOGLE_CLIENT_ID` (opcional) | ID de cliente OAuth (público). Si existe, gana sobre `GOOGLE_CLIENT_ID_` del código. | `configurarClientId('<id>')` |

## 5.9 Servicio avanzado Drive API v3

`appsscript.json` habilita `{ userSymbol: "Drive", serviceId: "drive", version: "v3" }`. Lo usa `guardarEnWord_` (`motor/Editar.js`) con `Drive.Files.update(…)` para subir **una versión nueva del mismo archivo** (mismo id, mismo "Abrir" de la planilla, historial de versiones de Drive; v204). `DriveApp` no puede reemplazar el contenido de un .docx. Necesita la **Drive API habilitada** en el proyecto de Google Cloud del script: el proyecto **"Predeterminada"** que crea Apps Script (no `cancionero-516004`); se habilitó al declarar el servicio en `appsscript.json` (SPEC §0, v203) (confirmado por el Dueño, 11-12-2026).

## 5.10 Candado de iglesias y freno

Desde el pase a estable el candado es por proyecto. En `iglesia_()`: el proyecto ESTABLE (`HASH_ESTABLE_`, `motor/Config.js`) no atiende iglesias con `prueba: true` (`solo-estable`); cualquier otro solo atiende esas y nunca la carpeta de IBSI (`solo-prueba`). Es la huella SHA-256 del id: el id no se escribe en el repo, que es público (está en `estable/.clasp.json`, solo en la PC del Dueño).

`revisarPase_()` es el freno del pase (capítulo 12): se mira dentro de los dos candados de escritura y antes de importar. Código `pase`.

## 5.11 Otros detalles

- **Sesiones** (`Sesiones.js`): `entrar` verifica el token de Google y crea una llave `s1.` + 64 hex. Se guarda solo su hash SHA-256 en `Datos/sesiones.json`. Dura 60 días desde el último uso (se renueva una vez por día) con tope de 1 año. `sid` = primeros 12 del hash. Una llave de una iglesia no sirve en otra.
- **Corte del token de Google**: `FIN_TOKEN_GOOGLE_ = 2026-12-25 00:00 (-03:00)`. Desde ahí, mandar el token de Google directo responde `sesion`; Google sirve solo para `entrar`. Después del corte, borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`; PENDIENTES.md).
- **Verificación del token de Google**: `tokeninfo`, `aud` igual al ID de cliente, `email_verified`.
- **Respaldo**: antes de la primera escritura en la planilla se copia a `Datos/Respaldos/` (`respaldar_`); la iglesia de prueba tiene `respaldada: true` (no se respalda).
- **Reuniones guardadas** en la pestaña Reuniones; `limpiarItem_` valida cada ítem, conserva `pid`, variantes y acordes de los músicos; `notasPrivadas_` mantiene las notas privadas ajenas.
- **Partes al día**: al leer, `itemAlDia_` (`Tonos.js`) reubica por nombre las partes de una reunión si el Word cambió; la reunión guardada no se modifica.

## 5.12 Índice de funciones del motor

Todas las funciones y constantes de primer nivel, por archivo (renglones del commit de la v210).

| Archivo | Nombres |
|---|---|
| `Api.js` | `apiError_`, `json_`, `T_`, `medir_`, `responder_`, `doGet`, `doPost` |
| `Avisos.js` | `avisos_`, `agregarAviso_`, `avisarCambioAdmin_` (v333), `avisosLeidos_` |
| `Banda.js` | `BANDA_MAX_`, `cuentaId_`, `opcionesBanda_`, `cuentasBanda_`, `limpiarBanda_`, `bandaPublica_`, `cuentasEnReunion_`, `instrumentosEn_` |
| `Borrar.js` | `esCargaPropia_`, `pedidos_`, `borrarCancion_`, `pedirBorrar_`, `descartarPedido_` |
| `Cargas.js` | `LIM_CARGA_`, `cargas_`, `cancionesCargadas_`, `convertirCarga_`, `publicarCarga_`, `SIN_REVISAR_`, `revisiones_`, `aprobarCarga_`, `rechazarCarga_`, `misCargasDetalle_` |
| `Config.js` | `GOOGLE_CLIENT_ID_`, `HASH_ESTABLE_`, `enEstable_`, `pase_`, `revisarPase_`, `IBSI`, `iglesias_`, `guardarIglesias_`, `iglesia_`, `registrarIglesia_`, `buscarSubcarpeta_`, `crearIglesiaPrueba`, `registrarIBSI`, `configurarClientId`, `nombrarDuenio`, `verIglesias`, `anotarReunionesPasadas`, `activarRegistroDiario` |
| `Convertir.js` | `W_REG`, `W_BOLD`, `mkW_`, `ancho_`, `CH_RE`, `ALT_RE_`, `despegar_`, `parenSolo_`, `esGrupo_`, `parenLista_`, `parentesis_`, `LAB_RE`, `VOC`, `leerDocx_`, `texto_`, `cortarRuns_`, `xs_`, `chordy_`, `NOTA_RE`, `esNota_`, `sinNotas_`, `chordyNota_`, `FLECHA_RE`, `starts_`, `snap_`, `labels_`, `SEC_RE`, `PARTES_`, `LIBRE_RE`, `VECES_RE`, `acordesSueltos_`, `tituloLibre_`, `titAcordes_`, `ROMANOS_`, `tituloSuelto_`, `ultima_`, `convertirParrafos_`, `convertirDocx_` |
| `Cuentas.js` | `CUENTAS_HEAD`, `hojaCuentas_`, `anotarCuenta_`, `sumarCargada_`, `filasCuentas_`, `cuentas_`, `nombrarAdmin_` |
| `Editar.js` | `LIM_SUG_`, `textoWordDeLineas_`, `parrafosDe_`, `lineasValidas_`, `wordDeCancion_`, `guardarEnWord_`, `partesNombreWord_`, `renombrarCancion_`, `sugerencias_`, `editarCancion_`, `sugerenciasPendientes_`, `resolverSugerencia_` |
| `Importar.js` | `DOCX`, `slug_`, `catalogo_`, `INTERPRETES_`, `VERSIONES_`, `nombreArchivo_`, `TANDA_MS`, `CONV_V`, `LECTOR_V`, `compactar_`, `cancionDe_`, `importarCanciones_`, `importarPrueba`, `corregirCancion_` |
| `Links.js` | `CAMPOS_LINK_`, `esCampoLink_`, `hashCuenta_`, `linkValido_`, `pedirCambioLink_`, `misPedidosLink_`, `resolverPedidoLink_` |
| `Perfiles.js` | `INSTRUMENTOS_`, `perfiles_`, `perfilDe_`, `guardarPerfil_`, `conPerfil_`, `conNombres_` |
| `Planilla.js` | `COL_PLANILLA_`, `COL_LINK_`, `hojaCanciones_`, `filaDe_`, `celdaLinks_`, `escribirEnPlanilla_`, `alimentarPlanilla_`, `agregarFilaPlanilla_`, `datoARevisar_`, `resolverPedidoDato_` |
| `Push.js` | `FCM_PROYECTO_`, `TOKENS_POR_CUENTA_`, `guardarTokenPush_`, `cambiosReunion_`, `ORDEN_CAMBIOS_`, `textoCambios_`, `planAvisos_`, `ESPERA_MIN_`, `vencidos_`, `avisarReunion_`, `programarAvisos_`, `avisosPendientes`, `momentoAviso_`, `avisosQueTocan_`, `textoEnsayo_`, `cuentaDirector_`, `avisosEnsayo`, `activarEnsayos_`, `enviarPush_`, `tokenFcm_` |
| `Seguridad.js` | `MAX_INTENTOS`, `hashPin_`, `nuevaClave_`, `verificarPin_`, `autorizar_`, `anotarAdmin_`, `duenioDe_`, `rolDe_`, `verificarCuenta_`, `cuentaSinPerfil_`, `verificarAdmin_`, `verificarDuenio_`, `emailDeToken_`, `IG_PEDIDO_`, `FIN_TOKEN_GOOGLE_`, `tokenInfo_`, `cuentaGoogle_`, `tokenInfoGoogle_` |
| `Sesiones.js` | `SES_DIAS`, `SES_PREF`, `hashLlave_`, `esLlave_`, `sidDe_`, `sesionesLeer_`, `sesionesGuardar_`, `vencida_`, `conLockSes_`, `crearSesion_`, `cuentaDeLlave_`, `cerrarSesion_`, `sesionesLista_`, `cerrarSesionDe_` |
| `Store.js` | `CACHE_TTL`, `FRESCO_`, `genDe_`, `cacheGet_`, `cachePut_`, `cacheDel_`, `ck_`, `precargar_`, `juntar_`, `escribirJuntos_`, `calentarCache`, `activarCalentar_`, `datos_`, `subcarpeta_`, `leerJson_`, `escribirJson_`, `cancionero_`, `planilla_`, `norm_`, `col_`, `DIAS_`, `nombreDeFecha_`, `isoDe_`, `tabla_`, `idPorTitulo_`, `registro_`, `personas_`, `REU_HEAD`, `hojaReuniones_`, `filaAReunion_`, `reunionesTodas_`, `conPrivadas_`, `publica_`, `reuniones_`, `conLock_`, `respaldar_`, `agregarPersonas_`, `guardarReunion_`, `registrarUso_`, `anotarPasadas_`, `anotarPasadas0_`, `LIM_ACORDES_`, `nuevoPid_`, `TIPOS_LINEA_`, `limpiarLineas_`, `renglonesDin_`, `limpiarItem_`, `partesPorPid_`, `editarAcordes_`, `elegirVariante_`, `itemsPlanos_`, `CAMPOS_DATOS_`, `datosCanciones_`, `conDatos_`, `cancioneroConDatos_`, `NOV_DIAS_`, `novedadesLista_`, `novedades_`, `anotarNovedad_`, `filasCanciones_`, `PLANILLA_TTL_`, `TONO_ORIG_`, `CLAVES_PLANILLA_`, `revisarPlanilla_`, `datosPlanilla_`, `linkYoutubePlaylist_`, `limpiarPlaylist_`, `textoDePlaylist_`, `playlistDeTexto_`, `linkSpotify_`, `linkYoutube_`, `conPlanilla_`, `editarDatos_`, `propioPendiente_`, `notasPrivadas_`, `misNotas_` |
| `Tonos.js` | `NOTA_PC_`, `NOMBRE_MAY_`, `NOMBRE_MEN_`, `TONO_RE_`, `tonoPc_`, `tonoMas_`, `intervalo_`, `secuenciaTitulo_`, `sinRepetidos_`, `bloques_`, `baseLabel_`, `repLabel_`, `arrBase_`, `nombreParte_`, `distancia_`, `partesNombre_`, `mismoNombre_`, `firmaArr_`, `alWord_`, `arrAlDia_`, `itemAlDia_`, `ACORDE_RE_`, `textoAcordes_`, `sinGrupos_`, `acordesDe_`, `puntaje_`, `PISTA_RE_`, `EN_TONO_RE_`, `TRANS_RE_`, `analizarTonos_`, `completarTonos_`, `aplicarCorreccion_`, `tonosTocados_` |
| `TonosCuenta.js` | `TONOS_MAX_`, `misTonos_`, `guardarTonos_` |
| `Word.js` | `DOCX_CT_`, `DOCX_RELS_`, `docxDe_`, `tonoWord_`, `INSTR_RE_`, `textoParaWord_`, `wordDeCarga_` |
