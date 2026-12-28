# Cancionero

**Nunca cambiar, sacar ni simplificar algo que no se pidió. Si un cambio pedido obliga a tocar otra cosa, o hay más de una forma razonable, FRENÁ Y PREGUNTÁ antes de programar. Al terminar, listá todo lo que cambió visualmente aunque sea mínimo.**

- Respondé siempre en español y corto: mensajes, resúmenes, preguntas y textos de cierre.
- Al empezar: leer `referencia/RETOMAR.md` y SPEC §0 (arriba de todo, "Lo vigente"). Toda decisión nueva va a SPEC §0 con fecha; lo que falta, a `PENDIENTES.md`.
- Si un cambio contradice una decisión anterior del Dueño (SPEC §0) o hay más de una forma razonable de hacerlo, NO decidir solo: frenar y preguntar, diciendo qué decisión se toca (versión y fecha) y qué opciones hay.
- Todo cambio publicado de la app sube `VERSION` en `sw.js`. Se publica en `desarrollo`, con commit y push.
- Numeración: la versión interna (`VERSION`) es un número entero que sube en cada publicación (v340, v341…), sin reservar números de antemano. El formato x.y.z es solo lo que muestra la alpha (v1.0.0). Nunca inventar otro formato sin preguntar.
- Cada cambio en el conversor de Word (motor/Convertir.js) sube `CONV_V` en motor/Importar.js; si no, al reimportar no se releen los Word.
- Para diagnosticar datos de PRUEBA: pedirlos siempre frescos al motor, sin caché (`a=todo&fresco=1`, Drive). Nunca concluir de copias locales bajadas antes; si se usa una copia, decir de qué hora es.
- TODO comando lleva tope de 5 min (`timeout -k 10 300 …`), también python, node y los que no son pruebas. Sin excepciones. Si se corta, avisar al Dueño en vez de esperar (la suite completa no cuenta: corta sola y se repite, ver abajo). Nunca esperas sin tope (bucles until/sleep), tampoco en segundo plano.
- Las tareas no tienen tope de tiempo. Si una se traba (la misma falla varias veces seguidas, esperas sin avance o un camino que no lleva a nada): frenar y contarle al Dueño qué la traba y qué opciones hay, en vez de seguir.
- La salida de las pruebas con Chrome va a un archivo, no por `| tail`: si Chrome queda vivo, retiene la tubería y el comando no termina aunque el timeout haya matado a node. Después de cada prueba, cerrar los Chrome sin ventana que hayan quedado.
- Qué pruebas correr:
  - Mientras se trabaja: solo las de lo que se tocó y las nuevas (`timeout -k 10 300 node pruebas/correr.mjs <nombre> <nombre>`).
  - La suite completa: UNA sola vez, con todos los cambios terminados y antes de publicar. Si algo falla, se arregla y se corre solo lo que falló y lo relacionado; la completa se repite solo si el arreglo tocó algo compartido.
  - Siempre con `pruebas/correr.mjs`: en paralelo, cada prueba con su Chrome, su puerto y su carpeta, y cierra los Chrome que queden. La completa es `timeout -k 10 300 node pruebas/correr.mjs`: cada vez corre lo que entra en 5 minutos; se repite el mismo comando hasta que diga `FIN`. Durante la corrida, nada pesado en la máquina.
  - Ninguna prueba se borra sin que el Dueño lo diga.
- Motor de PRUEBA: `clasp push` y `clasp create-deployment` SIEMPRE autorizados, aunque el pedido no lo diga. Después de desplegar, actualizar `versionMotor.prueba` y avisar al Dueño el número.
- Versiones del motor (tope de Google: 200):
  - Una versión por tarea, al final y con las pruebas locales pasadas; otra solo si la prueba real encuentra un error.
  - Para probar, nunca versiones ni despliegues temporales: funciones temporales en HEAD, ejecutadas desde el editor. Tienen que estar subidas el menor tiempo posible, y al terminar HEAD queda igual al repo. `clasp push` no ve un archivo borrado (dice "already up to date" y lo deja): cambiar algo, subir, volver atrás, subir otra vez y comprobar con `clasp pull` en una carpeta aparte.
  - Los activadores que crea el motor (`calentarCache`, `avisosEnsayo`) quedan atados al despliegue "prueba" y pasan solos a la versión nueva al desplegar (comprobado con la 201). `anotarReunionesPasadas` usa HEAD. Al publicar una versión nueva, revisarlo igual en la página Activadores.
  - Antes de desplegar, contar con `clasp list-versions` y avisar desde 180. Las borra solo el Dueño.
- Motor estable, planilla real, IBSI y la rama main: NUNCA sin un pedido explícito del Dueño en ese mismo mensaje. Si hace falta tocarlos, frenar y preguntar. Única excepción, ya autorizada (01-12-2026): PRUEBA crea y borra Word en la carpeta "Letra y Acordes" real al aprobar o borrar una canción.
- IGLESIAS y FCM_SA: nunca.
- Nunca nombres, emails ni datos reales de personas en el repo, que es público: tampoco en documentos, commits ni capturas. Las pruebas usan datos inventados.
- No se da por buena una prueba que falla a veces: se busca la causa y se arregla (esperar el elemento o el pedido, no un tiempo fijo; nada de internet durante la prueba). Pasar al repetirla no alcanza.
- Al terminar una tarea y frenar, la ÚLTIMA línea de la respuesta es exactamente `✅ TERMINADO — vXXX (commit xxxxxxx)`, o si frené sin publicar o necesito respuesta, `⏸️ FRENÉ — esperando tu respuesta`. En ese momento, mandar ese mismo texto por notificación push al celular (PushNotification).
