# 11. Tests

[← Índice](README.md) · [Siguiente: Pasar a estable →](12-pasar-a-estable.md)

Los tests son scripts de Node sin dependencias (no hay `npm install`). Cada uno se puede correr solo desde la raíz del repo:

```powershell
node pruebas/conversor.test.mjs
```

Para correr todos:

```powershell
node pruebas/correr.mjs
```

Corre en paralelo (6 a la vez; `A=<n>` lo cambia), cada prueba con su Chrome, su puerto y su carpeta temporal. Corta a los 5 minutos y guarda por dónde iba: repetir el mismo comando hasta que diga `FIN`. Con nombres (`node pruebas/correr.mjs ensayo calendario`) corre solo esas; `--nueva` empieza de cero.

Cada uno imprime las fallas y una última línea con el total. Los del motor (`.cjs`) cargan los archivos de `motor/` con `vm` y reemplazan los servicios de Google (CacheService, DriveApp, la planilla…) por objetos falsos en memoria: **no tocan nada real**.

## Los primeros, al 11-12-2026 (v210)

Al 25-12-2026 (v312) son 84. Cada archivo de `pruebas/` dice en su comentario de arriba qué cubre; esta tabla quedó con los de la v210.

| Archivo | Qué cubre | Resultado |
|---|---|---|
| `acordes.test.mjs` | `js/acordes.js`: cada acorde de los Word (inventario de `referencia/acordes-inventario.md` §7) se lee y da su dibujo de piano, guitarra y bajo, o al menos sus notas | 39 ok |
| `banda.test.cjs` | `motor/Banda.js`: validar la banda, ids opacos de cuenta, perfil, sin emails hacia la app, quién está y qué toca | 23 ok |
| `conversor.test.mjs` | `motor/Convertir.js`: reglas cerradas (paréntesis, acordes reconocidos, títulos, tono del primer renglón) y que `js/pegar.js`/`js/texto.js` coincidan con el motor; usa `canciones-prueba.json` | 94 ok |
| `limpiar.test.mjs` | `js/limpiar.js` + `partirCancion`: copias reales (`referencia/ejemplos-cargar/`) e inventadas (`pruebas/ejemplos-inventados/`) | 69 ok |
| `links.test.cjs` | `motor/Links.js`: links con dueño, pedidos de cambio | 26 ok |
| `notas.test.cjs` | Notas "Solo para mí" (`motor/Store.js`): guardar y leer, que otra cuenta no la vea, que no se pierda, que la clave sola no pueda elegirla | 17 ok |
| `persistencia.test.cjs` | Lo guardado en un pedido se lee en otro: banda en Reuniones, caché sin copias viejas, `fresco`, avisos | 31 ok |
| `planilla.test.cjs` | `motor/Planilla.js` con una planilla falsa: escribir en la fila, agregar fila con fórmulas, datos a revisión | 34 ok |
| `push.test.cjs` | `motor/Push.js`: a quién, texto, agrupado de 3 min, tokens | 18 ok |
| `sesiones.test.cjs` | `motor/Sesiones.js` y `tokenInfo_`: crear, usar, renovar, vencer (60 días y tope de 1 año), cerrar, el Dueño cerrando otra, transición del token de Google | 61 ok |
| `pase.test.cjs` | El freno de versiones (`PASE_MIN_V_`, `revisarPase_`, `pase_`) y el candado de cada motor, con los dos motores sobre un Drive falso. La migración del pase se sacó con `pase/` (01-01-2027; en git hasta la v367) | 14 bien |
| `freno-app.test.mjs` | Durante el freno, lo escrito vuelve al cerrar y abrir la app en cada editor que lo promete (pase a estable) | 10 bien |
| `alpha-beta.test.mjs` | Alpha y beta en el mismo dominio: iglesia, versión visible, nombre, ícono y lo guardado, sin mezclarse (pase a estable) | 25 bien |
| `tonos.test.mjs` | `tonosDelItem` (`js/music.js`): casos de SPEC §7 y `sugerirTono`. Con un `cancionero.json` como argumento (`node pruebas/tonos.test.mjs cancionero.json`) compara además con `tonosTocados_` del motor en todas las modulantes | 99 ok |

Ojo: `links.test.cjs` imprime las fallas pero no termina con código de error (no llama a `process.exit`); los demás sí, así que sirven en un script que corte al primer error.

Archivos de datos: `canciones-prueba.json` (canciones reales de PRUEBA) y `ejemplos-inventados/*.txt`.

Desde la v210 se sumaron pruebas de la interfaz con Chrome sin ventana (a 375 y 412 px, con el motor simulado). Lo que **no** se prueba solo es todo lo que habla con Google de verdad (Drive, ingreso, notificaciones) y los teléfonos reales: eso, en PRUEBA y a mano.

**Antes de tocar el conversor o el motor, corré `conversor.test.mjs` y `tonos.test.mjs`** (SPEC §0, 30-11).

## Cómo agregar un test

1. Crear `pruebas/<tema>.test.mjs` (código de la app, con `import`) o `pruebas/<tema>.test.cjs` (código del motor, con `vm`).
2. Seguir el patrón de los existentes: contadores `ok`/`bad`, una función de comparación que imprime `FALLA`/`✗` con lo esperado y lo obtenido, y al final `console.log('<tema>: ' + ok + ' ok, ' + bad + ' fallas')` y `process.exit(bad ? 1 : 0)`.
3. Para el motor: leer los archivos con `fs.readFileSync(M + 'Archivo.js')`, crear un contexto `vm.createContext({ console, … })` con los servicios falsos que use (ver `persistencia.test.cjs` para CacheService en memoria y `planilla.test.cjs` para una planilla falsa) y `vm.runInContext`.
4. Agregar la línea "Correr: node pruebas/<archivo>" en el comentario de arriba y una fila en la tabla de este capítulo.
