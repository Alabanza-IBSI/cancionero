# Retomar (26-12-2026)

## Estado
- **App:** v325 (`sw.js` VERSION `v325-2026-12-26`), rama `desarrollo`. Publicada en https://alabanza-ibsi.github.io/cancionero/
- **Motor de PRUEBA:** @200, con el código de la rama `tono-cuenta` (`js/config.js` todavía dice @199). **Motor estable:** @2, sin tocar. Nada en `main` ni en IBSI.
- **Conversor:** `CONV_V` 20.
- **Pruebas:** 92 (`pruebas/`). La suite completa se corrió el 26-12 con v325: pasaron las 92. Las que fallaron antes alguna vez sin causa confirmada (`posicion-412-claro`, `ensayo`, `usuarios-app`) siguen anotadas en PENDIENTES.
- **El motor no se puede desplegar:** llegó al tope de Google de 200 versiones. El Dueño tiene que borrar de la 5 a la 189 (`PENDIENTES.md` §0). En uso: 2 (estable), 4 (prueba-test) y 200 (PRUEBA).
- **En pausa: tono personal en la cuenta**, en la rama `tono-cuenta` (cd90bce), sin publicar. El HEAD del motor es igual a esa rama. No desplegar ni hacer `clasp push` desde `desarrollo` (`PENDIENTES.md` §1).
- **En `desarrollo`, nada a medias en el código.** Lo único sin commit es `.claude/launch.json`: no es de esta tarea, no se sube.

## Cómo arrancar
1. Leer `CLAUDE.md` (reglas) y `referencia/SPEC.md` §0, la primera entrada, "Lo vigente de v313 a v325", y más abajo "Lo vigente de v281 a v312".
2. Lo que falta, en el orden que puso el Dueño: `PENDIENTES.md`, §0 a §4 primero. Cómo está hecho cada cosa: `docs/manual/` (capítulo 4, la app; 5, el motor; 9, despliegue; 12, pase a estable).
3. `git status` y `git log -3`: confirmar que se sigue desde lo de arriba.
4. Ver la app en local: `npx --yes serve -l 5173 .` y abrir `http://localhost:5173/?demo=1` (datos simulados). Sin `?demo=1` usa los datos de PRUEBA.
5. Esperar el pedido del Dueño: no empezar nada de PENDIENTES por cuenta propia.

## Qué se hizo de v281 a v312
Invitaciones y primer ingreso (v281–v284, v289, v304, v305, v311) · banda, foto e historial (v285, v286, v290, v291) · avisos y confirmaciones (v287, v288) · notificaciones (v290, v292, v293) · Editar en apartados y dos niveles de Guardar (v294, v305) · Usuarios y eliminar cuentas (v295, v300) · textos y fechas (v296–v299, v301, v312) · velocidad del motor (v302, v303) · calendario, ensayo y ruedas (v306–v309) · Vincular y fondo quieto (v310) · pruebas en paralelo (v309). El porqué de cada una está en SPEC §0.

## Qué se hizo de v313 a v325
Confirmación al cerrar sesión (v313) · desplazamiento automático más lento (v314) y siempre a su velocidad (v324) · borradores, "Seguir editando" y freno de Actualizar (v315–v318) · "Tono Original" en la reunión (v319) · un solo PDF para todos los aparatos, según el modo (v320–v322) · transportar igual en pantalla y en el PDF (v323) · detalle de Usuarios al instante (v325). Sin versión: el rescate de una edición de Autoridad y el diagnóstico de un aviso de ensayo que llegó tarde. El porqué de cada una está en SPEC §0.

## Reglas de trabajo
Están en `CLAUDE.md` y mandan sobre cualquier otro documento. Las que más se olvidan:
- Todo comando con tope de 5 minutos. Las tareas no tienen tope de tiempo: si una se traba, se frena y se avisa.
- Las pruebas nunca crean ni borran Word: PRUEBA usa la carpeta real de IBSI.
- Mientras se trabaja, solo las pruebas de lo tocado; la suite completa, una vez y al final (`timeout -k 10 300 node pruebas/correr.mjs`, repetir hasta `FIN`).
- Una prueba que falla a veces no se da por buena.
- Diagnosticar con datos frescos del motor (`a=todo&fresco=1`), nunca con copias viejas.
- Subir `VERSION` en cada publicación; `CONV_V` si cambia el conversor; `versionMotor.prueba` al desplegar el motor.
- Nada de datos reales en el repo. IGLESIAS y FCM_SA, nunca. `stash@{0}` no se aplica ni se borra sin aviso.
