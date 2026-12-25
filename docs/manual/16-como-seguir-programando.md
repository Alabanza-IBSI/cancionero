# 16. Cómo seguir programando

[← Índice](README.md)

## Convenciones del código

- **Idioma**: nombres, comentarios, textos y mensajes de commit en **español**. Respuestas y textos en castellano rioplatense ("Probá", "Entrá").
- **Sin framework ni dependencias** en la app y el motor. Antes de agregar algo, buscar si ya existe (helpers como `esc`, `$`, `openSheet`/`abrirHoja`, `confirmHTML`, `listo`, `resaltar`).
- **Comentarios con fecha y versión** de la decisión: `// v206: …`, `// (SPEC §0, 05-12-2026)`. Explican el porqué, no el qué.
- **Atajos con límite conocido**: `// shortcut: <el límite>, <cuándo mejorarlo>` (hay en `prefijo.js`, `Store.js`).
- **Motor**: funciones privadas con `_` al final; errores para el usuario con `apiError_(mensaje, código)`; toda escritura de JSON o planilla dentro de `conLock_`; medir pasos lentos con `medir_`.
- **Colores**: solo variables del tema (`css/app.css`, `css/temas.css`). Zafiro es el principal; en Escenario y Cuaderno solo se revisa que nada se rompa.
- **Animaciones**: máx. 0,3 s, solo `transform` y `opacity`, curva `cubic-bezier(.32,.72,0,1)`, respetar `ANIMACIONES` y "reducir movimiento".
- **Ventanas encima de la pantalla**: usar las clases de siempre (`.tsheetw`, `.askf`, `.pop`, `.vista`) para que el atrás las cierre solo.
- **Ningún email de otra persona** viaja a la app (ids opacos o hashes).
- **Forma de trabajo** (SPEC §0.1): cada pedido terminado se publica en `desarrollo` con commit y push; nada a `main` ni a IBSI sin pedido; toda decisión nueva va a SPEC §0 con fecha.

## Checklist de cada cambio

1. Código + test si es lógica nueva (capítulo 11).
2. Correr las pruebas de lo que se tocó; la suite completa, una sola vez, al final (`node pruebas/correr.mjs`, repetir hasta `FIN`; capítulo 11).
3. Probar en local (`?demo=1` y/o PRUEBA) a 375 y 412 px, claro y oscuro.
4. **Subir `VERSION` en `sw.js`** si cambia la app.
5. Si cambia el motor: `clasp push`, `clasp create-deployment -i <prueba>`, actualizar `versionMotor` en `js/config.js`.
6. Si cambia `Convertir.js` o `Tonos.js`: **subir `CONV_V`** y reimportar.
7. Anotar la decisión en SPEC §0 y el estado en PENDIENTES.md.
8. Commit con la versión en el mensaje ("… (v211, motor de PRUEBA @105)") y push a `desarrollo`.

## Cómo agregar una pantalla

1. Elegir la ruta (`#/algo`) y su nivel. Agregarla en `pantalla()` (qué función dibuja), `padre()` (a dónde vuelve la flecha) y `nombreDe()` (texto de la flecha), en la sección "Navegación" de `js/app.js`.
2. Escribir la función que dibuja: arma el HTML en `app.innerHTML` (con `esc()` para todo texto que venga de datos) y conecta los eventos. Usar `setTabs()` según si muestra la barra de abajo.
3. Si es una de las principales con barra, sumarla a la `<nav id="tabbar">` de `index.html` y a `PANT` (deslizar).
4. Si se abre encima (hoja), usar `abrirHoja`/`cerrarHoja` y las clases de capa.
5. Estilos con tokens en `css/app.css`.

## Cómo agregar un pedido al motor

1. **Motor**: en `doGet` (lectura) o `doPost` (escritura) de `motor/Api.js`, un `case 'miAccion':` que verifique permisos (`verificarCuenta_`, `verificarAdmin_`, `verificarDuenio_` o `autorizar_` con la clave) y llame a una función `miAccion_(ig, …)` en el archivo del tema. Escrituras dentro de `conLock_`. Documentarla en el comentario de cabecera de `Api.js`.
2. Si escribe un JSON nuevo en `Datos/`: `leerJson_`/`escribirJson_` y, si se cachea, `cacheGet_`/`cachePut_`/`cacheDel_` con `ck_(ig, 'nombre')`.
3. **App**: un método en `ApiDataSource` (`js/apidatasource.js`) que llame a `this._post('miAccion', {…})`. Si no cambia canciones, reuniones, historial ni personas, sumarla a `SIN_CAMBIO`. Si el modo demo la necesita, el mismo método en `LocalDataSource` (`js/datasource.js`).
4. Test del motor con `vm` (capítulo 11).
5. Desplegar el motor **antes** de publicar la app que lo usa (o hacer que la app tolere `accion`, como `_todo`).
6. Agregar la acción a las tablas de los capítulos 4.15 y 5.3.

## Cómo agregar un instrumento

- **Perfil y banda**: `INSTRUMENTOS_` en `motor/Perfiles.js` (la app los recibe en `opciones`) y `INSTRUMENTOS` en `js/app.js` si la lista también está del lado de la app (revisar las dos). Desplegar el motor.
- **Diagrama del acorde**: hoy hay piano, guitarra y bajo. Para otro: una función de posiciones y una de dibujo `svgX` en `js/acordes.js` (puras, con colores por variables CSS), mapear el instrumento en `instrumentoDe()` y agregar el botón en `hojaAcorde` (`js/app.js`). Tests en `pruebas/acordes.test.mjs`. Si se usan datos de terceros, respetar su licencia como con chords-db.

## Cómo agregar una regla del conversor

1. Escribir el caso en `pruebas/conversor.test.mjs` (entrada y salida esperada) y verlo fallar.
2. Cambiar `motor/Convertir.js` (y `Tonos.js` si toca tonos).
3. Repetir la regla en la app si aplica: `js/texto.js` (`chordy`, `parentesis`, `textoALineas`), `js/pegar.js` (títulos), `js/music.js` (`CHORD`) o `js/songs.js` (`prepare`).
4. **Subir `CONV_V`** en `motor/Importar.js` y agregar al comentario qué cambió en esa versión.
5. Correr `conversor.test.mjs` y `tonos.test.mjs`.
6. Desplegar el motor, actualizar `versionMotor`, subir `VERSION`, push, y **reimportar** desde la app.
7. Anotar en SPEC §0 cuántos Word cambian (se comparan contra los Word de la carpeta) y actualizar el capítulo 6.

## Mantener este manual

- Al cerrar una versión: agregar la fila al registro de versiones (capítulo 14) y, si cambia algo de lo explicado, el capítulo que corresponda.
- Archivo nuevo o borrado en el repo: volver a generar el capítulo 3:

```powershell
node docs/manual/herramientas/mapa-repo.js .
```

  Si el archivo nuevo no tiene descripción, el script lo dice y no escribe nada: agregarla en el objeto `D` (o en un patrón de `PFX`) del script.
- Los índices de funciones (capítulos 4.16 y 5.12) listan archivo y nombre, sin números de línea: para ubicar una, `git grep -n "nombre"`. Si se agrega o se borra una función, sumarla o sacarla de la tabla.
- Revisar que los links anden y que no haya secretos:

```powershell
node docs/manual/herramientas/verificar.js .
```

- El archivo único `docs/MANUAL-PROGRAMADOR-completo.md` se arma con `node docs/manual/herramientas/juntar.js .` (junta el README y los capítulos en orden).
- **PDF** (`docs/MANUAL-PROGRAMADOR.pdf`, A4, con portada, índice con páginas y links):

```powershell
node docs/manual/herramientas/pdf.js .
```

  Primero corre `juntar.js`. La primera vez instala `marked`, `pagedjs` y `puppeteer-core` en una carpeta temporal del sistema (`%TEMP%\cancionero-manual-pdf`), **fuera del repo**: no cambia `package.json` ni agrega `node_modules` al proyecto. Usa el Edge o el Chrome ya instalado (otra ruta: variable `CHROME`). Paged.js arma las páginas y el índice; tarda varios minutos. La portada toma la versión de `sw.js`, la del motor de `js/config.js` y el commit actual.
- Lo marcado **[SIN VERIFICAR]**: cuando alguien lo compruebe en la consola, sacar la marca y anotar la fecha.
