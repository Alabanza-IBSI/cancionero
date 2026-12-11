# 14. Historia y decisiones

[← Índice](README.md) · [Siguiente: Glosario →](15-glosario.md)

La fuente de verdad de las decisiones es **[SPEC §0, "Registro de decisiones"](../../referencia/SPEC.md#0-registro-de-decisiones-leer-primero-en-cada-sesión)**: una línea por decisión, con fecha, la más nueva arriba. Lo que está ahí ya se decidió: no se vuelve a preguntar. Toda decisión nueva se anota ahí (§0.1).

## Resumen por etapas

| Fechas | Etapa | Qué quedó decidido (resumen de SPEC §0) |
|---|---|---|
| 26-11 a 28-11-2026 | Inicio y prototipo | Proyecto creado desde `referencia/` (SPEC, prototipo, `convert.py`). Lógica musical, motor multi-iglesia, conversor en Apps Script, reuniones con clave, arreglo por reunión, tono por parte y Modulante. Reglas cerradas: **versiones** (mismo título = misma canción; versiones solo por intérprete o variante con nombre), **intérprete: manda la planilla**, tono que se muestra (original → habitual → registrado), paréntesis = opcional, "(Sube a X)" → indicador, el tono lo manda el primer renglón, no se renombran archivos en Drive. |
| 29-11-2026 | Navegación y velocidad | Inicio como pantalla de apertura, navegación por niveles, versiones en filas, impresión grande, mostrar lo guardado y pedir lo nuevo por detrás (v77), animaciones (v78-v80). |
| 30-11-2026 | Pulido | Tema **Zafiro** principal; Escenario y Cuaderno como temas (v81-v83); atrás que cierra lo de encima (v84); repo movido a la organización **Alabanza-IBSI**; ▶ Escuchar con YouTube y Spotify; **candado `SOLO_PRUEBA`** (@54). Se diseña la etapa de **carga de canciones, roles y revisiones** (SPEC §13): se publica primero y se revisa después. Fases 1-6: roles, Cuentas, permisos y avisos, armador, Pegar todo, Publicar. |
| 01-12-2026 | Revisiones y Word | Revisiones pendientes, **Word al aprobar** con el formato de los Word de la iglesia, borrar canciones (Word a la papelera), links con dueño, tono sugerido por persona. |
| 02-12 a 05-12-2026 | Editar canciones y planilla | Editar letra y acordes desde la lista (Dueño/Admin al Word, Usuario sugiere), editar el Word desde la app es de uso cotidiano, renombrar, varias versiones en la planilla, **la app alimenta la planilla** (solo PRUEBA), datos de Usuarios a revisión, cada publicación sube `VERSION`. |
| 06-12 a 08-12-2026 | Reunión y carga desde páginas | Notas de la reunión y dinámicas, barra de pestañas abajo e Inicio con Novedades, cargar desde La Cuerda / Cifra Club / Ultimate Guitar, Compartir → Cancionero, acordes entre barras (conversor 18), **editar = cargar**, importar en segundo plano. |
| 09-12 a 10-12-2026 | Usuarios (PLAN-usuarios.md) | Sesión de 60 días con llave del motor, app publicada en Google (Producción), Mi perfil, a=cuenta y a=todo (un pedido), banda, grupos de notas (conversor 19), **notificaciones** con agrupado de 3 min, playlist, desplazamiento automático, **diagrama del acorde** (piano, guitarra con chords-db, bajo), guardar en el **mismo** Word (Drive v3), "orden modificado" solo a propósito, deslizar entre pantallas, notas "Solo para mí", Deshacer/Rehacer (v210). |

Documentos de diseño relacionados: `referencia/PLAN-usuarios.md` (fases de usuarios), `referencia/PLAN-cargar.md` (cargar desde páginas), `referencia/acordes-inventario.md` (diagramas). Estado y pendientes: [PENDIENTES.md](../../PENDIENTES.md).

## Registro de versiones de la app

Generado del historial de git: el **primer commit** que menciona cada versión `(vNNN…)` en su mensaje, con la versión del motor de PRUEBA si el mensaje la nombra (`@N`). Las versiones `-prueba-cargar`/`-prueba-guia` de ramas de prueba no están. Versiones anteriores a la v49 no se nombraban en los mensajes de commit. Total: 293 commits al 11-12-2026. Para el detalle de cada una, ver SPEC §0 o `git show <commit>`.

| Versión | Fecha | Motor | Commit | Mensaje |
|---|---|---|---|---|
| v49 | 2026-11-27 |  | 6837241 | Etapa E en la iglesia de prueba: los coros de "Hay poder" en otro tono ya no salen como variantes; con solo tonos por parte la lista dice "tonos po… |
| v50 | 2026-11-27 |  | bfc70d5 | Acordes de los músicos en la reunión (✎ por parte: editar sobre la letra, nombre, historial y "Restaurar acordes"), la vista con esos acordes, "Com… |
| v51 | 2026-11-27 |  | 7ebc40a | Acordes de los músicos: un solo ✎ junto al nombre de la canción abre el modo edición (barra con "Listo", partes tocables, "editada · nombre"); se s… |
| v52 | 2026-11-28 |  | 88d92ac | Ficha: editar intérprete, tono original y BPM (confirmación, nombre e historial con fecha y hora; motor editarDatos → Datos/datos-canciones.json); … |
| v53 | 2026-11-28 |  | a6244bd | Cambios del ensayo sin nombre (solo esa reunión); datos de la canción: vacío lo completa cualquiera, con valor solo el admin; barra Actualizar solo… |
| v96 | 2026-11-30 | @55 | b765a5f | Fase 1 roles (v96, motor de PRUEBA @55): Dueño, Administrador y Usuario en el motor (miRol, verificarDuenio_, nombrarDuenio); Ajustes según el rol;… |
| v99 | 2026-11-30 | @56 | 4eeb78e | Fase 2 Cuentas (v99, motor de PRUEBA @56): pestaña Cuentas en la planilla, lista del Dueño en Ajustes con la casilla Administrador. SPEC §0 y §13.1… |
| v100 | 2026-11-30 | @57 | 97102c7 | Cuentas más rápidas (v100, motor de PRUEBA @57): token verificado en caché, filas de Cuentas en caché, lista guardada en el teléfono. SPEC §0, PEND… |
| v101 | 2026-11-30 | @58 | ae8e079 | Fase 3 permisos y avisos (v101, motor de PRUEBA @58): borrar reuniones sin clave solo el Dueño; avisos al Dueño cuando un Administrador cambia un d… |
| v102 | 2026-11-30 |  | 0c47589 | Fase 4 armador por partes (v102): Cargar canción con datos, partes, Repetir parte, arrastrar y vista previa Músico/Cantante; borrador en el teléfon… |
| v103 | 2026-11-30 |  | 1a4a673 | Armador (v103): tono sugerido con todos los acordes (puntaje del motor, 84 % en PRUEBA) y veces a mano de 1 a 99. Pruebas en tonos.test.mjs. SPEC §… |
| v104 | 2026-11-30 |  | 95731b8 | Fase 5 Pegar todo (v104): la canción entera se parte en partes con las reglas del conversor; resumen, vista previa y Corregir partes. Pruebas en co… |
| v105 | 2026-11-30 | @60 | 11687a2 | Fase 6 Publicar (v105, motor de PRUEBA @60): el motor convierte la carga con el conversor de los Word y la publica con la marca Nueva · sin revisar… |
| v106 | 2026-11-30 |  | 807deb4 | Publicar: aviso de tono (v106): si el tono elegido no es el de los acordes, pasar los acordes, publicar igualmente o seguir revisando. SPEC §0, PEN… |
| v107 | 2026-11-30 | @61 | b3b9f74 | Pegar desde páginas de acordes (v107, motor de PRUEBA @61): caracteres invisibles, acordes con º, (5-) → (b5); avisos plegados debajo de la vista p… |
| v108 | 2026-11-30 |  | e40d193 | Cargar canción (v108): renglones seguidos de solo acordes se juntan en uno con / (intro, interludio, final). SPEC §0, PENDIENTES |
| v109 | 2026-11-30 |  | 721b1e1 | Tono sugerido en canciones que modulan (v109): tono de inicio por las primeras partes (251/290, 87 %); aviso con el recorrido y cada parte transpor… |
| v110 | 2026-11-30 |  | 3f0a482 | Cargar canción: flecha de subida (v110): la vista previa marca la parte que cambia de tono y lo publicado lleva la secuencia en el título ([D - Eb]… |
| v111 | 2026-12-01 |  | 7df8ebe | Hoja (v111): los renglones de acordes con / no achican la hoja (se cortan después). SPEC §0, PENDIENTES |
| v112 | 2026-12-01 | @62 | db4affb | Borrar canción y pedidos de borrar (v112, motor de PRUEBA @62): Dueño y Administrador borran (Word a la papelera del Drive); el Usuario pide que la… |
| v113 | 2026-12-01 | @63 | 573c085 | Quien cargó una canción la puede borrar mientras esté sin revisar (v113, motor de PRUEBA @63). SPEC §0 y §13.1, PENDIENTES |
| v114 | 2026-12-01 |  | a28dcdd | Borrar canción (v114): sin la frase 'Después la podés volver a cargar.' |
| v115 | 2026-12-01 |  | 313b71a | Nombres de parte unificados al pegar (Estrofa, Precoro, Coro, Puente, Inter; Tag tal cual) y texto de Cargar canción (v115). SPEC §0, PENDIENTES |
| v116 | 2026-12-01 |  | cc33d56 | Pegar: Primera estrofa / Segundo verso también → Estrofa (v116). SPEC §0, PENDIENTES |
| v117 | 2026-12-01 |  | 63df27e | Flecha de cambio de tono en pastilla; con flecha, los acordes del título van abajo (v117). SPEC §0, PENDIENTES |
| v118 | 2026-12-01 | @64 | c69fd1d | Fase 7: Revisiones pendientes (v118, motor de PRUEBA @64): aprobar, corregir y rechazar cargas; numerito en Ajustes; Mis canciones cargadas. SPEC §… |
| v119 | 2026-12-01 | @65 | 180dd0a | Fase 8: Word al aprobar en Letra y Acordes (v119, motor de PRUEBA @65). SPEC §0 y §13, PENDIENTES |
| v120 | 2026-12-01 |  | ae19d6c | Canción abierta desde Revisiones vuelve a Revisiones; botón Revisiones con estilo (v120). SPEC §0, PENDIENTES |
| v121 | 2026-12-01 | @66 | 9b64b0a | Word al aprobar con el formato de los Word actuales (Times New Roman, acordes naranja en negrita); aprobar más rápido (v121, motor de PRUEBA @66). … |
| v122 | 2026-12-01 | @67 | 60123ee | Word al aprobar: Intro/Inter/Final con acordes al lado, acorde y letra juntos al cambiar de hoja, modulación en el título y (Sube a X) (v122, motor… |
| v123 | 2026-12-01 |  | 1076ad8 | Fase 9: reuniones con una canción borrada o rechazada: se quita y avisa con un cartel cerrable (v123). SPEC §0 y §13, PENDIENTES |
| v124 | 2026-12-01 |  | fddfffb | Tono sugerido por persona al armar una reunión: la última vez que quien dirige hizo la canción (v124). SPEC §0, PENDIENTES |
| v125 | 2026-12-01 |  | f2790a3 | Tono sugerido: dice "Última vez en G (fecha)", sin el nombre de quien dirige (v125). SPEC §0, PENDIENTES |
| v126 | 2026-12-01 | @69 | defa223 | Links de YouTube y Spotify desde Datos de la canción (v126, motor de PRUEBA @69). SPEC §0, PENDIENTES |
| v127 | 2026-12-01 | @70 | 87f2981 | Links con dueño: solo quien lo cargó o un admin lo cambia; los demás piden el cambio (v127, motor de PRUEBA @70). SPEC §0, PENDIENTES |
| v128 | 2026-12-01 | @71 | 48709a1 | Links desde el botón ▶ Escuchar / + Link del encabezado, fuera de Datos de la canción; quién lo cargó solo en el historial (v128, motor de PRUEBA @… |
| v129 | 2026-12-01 |  | 05312fd | Canciones: flecha para volver arriba (v129). SPEC §0, PENDIENTES |
| v130 | 2026-12-01 |  | f958913 | Volver arriba: centrada abajo del buscador (v130). SPEC §0, PENDIENTES |
| v131 | 2026-12-01 |  | 62f2cfa | Volver arriba sin el borde de botón del navegador (v131). SPEC §0, PENDIENTES |
| v132 | 2026-12-01 |  | 08e99cb | Cargar canción: botón Cancelar que borra todo y vuelve a Canciones (v132). SPEC §0, PENDIENTES |
| v133 | 2026-12-01 |  | 3337960 | Cancelar sin preguntar si no hay nada escrito (v133). SPEC §0, PENDIENTES |
| v134 | 2026-12-01 |  | da99a29 | Versión sin paréntesis ya no se esconde dentro de otra con paréntesis (v134). SPEC §0, PENDIENTES |
| v135 | 2026-12-01 |  | 2077947 | Paréntesis de la versión al lado del título en las listas (v135). SPEC §0, PENDIENTES |
| v136 | 2026-12-01 |  | 69ab17c | Canción: flecha de volver flotante al bajar (v136). SPEC §0, PENDIENTES |
| v137 | 2026-12-01 |  | c6b73a0 | Tono original menor se toma como su relativa mayor (v137). SPEC §0, PENDIENTES |
| v138 | 2026-12-01 |  | c998f8c | Tonos menores se muestran en menor (Am), no la relativa (v138). SPEC §0, PENDIENTES |
| v139 | 2026-12-01 |  | e7fb124 | Datos de la canción ya no se pisan con una respuesta vieja del motor (v139). SPEC §0, PENDIENTES |
| v140 | 2026-12-01 |  | 7244a5a | Datos de la canción compartidos entre los Word del mismo grupo (v140). SPEC §0, PENDIENTES |
| v141 | 2026-12-02 |  | 59b7131 | Intérprete con la misma letra en toda la lista (v141). SPEC §0, PENDIENTES |
| v142 | 2026-12-02 |  | d7cab64 | Reuniones: sin 'domingo' fijo en el aviso vacío (v142). SPEC §0, PENDIENTES |
| v143 | 2026-12-02 | @72 | be00f09 | Editar la canción desde la lista: Dueño/Admin guardan en el Word, Usuario sugiere (v143, motor de PRUEBA @72). SPEC §0 y §13.6, PENDIENTES |
| v144 | 2026-12-04 |  | f805a45 | Aviso antes de guardar en el Word cuando cambia un detalle (v144). SPEC §0 (editar Word desde la app es cotidiano), PENDIENTES |
| v145 | 2026-12-05 | @74 | 212dad4 | Cambiar el nombre de una canción con Word (v145, motor de PRUEBA @74). SPEC §0, PENDIENTES |
| v146 | 2026-12-05 | @75 | 9a4a222 | Planilla sin Confianza: el BPM de la fila cuenta siempre; columnas por encabezado (v146, motor de PRUEBA @75). SPEC §0 |
| v147 | 2026-12-05 | @76 | 2083752 | Varias versiones de la planilla con un solo Word (v147, motor de PRUEBA @76). SPEC §0 |
| v148 | 2026-12-05 |  | c0dbc39 | Datos de la canción: abrir cualquier Word de la misma versión en otro tono (v148). SPEC §0 |
| v149 | 2026-12-05 | @78 | b8b8ad6 | Tono escrito como la planilla en la lista; Actualizar relee los datos de la app (v149, motor de PRUEBA @78). SPEC §0 |
| v150 | 2026-12-05 | @79 | acc2e65 | La app alimenta la planilla de PRUEBA: datos de Dueño/Admin, versiones y fila nueva al aprobar (v150, motor de PRUEBA @79). SPEC §0 |
| v151 | 2026-12-05 | @80 | b81b6dd | Datos de un Usuario a revisión: aprobar los escribe en la planilla, rechazar los borra (v151, motor de PRUEBA @80). SPEC §0 |
| v152 | 2026-12-05 | @81 | f592da4 | Un Usuario corrige su dato pendiente de revisión (v152, motor de PRUEBA @81). SPEC §0 |
| v153 | 2026-12-05 |  | e3049ed | Búsqueda: primero por nombre, después solo por letra, con una línea entre los dos grupos (v153) |
| v154 | 2026-12-05 |  | 03da1d7 | Sube la versión para que llegue el arreglo de la línea (v154) |
| v155 | 2026-12-06 |  | d5561de | Corregir una carga: el aviso de nombre repetido no cuenta la misma canción (v155) |
| v156 | 2026-12-06 | @82 | c2d27db | Notas de la reunión (plegables, con ojito) y dinámicas por canción en la app; motor de PRUEBA @82 las guarda (v156) |
| v157 | 2026-12-07 |  | 122c8be | Barra de pestañas abajo, Inicio con novedades, pantalla siempre encendida, pedal y deslizar entre canciones de la reunión (v157) |
| v158 | 2026-12-07 |  | 5611a88 | Barra de pestañas más baja; Historial y avisos flotan arriba de la barra (v158) |
| v159 | 2026-12-07 |  | 4a9d376 | Cambiar de pestaña desliza la pantalla de costado según el orden de la barra; la barra queda quieta (v159) |
| v160 | 2026-12-07 | @83 | 11aaf5e | Novedades compartidas (3 días) desde el motor, mantenimiento (v160, motor @83) |
| v161 | 2026-12-07 |  | c45db2c | Pantalla siempre encendida: switch en vez de casilla (v161) |
| v162 | 2026-12-07 |  | d382e5d | Sin recuadro de toque ni selección de texto en botones (v162) |
| v163 | 2026-12-07 |  | db7a3bf | Sin selección de texto en toda la app, salvo campos de escritura (v163) |
| v164 | 2026-12-08 |  | 46df49e | Datos de la canción: sin la fila Word de otros tonos, una sola versión por canción (v164) |
| v165 | 2026-12-08 |  | 1c1a05c | Cargar desde La Cuerda, Cifra Club y Ultimate Guitar, Compartir → Cancionero, teclado y una sola dinámica por parte (v165) |
| v166 | 2026-12-08 |  | 52222ad | Acordes entre barras (/B-E-F#-G#m-F#-B/) se leen como acordes: en azul y transportables (v166). Motor con la misma regla, sin subir. SPEC §0, PENDI… |
| v167 | 2026-12-08 | @85 | 6e59f81 | Editar una canción con el editor de la carga; importar en segundo plano con aviso de progreso y tiempos del motor (v167, motor de PRUEBA @85) |
| v168 | 2026-12-08 | @86 | 89fd073 | Aviso de importar chico, arriba y con los colores del tema; importar guarda solo lo que cambió (v168, motor de PRUEBA @86) |
| v169 | 2026-12-08 |  | cb1b6b9 | Pie de la canción en reunión con '1 de 3', anterior y siguiente con su tono; Escenario y Cuaderno: lo elegido se distingue y sombras propias (v169) |
| v170 | 2026-12-08 |  | 52ca047 | Interruptor apagado de Ajustes con borde visible en los tres temas, claro y oscuro (v170) |
| v171 | 2026-12-09 | @87 | 4ae3189 | Sesión que no se cierra: llave del motor de 60 días (tope 1 año), convive con el token de Google; el Dueño ve y cierra sesiones (v171, motor de PRU… |
| v172 | 2026-12-10 | @88 | 429a42d | Sesiones abiertas: 'Este dispositivo' y confirmación al cerrar; token de Google directo hasta el 24-12-2026, después solo la llave (v172, motor de … |
| v173 | 2026-12-10 |  | 3ceb339 | Política de privacidad dentro de la app, enlazada desde Ajustes (v173, fase 2) |
| v174 | 2026-12-10 | @89 | 199f906 | Mi perfil en Ajustes: nombre para mostrar e instrumentos, guardado en el motor por iglesia; contacto de privacidad nuevo; app publicada en Google (… |
| v175 | 2026-12-10 |  | e689193 | Ajustes: Mi perfil arriba, secciones separadas por línea, Sesiones antes de Cuentas, chips más prolijos y Actualizar siempre a mano (v175) |
| v176 | 2026-12-10 |  | c328e8a | Mi perfil: aclaración corta (v176) |
| v177 | 2026-12-10 |  | c4c7db1 | Mi perfil: instrumentos como aptitudes, solo los elegidos y + para agregar de una lista (v177) |
| v178 | 2026-12-10 |  | ade7d58 | Usuarios: pantalla propia (antes Cuentas dentro de Ajustes), con botón en Administración (v178) |
| v179 | 2026-12-10 |  | c12201d | Mi perfil: Guardar aparece solo cuando hay un cambio (v179) |
| v180 | 2026-12-10 | @90 | c160d5e | Tiempos: un solo pedido al motor para la cuenta (a=cuenta), Ajustes al instante desde el teléfono, guardar perfil y marcar admin sin esperar (v180,… |
| v181 | 2026-12-10 | @91 | 90b1d02 | Tiempos: lecturas del arranque en un pedido (a=todo), Revisiones y lo del Usuario al instante, letras de Google sin frenar el primer dibujo (v181, … |
| v182 | 2026-12-10 | @92 | 691e950 | Banda de cada reunión: sección en Editar (cuentas o nombres, Voz e instrumentos solo para esa reunión) y banda compacta en la reunión (v182, motor … |
| v183 | 2026-12-10 | @93 | 8fab831 | Grupos de notas entre paréntesis (voz del piano): "(F# B C# F#)" y "(B-F#-B)" quedan como un grupo, en su lugar sobre la letra, y se transporta cad… |
| v184 | 2026-12-10 | @94 | 6e454f3 | Conversor 19: se releen todos los Word para los grupos de notas (v184, motor de PRUEBA @94) |
| v185 | 2026-12-10 | @95 | 506f323 | Notificaciones en el celular: interruptor en Ajustes, Firebase, avisos al sumarte a la banda o cambiar una reunión donde estás, agrupados (v185, mo… |
| v186 | 2026-12-10 | @96 | 9253e27 | Avisos agrupados al revés: esperan 3 minutos sin cambios y mandan UN aviso por reunión con todo lo que cambió (disparador por tiempo) (v186, motor … |
| v187 | 2026-12-10 |  | 7d788df | Notificaciones: al tocarla abre siempre esa reunión (app cerrada, en segundo plano o abierta); si ya no existe, Reuniones (v187) |
| v188 | 2026-12-10 | @97 | c0cf127 | Datos al día entre dispositivos: la app muestra lo nuevo aunque pida la cuenta, F5 y Actualizar traen todo fresco, el motor no guarda copias viejas… |
| v189 | 2026-12-10 | @98 | ff1e5e5 | Playlist de la reunión: campo en Editar (YouTube y/o Spotify) y botón ▶ Playlist debajo del título; columna playlist en la pestaña Reuniones (v189,… |
| v190 | 2026-12-10 |  | 5ab2ea1 | Imprimir reunión: solo las canciones; las notas de la reunión no se imprimen nunca, las dinámicas sí (v190) |
| v191 | 2026-12-10 |  | 4b58db3 | ▶ Escuchar y ▶ Playlist: con un solo link abren directo, la hoja solo con los dos; los links de la canción se cargan en Datos de la canción (v191) |
| v192 | 2026-12-10 | @99 | 3a97277 | Actualizar y F5 rápidos: el motor relee la planilla solo si Drive dice que cambió (lo que guarda el motor ya limpia su caché); por detrás, con Actu… |
| v193 | 2026-12-10 |  | 99cbf85 | Fase 6: desplazamiento automático en la canción (▶ en los controles, 5 velocidades recordadas por canción, pausa al tocar, se detiene al final y al… |
| v194 | 2026-12-10 |  | 6f98bbf | Desplazamiento automático: con la pastilla visible la canción deja espacio abajo (la última línea se lee entera al final); si se mueve la pantalla … |
| v195 | 2026-12-10 |  | 3e4139a | Desplazamiento automático: en una canción de reunión, los controles van dentro de la barra de Siguiente (en lugar de 2 de 3), sin agrandarla; fuera… |
| v196 | 2026-12-10 |  | 176115b | Desplazamiento automático: sin ✕ en la barra de Siguiente; el ▶ de arriba queda resaltado mientras está prendido y lo cierra; controles más angosto… |
| v197 | 2026-12-10 |  | 2b389e8 | Fase 7: diagrama del acorde en Músico (piano a dos manos, guitarra con chords-db, bajo), instrumento de la reunión, perfil o piano; los 401 acordes… |
| v198 | 2026-12-10 |  | 24f2513 | Diagrama del acorde: se abre solo tocando el acorde (no la letra ni el vacío); piano con la mano derecha siempre arriba de la izquierda (v198) |
| v199 | 2026-12-10 |  | 0b70a3f | Diagrama del acorde: cada acorde de un grupo entre paréntesis abre su hoja; piano X/Y con el bajo solo en la MI y el acorde X entero en la MD (v199) |
| v200 | 2026-12-10 |  | ea2043a | Diagrama del acorde: piano en posición fundamental desde la raíz; notas con # o b según el acorde (v200) |
| v201 | 2026-12-10 |  | 73663c1 | Reunión: corregir letra o acordes ya no muestra "arreglo modificado"; quedan "orden modificado" y "tonos por parte" (v201) |
| v202 | 2026-12-10 |  | 5d35c5d | Reunión: sin "tonos por parte"; "orden modificado" solo por orden o estructura, con tests de que corregir letra o acordes no lo dispara (v202) |
| v203 | 2026-12-10 | @100 | e8ea65b | Guardar en el Word: la app reintenta sola si el motor está ocupado; el "Abrir" de la planilla pasa al Word nuevo (v203, motor de PRUEBA @100) |
| v204 | 2026-12-10 | @101 | 93a58ad | Guardar en el mismo Word (Drive v3, mismo id e historial); el candado solo en los JSON (v204, motor de PRUEBA @101) |
| v205 | 2026-12-10 |  | 2cfe97c | Músico: Intro e Inter repetidos muestran sus acordes de la primera vez al lado del título (v205) |
| v206 | 2026-12-10 | @103 | 34a10e0 | Reunión: "orden modificado" solo si el orden se cambió a propósito; la reunión sigue al Word nuevo (v206, motor de PRUEBA @103) |
| v207 | 2026-12-10 |  | c438b94 | Banda: al agregar una cuenta, sus instrumentos del perfil se eligen (ninguno marcado; uno solo, directo) (v207) |
| v208 | 2026-12-10 |  | 9918f0c | Deslizar entre Inicio, Canciones, Reuniones y Ajustes (v208) |
| v209 | 2026-12-10 | @104 | fb2cc65 | Notas de la reunión "Solo para mí": solo las ve quien las escribió, con candado; no avisan ni se imprimen (v209, motor de PRUEBA @104) |
| v210 | 2026-12-10 |  | 91bce3b | Editor de canciones: Deshacer y Rehacer (↶ ↷ fijos arriba, Ctrl+Z / Ctrl+Y), lo escrito seguido en un paso (v210) |