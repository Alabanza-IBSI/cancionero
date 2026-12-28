# 7. Datos

[← Índice](README.md) · [Siguiente: Funcionalidades →](08-funcionalidades.md)

Tres lugares guardan datos: la **planilla** de la iglesia, la carpeta **`Datos/`** del Drive de la iglesia y el **teléfono** (`localStorage`). Más el registro maestro en las propiedades del motor (capítulo 5.8).

## 7.1 La planilla

El motor busca las columnas **por el nombre del encabezado** (sin tildes ni mayúsculas, `col_` con expresiones regulares), no por posición: mover o agregar columnas no rompe la lectura. Reglas: **nunca** modifica ni borra filas existentes de Registro y Personas (solo agrega al final); no toca las filas 1 y 2 de Canciones ni sus fórmulas; respalda la planilla antes de la primera escritura (`respaldar_`).

### Canciones

- **Encabezado**: la primera de las 10 primeras filas que tenga una celda "Canción" o "Título" (`hojaCanciones_`). En PRUEBA las filas 1–2 tienen el selector "Ver tonos de:" (B1) y una nota; los encabezados están en la **fila 3** (confirmado por el Dueño, 11-12-2026).
- **Columnas que lee el motor**: Canción/Título/Nombre · Intérprete/Artista/Autor · Tono original (o "Tono") · BPM · Link/Enlace (YouTube y Spotify en la misma celda, separados por espacio o renglón) · Estado · ID (opcional).
- **Columna "Abrir"** (H en PRUEBA): fórmula `=HYPERLINK("https://drive.google.com/file/d/<id>/view","Abrir")` al Word; la escribe `agregarFilaPlanilla_` en las canciones aprobadas desde la app.
- **Fórmulas**: al agregar una fila, se copian **las fórmulas de la fila de arriba** (`getFormulas` en `agregarFilaPlanilla_`). En la planilla de PRUEBA hay fórmulas en **E, F y G** (datos del Registro) y **H** ("Abrir") (confirmado por el Dueño, 11-12-2026). Las de la planilla de IBSI no se revisaron.
- **Columna Confianza**: se sacó el 05-12-2026; el BPM de la fila cuenta siempre.
- Desde el 05-12-2026 **la app alimenta la planilla** (solo iglesias de prueba): lo que guarda el Dueño o un Admin (intérprete, tono original, BPM, links) se escribe en la fila de esa canción o versión (`escribirEnPlanilla_`, `filaDe_`).
- Cómo se usa al leer (`conPlanilla_`): la fila va al Word que nombra (nombre completo sin `.docx`, o sin el tono para todos sus tonos). **Intérprete: manda la planilla.** Tono original y BPM completan lo que la app no tiene. Varias filas con el mismo nombre y distinto intérprete = varias versiones del mismo Word (`versiones`).
- Hay una copia "Canciones (respaldo 05-12)" en PRUEBA (SPEC §0).

### Registro

Columnas buscadas: Fecha · Canción (título, o id si el encabezado dice "id") · Tono (secuencia "G→Ab→A" si cambió) · Quién/Dirigió · Origen (`reunión <id>#<pid>#<canción>`, v336: la canción es la versión exacta; para las que salen de una reunión). Una fila por canción de cada reunión pasada, **una sola vez** (`registrarUso_`). La app lo recibe como `[{ f, id, t, q, o }]`.

### Personas

Columna A: un nombre por fila. Los nombres nuevos de "Dirige" y de quien dirige cada canción se agregan solos al guardar una reunión (`agregarPersonas_`).

### Reuniones (la crea el motor)

`REU_HEAD` en `motor/Store.js`, columnas en este orden:

| # | Columna | Contenido |
|---|---|---|
| 1 | `id` | `r` + base36 de la hora + 3 al azar |
| 2 | `nombre` | |
| 3 | `fecha` | AAAA-MM-DD (se escribe como texto plano para que Hojas no lo convierta) |
| 4 | `director` | |
| 5 | `clave (sal:hash)` | sal de 16 hex + `:` + SHA-256 de `sal:clave` |
| 6 | `canciones (JSON)` | ítems: canción, medley o nota (formato abajo) |
| 7 | `borrada` | fecha si se borró (borrado lógico) |
| 8 | `registrada` | "sí" si ya está en Registro |
| 9 | `actualizada` | fecha del último guardado |
| 10 | `historial admin (JSON)` | `[{ fecha, quien, que }]`, máx. 50 |
| 11 | `banda (JSON)` | `[{ n, c, e, i }]` (`e` = email, solo en el motor) |
| 12 | `playlist` | links de YouTube y/o Spotify separados por espacio |
| 13 | `banda registrada (JSON)` | `[{ n, c, i }]`: la banda tal como era al registrar (v286) |
| 14 | `ensayo (JSON)` | `{ f, h, av: [{ d, h, s } \| { hs, s }] }` (v307): día, hora y avisos (`d` días antes a las `h`, o `hs` horas antes; `s`: desde cuándo cuenta, en ms, solo en el motor) |

Las columnas 11 a 14 se agregan solas la primera vez que se guarda una reunión con un motor nuevo. **La planilla de IBSI también las va a necesitar** (PENDIENTES.md).

Ítems de `canciones` (comentarios de `Store.js` y SPEC §5):
- Canción: `{ pid, id, tono, quien, modulante?, desde?, ordenPropio?, dinFin?, arr: [Parte] }`.
- Medley: `{ pid, tipo: 'medley', nombre, tono, quien, canciones: [{ id, quien }], arr: [Parte] }`.
- Nota: `{ pid, nota }`; privada: `{ pid, nota, priv: true, de: email }`.
- Parte: `{ pid, src | nueva, cancion?, label, rep, tono?, mostrar?, lineas?, cambios?, editado?, din?, dinAntes? }`. `arr` vacío = versión base en su orden.

### Cuentas (la crea el motor)

`CUENTAS_HEAD`: `email` · `nombre` · `primera vez` · `última vez` · `canciones cargadas`. Se anota al iniciar sesión (como mucho una escritura cada 10 min por cuenta). Es **solo una lista**: los roles no salen de acá.

### Ajustes

Figura en SPEC §5 como pestaña de la planilla. El motor no la lee ni la escribe [SIN VERIFICAR qué contiene en la planilla real].

## 7.2 La carpeta `Datos/`

La crea el motor en la raíz de la iglesia (`datos_`). **No se edita a mano** salvo para arreglar algo puntual.

| Archivo | Quién lo escribe | Contenido |
|---|---|---|
| `cancionero.json` | Importar | `Song[]` de los Word: `{ id, titulo, interprete, tono, lineas, bpm, estado: 'oficial', fuente: '<nombre del Word>', tonos, modulante, … }` |
| `canciones/<id>.json` | Importar | Una canción por archivo (mismo formato) |
| `import-estado.json` | Importar | `{ archivos: { <idDrive>: { upd, v, nombre, id, enPlanilla, dudas, cambio, error? } }, canciones: { <id>: Song }, jsonIds }` |
| `import-parrafos.json` | Importar | Copia de los párrafos de cada Word `{ archivos: { <idDrive>: { upd, ps } } }` (versión `LECTOR_V`) |
| `import-log.json` | Importar | `{ fecha, conv, reescritas, ok: [{ archivo, id, enPlanilla }], fallidas, dudas }` |
| `correcciones.json` | `corregir` (admin) | Correcciones de la base por id; se reaplican en cada importación |
| `datos-canciones.json` | `editarDatos` y otros | `{ <id>: { interprete?, tonoOriginal?, bpm?, link?, spotify?, cambios: [{ campo, antes, despues, quien, fecha }], duenos?: { link: { e, n } } } }` |
| `novedades.json` | Aprobar, corregir, editar, importar | `[{ id, tipo: 'nueva'|'actualizada', f, d? }]` (d: cuándo entró al cancionero, v336) de los últimos 3 días |
| `cargas.json` | `publicar`, revisiones | `[{ id: 'n-…', estado, email, nombre, fecha, datos, original, texto, motivo?, song? }]`; estados `publicada`, `solo-letra`, `guardada`, `aprobada`, `rechazada`, `borrada` |
| `pedidos.json` | Borrar, Links, Planilla | Pedidos de borrar, de cambio de link (`tipo: 'link'`) y datos de Usuarios (`tipo: 'dato'`) |
| `sugerencias.json` | `editarCancion` (Usuario) | Cambios de letra y acordes sugeridos |
| `avisos.json` | Avisos | `[{ id, fecha, quien, que, cancion, titulo, campo, antes, despues, leido }]`, hasta 200 |
| `sesiones.json` | Sesiones | `[{ h: hash de la llave, email, nombre, creada, uso, disp }]` |
| `perfiles.json` | `guardarPerfil` | `{ <email>: { nombre, instrumentos, act } }` |
| `tonos.json` | `misTonos` (v326) | `{ <id opaco de la cuenta>: { "<reunión>\|<canción>": [medios tonos, hora del cambio, 1 si fue en un celular] } }`. Privado de cada cuenta |
| `push.json` | `push` | `{ <email>: [{ t: token FCM, d: fecha }] }`, hasta 6 por cuenta |
| `pushcola.json` | Avisos de reunión | `{ <rid>: { t, nombre, p: { <email>: [qué cambió] } } }` |
| `Respaldos/` | `respaldar_` | Copias de la planilla antes de la primera escritura |

Los nombres de campo detallados salen del código de cada archivo del motor; lo que no figura en un comentario (por ejemplo los campos exactos de un pedido) se ve leyendo la función que lo arma (`pedirBorrar_`, `pedirCambioLink_`, `datoARevisar_`).

## 7.3 Lo que se guarda en el teléfono

`localStorage` (con `prueba:` adelante en la copia de prueba):

| Clave | Contenido | Dónde |
|---|---|---|
| `cancionero:prefs` | Preferencias: cifrado (`not`), A−/A+ (`adj`, `sadj`), modo por canción (`modos`), claro/oscuro (`tema`), tema (`estilo`), nombre, ver notas, pantalla encendida | `app.js` (`savePrefs`) e `index.html` |
| `cancionero:api:<iglesia>:<pieza>` | Copia de `info`, `canciones`, `historial`, `reuniones`, `personas`; `at` = última actualización | `apidatasource.js` |
| `cancionero:v1:…` | Todo el modo demo | `datasource.js` |
| `cancionero.admin` | Sesión: llave del motor, email, nombre, rol | `app.js` (`ADM_KEY`) |
| `cancionero.cta` | Datos de la cuenta (perfil, revisiones, avisos, sesiones) para mostrar Ajustes al instante | `CTA_K` |
| `cancionero.cuentas`, `cancionero.mias`, `cancionero.v:<qué>:<email>` | Lista de cuentas, mis cargas, y lo último que mostró cada pantalla de la cuenta (revisiones, links…), para dibujarla al instante; se borran al cerrar sesión | `app.js` (`alInstante`) |
| `cancionero.carga` | Borrador de Cargar canción | `CARGA_KEY` |
| `cancionero.datosLocales` | Datos que guardé, hasta que el motor los devuelva | `DATOS_KEY` |
| `cancionero.push` | Token FCM de este celular | `PUSH_K` |
| `cancionero.vistos`, `cancionero.faltanX` | Novedades vistas; avisos de "canción quitada" cerrados | `app.js` |
| `cancionero-autor`, `cancionero-mis-datos` | Marca del dispositivo para datos sin cuenta | `app.js` |
| `cancionero-autovel` | Velocidad del desplazamiento por canción | `app.js` |
| `cancionero-libretam` | Tamaño de letra en Pantalla libre, por canción y por vista (v342) | `TAM_K` |
| `cancionero-diagrama` | Instrumento del diagrama por reunión | `DIAG_K` |

`sessionStorage`: `cancionero:ruta`, `cancionero:desdeInicio`, `cancionero:desdeRev` (navegación). Las cachés del service worker: `shell-<VERSION>`, `data-v1`, `fonts-v1`.

## 7.4 Cómo se relacionan

```
Word (Letra y Acordes) ──Importar──► Datos/cancionero.json + canciones/<id>.json
                                         │ id estable por archivo (import-estado.json)
planilla Canciones ──(al leer, 10 min)──►│
datos-canciones.json ──(al leer)────────►├──► a=canciones / a=todo ──► app
correcciones.json ──(al importar)───────►│
cargas.json (publicadas sin revisar) ───►┘
novedades.json ──► campo "nov" de cada canción

Reuniones (pestaña) ── ítems con id de canción y pid ──► a=reuniones (partes al día con la canción)
       └─ al pasar la fecha ──► Registro (una fila por canción) ──► historial, tono habitual, tono sugerido
Personas ◄── nombres de "Dirige"
IGLESIAS (propiedad) ── duenio/admins ──► rol de cada cuenta
```

- El **id de una canción** es el del Word: se conserva mientras se edite el **mismo** archivo. Subir otro archivo en su lugar, aunque tenga el mismo nombre, es otra canción y la vieja desaparece de las reuniones (PENDIENTES.md, "Reglas").
- Las canciones cargadas desde la app tienen id `n-…`; al aprobarlas, el Word nuevo conserva ese id.
