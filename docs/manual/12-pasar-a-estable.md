# 12. Pasar a estable con IBSI

[← Índice](README.md) · [Siguiente: Problemas conocidos →](13-problemas-y-diagnostico.md)

Decidido por el Dueño el 28-12-2026 (SPEC §0). Todo lo que toca estable, la planilla real, `main` o Pages va con su OK en cada paso. La mecánica está probada con datos inventados (`pase.test.cjs`); el ensayo con datos reales es el paso 8.

## Cómo queda

| | Alpha (oficial) | Beta |
|---|---|---|
| Dirección | …/cancionero/ (repo actual, rama `main`) | https://alabanza-ibsi-beta.github.io/cancionero-beta/ (otra organización, desde el 30-12-2026) |
| Motor | Proyecto ESTABLE, nuevo | Proyecto de PRUEBA |
| Datos | Planilla real y Word reales | Planilla de PRUEBA y copia de los Word |
| Se muestra | "v1.0.0", nada arriba del título | vNNN, "Versión beta", ícono naranja |

- **Un solo código.** La app elige por la dirección (`js/config.js`); el motor, por el proyecto en que corre (`HASH_ESTABLE_`, `motor/Config.js`). Un merge no los cruza.
- **Lo guardado en el celular:** las dos comparten dominio. La beta usa el prefijo `beta:` en localStorage y `beta-` en sus cachés.
- **Notificaciones:** la beta necesita su propia app web de Firebase; con la misma, cada una anula las de la otra.
- **Versión visible:** `CONFIG.visibles`. Lo que se sube a la alpha sube solo su `VERSION` (la segunda de `sw.js`; la beta lleva su propio contador) y agrega su línea (`vNNN: '…'`, con el número interno de la alpha y el número visible que diga el Dueño). Si es grande, además `GRANDES.alpha` (`sw.js`) y la nota en `CONFIG.notas`.
- **Número de la versión del pase:** no se reserva. `pase/numero.mjs` toma el siguiente al último publicado y lo pone en `sw.js`, `js/config.js` y `motor/Config.js`; después hay que desplegar el motor de PRUEBA.
- **Freno:** propiedad `pase` del proyecto. `freno`: nadie guarda. `beta`: no guardan las apps de antes de la versión del pase (`PASE_MIN_V_`; no sube sin el OK del Dueño, lo cuida `pruebas/version-anterior.test.mjs`).

## Pasos

- [x] 1 y 2. Decisiones y código, con pruebas.
- [x] 3. **El Dueño aprobó el ícono y lo visible** (28-12).
- [x] 4. Repo de la beta, app web de Firebase y proyecto ESTABLE.
- [x] 5. El Dueño carga `FCM_SA` y autoriza los permisos.
- [x] 6. Limpiar el Registro de PRUEBA (`verLimpieza`, `limpiarRegistro`) e `informe` (solo lee).
- [x] 7. **El Dueño decidió los choques** (28-12): `DECIDIDO_`, en `pase/Migrar.js`, sin nombres de personas.
- [x] 8. Ensayo completo en una copia (28-12): llegó todo. `migrar` 1 min 12 s, `verificar` 54 s.
- [x] 9. **Fecha:** adelantado por el Dueño al 28-12, a la noche.
- [x] 10. Avisar a la banda.
- [x] 11. Frenar, migrar y verificar. Respaldo de la planilla real en `Datos/Respaldos`.
- [x] 12. **El Dueño confirma `abrir`.** Desde acá no se vuelve atrás sin perder lo nuevo.
- [x] 13. Pages a `main`.
- [x] 14. PRUEBA a la copia de los Word, limpieza y beta abierta.
- [ ] 15. Mirar Activadores y Ejecuciones de los dos proyectos por 48 h.

Funciones, orden exacto y vuelta atrás: [pase/README.md](../../pase/README.md).

## Activadores

En cada proyecto tienen que quedar tres fijos, una sola vez cada uno:

| Activador | Cada cuánto | Cómo se instala | Si falta |
|---|---|---|---|
| `calentarCache` (v302) | 4 h | Solo, al tocar Actualizar en Ajustes o con la caché vacía (`activarCalentar_`, `motor/Store.js`). Anota la versión de la caché en la propiedad `calentar` y no se vuelve a instalar mientras coincida | El primero que abre la app después de 6 h sin uso espera unos 10 s |
| `avisosEnsayo` (v307) | 5 min (v327) | Solo, al guardar un ensayo (`activarEnsayos_`, `motor/Push.js`). Anota la frecuencia en la propiedad `ensayo-cada` y no se vuelve a instalar mientras haya uno solo y coincida | No sale ningún aviso de ensayo |
| `anotarReunionesPasadas` | Todos los días, 3 a 4 h | A mano, una vez: correr `activarRegistroDiario` desde el editor (repetirlo no duplica) | Las reuniones pasadas se anotan recién al abrir la app |

`avisosPendientes` y `pdfsPendientes` son de un solo uso: el motor los pone y los saca.

Los activadores y las propiedades son del proyecto: con dos proyectos no se pisan. Las cuotas de Google son **de la cuenta**: los dos motores suman (90 min por día de activadores).

## Datos que la planilla de IBSI va a necesitar

- [ ] Columnas 11 a 14 de la pestaña Reuniones: **"banda (JSON)"**, **"playlist"**, **"banda registrada (JSON)"** y **"ensayo (JSON)"**. El motor las agrega solo al guardar la primera reunión (capítulo 7).
- [ ] Pestaña **Cuentas**: la crea el motor al primer ingreso.
- [ ] Desplegable B1 "Ver tonos de:" desde `Personas!A2:A` (PENDIENTES.md §9, pendiente).

## Después

- [ ] Reemplazar el Word de "Cara a cara" (formato viejo) editando el archivo en el lugar (PENDIENTES.md §7).
- [ ] Arreglos chicos de los Word (`referencia/correcciones-word.md`) y reimportar.
- [ ] Probar en el celular con cuentas reales: entrar, cerrar la app, reiniciar y seguir adentro; notificaciones en Android e iPhone.
- [ ] Sacar `pase/` del repo cuando ya no haga falta.
- [ ] Anotar todo en SPEC §0 con fecha y actualizar PENDIENTES.md y este manual.

## Cosas que no hay que olvidar

- El corte del token de Google directo fue el **25-12-2026**: solo vale la llave del motor. Falta borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`), después del pase (el Dueño, 28-12).
- Subir motor y app juntos: una app nueva con un motor viejo pierde Mi perfil y Sesiones abiertas.
