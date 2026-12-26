# Pendientes

Al 26-12-2026: app v323 y motor de PRUEBA @200 (el código de la rama `tono-cuenta`, ver §0), rama `desarrollo`. Motor estable @2, sin tocar; nada en `main` ni en IBSI.

Acá va solo lo que falta. Lo hecho y las decisiones están en `referencia/SPEC.md` §0; el detalle largo que tenía este archivo, en el historial de git (commit `8297e8c`).

## 0. En pausa: tono personal en la cuenta (el Dueño, 26-12)

El código y sus dos pruebas están en la rama **`tono-cuenta`**, sin publicar: la app publicada no lo tiene. El motor de PRUEBA ya está en @200 con esa parte; la app publicada no la usa. **No desplegar el motor desde `desarrollo` mientras tanto:** sacaría esa parte y gastaría una versión.

Reglas pedidas: mismo alcance (por canción dentro de cada reunión); se guarda en el aparato al instante y en cola hacia la cuenta; gana el último cambio, por la hora del cambio; la primera subida de cada aparato, una sola vez, con el móvil ganando sobre la PC; sin sesión, solo en el aparato; privado de cada persona.

Falta, en este orden:
- [ ] **Borrar versiones viejas del motor, de la 5 a la 189 (solo el Dueño):** el proyecto llegó al tope de Google de 200 y no se puede desplegar ningún cambio. En script.google.com → "Cancionero Motor" → Historial del proyecto. En uso, no se tocan: 2 (estable), 4 (prueba-test) y 200 (prueba); de la 190 a la 199 quedan para volver atrás. Antes, mirar en Activadores que ninguno use una versión vieja. No se puede deshacer.
- [ ] **Prueba con guardado real, desde el editor y sin gastar versiones:** `clasp push` de un archivo temporal con `zzCrear` y `zzLimpiar` (cuentas inventadas; no se llaman desde la web), el Dueño ejecuta `zzCrear`, se corre `pruebas/tonos-cuenta-app.test.mjs` con `REAL` contra la @200, el Dueño ejecuta `zzLimpiar` y se vuelve a subir el código limpio. Las dos funciones hay que escribirlas, y adaptar el modo `REAL` de la prueba: hoy vacía los tonos entre casos con un pedido web que no va a existir (usar más cuentas inventadas).
- [ ] **Regla de versiones en `CLAUDE.md`, cuando el Dueño la confirme.** Propuesta: una versión del motor por tarea, al final y con las pruebas locales pasadas, y otra solo si la prueba real encuentra un error; para probar, nunca versiones ni despliegues temporales (funciones temporales en HEAD desde el editor, y al terminar HEAD igual al repo); antes de desplegar, contar con `clasp list-versions`, avisar desde 180, y las borra solo el Dueño.
- [ ] Después: suite completa, SPEC §0, manual, `versionMotor.prueba` @200, `VERSION` nueva (la v323 ya salió con otra cosa: cambiar "v323" en los comentarios de la rama; traer antes lo nuevo de `desarrollo`) y publicar en `desarrollo`.

## 1. Probar en el celular (el Dueño)

Todo está probado con Chrome emulado; falta en teléfonos y con cuentas reales. En cada punto, entre paréntesis, la versión en que se hizo.

**Primero: hay reunión el 27-12**
- [ ] La banda de la reunión del 27-12 está completa (una persona se había perdido, v290, v291).
- [x] Notificaciones (v290), "Enviar prueba" en Android: suena. **Probado en Android (25-12, el Dueño)**.
- [ ] Notificaciones en iPhone, "Enviar prueba": **nunca se comprobó que lleguen.**
- [ ] Un aviso de ensayo real, con un ensayo cercano y un aviso personalizado: le llega a la banda y a quien dirige, hasta 15 minutos después de su hora (v307).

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
- [x] Usuarios, el detalle abre más rápido (v300): "maso", mejora parcial. **Probado en Android (25-12, el Dueño)**.
- [ ] Usuarios: quitar un instrumento, eliminar una cuenta de prueba y volver a entrar con ella (v295, v300).
- [ ] Directores → Vincular, renombrar y borrar (v264, v269–v273, v310).

**Canciones**
- [ ] Editar con ✎ y "Guardar en el Word" como Dueño y como Administrador; "Sugerir cambio" como Usuario, y aprobarlo (v143, v167).
- [ ] Cargar: pegar una canción de cada sitio, el botón Pegar en iPhone y "Compartir → Cancionero" (v165); publicar, aprobar, corregir y rechazar.
- [ ] Datos de un Usuario a revisión: aprobar uno y rechazar otro (v151, v152). Links: cargar uno y pedir el cambio con otra cuenta (v127).
- [ ] Imprimir en Android: el PDF baja solo y sale en A4 (v233). iPhone, sin probar.
- [ ] Pedal Bluetooth y pantalla siempre encendida (v157–v160).

**Cómo se ve y se mueve**
- [ ] Deslizar entre pestañas, volver a la posición, tocar una pestaña con la lista en movimiento (v254–v267). De esto depende sacar el medidor (§2).
- [x] Con una hoja abierta, el fondo quieto (v310). **Probado en Android (25-12, el Dueño)**; falta iPhone.
- [ ] Textos, fechas y letras con cola (v296–v301, v312).
- [ ] Avisos de abajo, confirmaciones en la fila, diálogos y hojas de elegir (v272–v275, v287, v288). Ajustes en apartados, Tonos por persona y recuadro de la ficha (v276–v280).
- [ ] Aviso de versión nueva en oscuro y botón Actualizar (v232); vista previa del link en WhatsApp (v230).

## 2. Para decidir (el Dueño)

- **Email de contacto:** `privacidad.html` no lo escribe: remite al email de soporte que muestra Google al entrar. Falta confirmar en la consola de Google que sea el correcto y que alguien lo lea (ahí llegan los pedidos de "Borrar mis datos").
- **Medidor temporal** (`js/medidor.js`, v253): se saca, con sus llamadas `medidorMarca`, cuando confirmes que la navegación anda bien en el celular.
- **Canciones de una reunión que no se juntan:** si dos personas las editan a la vez, queda la última lista guardada y se pierde el cambio de la otra. La banda sí se junta (v291). Decidir si se hace lo mismo con las canciones.
- **15 canciones con renglones que no entran a 375 px** ni con la letra mínima (lista en `referencia/pulido-visual-v230/INFORME.md`). Propuesta: que bajen de renglón solo esos.
- **`stash@{0}`** (18-12, canciones con acordes corridos): borrarlo o no. No tocarlo sin aviso.
- **Motor estable, ¿mismo proyecto de Apps Script o uno aparte?** Ver §5.

## 3. Código

- **Sacar la transición del token de Google:** el corte fue el 25-12-2026; desde entonces solo vale la llave. Borrar `migrarSesion` (app) y el camino de Google en `tokenInfo_` (motor).
- **Velocidad al guardar:** ✎ sin relecturas; al aprobar, lo no esencial del Word después de responder; el aviso de Revisiones, fuera del candado.
- **Pruebas sensibles a la carga de la PC (26-12, v317 contra v318, 5 corridas de cada una; límites sin tocar):**
  - **Falla conocida:** `usuarios-app` falla 5 de 5 en las dos versiones: abrir el detalle tiene que llevar menos de 50 ms de procesador. Mediana a 375 px: 63 ms (v317) y 64 ms (v318); a 412 px: 59 y 62. La primera corrida fue sola y las otras cuatro con más pruebas a la vez.
  - **Falla conocida:** `autoplay` falla 2 de 2 en v318 y 2 de 2 en v319, corrida sola: el nivel 3 da 13,5 a 13,8 px/s y se esperan 16 (también fallan a veces los niveles 2, 4 y 5). Causa sin confirmar.
  - `ensayo` falló una vez en la suite con v318 (la rueda de la hora quedó entre dos números) y no se repitió: 0 fallas de 5 en cada versión. Causa sin confirmar.
- **Borrador de Corregir:** probado solo con el guardado simulado. No se prueba con guardado real mientras PRUEBA use la carpeta "Letra y Acordes" de IBSI (el Dueño, 26-12); haría falta una carpeta de Word solo de PRUEBA.
- **Errores conocidos:**
  - A un Usuario cuyo dato ya se aprobó le sigue apareciendo el ✎ en ese celular; al guardar, el motor lo rechaza.
  - Quien sugiere un cambio no se entera de si lo aceptaron o rechazaron.
  - 14 de 302 Word dan distinto en "Pegar todo" que en el conversor (medido el 01-12).
  - Al volver a escribir el Word, 3 canciones cambian un detalle (Al que es digno, Dios de promesas, Tu proveerás). La app avisa antes; se arregla corrigiendo esos Word.
  - El historial dice "word" en inglés.
  - Si Google corta un PDF a la mitad, el documento temporal lo borra el próximo PDF o `calentarCache` (v320); falta comprobarlo con un corte de verdad.
- **Renombradas (v278):** las filas del Registro con un nombre intermedio quedan como texto y no abren la canción.

## 4. Canciones, Word y Drive (el Dueño)

- **Reimportar PRUEBA** (Ajustes → Importar), una vez hechos los arreglos de abajo. Trae además los acordes anclados (v250) y entre barras (v166). Después mirar El victorioso, Santo, Dios de promesas y No me soltarás.
- **Acordes corridos, a mano desde la app:** Autoridad, Glorioso Día, Los de nuestro lado, Quiero quemar.
- **Arreglos en los Word:**
  - los 7 chicos de `referencia/correcciones-word.md` ("Después de reimportar");
  - Clamo a Cristo [C], renglón 50 (la F fuera del paréntesis);
  - Ya no soy esclavo [Bb], renglón 31 (paréntesis sin cerrar);
  - acordes no válidos de `referencia/revision-canciones-2026-11-28.md` §3;
  - Agnus Dei [G], igualarlo a [A] llevado a G;
  - Cara a cara, reemplazar el formato viejo ("[Eb]") por el nuevo, editando el mismo archivo;
  - carpeta Revisar: 7 Word sin subir (Al que está sentado en el trono [B] y [C], Solo hay uno [C], No me soltarás [B], Ven ante Su trono [Eb], Roca firme [Bb], Tal como soy [D]).
- **Planilla:** 9 Word sin fila; "Lo unico que quiero [G]" sin tilde y duplicado en "Planilla para revisar"; intérpretes de `referencia/planilla-pendientes.md` §B.
- **Drive:** lo de `referencia/tareas-drive.md` (§2a repetidos y §6), las reuniones duplicadas de PRUEBA, 2 PDF de prueba en Reuniones/Sábados y `Datos/tmp-lectura.json`.
- **7 canciones con una parte "Letra" de más al editarlas** (letra o acordes antes del primer título): Alaba, Mas allá de todo, Mi testimonio, No me soltarás, Socorro, Ven ante Su trono, Yeshua. Se renombra en el editor.

### Reglas de los Word
- Un Word aprobado se corrige **editando el mismo archivo** y reimportando. Subir otro en su lugar, aunque se llame igual, es otra canción, y la vieja desaparece de las reuniones.
- PRUEBA usa la carpeta "Letra y Acordes" real: está autorizado crear Word ahí al aprobar y mandarlos a la papelera al borrar (01-12).

### Revisar (a mano, sin apuro)
- Word del grupo "acorde distinto por error del Word": lista y acorde exacto en `referencia/agrupacion-por-tono.md`. Algunos pueden ser lecturas del conversor: mirarlos antes de tocar el Word.
- `temprano-yo-te-buscare-2`: los acordes no caen sobre la sílaba. `anclado-en-la-roca-yahweh-2`: ver de qué archivo sale (posible duplicado).
- "Inter (E B/G#m B)(…)": "G#m" no es un bajo válido; probable error de tipeo.
- "Interlude 2" + "(Chorus)" en Because He Lives y "Coro 2" + "(final)" en Jesucristo basta: el paréntesis queda como aclaración del título. Confirmar que es lo que se quiere.
- Al estar aquí: el segundo "Verso 1" trae "(Baja a F#)" y otros acordes al final; se corrige en el Word.
- Acordes en un renglón que no entra: Al que está sentado en el trono (Edgar) [INTRO] y Alabaré al Señor (Anástasis), los 2 Word [Inter 2].

## 5. Pase a estable con IBSI

**Solo cuando el Dueño lo pida**, después de la devolución de la banda. La lista completa, en orden, está en `docs/manual/12-pasar-a-estable.md`. Lo que no se puede olvidar:

- **Motor y app juntos:** la app v312 va con el motor @195 o más nuevo.
- **Los dos activadores**, que tienen que correr con el código estable (`SOLO_PRUEBA = false`): **`calentarCache`** (cada 4 h; sin él, el primero que abre después de 6 h espera unos 10 s) y **`avisosEnsayo`** (cada 15 min; sin él no sale ningún aviso de ensayo). También el diario, `anotarReunionesPasadas`.
- **Si estable y PRUEBA comparten el proyecto de Apps Script, se pisan:** los activadores son del proyecto. No se instala un segundo si ya hay uno, y un despliegue de PRUEBA puede borrar el de estable y poner el suyo, que saltea a IBSI. Hay que resolverlo antes (§2).
- **La app hoy escribe en la pestaña Canciones solo si la iglesia es de prueba** (`ig.prueba` en `motor/Planilla.js`, `Store.js` y `Cargas.js`). Con IBSI no agregaría filas al aprobar ni guardaría ahí los datos corregidos. Decidir si se habilita.
- La pestaña Canciones de PRUEBA, ya alimentada por la app, hay que pasarla a la planilla real.

## 6. Más adelante

- Revisión de canciones: el Dueño la tiene pensada; esperar su planteo.
- Importar en dos botones: "Agregar canciones nuevas" y "Revisar cambios en la carpeta".
- Desplegable B1 ("Ver tonos de:") de la planilla, desde `Personas!A2:A`.
- Carga automática de intérpretes, con control del Dueño.
- Conversor: anclar notas sueltas a una palabra (como en "Quién más"; ver si v220 ya lo cubre) y conservar los saltos de línea dentro de un párrafo (como en "Jesucristo basta").
- Ajustes: ~100 ms en la primera visita de cada sesión. Descartado por ahora: precalentarlo.
- Lo que está sin definir (licencias, APK, duplicados del Registro): SPEC §12.

## 7. Ramas y copias que no se borran

- `prototipos-diseno` (también en GitHub): Atril, Vitral, Cuaderno y otros; el Dueño los quiere retomar.
- Repo `Alabanza-IBSI/cancionero-prueba` (rama local `prueba-guia`): copia siempre en demo, para probar ideas; tiene los prototipos publicados.
- `prueba-cargar`: ya está entera en `desarrollo`.
