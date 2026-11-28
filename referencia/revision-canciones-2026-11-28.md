# Revisión de las canciones de PRUEBA contra sus Word (28-11-2026)

Hecha después de la reimportación de PRUEBA del 28-11 (conversor 13), con la copia de los párrafos de cada Word (`Datos/import-parrafos.json`). La copia se renueva cada vez que cambia la fecha del Word. El Word modificado más reciente es "Clamo a Cristo [C].docx" (28-11, 12:16), anterior a la reimportación: la app tiene la última versión de cada Word.

## 1. Clamo a Cristo en la reunión Bautismo

- **Word:** "Clamo a Cristo [C].docx", carpeta "Letra y Acordes" de IBSI (PRUEBA la lee directamente, sin copia), id `1SCJEqjSUvbRy4MikAJJ_HpE99uDs1WBz`, modificado el 28-11-2026 a las 12:16.
- **Canción base** (`Datos/canciones/clamo-a-cristo.json`, escrita 12:18): igual al Word, renglón por renglón (72 párrafos), con "PUENTE 2a x2", "PUENTE 2b x2" con letra y "PUENTE 3". Sin correcciones en `correcciones.json`.
- **Lo que se veía mal venía de la reunión**, no del Word ni de un caché: la reunión Bautismo (creada el 28-11 a las 11:39, antes de que corrigieras el Word y de que el conversor 12 dejara de partir "[Puente 2a] [x2]") guardó la lista de partes de la conversión vieja: "PUENTE 2a" y "x2" como dos partes, "PUETE 3", y cada parte apuntando a una posición de la canción. Al reconvertirse la canción (12:18), esas posiciones pasaron a señalar otras partes:
  - "[PUENTE 2a]", "[PUENTE 2b]" y "[PUENTE 3]" apuntaban a Puente 1a (en Músico, una parte repetida se ve solo con su título): vacías;
  - los "x2"/"x4" sueltos, sin nombre, se veían como "[] x2" y mostraban la letra de la parte siguiente;
  - "[PUETE 3]" era el nombre guardado en la reunión, de antes de tu corrección;
  - Puente 1b, el último "x2" y Outro apuntaban a posiciones que ya no existen: vacíos.
- No lo causaron el motor @40–@42 ni la reimportación de hoy: la reunión estaba desfasada desde las 12:18.
- **Arreglo (motor @43):** al leer una reunión, cada parte cuyo nombre no coincide con su posición se vuelve a ubicar por nombre (SPEC §5, "Partes al día con la canción"). Bautismo queda igual que el Word. La reunión guardada no se modificó. Domingo 29-11-2026 no tenía partes desfasadas.

## 2. Partes que cambian con el conversor 14 (se ven bien después de reimportar)

| Word | Antes | Con el conversor 14 |
|---|---|---|
| Al que es digno [D] | "[Intro 1] C – G/B – …" quedaba vacía; sus acordes caían sobre la palabra "Coro" de "[Intro 2] Coro" | Intro 1 con sus acordes; Intro 2 dice "Coro" |
| Digno (Marcos Brunet) [E-A] | Los acordes de "Inter para subir a A" caían sobre "(Sube a A)" del Verso | Cada uno en su parte |
| El Dios que adoramos [F#] | Los acordes de "[Intro x2]" caían sobre un "]" suelto | Intro con sus acordes |
| El nombre de Jesús [C] y [C#] | Los acordes de "[Instrumental 1 x2]" caían sobre "(x2)" de "[Coro 2] (x2)" | Cada uno en su parte |
| Roca firme [G] | Un "2" suelto como letra (" [Coro 2] x2" con un espacio adelante) | Sin el "2" |
| Ven ante Su trono [A] | Los acordes de "[Intro] A D A D" caían sobre un "1]" suelto ("  [Estrofa 1]") | Intro con sus acordes |

## 3. Acordes que se veían como texto — 24 Word

**Arreglado con el conversor 15 (motor @45, app v71; hace falta reimportar PRUEBA):** ahora se reconocen, se transportan y se alinean con la letra "7M" (A7M/C#, C7M/E), "7dim" (G7dim, F#7dim), "7aug5" (Eb7aug5/C#), las alteraciones entre paréntesis (E7(#9)) y las barras de tiempo "| C / G/B / | F / / / |". Mejoran 12 Word: Alabaré al Señor (Anástasis) [A] y [C]; El nombre de Jesús [C] y [C#]; Lo único que quiero [G]; No hay lugar más alto [A] y [C]; Oh tu fidelidad (Himno) [C]; Oh tu fidelidad (Majo Solis) [B] (Con subida), [B] y [C]; Por quien eres Tú [G].

**Quedan como texto, para corregir en el Word** (no son acordes válidos o parecen errores de tipeo; no se adivinan). Renglón = número de párrafo del Word, contando el título como renglón 1:

| Canción [tono] | Parte | Renglón | Qué no se reconoce |
|---|---|---|---|
| Agnus Dei [A] | Coro | 23 | D(F#m) |
| Agnus Dei [F] | Coro | 16 y 23 | Bb(Dm) |
| Al que está sentado en el trono [B] | Inter 2 | 42 | B/D#m7 |
| Al que está sentado en el trono [C] | Inter 2 | 42 | C/E7 |
| Aquí estoy (Jaime Murrel) [A] | Estrofa | 7 y 9 | E/C#m |
| Digno de gloria [G] | Intro | 4 | D4{F#-G} |
| Digno de gloria [G] | Coro | 9 | D4{B-C F#-G}x2 |
| Digno de gloria [G] | Coro | 13 | D4{B-C F#-G} (pegado) |
| Eres mi amigo fiel [E] | Coro 2 | 47 | C#m/A2 |
| Eres mi amigo fiel [E] | Puente | 53 y 55 | C#m/A2 |
| Eres mi amigo fiel [E] | Final | 59 | C#m/A2 |
| Levanto un aleluya [D] (New) | Estrofa 1 | 5 | "(Solo D)" (nota) |
| Mi vida eres Tú [E] | CORO | 24 | ">>>" |
| Mi vida eres Tú [E] | Verso 2 | 34 | ">>>>" y "<<<<<" |
| Mi vida eres Tú [E] | Interludio | 39 | ".." y "E7(#9),A9" (pegados por la coma) |
| Mi vida eres Tú [E] | Coro | 55 | ">>>" |
| No voy a caer [A] | Inter | 32 | (F#m)A9 |
| No voy a caer [C] | Puente | 34 | (Am)C9 |
| Oh tu fidelidad (Majo Solis) [B] (Con subida) | Coro | 29 | F#/A#D#m7 |
| Oh tu fidelidad (Majo Solis) [B] (Con subida) | Segunda Parte | 35 | F#maj11F#/C#C#/F |
| Oh tu fidelidad (Majo Solis) [B] (Con subida) | Estribillo | 48 | D#7D#/G |
| Quiero levantar mis manos [A] | Verso | 9 | D/Bm7 |

"Em9 Am G2/B (FIGURA)" (Digno de gloria [G], renglón 5) ya se ve bien: los acordes se reconocen y "(FIGURA)" queda como nota.

Después de corregir un Word, reimportar PRUEBA para que tome el cambio.

## 4. Partes sin contenido también en el Word — 18 (se ven igual que en el Word: solo el título)

Al único que es digno [A] [D] ("Intro (Primera parte de la estrofa)"), Cuan grande es Dios [C] ("Instrumental Coro"), Den gracias a Dios [G] ("Inter" ×2), En la cruz [E] ("Inter"), Fidelidad [C] ("Coro" al final, sin Coro antes), Generación de danza [D] ("Interludio"), Levanto un aleluya [D] (New) ("Final acordes estrofa"), No voy a caer [A] ("Inter"), Preciosa Sangre [A] ("Instrumental (puente)"), Sé entronado [D] ("Intro"), Socorro [D] ("Precoro|", con una barra de más), Te doy gloria [A] [C] [D] [F] ("Intro"), When wind meets fire [A] ("Verso 1").

## 5. Sin problemas

- Ningún "[]" vacío en las canciones (solo en la reunión Bautismo, ya arreglado).
- La letra de todos los Word aparece completa en la app. Las únicas diferencias son a propósito: las sílabas estiradas con "_" se juntan ("ver_te" → "verte") y "(SUBE)" se reemplaza por la flecha.
- `correcciones.json` no cambia letra ni acordes (solo intérpretes, títulos y el tono de una parte de Digno (Marcos Brunet)).
