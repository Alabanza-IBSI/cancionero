# 12. Pasar a estable con IBSI

[← Índice](README.md) · [Siguiente: Problemas conocidos →](13-problemas-y-diagnostico.md)

**Solo cuando el Dueño lo diga**, después de la devolución de la banda (PENDIENTES.md §8; SPEC §0.1). Todo lo de esta lista toca datos reales de IBSI: cada paso con aprobación. Esta checklist junta lo que dicen PENDIENTES.md, SPEC y el código; no se ensayó nunca de punta a punta.

## Antes

- [ ] el Dueño aprobó pasar a estable (por escrito, con fecha en SPEC §0).
- [ ] En PRUEBA, todos los tests pasan (capítulo 11) y lo de PENDIENTES.md §3 ("Probar en el celular") está confirmado (o el Dueño decide que no frena).
- [ ] Decidir cómo queda la planilla real: **copiar la pestaña Canciones de PRUEBA** (ya alimentada por la app, con links y datos) a la planilla de IBSI, o apuntar IBSI a esa planilla (PENDIENTES.md §8; SPEC §0, 03-12). No cargar dos veces.
- [ ] Decidir si la app escribe en la planilla de IBSI. **Hoy no lo haría:** agregar la fila al aprobar una canción y guardar ahí los datos corregidos corre solo si la iglesia es de prueba (`ig.prueba` en `motor/Cargas.js`, `Planilla.js` y `Store.js`), y IBSI se registra con `prueba: false`. Si se quiere, es un cambio de código que hay que probar antes.
- [ ] Decidir si el motor estable va en **el mismo proyecto de Apps Script o en uno aparte** (ver "Activadores", abajo).
- [ ] Revisar que la planilla de IBSI tenga las pestañas Canciones, Registro y Personas con encabezados que el motor reconozca (capítulo 7.1). Reuniones y Cuentas las crea el motor.
- [ ] Hacer una copia manual de la planilla de IBSI (además del respaldo automático del motor).

## Motor estable

- [ ] En el código que va al despliegue estable: `SOLO_PRUEBA = false` en `motor/Config.js`. **Nunca** desplegar ese cambio en el despliegue "prueba".
- [ ] Registrar IBSI: correr `registrarIBSI()` desde el editor (crea `Datos/` en la carpeta de IBSI y la registra con la cuenta dueña como admin, `prueba: false`; el email del ministerio se suma como Administrador desde la app). Después `nombrarDuenio('<rootId de IBSI>', '<email del Dueño>')`.
- [ ] Compartir la carpeta raíz de IBSI con la cuenta dueña del motor **como editor** (si no lo está).
- [ ] Cargar `FCM_SA` (si el estable usa el mismo proyecto de Apps Script, la propiedad ya está). Lo hace el Dueño.
- [ ] `clasp create-version "v1.x"` y `clasp create-deployment -i <ID estable> -V <versión>` (capítulo 9.4). La app v312 necesita el código del motor **@195** o más nuevo: desplegar en estable el mismo código que PRUEBA, con `SOLO_PRUEBA = false`. Motor y app se pasan **juntos**.
- [ ] Importar los Word de IBSI desde la app (Ajustes → Importar, con la cuenta Dueño/Admin) hasta que termine. Revisar `Datos/import-log.json` (fallidas y dudas).

## Activadores

Tienen que quedar tres fijos, cada uno **una sola vez** y corriendo el código estable (`SOLO_PRUEBA = false`). Con el código de PRUEBA, `iglesia_` rechaza a IBSI y el activador la saltea sin que nadie se entere.

| Activador | Cada cuánto | Cómo se instala | Si falta |
|---|---|---|---|
| `calentarCache` (v302) | 4 h | Solo, al tocar Actualizar en Ajustes o con la caché vacía (`activarCalentar_`, `motor/Store.js`). Anota la versión de la caché en la propiedad `calentar` y no se vuelve a instalar mientras coincida | El primero que abre la app después de 6 h sin uso espera unos 10 s |
| `avisosEnsayo` (v307) | 5 min (v327) | Solo, al guardar un ensayo (`activarEnsayos_`, `motor/Push.js`). Anota la frecuencia en la propiedad `ensayo-cada` y no se vuelve a instalar mientras haya uno solo y coincida | No sale ningún aviso de ensayo |
| `anotarReunionesPasadas` | Todos los días, 3 a 4 h | A mano, una vez: correr `activarRegistroDiario` desde el editor (repetirlo no duplica) | Las reuniones pasadas se anotan recién al abrir la app |

`avisosPendientes` y `pdfsPendientes` son de un solo uso: el motor los pone y los saca.

**Si estable y PRUEBA comparten el proyecto de Apps Script, se pisan.** Los activadores y las propiedades son del proyecto, no del despliegue:

- Si PRUEBA ya instaló los suyos, el estable **no** instala otros: `calentar` ya coincide y `avisosEnsayo` ya existe.
- Cuando PRUEBA sube `CACHE_V_`, borra el `calentarCache` que haya, también el de estable, y pone el suyo.
- `avisosPendientes` y `pdfsPendientes` también se borran y se crean entre los dos: un aviso de IBSI puede quedar en manos del código de PRUEBA, que la saltea.

Lo más simple es un **proyecto aparte** para el estable; a cambio, hay que cargar ahí las propiedades del capítulo 5.8 (`IGLESIAS` y `FCM_SA`, solo el Dueño) y volver a dar los permisos. Si se deja uno solo, hay que revisar los activadores después de cada despliegue de PRUEBA.

- [ ] Tocar Actualizar y guardar un ensayo de prueba, para que se instalen los dos primeros.
- [ ] Correr `activarRegistroDiario`.
- [ ] En el editor → **Activadores**: están los tres, una vez cada uno, y la columna del despliegue muestra el estable. [SIN VERIFICAR con qué versión corre un activador creado por código: la documentación de Google no lo aclara. Mirarlo ahí y, si no es el estable, crearlo a mano eligiendo el despliegue.]
- [ ] En **Ejecuciones**, al rato: `calentarCache` y `avisosEnsayo` terminan bien y sin "Este motor es solo de prueba" para IBSI.

## App estable

- [ ] Pasar el código de `desarrollo` a `main` (merge) con aprobación.
- [ ] En `js/config.js` de `main`: `entorno: 'estable'`, `iglesia` = rootId de IBSI (o usar `?c=`), `versionMotor.estable` = el `@N` desplegado.
- [ ] Subir `VERSION` en `sw.js`.
- [ ] Decidir de qué rama publica GitHub Pages el link de IBSI [SIN VERIFICAR: hoy Pages publica `desarrollo`; SPEC §3 preveía otra ruta para la estable y no está armada].
- [ ] Orígenes OAuth: si el link cambia, agregarlo al ID de cliente (capítulo 10.2).

## Datos que la planilla de IBSI va a necesitar

- [ ] Columnas 11 a 14 de la pestaña Reuniones: **"banda (JSON)"**, **"playlist"**, **"banda registrada (JSON)"** y **"ensayo (JSON)"**. El motor las agrega solo al guardar la primera reunión (capítulo 7).
- [ ] Pestaña **Cuentas**: la crea el motor al primer ingreso.
- [ ] Desplegable B1 "Ver tonos de:" desde `Personas!A2:A` (PENDIENTES.md §9, pendiente).

## Después

- [ ] Borrar las reuniones duplicadas de PRUEBA (tarea del Dueño).
- [ ] Reemplazar el Word de "Cara a cara" (formato viejo) editando el archivo en el lugar (PENDIENTES.md §7).
- [ ] Arreglos chicos de los Word (`referencia/correcciones-word.md`) y reimportar.
- [ ] Probar en el celular con cuentas reales: entrar, cerrar la app, reiniciar y seguir adentro; notificaciones en Android e iPhone.
- [ ] Anotar todo en SPEC §0 con fecha y actualizar PENDIENTES.md y este manual.

## Cosas que no hay que olvidar

- El corte del token de Google directo fue el **25-12-2026**: solo vale la llave del motor. Falta borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`), mejor antes del pase.
- Subir motor y app juntos: una app nueva con un motor viejo pierde Mi perfil y Sesiones abiertas.
