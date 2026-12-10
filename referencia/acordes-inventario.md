# Inventario de acordes (fase 7: diagrama del acorde)

Hecho el 10-12-2026, sin tocar la app ni el motor. Fuente:
- **311 Word** de `D:\OneDrive\Songs`, leídos con las mismas reglas del conversor (`motor/Convertir.js`: `chordyNota_`, `CH_RE`): solo renglones de acordes, sin el título.
- **292 canciones de PRUEBA** (lo que manda el motor, ya convertido). Tienen 395 acordes distintos; solo 10 no están en los Word de OneDrive: Abdim/B, Cm11, G#aug/D, Bbm7, Fm7/C#, Eb/F, Gadd6, B/F, A#/F, BbM7/D. PRUEBA no tiene canciones cargadas desde la app (las 292 vienen de Word).

## 0. Decisiones de Lautaro (10-12-2026)

**Significados en los Word:**
- **"2" = add2/add9:** tríada **con** 3.ª + la 2.ª (B2 = B C# D# F#).
- **"9" = add9:** tríada + 9.ª, **sin** 7.ª (E9 = E G# B F#).
- **"4" = add4:** tríada **con** 3.ª + la 4.ª (F#4 = F# A# B C#). **No es sus4.**
- **"7dim" = dim7**, disminuido completo (B D F Ab).
- **m711 → m11, m79 → m9, 74 → 7sus4** (simplificados). Ojo: con "4" = add4, "Bb74" podría ser 7 con 4.ª agregada (Bb D Eb F Ab) en vez de 7sus4 (Bb Eb F Ab); aparece 1 vez. Queda 7sus4 hasta que digas otra cosa.
- En guitarra, chords-db no tiene add4 ni add2 con ese nombre, pero tiene **add11** (mismas notas que add4: raíz, 3.ª, 4.ª/11.ª, 5.ª) y **add9** (mismas notas que add2). Se usan esas posiciones y el título dice el acorde como en el Word.

**Teclado SVG (2 octavas):**
- Los intervalos 0 a 9 quedan fijos en la octava base.
- Solo 10 y 11 (7.ª menor y mayor) pasan a la octava siguiente cuando raíz + intervalo ≥ 12.
- Las extensiones de 12 o más (9.ª, 11.ª) toman la octava más alta alcanzada por las notas de abajo y quedan agrupadas, nunca estiradas (se acepta algo de amontonamiento en las 9.ª).
- Familias de 11.ª: la nota se compara con la raíz de la estructura superior (si queda debajo, sube una octava).

**Voicings a dos manos (MD / MI = raíz o bajo):**

| Acorde | Mano derecha | Mano izquierda |
|---|---|---|
| maj7 | tríada menor sobre la 3.ª mayor | raíz |
| m7 | tríada mayor sobre la 3.ª menor | raíz |
| m7b5 | tríada menor sobre la 3.ª menor | raíz |
| 7 | tríada disminuida sobre la 3.ª (G7 = Bdim/G) | raíz |
| m9 | maj7 sobre la b3 | raíz |
| maj11 | tríada mayor sobre la 2.ª | raíz |
| 11 | tríada mayor sobre la bVII | raíz |
| m11 | maj9 sobre la b3 (b3, b7, 9, 11, sin 5.ª) | raíz |
| Con bajo (C/E) | la del acorde | el bajo |
| El resto | tríada o tétrada simple | raíz |

En el piano se marca qué notas son de la mano izquierda y cuáles de la derecha.

## 1. Resumen

| | |
|---|---|
| Acordes distintos tal como están escritos (Word) | **401** |
| Apariciones en total | 17800 |
| Tipos de acorde (sufijo: m, m7, 4, 2, maj7…) | **39** |
| Acordes con bajo distinto (C/E, D/F#…) | 211 distintos, 3420 apariciones (19 %) |
| Formas con bajo (tipo + intervalo del bajo) | 56 |

**Con el transporte a los 12 tonos:** el dibujo depende solo del tipo y, si tiene bajo, de a qué distancia está el bajo. Entonces lo que hay que poder dibujar es **39 tipos × 12 raíces = 468 acordes**, más **56 formas con bajo × 12 = 672**: en total **1140 acordes posibles** (con enarmónicos, C# = Db, cuentan una sola vez).

## 2. Tipos de acorde (con cuántas veces aparecen)

| Tipo | Veces | Ejemplos | Guitarra (chords-db) |
|---|---|---|---|
| (mayor) | 12665 | C F G Eb Bb Ab | major |
| m | 2545 | Em Am Dm Cm Fm Gm | minor |
| m7 | 758 | Am7 C#m7 Bm7 Em7 Dm7 F#m7 | m7 |
| 4 | 387 | G4 C4 B4 E4 A4/D F4/Bb | sus4 (?: en estos Word "G4" = Gsus4) |
| 2 | 299 | B2 C2 E2 D2 F2 Eb2 | sus2 o add9 (?: "B2" se usa para los dos) |
| 9 | 200 | G9 A9 D9 A9/C# C9 E9 | 9 o add9 (?: en alabanza "G9" suele ser add9) |
| 7 | 169 | D7/Ab A7/G C#7 D7/C F#7 G7/E | 7 |
| sus | 165 | F#sus Asus Esus Esus/G# Gsus Gsus/B | sus4 |
| sus4 | 133 | C#sus4 Esus4 Asus4 Csus4 Bsus4 Bsus4/A | sus4 |
| maj7 | 60 | Bmaj7 Emaj7 Amaj7 Cmaj7 Gmaj7 Fmaj7 | maj7 |
| 5 | 57 | A5 F5 G5 D5 B5 B5/G | 5 |
| add9 | 50 | Cadd9 Eadd9 Aadd9 Gadd9 Fadd9 Dadd9 | add9 |
| dim | 43 | Ddim/Bb F#dim/C A#dim/F# Fdim C#dim/A Bdim/G | dim |
| sus2 | 42 | Bbsus2 Bsus2 Fsus2 Gsus2 Asus2 C#sus2 | sus2 |
| 7M | 28 | A7M/C# C7M/E Eb7M E7M/B G7M C7M | maj7 |
| maj9 | 25 | Dmaj9 Bbmaj9 Cmaj9/A Ebmaj9 Emaj9 | maj9 |
| dim7 | 23 | Bdim7/D Ddim7 Gdim7 F#dim7 Fdim7 Edim7/F# | dim7 |
| 6 | 20 | C6/G G6/A A6 C6/D | 6 |
| 11 | 20 | F11 E11 G11 Eb11 D11 | 11 |
| add2 | 16 | Bbadd2 Gbadd2 Dadd2 Cadd2 | add9 |
| aug | 15 | Gaug/C# G#aug/A# Bbaug/E Baug/C# Aaug/B Abaug/D | aug |
| M7 | 15 | AM7/F# AM7/C# CM7/E GM7/B | maj7 |
| m79 | 10 | D#m79 Dm79 F#m79 | m9 |
| m11 | 8 | Am11 F#m11 Em11 | m11 |
| 7dim | 8 | G7dim F#7dim D#7dim | — (?: ¿dim7?, ¿7b5?) |
| maj | 6 | Amaj Fmaj | major |
| m9 | 6 | Em9 F#m9 Gm9 | m9 |
| º | 5 | Dº Gbº Gº | dim |
| 7#9 | 5 | E7#9 | 7#9 |
| 7aug5 | 4 | Eb7aug5/C# | aug7 |
| 7sus4 | 3 | A7sus4 B7sus4 | 7sus4 |
| m711 | 2 | Cm711 | m11 (sin la 7.ª escrita aparte: igual) |
| m2 | 2 | Cm2 | madd9 |
| 74 | 1 | Bb74 | 7sus4 |
| m7b5 | 1 | D#m7b5 | m7b5 |
| mmaj7 | 1 | Emmaj7/C# | mmaj7 |
| add4 | 1 | Eadd4 | add11 |
| maj11 | 1 | F#maj11 | maj11 |
| m6 | 1 | D#m6 | m6 |

## 3. Formas con bajo (intervalo en semitonos desde la raíz)

"/+4" = bajo en la 3.ª mayor (C/E), "/+7" = en la 5.ª (C/G), "/+9" = en la 6.ª (B/G#), etc.

| Forma | Veces | Ejemplos |
|---|---|---|
| /+4 | 1629 | G/B B/D# C/E C#/F F#/Bb |
| /+9 | 852 | B/G# F#/D# E/C# F#/Eb B/Ab |
| /+7 | 198 | D/A Bb/F C/G A/E B/F# |
| /+2 | 120 | C#/Eb E/F# G/A C/D F/G |
| m/+8 | 83 | F#m/D Bm/G C#m/A Em/C Dm/Bb |
| /+5 | 70 | E/A C/F D/G B/E G/C |
| /+10 | 62 | E/D C#/B A/G F#/E G/F |
| m/+3 | 57 | Dm/F Gm/Bb C#m/E Am/C Bm/D |
| m/+10 | 23 | Gm/F Dm/C Em/D |
| m/+5 | 22 | Am/D Abm/C# F#m/B G#m/C# Bm/E |
| 2/+9 | 20 | Bb2/G G2/E D2/B Eb2/C F2/D |
| /+8 | 16 | C#/A C/G# F#/D B/G |
| dim/+8 | 15 | Ddim/Bb A#dim/F# C#dim/A Bdim/G Cdim/Ab |
| 2/+4 | 15 | G2/B A2/C# Bb2/D C2/E |
| 7/+2 | 15 | F7/G E7/F# |
| 7M/+4 | 14 | A7M/C# C7M/E |
| 4/+5 | 13 | A4/D F4/Bb G4/C |
| m/+7 | 13 | Gm/D Fm/C Dm/A Am/E |
| 6/+2 | 12 | G6/A C6/D |
| M7/+9 | 10 | AM7/F# |
| m7/+8 | 10 | Am7/F F#m7/D Dm7/Bb Cm7/Ab |
| 9/+4 | 9 | A9/C# F9/A G9/B |
| 4/+9 | 9 | C4/A G4/E F#4/D# |
| aug/+2 | 8 | G#aug/A# Baug/C# Aaug/B |
| 7/+4 | 8 | A7/C# D7/F# C7/E B7/D# |
| dim/+3 | 8 | C#dim/E Cdim/D# Bdim/D |
| sus/+5 | 8 | Gsus/C |
| /+3 | 7 | G#/B B/D C#/E |
| sus4/+10 | 7 | Bsus4/A Dsus4/C Csus4/Bb |
| aug/+6 | 7 | Gaug/C# Bbaug/E Abaug/D |
| 6/+7 | 6 | C6/G |
| /+11 | 6 | C/B Eb/D D/C# F/E |
| 9/+9 | 6 | C9/A B9/G# |
| sus/+7 | 6 | Bsus/F# Dsus/A Gsus/D |
| 7/+10 | 5 | A7/G D7/C G7/F F7/D# |
| 7/+9 | 5 | G7/E E7/C# |
| M7/+4 | 5 | AM7/C# CM7/E GM7/B |
| 7aug5/+10 | 4 | Eb7aug5/C# |
| dim7/+3 | 3 | Bdim7/D |
| m7/+3 | 3 | Am7/C Cm7/Eb |
| maj7/+9 | 3 | Cmaj7/A Fmaj7/D |
| maj9/+9 | 3 | Cmaj9/A |
| dim/+9 | 3 | Fdim/D |
| dim7/+2 | 3 | Edim7/F# Fdim7/G Gdim7/A |
| 7/+7 | 3 | B7/F# |
| /+0 | 2 | D/D |
| 7/+6 | 2 | D7/Ab |
| dim/+6 | 2 | F#dim/C |
| sus/+4 | 2 | Esus/G# Gsus/B |
| m/+9 | 2 | Fm/D G#m/F |
| 7M/+7 | 1 | E7M/B |
| 4/+10 | 1 | D4/C |
| mmaj7/+9 | 1 | Emmaj7/C# |
| 5/+8 | 1 | B5/G |
| dim7/+1 | 1 | Fdim7/F# |
| maj7/+11 | 1 | Dmaj7/C# |

## 4. Qué se puede dibujar en cada instrumento

### Piano / Teclado — calculado
- Las notas de cada acorde salen de una fórmula (raíz + intervalos del tipo; el bajo, si hay, abajo a la izquierda). Con eso se cubren **los 1140**, sin tabla.
- En el repo no había fórmulas de voicing: las pasó Lautaro (sección 0).

### Bajo — calculado
- Diagrama del mástil (4 cuerdas, trastes 0–12): la nota del bajo marcada fuerte (la que va después de "/" o, si no hay, la raíz) y las otras notas del acorde más suaves. Cubre **todos**.

### Guitarra — tabla abierta
- **chords-db** (`@tombatossals/chords-db` 0.6.0): **licencia MIT**, "Copyright (c) 2016 David Rubert". Se puede usar copiando el JSON con el aviso de copyright. 12 tonos (C, C#, D, Eb, E, F, F#, G, Ab, A, Bb, B), varias posiciones por acorde.
- Sufijos: major, minor, dim, dim7, sus, sus2, sus4, sus2sus4, 7sus4, alt, aug, 5, 6, 69, 7, 7b5, aug7, 9, 9b5, aug9, 7b9, 7#9, 11, 9#11, 13, maj7, maj7b5, maj7#5, maj7sus2, maj9, maj11, maj13, m6, m69, m7, m7b5, m9, m11, mmaj7, mmaj7b5, mmaj9, mmaj11, add9, madd9, add11, y con bajo solo "/X" (mayor), "m/X" y "m9/X", más "7/G".
- **Tipos:** con la tabla de la sección 2, todos los tipos tienen equivalente salvo **7dim** (8 veces). Hay **5 dudosos** que hay que decidir: 4, 2, 9, 7dim, m711.
- **Con bajo:** chords-db solo tiene mayor/X, m/X y m9/X. No tiene 2/X, 7/X, 7M/X, 4/X, 6/X, dim/X, aug/X, etc. **No pude confirmar** que "/X" y "m/X" estén en las 12 raíces (el lector web leyó solo el principio del archivo de 378 KB); se verifica al bajarlo.

## 5. Lo que no se podría dibujar y qué propongo

| Caso | Dónde falla | Propuesta |
|---|---|---|
| **7dim** (G7dim, F#7dim, D#7dim; 8 veces) | Guitarra; en piano y bajo no se sabe qué notas son | Mirar las 3 canciones y decidir si es dim7 o 7b5; corregirlo en el Word o tratarlo como dim7 |
| **4, 2, 9** (387 + 299 + 200 veces) | Todos: la fórmula depende de lo que significan | Decidir una vez: 4 = sus4; 2 = sus2 (o add9); 9 = add9 (o 9 con 7.ª). Recomiendo 4=sus4, 2=add9, 9=add9 (uso habitual en alabanza) |
| **m711** (Cm711), **74** (Bb74), **m79** | Nombres raros | Simplificar: m711 = m11, 74 = 7sus4, m79 = m9 |
| **Con bajo que chords-db no tiene** (2/X, 7/X, 7M/X, 4/X, dim/X…) | Guitarra | Mostrar el diagrama del acorde sin bajo y, abajo, "Bajo en X" (el guitarrista suele tocarlo igual). Piano y bajo lo dibujan entero |
| **Acordes con bajo en guitarra que sí están** (C/E, D/F#…) | — | Usar los de chords-db |
| Notas entre paréntesis ("(BAJO: Eb G Bb)") | No son acordes | No se tocan, no abren diagrama |
| Cualquier acorde que la fórmula no reconozca | Todos | Hojita con solo las notas ("C – E – G"), sin diagrama |

## 6. Cómo se vería

- **Dónde:** en Músico, tocar un acorde (sobre la letra o en un renglón de acordes) abre una hojita desde abajo, como "¿Dónde la escuchás?". Título: el acorde como se ve en pantalla (ya transportado y en el cifrado elegido: C / Do / grados). No abre en Cantante (no hay acordes).
- **Tamaño a 375 px:** ancho completo menos márgenes (≈ 343 px). Piano: 2 octavas, ~300 × 110 px. Guitarra: 6 cuerdas × 5 trastes, ~180 × 200 px, con ‹ › para otras posiciones. Bajo: 4 cuerdas × 12 trastes en horizontal, ~330 × 110 px. Abajo, las notas en texto ("D – F# – A"). La hojita entera ~300 px de alto: la letra de arriba se sigue viendo.
- **Instrumento:** el de la reunión (lo que esa persona toca en la banda de la reunión, fase 4); si no está en la banda, el del perfil (fase 3); si no hay, piano. En la hojita, tres botones Piano · Guitarra · Bajo para cambiarlo en ese momento (se recuerda en el teléfono hasta la próxima reunión). Voz, batería u otros sin diagrama → piano.
- **Mientras corre el desplazamiento automático:** tocar el acorde lo pausa (ya pasa al tocar la pantalla).

## 7. Lista completa (Word: acorde · veces · canciones)

G · 1634 · 166  
D · 1397 · 146  
C · 1377 · 147  
F · 1156 · 123  
A · 1110 · 136  
E · 897 · 101  
Bb · 524 · 62  
Am · 439 · 84  
B · 408 · 59  
Bm · 324 · 68  
F#m · 312 · 59  
F# · 307 · 41  
Dm · 305 · 66  
C/E · 294 · 65  
D/F# · 271 · 59  
Em · 256 · 72  
G/B · 249 · 61  
A/C# · 245 · 58  
Eb · 226 · 37  
D# · 178 · 11  
Ab · 159 · 21  
C/A · 158 · 32  
C# · 152 · 27  
G# · 146 · 13  
Gm · 144 · 37  
C#m · 144 · 42  
F/D · 135 · 27  
G/E · 130 · 27  
G#m · 127 · 21  
Cm · 126 · 22  
Am7 · 126 · 30  
Bm7 · 120 · 31  
Em7 · 118 · 19  
E/G# · 109 · 37  
D/B · 107 · 24  
F/A · 96 · 31  
Fm · 92 · 15  
F#m7 · 90 · 18  
Dm7 · 87 · 19  
B/D# · 79 · 20  
A/F# · 78 · 19  
C#m7 · 77 · 16  
Bb/D · 76 · 19  
Bb/G · 73 · 17  
Eb/G · 70 · 15  
G4 · 69 · 21  
C9 · 62 · 9  
E/C# · 59 · 17  
D2 · 55 · 13  
D4 · 54 · 17  
C4 · 53 · 17  
C/D · 47 · 19  
E4 · 46 · 13  
Esus · 44 · 5  
C#/F · 42 · 10  
Bbm · 41 · 10  
Cm7 · 41 · 11  
A4 · 40 · 14  
B/G# · 38 · 12  
C2 · 38 · 9  
C/G · 35 · 11  
A9 · 35 · 6  
G/D · 34 · 14  
Gm7 · 34 · 9  
A2 · 33 · 8  
Am/F · 31 · 4  
D#m · 29 · 5  
D/A · 28 · 9  
F2 · 28 · 7  
G2 · 28 · 8  
Dsus4 · 28 · 10  
Bb4 · 27 · 7  
B4 · 26 · 10  
F/C · 26 · 10  
Asus · 26 · 6  
A/E · 24 · 8  
F#/A# · 24 · 8  
D5 · 24 · 4  
Csus · 24 · 3  
E2 · 23 · 6  
Bsus · 23 · 3  
Gsus4 · 22 · 9  
Esus4 · 21 · 7  
E/B · 21 · 5  
D9 · 21 · 4  
Ab/C · 21 · 5  
B/Eb · 20 · 6  
Cadd9 · 20 · 6  
B7 · 20 · 4  
Cmaj7 · 20 · 6  
G#m7 · 20 · 5  
Bsus4 · 19 · 6  
Gsus · 19 · 3  
F4 · 19 · 3  
F9 · 19 · 5  
A# · 18 · 3  
G7 · 18 · 7  
D7 · 18 · 8  
Eb2 · 17 · 4  
Fm7 · 17 · 3  
A/D · 17 · 3  
E/A · 16 · 3  
F#/Eb · 16 · 4  
D/C · 16 · 6  
F#/D# · 15 · 5  
B2 · 15 · 3  
Eb/C · 15 · 5  
Bb/C · 15 · 7  
Fadd9 · 15 · 3  
Bbsus2 · 14 · 1  
C7 · 14 · 7  
E7 · 14 · 3  
D#m7 · 14 · 4  
A5 · 13 · 3  
G/F · 13 · 6  
Csus4 · 13 · 6  
Db · 13 · 3  
Gm/F · 13 · 1  
Gm/Eb · 13 · 2  
C#4 · 13 · 3  
Bb2 · 12 · 4  
D/E · 12 · 5  
B/C# · 12 · 7  
C#/Bb · 12 · 3  
Ab/F · 12 · 2  
Bsus2 · 12 · 2  
Dsus · 12 · 2  
D/G · 11 · 5  
F#/Bb · 11 · 6  
Am/C · 11 · 4  
Dmaj7 · 11 · 3  
Emaj7 · 10 · 3  
Bb/F · 10 · 6  
B/F# · 10 · 5  
F#4 · 10 · 7  
C#7 · 10 · 7  
G9 · 10 · 4  
AM7/F# · 10 · 1  
Em/G · 10 · 3  
G#/C · 10 · 2  
Eb9 · 10 · 1  
C#9 · 10 · 1  
C#2 · 10 · 2  
G/A · 9 · 6  
Asus4 · 9 · 5  
F/G · 9 · 5  
Dmaj9 · 9 · 1  
Bbmaj9 · 9 · 1  
F7 · 9 · 5  
C#m/A · 9 · 4  
A7 · 9 · 4  
E/Ab · 8 · 4  
A/G · 8 · 3  
G#7 · 8 · 3  
A/B · 8 · 4  
Gadd9 · 8 · 2  
G6/A · 8 · 3  
C7M · 8 · 2  
F7/G · 8 · 2  
Bbm/C# · 8 · 2  
F#9 · 8 · 2  
Gsus/C · 8 · 2  
C/F · 7 · 5  
E/D · 7 · 3  
F#m/D · 7 · 5  
Bm/G · 7 · 2  
B/E · 7 · 2  
A7M/C# · 7 · 2  
C7M/E · 7 · 2  
Eb/Bb · 7 · 3  
Dm/C · 7 · 2  
A2/C# · 7 · 3  
F#/B · 7 · 2  
F#dim7 · 7 · 2  
E7/F# · 7 · 2  
Fdim7 · 7 · 2  
Asus2 · 7 · 2  
Dm/F · 6 · 3  
Gm/Bb · 6 · 3  
C6/G · 6 · 1  
G#4 · 6 · 2  
Dm/Bb · 6 · 3  
Ebsus4 · 6 · 3  
F11 · 6 · 1  
B9 · 6 · 3  
D#dim · 6 · 3  
Fsus2 · 6 · 1  
E5 · 6 · 1  
A4/D · 5 · 2  
G5 · 5 · 2  
C#sus4 · 5 · 1  
F#/E · 5 · 3  
Bb7 · 5 · 3  
Ab2 · 5 · 2  
A9/C# · 5 · 3  
C#dim/A · 5 · 4  
F#m/B · 5 · 3  
E7#9 · 5 · 1  
E11 · 5 · 1  
G11 · 5 · 1  
G2/E · 5 · 1  
F#/D · 5 · 1  
B/G · 5 · 1  
F4/Bb · 4 · 1  
F5 · 4 · 1  
G4/C · 4 · 1  
Gm/D · 4 · 1  
G/C · 4 · 1  
Am11 · 4 · 1  
B/A · 4 · 3  
Eadd9 · 4 · 1  
Gmaj7 · 4 · 2  
Em/C · 4 · 3  
Dsus4/C · 4 · 2  
Bbaug/E · 4 · 2  
Baug/C# · 4 · 2  
Fmaj7 · 4 · 3  
G2/B · 4 · 2  
Fm/Ab · 4 · 1  
Am/D · 4 · 4  
E7/C# · 4 · 1  
Abm/C# · 4 · 1  
C/Bb · 4 · 2  
Bm/E · 4 · 3  
B5 · 4 · 2  
Am7/F · 4 · 2  
Cm/D# · 4 · 1  
D#/G · 4 · 2  
G7M · 4 · 1  
D#m/B · 4 · 1  
Cm7/Ab · 4 · 1  
Eb7aug5/C# · 4 · 1  
Bbadd2 · 4 · 1  
Gbadd2 · 4 · 1  
Dadd2 · 4 · 1  
Cadd2 · 4 · 1  
D#m79 · 4 · 2  
Dm79 · 4 · 2  
Am/E · 4 · 2  
C6/D · 4 · 1  
B/Ab · 3 · 1  
C#/Eb · 3 · 2  
E/F# · 3 · 2  
G#/B · 3 · 2  
Bdim7/D · 3 · 1  
F#/C# · 3 · 3  
Amaj · 3 · 1  
Fmaj · 3 · 1  
Abm · 3 · 2  
Bb/Ab · 3 · 2  
Fm/C · 3 · 1  
Cmaj9/A · 3 · 1  
Cm/Eb · 3 · 2  
Em9 · 3 · 2  
Cdim/Ab · 3 · 1  
Bb2/G · 3 · 1  
C4/A · 3 · 1  
G7dim · 3 · 2  
Edim · 3 · 2  
C#dim/E · 3 · 2  
G4/E · 3 · 2  
C9/A · 3 · 2  
C#/A · 3 · 2  
F#7dim · 3 · 2  
Cdim/D# · 3 · 2  
F#4/D# · 3 · 2  
B9/G# · 3 · 2  
Cdim/G# · 3 · 2  
C/G# · 3 · 2  
Fdim/D · 3 · 1  
Em/D · 3 · 2  
B7/F# · 3 · 1  
B7/D# · 3 · 1  
D2/B · 3 · 1  
Eb2/C · 3 · 1  
F2/D · 3 · 1  
C2/A · 3 · 1  
Emaj9 · 3 · 1  
Bmaj7 · 2 · 1  
D/D · 2 · 1  
D7/Ab · 2 · 1  
F#7 · 2 · 2  
C#m/E · 2 · 1  
Ebm · 2 · 2  
Cm711 · 2 · 1  
Gbº · 2 · 1  
Gº · 2 · 1  
Amaj7 · 2 · 1  
Bsus4/A · 2 · 1  
Gaug/C# · 2 · 1  
G#aug/A# · 2 · 1  
Cm7/Eb · 2 · 2  
Aaug/B · 2 · 1  
B/D · 2 · 2  
F#dim/C · 2 · 2  
Cmaj7/A · 2 · 1  
C#/E · 2 · 1  
Bm/D · 2 · 1  
Bbmaj7 · 2 · 2  
D7/F# · 2 · 2  
C7/E · 2 · 2  
Fdim · 2 · 2  
Bdim/G · 2 · 2  
F#m11 · 2 · 1  
Em11 · 2 · 1  
E9 · 2 · 1  
F9/A · 2 · 1  
G9/B · 2 · 1  
Cm2 · 2 · 1  
Bb9 · 2 · 1  
Dm/A · 2 · 1  
Em/A · 2 · 1  
Cdim · 2 · 2  
Bdim · 2 · 2  
D#7 · 2 · 1  
D#7dim · 2 · 1  
Gm9 · 2 · 1  
Bdim/D · 2 · 1  
Eb11 · 2 · 1  
D11 · 2 · 1  
Bb2/D · 2 · 1  
CM7/E · 2 · 1  
C2/E · 2 · 1  
GM7/B · 2 · 1  
D/C# · 2 · 1  
F7/D# · 2 · 1  
Gsus2 · 2 · 1  
Bsus/F# · 2 · 1  
F#m79 · 2 · 1  
F/E · 2 · 1  
Dadd9 · 2 · 1  
B7sus4 · 2 · 1  
A6 · 2 · 1  
Dsus/A · 2 · 1  
Gsus/D · 2 · 1  
F#sus · 1 · 1  
Ddim/Bb · 1 · 1  
C#/B · 1 · 1  
A7/G · 1 · 1  
D7/C · 1 · 1  
G7/E · 1 · 1  
Dº · 1 · 1  
Bb74 · 1 · 1  
Eb7M · 1 · 1  
D#m7b5 · 1 · 1  
E7M/B · 1 · 1  
Aadd9 · 1 · 1  
Am7/C · 1 · 1  
Csus4/Bb · 1 · 1  
Abaug/D · 1 · 1  
A7sus4 · 1 · 1  
Fmaj7/D · 1 · 1  
D4/C · 1 · 1  
Emmaj7/C# · 1 · 1  
Ebm7 · 1 · 1  
Ddim7 · 1 · 1  
Gdim7 · 1 · 1  
Fsus4 · 1 · 1  
Esus/G# · 1 · 1  
Gsus/B · 1 · 1  
Fm/C# · 1 · 1  
A#dim/F# · 1 · 1  
Eb/G# · 1 · 1  
A7/C# · 1 · 1  
Ab7 · 1 · 1  
C/B · 1 · 1  
Eb/D · 1 · 1  
Absus4 · 1 · 1  
G#m/C# · 1 · 1  
Cm/F · 1 · 1  
Dm/G · 1 · 1  
F#m7/D · 1 · 1  
F#m9 · 1 · 1  
Dm7/Bb · 1 · 1  
Bbsus4 · 1 · 1  
Eadd4 · 1 · 1  
Ebmaj7 · 1 · 1  
Fm/D · 1 · 1  
B5/G · 1 · 1  
G7/F · 1 · 1  
F#maj11 · 1 · 1  
A#7 · 1 · 1  
D#m6 · 1 · 1  
Edim7/F# · 1 · 1  
Fdim7/G · 1 · 1  
Fdim7/F# · 1 · 1  
A#m · 1 · 1  
Dmaj7/C# · 1 · 1  
Gdim7/A · 1 · 1  
D#/C# · 1 · 1  
C#/D# · 1 · 1  
A#/G · 1 · 1  
Eb4 · 1 · 1  
Ebmaj9 · 1 · 1  
AM7/C# · 1 · 1  
Gb · 1 · 1  
Ebm/Gb · 1 · 1  
C#sus2 · 1 · 1  
F#/G# · 1 · 1  
G#m/E · 1 · 1  
G#m/F · 1 · 1
