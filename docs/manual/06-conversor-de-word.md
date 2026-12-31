# 6. Conversor de Word (`motor/Convertir.js`)

[← Índice](README.md) · [Siguiente: Datos →](07-datos.md)

Convierte cada `.docx` de "Letra y Acordes" en `{ tono, lineas }`. Es un port de `referencia/archivo/convert.py`. Las reglas están en SPEC §6 y en las decisiones de §0; los tests en `pruebas/conversor.test.mjs`. **Los ejemplos de este capítulo se obtuvieron corriendo el `convertirParrafos_` real** (párrafos sin negrita) el 11-12-2026.

## 6.1 Recorrido

1. **`leerDocx_(blob)`**: abre el .docx como ZIP (`Utilities.unzip`), lee `word/document.xml` y devuelve los párrafos como `[{ runs: [{ text, bold }] }]`. Entra en tablas y controles de contenido. Un tabulador vale 4 espacios; un salto de línea dentro del párrafo (`<w:br/>`) vale un espacio. No crea archivos temporales.
2. **`convertirParrafos_(ps)`**: recorre los párrafos y arma las líneas.
3. `convertirDocx_(blob)` = las dos juntas.

Tipos de línea del resultado (`t`): `sec` (título de parte, `v`; puede traer `mod: 'SUBE'|'BAJA'`), `pair` (letra con acordes: `segs: [[acorde, texto], …]`), `ch` (solo acordes, `v`), `ly` (solo letra), `mix` (acordes y texto mezclados que no se pudieron emparejar), `blank`.

## 6.2 Reglas, con ejemplos reales

| Regla | Entrada (renglones del Word) | Salida |
|---|---|---|
| **El primer renglón manda el tono** (`[…]`), no el nombre del archivo. Sin corchetes, error. | `Cara a cara [Eb-E]` | `tono: "Eb-E"` (secuencia si modula) |
| Título entre corchetes, repeticiones afuera | `[Coro] x2` | `{ t: sec, v: "Coro x2" }` |
| **Acordes arriba de la letra**: cada acorde cae en la sílaba que tiene debajo, medido con los anchos de **Times New Roman** (tablas `W_REG`/`W_BOLD`, espacios × 0,94) y ajustado al comienzo de sílaba (`starts_`, `snap_`) | `G          D` / `Cuan grande es Él` | `pair: [["G","Cuan "],["D","grande es Él"]]` |
| Títulos sin corchetes (`LIBRE_RE`: Coro, Estrofa, Verso, Precoro, Puente, Intro, Inter, Interludio, Instrumental, Final, Parte, Tag, Chorus, Verse, Bridge, Outro…). MAYÚSCULAS pasan a "Mayúscula inicial". Con acordes al lado, la parte trae su renglón de acordes. | `CORO:` … `Inter: G D Em C` | `sec "Coro"` … `sec "Inter"` + `ch "G D Em C"` |
| Título con acordes y las veces al final (al menos 2 acordes) | `Intro F# - C# - D#m-B x2` | `sec "Intro x2"` + `ch "F# - C# - D#m-B"` |
| Romanos y parte entre paréntesis en su renglón | `I)` … `(Coro)` | `sec "Estrofa 1"` … `sec "Coro"` |
| "(Chorus)" o "(final)" **justo debajo de un título** es aclaración de ese título, no parte nueva | — | — |
| Un corchete que solo dice las veces es del título anterior | `[Puente 2a] [x2]` | `sec "Puente 2a x2"` |
| **Paréntesis** (regla cerrada 29-11 y 10-12): un acorde solo entre ( ) es **opcional** y se transporta; los pegados se separan; un paréntesis sin cerrar deja opcional solo al primero | `D(F#m)  (Am-)G  (Gm   F` | `ch "D (F#m)  (Am)-G  (Gm)   F"` |
| **Grupo de notas** (voz del piano, conversor 19): un paréntesis con varias notas o acordes queda tal cual | `(F# B C# F#)  (B-F#-B)` | `ch "(F# B C# F#)  (B-F#-B)"` |
| **Melodía** (`melodia_`, conversor 22): un renglón que empieza con "[Melodía]", "[Melody]", "Melodía:" o "Melody:" no es título ni letra; la app transpone sus notas | `[Melodía] E.., Eb, Db` | `mix "[Melodía] E.., Eb, Db"` |
| **Acordes entre barras** (conversor 18) y barras de tiempo `/` | `/B-E-F#-G#m-F#-B/` | `ch "/B-E-F#-G#m-F#-B/"` |
| "(SUBE)" / "(BAJA)" antes de un título marcan esa parte | `(SUBE) [Coro]` | `sec "Coro", mod: "SUBE"` |
| "(Sube a X)", "(Baja a X)" no son notas: los reemplaza el indicador ↑/↓ en la app | — | — |
| **Nota con palabras** dentro de un renglón de acordes: se guarda entera, en su lugar, como un acorde más | `C    (Para repetir coro: C#/F)` / `Te alabo Señor` | `pair: [["C","Te a"],["(Para repetir coro: C#/F)","labo Señor"]]` |
| Renglón con acordes y texto que no es de acordes | `C7 y repite el Am7/G final` | `mix` |
| "… en X" en el título fija el tono de la parte (lo aplica `analizarTonos_` de `Tonos.js`) | `[Coro en Eb]` | `sec "Coro en Eb"` |
| `[ ]` = puente para modular, `{ }` = cierre para repetir: también son acordes | — | — |
| `♭` / `♯` se leen como `b` / `#` | — | — |
| Un renglón que es solo una flecha (`↓`, `↑`…) se saca | — | — |
| `_` dentro de la letra (Word escritos por la app para estirar la sílaba) no cuenta al ubicar el acorde y se borra | — | — |
| Espacios múltiples dentro de la letra → uno; renglones vacíos al final se sacan | — | — |

**Qué es un acorde** (`CH_RE`): raíz A–G con # o b; calidad m, maj, min, sus, add, dim, aug, M, º, °; números; `sus4`, `add9`, `7M`, `7dim`, `7aug5`, alteraciones entre paréntesis `E7(#9)`; bajo `/X`. **No** es acorde un bajo con calidad (`E/C#m`, `D/Bm7`) ni dos acordes pegados (`F#/A#D#m7`): quedan como texto y se corrigen en el Word (lista en `referencia/revision-canciones-2026-11-28.md` §3).

Después de convertir, `Importar.js` llama a `analizarTonos_` (`Tonos.js`): tono escrito por parte, transiciones, acordes puente, Modulante y secuencia de tonos.

## 6.3 `CONV_V` y por qué subirlo

`motor/Importar.js`:

```js
const CONV_V = 19;   // con la historia de cada versión en el comentario
const LECTOR_V = 1;
```

La importación guarda, por cada Word, su fecha de modificación y la versión del conversor con que se convirtió (`Datos/import-estado.json`) y una copia de sus párrafos (`Datos/import-parrafos.json`). Un Word **sin cambios y ya convertido con el mismo `CONV_V` no se vuelve a convertir.** Por eso:

- **Todo cambio en `Convertir.js` o `Tonos.js` sube `CONV_V`** (regla en `CLAUDE.md` y en la memoria del proyecto). Si no, al reimportar no se releen los Word y la regla nueva no se aplica.
- Con `CONV_V` nuevo, los Word se reconvierten **desde la copia de párrafos** (sin bajarlos de nuevo) y solo se reescriben las canciones cuyo resultado cambió. Una versión nueva del conversor **no** genera "Novedades".
- `LECTOR_V` se sube si cambia `leerDocx_` (lo que se guarda de cada Word): descarta la copia de párrafos y obliga a bajar los Word.
- Después de desplegar, hay que **reimportar** desde la app (Ajustes → Importar, Dueño/Admin).

Historial de `CONV_V` (comentario en `Importar.js`): 11 "Coro en Eb" fija el tono y sin caracteres invisibles · 12 "[Parte] [x2]" un solo título · 13 título como en la planilla, "Anástasis" en el título · 14 título con acordes + otro título; títulos con espacios adelante · 15 7M, 7dim, 7aug5, alteraciones, barras de tiempo · 16 pegados se separan · 17 paréntesis con varios acordes (luego reemplazado) · 18 acordes entre barras · 19 grupo de notas entre paréntesis.

## 6.4 Lo mismo en la app

`js/texto.js` (`chordy`, `parentesis`, `textoALineas`) y `js/pegar.js` (`etiquetas`, `tituloLibre`, `tituloSuelto`, `tituloConAcordes`) repiten estas reglas para el editor y "Pegar todo"; `js/songs.js` (`prepare`) lee como acordes los renglones entre barras que un motor viejo mandaba como letra. `pruebas/conversor.test.mjs` compara app y motor. **Si cambiás una regla del conversor, cambiala también en la app** (capítulo 16).

## 6.5 Casos raros conocidos

- **El nombre del archivo y el primer renglón no coinciden** ("Qué sería de mi [F#]" con [G] adentro): no es error; manda el renglón (SPEC §5).
- **Tono del título con barra** `[C/D - Eb]`: la barra separa tonos, no es un acorde con bajo (`secuenciaTitulo_`).
- **Paréntesis sin cerrar**: "(Gm7  F  A# D#" (Ya no soy esclavo [Bb]) → solo "(Gm7)" opcional; se corrige en el Word.
- **Acorde dentro del paréntesis que se hace siempre** (Clamo a Cristo [C], renglón 50): se corrige en el Word, no en el código.
- **"Inter (E B/G#m B)(…)"**: "G#m" como bajo no es válido; esa línea no se toma como título con acordes (PENDIENTES.md, "Revisar").
- **Letra o acordes antes del primer título**: en el editor aparece una parte "Letra" de más (7 canciones listadas en PENDIENTES.md).
- **Renglones que el Word no guarda tal cual**: Al que es digno, Dios de promesas y Tu proveerás cambian un detalle al volver a escribir el Word; la app avisa antes (`cambiosAlGuardar`, v144).
- **Paréntesis del nombre del archivo**: si es intérprete conocido (`INTERPRETES_`: Jaime Murrel, Elevation, Hillsong, Majo Solis, Marcos Brunet) pasa a Intérprete; si es versión (`VERSIONES_`: simple, new, con subida, chorus, himno, en vivo, live, acustico, version corta) queda en el título; si no se sabe ("(Evan)"), queda en el título y se marca en `import-log.json` (`nombreArchivo_`).
- **Revisión al final del nombre** ("Desde mi interior [C] v2"): para la planilla se empareja sin "vN".
- **Caracteres invisibles** (espacio de ancho cero, BOM) pegados desde la web: se sacan antes de convertir.
