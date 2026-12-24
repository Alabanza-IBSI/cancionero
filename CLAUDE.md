# Cancionero

- Respondé siempre en español: mensajes, resúmenes, preguntas y textos de cierre.
- answer concisely
- Cada cambio en el conversor de Word (motor/Convertir.js) sube `CONV_V` en motor/Importar.js; si no, al reimportar no se releen los Word.
- Para diagnosticar datos de PRUEBA: pedirlos siempre frescos al motor, sin caché (`a=todo&fresco=1`, Drive). Nunca concluir de copias locales bajadas antes; si se usa una copia, decir de qué hora es.
- TODO comando lleva tope de 5 min (`timeout -k 10 300 …`), también python, node y los que no son pruebas. Sin excepciones. Si se corta, avisar al Dueño en vez de esperar. Nunca esperas sin tope (bucles until/sleep), tampoco en segundo plano.
- La salida de las pruebas con Chrome va a un archivo, no por `| tail`: si Chrome queda vivo, retiene la tubería y el comando no termina aunque el timeout haya matado a node. Después de cada prueba, cerrar los Chrome sin ventana que hayan quedado.
- Motor de PRUEBA: `clasp push` y `clasp create-deployment` SIEMPRE autorizados, aunque el pedido no lo diga. Después de desplegar, actualizar `versionMotor.prueba` y avisar al Dueño el número.
- Motor estable, planilla real, IBSI y la rama main: NUNCA sin un pedido explícito del Dueño en ese mismo mensaje. Si hace falta tocarlos, frenar y preguntar.
- IGLESIAS y FCM_SA: nunca.
- Nunca nombres, emails ni datos reales de personas en el repo: las pruebas usan datos inventados.
- No se da por buena una prueba que falla a veces: se busca la causa y se arregla (esperar el elemento o el pedido, no un tiempo fijo; nada de internet durante la prueba). Pasar al repetirla no alcanza.
- Al terminar una tarea y frenar, la ÚLTIMA línea de la respuesta es exactamente `✅ TERMINADO — vXXX (commit xxxxxxx)`, o si frené sin publicar o necesito respuesta, `⏸️ FRENÉ — esperando tu respuesta`. En ese momento, mandar ese mismo texto por notificación push al celular (PushNotification).
