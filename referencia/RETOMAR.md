# Retomar (23-12-2026)

- **App:** v302 (`sw.js` VERSION v302-2026-12-25), rama `desarrollo`.
- **Motor PRUEBA:** @179 (`js/config.js` versionMotor.prueba). El estable no se tocó.
- **Último cambio de código:** v302 velocidad del motor (lee y escribe junto, caché renovada cada 4 h por `calentarCache`, un solo `a=todo` al abrir) y la fila de la reunión en un renglón a 360; v301 las fechas nunca se cortan (`cuidarFechas`) y "Ya existe" con el intérprete entero; v300 Usuarios: eliminar en ~6 s (antes 25-30) sin "Sin respuesta" si se hizo, y el detalle al instante; v299 textos 47 y 50 de Cargar canción (el intérprete largo se corta con "…"); v298 textos 28 y 66, y "Enviar prueba" distingue sin anotar de vencido; v297 124 textos acortados a un renglón y marcados; v296 elección Cantante/Músico, marca `data-1r` y su prueba, y Política de privacidad; v295 Usuarios: detalle de cada cuenta (Dueño y Admins), quitar un instrumento y eliminar la cuenta (Dueño); v294 Editar reunión en apartados (índice, Datos, Canciones, Banda, Playlist), pruebas sin internet y capturas con nombres borradas; v293 pregunta por las notificaciones una vez por cuenta, texto de la invitación, banda alineada y repo sin datos personales; v292 cuentas con perfil completo y email si se repite el nombre, avisos guardados 7 días, aviso en Inicio sin celular registrado; v291 banda: los borrados no vuelven (pendiente en el celular, flush en el motor) y vincular une; v290 notificaciones (token re-enviado al abrir, interruptor según el motor, pushlog, Enviar prueba) y banda que junta cambios con quién edita en el historial; v289 invitaciones al instante y borrar, autocomplete off; v288 confirmaciones en la fila; v287 avisos de abajo (OK, deslizar, sin tapar barras, uno a la vez) y borrar reunión sin "ya no existe"; v286 foto de la banda al registrar (columna "banda registrada (JSON)"), Banda en el historial y Mi registro con Dirigiste/Tocaste; v285 Banda → Persona en una hoja. Pruebas: 72, todas pasan.

## Hecho (v265–v281)
Escala de espacios, encabezado fijo, Borrar en ⋯, pestañas y ancho en la compu, director ↔ cuenta y disponibilidad, Directores como lista, molde de diálogos, sin controles nativos, tonos por persona, Ajustes en apartados, Mi registro (motor @149), recuadro de la ficha sin "sin registrar quién", privacidad al final de Ajustes, invitaciones + Completá tu perfil + aviso "se unió" (motor @150). Detalle en SPEC §0.

## En curso
- Nada a medias en código.

## Falta probar en el celular (el Dueño)
v302 abrir la app, guardar una reunión, Usuarios y la fila de botones de la reunión · v301 fechas enteras y "Ya existe" · v300 Usuarios: eliminar y abrir el detalle · v299 textos de Cargar canción · v298 últimos textos y "Enviar prueba" · v297 124 textos en un renglón · v296 textos en un renglón y privacidad · v295 Usuarios: detalle, quitar instrumento, eliminar cuenta · v294 Editar reunión en apartados · v293 "¿Activar notificaciones?" (una vez) y texto de la invitación · v292 avisos guardados y aviso en Inicio · v291 borrados de la banda · v290 notificaciones y banda sin pisarse · v289 invitaciones y autocompletar · v288 confirmación en la fila · v287 avisos y borrar reunión · v286 banda en el historial y Mi registro · v285 hoja de Persona · v284 ya en la banda · v283 aviso pendiente → reemplazado al elegir · v282 instrumento al unirse (uno / varios / Ahora no, aviso que abre la banda) · v281 invitaciones con cuentas reales (nueva y vieja, notificaciones, Anular) · v280 privacidad abajo · v279 recuadro de la ficha · v278 Mi registro con cuenta real (y Dueño, y cuenta sin vincular) · v277 Ajustes en apartados · v276 tonos por persona · v275 hojas de elegir y calendario · v272–v274 diálogos y vincular · v265–v271 · v256–v264 (pestañas, deslizar, Directores, notificaciones). Lista y demás pendientes en `PENDIENTES.md` §1 ("v245–v291").

## Pendientes principales
Medidor temporal (sacarlo cuando la navegación ande bien en el celular) · velocidad al guardar · reimportar los Word (IMPORT_V) y revisar El victorioso y Santo · canciones a corregir a mano · 9 Word sin fila · renombradas · stash@{0} (decidir) · al pasar a estable, motor y app juntos.

## Reglas (CLAUDE.md y acordadas)
- Respuestas en español y cortas.
- **Topes de 5 min:** todo comando lleva `timeout -k 10 300 …` (también node y python). Nada de esperas sin tope. Si se corta, avisar al Dueño.
- **Pruebas con Chrome:** la salida va a un archivo (no `| tail`), y después se cierran los Chrome sin ventana.
- **Datos frescos:** diagnosticar PRUEBA pidiendo al motor `a=todo&fresco=1`; nunca concluir de copias locales viejas (si se usa una, decir de qué hora es).
- **CONV_V:** todo cambio en `motor/Convertir.js` sube `CONV_V` en `motor/Importar.js`.
- Sin reintentos que tapen fallas; todas las pruebas antes de cada push; VERSION de `sw.js` en cada cambio publicado; nada a `main`, la planilla real ni IBSI sin pedido; `stash@{0}` no se borra ni se aplica.
