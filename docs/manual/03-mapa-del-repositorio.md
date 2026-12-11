# 3. Mapa del repositorio

[← Índice](README.md)

Lista generada con `git ls-files` el 11-12-2026 (rama `desarrollo`, commit de la v210): **379 archivos**. Cada uno aparece una vez, con qué hace y de qué depende. Para volver a generarla, ver [capítulo 16](16-como-seguir-programando.md#mantener-este-manual).

## Dependencias entre archivos de la app

```
index.html ──► css/app.css, css/temas.css, manifest.webmanifest, js/app.js (módulo)
js/app.js ──► prefijo.js, datasource.js, apidatasource.js, config.js, demo.js, music.js, texto.js,
              songs.js, grupos.js, vista-tema.js, acordes.js, pegar.js, limpiar.js
js/apidatasource.js ──► datasource.js (ClaveError)
js/acordes.js ──► acordes-guitarra.js
js/pegar.js / js/texto.js / js/music.js  ← espejan reglas de motor/Convertir.js y motor/Tonos.js
sw.js ──► lista FILES (todo lo de arriba + íconos + data/songs.json + privacidad.html)
```

El motor (`motor/*.js`) es un solo proyecto de Apps Script: todos los archivos comparten el mismo espacio global (no hay `import`). `Api.js` llama a funciones de todos los demás.

## Carpetas ignoradas por git que importan

| Carpeta / archivo | Qué es | ¿Hace falta? |
|---|---|---|
| `motor/.clasp.json` | Le dice a clasp qué proyecto de Apps Script es (`scriptId`). Ignorado por `.gitignore`. | **Sí** para desplegar. Se crea con `clasp clone <scriptId> --rootDir motor` (capítulo 9). |
| `~/.clasprc.json` (en tu usuario) | Credenciales de `clasp login`. **Secreto**: nunca al repo. | Sí, en la compu de quien despliega. |
| `node_modules/` | No hay `package.json`: no se instala nada. Puede aparecer si se usa `npx`. | No. |
| `.playwright-mcp/` | Capturas y scripts sueltos de pruebas con navegador automatizado. | No. |
| `tmp-hoja/`, `.tmp-hoja/` | Capturas y páginas temporales de pruebas visuales (ignoradas en `.git/info/exclude`, solo en esta compu). | No. |
| `.impeccable/config.local.json`, `hook.cache.json`, `hook.pending.json` | Estado local de la herramienta `impeccable`. | No. |
| `.claude/launch.json` | Sin seguimiento (no ignorado): define el servidor local `npx serve -l 5173` para el navegador de Claude. | Útil para probar (capítulo 9). |


## Raíz

| Archivo | Qué hace / de qué depende |
|---|---|
| `.gitignore` | Lo que git no sube: `node_modules/`, `.env`, `*.local`, `.clasp.json`, `.clasprc.json`, `.playwright-mcp/`, archivos locales de `.impeccable/`. |
| `.nojekyll` | Archivo vacío: le dice a GitHub Pages que no procese el sitio con Jekyll (sirve los archivos tal cual). |
| `CLAUDE.md` | Instrucciones para Claude Code en este proyecto: responder en español, conciso, y subir `CONV_V` al cambiar el conversor. |
| `DESIGN.md` | Mapa del diseño visual (tokens, colores, tipografías). Detalle en `.impeccable/design-full.md`. |
| `PENDIENTES.md` | Estado del proyecto y lo que falta: pruebas en el celular, tareas de Lautaro en Drive y Word, errores conocidos, pasos para pasar a estable. Se lee junto con SPEC §0. |
| `README.md` | Presentación de tres renglones; remite a `referencia/SPEC.md`. |
| `index.html` | Única página de la app. Carga fuentes, `css/`, define `window.TEMAS` (Escenario, Cuaderno) y aplica tema y modo antes de pintar; arma encabezado, `<main id="app">`, barra de estado, barra de pestañas y toast; carga `js/app.js` como módulo. Tiene el prefijo `prueba:` para la copia de prueba. |
| `manifest.webmanifest` | Manifest de la PWA: nombre, colores, íconos, `start_url`/`scope` relativos y `share_target` (Compartir → Cancionero, parámetros `st`, `sx`, `su`). |
| `privacidad.html` | Política de privacidad (pedida por Google al publicar el ingreso con Google). Enlazada desde Ajustes. Está en `FILES` de `sw.js`. |
| `skills-lock.json` | Lista de las skills de IA instaladas en `.agents/skills` y `.claude/skills`, con su repositorio de origen y commit. No lo usa la app. |
| `sw.js` | Service worker: `VERSION` (sube en cada publicación), caché del shell (`FILES`), estrategias de red, mensaje `version` para Ajustes, y notificaciones push (`push`, `notificationclick`). |

## `.agents/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `.agents/skills/animate-expo/RECIPES.md` | Skill de IA "animate-expo" (animaciones en React Native/Expo (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/animate-expo/SKILL.md` | Skill de IA "animate-expo" (animaciones en React Native/Expo (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/animate/RECIPES.md` | Skill de IA "animate" (construir una animación desde cero). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/animate/SKILL.md` | Skill de IA "animate" (construir una animación desde cero). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/animation-performance/SKILL.md` | Skill de IA "animation-performance" (animaciones dentro del presupuesto de cuadros). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/animation-vocabulary/SKILL.md` | Skill de IA "animation-vocabulary" (glosario de efectos de movimiento). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/apple-design/SKILL.md` | Skill de IA "apple-design" (criterios de diseño y movimiento estilo Apple). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/ask-emil/SKILL.md` | Skill de IA "ask-emil" (preguntas de diseño al estilo de Emil Kowalski). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/ask-sonner/API.md` | Skill de IA "ask-sonner" (guía de la librería Sonner (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/ask-sonner/SKILL.md` | Skill de IA "ask-sonner" (guía de la librería Sonner (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/break-ui/CATALOG.md` | Skill de IA "break-ui" (probar la interfaz con datos extremos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/break-ui/SKILL.md` | Skill de IA "break-ui" (probar la interfaz con datos extremos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/choreograph/RECIPES.md` | Skill de IA "choreograph" (coordinar varias animaciones juntas). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/choreograph/SKILL.md` | Skill de IA "choreograph" (coordinar varias animaciones juntas). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/emil-design-eng/SKILL.md` | Skill de IA "emil-design-eng" (pulido de interfaz y animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/find-animation-opportunities/SKILL.md` | Skill de IA "find-animation-opportunities" (buscar lugares que podrían animarse). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/gestures/SKILL.md` | Skill de IA "gestures" (gestos de arrastrar y deslizar). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/SKILL.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/agents/impeccable_asset_producer.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/agents/impeccable_documenter.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/agents/impeccable_finish_reviewer.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/agents/impeccable_manual_edit_applier.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/agents/impeccable_motion_reviewer.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/agents/openai.yaml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/adapt.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/adapt.native.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/android.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/animate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/audit.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/audit.native.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/bolder.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/clarify.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/colorize.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/component-review.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/craft-floor.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/craft.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/critique-rubric.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/critique.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/degraded/asset-producer.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/degraded/documenter.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/degraded/finish-reviewer.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/degraded/manual-edit-applier.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/degraded/motion-reviewer.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/delight.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/distill.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/doctor.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/document.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/extract.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/foundations.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/generate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/harden.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/hooks.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/init.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/ios.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/layout.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/live-setup.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/live.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/mode-operate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/mode-persuade.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/mode-read.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/new-work-comp.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/new-work-world.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/new-work.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/onboard.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/operate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/optimize.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/overdrive.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/polish.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/quieter.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/region-map.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/routing.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/shape.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/typeset.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/reference/visualize.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/VERSION` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/command-metadata.json` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/data/font-index-failures.json` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/data/font-index.json` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/engine-checksums.txt` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/impeccable` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/impeccable.cmd` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/live-browser-dom.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/live-browser-ignores.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/live-browser-session.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/live-browser.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/impeccable/scripts/modern-screenshot.umd.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/improve-animations/AUDIT.md` | Skill de IA "improve-animations" (auditoría de animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/improve-animations/PLAN-TEMPLATE.md` | Skill de IA "improve-animations" (auditoría de animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/improve-animations/SKILL.md` | Skill de IA "improve-animations" (auditoría de animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/learn-taste/SKILL.md` | Skill de IA "learn-taste" (aprender preferencias visuales). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/mobile-native/SKILL.md` | Skill de IA "mobile-native" (detalles para que la web se sienta app nativa). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/pick-ui-library/SKILL.md` | Skill de IA "pick-ui-library" (elegir librería de interfaz). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/prototype/PICKER.md` | Skill de IA "prototype" (armar prototipos rápidos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/prototype/SKILL.md` | Skill de IA "prototype" (armar prototipos rápidos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/remove-animations/SKILL.md` | Skill de IA "remove-animations" (sacar animaciones de más). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/review-animations/SKILL.md` | Skill de IA "review-animations" (revisar animaciones existentes). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/review-animations/STANDARDS.md` | Skill de IA "review-animations" (revisar animaciones existentes). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.agents/skills/write-swift/SKILL.md` | Skill de IA "write-swift" (escribir Swift (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |

## `.claude/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `.claude/skills/animate-expo/RECIPES.md` | Skill de IA "animate-expo" (animaciones en React Native/Expo (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/animate-expo/SKILL.md` | Skill de IA "animate-expo" (animaciones en React Native/Expo (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/animate/RECIPES.md` | Skill de IA "animate" (construir una animación desde cero). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/animate/SKILL.md` | Skill de IA "animate" (construir una animación desde cero). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/animation-performance/SKILL.md` | Skill de IA "animation-performance" (animaciones dentro del presupuesto de cuadros). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/animation-vocabulary/SKILL.md` | Skill de IA "animation-vocabulary" (glosario de efectos de movimiento). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/apple-design/SKILL.md` | Skill de IA "apple-design" (criterios de diseño y movimiento estilo Apple). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/ask-emil/SKILL.md` | Skill de IA "ask-emil" (preguntas de diseño al estilo de Emil Kowalski). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/ask-sonner/API.md` | Skill de IA "ask-sonner" (guía de la librería Sonner (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/ask-sonner/SKILL.md` | Skill de IA "ask-sonner" (guía de la librería Sonner (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/break-ui/CATALOG.md` | Skill de IA "break-ui" (probar la interfaz con datos extremos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/break-ui/SKILL.md` | Skill de IA "break-ui" (probar la interfaz con datos extremos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/choreograph/RECIPES.md` | Skill de IA "choreograph" (coordinar varias animaciones juntas). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/choreograph/SKILL.md` | Skill de IA "choreograph" (coordinar varias animaciones juntas). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/emil-design-eng/SKILL.md` | Skill de IA "emil-design-eng" (pulido de interfaz y animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/find-animation-opportunities/SKILL.md` | Skill de IA "find-animation-opportunities" (buscar lugares que podrían animarse). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/gestures/SKILL.md` | Skill de IA "gestures" (gestos de arrastrar y deslizar). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/SKILL.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/agents/impeccable_asset_producer.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/agents/impeccable_documenter.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/agents/impeccable_finish_reviewer.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/agents/impeccable_manual_edit_applier.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/agents/impeccable_motion_reviewer.toml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/agents/openai.yaml` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/adapt.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/adapt.native.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/android.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/animate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/audit.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/audit.native.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/bolder.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/clarify.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/colorize.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/component-review.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/craft-floor.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/craft.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/critique-rubric.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/critique.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/degraded/asset-producer.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/degraded/documenter.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/degraded/finish-reviewer.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/degraded/manual-edit-applier.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/degraded/motion-reviewer.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/delight.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/distill.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/doctor.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/document.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/extract.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/foundations.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/generate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/harden.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/hooks.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/init.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/ios.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/layout.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/live-setup.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/live.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/mode-operate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/mode-persuade.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/mode-read.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/new-work-comp.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/new-work-world.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/new-work.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/onboard.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/operate.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/optimize.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/overdrive.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/polish.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/quieter.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/region-map.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/routing.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/shape.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/typeset.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/reference/visualize.md` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/VERSION` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/command-metadata.json` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/data/font-index-failures.json` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/data/font-index.json` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/engine-checksums.txt` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/impeccable` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/impeccable.cmd` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/live-browser-dom.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/live-browser-ignores.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/live-browser-session.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/live-browser.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/impeccable/scripts/modern-screenshot.umd.js` | Skill de IA "impeccable" (revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/improve-animations/AUDIT.md` | Skill de IA "improve-animations" (auditoría de animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/improve-animations/PLAN-TEMPLATE.md` | Skill de IA "improve-animations" (auditoría de animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/improve-animations/SKILL.md` | Skill de IA "improve-animations" (auditoría de animaciones). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/learn-taste/SKILL.md` | Skill de IA "learn-taste" (aprender preferencias visuales). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/mobile-native/SKILL.md` | Skill de IA "mobile-native" (detalles para que la web se sienta app nativa). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/pick-ui-library/SKILL.md` | Skill de IA "pick-ui-library" (elegir librería de interfaz). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/prototype/PICKER.md` | Skill de IA "prototype" (armar prototipos rápidos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/prototype/SKILL.md` | Skill de IA "prototype" (armar prototipos rápidos). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/remove-animations/SKILL.md` | Skill de IA "remove-animations" (sacar animaciones de más). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/review-animations/SKILL.md` | Skill de IA "review-animations" (revisar animaciones existentes). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/review-animations/STANDARDS.md` | Skill de IA "review-animations" (revisar animaciones existentes). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |
| `.claude/skills/write-swift/SKILL.md` | Skill de IA "write-swift" (escribir Swift (no se usa en esta app)). Copia idéntica en `.agents/skills` (para Codex) y `.claude/skills` (para Claude Code). No la usa la app. |

## `.codex/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `.codex/hooks.json` | Hooks de Codex (otro asistente de IA): después de editar y al terminar corre el script de `impeccable` si existe. No lo usa la app. |

## `.impeccable/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `.impeccable/config.json` | Configuración del detector de `impeccable` (límites y reglas ignoradas, por ejemplo fuentes de los temas). Solo herramienta de diseño. |
| `.impeccable/design-full.md` | Sistema de diseño completo (tokens de Zafiro, Escenario y Cuaderno, claro y oscuro). Lo cita SPEC §0 (v81). Complementa `DESIGN.md`. |

## `css/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `css/app.css` | Todos los estilos de la app. En `:root` están los tokens del tema Zafiro (claro y oscuro): colores, fuentes, tamaños, radios, sombras. Ningún color va escrito a mano fuera de los tokens (SPEC §0). |
| `css/temas.css` | Tokens de los temas Escenario y Cuaderno (se activan con `data-estilo` en `<html>`). Solo variables: el resto de los estilos es el de `app.css`. |

## `data/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `data/songs.json` | Canciones de ejemplo del modo demo (formato Song, el mismo del motor). Lo lee `LocalDataSource` (`js/datasource.js`). |

## `docs/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `docs/MANUAL-PROGRAMADOR-completo.md` | Manual del programador en un solo archivo (lo arma `docs/manual/herramientas/juntar.js`). |
| `docs/MANUAL-PROGRAMADOR.pdf` | Manual del programador en PDF (lo arma `docs/manual/herramientas/pdf.js`). |

## `docs/manual/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `docs/manual/01-que-es-la-app.md` | Manual del programador: capítulo 01-que-es-la-app. |
| `docs/manual/02-arquitectura.md` | Manual del programador: capítulo 02-arquitectura. |
| `docs/manual/03-mapa-del-repositorio.md` | Manual del programador: capítulo 03-mapa-del-repositorio. |
| `docs/manual/04-la-app-por-dentro.md` | Manual del programador: capítulo 04-la-app-por-dentro. |
| `docs/manual/05-el-motor-por-dentro.md` | Manual del programador: capítulo 05-el-motor-por-dentro. |
| `docs/manual/06-conversor-de-word.md` | Manual del programador: capítulo 06-conversor-de-word. |
| `docs/manual/07-datos.md` | Manual del programador: capítulo 07-datos. |
| `docs/manual/08-funcionalidades.md` | Manual del programador: capítulo 08-funcionalidades. |
| `docs/manual/09-despliegue.md` | Manual del programador: capítulo 09-despliegue. |
| `docs/manual/10-cuentas-y-consolas.md` | Manual del programador: capítulo 10-cuentas-y-consolas. |
| `docs/manual/11-tests.md` | Manual del programador: capítulo 11-tests. |
| `docs/manual/12-pasar-a-estable.md` | Manual del programador: capítulo 12-pasar-a-estable. |
| `docs/manual/13-problemas-y-diagnostico.md` | Manual del programador: capítulo 13-problemas-y-diagnostico. |
| `docs/manual/14-historia-y-decisiones.md` | Manual del programador: capítulo 14-historia-y-decisiones. |
| `docs/manual/15-glosario.md` | Manual del programador: capítulo 15-glosario. |
| `docs/manual/16-como-seguir-programando.md` | Manual del programador: capítulo 16-como-seguir-programando. |
| `docs/manual/README.md` | Manual del programador: índice y cómo usarlo. |
| `docs/manual/herramientas/juntar.js` | Arma el manual en un solo archivo. |
| `docs/manual/herramientas/mapa-repo.js` | Genera el capítulo 3 desde `git ls-files`; falla si un archivo no tiene descripción. |
| `docs/manual/herramientas/pdf.js` | Genera `docs/MANUAL-PROGRAMADOR.pdf` (A4, portada, índice con páginas) con Paged.js y Edge/Chrome; instala lo necesario fuera del repo. |
| `docs/manual/herramientas/verificar.js` | Revisa links internos, anclas y que no haya secretos en el manual. |

## `icons/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `icons/icon-192.png` | Ícono 192×192 (manifest, apple-touch-icon y notificaciones). |
| `icons/icon-512.png` | Ícono 512×512 del manifest. |
| `icons/icon.svg` | Ícono vectorial (favicon y manifest). |
| `icons/maskable-512.png` | Ícono "maskable" para Android (el sistema lo recorta en círculo o redondeado). |

## `js/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `js/acordes-guitarra.js` | Tabla `GUITARRA` de posiciones de guitarra, recorte de chords-db (licencia MIT, copiada en el encabezado del archivo). |
| `js/acordes.js` | Diagrama del acorde: lee el acorde (`leerAcorde`), sus notas, el voicing de piano a dos manos, bajo y guitarra, y los dibuja en SVG. Funciones puras. |
| `js/apidatasource.js` | Clase `ApiDataSource`: todos los pedidos al motor (`_get`, `_post`, `a=todo`), copia en `localStorage` y reintento si el motor está ocupado. |
| `js/app.js` | Toda la interfaz (≈4100 renglones): estado, navegación, pantallas, hojas, reuniones, edición, carga de canciones, Ajustes, notificaciones, impresión, deslizar, desplazamiento automático y arranque. |
| `js/config.js` | Configuración pública: entorno, URL de los motores, ID de cliente OAuth, `versionMotor`, `firebase`, clave pública VAPID e iglesia por defecto. |
| `js/datasource.js` | Interfaz de datos (comentada arriba), `ClaveError` y `LocalDataSource` (modo demo: todo en `localStorage`). |
| `js/demo.js` | Datos simulados del modo demo: reuniones de ejemplo (clave 1234), links, notas y novedades. |
| `js/grupos.js` | Listas fijas por id: `CONSERVA` (Word que se muestran aunque no estén en el tono original), `OCULTAS` y `TITULOS` (título con que se muestra un Word). |
| `js/limpiar.js` | `limpiarSitio`: limpia lo copiado de La Cuerda, Cifra Club y Ultimate Guitar antes de "Pegar todo". |
| `js/music.js` | Teoría musical: tonos, transporte, cifrados (C, Do, grados), tonos por parte (`tonosDelItem`) y tono sugerido (`sugerirTono`). |
| `js/pegar.js` | `partirCancion`: texto pegado → partes del armador, con las mismas reglas de títulos que el conversor de Word. |
| `js/prefijo.js` | Si la página está en `/cancionero-prueba/`, agrega `prueba:` a las claves `cancionero…` de `localStorage`. Se importa primero en `app.js`. |
| `js/songs.js` | Lógica de canciones sin DOM: bloques, variantes, arreglo por defecto, "orden modificado", líneas a mostrar, búsqueda, historial y tonos tocados. |
| `js/texto.js` | Una parte como texto (acordes arriba de la letra) ida y vuelta: `lineasATexto`, `textoALineas`, `chordy`, `limpiarPegado`, `juntarAcordes`, `cambiosAlGuardar`. |
| `js/vista-tema.js` | Datos fijos de la vista previa de temas: la canción "Tu amor por mi" y una reunión de ejemplo (ids `vista-…`). |

## `motor/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `motor/Api.js` | `doGet`/`doPost`: lista de acciones, formato de respuesta y tiempos (`ms`, `t`). |
| `motor/Avisos.js` | Avisos para el Dueño en `Datos/avisos.json`. |
| `motor/Banda.js` | Banda de cada reunión: opciones (cuentas sin email), validación, ids opacos de cuenta. |
| `motor/Borrar.js` | Borrar canciones (Word a la papelera o carga marcada "borrada") y pedidos de borrar (`Datos/pedidos.json`). |
| `motor/Cargas.js` | Canciones cargadas desde la app (`Datos/cargas.json`): publicar, revisiones, aprobar, rechazar. |
| `motor/Config.js` | Registro de iglesias (propiedad `IGLESIAS`), candado `SOLO_PRUEBA`, funciones de puesta en marcha que se corren a mano y el disparador diario. |
| `motor/Convertir.js` | Conversor de Word: lee el .docx como ZIP y arma `{ tono, lineas }` (capítulo 6). |
| `motor/Cuentas.js` | Pestaña Cuentas de la planilla y `nombrarAdmin`. |
| `motor/Editar.js` | Editar letra y acordes desde la app (guardar en el mismo Word), renombrar y sugerencias de Usuarios. |
| `motor/Importar.js` | Importación de los Word por tandas; `CONV_V` y `LECTOR_V`; correcciones del admin. |
| `motor/Links.js` | Links de YouTube/Spotify con dueño y pedidos de cambio. |
| `motor/Perfiles.js` | Perfil (nombre e instrumentos) en `Datos/perfiles.json`; nombres en listas. |
| `motor/Planilla.js` | Escribir en la pestaña Canciones (la app alimenta la planilla) y datos de Usuarios a revisión. |
| `motor/Push.js` | Notificaciones por Firebase Cloud Messaging: tokens, cola agrupada, disparador y envío. |
| `motor/README.md` | Notas del motor: entornos, cómo desplegar con clasp, puesta en marcha. Tiene los IDs de despliegue (públicos por diseño, ver capítulo 10). |
| `motor/Seguridad.js` | Clave de 4 números (hash con sal, bloqueo), roles, verificación de tokens de Google y llaves, corte del token directo. |
| `motor/Sesiones.js` | Sesiones de 60 días ("llave" `s1.…`) en `Datos/sesiones.json`. |
| `motor/Store.js` | Acceso a datos: caché, `Datos/`, planilla, reuniones, lock `conLock_`, datos de canciones, novedades, playlist, notas privadas. |
| `motor/Tonos.js` | Tono por parte, Modulante, partes de una reunión al día con la canción, tonos tocados. Sin APIs de Google: se prueba con Node. |
| `motor/Word.js` | Arma el .docx (formato de los Word de la iglesia) para cargas aprobadas. |
| `motor/appsscript.json` | Manifest del proyecto de Apps Script: zona horaria, servicio avanzado Drive v3, Web App (ejecuta como el dueño, acceso anónimo) y permisos OAuth. |

## `pruebas/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `pruebas/acordes.test.mjs` | Tests de `js/acordes.js` (cada acorde de los Word da su dibujo). |
| `pruebas/banda.test.cjs` | Tests de `motor/Banda.js` sobre datos falsos. |
| `pruebas/canciones-prueba.json` | Canciones reales de PRUEBA (formato Song) que usan `conversor.test.mjs` y `tonos.test.mjs`. |
| `pruebas/conversor.test.mjs` | Tests del conversor (`motor/Convertir.js`) y de que `js/pegar.js`/`js/texto.js` coincidan con él. |
| `pruebas/limpiar.test.mjs` | Tests de `js/limpiar.js` con copias reales e inventadas. |
| `pruebas/links.test.cjs` | Tests de `motor/Links.js`. |
| `pruebas/notas.test.cjs` | Tests de las notas "Solo para mí" (`motor/Store.js`). |
| `pruebas/persistencia.test.cjs` | Tests de que lo guardado en un pedido se lee en otro (caché sin copias viejas, banda, avisos). |
| `pruebas/planilla.test.cjs` | Tests de `motor/Planilla.js` con una planilla falsa en memoria. |
| `pruebas/push.test.cjs` | Tests de `motor/Push.js` (a quién, texto, agrupado, tokens). |
| `pruebas/sesiones.test.cjs` | Tests de `motor/Sesiones.js` y del corte del token de Google. |
| `pruebas/tonos.test.mjs` | Tests de tonos por parte (`js/music.js`) y comparación con `motor/Tonos.js`. |

## `pruebas/ejemplos-inventados/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `pruebas/ejemplos-inventados/LaCuerda_Inventada capo y tab_pc.txt` | Ejemplo inventado de página de acordes (LaCuerda_Inventada capo y tab_pc) para `pruebas/limpiar.test.mjs`. |
| `pruebas/ejemplos-inventados/cifraclub_Inventada pt y tab_pc.txt` | Ejemplo inventado de página de acordes (cifraclub_Inventada pt y tab_pc) para `pruebas/limpiar.test.mjs`. |
| `pruebas/ejemplos-inventados/ultimateguitar_Inventada ch y tab_pc.txt` | Ejemplo inventado de página de acordes (ultimateguitar_Inventada ch y tab_pc) para `pruebas/limpiar.test.mjs`. |

## `referencia/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `referencia/PLAN-cargar.md` | Plan de "cargar desde páginas" (La Cuerda, Cifra Club, Ultimate Guitar). Ya implementado (v165). |
| `referencia/PLAN-usuarios.md` | Plan por fases de usuarios: sesión, perfil, banda, avisos, desplazamiento, diagramas. |
| `referencia/SPEC.md` | Especificación completa. §0 es el registro de decisiones con fecha: se lee primero. |
| `referencia/acordes-inventario.md` | Inventario de los acordes de los Word y reglas de piano (§0) para los diagramas. |
| `referencia/agrupacion-por-tono.md` | Cómo se agrupan las versiones que solo cambian de tono (histórico; hoy lo hace `armarGrupos`). |
| `referencia/correcciones-word.md` | Lista de correcciones pendientes en los Word de "Letra y Acordes". |
| `referencia/mediciones.md` | Mediciones cerradas de animaciones y velocidad (v75-v80). |
| `referencia/planilla-pendientes.md` | Pendientes de la planilla de PRUEBA (títulos e intérpretes). |
| `referencia/revision-canciones-2026-11-28.md` | Revisión de las canciones contra sus Word (28-11-2026): acordes no válidos y paréntesis. |
| `referencia/tareas-drive.md` | Tareas a mano en el Drive (Word repetidos, ocultos, sin intérprete). |

## `referencia/archivo/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `referencia/archivo/convert.py` | Conversor original en Python; `motor/Convertir.js` es su port. Ya no se usa. |
| `referencia/archivo/propuestas/1-zafiro-afinado-cancion-claro.png` | Captura de la propuesta 1 (zafiro-afinado), pantalla cancion, claro. |
| `referencia/archivo/propuestas/1-zafiro-afinado-cancion-oscuro.png` | Captura de la propuesta 1 (zafiro-afinado), pantalla cancion, oscuro. |
| `referencia/archivo/propuestas/1-zafiro-afinado-lista-claro.png` | Captura de la propuesta 1 (zafiro-afinado), pantalla lista, claro. |
| `referencia/archivo/propuestas/1-zafiro-afinado-lista-oscuro.png` | Captura de la propuesta 1 (zafiro-afinado), pantalla lista, oscuro. |
| `referencia/archivo/propuestas/1-zafiro-afinado-reunion-claro.png` | Captura de la propuesta 1 (zafiro-afinado), pantalla reunion, claro. |
| `referencia/archivo/propuestas/1-zafiro-afinado-reunion-oscuro.png` | Captura de la propuesta 1 (zafiro-afinado), pantalla reunion, oscuro. |
| `referencia/archivo/propuestas/2-escenario-cancion-claro.png` | Captura de la propuesta 2 (escenario), pantalla cancion, claro. |
| `referencia/archivo/propuestas/2-escenario-cancion-oscuro.png` | Captura de la propuesta 2 (escenario), pantalla cancion, oscuro. |
| `referencia/archivo/propuestas/2-escenario-lista-claro.png` | Captura de la propuesta 2 (escenario), pantalla lista, claro. |
| `referencia/archivo/propuestas/2-escenario-lista-oscuro.png` | Captura de la propuesta 2 (escenario), pantalla lista, oscuro. |
| `referencia/archivo/propuestas/2-escenario-reunion-claro.png` | Captura de la propuesta 2 (escenario), pantalla reunion, claro. |
| `referencia/archivo/propuestas/2-escenario-reunion-oscuro.png` | Captura de la propuesta 2 (escenario), pantalla reunion, oscuro. |
| `referencia/archivo/propuestas/3-cuaderno-cancion-claro.png` | Captura de la propuesta 3 (cuaderno), pantalla cancion, claro. |
| `referencia/archivo/propuestas/3-cuaderno-cancion-oscuro.png` | Captura de la propuesta 3 (cuaderno), pantalla cancion, oscuro. |
| `referencia/archivo/propuestas/3-cuaderno-lista-claro.png` | Captura de la propuesta 3 (cuaderno), pantalla lista, claro. |
| `referencia/archivo/propuestas/3-cuaderno-lista-oscuro.png` | Captura de la propuesta 3 (cuaderno), pantalla lista, oscuro. |
| `referencia/archivo/propuestas/3-cuaderno-reunion-claro.png` | Captura de la propuesta 3 (cuaderno), pantalla reunion, claro. |
| `referencia/archivo/propuestas/3-cuaderno-reunion-oscuro.png` | Captura de la propuesta 3 (cuaderno), pantalla reunion, oscuro. |
| `referencia/archivo/propuestas/README.md` | Explica las tres direcciones visuales propuestas (28-11-2026). |
| `referencia/archivo/propuestas/maqueta.html` | Maqueta estática de las propuestas visuales (`?d=1\|2\|3&p=lista\|cancion\|reunion`). |
| `referencia/archivo/prototipo.html` | Prototipo inicial de la app (referencia visual y funcional de SPEC). Ya no se usa. |
| `referencia/archivo/songs.json` | Canciones del prototipo. Ya no se usa. |

## `referencia/capturas/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `referencia/capturas/01-canciones.png` | Captura de pantalla de referencia: 01-canciones. |
| `referencia/capturas/02-cancion-elegir-modo.png` | Captura de pantalla de referencia: 02-cancion-elegir-modo. |
| `referencia/capturas/03-cancion-musico.png` | Captura de pantalla de referencia: 03-cancion-musico. |
| `referencia/capturas/04-cancion-cantante.png` | Captura de pantalla de referencia: 04-cancion-cantante. |
| `referencia/capturas/05-reuniones.png` | Captura de pantalla de referencia: 05-reuniones. |
| `referencia/capturas/06-reunion.png` | Captura de pantalla de referencia: 06-reunion. |
| `referencia/capturas/07-editar-reunion.png` | Captura de pantalla de referencia: 07-editar-reunion. |
| `referencia/capturas/08-editor-partes.png` | Captura de pantalla de referencia: 08-editor-partes. |
| `referencia/capturas/09-hoja-tono.png` | Captura de pantalla de referencia: 09-hoja-tono. |
| `referencia/capturas/10-ajustes.png` | Captura de pantalla de referencia: 10-ajustes. |
| `referencia/capturas/11-reunion-cancion-musico.png` | Captura de pantalla de referencia: 11-reunion-cancion-musico. |
| `referencia/capturas/12-confirmacion-borrar.png` | Captura de pantalla de referencia: 12-confirmacion-borrar. |
| `referencia/capturas/13-canciones-oscuro.png` | Captura de pantalla de referencia: 13-canciones-oscuro. |
| `referencia/capturas/14-cancion-musico-oscuro.png` | Captura de pantalla de referencia: 14-cancion-musico-oscuro. |
| `referencia/capturas/que-version/claro-01-oh-tu-fidelidad.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): claro-01-oh-tu-fidelidad. |
| `referencia/capturas/que-version/claro-02-elegida.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): claro-02-elegida. |
| `referencia/capturas/que-version/claro-03-digno.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): claro-03-digno. |
| `referencia/capturas/que-version/oscuro-01-oh-tu-fidelidad.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): oscuro-01-oh-tu-fidelidad. |
| `referencia/capturas/que-version/oscuro-03-digno.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): oscuro-03-digno. |
| `referencia/capturas/tokens/antes/claro-01-canciones.png` | Captura antes de pasar el diseño a tokens (v81): canciones, claro. |
| `referencia/capturas/tokens/antes/claro-02-ajustes.png` | Captura antes de pasar el diseño a tokens (v81): ajustes, claro. |
| `referencia/capturas/tokens/antes/claro-03-reunion.png` | Captura antes de pasar el diseño a tokens (v81): reunion, claro. |
| `referencia/capturas/tokens/antes/claro-04-confirmacion.png` | Captura antes de pasar el diseño a tokens (v81): confirmacion, claro. |
| `referencia/capturas/tokens/antes/claro-05-cancion-musico.png` | Captura antes de pasar el diseño a tokens (v81): cancion-musico, claro. |
| `referencia/capturas/tokens/antes/claro-06-hoja-tono.png` | Captura antes de pasar el diseño a tokens (v81): hoja-tono, claro. |
| `referencia/capturas/tokens/antes/claro-07-chip-sube.png` | Captura antes de pasar el diseño a tokens (v81): chip-sube, claro. |
| `referencia/capturas/tokens/antes/oscuro-01-canciones.png` | Captura antes de pasar el diseño a tokens (v81): canciones, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-02-ajustes.png` | Captura antes de pasar el diseño a tokens (v81): ajustes, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-03-reunion.png` | Captura antes de pasar el diseño a tokens (v81): reunion, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-04-confirmacion.png` | Captura antes de pasar el diseño a tokens (v81): confirmacion, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-05-cancion-musico.png` | Captura antes de pasar el diseño a tokens (v81): cancion-musico, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-06-hoja-tono.png` | Captura antes de pasar el diseño a tokens (v81): hoja-tono, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-07-chip-sube.png` | Captura antes de pasar el diseño a tokens (v81): chip-sube, oscuro. |
| `referencia/capturas/tokens/despues/claro-01-canciones.png` | Captura despues de pasar el diseño a tokens (v81): canciones, claro. |
| `referencia/capturas/tokens/despues/claro-02-ajustes.png` | Captura despues de pasar el diseño a tokens (v81): ajustes, claro. |
| `referencia/capturas/tokens/despues/claro-03-reunion.png` | Captura despues de pasar el diseño a tokens (v81): reunion, claro. |
| `referencia/capturas/tokens/despues/claro-04-confirmacion.png` | Captura despues de pasar el diseño a tokens (v81): confirmacion, claro. |
| `referencia/capturas/tokens/despues/claro-05-cancion-musico.png` | Captura despues de pasar el diseño a tokens (v81): cancion-musico, claro. |
| `referencia/capturas/tokens/despues/claro-06-hoja-tono.png` | Captura despues de pasar el diseño a tokens (v81): hoja-tono, claro. |
| `referencia/capturas/tokens/despues/claro-07-chip-sube.png` | Captura despues de pasar el diseño a tokens (v81): chip-sube, claro. |
| `referencia/capturas/tokens/despues/oscuro-01-canciones.png` | Captura despues de pasar el diseño a tokens (v81): canciones, oscuro. |
| `referencia/capturas/tokens/despues/oscuro-02-ajustes.png` | Captura despues de pasar el diseño a tokens (v81): ajustes, oscuro. |
| `referencia/capturas/tokens/despues/oscuro-03-reunion.png` | Captura despues de pasar el diseño a tokens (v81): reunion, oscuro. |
| `referencia/capturas/tokens/despues/oscuro-04-confirmacion.png` | Captura despues de pasar el diseño a tokens (v81): confirmacion, oscuro. |
| `referencia/capturas/tokens/despues/oscuro-05-cancion-musico.png` | Captura despues de pasar el diseño a tokens (v81): cancion-musico, oscuro. |
| `referencia/capturas/tokens/despues/oscuro-06-hoja-tono.png` | Captura despues de pasar el diseño a tokens (v81): hoja-tono, oscuro. |
| `referencia/capturas/tokens/despues/oscuro-07-chip-sube.png` | Captura despues de pasar el diseño a tokens (v81): chip-sube, oscuro. |

## `referencia/datos/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `referencia/datos/res_limpio.csv` | Tabla canción\|intérprete\|tono\|bpm\|fuente\|confianza usada para completar datos de la planilla (material de trabajo). |

## `referencia/ejemplos-cargar/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `referencia/ejemplos-cargar/LaCuerda_La Bendición_celu.txt` | Texto real copiado de una página de acordes (LaCuerda_La Bendición_celu); lo usa `pruebas/limpiar.test.mjs`. |
| `referencia/ejemplos-cargar/LaCuerda_La Bendición_pc.txt` | Texto real copiado de una página de acordes (LaCuerda_La Bendición_pc); lo usa `pruebas/limpiar.test.mjs`. |
| `referencia/ejemplos-cargar/cifraclub_Glorioso Dia_pc.txt` | Texto real copiado de una página de acordes (cifraclub_Glorioso Dia_pc); lo usa `pruebas/limpiar.test.mjs`. |
| `referencia/ejemplos-cargar/cifraclub_La Bendición_celu.txt` | Texto real copiado de una página de acordes (cifraclub_La Bendición_celu); lo usa `pruebas/limpiar.test.mjs`. |
| `referencia/ejemplos-cargar/cifraclub_La Bendición_pc.txt` | Texto real copiado de una página de acordes (cifraclub_La Bendición_pc); lo usa `pruebas/limpiar.test.mjs`. |
| `referencia/ejemplos-cargar/ultimateguitar_The Blessing_celu.txt` | Texto real copiado de una página de acordes (ultimateguitar_The Blessing_celu); lo usa `pruebas/limpiar.test.mjs`. |
| `referencia/ejemplos-cargar/ultimateguitar_The Blessing_pc.txt` | Texto real copiado de una página de acordes (ultimateguitar_The Blessing_pc); lo usa `pruebas/limpiar.test.mjs`. |
