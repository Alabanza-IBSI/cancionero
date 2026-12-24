# Pulido visual v230 (commit 5b0df77)

Capturas en `antes/` y `despues/`: 5 pantallas × 375/412 px × 3 temas × claro/oscuro (eran 7: las de reunión y editar se borraron en v294 porque mostraban nombres). Las mediciones crudas están en `metricas.json`.

## Bordes de alineación por pantalla (mín–máx entre temas y anchos)

| Pantalla | Antes | Después |
|---|---|---|
| Inicio | 2 | 2 |
| Canciones | 2 | 2 |
| Canción, modo Cantante | 4–6 | 5–6 |
| Canción, modo Músico | 5–6 | 4–6 |
| Reunión | 4 | 3 |
| Editar | 7–8 | 5–6 |
| Ajustes | 9–11 | 4–5 |

Algunos bordes que quedan son artefactos de la medición: el ✎ y el ▶ Escuchar en línea después de un título que se parte en dos renglones, y el corrimiento óptico de −6 px de la flecha de volver.

## Animaciones (CPU ×4, frames de más de 33 ms)

| Animación | Antes | Después |
|---|---|---|
| Cambio de pantalla | 2 (129 ms, render de la pantalla) | 2 (121 ms) |
| Deslizar canción | 1 | 1 |
| Abrir hoja | 46–50 ms en el primer intento con sombra | 0 (sin la sombra grande; 29 ms como peor frame) |
| Cerrar hoja | — | 0 |
| Desplazamiento automático | — | 0 |

## Chequeos automáticos (84 capturas)

- Ninguna pantalla con scroll horizontal.
- Ningún botón partido en dos renglones ni cortado con "…".
- No hay texto chico con peso fino.
- Foco con Tab en inicio, canciones, canción /m, reunión y ajustes: sin problemas.
- Pasan las 14 pruebas de `pruebas/`.

## Canciones con renglones de más de 375 px (15 de 193)

Son las que se pasan del ancho aun con la letra más chica (11 px). Entre paréntesis, cuántos px se pasan.

al-que-es-digno (59), alabadle (6), cara-a-cara (167), con-mis-manos-levantadas-2 (102), con-mis-manos-levantadas-simple-2 (6), con-tu-sangre (9), digno-de-gloria (141), eres-mi-amigo-fiel (6), este-es-mi-deseo-andrea (107, medido a 17 px), for-the-lord-is-good (2), lavado (45), mi-vida-eres-tu (279), perfume-a-tus-pies (19), porque-bueno-es-dios (10), una-vez-3 (12).

**Propuesta (sin aplicar):** cuando un renglón no entra ni con la letra mínima, aplicar solo `.lines.wrap`, que ya existe y parte por pares acorde+sílaba. Los renglones que tienen solo acordes se cortan entre grupos de acordes.

## Lo que no se aplicó

- **Renglones largos:** queda solo la propuesta de arriba. Cambia cómo se ve la canción, así que hay que aprobarla.
- **Barra lateral de 3 px** en `.lines .edp` (partes editables) y en `.pc.swipe` (borrar deslizando): el detector de impeccable las marca como "side-tab", pero se dejaron porque ya existían y cumplen una función.
- **Cambio de pantalla de unos 121 ms con CPU ×4:** el costo es dibujar la pantalla nueva, no la animación. Se mejoró poco.
- **Vista previa del link:** og.png responde 200 en el sitio publicado, pero no se probó dentro de WhatsApp.
- **Sin tocar, por consigna:** impresión/PDF de reuniones, el motor, main, IBSI, la planilla y las reuniones reales.
