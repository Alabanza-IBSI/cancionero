---
name: Cancionero
description: Cancionero de alabanza para el celular — letra, acordes, tonos y reuniones, legible en el atril durante el culto.
colors:
  # Zafiro afinado, claro (por defecto)
  bg: "#f2f5fa"
  card: "#ffffff"
  ink: "#1d2236"
  mute: "#566380"
  line: "#d8e0ec"
  chord: "#036cb8"
  chord-soft: "#e2edf9"
  accent: "#06457f"
  accent-soft: "#dfe8f5"
  section: "#c2410c"
  danger: "#b42318"
  hero: "#06457f"
  hero-ink: "#f2f5fa"
  hero-chip: "#a8c4ec"
  hero-key: "#cfe0f7"
  online: "#2f9e5b"
  print-chord: "#0a3d8f"
  # Zafiro afinado, oscuro (prefers-color-scheme: dark o data-theme="dark")
  dark-bg: "#1c2031"
  dark-card: "#262b40"
  dark-ink: "#e8ecf5"
  dark-mute: "#9aa6c0"
  dark-line: "#353d58"
  dark-chord: "#7fb6f2"
  dark-chord-soft: "#243655"
  dark-accent: "#c9d9f2"
  dark-accent-soft: "#323a57"
  dark-section: "#ff9a5c"
  dark-danger: "#ff6b5e"
typography:
  brand:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(30px, 9vw, 38px)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(26px, 8vw, 34px)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
    lineHeight: 1.4
  key:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
  lyric:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "var(--fs, 17px)"
    fontWeight: 400
    lineHeight: 1.35
  chord:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.95em"
    fontWeight: 700
    lineHeight: 1.35
rounded:
  in: "8px"
  btn: "12px"
  card: "14px"
  big: "20px"
  pill: "99px"
spacing:
  gutter: "max(4.5vw, 16px)"
  sp-1: "4px"
  sp-2: "8px"
  sp-3: "12px"
  sp-4: "16px"
  sp-5: "24px"
  row: "60px"
  control: "40px"
  max-width: "900px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.btn}"
    padding: "0 18px"
    height: "44px"
  button-primary-wide:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.card}"
    height: "52px"
  button-neutral:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.btn}"
    padding: "0 12px"
    height: "40px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "#ffffff"
    rounded: "{rounded.btn}"
    padding: "0 12px"
    height: "40px"
  control-group:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.btn}"
    height: "40px"
  key-chip:
    backgroundColor: "{colors.chord-soft}"
    textColor: "{colors.chord}"
    typography: "{typography.key}"
    rounded: "{rounded.pill}"
    height: "32px"
    padding: "0 10px"
  key-stamp:
    backgroundColor: "{colors.chord-soft}"
    textColor: "{colors.chord}"
    rounded: "{rounded.card}"
    padding: "8px 10px 6px"
  tile:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.card}"
    padding: "18px 16px 16px"
    height: "140px"
  hero-card:
    backgroundColor: "{colors.hero}"
    textColor: "{colors.hero-ink}"
    rounded: "{rounded.big}"
    padding: "18px 18px 16px"
  list-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "12px 4px"
    height: "60px"
  search:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.pill}"
    padding: "12px 14px 12px 44px"
    height: "48px"
  bottom-sheet:
    backgroundColor: "{colors.card}"
    rounded: "20px 20px 0 0"
    padding: "8px {spacing.gutter} 18px"
  confirm:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.card}"
    padding: "10px 12px"
---

# Design System: Cancionero

> Tema **Zafiro afinado**, elegido por el Dueño el 30-11-2026 (v81) entre las tres propuestas de `referencia/archivo/propuestas/maqueta.html`. Describe la app como está en la rama `desarrollo`; la fuente de verdad son los tokens de `:root` en `css/app.css`.

## Overview

**Creative North Star: "El atril del culto".**

Herramienta de uso (modo *Operate*): se abre en el celular, de pie, con poca luz o al sol, y hay que leer letra y acordes de un vistazo a la distancia del atril. Zafiro conserva la identidad que ya tenía la app (azules profundos, Fraunces en los títulos, Inter en la interfaz) y la afina: menos radios, controles agrupados, chips de tono en píldora y acordes en una letra de ancho fijo para que se separen bien de la letra.

**Key Characteristics:**
- Azul acorde = música (acordes, tonos, chips, sello); azul profundo = acción (botones, enlaces, foco); naranja = estructura (títulos de parte).
- Tres familias con roles fijos: Fraunces para títulos, Inter para interfaz y letra, JetBrains Mono para tonos y acordes.
- Inicio con dos accesos grandes (Canciones, Reuniones) y la tarjeta azul de la próxima reunión; el resto de las pantallas con flecha de volver.
- Claro y oscuro con los mismos tokens; la tarjeta "Próxima reunión" queda azul en los dos.
- Todo lo visual son tokens: los temas Escenario y Cuaderno cambian solo valores (ver "Temas").

## Colors

Tokens en `:root` de `css/app.css`, redefinidos para oscuro en `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` y en `:root[data-theme="dark"]` (los dos bloques con los mismos valores). Automático / Claro / Oscuro se elige en Ajustes y se aplica antes de pintar (`index.html`).

### Primary
- **Azul acorde** (`--ch`, #036cb8 / oscuro #7fb6f2): acordes, tono actual, chips y sello, `x2` activo. Fondo suave `--ch-soft` (#e2edf9 / #243655). La maqueta usaba #0474c4; se oscureció apenas para llegar a 4,5:1 sobre el fondo y sobre el chip.
- **Azul acción** (`--acc`, #06457f / oscuro #c9d9f2): botón principal, flecha de volver, foco, elegido en segmentados. Fondo suave `--acc-soft` (#dfe8f5 / #323a57).

En oscuro acorde (#7fb6f2) y acción (#c9d9f2) son distintos: se mantiene "azul = música / azul claro = acción".

### Secondary
- **Naranja sección** (`--sec`, #c2410c / #ff9a5c): títulos de parte (`[Coro]`), punto del tono original, punto "sin conexión".

### Neutral
- **Fondo** `--bg` #f2f5fa / #1c2031 · **Tarjeta** `--card` #fff / #262b40 · **Tinta** `--ink` #1d2236 / #e8ecf5 · **Apagado** `--mute` #566380 / #9aa6c0 · **Línea** `--line` #d8e0ec / #353d58.

### Especiales
- **Hero** `--hero` #06457f, `--hero-ink`, `--hero-chip` #a8c4ec, `--hero-key` #cfe0f7 sobre `--hero-key-bg`: igual en los dos modos.
- **Peligro** `--danger` #b42318 / #ff6b5e · **En línea** `--ok` #2f9e5b · **Velo** `--veil`.
- Texto sobre color: `--on-acc`, `--on-danger`, `--on-ok`; chips de parte que suben/bajan `--key-up`/`--key-dn` (y sus `--on-`); elegido en hojas `--sel`/`--on-sel`; borrar deslizando `--swipe`.
- **Impresión**: `--print-paper`, `--print-ink`, `--print-mute`, `--print-ch` (blanco y negro, acordes #0a3d8f). No depende del tema.

### Contraste (texto chico, AA 4,5:1)
Claro: tinta/fondo 14,4 · apagado/fondo 5,5 · acorde/fondo 5,0 · acorde/chip 4,6 · acción/fondo 8,9 · naranja/tarjeta 5,2. Oscuro: tinta/fondo 13,7 · apagado/tarjeta 5,7 · acorde/fondo 7,6 · acorde/chip 5,7 · naranja/tarjeta 6,7.

## Typography

**Títulos:** Fraunces 600 (opsz 9..144), Georgia de respaldo (`--f-title`).
**Interfaz y letra:** Inter 400–700, system-ui de respaldo (`--f-ui`, `--f-letra`).
**Musical:** JetBrains Mono 500/700 (`--f-key` tonos, `--f-acorde` acordes, `--f-renglon` renglones de solo acordes).
Cargadas de Google Fonts en `index.html`.

### Hierarchy
- **Marca** (`--fs-brand`, clamp 30–38 px, −0.015em): "Cancionero" en el Inicio.
- **Título de pantalla** (`--fs-title`, clamp 26–34 px, −0.01em): canción, reunión, Ajustes. `text-wrap: balance`.
- **Título chico** (20–22 px Fraunces): accesos del Inicio, Cantante/Músico, títulos de hojas.
- **Cuerpo** (`--fs-body` 16 px, lh 1.5) y escala nombrada `--fs-xs` 12 · `--fs-sm` 13,5 · `--fs-ui` 14 · `--fs-md` 15 · `--fs-lg` 20 · `--fs-xl` 24.
- **Tonos** (`--fs-key` 14 px, mono 700) en chips; **sello** `--fs-stamp` 28 px mono 700.
- **Hoja Músico**: letra Inter 400; acordes **JetBrains Mono 700 a .95em en azul acorde** (ancho fijo y color: se distinguen de la letra a la distancia del atril); renglones de solo acordes en mono; títulos de parte Inter 600 a .85em en naranja. Tamaño de partida `--fs-hoja` 17 px; `js/app.js` lo achica hasta que entre el renglón más ancho (mínimo 11 px).
- **Hoja Cantante**: Inter, partida `--fs-cantante` 26 px, lh 1.5.
- **Impresión**: Inter 11 pt (Cantante 12 pt), acordes Inter 700, título Fraunces 700 15 pt; fija sus propias fuentes en `#print`.

`--f-renglon` tiene que ser siempre de ancho fijo: los renglones de solo acordes se cortan por columnas.

## Layout

- Columna única, `max-width: 900px`, centrada; margen lateral `--gut: max(4.5vw, 16px)`.
- Escala de espacios `--sp-1..5`: 4, 8, 12, 16, 24 px.
- **Filas** de lista: `--row-h` 60 px, separador de 1 px, chip de tono a la derecha.
- **Controles de la canción** (`.ctl`): botones de `--ctl-h` 40 px; −½ · tono · +½ y A− · A+ van en grupos (`.grp`) con un solo borde. Siempre en UNA fila (`.ctl-c`, v83): debajo de 400 px, botones más finos (mín. 29 px de ancho, 13 px de letra) y separaciones de 3 px, así entran a 360 px en los tres temas con cualquier tono y cifrado; el alto no baja de 40 px.
- **Acciones de la reunión**: Modo (principal) · Imprimir · Editar · Borrar (texto rojo) en una fila a 375 px.
- **Anterior / Siguiente**: grilla de 2 columnas, 68 px.
- Objetivos táctiles: 44 px en principales, 40 px en controles, chips de 32 px dentro de filas de 60.

## Elevation & Depth

Plano; la profundidad sale de fondo/tarjeta y bordes de 1 px. Sombras (tokens `--sh-*`, más oscuras en modo oscuro):
- `--sh-hero` tarjeta de la próxima reunión · `--sh-lift` parte levantada al arrastrar · `--sh-pop` menús · `--sh-sugg` sugerencias · `--sh-listo` botón "Listo" · `--sh-press` sombra dura del botón "↺ Volver a X" que se hunde al tocar.

## Shapes

Cinco radios: `--r-in` 8 (adentro de otra pieza), `--r-btn` 12 (botones, inputs, controles), `--r-card` 14 (tarjetas, confirmaciones, sello), `--r-big` 20 (hero, hojas desde abajo), `--r-pill` 99 (buscador, chips). `--r-key` define la forma del chip de tono (píldora en Zafiro). Bordes de 1 px `--line`; íconos de trazo 1,8–2,2 px con puntas redondeadas.

## Components

- **Principal** (`.primary`): `--acc` con `--on-acc`, 44 px, `--r-btn`; ancho 52 px con `--r-card`. Escala .98 al tocar.
- **Neutro**: tarjeta, borde `--line`, 40 px, `--r-btn`, 14 px 600.
- **Grupo de controles** (`.ctl .grp`): un contenedor con borde y separadores internos; el tono actual en mono 700 azul acorde.
- **Chip de tono** (`.key`, `.k`, mini del hero): píldora de 32 px, mono 700, `--key-bg`/`--key-bd` (Cuaderno los dibuja con corchetes `--key-pre`/`--key-post`).
- **Sello** (`.stamp`): `--stamp-bg`, sin borde, `--r-card`, tono mono 28 px y etiqueta 11 px; el botón "↺ Volver a X" lleva borde 2 px y `--sh-press`.
- **Próxima reunión** (`.next`): azul `--hero`, `--r-big`, chip "Mañana", nombre en Fraunces, mini chips de tono.
- **Hojas desde abajo** (`.tsheet`): `--r-big` arriba, manija, título Fraunces, velo `--veil`.
- **Confirmaciones** (`.askf.confirm`): dentro de la página, `--r-card`; "No" neutro y "Sí, …" principal o rojo.
- **Segmentado** (`.seg`): Automático/Claro/Oscuro y Tema (Zafiro/Escenario/Cuaderno); el elegido con `--acc-soft`, sin tilde.
- **Vista previa de un tema** (`.vista`, v82): a pantalla completa, crece desde el botón tocado y se achica hacia él al cerrar. Arriba, un carrusel con snap (`.vista-c`) de 6 tarjetas (`.vista-t`), cada una la pantalla real entera e inerte, armada al ancho y alto de la ventana y achicada con `transform: scale` dentro de un marco (`.vista-marco`, `--r-big`, borde `--line` y sombra suave) centrado con 16 px de margen, como un teléfono chico (v83): canción en Músico y en Cantante y reunión, en claro y en oscuro. Abajo, fija, la barra `.vista-bar` con el nombre y la tarjeta, puntitos (`aria-current`) y "Cancelar" (`.neutro`) / "Aplicar" (principal). Datos fijos en `js/vista-tema.js` (Tu amor por mi, de Marcos Witt, en D, y una reunión de ejemplo de 5 canciones), sin motor ni conexión.

### Movimiento
Curva `--ease-out` cubic-bezier(.32,.72,0,1) (= `EASE` en `js/app.js`), 0,16–0,28 s, solo transform y opacidad, cerrar más rápido que abrir; todo detrás de `ANIMACIONES` y apagado con `prefers-reduced-motion`.

## Temas

Desde la v82 son una función para el usuario: en Ajustes → "Tema" se elige Zafiro, Escenario o Cuaderno; al tocar uno distinto del actual se abre la vista previa (ver Componentes) y "Aplicar" lo cambia, con el ✓ de guardado. La elección queda en cada dispositivo (`P.estilo`); por defecto Zafiro. **Zafiro es el principal:** los cambios visuales se diseñan sobre Zafiro y en los otros dos solo se revisa que nada se rompa.

Viven en `css/temas.css` (solo tokens) y en `window.TEMAS` de `index.html` (nombre, fuentes que se cargan solo si se elige o se ve en la vista previa, color de la barra). Cada bloque vale para `:root[data-estilo="…"]` (la app) y para `.tema[data-estilo="…"]` (una tarjeta de la vista previa; `data-esq="light|dark"` hace de claro u oscuro). Zafiro también: `:root, .tema` y `:root[data-theme="dark"], .tema[data-esq="dark"]`. La impresión no cambia con ninguno.

- **Escenario** — alto contraste para leer de lejos y con poca luz. Fondo #fbfbf8 / #0b0c10, tinta #0d1020 / #f4f1e8, acorde #0050b3 / #6cc4ff, naranja #b23b00 / #ffb347. Fuentes: **Atkinson Hyperlegible** (interfaz, títulos, letra) e **IBM Plex Mono** (tonos, acordes, renglones). Títulos de parte en mayúsculas espaciadas, radios 6–12, hero con borde 2 px en vez de azul, sello con borde.
- **Cuaderno** — papel, como la hoja impresa. Fondo #f6f2e9 / #191714, tinta #22201c / #ece6d8, acorde #1f4fa3 / #8db3f0, naranja #b0471f / #f0946a. Fuentes: **Source Sans 3** (interfaz, letra, tonos), **Newsreader** (títulos y partes en cursiva) y **Source Code Pro** (acordes y renglones, para mantener el ancho fijo). Chips con corchetes, sello sin caja en Newsreader 40 px.

**Para sacar uno:** borrar su bloque en `css/temas.css` y su entrada en `TEMAS`. **Para sacar los dos:** borrar `css/temas.css`, su `<link>` y `TEMAS` en `index.html`, y su línea en `FILES` de `sw.js`; el selector desaparece solo.

## Do's and Don'ts

**Do**
- Cambiar cómo se ve solo con tokens de `:root`; ningún color, fuente, radio o sombra escrito a mano fuera de la impresión.
- `--ch` solo para lo musical y `--acc` para acciones; naranja solo para títulos de parte.
- Acordes en mono y en azul; la letra en sans.
- 44 px en principales, 40 px en controles.
- Diseñar sobre Zafiro y probar a 375 px y en tablet horizontal, claro y oscuro; en Escenario y Cuaderno, revisar que nada se rompa.

**Don't**
- No usar una fuente proporcional en `--f-renglon`.
- No tocar los valores de `#print` al cambiar de tema: la impresión es blanco y negro y fija.
- No usar `.sheet` para hojas nuevas (es la hoja de la canción): `.tsheet`.
- No escribir "Word" en la interfaz: "archivo" y "carpeta".
- No usar sombras como decoración en superficies planas.

## Pendientes visuales

1. **Hoja a 375 px:** canciones con renglones largos terminan en el mínimo de 11 px para entrar a lo ancho; a la distancia del atril puede quedar chico. Probar en el celular; una salida posible es permitir partir renglones largos en vez de achicar.
2. **Acciones de la reunión a 360 px:** "Borrar" pasa a una segunda fila (no se corta).
