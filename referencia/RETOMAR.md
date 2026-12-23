# Retomar (23-12-2026)

- **App:** v280 (`sw.js` VERSION v280-2026-12-23), rama `desarrollo`.
- **Motor PRUEBA:** @149 (`js/config.js` versionMotor.prueba). El estable no se tocó.
- **Último commit de código:** 717626a (Política de privacidad abajo, v280). Pruebas: 51, todas pasan.

## Hecho (v265–v280)
Escala de espacios, encabezado fijo, Borrar en ⋯, pestañas y ancho en la compu, director ↔ cuenta y disponibilidad, Directores como lista, molde de diálogos, sin controles nativos, tonos por persona, Ajustes en apartados, Mi registro (motor @149), recuadro de la ficha sin "sin registrar quién", privacidad al final de Ajustes. Detalle en SPEC §0.

## En curso
- Nada a medias en código.

## Falta probar en el celular (Lautaro)
v280 privacidad abajo · v279 recuadro de la ficha · v278 Mi registro con cuenta real (y Dueño, y cuenta sin vincular) · v277 Ajustes en apartados · v276 tonos por persona · v275 hojas de elegir y calendario · v272–v274 diálogos y vincular · v265–v271 · v256–v264 (pestañas, deslizar, Directores, notificaciones). Lista y demás pendientes en `PENDIENTES.md` §1 ("v245–v280").

## Pendientes principales
Medidor temporal (sacarlo cuando la navegación ande bien en el celular) · velocidad al guardar · reimportar los Word (IMPORT_V) y revisar El victorioso y Santo · canciones a corregir a mano · 9 Word sin fila · renombradas · stash@{0} (decidir) · al pasar a estable, motor y app juntos.

## Reglas (CLAUDE.md y acordadas)
- Respuestas en español y cortas.
- **Topes de 5 min:** todo comando lleva `timeout -k 10 300 …` (también node y python). Nada de esperas sin tope. Si se corta, avisar a Lautaro.
- **Pruebas con Chrome:** la salida va a un archivo (no `| tail`), y después se cierran los Chrome sin ventana.
- **Datos frescos:** diagnosticar PRUEBA pidiendo al motor `a=todo&fresco=1`; nunca concluir de copias locales viejas (si se usa una, decir de qué hora es).
- **CONV_V:** todo cambio en `motor/Convertir.js` sube `CONV_V` en `motor/Importar.js`.
- Sin reintentos que tapen fallas; todas las pruebas antes de cada push; VERSION de `sw.js` en cada cambio publicado; nada a `main`, la planilla real ni IBSI sin pedido; `stash@{0}` no se borra ni se aplica.
