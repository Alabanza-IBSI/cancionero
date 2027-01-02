# Retomar (01-01-2027)

## Estado
- **App:** alpha v355 y beta v369 (la beta tiene de más la barra de abajo con el teclado y la canción borrada en una reunión; cada una con su contador), en dos direcciones desde el 28-12. **Alpha** (la de la banda, se ve "v1.0.0"): https://alabanza-ibsi.github.io/cancionero/, rama `main`, motor ESTABLE @6, planilla real. **Beta** ("Versión beta", v369): https://alabanza-ibsi-beta.github.io/cancionero-beta/, repo `alabanza-ibsi-beta/cancionero-beta` (desde el 30-12; en la dirección vieja, repo `Alabanza-IBSI/cancionero-beta`, está solo el aviso de `mudanza-beta/`), motor de PRUEBA @224, planilla de PRUEBA y su propia copia de los Word.
- **Motores:** PRUEBA @224 y su HEAD son iguales a `motor/`; ESTABLE @6 y su HEAD, también. Tres activadores en cada uno, sin errores; en ESTABLE los tres corren en la versión publicada. PRUEBA no deja guardar a las apps anteriores a la v345.
- **Conversor:** `CONV_V` 26 y `LECTOR_V` 2 en los dos.
- **Pruebas:** 129 (`pruebas/`); la suite completa se corrió el 01-01-2027 con la beta v369: 129 de 129. Antes, con la beta v368: 126 de 127; `pantalla-libre` (los controles duran 3 s y se iban antes de tocarlos, con la máquina cargada) se arregló en la prueba y pasó. Con la beta v367: 127 de 127. Antes, con la alpha v355: 125 bien; `autoplay` (medía el procesador una sola vez, con otras pruebas al lado) se arregló en la prueba y pasó. Antes, la suite completa se corrió el 01-01-2027 con la beta v366: 125 bien; `version-anterior` encontró que una lectura no podía crear el secreto del motor con el freno de versiones puesto: se arregló (`secreto_`) y pasó, y se repitieron las del motor y las de la app que lo usan. Antes, la suite completa se corrió el 01-01-2027 con la beta v365: 124 bien; `banda-foto` (su motor simulado no cargaba `Tonos.js`) se arregló en la prueba y pasó. Antes, la suite completa se corrió el 01-01-2027 con la beta v364: 123 bien; `vinculos` (su motor simulado no cargaba `Vista.js`) y `autoplay` (cortaba la medida antes de tiempo) se arreglaron en la prueba y pasaron. Con la alpha v354: 124 de 124. El 31-12, con la beta v359: 119 bien; `revaviso` y `borradores` (su motor simulado no tenía la función nueva) y `choque-app` (medía la ventana durante su animación) se arreglaron en la prueba y pasaron solas. En `pase-estable` son 108: la completa, el 28-12 con la bienvenida; fallaron 2 (`alpha-beta`, que no cerraba la tarjeta, y `usuarios-app`, que medía con otras al lado), arregladas y corridas de nuevo con las relacionadas, todas bien. Las que fallaban de a ratos tienen causa y arreglo desde la v364 (PENDIENTES §6).
- **Versiones del motor:** hay 39 de 200; en uso 2, 4 y 224. La regla está en `CLAUDE.md`.
- **Ramas:** las que estaban enteras en `main` se borraron el 01-01-2027 (SPEC §0).
- **En `desarrollo`, nada a medias en el código.** Lo único sin commit es `.claude/launch.json`: no es de esta tarea, no se sube.

## Lo próximo
**El pase a estable se hizo el 28-12-2026 a la noche.** Quedó sin confirmar la revisión de Activadores y Ejecuciones de los dos proyectos (era hasta el 30-12 a la noche). `main`, ESTABLE, la planilla real e IBSI son lo que usa la banda: no se tocan sin pedido explícito del Dueño en ese mismo mensaje. Lo que falta: PENDIENTES.

**Esperando al Dueño:**
- Decir cuándo pasa a la alpha el arreglo de la canción borrada (beta v369): con eso abre "Alabaré al Señor" en la reunión real del 13-12-2026. El manual queda para después.
- Probar en un Android la barra de abajo con el teclado (beta v367).
- Mirar la alpha v355 en su celular.
- Mudanza de la beta: hecha y probada en su celular; falta que reinstalen las otras cuentas (al final, abrir la alpha y volver a activar las notificaciones si quedaron apagadas).
- Probar en dos celulares los choques y los rechazos de la v353.
- Los renglones que no entran a 375 px los revisa él en los Word: `referencia/renglones-375.md`.

## Cómo arrancar
1. Leer `CLAUDE.md` (reglas) y `referencia/SPEC.md` §0, las primeras entradas (del 28 al 31-12: v359 a v340), las de v339, v338, v337, v336, v335, v334, v333 y v332 y "Lo vigente de v326 a v331"; después "Lo vigente de v313 a v325" y, más abajo, "Lo vigente de v281 a v312".
2. Lo que falta, en el orden que puso el Dueño: `PENDIENTES.md`, primero §8. Cómo está hecho cada cosa: `docs/manual/` (capítulo 4, la app; 5, el motor; 9, despliegue; 12, pase a estable).
3. `git status` y `git log -3`: confirmar que se sigue desde lo de arriba.
4. Ver la app en local: `npx --yes serve -l 5173 .` y abrir `http://localhost:5173/?demo=1` (datos simulados). Sin `?demo=1` usa los datos de PRUEBA.
5. Esperar el pedido del Dueño: no empezar nada de PENDIENTES por cuenta propia.

## Qué se hizo de v281 a v312
Invitaciones y primer ingreso (v281–v284, v289, v304, v305, v311) · banda, foto e historial (v285, v286, v290, v291) · avisos y confirmaciones (v287, v288) · notificaciones (v290, v292, v293) · Editar en apartados y dos niveles de Guardar (v294, v305) · Usuarios y eliminar cuentas (v295, v300) · textos y fechas (v296–v299, v301, v312) · velocidad del motor (v302, v303) · calendario, ensayo y ruedas (v306–v309) · Vincular y fondo quieto (v310) · pruebas en paralelo (v309). El porqué de cada una está en SPEC §0.

## Qué se hizo de v313 a v339
Confirmación al cerrar sesión (v313) · desplazamiento automático más lento (v314) y siempre a su velocidad (v324) · borradores, "Seguir editando" y freno de Actualizar (v315–v318) · "Tono Original" en la reunión (v319) · un solo PDF para todos los aparatos, según el modo (v320–v322) · transportar igual en pantalla y en el PDF (v323) · detalle de Usuarios al instante (v325) · el tono personal sigue a la cuenta (v326) · avisos de ensayo cada 5 minutos (v327) · títulos de parte tal cual están escritos, con sus equivalencias (v328–v331) · el Dueño edita el perfil de otra cuenta, y lo que hace un Administrador les llega al Dueño y a los demás Administradores, aparte (v332, v333) · impresión con letra grande, acordes al lado del título y "[Coro] x2" (v334) · guardar una canción más rápido y todo o nada, con medición permanente (v335) · historial por versión, aviso de aprobada, banda en un renglón y cartel "Nueva" por 48 h (v336) · Pantalla libre, pie más chico y partes sin letra con su título en Cantante, y Voces e Instrumentos también en las reuniones registradas (v337) · un renglón con letra nunca se borra del PDF en Cantante (v338) · "(Sube a F)" con texto en Cantante, en pantalla y PDF, y el pie de Pantalla libre siempre abajo (v339). Sin versión: el rescate de una edición de Autoridad, el diagnóstico de un aviso de ensayo que llegó tarde y los títulos corregidos en 5 Words (4 desde Corregir y El nombre de Jesús, que corrigió el Dueño). Falta que el Dueño confirme los acordes de Autoridad (PENDIENTES §2). El porqué de cada una está en SPEC §0.

## Qué se hizo de v340 a v355
Pantalla libre (v340–v342) · aprobar directo (v343) · aviso de sugerencia aceptada (v344) · pase a estable: alpha y beta separadas (v345, 28-12) · arreglos en la alpha (v348) · versiones chicas y grandes, cartel nuevo y guardar con la versión anterior (v349, v350; en la alpha, v351) · un contador por app (beta v351) y título con acordes en el mismo renglón (beta v352), las dos en la alpha v352 · choques al guardar y avisos de rechazo (beta v353) · mudanza de la beta (30-12) · los renglones de solo acordes bajan cortando en el "|" (beta v354) y solo ahí, nunca en un guion (beta v355). El porqué de cada una está en SPEC §0.

## Reglas de trabajo
Están en `CLAUDE.md` y mandan sobre cualquier otro documento. Las que más se olvidan:
- No cambiar, sacar ni simplificar nada que no se pidió. Si un cambio obliga a tocar otra cosa, contradice una decisión anterior o hay más de una forma de hacerlo: frenar y preguntar antes de programar. Al terminar, listar todo lo que cambió visualmente.
- Todo comando con tope de 5 minutos. Las tareas no tienen tope de tiempo: si una se traba, se frena y se avisa.
- Las pruebas nunca crean ni borran Word: PRUEBA usa la carpeta real de IBSI.
- Mientras se trabaja, solo las pruebas de lo tocado; la suite completa, una vez y al final (`timeout -k 10 300 node pruebas/correr.mjs`, repetir hasta `FIN`).
- Una prueba que falla a veces no se da por buena.
- Diagnosticar con datos frescos del motor (`a=todo&fresco=1`), nunca con copias viejas.
- Publicar la beta: push a `origin desarrollo` y a `cancionero-beta` `desarrollo:main` (`CLAUDE.md`); en ese repo Actions está desactivado a propósito: se comprueba mirando el `sw.js` publicado. Nunca `desarrollo:main` en `origin`: eso es la alpha.
- Subir `VERSION` en cada publicación; `CONV_V` si cambia el conversor; `versionMotor.prueba` al desplegar el motor.
- Nada de datos reales en el repo. IGLESIAS y FCM_SA, nunca.
