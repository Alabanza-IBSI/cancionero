# 12. Pasar a estable con IBSI

[← Índice](README.md) · [Siguiente: Problemas conocidos →](13-problemas-y-diagnostico.md)

**Solo cuando el Dueño lo diga**, después de la devolución de la banda (PENDIENTES.md, "Más adelante" y §5; SPEC §0.1). Todo lo de esta lista toca datos reales de IBSI: cada paso con aprobación. Esta checklist junta lo que dicen PENDIENTES.md, SPEC y el código; no se ensayó nunca de punta a punta.

## Antes

- [ ] el Dueño aprobó pasar a estable (por escrito, con fecha en SPEC §0).
- [ ] En PRUEBA, todos los tests pasan (capítulo 11) y lo de "Probar en el celular" de PENDIENTES.md está confirmado (o el Dueño decide que no frena).
- [ ] Decidir cómo queda la planilla real: **copiar la pestaña Canciones de PRUEBA** (ya alimentada por la app, con links y datos) a la planilla de IBSI, o apuntar IBSI a esa planilla (PENDIENTES.md "Míos en el Drive"; SPEC §0, 03-12). No cargar dos veces.
- [ ] Revisar que la planilla de IBSI tenga las pestañas Canciones, Registro y Personas con encabezados que el motor reconozca (capítulo 7.1). Reuniones y Cuentas las crea el motor.
- [ ] Hacer una copia manual de la planilla de IBSI (además del respaldo automático del motor).

## Motor estable

- [ ] En el código que va al despliegue estable: `SOLO_PRUEBA = false` en `motor/Config.js` (PENDIENTES.md §1, "Candado del motor"). **Nunca** desplegar ese cambio en el despliegue "prueba".
- [ ] Registrar IBSI: correr `registrarIBSI()` desde el editor (crea `Datos/` en la carpeta de IBSI y la registra con la cuenta dueña como admin, `prueba: false`; el email del ministerio se suma como Administrador desde la app). Después `nombrarDuenio('<rootId de IBSI>', '<email del Dueño>')`.
- [ ] Compartir la carpeta raíz de IBSI con la cuenta dueña del motor **como editor** (si no lo está).
- [ ] Cargar `FCM_SA` (si el estable usa el mismo proyecto de Apps Script, la propiedad ya está; PENDIENTES.md: "Al pasar a estable: `FCM_SA` en el motor estable").
- [ ] `clasp create-version "v1.x"` y `clasp create-deployment -i <ID estable> -V <versión>` (capítulo 9.4). La app de `desarrollo` necesita el motor **@93 o más nuevo** (PENDIENTES.md: a=cuenta @90, a=todo @91, banda @92, grupos de notas @93, conversor 19 @94, avisos @95, agrupado @96, banda en planilla @97, playlist @98, Actualizar rápido @99; y lo posterior: mismo Word @101, orden propio @103, notas privadas @104).
- [ ] Importar los Word de IBSI desde la app (Ajustes → Importar, con la cuenta Dueño/Admin) hasta que termine. Revisar `Datos/import-log.json` (fallidas y dudas).
- [ ] Correr `activarRegistroDiario` (el activador recorre todas las iglesias registradas; si ya existe, no se duplica).
- [ ] Activador de los avisos del ensayo, `avisosEnsayo` cada 15 min (v307): se instala solo al guardar un ensayo. Mirar en Activadores que esté y que corra un código con `SOLO_PRUEBA = false`; si no, saltea IBSI.
- [ ] Activador de la caché, `calentarCache` cada 4 h (v302): se instala solo al tocar Actualizar. Mirar en Activadores que esté y que corra un código con `SOLO_PRUEBA = false` y el mismo `CACHE_V_`; si no, saltea IBSI.

## App estable

- [ ] Pasar el código de `desarrollo` a `main` (merge) con aprobación.
- [ ] En `js/config.js` de `main`: `entorno: 'estable'`, `iglesia` = rootId de IBSI (o usar `?c=`), `versionMotor.estable` = el `@N` desplegado.
- [ ] Subir `VERSION` en `sw.js`.
- [ ] Decidir de qué rama publica GitHub Pages el link de IBSI [SIN VERIFICAR: hoy Pages publica `desarrollo`; SPEC §3 preveía otra ruta para la estable y no está armada].
- [ ] Orígenes OAuth: si el link cambia, agregarlo al ID de cliente (capítulo 10.2).

## Datos que la planilla de IBSI va a necesitar

- [ ] Columna **"banda (JSON)"** (11.ª) y **"playlist"** (12.ª) en la pestaña Reuniones: el motor las agrega solo al guardar la primera reunión (PENDIENTES.md).
- [ ] Pestaña **Cuentas**: la crea el motor al primer ingreso.
- [ ] Desplegable B1 "Ver tonos de:" desde `Personas!A2:A` (PENDIENTES.md §5, pendiente).

## Después

- [ ] Borrar las reuniones duplicadas de PRUEBA (tarea del Dueño).
- [ ] Reemplazar el Word de "Cara a cara" (formato viejo) editando el archivo en el lugar (PENDIENTES.md, "Míos en el Drive").
- [ ] Arreglos chicos de los Word (`referencia/correcciones-word.md`) y reimportar.
- [ ] Probar en el celular con cuentas reales: entrar, cerrar la app, reiniciar y seguir adentro; notificaciones en Android e iPhone.
- [ ] Anotar todo en SPEC §0 con fecha y actualizar PENDIENTES.md y este manual.

## Cosas que no hay que olvidar

- El corte del token de Google directo es el **25-12-2026** (ya programado en el motor; no hace falta desplegar ese día). Después, borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`).
- "Al pasar a estable: subir también el motor estable" (PENDIENTES.md): una app nueva con un motor viejo pierde Mi perfil y Sesiones abiertas.
