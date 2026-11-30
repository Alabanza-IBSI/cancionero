# Pendientes

Estado al 30-11-2026: repo `Alabanza-IBSI/cancionero`, link https://alabanza-ibsi.github.io/cancionero/, rama `desarrollo`, app v95 (solo cambia la versión del motor que muestra Ajustes); motor de PRUEBA @54 (candado: solo iglesias de prueba), conversor 17; PRUEBA reimportada el 29-11 por Lautaro, con los Word corregidos (290 canciones, títulos de la planilla aplicados). Nada en `main` ni en IBSI.
Antes de empezar: leer `referencia/SPEC.md` §0 (Registro de decisiones).

## 1. En curso / sin terminar (estado real)
- **Candado del motor (motor @54, 30-11)** — Hecho: con `SOLO_PRUEBA = true` (`motor/Config.js`) el motor solo atiende iglesias con `prueba: true` y nunca la carpeta de IBSI; si no, responde "Este motor es solo de prueba" (código `solo-prueba`). Probado: PRUEBA responde info y canciones; la regla, simulada con iglesias sin `prueba`, con `prueba: false` y con la carpeta de IBSI: las tres rechazadas. El motor estable (@2) no cambia. **Al pasar a estable:** poner `SOLO_PRUEBA = false` en el despliegue estable, con aprobación.
- **YouTube y Spotify (v93-v94, motor @53, 30-11)** — Hecho: con los dos links, "▶ Escuchar" pregunta dónde (v94: logo y nombre, sin "Se abre en…"). Escritos en la planilla de PRUEBA los dos links de "Quién más" (J189; comparada antes/después: solo cambió esa celda). Probado a 375, 412 y 1180×820, tres temas, claro y oscuro, Músico y Cantante; se cierra con Cancelar, atrás, Escape y al elegir. **Falta:** probar en el Samsung que abra la app de YouTube y la de Spotify.
- **"▶ Escuchar" (v92, motor @52, 30-11)** — Hecho: columna Link (J) en la planilla de PRUEBA con 38 links seguros de la planilla vieja (comparada antes/después: solo cambió J3 y 38 celdas de J); 16 de esas filas no tienen Word en PRUEBA (no se ven en la app). El motor manda el link a 37 Word. Botón en la canción, probado a 375, 412 y 1180×820, tres temas, claro y oscuro, Músico y Cantante, con PRUEBA solo leyendo. **Falta (Lautaro):** decidir los 42 links dudosos (tabla en el chat del 30-11) y probar que abre la app de YouTube en el Samsung.
- **Administración en Ajustes (v91, 30-11)** — Hecho: Importar arriba; "Ingresaste como …" y "Cerrar sesión" (rojo) abajo de todo. Probado a 412 px en oscuro con una sesión simulada (sin importar). **Falta:** OK de Lautaro en el celular.
- **Reuniones duplicadas al crear (v90, 30-11)** — Hecho: un solo envío a la vez en "Crear reunión" (botón desactivado, "Creando…"). Probado en demo: tres toques seguidos crean una sola reunión. **Falta:** que Lautaro lo pruebe con PRUEBA desde el celular; las reuniones duplicadas que ya se crearon hay que borrarlas a mano.
- **Nombre de la iglesia (v88, 30-11)** — Hecho: sin "IBSI MAS" fijo; el encabezado muestra el nombre guardado al instante y el del motor en paralelo. Probado en local con PRUEBA (solo leyendo) y en demo.
- **Botón Instalar la app (v86, 30-11)** — Hecho: arriba de todo en Ajustes, solo en el navegador. Probado a 412 px: sin cartel del navegador muestra cómo instalar a mano; con el cartel (simulado) lo abre, se puede reintentar si se rechaza y desaparece al instalar; abierta como app no se ve. **Falta:** probarlo en el Samsung con Chrome (instalar de verdad desde el link nuevo).
- **Link nuevo (30-11)** — Hecho y andando (https://alabanza-ibsi.github.io/cancionero/, Pages desde `desarrollo`; ingreso con Google ya anda). **Falta (Lautaro):** desinstalar la app del link viejo e instalarla del nuevo en el celular.
- **Versión en Ajustes y controles en una fila (v85, 30-11)** — Hecho: "v85 · motor @51" chico al final de Ajustes (la de la app se actualiza sola; la del motor, en `js/config.js`, se sube al desplegar). Controles de la canción en una fila en cualquier ancho, sin corte fijo. Probado a 360, 375, 393, 412 y 430 px, 768×1024 y 1180×820, en los tres temas, claro y oscuro, con los 12 tonos y los tres cifrados, más Cantante (1554 mediciones, todas en una fila, sin texto cortado, sin huecos de más de 10 px, alto 40 px); PRUEBA solo leyendo. **Falta:** OK de Lautaro en el Samsung.
- **El atrás cierra lo de encima (v84, 30-11)** — Hecho: el atrás cierra primero la ventana abierta (vista previa de temas, hojas, confirmaciones, clave, buscador para agregar canción, medley, nombre nuevo, modo edición), como Cancelar; sin atrás muertos después de Cancelar, Aplicar o Guardar. Probado a 375 px y 1180×820 con 10 tipos de ventana, cerrando de las tres formas y tocando atrás otra vez (50 de 50 bien); canciones con PRUEBA solo leyendo, reuniones en el modo demo. **Falta:** OK de Lautaro con el atrás del celular.
- **Correcciones v83 (30-11)** — Hecho: tarjetas de la vista previa con la pantalla entera achicada (teléfono chico centrado, sin recortes ni desplazamiento); canción de la vista previa Tu amor por mi (Marcos Witt, D), que entra entera a 375 y 360 px; controles de la canción otra vez en una fila, también a 360 px, en los tres temas y con cualquier tono y cifrado (alto 40 px). Probado a 375, 360 y 1180×820, claro y oscuro, desde los tres temas, con PRUEBA y solo leyendo. **Falta:** OK de Lautaro en el celular (que los botones finos a 360 px se toquen cómodos).
- **Temas con vista previa y A− / A+ (v82, 30-11)** — Hecho: Zafiro, Escenario y Cuaderno quedan como función para el usuario en Ajustes → "Tema" (`css/temas.css`); Zafiro es el principal. Al tocar otro tema, vista previa a pantalla completa con 6 tarjetas (Sublime Gracia [F] en Músico y Cantante y una reunión de ejemplo, en claro y oscuro; datos fijos en `js/vista-tema.js`), "Cancelar" y "Aplicar" con ✓. A− / A+ sin toques muertos: no pasan del mínimo ni del máximo que se ven, botón desactivado en el tope, y los ajustes viejos fuera de rango se corrigen al abrir. Probado a 375 px y 1180×820, claro y oscuro, desde los tres temas, con PRUEBA y solo leyendo. **Falta:** OK de Lautaro en el celular (deslizar entre tarjetas con el dedo, la animación de abrir y cerrar).
- **Tema Zafiro afinado (v81, 30-11)** — Hecho: tema principal en claro y oscuro, todo en tokens (`css/app.css`); Escenario y Cuaderno como temas alternativos (desde la v82, función para el usuario). Probado a 375 px y 1180×820, claro y oscuro, en los tres temas, con PRUEBA y solo leyendo. Impresión igual píxel por píxel a la v80 con los tres temas. Animaciones medidas contra la v80 (CPU 4x, mediana de 3): cuadros parciales iguales en los 10 casos; los caídos varían igual que en la v80 (ruido del navegador sin pantalla; el caso "llega un cambio" repetido 5 veces: 6 contra 16). **Falta:** ver si la hoja a 375 px, que en canciones largas queda en 11 px, se lee bien en el atril.
- **Cambios de la app v75 (29-11)** — Hechos y probados a 375 px y en tablet horizontal (1180×820), claro y oscuro, con los datos de PRUEBA y solo leyendo, más la vista previa de impresión (SPEC §0, 29-11): Inicio nuevo (Canciones, Reuniones y la próxima reunión; Ajustes solo ahí; sin la barra de pestañas de abajo); navegación por niveles con flecha SVG que dice adónde vuelve; Reuniones solo con las próximas y "Historial" para las pasadas (probado adelantando el reloj del navegador: en PRUEBA hay una sola reunión, la de hoy); versiones en filas propias, sin la hoja "¿Qué versión?"; nombre del PDF ("Bautismo - 29-11-2026", "Gracias Dios [Ab]"); impresión más grande **a prueba** (`IMPRESION_GRANDE` en `js/app.js`); renglones de solo acordes cortados en una "|"; botón Imprimir al final de la canción en una reunión. **Falta:** OK de Lautaro en el celular y en papel.
- **Versiones en filas (v75; antes "¿Qué versión?", v67)** — Regla del título sin cambios (SPEC §0): versiones solo por intérprete o variante con nombre; hoy son 6 títulos con varias (Al que está sentado en el trono, Digno, Jesús en el centro, Oceanos, Oh tu fidelidad, Tus cuerdas de amor) más Levanto un aleluya. Cada versión en su fila, por intérprete. **Falta:** OK de Lautaro en el celular. Revisar a mano: canciones sin intérprete con Word distintos, `referencia/tareas-drive.md` §5.
- **Datos desde la planilla** — Hecho (v68, motor @41): intérprete manda; tono original y BPM (confianza alta) completan lo vacío; sin reimportar (SPEC §5). Escritos el 28-11 en la pestaña Canciones de PRUEBA (verificados en el motor y en la app): Alaba → Evan Craft; Anclado en la roca → TOMATULUGAR y Deseo eterno → TOMATULUGAR ft. Damaris Calviño; El Dios que adoramos → Adoración La IBI; Eres fiel → Coalo Zamorano; For the Lord is good → Ron Kenoly; Lo único que quiero → Marcos Barrientos ft. Marcela Gándara, tono original A; filas nuevas 261-262 "Jesús en el centro [C]" → Danilo Montero y "[F]" → Israel & New Breed. **Falta (Lautaro):** completar los intérpretes de `referencia/planilla-pendientes.md` §B (§A ya aprobada y aplicada).
- **v70 (28-11)** — "Tu mirada + Temprano" vuelve a mostrarse (fila 264: Marcos Witt, F). "Infinito Dios": una sola, con los Word "El infinito Dios" (fila 84: En Espíritu y En Verdad, C); los Word "Infinito Dios" ocultos. "Como en el cielo – Yeshua" oculto. "Como en el Cielo - Miel San Marcos" → "Como en el cielo", Miel San Marcos (fila 46). Probado a 375 px. **Falta (Lautaro):** sacar del Drive lo de `referencia/tareas-drive.md` §6.
- **Acordes entre paréntesis (29-11, v73 / @48, conversor 17; corrige la del 28-11)** — Regla cerrada (SPEC §0): si un ( ) encierra varios acordes, todos son opcionales, cada uno con su paréntesis ("(A  D  A  F#m)" → "(A) (D) (A) (F#m)"); los pegados ("D(F#m)", "(Am)C9", "(Am-)G") se separan. Cambian 50 Word (cómo queda cada uno en `referencia/revision-canciones-2026-11-28.md` §6). Probado a 375 px con transporte, con una vista previa de la conversión nueva sobre los datos de PRUEBA. **Falta (Lautaro):** corregir en el Word Clamo a Cristo [C] (renglón 50, la F fuera del paréntesis) y Ya no soy esclavo [Bb] (renglón 31, paréntesis sin cerrar), más los errores de §3; reimportar PRUEBA una vez.
- **Acordes que se veían como texto (28-11, v71 / @45, conversor 15)** — Se reconocen, transportan y alinean "7M", "7dim", "7aug5", "E7(#9)" y las barras de tiempo "/": mejoran 12 Word. Probado a 375 px con una vista previa de la conversión nueva sobre los datos de PRUEBA. **Falta (Lautaro):** reimportar PRUEBA; corregir en el Word los acordes que no son válidos (lista en `referencia/revision-canciones-2026-11-28.md` §3) y volver a reimportar.
- **Clamo a Cristo en la reunión Bautismo (28-11)** — Hecho (motor @43/@44): la reunión guardaba sus partes de la conversión vieja; el motor las pone al día al leer (SPEC §5). Conversor 14 corrige 7 Word (títulos con acordes seguidos de otro título; títulos con espacios adelante). Revisión de todas las canciones contra sus Word: `referencia/revision-canciones-2026-11-28.md`. **Falta (Lautaro):** reimportar PRUEBA. (Los acordes como texto: ver la entrada de arriba.)
- **Edición de letra y acordes por parte** — Hecho (v56/v57): editor por parte entera, vista previa con avisos, todas las apariciones, "Restaurar", "Versiones anteriores". **Falta:** OK de Lautaro en el celular; probarlo en un medley.

## Cerrado (sin nada pendiente)
- v89 Historial como botón flotante (visto en el celular por Lautaro, 30-11).
- v87 Versión junto a "Actualizado…" (visto en el celular por Lautaro, 30-11).
- v69 Títulos de la planilla y ocultos (motor @42; reimportado y Drive limpio).
- v67 Agrupación automática por título (`js/grupos.js`: `CONSERVA`, `OCULTAS`, `TITULOS`).
- v55/v59 Etiquetas Tono original / habitual / registrado.
- v60–v65 Títulos con [ ] y aclaración en el mismo renglón (falta solo ver la impresión en el diálogo real, en §2).
- Digno → "Elevation Worship" (correcciones.json de PRUEBA, reimportado).
- v63/v64 Impresión compacta (199 canciones entran en una hoja).
- Base visual: Zafiro elegido como principal; Escenario y Cuaderno como temas (v81–v82).

## 2. Probar (Lautaro)
- v82 (en el Samsung y en la tablet): Ajustes → "Tema": tocar Escenario y Cuaderno, pasar las 6 tarjetas con el dedo, "Cancelar" y "Aplicar". En una canción, A− hasta el tope (el botón se apaga) y un A+ tiene que agrandar enseguida; lo mismo arriba.
- v81: una canción en Músico a la distancia del atril en cada tema (acordes contra letra).
- PWA instalada: cerrar del todo y abrir → Inicio; recargar en una subpantalla → se queda ahí.
- v75: atrás del celular en cada pantalla (sube un nivel; desde la próxima reunión abierta en el Inicio vuelve al Inicio); Historial cuando haya reuniones pasadas.
- v75: nombre del PDF en el diálogo real (iPhone, Android y compu): "Bautismo - 29-11-2026" y "Título [tono]".
- v75, a prueba: impresión más grande en papel (reunión Bautismo y alguna canción suelta). Si no gusta, `IMPRESION_GRANDE = false` en `js/app.js`.
- v75: las 35 canciones de la lista de §4 en el celular, en Músico.
- v77: abrir la PWA por segunda vez → el Inicio aparece al instante. Cambiar algo de una reunión desde otro celular y abrir la app en esa reunión → a los 1–2 s se ve el cambio sin moverse de lugar.
- v77: con una versión nueva publicada, "Actualizar" en Ajustes la trae en el momento (la app se recarga en Ajustes).
- v79 (en el Samsung, Chrome y la PWA instalada): volver con la flecha y con el botón atrás desde una canción a la lista, de la lista al Inicio, de una canción a la reunión y de la reunión al Historial → al terminar no tiene que aparecer ni un instante la pantalla que se cierra. Que se sientan suaves (sobre todo abrir y volver). Si no convencen: `const ANIMACIONES = false;` arriba de todo en js/app.js las apaga todas.
- v80 (en el Samsung y en la tablet): abrir y cerrar una hoja (tono, un dato sin cargar) → sube con el fondo oscureciéndose y al cerrar baja sin volver a aparecer. En el editor de una reunión: ▲▼, arrastrar, ✕, deslizar para borrar y agregar → las filas se deslizan a su lugar; la agregada queda resaltada un instante; el ✓ arriba al guardar. Transportar en la reunión → el recuadro del tono cambia con un fundido. Cambiar el tono o el orden de una reunión desde otro celular mientras se la mira → lo que cambió se resalta y la pantalla no se mueve.
- v78 (animaciones, en el celular y en la tablet): abrir una canción desde la lista o desde la reunión y los accesos del Inicio → crece desde lo tocado; volver → se achica hacia la misma fila y la lista queda donde estaba. Entrar a una reunión y Siguiente / Anterior → de costado. Cantante ⇄ Músico → los acordes se funden y la letra se acomoda sin salto. Transportar → fundido rápido de los acordes. Tocar rápido dos veces seguidas (por ejemplo, volver apenas abre) no tiene que trabar ni cerrar la app. Con "reducir movimiento" activado en el teléfono no se mueve nada.
- Ingreso con Google desde "Iniciar sesión" en Ajustes.
- ✎ de admin en datos que ya tienen valor (intérprete, tono original, BPM).
- Impresión de una reunión con nombre sin fecha ("Bautismo - dd-mm-aaaa") y de una canción de más de una hoja (nombre repetido en cada hoja), en el diálogo real.

## 3. Word (Lautaro)
- **Corrección de los Word (29-11):** 52 Word corregidos, subidos y reimportados en PRUEBA (29-11); revisados en la app: reuniones bien. **Falta (Lautaro):** 7 arreglos chicos en los Word (Because He lives [E] dice [A] en el título; Dios ha sido bueno [F] "(Sube a G)"; Oh tu fidelidad (Majo Solis) "(Sube a C#)"; Intro de Todo se lo debo a Él; "PUETE" en Clamo a Cristo; llaves y flechas en Digno de gloria y Mi vida eres Tú), en `referencia/correcciones-word.md`, "Después de reimportar"; después, reimportar.
- Carpeta Revisar (7 Word, no se suben todavía): Al que está sentado en el trono [B] y [C], Solo hay uno [C] (sin cambios); No me soltarás [B] (renglones 3, 6 y 38); Ven ante Su trono [Eb] (ver cómo quedó); Roca firme [Bb] (renglón 44, "Tag X3"); Tal como soy [D] (`[Coro (solo teclado)]`: la app lo muestra como una parte propia con su letra, está bien).
- Pendiente de decisión: Agnus Dei [G], ¿igualarlo a [A] llevado a G?

## 4. Próximo
- **En espera (decisión de Lautaro, 29-11):** deslizar el dedo para pasar de canción dentro de la reunión.
- Mediciones cerradas de animaciones y velocidad (v75-v80): `referencia/mediciones.md`.

- **Renglones de acordes largos en Músico (visto el 29-11; resuelto en parte en v75 y v76):** a 375 px, 35 Word tenían algún renglón que no entraba con la letra al mínimo (11 px). En tablet horizontal, 2 (Con mis manos levantadas, Word 2, y Mi vida eres Tú).
  - **Ahora pasan abajo, cortados en la "|" (7):** Al estar aquí [Intro]; Al que es digno [Intro 1]; Este es mi deseo (Andrea Francisco) [Final]; Exáltale [Intro]; Gracias Dios [Intro]; Hermoso Nombre + Eres Digno De Adorar + Te Exaltamos [Interlude]; Lo harás otra vez [Instrumental] (las 2 veces).
  - **Sin "|": desde v76 se cortan en el guion (5 Word, probados a 375 px; falta mirarlos en el celular):**
    - Al que es digno [Coro]: `Am/F – G/F – G/E - C/A - Am/F – G/F – G/E - Bb/G-C7/F#`
    - Con mis manos levantadas (el 2º Word, en E) [Intro]: `Eadd9 - B/D# - D - A/C# - Eadd9 - B/D# - F#m7 - B/D#`; [Inter]: `Bm/G – A/G – A/F# – D/B – G/E – D/F# – D/B – Faug/B – F#aug/G#`
    - Con mis manos levantadas (Simple), los 2 Word [Intro]: `Eadd9 - B/D# - D - A/C# - Eadd9 - B/D# - F#m7 - B/D#`
    - Este es mi deseo (Hillsong) [Outro]: `C - D/C - Bm7 - Em7 - C - D/C - Bm7 - C/D - G`
    - Suenen dulces himnos [Inter]: `(C#/Eb)-(Ab7)-(C#7)-(Ab7)-(C#7)-(Ab7)-(Eb)`
  - **No se tocan, los revisa Lautaro (3 Word):** Al que está sentado en el trono (Edgar) [INTRO] (tiene "|"); Alabaré al Señor (Anástasis), los 2 Word [Inter 2].
  - **Otros, no son de solo acordes (20 Word, sin cambios):** renglones de letra con acordes o de acordes con texto que se deslizan de costado: Alabadle [Verso 1]; Con mis manos levantadas (Simple), los 2 Word [Coro]; Con tu sangre, los 2 Word [Estrofa] y [Coro]; Digno de gloria [Coro] (acordes con "x2"); Eres mi amigo fiel [Coro 2]; For the Lord is good [Coro]; Lavado [Estrofa 2]; Mi vida eres Tú [CORO], [Verso 2] y [Coro] (acordes con texto); No hay otro nombre [Puente]; Perfume a tus pies [Coro]; Por su gracia [Estrofa 1]; Tus cuerdas de amor (Julio Melgar) [PreCoro]; Tus cuerdas de amor (Lowsan Melgar) [Estrofa 2]. Y un acorde al final de un renglón de letra que sobresale unos píxeles: Den gracias a Dios; Hermoso nombre (los 3 Word); No me soltarás; Ya no soy esclavo (los 2 Word).

## 5. Después
- "Pendientes de revisión" / "Sugerir corrección" (bandeja por iglesia; canción nueva; antes/después; aprobar o rechazar con motivo).
- Importación en dos botones: "Agregar canciones nuevas" y "Revisar cambios en la carpeta".
- Desplegable B1 ("Ver tonos de:") en la planilla, desde `Personas!A2:A`.
- Carga automática de intérpretes, con control de Lautaro.
- Limpieza del Drive con `referencia/tareas-drive.md`.
- Pulido fino y animaciones, después de domingos reales.
- Pasar a estable con IBSI (`registrarIBSI()`), con aprobación.

## Revisar (a mano, en los Word; nada de esto frena lo próximo)
- Agrupación: los Word del tipo "acorde distinto por error del Word" (Agnus Dei, Alabaré al Señor, Anclado en la roca, Because He lives, Digno (Elevation), Digno es el Señor, Hermoso - No volveré atrás, No hay lugar más alto, Oh tu fidelidad (Majo Solis), Roca firme, Solo hay uno, Toma tu lugar, Tu mirada + Temprano, Una vez, Ven ante Su trono) ya están agrupados; el acorde exacto está en `referencia/agrupacion-por-tono.md`. Algunos pueden ser lecturas del conversor: mirarlos antes de tocar el Word.
- `temprano-yo-te-buscare-2`: en el Word los acordes no caen sobre la sílaba (por ejemplo, "Oh! tu diestra me ha sostenido" con G/E y C/A al principio, y "Porque tu diestra" con C y Am corridos). En la versión 1 están bien.
- `anclado-en-la-roca-yahweh-2`: revisar de qué archivo sale el -2 (posible duplicado). Hoy figuran "Anclado en la roca (YAHWEH) [B]" y "[C]".
- "Inter (E B/G#m B)(…)": el bajo "G#m" no es un acorde válido, así que esa línea no se toma como título con acordes. Probable error de tipeo en el archivo.
- Nos unimos al cielo [G] tiene solo [Coro]: bien si la canción es solo eso. (En el monte Calvario [C]: corregido y subido el 29-11. Ven ante Su trono [Eb]: corregido, en la carpeta Revisar.)
- Word repetidos para borrar del Drive (lo hace Lautaro, cuando quiera): lista en `referencia/tareas-drive.md`, sección 2a. La app agrupa sola por título: no hay que tocar código.
- "Interlude 2" + "(Chorus)" en "Because He Lives" y "Coro 2" + "(final)" en "Jesucristo basta": el paréntesis queda como aclaración del título de arriba, no como parte nueva. Confirmar que es lo que se quiere.
- "Al estar aquí": el segundo "Verso 1" trae "(Baja a F#)" y además el último renglón con otros acordes; se muestra tal cual. Decidido: Lautaro lo corrige en el Word más adelante; la app no tiene una regla especial.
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
