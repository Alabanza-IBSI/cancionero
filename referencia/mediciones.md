# Mediciones (cerradas)

Sacadas de PENDIENTES el 30-11-2026: animaciones (v78-v80) y velocidad (v75-v77). Solo de consulta.

- **Animaciones (v80), cuadros con CPU 4x (mismo celular simulado, mediana de 3; antes = v79, que no animaba esto):** cuadros incompletos (antes → después): abrir hoja 0 → 2, cerrar hoja 0 → 1, abrir confirmación 2 → 2, cerrar confirmación 0 → 2, transportar en la reunión 3 → 3, ↺ Volver a 3 → 3, editor ▼ 0 → 10, editor ✕ 0 → 18, editor agregar 2 → 8, datos por detrás 0 → 2. Por qué suben en el editor: antes la lista saltaba en un solo cuadro (no había cuadros que completar); ahora el movimiento corre fuera del hilo principal y sigue mientras la página hace el mismo trabajo de antes (redibujar la lista, unos 40–60 ms con CPU 4x) más pintar las filas al empezar y terminar y el ✓. Los incompletos son cuadros donde la animación avanzó sin esperar a la página: no se traba ni destella. En ▼ los cuadros completos pasan de 2 a unos 40. Cuadros caídos: sin cambio claro salvo donde antes no había animación (los marca el propio Chromium sin pantalla, como en v79).
- **Animaciones (v79), cuadros con CPU 4x (celular simulado, 375 px, mediana de 3, trace de Chrome):** cuadros que salieron incompletos porque el hilo principal no llegó (antes → después): abrir desde la lista 49 → 1, volver a la lista 38 → 6, volver al Inicio 42 → 1, abrir desde la reunión 41 → 1, volver a la reunión 41 → 1, Inicio → Canciones 42 → 5. Cuadros caídos del todo: sin cambio claro (lo marca el propio Chromium sin pantalla, igual en v78 y v79). De costado, Siguiente / Anterior, Cantante ⇄ Músico y transportar: sin cambio claro (ya eran transform). Huecos del hilo principal (requestAnimationFrame): muy variables entre corridas, sin diferencia clara.
- **Animaciones (v78), velocidad:** mismo celular simulado, mediana de 6 (contenido / fin / cuadro más largo, en ms): transportar 251/533/251 → 255/480/255; Siguiente 222/544/219 → 179/472/175; Anterior 333/658/330 → 310/604/306; a Músico 183/220/183 → 215/505/215; a Cantante 28/59/28 → 137/352/50 (espera a propósito 0,09 s el fundido de los acordes). Abrir y volver, igual que antes (la animación vieja duraba lo mismo). Apertura en caliente sin cambios (0,48–0,6 s). Nota: en Chromium, empezar una transición mientras otra de estas corre cerraba la página; ahora se corta la que corre.
- **Velocidad (medido el 29-11, v75 → v76 → v77; 1 a 4 hechos en v77, 5 a 7 no se hacen por decisión del Dueño).** Medido a 375 px con PRUEBA, solo leyendo, en la compu y simulando un celular (4G con 150 ms de latencia y CPU 4 veces más lenta). "PWA instalada" se simuló con el navegador más el service worker (Playwright no instala la app).
  - **Dónde se va el tiempo:** cada pedido al motor tarda 1,2–1,7 s aunque devuelva poco (info: 1,3–1,6 s); son dos viajes (script.google.com y la redirección a googleusercontent). Canciones pesa 114 KB comprimido (87 % es la letra) y tarda 1,9 s con la planilla en caché del motor y 2,5–2,9 s cuando la vuelve a leer (una vez por minuto: +0,6–1,0 s). Historial (314 filas desde 11-2024, hace falta para el tono habitual), reuniones (1), personas e info pesan 1–5 KB. No hay datos viejos que valga la pena sacar: 3 Word ocultos, el resto se usa.
  - **Hecho en v76 (no cambia nada visible):** los 4 pedidos salen juntos y la conexión con el motor se abre de antemano. Inicio en la compu: 3,9 / 3,5 / 3,0 s → 2,4 / 3,0 / 1,9 s (en frío / en caliente ×2; el 3,0 fue una lectura de la planilla). En el celular: 4,8 / 4,2 / 3,7 s → 2,7 / 2,2 / 2,1 s. Lo de adentro de la app no cambió (abrir una reunión 0,1 s; abrir una canción en Músico o pasar de canción 0,6–0,75 s en el celular, 0,1 s en la compu; transportar 0,3–0,4 s en el celular).
  - **Hecho en v77 (motor @51):** 1, 2, 3 y 4 de abajo. Inicio al abrir por segunda vez: compu 0,18 / 0,11 s (v76: 3,0 / 1,9), celular 0,60 / 0,45 s (v76: 2,2 / 2,1); los datos nuevos llegan por detrás a los 1,3–2,1 s. En frío (primera vez, sin nada guardado) sigue igual: 2,4 s y 2,75 s. En el motor, por pedido: acceso 93–168 ms → 6–79 ms; canciones 264–412 ms y, una vez por minuto, 822–1592 ms al leer la planilla → 241–256 ms (la planilla, 479–853 ms, solo cada 10 min o con "Actualizar"). Lo que más pesa sigue fuera del motor: Google suma 1,0–1,6 s por pedido (arranque, redirección, descarga) y eso no se puede bajar desde el código.
  - **Propuestas, de más impacto a menos:**
    1. **Mostrar al instante lo guardado y actualizar por detrás** (app). Inicio en ~0,3–0,6 s al abrir por segunda vez. Riesgo medio: por un momento se puede ver una reunión sin el último cambio hecho en otro celular, hasta que llega lo nuevo y se repinta.
    2. **Caché de la planilla en el motor más larga** (hoy 60 s; por ejemplo 10 min, y borrarla al importar o editar datos). Saca 0,6–1,0 s de canciones cuando vence. Riesgo bajo: un cambio hecho a mano en la planilla tardaría hasta 10 min en verse. Necesita subir el motor con clasp.
    3. **No revisar el acceso a la carpeta del Drive en cada pedido** (motor; guardarlo 10 min). Ahorro estimado 0,1–0,3 s por pedido (sin medir: el motor no se pudo subir con los tiempos por paso). Riesgo bajo. Necesita clasp.
    4. **Shell desde la caché del service worker** (hoy pide a la red cada archivo en cada apertura). En el celular ahorra ~0,3–0,5 s. Riesgo medio: una versión nueva llega una apertura después.
    5. **Un solo pedido al abrir** (motor + app: canciones, reuniones, historial, personas e info juntos). Poco ahorro extra ahora que salen a la vez; menos ejecuciones simultáneas del motor. Riesgo medio.
    6. **Abrir una canción en Músico más rápido en el celular** (0,6–0,75 s: el ajuste del tamaño de la letra mide la hoja varias veces). Riesgo medio: si se cambia el ajuste puede cambiar cómo se ve.
    7. **Cargar las canciones de a poco** (la letra al abrir cada una). No conviene: sin conexión no habría letra y el ahorro es chico (114 KB).

## Motor (v302, 25-12-2026)
Medido por partes en un despliegue temporal de PRUEBA con datos inventados (borrados después). Cada número: lo que tarda el motor / lo que se espera desde afuera (Google suma 1,3-2 s o más por pedido). "Vencida": pasaron 10-15 min sin uso. Una a tres corridas por caso, no un promedio largo.

| Acción | Antes | Después |
|---|---|---|
| Canciones y reuniones (`todo`), caché al día | 0,2 / 1,6 s | 0,5-1,1 / 2,0-3,8 s |
| `todo`, vencida | 3,6 / 8,2 s | 1,0 / 3,8 s |
| `todo`, Actualizar | 3,9 / 6,1 s | 0,5-3,1 / 5,4 s |
| `todo`, sin nada en caché | 8,9 / 12,4 s | 5,6-7,5 / 9,1-11,5 s |
| Cuenta, al día | 6,3 / 8,2 s | 0,7 / 2,4 s |
| Cuenta, vencida | 4,8 / 7,1 s | 1,6 / 4,3 s |
| Cuenta, sin nada en caché | 9,2 / 12,6 s | 6,2 s |
| Guardar canciones, al día | 4,5 / 6,4 s | 1,2-1,5 / 3,2-3,6 s |
| Guardar datos de la reunión | 2,5 / 5,9 s | 1,2 / 3,4 s |
| Guardar banda | 4,5-5,3 / 6,8-8,7 s | 2,0 (una vez 3,4) / 4,3 s |
| Sumar a alguien, con aviso | 10,4-12,2 / 13,5-17,9 s | 2,8 / 5,5 s |
| Usuarios, al día | 1,6 / 3,4 s | 0,8-0,9 / 2,4 s |
| Usuarios, vencida | 3,1 / 7,3 s | 1,7 / 5,8 s |
| Usuarios, sin nada en caché | 14,0 / 19,6 s | 3,9 s |

**v303, `todo` con la caché al día.** Los tres motores a la vez, turnándose, contra PRUEBA (mediana de 26 pedidos cada uno en dos tandas; el número suelto varía mucho según el momento: de 0,12 a 1,2 s):

| | Motor | Espera total |
|---|---|---|
| Antes de v302 (@167) | 0,31-0,32 s | 2,01-2,11 s |
| v302 (@179) | 0,46-0,48 s | 2,10-2,16 s |
| v303 | 0,25-0,27 s | 2,01-2,05 s |

**v304, crear una invitación.** El pedido entero de la app, con una cuenta inventada, turnando el motor de antes (@184) y el nuevo (motor / espera total):

| | Antes | v304 |
|---|---|---|
| Al día (8 y 8 pedidos) | 1,1-2,7 / 2,6-5,2 s | 0,4-0,7 / 1,8-2,3 s |
| Archivos sin leer hace 15 min (4 y 4) | 2,1-3,2 / 3,5-4,9 s | 0,9-1,4 / 2,7-3,7 s |

Lo caro era escribir `invitaciones.json` en el Drive (0,6-2,6 s) y abrir la planilla para mirar la reunión (0,2-0,5 s).

**v309, activadores del motor de PRUEBA (25-12-2026).** Las dos funciones corridas a mano en un despliegue temporal (ya borrado). Límite de Google para una cuenta gratis: 90 min por día de activadores.

| | Por corrida | Corridas por día | Por día |
|---|---|---|---|
| `avisosEnsayo`, sin nada para mandar | 0,42-0,72 s (5 corridas) | 96 | ~1 min |
| `calentarCache` | 1,8-3,1 s; 11,8 s la primera, con la caché vacía (4 corridas) | 6 | 0,2-1,2 min |

**v327, `avisosEnsayo` cada 5 minutos (26-12-2026, página Ejecuciones, motor @201).** Con el activador de verdad tarda más que corrido a mano:

| | Por corrida | Corridas por día | Por día | Del límite |
|---|---|---|---|---|
| Sin nada para mandar (5 corridas) | 1,5-2,2 s | 288 | ~9 min | 10 % |
| Promedio de las 8, con la que mandó (6,4 s) y las dos siguientes (13,6 y 8,5 s, sin causa confirmada) | 4,7 s | 288 | ~23 min | 25 % |
| Antes, cada 15 min (5 corridas) | 2,0-3,9 s | 96 | ~4 min | 4 % |

**v309, la suite completa.** Antes, en dos tandas a la vez: ~36 min. Con `pruebas/correr.mjs` (hasta 6 a la vez, según la memoria libre): 14,3 min, en 3 comandos. Una por una serían ~58 min.
