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

## 3. Acordes que se ven como texto (no se transportan ni se alinean con la letra) — 24 Word

El conversor no reconoce estas formas de escribir acordes y deja el renglón como texto (viene de antes; no lo cambió nada de hoy). Se ven igual que en el Word, pero al cambiar de tono no cambian.

- Formas "7M" y "maj11" pegadas: Alabaré al Señor (Anástasis) [A] [C] ("A7M/C#"), Lo único que quiero [G] ("G7M", "C7M"), No hay lugar más alto [A] [C] ("A7M/C#", "C7M/E"), Por quien eres Tú [G] ("C7M", "Eb7aug5/C#"), Oh tu fidelidad (Majo Solis) [B] (Con subida) ("F#maj11F#/C#", acordes pegados).
- "dim" después del 7: Oh tu fidelidad (Himno) [C], Oh tu fidelidad (Majo Solis) [B] [C] ("G7dim", "F#7dim").
- Bajo con acorde menor o con número: Aquí estoy (Jaime Murrel) [A] ("E/C#m"), Quiero levantar mis manos [A] ("D/Bm7"), Al que está sentado en el trono [B] ("B/D#m7") y [C] ("C/E7"), Eres mi amigo fiel [E] ("C#m/A2").
- Acorde con otro entre paréntesis pegado: Agnus Dei [A] [F] ("D(F#m)", "Bb(Dm)"), No voy a caer [A] [C] ("(F#m)A9").
- Barras de compás con "/": El nombre de Jesús [C] [C#] ("| C / G/B / | F / / / |").
- Otros: Digno de gloria [G] ("D4{F#-G}", "(FIGURA)"), Mi vida eres Tú [E] (">>>", "Gadd6 A9 .."), Levanto un aleluya [D] (New) ("(Solo D)").

## 4. Partes sin contenido también en el Word — 18 (se ven igual que en el Word: solo el título)

Al único que es digno [A] [D] ("Intro (Primera parte de la estrofa)"), Cuan grande es Dios [C] ("Instrumental Coro"), Den gracias a Dios [G] ("Inter" ×2), En la cruz [E] ("Inter"), Fidelidad [C] ("Coro" al final, sin Coro antes), Generación de danza [D] ("Interludio"), Levanto un aleluya [D] (New) ("Final acordes estrofa"), No voy a caer [A] ("Inter"), Preciosa Sangre [A] ("Instrumental (puente)"), Sé entronado [D] ("Intro"), Socorro [D] ("Precoro|", con una barra de más), Te doy gloria [A] [C] [D] [F] ("Intro"), When wind meets fire [A] ("Verso 1").

## 5. Sin problemas

- Ningún "[]" vacío en las canciones (solo en la reunión Bautismo, ya arreglado).
- La letra de todos los Word aparece completa en la app. Las únicas diferencias son a propósito: las sílabas estiradas con "_" se juntan ("ver_te" → "verte") y "(SUBE)" se reemplaza por la flecha.
- `correcciones.json` no cambia letra ni acordes (solo intérpretes, títulos y el tono de una parte de Digno (Marcos Brunet)).
