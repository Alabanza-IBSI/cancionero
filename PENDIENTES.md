# Pendientes

Al 01-01-2027: alpha v353, se ve "v1.0.0" (rama `main`, ESTABLE @4, planilla real) y beta v362 (repo `alabanza-ibsi-beta/cancionero-beta`, PRUEBA @219).

Acá va solo lo que falta. Lo hecho y las decisiones están en `referencia/SPEC.md` §0; el detalle largo que tenía este archivo, en el historial de git (commit `8297e8c`).

**Orden para retomar (el Dueño, 28-12):** el pase ya está; quedan sus últimos controles (§8). Después, todo lo demás, incluidos el código viejo del ingreso con Google (§6), las pruebas en iPhone y el aviso de ensayo real (§3).

## 3. Probar en el celular (el Dueño)

Todo está probado con Chrome emulado; falta en teléfonos y con cuentas reales. En cada punto, entre paréntesis, la versión en que se hizo.

**Primero, lo de la beta v353**
- [ ] Dos editando la misma reunión: con dos cuentas, abrir Editar en los dos celulares y cambiar la lista de canciones en ambos. El segundo tiene que ver "Cambió mientras editabas". Si uno cambia el director y el otro las canciones, sin aviso y quedan los dos cambios.
- [ ] Sugerir un BPM, un link y una letra con una cuenta de Usuario, rechazarlos con otra, y que llegue el aviso.
- [ ] Ver en el celular los renglones de solo acordes (beta v354 y v355): Cara a cara [Eb-E] baja en el "|"; Al que es digno [D], sin "|", queda entero y se desliza.
- [ ] Actualización sola al abrir (v359: hasta 20 s, aunque se toque): la v360 (01-01-2027) no cambia nada de la app, es solo para probar esto. En un celular que ya diga v359 en Ajustes, con la app cerrada del todo: abrir la beta y usarla normal; tiene que recargarse sola en la misma pantalla y decir v360 en Ajustes. Android e iPhone, sin probar.
- [ ] Beta v361: Mi vida eres Tú [E] en Músico: "[Melodía]" como una parte más en las tres Intro que la llevan, cada acorde sobre su nota, también transpuesta. En el Word, la última [Intro] tiene B2, A2 y B2 corridos una nota respecto de la primera: lo revisa el Dueño.
- [ ] Llevar a la alpha las beta v361 y v362, cuando el Dueño lo diga (sigue "v1.0.0"; ESTABLE necesita el conversor 24 y reimportar para alinear los acordes con la melodía).
- [ ] Beta v362: imprimir Mi vida eres Tú [E] en Músico, sola y dentro de una reunión: "[Melodía]" en las cuatro Intro.
- [ ] Decidir (el Dueño), vistos al hacer la v362, sin tocar: en el PDF de una canción transportada (o que la reunión cambió), la letra puede salir partida donde cae un acorde que no entra ("E l centro", "h ijo"); y las Intro/Inter vacías de las canciones sin melodía cuya primera tiene los acordes al lado del título salen vacías en el PDF (37 Word), aunque en la pantalla los llevan.
- [ ] Beta v359: pegar "Intro C Am F G x2" (queda "[Intro] x2  C Am F G"); Digno de gloria con el x2 junto a su acorde; aprobar una canción corregida que esté en una reunión y abrirla desde ahí, y en otro celular con Actualizar.
- [ ] Beta v358: en Buscar, "digno de g"; Este es mi deseo en C#; la Intro de Mi vida eres Tú [E] con su melodía, transpuesta y en Cantante; el PDF de una reunión con una canción anotada en C#.
- [ ] Beta v356: comparar con su Word Digno de gloria [G], Mi vida eres Tú [E], las Con mis manos levantadas y Alabaré al Señor (Anástasis) [A].
- [x] ESTABLE, `avisosEnsayo` corre en la versión publicada y no en Encabezado: hecho el 01-01-2027 con la @4 (Google no deja cambiar la implementación de un activador: se crea uno igual en la versión y se borra el viejo).
- [ ] El Dueño agrega el "|" en el Word: Con mis manos levantadas (Simple) [E] y [G], [Intro].
- [x] Llevar a la alpha las beta v353 a v360: hecho en la alpha v353, chica, con ESTABLE @4 y los Word reimportados (01-01-2027).
- [ ] Alpha v353, en el celular: que entre la versión nueva (Ajustes: motor @4), y una canción y la reunión del domingo con los acordes como en el Word.

**Lo de v313 a v339**
- [ ] Pantalla libre (v337) en un Android y en un iPhone: entrar, tocar, deslizar entre canciones, el desplazamiento, y salir con el atrás o el gesto. En iPhone la barra de la hora queda.
- [x] Pantalla libre (v341), Android: el espacio de arriba quedó bien (probado por el Dueño, 28-12).
- [ ] Pantalla libre (v342): A− / A+ de cada canción, en el celular.
- [x] Aprobar directo y borrar la fila (v343), con guardado real: bien, pero tarda (el Dueño, 28-12; ver "Velocidad al guardar").
- [ ] Aviso de sugerencia aceptada (v344), en un celular de verdad.
- [ ] Pantalla libre (v339): el pie abajo de todo con una canción corta, y sin "▶ Escuchar".
- [ ] Cantante, en pantalla y en PDF: Intro, Inter y las demás partes sin letra, solo con su título (v337); los cambios de tono, "(Sube a F)", en el tono en que se ve (v339); "A ti me rindo", con el Coro completo en el PDF (v338).
- [ ] Aviso de aprobada (v336): que alguien cargue una canción, aprobarla, y que le llegue solo a esa persona "X fue aprobada y ya está en el cancionero"; con la app abierta, también adentro.
- [ ] Historial por versión (v336): dos versiones del mismo título, cada una con su Última vez, su tono y sus tonos por persona. Si se borra del Drive una versión entera, sus usos pasan a la otra (límite conocido).
- [ ] Banda en un renglón y cartel "Nueva" por 48 h (v336).
- [ ] Guardar más rápido (v335): aprobar, cambiar el nombre y corregir una canción tarda menos (~6 a 7 s en el motor). Si algo tarda más de 10 s: Ajustes → Medidor → "Tiempos del motor" dice en qué se fue.
- [ ] Editar perfil (v332): corregir el nombre y el instrumento de una cuenta desde Usuarios y verla en "Elegir su cuenta" de la banda.
- [ ] Notificación de un Administrador (v333): que uno cargue y corrija canciones y al Dueño y a los otros Administradores les llegue una sola, junta; a quien lo hizo, nada. Al tocarla, Ajustes → Avisos.
- [ ] Tono personal en la cuenta (v326): cambiar el tono de una canción de una reunión en el celular y verlo en la PC al abrir, y al revés.
- [ ] Desplazamiento automático en el nivel 1 (v314, v324): que baje suave. En Chrome avanza de a 1 px cada 0,2 s; en un teléfono no se midió.
- [ ] Borradores (v315–v318): editar una canción y una reunión, recargar o cerrar la app, y que "Seguir editando" abra todo como estaba. "Cancelar" y "Salir igual".
- [ ] PDF en Músico y en Cantante, de una canción y de una reunión (v320–v322, v334): baja solo, en A4, una hoja por canción, con la letra grande, los acordes de Intro e Inter al lado del título y "[Coro] x2".
- [ ] Usuarios: el detalle de una cuenta con mucho historial abre al instante (v325).
- [ ] **Aviso de ensayo real:** antes, en Android → Aplicaciones → Chrome → Batería, poner "Sin restricciones" y sacarlo de las apps en suspensión. Después, un ensayo cercano con un aviso personalizado y la pantalla apagada un buen rato. "Enviar prueba" con la app abierta no detecta esta falla. Si vuelve a llegar tarde: que el celular le informe al motor a qué hora recibió cada aviso (necesita versión).
- [ ] Títulos de parte (v328–v331): abrir Corregir, tocar "Ver cómo queda" y que los títulos salgan como están escritos, con su (xN). Los Intro e Inter repetidos, con sus acordes en Músico.
- [ ] "¿Cerrar sesión?" (v313) y "Tono Original" en una reunión (v319).
- [ ] **iPhone:** todo lo de arriba, y además lo que dice iPhone en las listas de abajo.

**Hay reunión el 27-12**
- [ ] La banda de la reunión del 27-12 está completa (una persona se había perdido, v290, v291).
- [x] Notificaciones (v290), "Enviar prueba" en Android: suena. **Probado en Android (25-12, el Dueño)**.
- [ ] Notificaciones en iPhone, "Enviar prueba": **nunca se comprobó que lleguen.**

**Reuniones**
- [x] Editar reunión: Guardar, Cancelar y el atrás con cambios, "Salir igual" (v294, v305). **Probado en Android (25-12, el Dueño)**; falta iPhone.
- [x] Calendario propio (v306) y ruedas de la hora (v308, v309). **Probado en Android (25-12, el Dueño)**; falta iPhone.
- [ ] Banda: hoja de Persona sin teclado al abrir (v285), borrar varios y recargar enseguida, unir a alguien que ya está (v291).
- [ ] Editar varias veces seguidas: el aviso llega 3 minutos después del último cambio (v302).
- [ ] Borrar una reunión (v287); banda en el historial y Mi registro con Dirigiste/Tocaste (v278, v286).
- [ ] Notas y dinámicas (v156), notas "Solo para mí" (v209), playlist (v189).

**Cuentas e invitaciones**
- [x] Mi perfil sin sesión abre Google directo (v305). **Probado en Android (25-12, el Dueño)**.
- [ ] Lo mismo en iPhone: Safari y la app agregada al inicio. En los dos: cancelar el ingreso; cerrar la app, reiniciar y seguir adentro.
- [x] Compartir invitación (v304). **Probado en Android (25-12, el Dueño)**; falta iPhone.
- [ ] Invitar desde Ajustes y desde la banda, cerrar el menú sin elegir y compartir de nuevo (v304); con una cuenta nueva y una vieja (v281); con uno y con varios instrumentos, y "Ahora no" (v282–v284).
- [x] Mis invitaciones (v305, v311). **Probado en Android (25-12, el Dueño)**; falta iPhone.
- [ ] "¿Activar notificaciones?" sale una sola vez (v293); los avisos guardados salen al activar (v292).
- [ ] Usuarios: quitar un instrumento, eliminar una cuenta de prueba y volver a entrar con ella (v295, v300).
- [ ] Directores → Vincular, renombrar y borrar (v264, v269–v273, v310).

**Canciones**
- [ ] Editar con ✎ y "Guardar en el Word" como Dueño y como Administrador; "Sugerir cambio" como Usuario, y aprobarlo (v143, v167).
- [ ] Cargar: pegar una canción de cada sitio, el botón Pegar en iPhone y "Compartir → Cancionero" (v165); publicar, aprobar, corregir y rechazar.
- [ ] Datos de un Usuario a revisión: aprobar uno y rechazar otro (v151, v152). Links: cargar uno y pedir el cambio con otra cuenta (v127).
- [ ] Pedal Bluetooth y pantalla siempre encendida (v157–v160).

**Cómo se ve y se mueve**
- [ ] Deslizar entre pestañas, volver a la posición, tocar una pestaña con la lista en movimiento (v254–v267). De esto depende sacar el medidor (§5).
- [x] Con una hoja abierta, el fondo quieto (v310). **Probado en Android (25-12, el Dueño)**; falta iPhone.
- [ ] Textos, fechas y letras con cola (v296–v301, v312).
- [ ] Avisos de abajo, confirmaciones en la fila, diálogos y hojas de elegir (v272–v275, v287, v288). Ajustes en apartados, Tonos por persona y recuadro de la ficha (v276–v280).
- [ ] Aviso de versión nueva en oscuro y botón Actualizar (v232); vista previa del link en WhatsApp (v230).

## 4. Personas (el Dueño)

- [ ] **Avisos:** 4 personas de la banda del 27-12 no tienen token (26-12): no les llega nada hasta que activen las notificaciones en su celular. En total, 9 de 12 cuentas estaban sin token.
- [ ] **Versiones viejas:** dos personas tienen todavía una versión vieja de la app: que toquen Actualizar en Ajustes, o que cierren la app y la vuelvan a abrir.

## 5. Para decidir (el Dueño)

- **Marca sin verificar en Google (28-12):** puede que quien entra no vea el nombre ni el email de soporte, y `privacidad.html` remite a ese email para pedir "Borrar mis datos". Decidir si se pide la verificación (subir un logo obliga a pedirla).
- **Renglones que no entran a 375 px** (medido el 30-12 a la noche con la beta v355): de letra, 82 en 42 canciones ni con la letra mínima; de solo acordes, 3 en 3 canciones (medido el 31-12 con la v356). El Dueño los revisa él en los Word: no arreglarlos en la app. Lista completa: `referencia/renglones-375.md`.
- **Datos y links aceptados, y canciones nuevas rechazadas:** no avisan a quien los mandó (la v353 avisa solo los rechazos de sugerencias).
- **Medidor temporal** (`js/medidor.js`, v253): se saca, con sus llamadas `medidorMarca`, cuando confirmes que la navegación anda bien en el celular. "Tiempos del motor" queda (v335).
- **Motor estable, ¿mismo proyecto de Apps Script o uno aparte?** Los activadores son del proyecto: ver §8. También ahí: IBSI no escribe la pestaña Canciones porque tiene `prueba: false`.

## 6. Código

- **Sacar la transición del token de Google (después del pase, el Dueño, 28-12):** el corte fue el 25-12-2026; desde entonces solo vale la llave. Borrar `migrarSesion` (app) y el camino de Google en `tokenInfo_` (motor).
- **Velocidad al guardar (después del pase):** en el celular, publicar y borrar tardan bastante (el Dueño, 28-12, v343; antes midió subir 8 s, aprobar 12 s, borrar 11 s). Después de la v335, lo que más pesa es subir el Word (~1 s) y escribir los archivos (~1,8 s). Bajarlo obliga a cambiar el todo o nada o a partir los archivos.
- **Pruebas sensibles a la carga de la PC (26-12, v317 contra v318, 5 corridas de cada una; límites sin tocar):**
  - `usuarios-app` fallaba 5 de 5 en v317 y v318 (59 a 64 ms contra un límite de 50). El 26-12, con el código de la v324, dio 22 ms y no se pudo repetir: por qué daba 60 queda sin confirmar. Lo que sí era lento, una cuenta con mucho historial, se corrigió en la v325 y ahora la prueba lo mide.
  - `posicion-412-claro` quedó colgada una vez en la suite con v324 (cortada por el tope, sin mensaje, con 0,4 GB de memoria libre); sola pasó 2 de 2 en 90 s. Causa sin confirmar.
  - `preguntar-avisos` quedó colgada igual una vez en la suite con v326, con 0,1 GB libres; sola pasó en 170 s (171 con la v325) y en la suite repetida también. Se comprobó que, si Chrome se cae por falta de memoria, la prueba queda colgada sin decir nada: es lo más probable en las dos, sin confirmar. Desde v326 las que usan `app-comun.mjs` lo informan y cortan ("SE CAYÓ la página"); `posicion` tiene su propio arnés y todavía no.
  - `fechas` quedó colgada una vez en la suite con v333, con 0,1 GB libres; sola pasó 2 de 2, y con carga y en la suite repetida también. Causa sin confirmar. Desde v333 un pedido a Chrome sin respuesta en 60 s corta la prueba y dice cuál fue ("SE CAYÓ O SE TRABÓ", `app-comun.mjs`): si vuelve a pasar, se sabe dónde.
  - `ensayo` falló una vez en la suite con v318 (la rueda de la hora quedó entre dos números) y no se repitió: 0 fallas de 5 en cada versión. Causa sin confirmar.
- **Manual (`docs/manual/`):** sigue escrito sobre la v210, con partes al día (pase a estable, v312). Falta ponerlo al día antes de pasar a estable.
- **Borrador de Corregir:** probado solo con el guardado simulado. No se prueba con guardado real mientras PRUEBA use la carpeta "Letra y Acordes" de IBSI (el Dueño, 26-12); haría falta una carpeta de Word solo de PRUEBA.
- **Errores conocidos (del diagnóstico del 28-12; el Dueño: después del pase):**
  - 16 de 280 Word dan distinto en "Pegar todo" que en el conversor (medido el 28-12): Al que está sentado en el trono [B], El Dios que adoramos [F] y [F#], Fidelidad [C], Ha nacido [A], No hay otro nombre [C-D], [C], [D] y [G], Roca firme [A], [Bb], [C] y [G], Tal como soy [D], Tu mirada + Temprano [F#], Ven ante Su trono [Eb].
  - Al volver a escribir el Word, 1 canción cambia un detalle (28-12): Al que está sentado en el trono [B]; un renglón de acordes entre paréntesis pasa de letra a acordes. Las 3 de antes ya no.
  - Si Google corta un PDF a la mitad, el documento temporal lo borra el próximo PDF o `calentarCache` (v320); falta comprobarlo con un corte de verdad.
- **Renombradas (v278):** las filas del Registro con un nombre intermedio quedan como texto y no abren la canción.

## 7. Canciones, Word y Drive (el Dueño)

- **Reimportar PRUEBA** (Ajustes → Importar), una vez hechos los arreglos de abajo. Trae además los acordes anclados (v250) y entre barras (v166). Después mirar El victorioso, Santo, Dios de promesas y No me soltarás.
- **Acordes corridos, a mano desde la app:** Glorioso Día, Los de nuestro lado, Quiero quemar.
- **Arreglos en los Word:**
  - los 7 chicos de `referencia/correcciones-word.md` ("Después de reimportar");
  - Ya no soy esclavo [Bb], renglón 31 (paréntesis sin cerrar);
  - acordes no válidos de `referencia/revision-canciones-2026-11-28.md` §3;
  - Agnus Dei [G], igualarlo a [A] llevado a G;
  - Cara a cara, reemplazar el formato viejo ("[Eb]") por el nuevo, editando el mismo archivo;
  - carpeta Revisar: 7 Word sin subir (Al que está sentado en el trono [B] y [C], Solo hay uno [C], No me soltarás [B], Ven ante Su trono [Eb], Roca firme [Bb], Tal como soy [D]).
- **Planilla:** 8 Word sin fila (28-12); "Lo unico que quiero [G]" sin tilde y duplicado en "Planilla para revisar"; intérpretes de `referencia/planilla-pendientes.md` §B.
- **Drive:** lo de `referencia/tareas-drive.md` (§2a repetidos y §6), las reuniones duplicadas de PRUEBA, 2 PDF de prueba en Reuniones/Sábados y `Datos/tmp-lectura.json`.

### Reglas de los Word
- Un Word aprobado se corrige **editando el mismo archivo** y reimportando. Subir otro en su lugar, aunque se llame igual, es otra canción, y la vieja desaparece de las reuniones.
- PRUEBA usa la carpeta "Letra y Acordes" real: está autorizado crear Word ahí al aprobar y mandarlos a la papelera al borrar (01-12). Las pruebas nunca crean ni borran Word.

### Revisar (a mano, sin apuro)
- Word del grupo "acorde distinto por error del Word": lista y acorde exacto en `referencia/agrupacion-por-tono.md`. Algunos pueden ser lecturas del conversor: mirarlos antes de tocar el Word.
- `temprano-yo-te-buscare-2`: los acordes no caen sobre la sílaba. `anclado-en-la-roca-yahweh-2`: ver de qué archivo sale (posible duplicado).
- "Inter (E B/G#m B)(…)": "G#m" no es un bajo válido; probable error de tipeo.
- "Interlude 2" + "(Chorus)" en Because He Lives y "Coro 2" + "(final)" en Jesucristo basta: el paréntesis queda como aclaración del título. Confirmar que es lo que se quiere.
- Al estar aquí: el segundo "Verso 1" trae "(Baja a F#)" y otros acordes al final; se corrige en el Word.
- Acordes en un renglón que no entra: Al que está sentado en el trono (Edgar) [INTRO] y Alabaré al Señor (Anástasis), los 2 Word [Inter 2].

## 8. Pase a estable con IBSI

**Hecho el 28-12-2026.** Decisiones: SPEC §0, 28-12-2026. Pasos: `docs/manual/12-pasar-a-estable.md`. Quedan los puntos sin tildar.

- [x] Paso 2: separación, numeración, freno y migración, con pruebas.
- [x] Paso 3: ícono y cambios visibles, aprobados (28-12).
- [x] Paso 4, creados el 28-12: repo `Alabanza-IBSI/cancionero-beta` (público, vacío, sin Pages) y proyecto de Apps Script "Cancionero ESTABLE" (vacío, sin versiones ni despliegue propio). Su conexión está en `estable/.clasp.json`, solo en la PC del Dueño: git la ignora.
- [x] App web de Firebase "Cancionero beta", creada y en js/config.js (`appId` propio). El motor reconoce al proyecto ESTABLE por la huella de su id (`HASH_ESTABLE_`).
- [x] Código del pase y `pase/Migrar.js`, subidos al proyecto ESTABLE sin desplegar (28-12).
- [x] Registro de PRUEBA limpio (28-12): de 349 a 340 filas, solo las 9 aprobadas, comprobado con datos frescos.
- [x] ESTABLE: permisos aceptados, frenado (`ponerFreno`) y `FCM_SA` cargada por el Dueño (28-12).
- [x] Informe (28-12) y choques decididos (SPEC §0). `pase.json` sigue en `Datos` de PRUEBA hasta `abrir`: tiene la clave de las invitaciones.
- [x] El Dueño probó guardar una canción (28-12, v339 con motor @211): subir, aprobar y borrar, bien.
- [x] Primer ensayo (28-12): cortado en Canciones por "Confianza del dato"; corregido (SPEC §0). Copiar las canciones: 5 min.
- [x] Ensayo completo con datos reales (28-12): TODO LLEGÓ, 21 archivos, 315 canciones, 47 filas de Reuniones (6 vigentes y 41 borradas). `migrar` 1 min 12 s, `verificar` 54 s; copiar las canciones, unos 6 min (antes de frenar).
- [x] Fecha: martes 29-12, 20:00 (SPEC §0). Suite completa: 105 de 105 (28-12).
- [x] La v339 guarda con el motor del pase: prueba local y guardado real en PRUEBA (`probarV339`, 28-12).
- [x] Motor del pase desplegado (28-12): PRUEBA @211 y ESTABLE @1, frenado y sin iglesias que atender. Dirección de ESTABLE en `js/config.js`, sin publicar.
- [x] Herramientas del pase sacadas de los HEAD de PRUEBA y ESTABLE (28-12), comprobado con `clasp pull`.
- [x] Borradas de PRUEBA las 41 reuniones, 3 filas del Registro y 2 PDF (28-12): 6 reuniones y 337 filas, comprobado con datos frescos.
- [x] Activadores de PRUEBA, revisados por el Dueño (28-12): `calentarCache` y `avisosEnsayo` en la 211, `anotarReunionesPasadas` en HEAD, 0 % de error.
- [x] Fila 262, "Cancion de prueba", borrada por el Dueño (28-12). Comprobado con datos frescos: no queda ninguna de una canción que ya no esté.
- [x] Preparativos (28-12): huella `4c935043` igual, IBSI registrada en ESTABLE (frenado), 316 canciones copiadas a su `Datos` y 296 Word para la beta.
- [x] **Antes de abrir la beta:** ponerle el número a la versión del pase y volver a desplegar el motor de PRUEBA. Hecho el 28-12: v345 y PRUEBA @213; se repite solo si se publica algo más antes del pase.
- [x] Dos fallas de notificaciones encontradas en la revisión (28-12), arregladas en esta rama sin publicar: al pasar a la alpha se veían apagadas, y `abrir` no ponía el activador de los avisos de ensayo.
- [x] `pase/Migrar.js` corregido, subido al HEAD de ESTABLE sin desplegar (28-12), comprobado con `clasp pull`.
- [x] `main` permitida en GitHub Pages (28-12). La alpha se publica desde `main`.
- [x] Beta: el Dueño confirmó cuatro cuentas (28-12). Se cargan en `pase-quedan` el día del pase; nunca en el repo.
- [x] Suite completa en la rama del pase, con la bienvenida: 108 (28-12).
- [x] Nota de la versión: hecha en la v349 (`CONFIG.notas`); sale en la primera grande de la alpha, con el texto que apruebe el Dueño.
- [x] Llevar a la alpha todo lo del 29-12 (versiones chicas y grandes, cartel nuevo y guardar con la versión anterior): hecho en la v351, chica; se sigue viendo v1.0.0 y la bienvenida queda igual. El Dueño probó antes la v350 en su celular. Esa actualización todavía muestra el cartel viejo: lo decide la versión ya instalada.
- [x] Separar los dos contadores en el código: hecho en la beta v351 (opción A del Dueño, SPEC §0).
- [x] Llevar a la alpha el título con acordes en el mismo renglón (beta v352): hecho en la alpha v352, chica (30-12).
- [x] Publicar y borrar una canción en la alpha, con guardado real (el Dueño, 30-12, en su celular): crea y borra el Word y la fila de la planilla real, bien.
- [x] Llevar a la alpha la separación de contadores (beta v351): hecho en la alpha v352, chica (30-12).
- [x] Guardar con la versión anterior mientras se publica otra: hecho en la v350 (opción A del Dueño, SPEC §0).
- [x] **Pase hecho el 28-12-2026.** Freno 22:06, alpha abierta 22:21, beta abierta 23:00. `verificar`: 21 archivos, 317 canciones, 6 reuniones, sin diferencias. Respaldo de la planilla real en `Datos/Respaldos` ("antes del pase"). El Dueño entró y guardó en la alpha.
- [ ] Mirar Activadores y Ejecuciones de los dos proyectos hasta el 30-12 a la noche. El 29-12, que `anotarReunionesPasadas` haya corrido en ESTABLE entre las 3 y las 4.
- [x] **Arreglos en la alpha** (v348, 29-12; se sigue viendo v1.0.0): fecha de importación, aviso que no se cruza y tope al activar notificaciones.
- **Alpha y beta en el mismo celular** (probado el 29-12 con los dos sitios publicados). Separado: todo `localStorage`, cachés, service workers y tokens de Firebase. Compartido, y queda así: el permiso de notificaciones del navegador, el tope de espacio (unos 5,2 millones de caracteres; cada copia de canciones ocupa 0,8) y "borrar los datos del sitio".
- [ ] Notificaciones de la alpha en el celular del Dueño: funcionan (29-12). La pregunta después de "Entendido" sigue sin causa: la beta todavía no existía y no había cerrado sesión. Las "desactivadas" de las 23:28, lo más probable es el permiso compartido con la beta (30-12, sin confirmar en un Android).
- **Mudanza de la beta** (SPEC §0, 30-12), en este orden:
  - [x] El Dueño (30-12): crear la organización `alabanza-ibsi-beta` y agregar `https://alabanza-ibsi-beta.github.io` a los orígenes de JavaScript del ID de cliente de Google. En Firebase, nada (comprobado el 30-12).
  - [x] Repo creado y beta v353 publicada (30-12). Google acepta la dirección y Firebase da token, probado en Chrome de escritorio. Actions está desactivado en ese repo: en la organización nueva la publicación quedaba en cola sin arrancar; sin Actions, y con `.nojekyll`, Pages publica directo.
  - [x] Dirección de publicación cambiada en `CLAUDE.md`, `RETOMAR.md` y `docs/manual/` (09, 10 y 12).
  - [x] Aviso `mudanza-beta/` publicado en la dirección vieja (30-12).
  - [x] El Dueño reinstaló (30-12): "Enviar prueba" llegó en la beta nueva y en la alpha. Al desinstalar la beta vieja, las notificaciones de la alpha quedaron apagadas; las volvió a activar y anduvieron.
  - [ ] Reinstalar en las otras cuentas, y al final abrir la alpha: si las notificaciones quedaron apagadas, volver a activarlas. "Enviar prueba" en las dos.
- [x] Notificaciones en celulares: "Enviar prueba" llega en la alpha y en la beta (el Dueño, 29-12).
- [ ] Guardar algo en la beta y ver que no aparezca en la alpha.
- **Publicar desde ahora:** la beta, con `git push https://github.com/alabanza-ibsi-beta/cancionero-beta.git desarrollo:main`; la alpha, solo con pedido del Dueño, llevando el cambio a `main`. Un push a `desarrollo` solo ya no publica nada.

## 9. Más adelante

- **Aprobar tardó 12 s** en el celular del Dueño, y 5 s más en irse de Revisiones (28-12, @211). Los 6,9 s de la v335 eran solo del motor, con los Word en una carpeta temporal. Mirar el renglón de `aprobarCarga` en Ajustes → Medidor → "Tiempos del motor". Los 5 s: la app vuelve a pedir Revisiones entera antes de sacar la tarjeta.

- Revisión de canciones: el Dueño la tiene pensada; esperar su planteo.
- Importar en dos botones: "Agregar canciones nuevas" y "Revisar cambios en la carpeta".
- Desplegable B1 ("Ver tonos de:") de la planilla, desde `Personas!A2:A`.
- Carga automática de intérpretes, con control del Dueño.
- Conversor: anclar notas sueltas a una palabra (como en "Quién más"; ver si v220 ya lo cubre) y conservar los saltos de línea dentro de un párrafo (como en "Jesucristo basta").
- Ajustes: ~100 ms en la primera visita de cada sesión. Descartado por ahora: precalentarlo.
- Lo que está sin definir (licencias, APK, duplicados del Registro): SPEC §12.

## 10. Ramas y copias que no se borran

- `tiempos-v334` (solo local): ya está entera en `desarrollo` (v335).
- `tono-cuenta` (también en GitHub): ya está entera en `desarrollo` (v326).
- `D:\Proyectos\cancionero-rescate`: copia de una edición de Autoridad (26-12). Fuera del repo; no se sube.
- `prototipos-diseno` (también en GitHub): Atril, Vitral, Cuaderno y otros; el Dueño los quiere retomar.
- Repo `Alabanza-IBSI/cancionero-prueba` (rama local `prueba-guia`): copia siempre en demo, para probar ideas; tiene los prototipos publicados.
- `prueba-cargar`: ya está entera en `desarrollo`.
