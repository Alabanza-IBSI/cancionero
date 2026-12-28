# Retomar (28-12-2026)

## Estado
- **App:** v339 (`sw.js` VERSION `v339.1-2026-12-28`), rama `desarrollo`. Publicada en https://alabanza-ibsi.github.io/cancionero/
- **Motor de PRUEBA:** @211 (el del pase). El HEAD es el motor de `pase-estable` más `pase/Prueba.js`, temporal. Activadores revisados: `calentarCache` y `avisosEnsayo` en la 211, `anotarReunionesPasadas` en HEAD. **Proyecto ESTABLE nuevo:** @1 (el del pase), frenado y sin publicar; el despliegue "estable" @2 de PRUEBA es el viejo, sin tocar. Nada en `main` ni en IBSI.
- **Conversor:** `CONV_V` 20.
- **Pruebas:** 102 (`pruebas/`). La suite completa se corrió el 28-12 con v339: 102 de 102. En `pase-estable` son 105 (`freno-app` es posterior a la completa): con la del pase, 28-12, 103 bien en la completa y `banda-juntar`, que no conocía el freno, arreglada y corrida sola. Las que fallaron antes alguna vez sin causa confirmada (`posicion-412-claro`, `ensayo`, `usuarios-app`, `fechas`) siguen anotadas en PENDIENTES.
- **Versiones del motor:** hay 25 de 200 (1 a 4 y 190 a 210); en uso 2, 4 y 210. La regla está en `CLAUDE.md`.
- **Rama local `pase-estable`:** la versión del pase, el paso 2 del pase a estable. Sin publicar, sin subir a GitHub y sin desplegar el motor. No se publica en …/cancionero/ hasta el día del pase.
- **En `desarrollo`, nada a medias en el código.** Lo único sin commit es `.claude/launch.json`: no es de esta tarea, no se sube.

## Lo próximo
**El pase a estable, paso 9:** el ensayo completo salió bien (28-12); el pase es el martes 29-12 a las 20:00. La copia es "Cancionero ENSAYO DEL PASE" (Drive de la cuenta del motor). ESTABLE tiene el código, los permisos y `FCM_SA`; está frenado y sin desplegar. Nada de estable, planilla real, IBSI, `main` ni Pages sin su pedido explícito en ese mismo mensaje. Pasos: `docs/manual/12-pasar-a-estable.md`; lo que falta: PENDIENTES §8; herramientas: `pase/README.md`.

## Cómo arrancar
1. Leer `CLAUDE.md` (reglas) y `referencia/SPEC.md` §0, las primeras entradas, las de v339, v338, v337, v336, v335, v334, v333 y v332 y "Lo vigente de v326 a v331"; después "Lo vigente de v313 a v325" y, más abajo, "Lo vigente de v281 a v312".
2. Lo que falta, en el orden que puso el Dueño: `PENDIENTES.md`, §2 a §4 primero. Cómo está hecho cada cosa: `docs/manual/` (capítulo 4, la app; 5, el motor; 9, despliegue; 12, pase a estable).
3. `git status` y `git log -3`: confirmar que se sigue desde lo de arriba.
4. Ver la app en local: `npx --yes serve -l 5173 .` y abrir `http://localhost:5173/?demo=1` (datos simulados). Sin `?demo=1` usa los datos de PRUEBA.
5. Esperar el pedido del Dueño: no empezar nada de PENDIENTES por cuenta propia.

## Qué se hizo de v281 a v312
Invitaciones y primer ingreso (v281–v284, v289, v304, v305, v311) · banda, foto e historial (v285, v286, v290, v291) · avisos y confirmaciones (v287, v288) · notificaciones (v290, v292, v293) · Editar en apartados y dos niveles de Guardar (v294, v305) · Usuarios y eliminar cuentas (v295, v300) · textos y fechas (v296–v299, v301, v312) · velocidad del motor (v302, v303) · calendario, ensayo y ruedas (v306–v309) · Vincular y fondo quieto (v310) · pruebas en paralelo (v309). El porqué de cada una está en SPEC §0.

## Qué se hizo de v313 a v339
Confirmación al cerrar sesión (v313) · desplazamiento automático más lento (v314) y siempre a su velocidad (v324) · borradores, "Seguir editando" y freno de Actualizar (v315–v318) · "Tono Original" en la reunión (v319) · un solo PDF para todos los aparatos, según el modo (v320–v322) · transportar igual en pantalla y en el PDF (v323) · detalle de Usuarios al instante (v325) · el tono personal sigue a la cuenta (v326) · avisos de ensayo cada 5 minutos (v327) · títulos de parte tal cual están escritos, con sus equivalencias (v328–v331) · el Dueño edita el perfil de otra cuenta, y lo que hace un Administrador les llega al Dueño y a los demás Administradores, aparte (v332, v333) · impresión con letra grande, acordes al lado del título y "[Coro] x2" (v334) · guardar una canción más rápido y todo o nada, con medición permanente (v335) · historial por versión, aviso de aprobada, banda en un renglón y cartel "Nueva" por 48 h (v336) · Pantalla libre, pie más chico y partes sin letra con su título en Cantante, y Voces e Instrumentos también en las reuniones registradas (v337) · un renglón con letra nunca se borra del PDF en Cantante (v338) · "(Sube a F)" con texto en Cantante, en pantalla y PDF, y el pie de Pantalla libre siempre abajo (v339). Sin versión: el rescate de una edición de Autoridad, el diagnóstico de un aviso de ensayo que llegó tarde y los títulos corregidos en 5 Words (4 desde Corregir y El nombre de Jesús, que corrigió el Dueño). Falta que el Dueño confirme los acordes de Autoridad (PENDIENTES §2). El porqué de cada una está en SPEC §0.

## Reglas de trabajo
Están en `CLAUDE.md` y mandan sobre cualquier otro documento. Las que más se olvidan:
- No cambiar, sacar ni simplificar nada que no se pidió. Si un cambio obliga a tocar otra cosa, contradice una decisión anterior o hay más de una forma de hacerlo: frenar y preguntar antes de programar. Al terminar, listar todo lo que cambió visualmente.
- Todo comando con tope de 5 minutos. Las tareas no tienen tope de tiempo: si una se traba, se frena y se avisa.
- Las pruebas nunca crean ni borran Word: PRUEBA usa la carpeta real de IBSI.
- Mientras se trabaja, solo las pruebas de lo tocado; la suite completa, una vez y al final (`timeout -k 10 300 node pruebas/correr.mjs`, repetir hasta `FIN`).
- Una prueba que falla a veces no se da por buena.
- Diagnosticar con datos frescos del motor (`a=todo&fresco=1`), nunca con copias viejas.
- Subir `VERSION` en cada publicación; `CONV_V` si cambia el conversor; `versionMotor.prueba` al desplegar el motor.
- Nada de datos reales en el repo. IGLESIAS y FCM_SA, nunca. `stash@{0}` no se aplica ni se borra sin aviso.
