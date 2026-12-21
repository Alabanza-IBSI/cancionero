# Retomar (21-12-2026)

- **App:** v264 (`sw.js` VERSION v264-2026-12-21), rama `desarrollo`.
- **Motor PRUEBA:** @147 (`js/config.js` versionMotor.prueba). El estable no se tocó.
- **Último commit de código:** 45fc3ba (Directores en Ajustes).

## Hecho (v245–v264)
Acordes por carácter y anclados, guardados confirmados con la fecha del Word, Word ↔ fila por el link "Abrir", medidor temporal, pestañas y deslizar como app nativa, posición de cada pestaña, notificaciones de Revisiones juntas, encabezado intérprete · BPM, Directores (agregar, renombrar, borrar). Detalle en SPEC §0.

## En curso
- Nada a medias en código.
- Lautaro borra Test, Test2 (con su fila del Registro) y Prueba desde Ajustes → Directores.
- Posición al deslizar (v262): arreglo preventivo publicado, la causa no se reprodujo; el medidor la anota en el celular. Si vuelve a pasar, pedir el registro del medidor (Copiar).

## Falta probar en el celular (Lautaro)
v264 Directores · v263 encabezado · v262 posición al deslizar · v260 notificaciones de Revisiones · v256–v258 pestañas y deslizar. Lista completa y demás pendientes en `PENDIENTES.md` (§1, "v245–v264").

## Reglas nuevas (CLAUDE.md)
- **Topes de 5 min:** todo comando lleva `timeout -k 10 300 …` (también node y python). Nada de esperas sin tope. Si se corta, avisar a Lautaro.
- **Pruebas con Chrome:** la salida va a un archivo (no `| tail`), y después se cierran los Chrome sin ventana.
- **Datos frescos:** diagnosticar PRUEBA pidiendo al motor `a=todo&fresco=1`; nunca concluir de copias locales viejas (si se usa una, decir de qué hora es).
- **Sin reintentos que tapen fallas:** si una prueba falla de a ratos, investigar por qué; si algo queda trabado o sigue fallando, frenar y avisar.
- Siguen: VERSION de `sw.js` en cada cambio publicado; CONV_V en cada cambio de Convertir.js; nada a `main`, la planilla real ni IBSI sin pedido.
