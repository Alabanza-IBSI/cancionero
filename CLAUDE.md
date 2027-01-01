# Cancionero

**Nunca cambiar, sacar ni simplificar algo que no se pidió. Si un cambio pedido obliga a tocar otra cosa, o hay más de una forma razonable, FRENÁ Y PREGUNTÁ antes de programar. Al terminar, listá todo lo que cambió visualmente aunque sea mínimo.**

- Respondé siempre en español y corto: mensajes, resúmenes, preguntas y textos de cierre.
- Al empezar: leer `referencia/RETOMAR.md` y SPEC §0 (arriba de todo, "Lo vigente"). Toda decisión nueva va a SPEC §0 con fecha; lo que falta, a `PENDIENTES.md`.
- Si un cambio contradice una decisión anterior del Dueño (SPEC §0) o hay más de una forma razonable de hacerlo, NO decidir solo: frenar y preguntar, diciendo qué decisión se toca (versión y fecha) y qué opciones hay.
- Todo cambio publicado de la app sube su `VERSION` en `sw.js` (hay dos: la primera es la de la beta, la segunda la de la alpha; se sube solo la de la app que se publica). Se publica en la beta, con commit y push a `desarrollo` y a `cancionero-beta` (`git push https://github.com/alabanza-ibsi-beta/cancionero-beta.git desarrollo:main`).
- Versiones (el Dueño, 29-12-2026):
  - **Dos contadores:** la alpha y la beta son dos apps distintas, cada una con su número interno (vNNN), que sube de a uno en cada publicación de ESA app, sin saltos. Publicar en una no mueve el número de la otra, y el mismo número en las dos no quiere decir que tengan lo mismo. Última publicada: beta v366, alpha v354 (actualizarlo acá en cada publicación).
  - **Beta:** su número sube de a uno en cada publicación, chica o grande, sin reservar números. La clasifico yo y digo en cada publicación si fue chica o grande.
    - Chica (ajustar espacios, corregir un detalle): se descarga al abrir la app y se aplica sola, sin cartel ni nota: en el momento y en la misma pantalla, hasta 20 segundos después de abrir y aunque se haya tocado (se recarga una sola vez), pero nunca si se está escribiendo, editando, guardando o con una ventana abierta; si no, en la próxima apertura.
    - Grande (una pantalla nueva, un apartado que antes no estaba): muestra el cartel. Se marca poniendo su número en `GRANDES.beta` (`sw.js`).
  - **Alpha:** recibe lo de la beta solo cuando el Dueño lo dice. Él decide cuándo, qué número visible lleva (x.y.z) y si es chica o grande: nunca decidirlo yo; si falta algo de eso, preguntar. Por fuera muestra solo ese número visible; el interno no se ve.
    - Chica (v1.0.1…): igual que en la beta, sin cartel ni nota. Se agrega su línea en `CONFIG.visibles`.
    - Grande (v1.1.0…): cartel "Hay una nueva versión disponible" con Actualizar y, ya abierta la nueva, la nota una sola vez. Se marca en `GRANDES.alpha` (`sw.js`), con su línea en `CONFIG.visibles` y la nota en `CONFIG.notas` (qué cambió y cómo funciona; el texto lo aprueba el Dueño).
  - Quien tiene abierta una versión anterior guarda sin error hasta que vuelve a abrir la app. La versión mínima del motor (`PASE_MIN_V_`) no sube sin el OK del Dueño; si cambia la forma de guardar un dato, el motor rechaza solo ese dato.
  - Volver a abrir = abrirla después de cerrarla del todo. Nunca recargar con alguien usándola; única excepción (el Dueño, 31-12-2026): una chica al abrir, en los primeros 20 segundos, aunque se haya tocado, una sola vez; nunca escribiendo, editando, guardando o con una ventana abierta.
- Cada cambio en el conversor de Word (motor/Convertir.js) sube `CONV_V` en motor/Importar.js; si no, al reimportar no se releen los Word.
- Si un cambio en los datos que manda el motor haría que una app anterior los muestre mal, subir juntos `FORMATO_` (motor/Api.js) y `FORMATO` (js/apidatasource.js), antes de reimportar: la app vieja sigue con su copia guardada hasta actualizarse (el Dueño, 01-01-2027). Un dato de más que la vieja ignora no lo sube.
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
