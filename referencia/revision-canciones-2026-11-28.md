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
| Oh tu fidelidad (Majo Solis) [B] (Con subida) | Coro | 29 | F#/A#D#m7 |
| Oh tu fidelidad (Majo Solis) [B] (Con subida) | Segunda Parte | 35 | F#maj11F#/C#C#/F |
| Oh tu fidelidad (Majo Solis) [B] (Con subida) | Estribillo | 48 | D#7D#/G |
| Quiero levantar mis manos [A] | Verso | 9 | D/Bm7 |

**Paréntesis para corregir en el Word** (agregado el 29-11; con la regla de los paréntesis, conversor 17):

| Canción [tono] | Parte | Renglón | Cómo está en el Word | Qué corregir |
|---|---|---|---|---|
| Clamo a Cristo [C] | PUENTE 2a [x2] | 50 | `C … (Gm   F)`: la F está dentro del paréntesis | La F se hace siempre: escribir `(Gm)   F`. Hasta corregirlo, la app muestra `(Gm)   (F)` (las dos opcionales). |
| Ya no soy esclavo [Bb] | Inter | 31 | `[Inter] (Gm7  F  A# D#`: el paréntesis no se cierra | Cerrarlo donde corresponda. Hasta corregirlo, la app muestra `(Gm7)  F  A# D#` (solo Gm7 opcional). |

"D(F#m)", "Bb(Dm)", "(F#m)A9" y "(Am)C9" (Agnus Dei [A] [F], No voy a caer [A] [C]) ya no están en la lista: el conversor 16 los separa ("D (F#m)") y transporta los dos.

"Em9 Am G2/B (FIGURA)" (Digno de gloria [G], renglón 5) ya se ve bien: los acordes se reconocen y "(FIGURA)" queda como nota.

Después de corregir un Word, reimportar PRUEBA para que tome el cambio.

## 4. Partes sin contenido también en el Word — 18 (se ven igual que en el Word: solo el título)

Al único que es digno [A] [D] ("Intro (Primera parte de la estrofa)"), Cuan grande es Dios [C] ("Instrumental Coro"), Den gracias a Dios [G] ("Inter" ×2), En la cruz [E] ("Inter"), Fidelidad [C] ("Coro" al final, sin Coro antes), Generación de danza [D] ("Interludio"), Levanto un aleluya [D] (New) ("Final acordes estrofa"), No voy a caer [A] ("Inter"), Preciosa Sangre [A] ("Instrumental (puente)"), Sé entronado [D] ("Intro"), Socorro [D] ("Precoro|", con una barra de más), Te doy gloria [A] [C] [D] [F] ("Intro"), When wind meets fire [A] ("Verso 1").

## 5. Sin problemas

- Ningún "[]" vacío en las canciones (solo en la reunión Bautismo, ya arreglado).
- La letra de todos los Word aparece completa en la app. Las únicas diferencias son a propósito: las sílabas estiradas con "_" se juntan ("ver_te" → "verte") y "(SUBE)" se reemplaza por la flecha.
- `correcciones.json` no cambia letra ni acordes (solo intérpretes, títulos y el tono de una parte de Digno (Marcos Brunet)).

## 6. Acordes entre paréntesis (conversor 17) — 50 Word que cambian

Regla cerrada (SPEC §0, corregida el 29-11): un acorde entre paréntesis es opcional y se transporta como cualquiera. Si un paréntesis encierra varios acordes, todos son opcionales: cada uno queda en su posición, con su propio paréntesis. Al reimportar, estos Word se ven así:

- Un paréntesis con varios acordes: todos opcionales, cada uno con el suyo. "(Gm   F)" → "(Gm)   (F)"; "(A  D  A  F#m)" → "(A)  (D)  (A)  (F#m)"; "(A - E)" → "(A) - (E)".
- Los pegados se separan y se transportan los dos: "D(F#m)" → "D (F#m)", "(F#m)A9" → "(F#m) A9", "(Am-)G" → "(Am)" y "G".
- Ya no soy esclavo [Bb] tiene un paréntesis sin cerrar: queda "(Gm7)" opcional y el resto común, como con el conversor 16. Va a la lista para corregir en el Word (§3).
- Clamo a Cristo [C]: en el Word la F está dentro del paréntesis, así que se ve opcional. Va a la lista para corregir en el Word (§3).
- Los tonos de las partes no cambian en ninguna canción.

| Word | Parte: en el Word → cómo queda |
|---|---|
| Agnus Dei [A] | Coro: `D(F#m)` → `D (F#m)` |
| Agnus Dei [F] | Coro: `Bb(Dm)` → `Bb (Dm)` |
| Al estar aqui [F# - A] | Intro: `(Ab\|F – Bb\|F#)` → `(Ab)\|(F) – (Bb)\|(F#)`; Verso 1: `(D/F# - E/Ab)` → `(D/F#) - (E/Ab)`; Coro 1: `(A/E - E)` → `(A/E) - (E)`; Coro 1 Final: `(A – Bm7 – A/C#)` → `(A) – (Bm7) – (A/C#)` |
| Al que está sentado en el trono [C] | Inter 1: `(F C/A C)` → `(F) (C/A) (C)`, `(F C/A C/E)` → `(F) (C/A) (C/E)` |
| Al único que es digno [A] | Estrofa: `(G/A A/C#)` → `(G/A) (A/C#)`, `(G C#)` → `(G) (C#)`; Coro: `(G/A A/C#)` → `(G/A) (A/C#)`, `(D E)` → `(D) (E)` |
| Al único que es digno [D] | Estrofa: `(C/D D/F#)` → `(C/D) (D/F#)`, `(C F#)` → `(C) (F#)`; Coro: `(C/D D/F#)` → `(C/D) (D/F#)`, `(G A)` → `(G) (A)` |
| Alabaré al Señor (Anástasis) [A] | Inter: `(A A7M/C# D)` → `(A) (A7M/C#) (D)`; Inter 2: `(A D A F#m)` → `(A) (D) (A) (F#m)`, `(E4 E)` → `(E4) (E)`, `(A/C# D F#m D E A)` → `(A/C#) (D) (F#m) (D) (E) (A)` |
| Alabaré al Señor (Anástasis) [C] | Inter: `(C C7M/E F)` → `(C) (C7M/E) (F)`; Inter 2: `(C F C Am)` → `(C) (F) (C) (Am)`, `(G4 G)` → `(G4) (G)`, `(C/E F Am F G C)` → `(C/E) (F) (Am) (F) (G) (C)` |
| Awesome God (Chorus) [B-C#] | CORO: `(Eb - Ab)` → `(Eb) - (Ab)` |
| Clamo a Cristo [C] | PUENTE 2a x2: `(Gm F)` → `(Gm) (F)` |
| Completo en ti [C] | Puente: `(G Am Em)` → `(G) (Am) (Em)` |
| Con mis manos levantadas (Simple) [E] | Estrofa: `(A/C# – B/D#)` → `(A/C#) – (B/D#)` |
| Con mis manos levantadas (Simple) [G] | Estrofa: `(C/E – D/F#)` → `(C/E) – (D/F#)` |
| Con mis manos levantadas [G-F] | Estrofa: `(C/E – D/F#)` → `(C/E) – (D/F#)` |
| Con tu sangre [D-Eb] | Estrofa: `(Dsus4 D)` → `(Dsus4) (D)`, `(A/C# B/D G/E D)` → `(A/C#) (B/D) (G/E) (D)` |
| Con tu sangre [D] | Estrofa: `(Dsus4 D)` → `(Dsus4) (D)`, `(A/C# B/D G/E D)` → `(A/C#) (B/D) (G/E) (D)` |
| Cuan grande es Dios [C] | Outro: `(G/F G)` → `(G/F) (G)`, `(F C)` → `(F) (C)` |
| Digno (Elevation) [C] | Coro 1: `(Am-)G` → `(Am) G` |
| Digno (Elevation) [D] | Coro 1: `(Bm-)A` → `(Bm) A` |
| Digno (Elevation) [Eb] | Coro 1: `(Cm-)Bb` → `(Cm) Bb` |
| Dios de promesas [B] | Puente: `(G#m F# E B)` → `(G#m) (F#) (E) (B)` |
| Eres fiel [E] | Puente: `(A C D F)` → `(A) (C) (D) (F)`, `(Bb Bb A)` → `(Bb) (Bb) (A)`, `(F E C)` → `(F) (E) (C)` |
| Eres Rey de los cielos [A] | Coro 2: `(A E)` → `(A) (E)` |
| Eres Rey de los cielos [F] | Coro 2: `(F C)` → `(F) (C)` |
| Exáltale [F] | Coro: `(Am/F Eb/G# Bb/G Bb/C)` → `(Am/F) (Eb/G#) (Bb/G) (Bb/C)` |
| Hay poder [E-F-F#-G-A] | CORO (1er VUELTA): `(A - E)` → `(A) - (E)`, `(F#m/B - B7)` → `(F#m/B) - (B7)`; CORO (2da VUELTA): `(B - F#)` → `(B) - (F#)`, `(G#m/C# - C#7)` → `(G#m/C#) - (C#7)`; CORO (3ra VUELTA): `(C - G)` → `(C) - (G)`, `(Am/D - D7)` → `(Am/D) - (D7)`; CORO (4ta VUELTA): `(D - A)` → `(D) - (A)`, `(Bm/E - E7)` → `(Bm/E) - (E7)` |
| Hay poder [G-Ab-A-Bb-C] | CORO (1er VUELTA): `(C - G)` → `(C) - (G)`, `(Am/D - D7)` → `(Am/D) - (D7)`; CORO (2da VUELTA): `(D - A)` → `(D) - (A)`, `(Bm/E - E7)` → `(Bm/E) - (E7)`; CORO (3ra VUELTA): `(Eb - Bb)` → `(Eb) - (Bb)`, `(Cm/F - F7)` → `(Cm/F) - (F7)`; CORO (4ta VUELTA): `(F - C)` → `(F) - (C)`, `(Dm/G - G7)` → `(Dm/G) - (G7)` |
| La alegría del Señor [F] | Coro: `(C F C)` → `(C) (F) (C)` |
| Lavado [B] | Estrofa 2: `(F# B C# F#)` → `(F#) (B) (C#) (F#)`; Estrofa Instrumental x2: `(B-F#-B)` → `(B)-(F#)-(B)` |
| Levanto un aleluya [D] | Coro: `(D – A – Bm – G)` → `(D) – (A) – (Bm) – (G)` |
| No has perdido [Eb] | Verso 1: `(Cm Fm Eb Bb4)` → `(Cm) (Fm) (Eb) (Bb4)`; Segunda Parte: `(Cm Fm Eb Bb4)` → `(Cm) (Fm) (Eb) (Bb4)` |
| No voy a caer [A] | Inter: `(F#m)A9` → `(F#m) A9` |
| No voy a caer [C] | Puente: `(Am)C9` → `(Am) C9` |
| Oceanos (Hillsong) [D] | Coro: `(A - D)` → `(A) - (D)` |
| Por siempre [Ab] | Intro: `(G# D# Fm C#)` → `(G#) (D#) (Fm) (C#)` |
| Por siempre [G] | Intro: `(G D Em C)` → `(G) (D) (Em) (C)` |
| Qué sería de mi [F#] | Coro: `(C/D - D)` → `(C/D) - (D)` |
| Quiero levantar mis manos [A] | Verso: `(G/A A/C#)` → `(G/A) (A/C#)`; Estribillo: `(A G D/F# E4 E A)` → `(A) (G) (D/F#) (E4) (E) (A)` |
| Quiero llenar [D-E-F-F#] | Coro: `(B/A B)` → `(B/A) (B)`, `(D/C D)` → `(D/C) (D)`, `(D#/C# D#)` → `(D#/C#) (D#)` |
| Salmo 23 [C] | Interludio 1: `(C F)` → `(C) (F)`; Interludio 2: `(F G Am C/E)` → `(F) (G) (Am) (C/E)` |
| Santo [B] | Coro 2: `(A E/G# F#4 B)` → `(A) (E/G#) (F#4) (B)` |
| Santo [C] | Coro 2: `(Bb F/A G4 C)` → `(Bb) (F/A) (G4) (C)` |
| Santo [D] | Coro 2: `(C G/B A4 D)` → `(C) (G/B) (A4) (D)` |
| Santo, Santo, Santo [C] | Coro: `(E F F# G)` → `(E) (F) (F#) (G)`, `(G Bb C Eb)` → `(G) (Bb) (C) (Eb)` |
| Santo, Santo, Santo [Eb] | Coro: `(G Ab A Bb)` → `(G) (Ab) (A) (Bb)`, `(Bb Db Eb Gb)` → `(Bb) (Db) (Eb) (Gb)` |
| Socorro [D] | Verso 1: `(Bm A)` → `(Bm) (A)` |
| Suenen dulces himnos [G-Ab-A-Bb] | Inter: `(C/D-G7-C7-G7-C7-G7-D)` → `(C/D)-(G7)-(C7)-(G7)-(C7)-(G7)-(D)`, `(C#/Eb-Ab7-C#7-Ab7-C#7-Ab7-Eb)` → `(C#/Eb)-(Ab7)-(C#7)-(Ab7)-(C#7)-(Ab7)-(Eb)` |
| Te alabaré [C-D - Eb] | Estrofa: `(F C/E F/D)` → `(F) (C/E) (F/D)` |
| Tu amor por mi [D] | Coro: `(A/C# – B/Eb)` → `(A/C#) – (B/Eb)`, `(F#/Eb – F#)` → `(F#/Eb) – (F#)` |
| Ya no soy esclavo [Bb] | Inter: `(Gm7 F A# D#` → `(Gm7) F A# D#` |
