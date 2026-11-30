---
name: Cancionero
description: Cancionero de alabanza para el celular — letra, acordes, tonos y reuniones, legible en el atril durante el culto.
colors:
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

<!-- impeccable:design-map -->
Name: Cancionero
Colors: bg #f2f5fa, card #ffffff, ink #1d2236, mute #566380, line #d8e0ec, chord #036cb8, chord-soft #e2edf9, accent #06457f, accent-soft #dfe8f5, section #c2410c, danger #b42318, hero #06457f, hero-ink #f2f5fa, hero-chip #a8c4ec (+14 more in the frontmatter)
Fonts: Fraunces (brand, headline, title); Inter (body, label, lyric); JetBrains Mono (key, chord)
Spacing: gutter max(4.5vw, 16px), sp-1 4px, sp-2 8px, sp-3 12px, sp-4 16px, sp-5 24px, row 60px, control 40px, max-width 900px
Radius: in 8px, btn 12px, card 14px, big 20px, pill 99px
North Star: "El atril del culto".
Map: referencia/archivo/propuestas/maqueta.html
Map: css/app.css
Map: index.html
Map: js/app.js
Map: css/temas.css
Map: js/vista-tema.js
Map: sw.js
Full: .impeccable/design-full.md (read a section when you need its detail)
