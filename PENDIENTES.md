# Pendientes

Estado al 08-12-2026: repo `Alabanza-IBSI/cancionero`, link https://alabanza-ibsi.github.io/cancionero/, rama `desarrollo`, app v168, motor de PRUEBA @86 (candado `SOLO_PRUEBA`: solo iglesias de prueba), motor estable @2 sin tocar, conversor 18. La app alimenta la pestaña Canciones de PRUEBA (SPEC §0, 05-12). Nada en `main` ni en IBSI. Tests: `node pruebas/conversor.test.mjs` (85), `node pruebas/tonos.test.mjs` (67), `node pruebas/limpiar.test.mjs` (69), `node pruebas/links.test.cjs` (26) y `node pruebas/planilla.test.cjs` (34, planilla falsa).

**Etapa cerrada (30-11): pulido en PRUEBA.** Todo lo del celular confirmado por el Dueño.

**Etapa de carga de canciones, roles y revisiones (SPEC §13): programada entera (fases 1 a 9, app v96 → v123, motor de PRUEBA @55 → @68).** Se publica primero y se revisa después. Solo en PRUEBA. Ahora toca probar y afinar. El detalle de cada versión está en SPEC §0 (decisiones con fecha); el historial de esta etapa, al final de este archivo.

### Copia de prueba aparte (06-12)
- Rama `prueba-guia` (v159-prueba-guia), publicada en `Alabanza-IBSI/cancionero-prueba` (https://alabanza-ibsi.github.io/cancionero-prueba/?demo=1, siempre demo). Ya está entera en `desarrollo` (v156): no queda nada por pasar. Sirve para probar ideas sin tocar la app real. No borrar el repo: desde el 07-12 también tiene los prototipos de diseño en `prototipos/`.

### Cargar desde páginas (08-12, ya en desarrollo v165)
- Rama `prueba-cargar` (también en GitHub), probada en la copia de prueba (v164-v173-prueba-cargar): ya está entera en `desarrollo`, con el nombre "Cancionero" y sin cargar en demo. Plan en `referencia/PLAN-cargar.md`.
- Falta probar: el botón **Pegar** en iPhone; "Compartir → Cancionero" en la app real (Chrome puede tardar hasta un día en sumar la app al menú Compartir); publicar una canción pegada de cada sitio con una cuenta real.

### Acordes entre barras (08-12, v166)
- La app ya lee "/B-E-F#-G#m-F#-B/" (Dios de promesas) y "/Bsus2/" (No me soltarás) como acordes. Motor de PRUEBA @84 (conversor 18) ya tiene la regla. Falta: el Dueño reimporta desde la app (vuelve a leer todos los Word) y revisa Dios de promesas y No me soltarás.

### Editar = Cargar e importar (08-12, v167-v168, motor @86)
- Hecho: ✎ abre el editor de la carga; importar en segundo plano con tiempos; motor más liviano (1 cambio 34 s, sin cambios 11 s); aviso de progreso arriba con colores del tema.
- 7 canciones tienen acordes o letra antes del primer título y al editarlas aparece una parte "Letra" de más (Alaba, Mas allá de todo, Mi testimonio, No me soltarás, Socorro, Ven ante Su trono, Yeshua): se renombra a mano en el editor.

### Sesión que no se cierra (PLAN-usuarios.md, fase 1, 09/10-12, v171-v172, motor de PRUEBA @87-@88)
- Hecho: llave del motor de 60 días (tope 1 año); el Dueño ve "Sesiones abiertas", la de este dispositivo marcada, y cierra con confirmación. Tests: `node pruebas/sesiones.test.cjs`.
- **Corte del token de Google: el motor acepta la entrada directa con el token de Google hasta el 24-12-2026 inclusive.** Desde el 25-12-2026 (hora de Argentina) solo la llave; Google queda solo para entrar (a=entrar). Ya está programado en el motor (`FIN_TOKEN_GOOGLE_`, Seguridad.js): no hace falta desplegar nada ese día. Después del corte, borrar el código de la transición (migrarSesion en la app, el camino Google de tokenInfo_).
- Falta: el Dueño prueba en Android e iPhone (entrar, cerrar la app, reiniciar, abrir y seguir adentro con su rol).

### Publicación en Google y perfil (10-12, v173-v174)
- **La app está publicada en Google (Producción) desde el 10-12-2026**, hecho por el Dueño. Política de privacidad en `privacidad.html` (el contacto es el email de soporte que muestra Google al entrar).
- Fase 3, perfil básico: "Mi perfil" en Ajustes (nombre e instrumentos), en `Datos/perfiles.json`. Falta: el Dueño lo prueba en el celular.

### Tiempos de Ajustes (10-12, v180, motor de PRUEBA @90)
- Hecho: un solo pedido al motor (a=cuenta) con rol, perfil, revisiones, avisos y sesiones; se guarda en el teléfono y Ajustes se ve al instante. Guardar perfil y marcar admin no esperan al motor.
- v181 (motor de PRUEBA @91): las 5 lecturas del arranque en un pedido (a=todo); Revisiones, Mis canciones cargadas y pedidos de links al instante desde el teléfono; las letras de Google de la app ya no frenan el primer dibujo.
- Queda: canciones pesa ~126 KB comprimido; el ingreso de Google (GSI) se baja recién al abrir Ajustes sin sesión.
- **Al pasar a estable: subir también el motor estable.** La app de desarrollo necesita el motor @93 o más nuevo (a=cuenta desde @90, a=todo desde @91, banda desde @92, grupos de notas desde @93, conversor 19 desde @94, avisos desde @95, agrupado de 3 min desde @96, banda en planilla y caché sin copias viejas desde @97, playlist desde @98, Actualizar rápido desde @99). Con un motor más viejo, las lecturas siguen andando (vuelven a pedirse una por una), pero Mi perfil y Sesiones abiertas no cargan.

### Playlist de la reunión (10-12, v189, motor de PRUEBA @98)
- Hecho: campo "Playlist" en Editar reunión (YouTube video o playlist; Spotify canción, álbum o playlist) y botón "▶ Playlist" debajo del título. Se guarda en la columna "playlist" (12.ª) de la pestaña Reuniones; el motor la agrega solo al guardar una reunión. **La planilla de IBSI también va a necesitar esa columna.**

### Datos al día entre dispositivos y banda en la planilla (10-12, v188, motor de PRUEBA @97)
- Hecho: la app muestra lo nuevo del motor aunque al abrir pida la cuenta (antes lo descartaba con la sesión iniciada); F5 y "Actualizar" piden todo fresco. Motor: una lectura que se cruza con un guardado ya no deja la copia vieja en su caché (generación por clave), y `fresco` vale para todo.
- Banda: columna "banda (JSON)" (11.ª) en la pestaña Reuniones; el motor la agrega solo la primera vez que se guarda una reunión. **La planilla de IBSI también va a necesitar esa columna** (el motor la agrega solo al guardar la primera reunión, cuando se pase a estable).
- Revisado: en las fases 3, 4 y 5 no hay otro dato que viva solo durante el pedido o solo en el demo (perfiles, sesiones, avisos y la cola de notificaciones están en archivos de Datos).

### Notificaciones (10-12, v186, motor de PRUEBA @96; agrupado: 3 min sin cambios)
- Hecho (PLAN-usuarios.md, fase 5). Falta: probar en Android e iPhone reales; que FCM entregue a iPhone no está comprobado (si falla, plan B Cloudflare Worker). Al pasar a estable: `FCM_SA` en el motor estable.

### Grupos de notas entre paréntesis (10-12, v183, motor de PRUEBA @93)
- Un paréntesis con varias notas o acordes ("(F# B C# F#)", "(B-F#-B)") ahora es UN grupo, tal cual, y se transporta cada nota. Antes era "cada uno opcional". Comparados los 311 Word de D:\OneDrive\Songs: cambian 47 (lista en la conversación del 10-12). Hay que reimportarlos para verlo.

### Banda de la reunión (10-12, v182, motor de PRUEBA @92)
- Hecho: sección "Banda" en Editar reunión y banda compacta en la reunión (PLAN-usuarios.md, fase 4). Falta: el Dueño lo prueba en el celular con cuentas reales.

### Prototipos de diseño (07-12, en pausa)
- Rama `prototipos-diseno` (también en GitHub): Atril, Vitral, Cuaderno, Atril v2 y App actual v2, con capturas; los generadores en `prototipos-diseno/generadores/`. Atril, Vitral y Cuaderno publicados en `cancionero-prueba/prototipos/`. No borrar: el Dueño los quiere retomar.

### v230–v233 (15-12): probar en el celular (el Dueño)
- **Cartel de versión nueva:** que aparezca encima de todo en Ajustes y en las demás pantallas, en tema oscuro.
- **Actualizar:** con una versión esperando, el botón de Ajustes la instala.
- **PDF A4 (v233, motor @123):** en Android, Imprimir canción y reunión: que la descarga arranque sola y el PDF abra en A4. iPhone sin probar. Probado solo con Android emulado (6,7–10,1 s).
- **WhatsApp:** vista previa del link (og.png) al compartirlo.
- **Alineación:** márgenes de v230 en el celular real.
- **Tirón de ~120 ms** al cambiar de pantalla (medido con CPU ×4): ver si se nota.

### Renglones de más de 375 px (sin decidir)
15 de 193 canciones no entran ni con la letra mínima: al-que-es-digno, alabadle, cara-a-cara, con-mis-manos-levantadas-2, con-mis-manos-levantadas-simple-2, con-tu-sangre, digno-de-gloria, eres-mi-amigo-fiel, este-es-mi-deseo-andrea, for-the-lord-is-good, lavado, mi-vida-eres-tu, perfume-a-tus-pies, porque-bueno-es-dios, una-vez-3 (px de más en `referencia/pulido-visual-v230/INFORME.md`). Propuesta sin aprobar: aplicar `.lines.wrap` solo en esos renglones.

### Probar en el celular con cuentas reales (el Dueño)
- **Editar = Cargar (v167):** en No me soltarás, ✎ → convertir "/Bsus2/ SOLO I" en Intro y "Guardar en el Word" (Dueño); lo mismo como Admin (aviso al Dueño) y como Usuario ("Sugerir cambio" con comentario, después aprobar en Revisiones). Ver a 375 y 412 px que el editor y el diálogo no quedan tapados por el teclado.
- **Importar en segundo plano (v168):** tocar Importar, ir a otra pantalla y ver el aviso chico arriba (en los 3 temas, claro y oscuro) y el aviso al terminar; volver a Ajustes y ver los tiempos.
- **Acordes entre barras:** después de reimportar, Dios de promesas y No me soltarás con los acordes en azul y transportables.
- **Cargar desde páginas:** botón Pegar en iPhone, Compartir → Cancionero, publicar una canción de cada sitio.
- **Barra abajo, Inicio y novedades (v157-v160, motor @83):** pestañas y su animación; Atrás desde una pestaña vuelve a Inicio; numerito de revisiones en la pestaña Ajustes; Pantalla siempre encendida (Ajustes → Pantalla); pedal Bluetooth real (flechas, AvPág/RePág) y deslizar entre canciones de una reunión; Novedades: aprobar una carga o corregir una canción y verla en el Inicio de otro teléfono (dura 3 días).
- **Notas de la reunión y dinámicas (v156, motor @82):** en una reunión de PRUEBA, con la clave: agregar notas (una de una línea y otra con título y texto), moverlas, y dinámicas (en el título de una parte y renglones antes/al final). Recargar y ver que quedaron guardadas; verlas en Cantante y Músico; ojito; imprimir. Del lado del motor solo se probó con una prueba suelta (sin escribir en la planilla).
- **Datos de un Usuario a revisión (v151-v152):** con una cuenta de Usuario, completar un dato vacío, corregirlo (sigue una sola revisión) y verlo en Revisiones → "Datos cargados". Aprobar uno (ver que llega a la planilla de PRUEBA) y rechazar otro (ver que se borra de la app).
- **La app alimenta la planilla (v150):** como Dueño o Admin, cambiar un dato y verlo en su fila de la pestaña Canciones; aprobar una carga y ver su fila nueva al final con "Abrir".
- **Búsqueda separada (v153-v154):** buscar en el celular y ver la línea entre nombre y letra.
- **Editar la canción desde la lista (v143):** como Dueño, cambiar un acorde y "Guardar en el Word" (abrir el Word en Drive y ver que quedó bien; el anterior está en la papelera). Como Administrador, lo mismo y ver el aviso del Dueño. Como Usuario, "Sugerir cambio" y aceptarla o rechazarla desde Revisiones pendientes. Probado solo con una sesión falsa (sin escribir nada): falta con cuentas reales.
- Publicar una carga (con acordes, solo letra y sin letra), aprobarla, corregirla ("Corregir" → "Guardar y aprobar") y rechazarla con motivo.
- "Mis canciones cargadas" (Ajustes) con otra cuenta: Sin revisar / Aprobada / Rechazada con su motivo.
- Numerito de Revisiones pendientes en el engranaje del Inicio y en Ajustes.
- Aviso de canción borrada o rechazada en una reunión (cartel con ✕).
- Velocidad de publicar (motor @68: ya no abre la planilla). Las respuestas traen el tiempo de cada paso para medir.

### Míos en el Drive (el Dueño)
- Al pasar a estable: migrar la pestaña Canciones de PRUEBA (ya alimentada por la app) a la planilla real.
- Reemplazar el Word de "Cara a cara" en "Letra y Acordes" (formato viejo, "[Eb]") por `Cara a cara [Eb-E] (nuevo formato).docx` (en la carpeta del proyecto, sin subir a git), editando el archivo en el lugar (ver la regla de abajo).
- Borrar las reuniones duplicadas de PRUEBA.
- Arreglos chicos de los Word (lista en "Queda del Dueño", abajo) y después reimportar PRUEBA.

### Errores conocidos a resolver
- Un Usuario cuyo dato ya se aprobó sigue viendo el ✎ en ese dispositivo; al guardar, el motor lo rechaza con "Ese dato ya está cargado" (la app no se entera de la aprobación).
- Varias versiones de la planilla con un solo Word: hoy no hay ningún caso real; está cubierto solo por las pruebas.
- El que sugiere un cambio no ve si se lo aceptaron o rechazaron.
- Al volver a escribir el Word, 3 canciones cambian un detalle (Al que es digno, Dios de promesas, Tu proveerás): desde v144 la app avisa antes de guardar (SPEC §0). Se arregla corrigiendo esos 3 Word.
- El link (YouTube/Spotify) de una carga no pasa a la canción aprobada (al aprobar, el Word guarda intérprete, tono original y BPM en datos-canciones; el link no).
- "Pegar todo" vs el conversor de Word, medido el 01-12 con los 302 Word de `D:\OneDrive\Songs`: 288 iguales y 14 distintas. Con una parte de más en Pegar todo: A ti me rindo [Eb], A ti me rindo [F], Alaba [G], Como en el cielo – Yeshua [G], Jesús en el centro [G], Mas allá de todo [Eb], Mi testimonio [B], No me soltarás [B], Nos unimos al cielo [G] (el Word no tiene títulos: 0 contra 1), Por su gracias y otras (TONO ORIGINAL), Socorro [D], Tu mirada + Temprano [F#], Yeshua [A]. Con una de menos: Suenen dulces himnos [G-Ab-A-Bb] (10 contra 9).

- PDF a pedido (v233): no verificado que siempre se borre el Doc temporal en Mi unidad si la conversión falla a mitad.
- Limpiar en PRUEBA: 2 PDF de prueba en Reuniones/Sábados (uno "S�bado") y `Datos/tmp-lectura.json`.

### Reglas
- Un Word aprobado se corrige editándolo en el lugar (en el Drive o con Word sincronizado) y reimportando: mantiene su id y las reuniones lo siguen viendo. Subir otro archivo en su lugar, aunque tenga el mismo nombre, cuenta como otra canción (id nuevo); la vieja desaparece de las reuniones.
- PRUEBA usa la carpeta "Letra y Acordes" real: el Dueño autorizó (01-12) crear Word ahí al aprobar y mandarlos a la papelera al borrar.

### Más adelante
- Pasar a estable con IBSI (`main`, motor estable y planilla real): solo cuando el Dueño lo diga, después de la devolución de la banda.
- Revisión de canciones: el Dueño la tiene pensada; esperar su planteo.
- Ajustes: ~100 ms la primera visita por sesión (primer dibujo de muchas piezas). Opción descartada por ahora: precalentarlo.

**Queda del Dueño (no frena la etapa siguiente):** Word (7 arreglos chicos de `correcciones-word.md`, Clamo a Cristo renglón 50, Ya no soy esclavo renglón 31, acordes no válidos de `revision-canciones-2026-11-28.md` §3, carpeta Revisar, Agnus Dei [G] igualado a [A]) y después reimportar PRUEBA una vez; intérpretes de `planilla-pendientes.md` §B; Drive: `tareas-drive.md` §6 y reuniones duplicadas de PRUEBA. Probar en el celular: nada pendiente.
Antes de empezar: leer `referencia/SPEC.md` §0 (Registro de decisiones).

## 1. En curso / sin terminar (estado real)

### v245–v308 (18 al 25-12): lo que queda
- **Probar en el celular (el Dueño):** v308 (ruedas de la hora y de los avisos del ensayo: deslizar con envión y tocar, en Android y en iPhone) · v307 (cargar un ensayo cercano con un aviso personalizado y ver que llegue a la banda y a quien dirige; llega hasta 15 minutos después de su hora) · v306 (calendario: tocar › varias veces seguidas y deslizar entre meses) · v305 (Ajustes → Mi perfil sin sesión: entrar y cancelar con Google de verdad, en Android y en **iPhone: Safari y la app agregada al inicio**; Mis invitaciones; Editar reunión: Guardar del apartado y del índice, y el atrás con cambios) · v304 (invitar desde Ajustes y desde la banda, en Android y en **iPhone: Safari y la app agregada al inicio**, que solo se probaron simulados; cerrar el menú sin elegir y compartir desde Invitaciones) · v302 (abrir la app, editar una reunión varias veces seguidas y que el aviso llegue 3 min después del último cambio, lista de Usuarios, y la fila Modo / Imprimir / Editar / ⋯) · v301 (fechas en títulos, listas y en una notificación) · v300 (Usuarios: eliminar una cuenta de prueba y abrir el detalle) · v297 (los textos cortos: Ajustes, Cargar canción, confirmaciones) · v296 (los textos de Cantante y Músico) · v295 (Usuarios: entrar a una cuenta, quitar un instrumento, eliminar una cuenta de prueba que esté en una banda y volver a entrar con ella) · v294 (Editar reunión: entrar a cada apartado, guardar y volver con la flecha y con el atrás del celular) · v293 ("¿Activar notificaciones?" sale una vez con una cuenta sin celular registrado; "Ahora no" no vuelve; el texto de una invitación) · v292 (activar en el celular de un Admin sin notificaciones: tienen que salir los avisos guardados; el renglón de Inicio se va) · v291 banda (borrar varios seguidos y recargar enseguida; Elegir su cuenta con alguien que ya está) · v290 notificaciones (abrir la app con la cuenta del Dueño y la de Marisa: el token vuelve solo; "Enviar prueba"; volver a armar la banda del 27-12 con Marisa) · v289 invitaciones (anular al instante, borrar) y sin barra de autocompletar de Chrome · v288 confirmación en la fila (Sesiones, Mis dispositivos, Borradores) · v287 avisos (OK, deslizar, arriba de las barras) y borrar una reunión · v286 banda en el historial y Mi registro con Dirigiste/Tocaste · v285 hoja de Persona en la banda (sin teclado al abrir) · v284 "Ya estás en la banda" · v283 aviso pendiente que se reemplaza al elegir · v282 instrumento al unirse (perfil con uno y con varios, "Ahora no" y volver a abrir, notificación que abre la banda) · v281 invitaciones con cuentas reales (crear desde Banda y Ajustes, abrir el link con una cuenta nueva y con una vieja, notificaciones "se unió", Administración → Invitaciones y Anular; Completá tu perfil) · v280 Política de privacidad al final de Ajustes · v279 recuadro de la ficha (sin "sin registrar quién", cerrar sin cambiar el alto) · v278 Mi registro (con cuenta real; Dueño eligiendo persona; cuenta sin vincular) · v277 Ajustes en apartados · v276 tonos por persona · v275 sin controles nativos (hojas de elegir y calendario) · v272/v274 diálogos · v273 vincular al instante y Canciones rápida · v271 Directores · v269 director ↔ cuenta y disponibilidad · v265–v268 espacios, encabezado, Borrar en ⋯, pestañas y ancho en la compu · v264 Directores (borrar Test, Test2 con su fila del Registro, Prueba) · v262 posición al deslizar · v260 notificaciones de Revisiones · v256–v258 pestañas y deslizar.
- **Medidor temporal (v253/v259/v262/v273):** sacarlo (`js/medidor.js` y sus llamadas `medidorMarca`) cuando confirmemos que la navegación anda bien en el celular.
- **Velocidad del motor (v302, hecho):** números en `referencia/mediciones.md`. Queda por encima de 3 s solo armar todo de cero (caché del motor vacía: 4-7,5 s), que `calentarCache` evita; mirar en el medidor si vuelve a aparecer.
- **Velocidad al guardar:** ✎ sin relecturas; aprobar y Word: lo no esencial después de responder; el aviso de Revisiones fuera del candado.
- **Reimportar los Word (subir IMPORT_V)** para el anclaje de acordes de abajo (v250); después revisar El victorioso y Santo.
- **Canciones para corregir a mano:** Autoridad, Glorioso Día, Los de nuestro lado, Quiero quemar; "Lo unico que quiero [G]" sin tilde (nombre e intérprete).
- **Planilla/Drive:** 9 Word sin fila en la planilla; historial con la etiqueta "word" en inglés (pasar a castellano); "Lo unico que quiero [G]" duplicado en "Planilla para revisar".
- **Renombradas (Mi registro, v278):** la app no guarda títulos intermedios; las filas del Registro con un nombre intermedio quedan como texto, sin abrir.
- **stash@{0} (18-12, WIP "PENDIENTES: canciones con acordes corridos…"):** decidir si se borra (no tocar sin aviso).
- **Al pasar a estable: instalar también el activador de los avisos del ensayo (`avisosEnsayo`, cada 15 minutos, v307).** Sin él no sale ninguno. Se instala solo al guardar el primer ensayo; pero **si el estable usa el mismo proyecto de Apps Script y ya hay uno, no se instala otro**. Mirar en Activadores que esté y que corra un código con `SOLO_PRUEBA = false`; si no, saltea IBSI. La planilla suma sola la columna 14, "ensayo (JSON)", al guardar una reunión.
- **Al pasar a estable: instalar también el activador de la caché (`calentarCache`, cada 4 h, v302).** Sin él, el primero que abre la app después de 6 h sin uso espera ~10 s. Se instala solo al tocar Actualizar, pero **si el estable usa el mismo proyecto de Apps Script no se instala otro** (queda anotado en la propiedad `calentar`). Hay que mirar en Activadores que esté y que corra un código con `SOLO_PRUEBA = false` y el mismo `CACHE_V_` que el estable; si no, saltea IBSI.
- **Al pasar a estable: subir motor y app juntos** (la app de desarrollo necesita el motor @150: fecha del Word desde v248, miRegistro desde @149, invitaciones y perfil obligatorio desde @150, elegirBanda desde @151, aviso pendiente desde @152, ya en la banda desde @153, foto de la banda desde @155).
- **Candado del motor (motor @54, 30-11)** — Hecho: con `SOLO_PRUEBA = true` (`motor/Config.js`) el motor solo atiende iglesias con `prueba: true` y nunca la carpeta de IBSI; si no, responde "Este motor es solo de prueba" (código `solo-prueba`). Probado: PRUEBA responde info y canciones; la regla, simulada con iglesias sin `prueba`, con `prueba: false` y con la carpeta de IBSI: las tres rechazadas. El motor estable (@2) no cambia. **Al pasar a estable:** poner `SOLO_PRUEBA = false` en el despliegue estable, con aprobación.
- **Reuniones duplicadas al crear (v90, 30-11)** — Hecho y confirmado por el Dueño en el celular. **Falta (el Dueño):** borrar a mano las reuniones duplicadas de PRUEBA cuando ya no sirvan.
- **Nombre de la iglesia (v88, 30-11)** — Hecho: sin "IBSI MAS" fijo; el encabezado muestra el nombre guardado al instante y el del motor en paralelo. Probado en local con PRUEBA (solo leyendo) y en demo.
- **Versiones en filas (v75; antes "¿Qué versión?", v67)** — Regla del título sin cambios (SPEC §0): versiones solo por intérprete o variante con nombre; hoy son 6 títulos con varias (Al que está sentado en el trono, Digno, Jesús en el centro, Oceanos, Oh tu fidelidad, Tus cuerdas de amor) más Levanto un aleluya. Cada versión en su fila, por intérprete. Revisar a mano: canciones sin intérprete con Word distintos, `referencia/tareas-drive.md` §5.
- **Datos corregidos en la planilla de PRUEBA (30-11, autorizado por el Dueño)** — Hecho: "Al estar aqui" (B13:C13) → Marcos Witt ft. Taya, F#; "Jesucristo basta" (B128:C128) → Un Corazón ft. Living, Ab. Comparada antes/después: solo cambiaron esas 4 celdas; el motor ya los devuelve. BPM de Jesucristo basta: 69 → 138 (D128, dato del Dueño).
- **Datos desde la planilla** — Hecho (v68, motor @41): intérprete manda; tono original y BPM (confianza alta) completan lo vacío; sin reimportar (SPEC §5). Escritos el 28-11 en la pestaña Canciones de PRUEBA (verificados en el motor y en la app): Alaba → Evan Craft; Anclado en la roca → TOMATULUGAR y Deseo eterno → TOMATULUGAR ft. Damaris Calviño; El Dios que adoramos → Adoración La IBI; Eres fiel → Coalo Zamorano; For the Lord is good → Ron Kenoly; Lo único que quiero → Marcos Barrientos ft. Marcela Gándara, tono original A; filas nuevas 261-262 "Jesús en el centro [C]" → Danilo Montero y "[F]" → Israel & New Breed. **Falta (el Dueño):** completar los intérpretes de `referencia/planilla-pendientes.md` §B (§A ya aprobada y aplicada).
- **v70 (28-11)** — "Tu mirada + Temprano" vuelve a mostrarse (fila 264: Marcos Witt, F). "Infinito Dios": una sola, con los Word "El infinito Dios" (fila 84: En Espíritu y En Verdad, C); los Word "Infinito Dios" ocultos. "Como en el cielo – Yeshua" oculto. "Como en el Cielo - Miel San Marcos" → "Como en el cielo", Miel San Marcos (fila 46). Probado a 375 px. **Falta (el Dueño):** sacar del Drive lo de `referencia/tareas-drive.md` §6.
- **Acordes entre paréntesis (29-11, v73 / @48, conversor 17; corrige la del 28-11)** — Regla cerrada (SPEC §0): si un ( ) encierra varios acordes, todos son opcionales, cada uno con su paréntesis ("(A  D  A  F#m)" → "(A) (D) (A) (F#m)"); los pegados ("D(F#m)", "(Am)C9", "(Am-)G") se separan. Cambian 50 Word (cómo queda cada uno en `referencia/revision-canciones-2026-11-28.md` §6). Probado a 375 px con transporte, con una vista previa de la conversión nueva sobre los datos de PRUEBA. **Falta (el Dueño):** corregir en el Word Clamo a Cristo [C] (renglón 50, la F fuera del paréntesis) y Ya no soy esclavo [Bb] (renglón 31, paréntesis sin cerrar), más los errores de §3; reimportar PRUEBA una vez.
- **Acordes que se veían como texto (28-11, v71 / @45, conversor 15)** — Se reconocen, transportan y alinean "7M", "7dim", "7aug5", "E7(#9)" y las barras de tiempo "/": mejoran 12 Word. Probado a 375 px con una vista previa de la conversión nueva sobre los datos de PRUEBA. **Falta (el Dueño):** reimportar PRUEBA; corregir en el Word los acordes que no son válidos (lista en `referencia/revision-canciones-2026-11-28.md` §3) y volver a reimportar.
- **Clamo a Cristo en la reunión Bautismo (28-11)** — Hecho (motor @43/@44): la reunión guardaba sus partes de la conversión vieja; el motor las pone al día al leer (SPEC §5). Conversor 14 corrige 7 Word (títulos con acordes seguidos de otro título; títulos con espacios adelante). Revisión de todas las canciones contra sus Word: `referencia/revision-canciones-2026-11-28.md`. **Falta (el Dueño):** reimportar PRUEBA. (Los acordes como texto: ver la entrada de arriba.)

## Cerrado (sin nada pendiente)

- v129-v131 (01-12-2026): flecha "Volver arriba" en Canciones, centrada abajo del buscador; probada en PRUEBA (solo lectura) a 375 y 412 px.

- v128 / motor @71 (01-12-2026): links desde el botón "▶ Escuchar" / "+ Link" del encabezado; fuera de Datos de la canción. Probado en demo a 375 y 412 px.
- v127 / motor @70 (01-12-2026): links con dueño y "Pedir cambio"; motor probado en node y la ficha en demo a 375 y 412 px. Falta probar en el celular con dos cuentas: cargar un link con una, pedir el cambio con la otra, aceptarlo desde Ajustes (y desde Revisiones como admin).
- v126 / motor @69 (01-12-2026): links de YouTube y Spotify desde Datos de la canción; probado en demo a 375 y 412 px. Falta pegar un link real en PRUEBA desde el celular.
- v124-v125 (01-12-2026): tono sugerido por persona al armar una reunión ("Última vez en G (23-08-2026)"); probado en demo a 375 y 412 px. Falta verlo en el celular con una reunión de PRUEBA.
- Confirmado por el Dueño en el celular (30-11): v94-v92 ▶ Escuchar con YouTube y Spotify; v91 Ajustes; v90 crear reunión; v86 instalar desde el link nuevo y entrar con Google; v85/v83 controles en una fila; v84 atrás; v82 temas y A−/A+; v81 lectura en el atril ("si alguien ve menos, A+"); v80-v78 animaciones; v77 apertura y cambios por detrás; v76 renglones cortados en el guion; v75 niveles, PDF, impresión y las 35 canciones; v56/v57 editor de parte, también en medley; ✎ de admin, impresión sin encabezado ni pie y PWA que abre en Inicio.
- v89 Historial como botón flotante (visto en el celular por el Dueño, 30-11).
- v87 Versión junto a "Actualizado…" (visto en el celular por el Dueño, 30-11).
- v69 Títulos de la planilla y ocultos (motor @42; reimportado y Drive limpio).
- v67 Agrupación automática por título (`js/grupos.js`: `CONSERVA`, `OCULTAS`, `TITULOS`).
- v55/v59 Etiquetas Tono original / habitual / registrado.
- v60–v65 Títulos con [ ] y aclaración en el mismo renglón (falta solo ver la impresión en el diálogo real, en §2).
- Digno → "Elevation Worship" (correcciones.json de PRUEBA, reimportado).
- v63/v64 Impresión compacta (199 canciones entran en una hoja).
- Base visual: Zafiro elegido como principal; Escenario y Cuaderno como temas (v81–v82).

## 2. Probar (el Dueño)
- Nada pendiente (todo confirmado el 30-11).

## 3. Word (el Dueño)
- Acordes corridos (cargadas antes de la v245, PRUEBA): rehechas el 18-12 desde el texto aprobado: El pesebre de mi corazon y Por la Fe (respaldo de sus Word en Cancionero PRUEBA/Datos/Respaldo 18-12). Siguen corridas, corregir a mano desde la app: Los de nuestro lado (original ilegible), Autoridad (sugerencia aceptada el 14-12), Glorioso Día (editada después de aprobar, 05-12), Quiero quemar (BPM con ✎ después de aprobar).
- **Corrección de los Word (29-11):** 52 Word corregidos, subidos y reimportados en PRUEBA (29-11); revisados en la app: reuniones bien. **Falta (el Dueño):** 7 arreglos chicos en los Word (Because He lives [E] dice [A] en el título; Dios ha sido bueno [F] "(Sube a G)"; Oh tu fidelidad (Majo Solis) "(Sube a C#)"; Intro de Todo se lo debo a Él; "PUETE" en Clamo a Cristo; llaves y flechas en Digno de gloria y Mi vida eres Tú), en `referencia/correcciones-word.md`, "Después de reimportar"; después, reimportar.
- Carpeta Revisar (7 Word, no se suben todavía): Al que está sentado en el trono [B] y [C], Solo hay uno [C] (sin cambios); No me soltarás [B] (renglones 3, 6 y 38); Ven ante Su trono [Eb] (ver cómo quedó); Roca firme [Bb] (renglón 44, "Tag X3"); Tal como soy [D] (`[Coro (solo teclado)]`: la app lo muestra como una parte propia con su letra, está bien).
- **Agnus Dei [G] (decidido 30-11):** igualarlo a [A] llevado a G. **Falta (el Dueño):** reemplazar el Word [G] y reimportar.

## 4. Próximo
- **En espera (decisión del Dueño, 29-11):** deslizar el dedo para pasar de canción dentro de la reunión.
- Mediciones cerradas de animaciones y velocidad (v75-v80): `referencia/mediciones.md`.

- **Renglones de acordes largos en Músico (visto el 29-11; resuelto en parte en v75 y v76):** a 375 px, 35 Word tenían algún renglón que no entraba con la letra al mínimo (11 px). En tablet horizontal, 2 (Con mis manos levantadas, Word 2, y Mi vida eres Tú).
  - **Ahora pasan abajo, cortados en la "|" (7):** Al estar aquí [Intro]; Al que es digno [Intro 1]; Este es mi deseo (Andrea Francisco) [Final]; Exáltale [Intro]; Gracias Dios [Intro]; Hermoso Nombre + Eres Digno De Adorar + Te Exaltamos [Interlude]; Lo harás otra vez [Instrumental] (las 2 veces).
  - **Sin "|": desde v76 se cortan en el guion (5 Word, probados a 375 px; falta mirarlos en el celular):**
    - Al que es digno [Coro]: `Am/F – G/F – G/E - C/A - Am/F – G/F – G/E - Bb/G-C7/F#`
    - Con mis manos levantadas (el 2º Word, en E) [Intro]: `Eadd9 - B/D# - D - A/C# - Eadd9 - B/D# - F#m7 - B/D#`; [Inter]: `Bm/G – A/G – A/F# – D/B – G/E – D/F# – D/B – Faug/B – F#aug/G#`
    - Con mis manos levantadas (Simple), los 2 Word [Intro]: `Eadd9 - B/D# - D - A/C# - Eadd9 - B/D# - F#m7 - B/D#`
    - Este es mi deseo (Hillsong) [Outro]: `C - D/C - Bm7 - Em7 - C - D/C - Bm7 - C/D - G`
    - Suenen dulces himnos [Inter]: `(C#/Eb)-(Ab7)-(C#7)-(Ab7)-(C#7)-(Ab7)-(Eb)`
  - **No se tocan, los revisa el Dueño (3 Word):** Al que está sentado en el trono (Edgar) [INTRO] (tiene "|"); Alabaré al Señor (Anástasis), los 2 Word [Inter 2].
  - **Otros, no son de solo acordes (20 Word, sin cambios):** renglones de letra con acordes o de acordes con texto que se deslizan de costado: Alabadle [Verso 1]; Con mis manos levantadas (Simple), los 2 Word [Coro]; Con tu sangre, los 2 Word [Estrofa] y [Coro]; Digno de gloria [Coro] (acordes con "x2"); Eres mi amigo fiel [Coro 2]; For the Lord is good [Coro]; Lavado [Estrofa 2]; Mi vida eres Tú [CORO], [Verso 2] y [Coro] (acordes con texto); No hay otro nombre [Puente]; Perfume a tus pies [Coro]; Por su gracia [Estrofa 1]; Tus cuerdas de amor (Julio Melgar) [PreCoro]; Tus cuerdas de amor (Lowsan Melgar) [Estrofa 2]. Y un acorde al final de un renglón de letra que sobresale unos píxeles: Den gracias a Dios; Hermoso nombre (los 3 Word); No me soltarás; Ya no soy esclavo (los 2 Word).

## 5. Después
- "Sugerir corrección" (antes/después; la carga de canciones nuevas pasó a la etapa actual, SPEC §13).
- Importación en dos botones: "Agregar canciones nuevas" y "Revisar cambios en la carpeta".
- Desplegable B1 ("Ver tonos de:") en la planilla, desde `Personas!A2:A`.
- Carga automática de intérpretes, con control del Dueño.
- Limpieza del Drive con `referencia/tareas-drive.md`.
- Pulido fino y animaciones, después de domingos reales.
- **Pasar a estable con IBSI: después de la devolución de la banda** (`registrarIBSI()`, `SOLO_PRUEBA = false` en el estable), con aprobación.

## Revisar (a mano, en los Word; nada de esto frena lo próximo)
- Agrupación: los Word del tipo "acorde distinto por error del Word" (Agnus Dei, Alabaré al Señor, Anclado en la roca, Because He lives, Digno (Elevation), Digno es el Señor, Hermoso - No volveré atrás, No hay lugar más alto, Oh tu fidelidad (Majo Solis), Roca firme, Solo hay uno, Toma tu lugar, Tu mirada + Temprano, Una vez, Ven ante Su trono) ya están agrupados; el acorde exacto está en `referencia/agrupacion-por-tono.md`. Algunos pueden ser lecturas del conversor: mirarlos antes de tocar el Word.
- `temprano-yo-te-buscare-2`: en el Word los acordes no caen sobre la sílaba (por ejemplo, "Oh! tu diestra me ha sostenido" con G/E y C/A al principio, y "Porque tu diestra" con C y Am corridos). En la versión 1 están bien.
- `anclado-en-la-roca-yahweh-2`: revisar de qué archivo sale el -2 (posible duplicado). Hoy figuran "Anclado en la roca (YAHWEH) [B]" y "[C]".
- "Inter (E B/G#m B)(…)": el bajo "G#m" no es un acorde válido, así que esa línea no se toma como título con acordes. Probable error de tipeo en el archivo.
- Nos unimos al cielo [G] tiene solo [Coro]: bien si la canción es solo eso. (En el monte Calvario [C]: corregido y subido el 29-11. Ven ante Su trono [Eb]: corregido, en la carpeta Revisar.)
- Word repetidos para borrar del Drive (lo hace el Dueño, cuando quiera): lista en `referencia/tareas-drive.md`, sección 2a. La app agrupa sola por título: no hay que tocar código.
- "Interlude 2" + "(Chorus)" en "Because He Lives" y "Coro 2" + "(final)" en "Jesucristo basta": el paréntesis queda como aclaración del título de arriba, no como parte nueva. Confirmar que es lo que se quiere.
- "Al estar aquí": el segundo "Verso 1" trae "(Baja a F#)" y además el último renglón con otros acordes; se muestra tal cual. Decidido: el Dueño lo corrige en el Word más adelante; la app no tiene una regla especial.
- Confirmar en el diálogo real de impresión (compu y celular) que no salen encabezado ni pie del navegador.

## Para una fase posterior

### Tono por parte, Modulante, arreglo por reunión y Medley
Detalle en `referencia/SPEC.md`: §4 (roles), §5 (modelo de datos), §6 (conversión) y §7 (pantallas y casos de prueba).
- **Canción base** = Word de la iglesia. Cualquier bloque vale aunque no esté en la original.
- **Conversor:**
  - tono escrito por parte (acordes, secuencia del título, "(Sube a X)", "(Baja a X)");
  - marca Modulante y secuencia de tonos;
  - ( ) al final de una parte (se marcan, pero se ven siempre);
  - partes de transición.
- **Admin (Ajustes → Canciones, con Google):** corrige la base (tonos por parte, transiciones, acordes de transición, posición de acordes). Las correcciones van en `Datos/correcciones.json` y se aplican después de cada reimportación.
- **Arreglo por reunión:**
  - cada ítem guarda su arreglo completo (partes con `pid` estable, orden, xN, tono por parte, Modulante, mostrar, partes nuevas con acordes a mano);
  - nunca toca la base.
- **Director (con clave):**
  - estructura;
  - interruptor "Modulante" y `=` / `+½` / `+1` / `−½` o tono absoluto por parte;
  - "+ Agregar sección";
  - parte nueva.
- **Músicos (sin clave):**
  - editan solo los acordes de una parte;
  - sin nombre ni clave, solo en esa reunión;
  - historial por parte;
  - "Restaurar acordes" (base / como la última vez);
  - gana el último guardado, con LockService.
- **Al agregar una canción:** "Como la última vez" / "Versión base".
- **Paréntesis, [ ] y transiciones:** los ( ) se ven siempre, transportados con su parte. Las transiciones y los [ ] se transportan según el tono de la parte siguiente y se ocultan si no cambia el tono, con "Mostrar igual".
- **Medley:** mismo mecanismo; siempre Modulante.
- **Vistas:**
  - canción continua;
  - indicador "↑ A (+1½)" / "↓ F# (−1½)";
  - separador con el nombre de cada canción en los medleys;
  - ajustes personales solo locales.
- **Registro:**
  - secuencia completa de tonos más la referencia al arreglo (`reunión <id>#<pid>` en Origen);
  - "Tono última vez" muestra la secuencia.
- **Casos de prueba:** "Hay poder" y "Al estar aquí" (SPEC §7).
- **Ya hecho (Fase 2):** ítems medley guardados y validados en el motor; el registro y el historial los expanden canción por canción (hoy con un solo tono por canción, no la secuencia).

## Fase 2 (motor)
- Anclar notas sueltas a una palabra (`at`), como en la referencia de "Quién más".
- Conservar los saltos de línea dentro de un párrafo del Word (`<w:br/>`), como en "Jesucristo basta".
- Pasar a estable con los datos reales de IBSI (`registrarIBSI()`), con aprobación.


## Historial de la etapa de carga de canciones (fases 1 a 9)
**Etapa actual: carga de canciones, roles y revisiones** (diseño del 30-11, `referencia/SPEC.md` §13; reemplaza la bandeja que aprobaba antes de publicar). **Se publica primero y se revisa después.** Solo en PRUEBA, sin IBSI. Estado: diseño escrito. **Fase 1 (roles) hecha: v96, motor de PRUEBA @55** — falta que el Dueño pruebe en el celular: iniciar sesión con su cuenta y ver "Administración" con "· Dueño" (si sale Administrador, correr `nombrarDuenio` desde el editor del motor); con otra cuenta de Google, "Cuenta" con "· Usuario" y sin Importar. El Dueño confirmó "· Dueño". **Fase 2 (Cuentas) hecha: v99, motor @56** — falta probar en el celular: Ajustes → Cuentas, marcar y desmarcar Administrador a otra cuenta (esa cuenta tiene que haber iniciado sesión una vez). El Dueño: "parece funcionar", pero tardaba mucho → v100 / @57 más rápida (SPEC §0); falta ver la diferencia en el celular. **Fase 3 (permisos y avisos) hecha: v101, motor @58** — falta probar en el celular: con una cuenta Administrador, cambiar un dato con valor (✎) y ver el aviso en Ajustes del Dueño; con esa cuenta, Borrar una reunión pide la clave. **Fase 4 (armador) hecha: v102** — falta probar en el celular: Canciones → + Cargar canción, armar una con varias partes, Repetir parte, arrastrar, Músico/Cantante; Publicar todavía desactivado. v103: tono sugerido con todos los acordes (84 % de aciertos en PRUEBA) y veces a mano (1 a 99). **Fase 5 (Pegar todo) hecha: v104** — falta probar en el celular: Cargar canción → Pegar todo, pegar una canción entera, Ver cómo queda, Corregir partes. **Fase 6 (Publicar) hecha: v105, motor @60** — falta probar en el celular con una cuenta real: publicar una canción con acordes (se abre con "Nueva · sin revisar" y aparece en la lista con "Nueva"), una solo con letra ("Sin acordes todavía") y ver que "canciones cargadas" suba en Cuentas. v106: aviso de tono al publicar (pasar los acordes al tono elegido, publicar igualmente o seguir revisando) — falta probar en el celular: pegar una canción en D, escribir Eb en Tono y Publicar. v107: pegar desde páginas de acordes (caracteres invisibles, acordes con º, (5-)), avisos plegados debajo de la vista previa, Tono con mayúscula inicial — falta volver a pegar "Cara a cara" en el celular. v108: renglones seguidos de solo acordes se juntan en uno con " | ". v109: tono de inicio por las primeras partes (canciones que modulan; 87 % de aciertos) y aviso con el recorrido ("D → Eb"). v110: flecha "↑ Eb (+½)" en la parte que sube, en la vista previa y en la publicada. v111: los renglones de acordes con "|" ya no achican la hoja. "Cara a cara" publicada antes de la v110 quedó sin la subida: volver a publicarla; la vieja se borra en la fase 7. v112: Borrar canción (Dueño y Administrador; Word a la papelera del Drive) y "Pedir que la borren" (Usuario; llega a Ajustes de los admins) — falta probar en el celular con cuentas reales; se puede borrar la "Cara a cara" vieja. v113: quien cargó una canción la puede borrar mientras esté sin revisar. v115: nombres de parte unificados (Estrofa, Precoro, Coro, Puente, Inter; Tag tal cual) y texto de Cargar canción. v116: "Primera estrofa", "Segundo verso"… también → Estrofa. v117: la flecha de cambio de tono va en una pastilla y, si el título tenía los acordes al lado, pasan abajo. v118: fase 7, Revisiones pendientes (aprobar, corregir, rechazar con motivo; Mis canciones cargadas). v119: fase 8, Word al aprobar (sin probar con una cuenta real; falta que el Dueño apruebe una carga de prueba y mire el Word). v120: desde Revisiones, la canción vuelve a Revisiones. v121: el Word aprobado con el formato de los Word actuales (Times New Roman, acordes naranja en negrita). v122: Word con Intro/Inter/Final con acordes al lado, acorde y letra juntos al cambiar de hoja, y modulación en el título y "(Sube a X)". v123: fase 9, reuniones con una canción borrada o rechazada: se quita y avisa con un cartel cerrable. Etapa de carga de canciones completa (fases 1 a 9); falta probar todo con cuentas reales en el celular. Motor @68: publicar ya no abre la planilla (canciones cargadas se cuenta de cargas.json); falta ver en el celular si se nota. Orden de fases: 1 roles · 2 Cuentas · 3 permisos nuevos · 4 armador · 5 Pegar todo · 6 publicar · 7 Revisiones pendientes · 8 Word al aprobar · 9 borrar Word del Drive.
