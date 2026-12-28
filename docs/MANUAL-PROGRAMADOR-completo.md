# Manual del programador — Cancionero

Todo lo necesario para entender, mantener, publicar y seguir programando Cancionero usando solo GitHub y las consolas de Google. Escrito a partir del repositorio (rama `desarrollo`, app v210, motor de PRUEBA @104; actualizado después en parte: el pase a estable está al día a la v312, motor @195; el mapa del repositorio, el registro de versiones y los índices de funciones siguen en la v210).

## Cómo usar este manual

- **Primera vez**: leé en orden 1, 2 y 3. Con eso sabés qué es, cómo está armado y dónde está cada cosa.
- **Tenés que cambiar algo**: 16 (checklist y recetas), después 4 o 5 según sea app o motor.
- **Tenés que publicar**: 9 (despliegue) y 12 (pasar a estable).
- **Algo anda mal**: 13.
- **No entendés una palabra**: 15.
- Lo marcado **[SIN VERIFICAR]** no se pudo comprobar desde el repo (pantallas de consolas, configuraciones de cuentas). Comprobalo antes de confiar.
- Este manual **no contiene secretos**: dice dónde están y cómo se reemplazan. Los documentos de siempre siguen siendo la fuente: [SPEC.md](../referencia/SPEC.md) (decisiones), [PENDIENTES.md](../PENDIENTES.md) (estado) y [CLAUDE.md](../CLAUDE.md).
- Todo junto en un solo archivo: [MANUAL-PROGRAMADOR-completo.md](#manual-del-programador--cancionero).

## Índice

1. [Qué es la app y para qué](#1-qué-es-la-app-y-para-qué)
2. [Arquitectura](#2-arquitectura)
3. [Mapa del repositorio](#3-mapa-del-repositorio)
4. [La app por dentro](#4-la-app-por-dentro)
5. [El motor por dentro](#5-el-motor-por-dentro)
6. [Conversor de Word](#6-conversor-de-word-motorconvertirjs)
7. [Datos](#7-datos)
8. [Funcionalidades, una por una](#8-funcionalidades-una-por-una)
9. [Despliegue sin Claude](#9-despliegue-sin-claude)
10. [Cuentas y consolas](#10-cuentas-y-consolas)
11. [Tests](#11-tests)
12. [Pasar a estable con IBSI](#12-pasar-a-estable-con-ibsi)
13. [Problemas conocidos y diagnóstico](#13-problemas-conocidos-y-diagnóstico)
14. [Historia y decisiones](#14-historia-y-decisiones)
15. [Glosario](#15-glosario)
16. [Cómo seguir programando](#16-cómo-seguir-programando)

---

# 1. Qué es la app y para qué

[← Índice](#índice) · [Siguiente: Arquitectura →](#2-arquitectura)

## En una frase

El **Cancionero** es una app web instalable (PWA) para ministerios de alabanza: muestra letra y acordes con transporte, arma las reuniones (cultos) con sus canciones, tonos y orden de partes, y lleva el historial de qué se tocó, cuándo, en qué tono y quién dirigió (`referencia/SPEC.md` §1). Es gratis y sin fines comerciales.

Las canciones nacen de los **Word** que la iglesia ya tiene en Google Drive (carpeta "Letra y Acordes", un archivo por canción, `Título [Tono].docx`). Un programa en Google Apps Script (el **motor**) los convierte a JSON y la app los muestra.

## Usuarios y roles

Hay dos formas de tener permisos: la **cuenta de Google** (roles) y la **clave de 4 números** de una reunión. Detalle en SPEC §4 y §13.1; código en `motor/Seguridad.js` (`rolDe_`, `verificarAdmin_`, `verificarDuenio_`, `autorizar_`).

| Rol | Cómo se obtiene | Qué puede (resumen) |
|---|---|---|
| **Sin cuenta** (miembro, músico, cantante) | Solo el link de la iglesia | Ver canciones y reuniones, transportar, usar sin conexión. Cambios del ensayo en una reunión (acordes y letra de una parte, variante), sin nombre ni clave. Completar datos **vacíos** de una canción (intérprete, tono original, BPM). |
| **Director con clave** | La clave de 4 números que se elige al crear la reunión | Crear reuniones; editar o borrar **las suyas** (canciones, orden, tonos, dinámicas, notas, banda, playlist). La clave se guarda solo como hash con sal; 5 intentos fallidos bloquean 10 minutos esa reunión. |
| **Usuario** (cualquier cuenta de Google) | Iniciar sesión en Ajustes | Lo anterior, más: cargar canciones (se publican "Nueva · sin revisar"), sugerir cambios de letra y acordes, cargar links (quedan a su nombre), pedir que borren una canción, perfil, notificaciones, notas "Solo para mí". Sus datos de canción quedan en revisión. |
| **Administrador** | El Dueño lo marca en Ajustes → Usuarios (`nombrarAdmin`) | Lo del Usuario, más: importar los Word, cambiar datos con valor, editar cualquier reunión sin clave, guardar en el Word, renombrar, borrar canciones, Revisiones pendientes (aprobar, corregir, rechazar), ver Usuarios y su detalle. Lo que cambia con valor le avisa al Dueño. |
| **Dueño** | `duenio` de la iglesia en el registro maestro (si falta, el primero de `admins`); se fija con `nombrarDuenio` desde el editor de Apps Script | Todo, más: en Usuarios, nombrar o sacar admins, quitar instrumentos y eliminar cuentas, Avisos, Sesiones abiertas (ver y cerrar), borrar reuniones sin clave. No se puede quitar. |

Los roles **no** salen de la planilla: viven en la propiedad `IGLESIAS` del motor (capítulo 5), así nadie se da permisos editando la planilla (`motor/Cuentas.js`, comentario de cabecera).

## PRUEBA y estable (IBSI)

| | **PRUEBA** (hoy) | **Estable / IBSI** |
|---|---|---|
| Rama de GitHub | `desarrollo` | `main` |
| Link | https://alabanza-ibsi.github.io/cancionero/ (GitHub Pages desde `desarrollo`, SPEC §0 del 30-11) | Mismo repo; ver [capítulo 12](#12-pasar-a-estable-con-ibsi) |
| Motor | Despliegue "prueba" (`CONFIG.motor.prueba`), versión `@210` al 28-12-2026 (`js/config.js` → `versionMotor`) | Despliegue "estable", versión `@2`, sin tocar (PENDIENTES.md) |
| Iglesia | "Cancionero PRUEBA": copia de la planilla de IBSI en el Drive del dueño; **lee y escribe la carpeta "Letra y Acordes" real de IBSI** (autorizado el 01-12-2026) | IBSI MAS, datos reales; se registra con `registrarIBSI()` recién al pasar a estable |
| Candado | `SOLO_PRUEBA = true` en `motor/Config.js`: el motor solo atiende iglesias con `prueba: true` y nunca la carpeta de IBSI | Se pone en `false` en el despliegue estable, con aprobación |

`js/config.js` tiene `entorno: 'prueba'`. La regla de trabajo (SPEC §0.1): **nada a `main`, ni a la planilla o el Drive de IBSI, sin pedido explícito del Dueño.**

Además existe una **copia de prueba aparte**, `Alabanza-IBSI/cancionero-prueba` (https://alabanza-ibsi.github.io/cancionero-prueba/?demo=1), siempre en modo demo, que comparte dominio con la app real; por eso existen `js/prefijo.js` y el prefijo `prueba-` de las cachés en `sw.js` (PENDIENTES.md, "Copia de prueba aparte").

## Multi-iglesia

Un solo motor atiende a todas las iglesias (SPEC §2). Cada iglesia es el **id de su carpeta raíz** en Drive:

- En la app: `?c=<id de carpeta>` en el link; si no está, se usa `CONFIG.iglesia` (`js/config.js`). Sin iglesia, o con `?demo=1`, la app funciona en **modo demo**.
- En el motor: parámetro `iglesia=<id>` (no puede ser `c`: Apps Script lo reserva; `motor/README.md`).
- La iglesia tiene que estar registrada en la propiedad `IGLESIAS` del motor y su carpeta compartida **como editor** con la cuenta dueña del motor (`iglesia_` en `motor/Config.js`).

Estructura esperada en el Drive de cada iglesia (SPEC §5):

```
📁 <raíz de la iglesia>
 ├─ 📊 planilla (Canciones, Registro, Personas, Reuniones, Cuentas, …)
 ├─ 📁 Letra y Acordes   (Word: "Título [Tono].docx")
 └─ 📁 Datos             (la crea el motor: JSON, Respaldos/)
```

El "alta autoservicio" de iglesias y las "actualizaciones por iglesia" de SPEC §3–§4 **no están programadas**: hoy una iglesia se registra a mano con funciones del editor (capítulo 10).

---

# 2. Arquitectura

[← Índice](#índice) · [Siguiente: Mapa del repositorio →](#3-mapa-del-repositorio)

## Las piezas

| Pieza | Tecnología | Dónde vive | Qué hace |
|---|---|---|---|
| **App** | PWA: HTML, CSS y JavaScript con módulos ES, **sin framework ni build** | Repo `Alabanza-IBSI/cancionero`, servida por **GitHub Pages** | Toda la interfaz. Guarda una copia de los datos en el teléfono y funciona sin conexión para leer. |
| **Service worker** | `sw.js` | Junto a la app | Guarda los archivos de la app (abre sin red), avisa la versión y muestra las notificaciones. |
| **Motor** | Google Apps Script (V8), publicado como **Web App** | Proyecto "Cancionero Motor" en la cuenta dueña | API JSON (`doGet`/`doPost`): lee y escribe Drive y la planilla, convierte los Word, verifica claves y cuentas, manda notificaciones. |
| **Drive de la iglesia** | Google Drive | Cuenta de la iglesia (compartida con el motor) | Word fuente ("Letra y Acordes") y carpeta `Datos/` con los JSON que genera el motor. |
| **Planilla** | Google Sheets | Dentro de la carpeta de la iglesia | Canciones (datos de cada una), Registro (historial), Personas, Reuniones, Cuentas. |
| **Registro maestro** | Propiedades del script (`IGLESIAS`) | Proyecto de Apps Script | Iglesias, sus carpetas, Dueño y admins. |
| **Google Identity** | Google Identity Services (GSI) + ID de cliente OAuth | Google Cloud, proyecto `cancionero-516004` (el mismo de Firebase; el motor usa otro, ver capítulo 10) | Ingreso con Google. El motor verifica el token en `oauth2.googleapis.com/tokeninfo`. |
| **Firebase Cloud Messaging** | SDK web de Firebase 13.5.0 (desde gstatic, solo al activar avisos) + API HTTP v1 | Proyecto Firebase `cancionero-516004` | Notificaciones al celular. |

## Quién habla con quién y qué viaja

```
                    ┌──────────────────────── GitHub Pages (rama desarrollo) ───────────────────────┐
                    │  index.html, css/, js/, sw.js, manifest, íconos   (archivos estáticos, públicos) │
                    └───────────────┬──────────────────────────────────────────────────────────────────┘
                                    │ HTTPS: archivos de la app (el SW los guarda; versión = VERSION de sw.js)
                                    ▼
┌───────────────────────────────── Celular / compu ─────────────────────────────────┐
│  App (js/app.js) ──► ApiDataSource (js/apidatasource.js) ──► localStorage (copia) │
│        ▲                     │                                                     │
│        │ push {rid,title,body}│ GET  ?iglesia=<id>&a=todo|canciones|…   → JSON      │
│   sw.js ◄── FCM              │ POST text/plain {iglesia,a,…,idToken|clave} → JSON  │
└────────┼─────────────────────┼─────────────────────────────────────────────────────┘
         │                     ▼
         │        ┌──── Motor: Apps Script Web App (corre como la cuenta dueña) ────┐
         │        │ Api.js → Store/Seguridad/Importar/Convertir/Editar/Push/…      │
         │        │ CacheService (caché), LockService (escrituras), Propiedades    │
         │        └──┬───────────────┬──────────────────┬──────────────┬──────────┘
         │           │ DriveApp /    │ SpreadsheetApp   │ UrlFetch      │ UrlFetch
         │           │ Drive API v3  │                  │               │
         │           ▼               ▼                  ▼               ▼
         │   Drive de la iglesia   Planilla        oauth2.googleapis   fcm.googleapis.com
         │   Letra y Acordes/      Canciones,      (tokeninfo, token   (envío de avisos)
         │   Datos/*.json          Registro,       de la cuenta de          │
         │                         Personas,       servicio)                 │
         │                         Reuniones,                                │
         │                         Cuentas                                   │
         └───────────────────────────────────────────────────────────────────┘
  La app, además: Google Identity Services (botón "Iniciar sesión") → ID token → a=entrar → llave del motor.
```

Qué viaja en cada flecha:

- **App → motor, lecturas (GET):** `a=todo` al abrir (info, canciones, historial, reuniones, personas en un solo pedido, desde v181). Respuesta `{ ok, ms, t, data }`.
- **App → motor, escrituras (POST):** cuerpo `text/plain` con JSON (evita el "preflight" de CORS que Apps Script no responde; `js/apidatasource.js`). Lleva `iglesia`, `a` (la acción) y, según el caso, `clave` (4 números) o `idToken` (la llave de sesión `s1.…` o, hasta el 24-12-2026, el token de Google).
- **Motor → app:** siempre JSON. Errores como `{ ok:false, error, code }`. Los emails de otras personas **no** viajan a la app (banda con ids opacos, links con un hash corto).
- **Motor → Drive/planilla:** lee los Word, escribe `Datos/*.json`, agrega filas a Registro/Personas, maneja Reuniones y Cuentas, escribe la pestaña Canciones (solo iglesias de prueba).
- **Motor → FCM:** `{ rid, title, body }` por cada token de la cuenta. FCM lo entrega al `sw.js`, que muestra la notificación; al tocarla abre `?r=<reunión>`.

## Decisiones de arquitectura (con su porqué)

- **Sin framework ni build:** se edita y se publica tal cual; GitHub Pages sirve los archivos (SPEC §2).
- **Sin base de datos:** JSON en `Datos/` + la planilla; `CacheService` para leer rápido y `LockService` para escribir de a uno (SPEC §2).
- **La Web App corre como la cuenta dueña y la puede usar cualquiera** (`appsscript.json`: `executeAs: USER_DEPLOYING`, `access: ANYONE_ANONYMOUS`): los miembros no necesitan cuenta; los permisos los decide el motor con la clave o la sesión.
- **Despliegue versionado**, no `@HEAD`: la URL `/dev` solo anda para editores con sesión iniciada (`motor/README.md`).
- **Mostrar primero lo guardado y pedir lo nuevo por detrás** (v77): la app abre al instante con la copia del teléfono.

---

# 3. Mapa del repositorio

[← Índice](#índice)

Lista generada con `git ls-files` el 11-12-2026 (rama `desarrollo`, commit de la v210): **379 archivos**. Cada uno aparece una vez, con qué hace y de qué depende. Para volver a generarla, ver [capítulo 16](#mantener-este-manual).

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
| `PENDIENTES.md` | Estado del proyecto y lo que falta: pruebas en el celular, tareas del Dueño en Drive y Word, errores conocidos, pasos para pasar a estable. Se lee junto con SPEC §0. |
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
| `referencia/archivo/propuestas/README.md` | Explica las tres direcciones visuales propuestas (28-11-2026). |
| `referencia/archivo/propuestas/maqueta.html` | Maqueta estática de las propuestas visuales (`?d=1\|2\|3&p=lista\|cancion\|reunion`). |
| `referencia/archivo/prototipo.html` | Prototipo inicial de la app (referencia visual y funcional de SPEC). Ya no se usa. |
| `referencia/archivo/songs.json` | Canciones del prototipo. Ya no se usa. |

## `referencia/capturas/`

| Archivo | Qué hace / de qué depende |
|---|---|
| `referencia/capturas/03-cancion-musico.png` | Captura de pantalla de referencia: 03-cancion-musico. |
| `referencia/capturas/04-cancion-cantante.png` | Captura de pantalla de referencia: 04-cancion-cantante. |
| `referencia/capturas/08-editor-partes.png` | Captura de pantalla de referencia: 08-editor-partes. |
| `referencia/capturas/09-hoja-tono.png` | Captura de pantalla de referencia: 09-hoja-tono. |
| `referencia/capturas/10-ajustes.png` | Captura de pantalla de referencia: 10-ajustes. |
| `referencia/capturas/14-cancion-musico-oscuro.png` | Captura de pantalla de referencia: 14-cancion-musico-oscuro. |
| `referencia/capturas/que-version/claro-01-oh-tu-fidelidad.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): claro-01-oh-tu-fidelidad. |
| `referencia/capturas/que-version/claro-02-elegida.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): claro-02-elegida. |
| `referencia/capturas/que-version/claro-03-digno.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): claro-03-digno. |
| `referencia/capturas/que-version/oscuro-01-oh-tu-fidelidad.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): oscuro-01-oh-tu-fidelidad. |
| `referencia/capturas/que-version/oscuro-03-digno.png` | Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): oscuro-03-digno. |
| `referencia/capturas/tokens/antes/claro-02-ajustes.png` | Captura antes de pasar el diseño a tokens (v81): ajustes, claro. |
| `referencia/capturas/tokens/antes/claro-06-hoja-tono.png` | Captura antes de pasar el diseño a tokens (v81): hoja-tono, claro. |
| `referencia/capturas/tokens/antes/claro-07-chip-sube.png` | Captura antes de pasar el diseño a tokens (v81): chip-sube, claro. |
| `referencia/capturas/tokens/antes/oscuro-02-ajustes.png` | Captura antes de pasar el diseño a tokens (v81): ajustes, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-06-hoja-tono.png` | Captura antes de pasar el diseño a tokens (v81): hoja-tono, oscuro. |
| `referencia/capturas/tokens/antes/oscuro-07-chip-sube.png` | Captura antes de pasar el diseño a tokens (v81): chip-sube, oscuro. |
| `referencia/capturas/tokens/despues/claro-02-ajustes.png` | Captura despues de pasar el diseño a tokens (v81): ajustes, claro. |
| `referencia/capturas/tokens/despues/claro-06-hoja-tono.png` | Captura despues de pasar el diseño a tokens (v81): hoja-tono, claro. |
| `referencia/capturas/tokens/despues/claro-07-chip-sube.png` | Captura despues de pasar el diseño a tokens (v81): chip-sube, claro. |
| `referencia/capturas/tokens/despues/oscuro-02-ajustes.png` | Captura despues de pasar el diseño a tokens (v81): ajustes, oscuro. |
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

---

# 4. La app por dentro

[← Índice](#índice) · [Siguiente: El motor por dentro →](#5-el-motor-por-dentro)

La app es un solo HTML (`index.html`) que carga `js/app.js` como módulo ES. No hay build: lo que está en el repo es lo que corre. Todos los colores y medidas salen de variables CSS (tokens) de `css/app.css` y `css/temas.css`.

## 4.1 Módulos de `js/`

| Módulo | Para qué | Funciones / exportaciones principales |
|---|---|---|
| `prefijo.js` | Copia de prueba en `/cancionero-prueba/`: prefijo `prueba:` en `localStorage` | (sin exportaciones; parchea `Storage.prototype`) |
| `config.js` | Configuración pública | `CONFIG` (`entorno`, `motor`, `googleClientId`, `versionMotor`, `firebase`, `vapid`, `iglesia`) |
| `datasource.js` | Interfaz de datos y **modo demo** | `ClaveError`, `LocalDataSource` (todo en `localStorage` con prefijo `cancionero:v1:`; helpers `read`, `write`, `hashClave`, `newSal`, `strip`, `MAX_TRIES`) |
| `apidatasource.js` | Pedidos al motor | `ApiDataSource`: `_get`, `_post`, `_todo`, `_pieza`, `guardado`, un método por acción (ver 4.15) |
| `demo.js` | Datos simulados | `demoSeed`, `demoNovedades` |
| `music.js` | Teoría musical | `KEYS`, `keyAt`, `shiftTo`, `keyOption`, `showKey`, `transposer`, `CHORD`, `tonoMas`, `intervalo`, `enTonos`, `tituloTransportado`, `tonosDelItem`, `acordesDeTexto`, `puntajeTono`, `mejorTono`, `sugerirTono` |
| `songs.js` | Canciones sin DOM | `prepare`, `blocksOf`, `variantesDe`, `contenidoDe`, `SUBA`, `defArr`, `mismoOrden`, `mismaEstructura`, `ordenCambiado`, `arrLines`, `blockText`, `norm`, `base`, `rOf`, `labOf`, `summary`, `historyOf`, `search`, `fmt`, `isoOf`, `tonosTocados`, `itemsPlanos` |
| `texto.js` | Parte ↔ texto (acordes arriba de la letra) | `lineasATexto`, `textoALineas`, `chordy`, `chordyNota`, `limpiarPegado`, `juntarAcordes`, `cambiosAlGuardar`, `parentesis`, `despegar` |
| `pegar.js` | "Pegar todo" | `partirCancion`, `etiquetas`, `tituloConAcordes`, `tituloLibre`, `tituloSuelto`, `tipoDe` |
| `limpiar.js` | Limpieza de páginas de acordes | `limpiarSitio` |
| `grupos.js` | Listas fijas por id | `CONSERVA`, `OCULTAS`, `TITULOS` |
| `vista-tema.js` | Vista previa de temas | `VISTA_CANCIONES`, `VISTA_REUNION` |
| `acordes.js` | Diagrama del acorde | `leerAcorde`, `notasDe`, `nombreNota`, `piano`, `bajo`, `guitarra`, `svgPiano`, `svgBajo`, `svgGuitarra`, `instrumentoDe` |
| `acordes-guitarra.js` | Tabla de guitarra (chords-db, MIT) | `GUITARRA` |
| `app.js` | Toda la interfaz | ver el índice completo en 4.16 |

**Arranque** (`js/app.js`, arriba de todo): lee `?c=` y `?demo`; `DEMO` es verdadero en `/cancionero-prueba/`, con `?demo=1`, sin iglesia o sin URL de motor. Con demo usa `LocalDataSource`; si no, `ApiDataSource` con `CONFIG.motor[CONFIG.entorno]`. Al final del archivo, `load()` muestra lo guardado y `porDetras()` pide lo nuevo.

## 4.2 Pantallas y navegación

La navegación es por **hash** (`#/…`), en `pantalla()` y `padre()` (`js/app.js`, sección "Navegación"):

| Ruta | Pantalla | Función | Nivel |
|---|---|---|---|
| `#/inicio` | Inicio (próxima reunión y Novedades) | `inicio()` | 0 |
| `#/canciones` | Lista y buscador | `songList()` | 1 |
| `#/canciones/cargar`, `#/canciones/corregir` | Cargar canción / corregir | `cargar()` | 2 |
| `#/cancion/<id>` | Elegir modo | `pickMode()` | 2 |
| `#/cancion/<id>/<modo>` | Hoja de la canción | `openSheet()` | 2 |
| `#/reuniones`, `#/reuniones/nueva` | Próximas reuniones / nueva | `sesList()`, `newSes()` | 1 / 2 |
| `#/historial` | Reuniones pasadas | `historial()` | 2 |
| `#/reunion/<id>` | Reunión | `openSes()` | 2 |
| `#/reunion/<id>/<n>` | Canción n de la reunión | `openSesSong()` | 3 |
| `#/reunion/<id>/editar` | Editar reunión: índice (v294) | `editSes()` | 3 |
| `#/reunion/<id>/editar/datos`, `/canciones`, `/banda`, `/playlist` | Sus apartados | `edDatos()`, `edCanciones()`, `edBanda()`, `edPlaylist()` | 4 |
| `#/reunion/<id>/editar/canciones/<n>` | Partes de un ítem | `parts()` | 5 |
| `#/ajustes` | Ajustes | `settings()` | 1 |
| `#/ajustes/revisiones[/corregir]` | Revisiones pendientes | `revisiones()`, `cargar()` | 2–3 |
| `#/ajustes/usuarios` | Usuarios (Dueño y Admin) | `usuarios()` | 2 |
| `#/ajustes/usuarios/<id>` | Detalle de una cuenta (v295) | `usuario(id)` | 3 |

- **Niveles** (v75): la flecha y el atrás del sistema suben siempre un nivel (`padre`, `nivel`, `irA`, `go`, `atras`). Excepción: a la próxima reunión abierta desde el Inicio se vuelve al Inicio (`DESDE_INICIO`); una canción abierta desde Revisiones vuelve a Revisiones (`DESDE_REV`).
- **Texto que se corta con "…"** (v312): con interlineado 1 y `overflow: hidden` se cortan las colas (g, j, p, q, y); darle `padding-block: .25em; margin-block: -.25em`. Lo cuida `colas.test.mjs`.
- **Con una hoja abierta el fondo no se desplaza** (v310): regla `html:has(…)` en `css/app.css`. Una hoja nueva tiene que colgar de `body` o de `#app` (`app.append(w)`); lo cuida `hojas-fondo.test.mjs`.
- **El atrás cierra primero lo de encima** (v84): hojas (`.tsheetw`), confirmaciones (`.askf`), menús (`.pop`) y la vista previa (`.vista`). Funciones `capas`, `sacarGuarda`, `revisarCapas` (sección "Ventanas encima de la pantalla y el atrás").
- **Barra de abajo** (v157): Inicio · Canciones · Reuniones · Ajustes, solo en esas cuatro pantallas (`setTabs`, `<nav id="tabbar">` de `index.html`). El numerito de revisiones va en la pestaña Ajustes (`pintarNumerito`).
- **Deslizar entre pantallas** (v208): en las cuatro principales, deslizar a la izquierda o derecha pasa a la siguiente o anterior. Bordes libres de 28 px (gesto de volver de Android), solo gestos claramente horizontales; cambia si pasó un cuarto del ancho o fue rápido (`PANT`, `PG`, `pantIdx`, `desplazaCostado`, `ponX`, `finGesto`, al final de `app.js`).
- **Deslizar entre canciones de una reunión y pedal Bluetooth** (v157): flechas cambian de canción; AvPág/RePág bajan y en el borde pasan (`pasar`).
- **Animaciones**: View Transitions del navegador, máx. 0,3 s, curva única `cubic-bezier(.32,.72,0,1)`; apagadas con "reducir movimiento" o `const ANIMACIONES = false` (sección "INTERRUPTOR DE ANIMACIONES").
- **Recarga en el mismo lugar**: `guardarRuta`/`esRecarga` (clave de sesión `cancionero:ruta`).

## 4.3 Modos Cantante y Músico; transporte y cifrados

- Al abrir una canción se elige **Músico** (letra con acordes) o **Cantante** (solo letra); queda recordado por canción en `P.modos` (preferencias).
- **Hoja**: `hojaHTML`, `sheetRows`, `drawSheet`, `fitSheet` (Músico) y `fitSinger` (Cantante) ajustan el tamaño de letra al ancho; **A− / A+** suman a `P.adj` / `P.sadj` dentro de `ADJ_RANGO`.
- **Transporte**: `transposer()` de `music.js`. Sin transporte, los acordes quedan como en el Word; con transporte, # o b según el tono de destino (F#, nunca Gb; Db, Eb, Ab, Bb). Botones −½ · tono · +½ · Orig. En una reunión, el tono de cada uno sigue a su cuenta (v326): `P.tonos` es lo que se ve en el aparato; `tonoCambiar` lo pone en la cola (`cancionero.tonosCola`), `tonosSync` la manda (`a=misTonos`) y `tonosPoner` aplica lo que devuelve el motor.
- **Cifrados** (`P.not`, botón "C"): `0` = americano (C), `1` = latino (Do), `2` = grados (I, ii, V…); `showKey` y `acordeEnLetras`.
- **Tono que se muestra** (SPEC §0, 28-11): original del intérprete → el más usado en el Registro → el del Word (`tonoRegla`, `tonoHabitual`). Tono original menor con Word en mayor: suena en la relativa pero se muestra el menor (`menorRel`, `enMenor`, v137-v138).
- **Tono por parte y Modulante**: `tonosDelItem` (`music.js`) calcula el tono de cada parte; el indicador "↑ E (+½)" reemplaza a "(Sube a X)".
- **Renglones de acordes largos**: se cortan en "|" o en el guion (`cortarAcordes`, excepciones en `NO_CORTAR`).
- **Una parte repetida** en el mismo tono muestra solo su título y su (xN) en Músico. **Intro e Inter repetidos** muestran al lado sus acordes de la primera vez (v205, `INTRO_INTER`).

## 4.4 Impresión

`hojaImpresa`, `ajustarHojas`, `imprimir`, `limpiarImpresion` (sección "Imprimir / PDF"). Desde la v321, Imprimir baja en todos los aparatos el PDF del motor (`imprimirPdf` → `a=pdfImprimir`), con el modo de la persona (v322: Cantante = solo letra). Desde la v334 el motor pone la letra más grande que entra, de 8 a 14 pt (`pdfEnUnaHoja_`), y escribe los títulos como la app (`pdfTitulos_`: acordes al lado, "[Coro] x2"); lo que sigue es el respaldo, solo si el motor falla o no hay conexión. Se arma una copia limpia para imprimir que queda hasta cambiar de pantalla (Safari y Firefox disparan `afterprint` antes de tiempo). Alto de hoja `HOJA_MM = 279.4` (el menor entre A4 y carta). Si entra, se achica hasta 7,5 pt; con `IMPRESION_GRANDE = true` las que entran cómodas se agrandan hasta 20 pt (`PT_MAX`). Nombre del PDF: "Bautismo - 29-11-2026" o "Clamo a Cristo [C]". **Las notas de la reunión no se imprimen nunca; las dinámicas sí** (v190). Las notas "Solo para mí" tampoco.

## 4.5 Temas y estilos

- **Zafiro** es el principal (tokens en `:root` de `css/app.css`, claro y oscuro). **Escenario** y **Cuaderno** son tokens en `css/temas.css` y se activan con `data-estilo` en `<html>`; sus fuentes se bajan solo si se eligen (`window.TEMAS` y `cargarFuentesTema` en `index.html`).
- Claro / oscuro / sistema: `data-theme`. Ambos se aplican **antes de pintar** desde `cancionero:prefs` (script en `index.html`) y se cambian con `aplicarTema`.
- Vista previa a pantalla completa con 6 tarjetas (`abrirVista`, datos de `vista-tema.js`).
- Regla: ningún color a mano en CSS ni JS; excepciones `theme-color` de `index.html` y el manifest (SPEC §0). Mapa del diseño: `DESIGN.md` y `.impeccable/design-full.md`.

## 4.6 Guardado en el dispositivo y actualización por detrás

- `ApiDataSource` guarda cada lectura en `localStorage` (`cancionero:api:<iglesia>:<pieza>`); `guardado()` devuelve lo último.
- `load()` muestra lo guardado al instante; `porDetras()` pide `a=todo` y, si `ds.cambio`, `aplicarNuevos()` redibuja la pantalla abierta **en el mismo lugar** y resalta lo que cambió (`resaltarCambios`).
- Si hay algo a medio hacer (`ocupada()`: escribiendo, hoja abierta, editando, guardando, copia para imprimir), los datos esperan. Si mientras tanto se guardó algo (`ds.escrituras`), lo de fondo se descarta.
- Lo que guardó el usuario se recuerda (`recordarDatos`, `ponerDatosLocales`, clave `cancionero.datosLocales`) hasta que el motor lo devuelve igual o más nuevo (v139).
- Editar reunión: nada se guarda solo; un pedido al tocar Guardar en el índice (`guardarEd`, v305).
- **F5 y "Actualizar"** piden todo fresco (`fresco=1`): el motor relee la planilla solo si Drive dice que cambió (v192).

## 4.7 Modo demo

`?demo=1`, sin iglesia o en la copia de prueba. Usa `LocalDataSource` con `data/songs.json` + `demoSeed()`; clave de las reuniones de ejemplo **1234**. No hay motor ni Google: no se carga canciones, no hay notificaciones ni ingreso. Todo queda en `localStorage` con prefijo `cancionero:v1:`.

## 4.8 Prefijo de almacenamiento

La copia `…/cancionero-prueba/` comparte dominio (y `localStorage`) con la app real. Por eso, ahí, toda clave `cancionero…` lleva `prueba:` adelante (`js/prefijo.js` y el script de `index.html`), y las cachés del SW llevan `prueba-` (`PFX` en `sw.js`). `prefijo.js` tiene un `shortcut:` anotado: si la copia pasa a otro dominio, sobra.

## 4.9 Service worker y caché

`sw.js`:
- `VERSION` (al 25-12-2026, `v312-2026-12-25`): **cada publicación la sube** (SPEC §0, 05-12). Un `sw.js` distinto hace que el navegador instale la versión nueva.
- `install`: guarda `FILES` en la caché `shell-<VERSION>` pidiendo al servidor (`cache: 'reload'`), y `skipWaiting`.
- `activate`: borra los `shell-` viejos y `clients.claim()`. La app escucha `controllerchange` y se recarga sola en la misma pantalla (después de terminar los guardados y nunca encima de una copia para imprimir).
- `fetch`: fuentes de Google → *stale-while-revalidate* (caché `fonts-v1`); `.json` del mismo origen → red primero (`data-v1`, con `cache: 'no-cache'` para saltar los 10 min de caché de GitHub Pages); el resto → caché primero (para navegar, ignora el `?…`). Los pedidos al motor (otro origen) no pasan por el SW.
- `message 'version'`: Ajustes muestra "v210 · motor @104" (`versionApp`).
- **Si agregás un archivo a la app, sumalo a `FILES`**; si no, no anda sin conexión.

## 4.10 Compartir

- **Compartir → Cancionero** (Android): `share_target` del manifest abre `./?st=título&sx=texto&su=link`; `compartido()` lo pone en el borrador de Cargar canción, limpio. Si llegó solo un link, se muestra y se pide pegar el texto. Sin sesión, queda el borrador y pide ingresar.
- **iPhone**: botón **Pegar** que lee el portapapeles.

## 4.11 Desplazamiento automático

Botón ▶ en los controles (v193). Pastilla con − · "Velocidad N" · + · ❚❚/▶ · ✕. Velocidades `VELS = [10, 16, 24, 34, 48]` px/s, arranca en la 3; la última por canción en `cancionero-autovel`. Tocar pausa; se detiene al final, al pasar de canción o salir. Mientras corre, la pantalla no se apaga. Funciones `autoPrender`, `autoParar`, `autoVel`, `autoPintar`, `autoSalir` (requestAnimationFrame con posición fraccionaria).

**Pantalla siempre encendida** (Ajustes → Pantalla): Wake Lock (`mantenerEncendida`, `LOCK`).

## 4.12 Diagramas de acordes

En Músico, tocar un acorde (el texto azul, hasta 8 px a los costados) abre una hojita (`hojaAcorde`, `acordeTocado`) con nombre, notas y el diagrama. Cada acorde de un grupo "(C/D D/F#)" abre la suya.

- **Instrumento**: el que la persona toca en la banda de esa reunión; si no, el de su perfil; si no, piano. Se cambia con los botones y queda recordado por reunión (`instrumentoDiagrama`, clave `cancionero-diagrama`).
- **Lectura** (`leerAcorde`): significados de los Word: `2` = add2, `9` = add9 sin 7.ª, `4` = add4 con 3.ª, `7dim` = dim7; `m711` = m11, `m79` = m9, `74` = 7sus4. Nombres de notas con # o b según el acorde (F# → A#, Bb → D F).
- **Piano** (`piano`, `svgPiano`): 2 octavas (3 si hace falta). Mano izquierda = raíz o bajo, en la octava de abajo; mano derecha = el acorde en **posición fundamental desde su raíz**, siempre arriba. Con bajo X/Y: MI solo Y, MD el acorde X entero (A/C# = C# | A C# E). Reglas de octavas del Dueño en `referencia/acordes-inventario.md` §0 (0–9 en la octava base; 10 y 11 suben si raíz + intervalo ≥ 12; 9.ª y 11.ª agrupadas arriba). Ejemplos: G7 = B D F arriba del G; G2/E = G A B D arriba del E.
- **Guitarra** (`guitarra`, `svgGuitarra`): hasta 3 posiciones de **chords-db** (repositorio `tombatossals/chords-db`, `lib/guitar.json`, **licencia MIT**, copiada entera en el encabezado de `js/acordes-guitarra.js`; hay que conservarla). add4 usa las de add11 y add2 las de add9. Con un bajo que la tabla no tiene: el acorde sin bajo y "Bajo en X".
- **Bajo** (`bajo`, `svgBajo`): 4 cuerdas E A D G, trastes 0–7, el bajo fuerte y las otras notas suaves.
- Test: `pruebas/acordes.test.mjs` (los acordes de los Word tienen sus tres dibujos).

## 4.13 Notificaciones (lado de la app)

Ajustes → "Avisos de mis reuniones" (`notifUI`). Necesita sesión iniciada. `pushPrender()` pide permiso, carga Firebase 13.5.0 desde gstatic (`fbMessaging`), saca el token con `CONFIG.vapid` y el `sw.js` registrado, y lo manda con `a=push`; lo guarda en `cancionero.push`. `pushApagar()` lo saca (también al cerrar sesión). En iPhone hace falta iOS 16.4+ y la app agregada a la pantalla de inicio. El `sw.js` muestra la notificación y al tocarla abre la reunión (`notificationclick` → `postMessage({ abrirReunion })` o `?r=<id>`).

## 4.14 Deshacer y Rehacer del editor (v210)

En Cargar canción y en ✎ Editar: ↶ ↷ fijos arriba a la derecha (`#cg-und`, `#cg-reh`), una sola historia de "fotos" del borrador (texto pegado, datos y partes). Lo escrito seguido es un paso (corta una pausa de 1 s, un espacio o salto tras una palabra, u otro campo). **Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z** y el deshacer del teclado del teléfono (`beforeinput` con `historyUndo`/`historyRedo`) usan la misma historia (`CG_TECLAS`, dentro de `cargar()`). Se pierde al guardar o salir.

## 4.15 Qué le pide la app al motor (`js/apidatasource.js`)

Cada método de `ApiDataSource` y la acción del motor que usa. Lecturas con `_get` / `_todo` (GET); escrituras con `_post` (POST). Parámetros y respuesta de cada acción en el [capítulo 5](#53-acciones-de-la-api).

| Método de la app | Acción (`a=`) | Tipo |
|---|---|---|
| `_todo()` (vía `getSongs`, `getRegistro`, `getPersonas`, `listReuniones`, `info`) | `todo` | GET |
| `_get(k)` (si el motor no conoce `todo`, código `accion`) | `canciones`, `historial`, `personas`, `reuniones`, `info` | GET |
| `createReunion` | `crearReunion` | POST |
| `checkClave` | `verificarClave` | POST |
| `updateReunion` | `editarReunion` | POST |
| `misNotas` | `misNotas` | POST |
| `misTonos` | `misTonos` | POST |
| `bandaOpciones` | `bandaOpciones` | POST |
| `deleteReunion` | `borrarReunion` | POST |
| `adminReunion` | `adminReunion` | POST |
| `elegirVariante` | `elegirVariante` | POST |
| `editarAcordes` | `editarAcordes` | POST |
| `editarDatos` | `editarDatos` | POST |
| `miRol` | `miRol` | POST |
| `cuenta` | `cuenta` | POST |
| `entrar` / `salir` | `entrar` / `salir` | POST |
| `sesiones` / `cerrarSesion` | `sesiones` / `cerrarSesion` | POST |
| `push` | `push` | POST |
| `perfil` / `guardarPerfil` | `perfil` / `guardarPerfil` | POST |
| `cuentas` / `nombrarAdmin` | `cuentas` / `nombrarAdmin` | POST |
| `cuentaDetalle` / `editarPerfil` (v332) / `eliminarCuenta` (v295) | las mismas | POST |
| `avisos` / `avisosLeidos` | `avisos` / `avisosLeidos` | POST |
| `misCargas` / `misCargasDetalle` | `misCargas` (con `detalle: true`) | POST |
| `borrarCancion` / `pedirBorrar` | `borrarCancion` / `pedirBorrar` | POST |
| `pedidos` / `descartarPedido` | `pedidos` / `descartarPedido` | POST |
| `pedirCambioLink` / `misPedidosLink` / `resolverPedidoLink` | ídem | POST |
| `resolverPedidoDato` | `resolverPedidoDato` | POST |
| `revisiones` | `revisiones` | POST |
| `editarCancion` / `renombrarCancion` / `resolverSugerencia` | ídem | POST |
| `aprobarCarga` / `rechazarCarga` | ídem | POST |
| `publicar` | `publicar` | POST |
| `registrarUso` | `registrarUso` | POST |
| `importar` (fetch propio, sin reintento) | `importar` | POST |

Detalles de `_post`:
- Sin conexión tira `ClaveError(…, 'offline')`; si falla la red, `'red'`.
- Código `sesion` → evento `sesion-cerrada` (la app cierra la sesión del teléfono).
- Código `ocupado` → **reintenta solo 2 veces, a los 2 s y a los 5 s** (v203), después muestra el error.
- Códigos `clave`, `bloqueo`, `formato`, `no-existe` → `ClaveError` (la UI los muestra en el campo de la clave).
- `SIN_CAMBIO`: acciones que no cuentan como escritura (no descartan los datos que llegan por detrás).
- `addPersona` no llama al motor: los nombres nuevos se agregan al guardar la reunión.

## 4.16 Índice de `js/app.js` por sección

Generado de los comentarios de sección (`// ---------- … ----------`) y de cada `function`, `const` o `let` de primer nivel. Los números de renglón son los del commit de la v210; cambian con cada edición (ver [capítulo 16](#mantener-este-manual)).

| Sección | Nombres |
|---|---|
| Arranque e imports | `qs`, `IGLESIA`, `DEMO`, `ds` |
| Estado | `prefs`, `P`, `ADJ_RANGO`, `ADJ_CORREGIDO`, `TEMAS`, `aplicarTema`, `savePrefs`, `SONGS`, `NOTAS_M`, `unlocked`, `view`, `lastQ`, `app`, `esc`, `$`, `VISTA_SONGS`, `songBy`, `sesBy`, `VARIANTE`, `claveT`, `varianteDe`, `GR`, `repDe`, `armarGrupos`, `LINK_YT`, `LINK_SP`, `linksDe`, `botonLinks`, `escuchar`, `LINK_YTL`, `plYt`, `linksPlaylist`, `botonPlaylist` |
| Diagrama del acorde (fase 7, v197) | `DEG_I`, `acordeEnLetras`, `MI_CUENTA`, `miCuenta`, `DIAG_K`, `instrumentoDiagrama`, `hojaAcorde`, `dentro`, `SEP_AC`, `acordeTocado`, `LOGO`, `tonoMeta`, `nombreVersion`, `repLista`, `porInterprete`, `buscar`, `versiones`, `perOf` |
| INTERRUPTOR DE ANIMACIONES | `ANIMACIONES`, `reduced`, `tonoHabitual`, `tonoRegla`, `relMayor`, `menorRel`, `enMenor`, `shOrig`, `tonoInicial`, `ENARM`, `raizIgual`, `escrito`, `corch`, `interp`, `rid`, `NOMBRES_VISTOS`, `AVISOS_X`, `avisoFaltan`, `esNota`, `tituloNota`, `CANDADO`, `notaPlegada`, `sinNotas`, `vecino`, `itemOk`, `tituloItem`, `cambiarInicio`, `tonoPersona`, `txtPersona`, `conDelta` |
| Fechas (siempre en español; la fecha de una reunión es solo día: AAAA-MM-DD) | `DIAS`, `diaDe`, `fechaLarga`, `nombreSes`, `fijarAlto` |
| Navegación | `NAVDIR`, `segs`, `INICIO`, `DESDE_INICIO`, `DESDE_REV`, `desdeRev`, `desdeInicio`, `esPasada`, `padre`, `nivel`, `nombreDe`, `NIVEL`, `st`, `irA`, `go`, `replaceHash`, `atras`, `atras0`, `RUTA_KEY`, `guardarRuta`, `esRecarga`, `compartido`, `ABRIR_R`, `destinoAviso`, `navInit` |
| Ventanas encima de la pantalla y el atrás (v84, SPEC §0) | `GUARD`, `tecleaEscape`, `abierta`, `capas`, `sacarGuarda`, `finGuarda`, `revisarCapas`, `REVISA` |
| Movimiento entre pantallas (SPEC §10; v78 29-11-2026, v79 30-11-2026) | `EASE`, `T`, `PREV`, `SCROLLS`, `num`, `movimiento`, `enPantalla`, `aCaja`, `animarVt`, `VT`, `cortarVt`, `transition`, `fundirVisibles`, `ACORDES`, `morphModo`, `fundir` |
| Hojas, confirmaciones, filas, resaltado y ✓ (v80) | `OJO`, `OJO_NO`, `hojaTexto`, `abrirHoja`, `cerrarHoja`, `abrirAviso`, `cerrarAviso`, `medirFilas`, `moverFilas`, `resaltar`, `FIRMAS`, `textoDe`, `firmas`, `resaltarCambios`, `listo`, `cruzarSello`, `render`, `pantalla`, `setTabs` |
| Estado de conexión | `statusEl`, `VER`, `paintStatus`, `actualizando` |
| Componentes | `songItem`, `back`, `personSelect`, `wirePerson`, `ICON`, `MESES`, `dateBlock`, `modeChooser` |
| Inicio (nivel 0) | `proxima`, `inicio` |
| Canciones | `verArriba`, `verVolver`, `songList`, `pickMode` |
| Datos de la canción (intérprete, tono original, BPM), globales: si está vacío lo completa cualquiera | `CAMPOS`, `ES_LINK`, `valorDato`, `sesionG`, `esMioLink`, `AUTOR`, `MIS_PEND`, `esMioPend`, `puedeLink`, `botonDato`, `fichaDatos`, `editarDato`, `baseWord`, `renombrar`, `pedirCambioLink`, `confirmHTML`, `stamp` |
| Hoja (músico / cantante) | `openSheet`, `gruposAcordes`, `xpose`, `dinH`, `dlH`, `INTRO_INTER`, `sheetRows`, `hojaHTML`, `drawSheet`, `hojaVariante`, `fechaHora`, `ultimaVezParte`, `ultimaVezItem`, `hojaComoUltima`, `hojaAcordes` |
| Editar la canción desde la lista (v143) | `puedeEditarWord`, `lineasConCambios`, `hojaParteW`, `editarConCarga`, `guardarEdicion`, `anchorMixes`, `fixChords`, `NO_CORTAR`, `cortarAcordes`, `tokenPx`, `TAM`, `TOPE`, `topesTam`, `marcarTopes`, `fitSheet`, `fitSinger` |
| Reuniones | `filaSes`, `sesList`, `historial`, `newSes`, `bandaVista`, `sesHTML`, `openSes` |
| Imprimir / PDF | `encabezadoSes`, `hojaImpresa`, `HOJA_MM`, `IMPRESION_GRANDE`, `PT_MAX`, `ajustarHojas`, `desbordes`, `tituloPrevio`, `limpiarImpresion`, `imprimir`, `FUENTES_HOJA`, `fuentesHoja`, `openAnim`, `openSesSong` |
| Editar reunión | `ED`, `ED_DATOS`, `difEd`, `edSucio`, `frenaEd`, `retenerEd`, `editarSec`, `activarPieEd`, `guardarEd`, `tomarIds` |
| Banda de la reunión (fase 4, v182) | `BANDA_OPC`, `playlistEd`, `bandaEd`, `avisoDeshacer`, `hojaDatos`, `esAdmin`, `editSes` |
| Arrastre de grupos | `deslizar`, `arrastrar` |
| Partes | `parts` |
| Ajustes (cuenta de Google y administración) | `ADM_KEY`, `jwtDe`, `ADMIN`, `MI_H`, `calcularMiHash`, `guardarAdmin`, `setAdmin`, `dispositivo`, `canjearGoogle`, `migrarSesion`, `alInstante` |
| Datos de la cuenta (v180) | `INSTRUMENTOS`, `CTA_K`, `CTA`, `guardarCta`, `ctaMia`, `datosCuenta`, `revisarSesion`, `cerrarSesionMia`, `ROLES`, `GLOG_HTML`, `botonGoogle`, `pedirRol`, `GSI`, `loadGsi`, `PEDIR_INSTALAR`, `comoApp` |
| Notificaciones (fase 5, v185) | `PUSH_K`, `pushSoporta`, `esIOS`, `FB_M`, `fbMessaging`, `pushPrender`, `pushApagar`, `notifUI`, `seccionInstalar`, `activarInstalar`, `versionApp`, `settings`, `perfilUI`, `IMP`, `importarEnFondo` |
| Borrar canción (01-12-2026, SPEC §13.1) | `MIAS_KEY`, `MIAS`, `guardarMias`, `esMia`, `zonaBorrar`, `quitarCancion`, `activarBorrar` |
| Revisiones pendientes (fase 7, SPEC §13.4) | `REV_N`, `ESTADO_CARGA`, `pintarNumerito`, `contarRevisiones`, `revisiones`, `difSugerencia`, `actualizarCancion`, `ESTADO_MIA`, `pedidoLinkHTML`, `activarPedidosLink`, `misPedidosLinkUI`, `misCargasUI` |
| Avisos (solo Dueño, SPEC §13.5, fase 3) | `CAMPO_AVISO`, `avisosDuenio` |
| Cuentas (SPEC §13.5, fase 2) | `usuarios`, `usuario`, `sesionesDuenio` |
| Cargar canción: armador por partes (SPEC §13.2, fase 4) | `CARGA_KEY`, `TIPOS_PARTE`, `QUITADO`, `cargaNueva`, `BORRADOR`, `leerCarga`, `guardarCarga`, `idParte`, `nombresPartes`, `conTitulos`, `guardarEditada`, `armarCancion`, `textoCanonico`, `transponerTexto`, `mismoTonoOrelativo`, `tonoSugerido`, `CG_TECLAS`, `cargar` |
| Vista previa de un tema (Ajustes → Tema, v82) | `TARJETAS`, `VISTA_AJUSTE`, `abrirVista` |
| Inicio | `traer`, `DATOS_KEY`, `DATOS_LOC`, `fechaDatos`, `recordarDatos`, `ponerDatosLocales`, `privDe`, `ponerNotasMias`, `pedirNotas`, `aplicar`, `NOV_DIAS`, `novedades`, `cuandoNov` |
| Desplazamiento automático (fase 6, v193) | `VELS`, `AUTO`, `velesGuardadas`, `autoPrender`, `autoParar`, `autoVel`, `autoPintar`, `autoSalir`, `LOCK`, `mantenerEncendida`, `enCancionReu`, `pasar`, `TOQUE`, `PANT`, `PG`, `pantIdx`, `desplazaCostado`, `ponX`, `finGesto`, `ESQ_LISTA`, `load`, `NUEVOS`, `porDetras`, `aplicarNuevos`, `ocupada`, `claveVista`, `redibujar`, `ponerIglesia` |

---

# 5. El motor por dentro

[← Índice](#índice) · [Siguiente: Conversor de Word →](#6-conversor-de-word-motorconvertirjs)

El motor es un proyecto de **Google Apps Script** (runtime V8) en `motor/`, publicado como **Web App**. Todos los `.js` comparten el mismo espacio global (no hay `import`); las funciones que terminan en `_` son privadas por convención (Apps Script no las muestra en "Ejecutar"). Las que no tienen `_` (`crearIglesiaPrueba`, `registrarIBSI`, `importarPrueba`, …) se corren a mano desde el editor.

## 5.1 Archivos

| Archivo | Responsabilidad | Usa |
|---|---|---|
| `Api.js` | `doGet` / `doPost`, `responder_` (formato y tiempos), `apiError_`, `medir_` | todos |
| `Config.js` | Registro de iglesias (`iglesias_`, `iglesia_`, `registrarIglesia_`), `SOLO_PRUEBA`, `IBSI`, `GOOGLE_CLIENT_ID_`; funciones manuales `crearIglesiaPrueba`, `registrarIBSI`, `configurarClientId`, `nombrarDuenio`, `verIglesias`; disparador diario `anotarReunionesPasadas`, `activarRegistroDiario` | Store |
| `Seguridad.js` | Clave de 4 números (`hashPin_`, `nuevaClave_`, `verificarPin_`, bloqueo), `autorizar_`, `anotarAdmin_`, roles (`duenioDe_`, `rolDe_`), tokens (`verificarCuenta_`, `cuentaSinPerfil_`, `verificarAdmin_`, `verificarDuenio_`, `emailDeToken_`, `tokenInfo_`, `cuentaGoogle_`, `tokenInfoGoogle_`), `IG_PEDIDO_`, `FIN_TOKEN_GOOGLE_` | Sesiones, Perfiles |
| `Sesiones.js` | Llave de 60 días: `crearSesion_`, `cuentaDeLlave_`, `cerrarSesion_`, `sesionesLista_`, `cerrarSesionDe_`, `conLockSes_` | Store |
| `Store.js` | Caché, `Datos/`, cancionero, planilla (Registro, Personas, Reuniones), `conLock_`, respaldo, ítems de reunión, datos de canciones, novedades, planilla de datos, playlist, notas privadas | Tonos, Cargas, Links, Planilla, Banda, Push |
| `Tonos.js` | Tonos por parte, Modulante, partes al día (`itemAlDia_`, `arrAlDia_`), correcciones, `tonosTocados_` | — (puro) |
| `Convertir.js` | Word → `{ tono, lineas }` (capítulo 6) | — |
| `Importar.js` | Importación por tandas, `CONV_V`, `LECTOR_V`, `corregirCancion_`, `importarPrueba` | Convertir, Tonos, Store |
| `Cargas.js` | Canciones cargadas desde la app: publicar, revisiones, aprobar, rechazar | Convertir, Word, Planilla |
| `Word.js` | Armar el .docx de una carga aprobada (`docxDe_`, `textoParaWord_`, `wordDeCarga_`) | Importar |
| `Editar.js` | Guardar letra y acordes en el **mismo** Word, renombrar, sugerencias | Word, Drive v3 |
| `Borrar.js` | Borrar canciones y pedidos de borrar | Cargas, Avisos |
| `Planilla.js` | Escribir datos en la pestaña Canciones; datos de Usuarios a revisión | Store, Avisos |
| `Links.js` | Links con dueño y pedidos de cambio | Store |
| `Banda.js` | Banda de la reunión | Perfiles |
| `Perfiles.js` | Perfil (nombre, instrumentos); `conNombres_` | — |
| `Cuentas.js` | Pestaña Cuentas, `nombrarAdmin_` | Config |
| `Avisos.js` | Avisos al Dueño | — |
| `Push.js` | Notificaciones FCM | Banda |
| `appsscript.json` | Manifest (permisos, servicio avanzado, Web App) | — |

## 5.2 Formato de las respuestas

`{ "ok": true, "ms": <ms totales>, "t": { <paso>: ms }, "data": … }` o `{ "ok": false, "error": "<texto para mostrar>", "code": "<código>" }`. `ms` y `t` sirven para medir; la app no los usa. Un error que no es de la API (`e.api` falso) se registra en la consola de Apps Script ("Ejecuciones") y responde `Error interno del motor.` con código `interno`.

Códigos de error que existen en el código: `error`, `interno`, `accion`, `formato`, `iglesia`, `solo-prueba`, `acceso`, `sin-canciones`, `no-existe`, `clave`, `bloqueo`, `registrada`, `fecha-ocupada`, `cuenta`, `admin`, `duenio`, `sesion`, `ocupado`, `planilla`.

## 5.3 Acciones de la API

Todas llevan `iglesia=<id de carpeta raíz>`. "Cualquiera" = sin cuenta ni clave. "Cuenta" = `idToken` válido (llave `s1.…` o, hasta el corte, token de Google). Fuente: comentario de cabecera y `switch` de `motor/Api.js`.

### Lecturas (GET `?iglesia=…&a=…`)

| `a=` | Parámetros | Respuesta | Quién |
|---|---|---|---|
| `info` | — | `{ nombre, version, prueba, actualizado }` | Cualquiera |
| `canciones` | `fresco=1` opcional (relee la planilla si cambió) | `Song[]` con datos de la app y de la planilla, y `nov` | Cualquiera |
| `cancion` | `id` | `Song` | Cualquiera |
| `historial` | — | `[{ f, id, t, q, o }]` (pestaña Registro). Antes anota las reuniones pasadas. | Cualquiera |
| `personas` | — | `string[]` | Cualquiera |
| `reuniones` | — | `Reunion[]` públicas (sin clave, sin notas privadas, banda sin emails), con partes al día | Cualquiera |
| `todo` | `fresco=1` opcional | `{ info, canciones, historial, reuniones, personas }` (v181) | Cualquiera |

### Escrituras y cuenta (POST, cuerpo `{ iglesia, a, … }`)

| `a=` | Parámetros | Respuesta | Permiso |
|---|---|---|---|
| `crearReunion` | `nombre`, `fecha` (AAAA-MM-DD), `director`, `clave` (4 números) | reunión pública | Cualquiera |
| `verificarClave` | `id`, `clave` \| `idToken` | `true` | Clave de la reunión o Dueño/Admin |
| `editarReunion` | `id`, `clave` \| `idToken`, `yo?` (sesión de quien edita con clave), `cambios: { nombre?, fecha?, director?, canciones?, banda?, playlist?, ensayo?, privOk?, clave? }` (v305: todo junto; `clave` nueva, solo Dueño/Admin) | reunión pública (con las notas privadas de quien edita) | Clave o Dueño/Admin. No cambia la fecha si ya está en Registro (`registrada`) ni a una fecha ocupada (`fecha-ocupada`). Dispara avisos. |
| `bandaOpciones` | `id`, `clave` \| `idToken` | `[{ c, nombre, instrumentos }]` | Clave o Dueño/Admin |
| `adminReunion` | `id`, `idToken`, `clave?` (nueva), `director?` | `{ reunion, historial }` | Dueño/Admin |
| `borrarReunion` | `id`, `clave` \| `idToken` | `true` (borrado lógico) | Clave, o **solo el Dueño** sin clave |
| `registrarUso` | `id`, `clave` \| `idToken` | cantidad de filas agregadas a Registro (0 si ya estaba) | Clave o Dueño/Admin |
| `editarAcordes` | `id`, `item`, `parte`, `lineas` \| `null` (volver a la base) | parte guardada | Cualquiera (límites `LIM_ACORDES_`) |
| `elegirVariante` | `id`, `item`, `parte`, `src`, `label` | parte guardada | Cualquiera |
| `editarDatos` | `cancion`, `campos: { interprete?, tonoOriginal?, bpm?, link?, spotify? }`, `idToken?`, `version?`, `autor?` | canción | Vacío: cualquiera. Con valor: Dueño/Admin. Links: cuenta y dueño del link. Un Usuario queda a revisión. |
| `pedirCambioLink` | `idToken`, `cancion`, `campo`, `valor`, `motivo?` | pedido | Cuenta |
| `misPedidosLink` | `idToken` | pedidos sobre mis links | Cuenta |
| `resolverPedidoLink` | `idToken`, `pid`, `acepta` | resultado | Quien cargó el link o Dueño/Admin |
| `corregir` | `idToken`, `cancion`, `correccion` \| `null` | canción corregida | Dueño/Admin |
| `entrar` | `idToken` (**de Google**), `disp` | `{ llave, sid, email, nombre, rol }` | Cuenta de Google |
| `salir` | `idToken` (la llave) | `true` | — |
| `misNotas` | `idToken` | `{ rid: [{ pid, nota, priv, tras }] }` | Cuenta |
| `misTonos` | `idToken`, `cambios?`, `subir?`: `{ clave: [d, t] }`, `movil`, `ahora` | `{ clave: [d, t, movil] }`, todos los de la cuenta (v326) | Cuenta |
| `sesiones` | `idToken` | `[{ sid, email, nombre, creada, uso, disp }]` | Dueño |
| `cerrarSesion` | `idToken`, `sid` | lista nueva | Dueño |
| `cuenta` | `idToken`, `que: ['revisiones','avisos','sesiones']` | `{ email, rol, sid?, perfil, revisiones?, avisos?, sesiones? }` (v180) | Cuenta; revisiones solo Dueño/Admin; avisos y sesiones solo Dueño |
| `miRol` | `idToken` | `{ email, rol, sid? }` | Cuenta (anota la cuenta en Cuentas) |
| `perfil` | `idToken` | `{ nombre, instrumentos, opciones, google }` | Cuenta |
| `guardarPerfil` | `idToken`, `nombre`, `instrumentos`, `base` (lo que se veía); o solo `disponible` | igual que `perfil`, + `piso` si reemplazó un cambio posterior a `base` (v332) | Cuenta (el suyo) |
| `push` | `idToken`, `token`, `quitar?` | — | Cuenta |
| `cuentas` | `idToken` | `[{ c, email, nombre, rol, primera, ultima, cargadas, instrumentos, bandas }]` | Dueño y Admin |
| `cuentaDetalle` | `idToken, c` | la cuenta más `director, reuniones, cargas, canciones, invitaciones` | Dueño y Admin |
| `borrarInvitacion` (v289) | `idToken`, `id` o `'*'`; o `id`, `mias` (v311) | saca del registro anuladas y vencidas (Dueño); con `mias`, solo de la lista de quien la creó | Dueño; con `mias`, Usuario |
| `misInvitaciones` (v305) | `idToken` | invitaciones que creó la cuenta, con el link de las vigentes (`invitaciones`: las de todos, solo el Dueño) | Usuario |
| `editarPerfil` (v332) | `idToken, c, nombre, instrumentos, base` | el detalle nuevo, + `piso` (los instrumentos de las bandas no cambian; la persona no recibe aviso) | Dueño |
| `eliminarCuenta` | `idToken, c` | `true`; respalda antes en Datos/Respaldos lo que cambia (`motor/Cuentas.js`, v300: unos 6 s) | Dueño |
| `nombrarAdmin` | `idToken`, `email`, `admin` (bool) | cuentas | Dueño (el Dueño no se puede quitar) |
| `avisos` / `avisosLeidos` | `idToken` | avisos | Dueño |
| `borrarCancion` | `idToken`, `id` | — (Word a la papelera y su fila de Canciones, v343) | Dueño/Admin, o quien la cargó mientras esté sin revisar |
| `misCargas` | `idToken`, `detalle?` | ids de mis cargas publicadas, o el detalle con estado y motivo | Cuenta |
| `pedirBorrar` | `idToken`, `id`, `motivo?` | — | Cuenta |
| `pedidos` | `idToken` | pedidos abiertos | Dueño/Admin |
| `resolverPedidoDato` | `idToken`, `pid`, `acepta` | — | Dueño/Admin |
| `descartarPedido` | `idToken`, `pid` | — | Dueño/Admin |
| `revisiones` | `idToken` | `{ cargas, pedidos, sugerencias }` | Dueño/Admin |
| `editarCancion` | `idToken`, `cancion`, `lineas`, `nota?` | `{ guardada, cancion? \| sugerencia? }` | Dueño/Admin: al Word (Admin avisa). Usuario: sugerencia. |
| `renombrarCancion` | `idToken`, `cancion`, `nombre` | `{ cancion }` | Dueño/Admin |
| `resolverSugerencia` | `idToken`, `sid`, `acepta`, `motivo?` | — (aceptada: avisa a quien la hizo, v344) | Dueño/Admin |
| `aprobarCarga` | `idToken`, `id`, y si se corrigió, el texto y datos nuevos | — (crea el Word) | Dueño/Admin |
| `rechazarCarga` | `idToken`, `id`, `motivo?` | — | Dueño/Admin |
| `publicar` | `idToken`, datos de la carga (texto armado, original, nombre, intérprete, tono, BPM, link) | la carga; Dueño/Admin: ya aprobada, con su Word (v343) | Cuenta (10 por hora, 500 sin revisar, 20.000 caracteres: `LIM_CARGA_`) |
| `importar` | `idToken` | progreso de la tanda (repetir hasta completo) | Dueño/Admin |

Cualquier otro `a` → `Acción desconocida.` (código `accion`).

## 5.4 Permisos por rol (resumen)

| Acción | Cualquiera | Clave | Usuario | Admin | Dueño |
|---|:-:|:-:|:-:|:-:|:-:|
| Leer todo | ✓ | ✓ | ✓ | ✓ | ✓ |
| Crear reunión | ✓ | | ✓ | ✓ | ✓ |
| Editar reunión | | su reunión | | todas | todas |
| Borrar reunión | | su reunión | | con clave | sin clave |
| Acordes / variante del ensayo | ✓ | ✓ | ✓ | ✓ | ✓ |
| Completar dato vacío | ✓ | ✓ | ✓ (a revisión) | ✓ | ✓ |
| Cambiar dato con valor | | | | ✓ (avisa) | ✓ |
| Cargar / sugerir / pedir borrar | | | ✓ | ✓ | ✓ |
| Guardar en el Word, renombrar, borrar canción, revisiones, importar | | | | ✓ | ✓ |
| Ver usuarios y su detalle, avisos | | | | ✓ | ✓ |
| Nombrar admins, quitar instrumento, eliminar cuenta, sesiones abiertas | | | | | ✓ |

## 5.5 El lock `conLock_` (reentrante)

`conLock_(fn)` en `motor/Store.js`:

```js
function conLock_(fn) {
  const lock = LockService.getScriptLock();
  if (lock.hasLock()) return fn();                   // reentrante
  if (!lock.tryLock(20000)) throw apiError_('El servidor está ocupado. Probá de nuevo en unos segundos.', 'ocupado');
  try { return fn(); } finally { lock.releaseLock(); }
}
```

- Un solo lock para **todo el script** (todas las iglesias). Espera hasta 20 s; si no lo consigue, **no escribió nada** y responde `ocupado` (la app reintenta, 4.15).
- **Reentrante**: si quien llama ya lo tiene (por ejemplo `guardarEnWord_` dentro de `renombrarCancion_` o `resolverSugerencia_`), usa ese.
- Desde v204, armar y subir el .docx (lo lento) va **sin** el lock; solo los JSON del motor van con él.
- `conLockSes_` (Sesiones) es igual pero espera 10 s.
- `importar` **no** usa el lock (una tanda dura ~4,5 min): usa una marca en la caché `importando:<iglesia>` por 6 min; si existe, responde `ocupado`.
- `anotarPasadas0_` intenta el lock 5 s y, si no puede, no hace nada (otro pedido ya lo está haciendo).

## 5.6 Caché y cómo se invalida

| Qué | Dónde | Duración | Se invalida |
|---|---|---|---|
| Cancionero, registro, personas, reuniones, datos de canciones, perfiles, sesiones, novedades, cuentas, notas | `CacheService` del script, clave `<CACHE_V_>:<iglesia>:<qué>` (`ck_`), en trozos de 90 KB | 6 h (`CACHE_TTL`); `calentarCache` la renueva cada 4 h (v302) | `cacheDel_` al guardar: cambia la **generación** de la clave, así una lectura que se cruzó con un guardado no deja la copia vieja (v188) |
| Datos de la pestaña Canciones | `planilla-filas`, con la fecha de la planilla | 6 h; cada 10 min (`planilla-rev`) se pregunta a Drive si cambió y solo entonces se relee (v302) | `revisarPlanilla_` con `fresco=1`; al importar o editar datos |
| Acceso a la carpeta de la iglesia | `acceso:<iglesia>` | 10 min | vence solo |
| Token de Google ya verificado | `tok:<hash del token>` | hasta que vence (máx. 1 h) | vence solo |
| Intentos de clave / bloqueo | `int:` / `blq:<iglesia>:<reunión>` | 10 min | clave correcta |
| Importación en curso | `importando:<iglesia>` | 6 min | al terminar la tanda |
| Token de FCM | `fcm-token` | 50 min | vence solo |
| Límites por minuto | contadores de 120 s | 2 min | vencen solos |

El prefijo (`CACHE_V_`, hoy v7) se sube si cambia el formato de lo guardado en caché.

**Leer y escribir junto (v302):** `precargar_` trae en un viaje los archivos de Datos/ que la acción usa (`PRECARGA_`); `juntar_` escribe en un viaje, antes de responder, los que cambian (`escribirJuntos_`; si uno falla o está en la papelera, por el camino de siempre). `MEM_` recuerda lo leído dentro del pedido y se vacía al tomar el candado, para no pisar lo que guardó otro. "Actualizar" en Ajustes y F5 mandan `fresco=1`.

**Guardar una canción (v335):** aprobar, cambiar el nombre y corregir pasan por `todoONada_`. Lo que se escribe queda en memoria y sale en un viaje (`guardarTodo_`, `mandarJuntos_`). Si falla, los archivos vuelven a como estaban y se deshace el Word (`alDeshacer_`). `trasGuardar_` corre con la canción ya guardada (la fila de la planilla). Dentro de `conLock_`, los avisos se juntan y salen con el candado suelto. `cacheDel_` olvida varias claves en dos viajes; con `sola`, sin lo que arrastran (`ARRASTRA_`).

**Medición (v335):** `medir_` suma por paso y `anotarMedida_` deja un renglón por pedido en las propiedades del usuario (`med:`, y `medL:` si pasó 10 s). Lo lee `a=mediciones`, solo el Dueño.

**Caso conocido:** si alguien edita la planilla **a mano**, Drive tarda unos segundos en actualizar la fecha de modificación; puede hacer falta otro "Actualizar" (`shortcut:` anotado en `revisarPlanilla_`).

## 5.7 Disparadores por tiempo

| Función | Cuándo | Cómo se crea | Qué hace |
|---|---|---|---|
| `anotarReunionesPasadas` | Todos los días entre las 3 y las 4 (zona `America/Argentina/Buenos_Aires`) | Correr **una vez** `activarRegistroDiario` desde el editor (repetirlo no duplica) | Anota en Registro las reuniones ya pasadas de todas las iglesias. Si falla, se anotan igual en la primera lectura de la app (`anotarPasadas_`). |
| `avisosPendientes` | Uno solo, ~3 min y 15 s después del primer cambio de una reunión | Lo crea solo `programarAvisos_` al editar una reunión | Manda los avisos agrupados de `pushcola.json` de las reuniones que llevan 3 min sin cambios; si queda algo, se reprograma a 1 min. |
| `calentarCache` (v302) | Cada 4 h | Solo: `activarCalentar_`, con la caché vacía o al Actualizar | Renueva la caché de todas las iglesias. Pasa a `invitaciones.json` las invitaciones que esperaban en las Propiedades (v305); no escribe nada más. |
| `avisosEnsayo` (v307) | Cada 5 min (`ENSAYO_CADA_`, v327) | Solo: `activarEnsayos_`, al guardar un ensayo; deja uno solo y cambia el que tenga otra frecuencia (propiedad `ensayo-cada`) | Manda los avisos de los ensayos que cumplieron su hora, una vez cada uno. |

Para verlos: editor de Apps Script → **Activadores** (reloj). [SIN VERIFICAR que hoy estén creados en el proyecto: no se puede ver desde el repo.]

## 5.8 Propiedades del script

Editor de Apps Script → **Configuración del proyecto** → **Propiedades del script**. **Nunca se copian al repo.**

| Propiedad | Qué guarda | Cómo se escribe |
|---|---|---|
| `IGLESIAS` | JSON: `{ "<rootId>": { nombre, planillaId, letrasId, datosId, duenio?, admins: [emails], version, prueba, respaldada } }`. Es el **registro maestro** (roles incluidos). | Con `crearIglesiaPrueba`, `registrarIBSI`, `nombrarDuenio`, `nombrarAdmin` (desde la app) o editándola a mano con cuidado (JSON válido). `verIglesias` la muestra en el registro. |
| `FCM_SA` | JSON de la **clave de la cuenta de servicio** de Firebase (incluye una clave privada). **Secreto.** | Se genera en Firebase/Google Cloud (capítulo 10) y se pega entera como valor. Si falta: `Falta FCM_SA en las Propiedades del script.` |
| `invNuevas:<iglesia>` (v304) | Invitaciones recién creadas (hasta 15) que todavía no pasaron a `invitaciones.json`: escribir acá es inmediato. No vence: pasan con la próxima escritura o con `calentarCache` (v305). | La maneja el motor. |
| `invSecreto` (v304) | Secreto con el que se arma el link de cada invitación a partir de su id. **Secreto.** Si se borra, los links ya mandados siguen sirviendo, pero "Compartir" en la lista daría un link que no sirve. | Se crea solo. |
| `GOOGLE_CLIENT_ID` (opcional) | ID de cliente OAuth (público). Si existe, gana sobre `GOOGLE_CLIENT_ID_` del código. | `configurarClientId('<id>')` |

## 5.9 Servicio avanzado Drive API v3

`appsscript.json` habilita `{ userSymbol: "Drive", serviceId: "drive", version: "v3" }`. Lo usa `guardarEnWord_` (`motor/Editar.js`) con `Drive.Files.update(…)` para subir **una versión nueva del mismo archivo** (mismo id, mismo "Abrir" de la planilla, historial de versiones de Drive; v204). `DriveApp` no puede reemplazar el contenido de un .docx. Necesita la **Drive API habilitada** en el proyecto de Google Cloud del script: el proyecto **"Predeterminada"** que crea Apps Script (no `cancionero-516004`); se habilitó al declarar el servicio en `appsscript.json` (SPEC §0, v203) (confirmado por el Dueño, 11-12-2026).

## 5.10 Candado `SOLO_PRUEBA`

`const SOLO_PRUEBA = true;` en `motor/Config.js`. En `iglesia_()`: si está prendido y la iglesia no tiene `prueba: true` **o** es la carpeta de IBSI (`IBSI.rootId`), responde `Este motor es solo de prueba: no atiende esta iglesia.` (código `solo-prueba`). Se apaga **solo en el despliegue estable**, al pasar a IBSI, con aprobación (capítulo 12).

## 5.11 Otros detalles

- **Sesiones** (`Sesiones.js`): `entrar` verifica el token de Google y crea una llave `s1.` + 64 hex. Se guarda solo su hash SHA-256 en `Datos/sesiones.json`. Dura 60 días desde el último uso (se renueva una vez por día) con tope de 1 año. `sid` = primeros 12 del hash. Una llave de una iglesia no sirve en otra.
- **Corte del token de Google**: `FIN_TOKEN_GOOGLE_ = 2026-12-25 00:00 (-03:00)`. Desde ahí, mandar el token de Google directo responde `sesion`; Google sirve solo para `entrar`. Después del corte, borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`; PENDIENTES.md).
- **Verificación del token de Google**: `tokeninfo`, `aud` igual al ID de cliente, `email_verified`.
- **Respaldo**: antes de la primera escritura en la planilla se copia a `Datos/Respaldos/` (`respaldar_`); la iglesia de prueba tiene `respaldada: true` (no se respalda).
- **Reuniones guardadas** en la pestaña Reuniones; `limpiarItem_` valida cada ítem, conserva `pid`, variantes y acordes de los músicos; `notasPrivadas_` mantiene las notas privadas ajenas.
- **Partes al día**: al leer, `itemAlDia_` (`Tonos.js`) reubica por nombre las partes de una reunión si el Word cambió; la reunión guardada no se modifica.

## 5.12 Índice de funciones del motor

Todas las funciones y constantes de primer nivel, por archivo (renglones del commit de la v210).

| Archivo | Nombres |
|---|---|
| `Api.js` | `apiError_`, `json_`, `T_`, `medir_`, `responder_`, `doGet`, `doPost` |
| `Avisos.js` | `avisos_`, `agregarAviso_`, `avisarCambioAdmin_` (v333), `avisosLeidos_` |
| `Banda.js` | `BANDA_MAX_`, `cuentaId_`, `opcionesBanda_`, `cuentasBanda_`, `limpiarBanda_`, `bandaPublica_`, `cuentasEnReunion_`, `instrumentosEn_` |
| `Borrar.js` | `esCargaPropia_`, `pedidos_`, `borrarCancion_`, `pedirBorrar_`, `descartarPedido_` |
| `Cargas.js` | `LIM_CARGA_`, `cargas_`, `cancionesCargadas_`, `convertirCarga_`, `publicarCarga_`, `SIN_REVISAR_`, `revisiones_`, `aprobarCarga_`, `rechazarCarga_`, `misCargasDetalle_` |
| `Config.js` | `GOOGLE_CLIENT_ID_`, `SOLO_PRUEBA`, `IBSI`, `iglesias_`, `guardarIglesias_`, `iglesia_`, `registrarIglesia_`, `buscarSubcarpeta_`, `crearIglesiaPrueba`, `registrarIBSI`, `configurarClientId`, `nombrarDuenio`, `verIglesias`, `anotarReunionesPasadas`, `activarRegistroDiario` |
| `Convertir.js` | `W_REG`, `W_BOLD`, `mkW_`, `ancho_`, `CH_RE`, `ALT_RE_`, `despegar_`, `parenSolo_`, `esGrupo_`, `parenLista_`, `parentesis_`, `LAB_RE`, `VOC`, `leerDocx_`, `texto_`, `cortarRuns_`, `xs_`, `chordy_`, `NOTA_RE`, `esNota_`, `sinNotas_`, `chordyNota_`, `FLECHA_RE`, `starts_`, `snap_`, `labels_`, `SEC_RE`, `PARTES_`, `LIBRE_RE`, `VECES_RE`, `acordesSueltos_`, `tituloLibre_`, `titAcordes_`, `ROMANOS_`, `tituloSuelto_`, `ultima_`, `convertirParrafos_`, `convertirDocx_` |
| `Cuentas.js` | `CUENTAS_HEAD`, `hojaCuentas_`, `anotarCuenta_`, `sumarCargada_`, `filasCuentas_`, `cuentas_`, `nombrarAdmin_` |
| `Editar.js` | `LIM_SUG_`, `textoWordDeLineas_`, `parrafosDe_`, `lineasValidas_`, `wordDeCancion_`, `guardarEnWord_`, `partesNombreWord_`, `renombrarCancion_`, `sugerencias_`, `editarCancion_`, `sugerenciasPendientes_`, `resolverSugerencia_` |
| `Importar.js` | `DOCX`, `slug_`, `catalogo_`, `INTERPRETES_`, `VERSIONES_`, `nombreArchivo_`, `TANDA_MS`, `CONV_V`, `LECTOR_V`, `compactar_`, `cancionDe_`, `importarCanciones_`, `importarPrueba`, `corregirCancion_` |
| `Links.js` | `CAMPOS_LINK_`, `esCampoLink_`, `hashCuenta_`, `linkValido_`, `pedirCambioLink_`, `misPedidosLink_`, `resolverPedidoLink_` |
| `Perfiles.js` | `INSTRUMENTOS_`, `perfiles_`, `perfilDe_`, `guardarPerfil_`, `conPerfil_`, `conNombres_` |
| `Planilla.js` | `COL_PLANILLA_`, `COL_LINK_`, `hojaCanciones_`, `filaDe_`, `celdaLinks_`, `escribirEnPlanilla_`, `alimentarPlanilla_`, `agregarFilaPlanilla_`, `datoARevisar_`, `resolverPedidoDato_` |
| `Push.js` | `FCM_PROYECTO_`, `TOKENS_POR_CUENTA_`, `guardarTokenPush_`, `cambiosReunion_`, `ORDEN_CAMBIOS_`, `textoCambios_`, `planAvisos_`, `ESPERA_MIN_`, `vencidos_`, `avisarReunion_`, `programarAvisos_`, `avisosPendientes`, `momentoAviso_`, `avisosQueTocan_`, `textoEnsayo_`, `cuentaDirector_`, `avisosEnsayo`, `activarEnsayos_`, `enviarPush_`, `tokenFcm_` |
| `Seguridad.js` | `MAX_INTENTOS`, `hashPin_`, `nuevaClave_`, `verificarPin_`, `autorizar_`, `anotarAdmin_`, `duenioDe_`, `rolDe_`, `verificarCuenta_`, `cuentaSinPerfil_`, `verificarAdmin_`, `verificarDuenio_`, `emailDeToken_`, `IG_PEDIDO_`, `FIN_TOKEN_GOOGLE_`, `tokenInfo_`, `cuentaGoogle_`, `tokenInfoGoogle_` |
| `Sesiones.js` | `SES_DIAS`, `SES_PREF`, `hashLlave_`, `esLlave_`, `sidDe_`, `sesionesLeer_`, `sesionesGuardar_`, `vencida_`, `conLockSes_`, `crearSesion_`, `cuentaDeLlave_`, `cerrarSesion_`, `sesionesLista_`, `cerrarSesionDe_` |
| `Store.js` | `CACHE_TTL`, `FRESCO_`, `genDe_`, `cacheGet_`, `cachePut_`, `cacheDel_`, `ck_`, `precargar_`, `juntar_`, `escribirJuntos_`, `calentarCache`, `activarCalentar_`, `datos_`, `subcarpeta_`, `leerJson_`, `escribirJson_`, `cancionero_`, `planilla_`, `norm_`, `col_`, `DIAS_`, `nombreDeFecha_`, `isoDe_`, `tabla_`, `idPorTitulo_`, `registro_`, `personas_`, `REU_HEAD`, `hojaReuniones_`, `filaAReunion_`, `reunionesTodas_`, `conPrivadas_`, `publica_`, `reuniones_`, `conLock_`, `respaldar_`, `agregarPersonas_`, `guardarReunion_`, `registrarUso_`, `anotarPasadas_`, `anotarPasadas0_`, `LIM_ACORDES_`, `nuevoPid_`, `TIPOS_LINEA_`, `limpiarLineas_`, `renglonesDin_`, `limpiarItem_`, `partesPorPid_`, `editarAcordes_`, `elegirVariante_`, `itemsPlanos_`, `CAMPOS_DATOS_`, `datosCanciones_`, `conDatos_`, `cancioneroConDatos_`, `NOV_DIAS_`, `novedadesLista_`, `novedades_`, `anotarNovedad_`, `filasCanciones_`, `PLANILLA_TTL_`, `TONO_ORIG_`, `CLAVES_PLANILLA_`, `revisarPlanilla_`, `datosPlanilla_`, `linkYoutubePlaylist_`, `limpiarPlaylist_`, `textoDePlaylist_`, `playlistDeTexto_`, `linkSpotify_`, `linkYoutube_`, `conPlanilla_`, `editarDatos_`, `propioPendiente_`, `notasPrivadas_`, `misNotas_` |
| `Tonos.js` | `NOTA_PC_`, `NOMBRE_MAY_`, `NOMBRE_MEN_`, `TONO_RE_`, `tonoPc_`, `tonoMas_`, `intervalo_`, `secuenciaTitulo_`, `sinRepetidos_`, `bloques_`, `baseLabel_`, `repLabel_`, `arrBase_`, `nombreParte_`, `distancia_`, `partesNombre_`, `mismoNombre_`, `firmaArr_`, `alWord_`, `arrAlDia_`, `itemAlDia_`, `ACORDE_RE_`, `textoAcordes_`, `sinGrupos_`, `acordesDe_`, `puntaje_`, `PISTA_RE_`, `EN_TONO_RE_`, `TRANS_RE_`, `analizarTonos_`, `completarTonos_`, `aplicarCorreccion_`, `tonosTocados_` |
| `TonosCuenta.js` | `TONOS_MAX_`, `misTonos_`, `guardarTonos_` |
| `Word.js` | `DOCX_CT_`, `DOCX_RELS_`, `docxDe_`, `tonoWord_`, `INSTR_RE_`, `textoParaWord_`, `wordDeCarga_` |

---

# 6. Conversor de Word (`motor/Convertir.js`)

[← Índice](#índice) · [Siguiente: Datos →](#7-datos)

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

---

# 7. Datos

[← Índice](#índice) · [Siguiente: Funcionalidades →](#8-funcionalidades-una-por-una)

Tres lugares guardan datos: la **planilla** de la iglesia, la carpeta **`Datos/`** del Drive de la iglesia y el **teléfono** (`localStorage`). Más el registro maestro en las propiedades del motor (capítulo 5.8).

## 7.1 La planilla

El motor busca las columnas **por el nombre del encabezado** (sin tildes ni mayúsculas, `col_` con expresiones regulares), no por posición: mover o agregar columnas no rompe la lectura. Reglas: **nunca** modifica ni borra filas existentes de Registro y Personas (solo agrega al final); no toca las filas 1 y 2 de Canciones ni sus fórmulas; respalda la planilla antes de la primera escritura (`respaldar_`).

### Canciones

- **Encabezado**: la primera de las 10 primeras filas que tenga una celda "Canción" o "Título" (`hojaCanciones_`). En PRUEBA las filas 1–2 tienen el selector "Ver tonos de:" (B1) y una nota; los encabezados están en la **fila 3** (confirmado por el Dueño, 11-12-2026).
- **Columnas que lee el motor**: Canción/Título/Nombre · Intérprete/Artista/Autor · Tono original (o "Tono") · BPM · Link/Enlace (YouTube y Spotify en la misma celda, separados por espacio o renglón) · Estado · ID (opcional).
- **Columna "Abrir"** (H en PRUEBA): fórmula `=HYPERLINK("https://drive.google.com/file/d/<id>/view","Abrir")` al Word; la escribe `agregarFilaPlanilla_` en las canciones aprobadas desde la app.
- **Fórmulas**: al agregar una fila, se copian **las fórmulas de la fila de arriba** (`getFormulas` en `agregarFilaPlanilla_`). En la planilla de PRUEBA hay fórmulas en **E, F y G** (datos del Registro) y **H** ("Abrir") (confirmado por el Dueño, 11-12-2026). Las de la planilla de IBSI no se revisaron.
- **Columna Confianza**: se sacó el 05-12-2026; el BPM de la fila cuenta siempre.
- Desde el 05-12-2026 **la app alimenta la planilla** (solo iglesias de prueba): lo que guarda el Dueño o un Admin (intérprete, tono original, BPM, links) se escribe en la fila de esa canción o versión (`escribirEnPlanilla_`, `filaDe_`).
- Cómo se usa al leer (`conPlanilla_`): la fila va al Word que nombra (nombre completo sin `.docx`, o sin el tono para todos sus tonos). **Intérprete: manda la planilla.** Tono original y BPM completan lo que la app no tiene. Varias filas con el mismo nombre y distinto intérprete = varias versiones del mismo Word (`versiones`).
- Hay una copia "Canciones (respaldo 05-12)" en PRUEBA (SPEC §0).

### Registro

Columnas buscadas: Fecha · Canción (título, o id si el encabezado dice "id") · Tono (secuencia "G→Ab→A" si cambió) · Quién/Dirigió · Origen (`reunión <id>#<pid>#<canción>`, v336: la canción es la versión exacta; para las que salen de una reunión). Una fila por canción de cada reunión pasada, **una sola vez** (`registrarUso_`). La app lo recibe como `[{ f, id, t, q, o }]`.

### Personas

Columna A: un nombre por fila. Los nombres nuevos de "Dirige" y de quien dirige cada canción se agregan solos al guardar una reunión (`agregarPersonas_`).

### Reuniones (la crea el motor)

`REU_HEAD` en `motor/Store.js`, columnas en este orden:

| # | Columna | Contenido |
|---|---|---|
| 1 | `id` | `r` + base36 de la hora + 3 al azar |
| 2 | `nombre` | |
| 3 | `fecha` | AAAA-MM-DD (se escribe como texto plano para que Hojas no lo convierta) |
| 4 | `director` | |
| 5 | `clave (sal:hash)` | sal de 16 hex + `:` + SHA-256 de `sal:clave` |
| 6 | `canciones (JSON)` | ítems: canción, medley o nota (formato abajo) |
| 7 | `borrada` | fecha si se borró (borrado lógico) |
| 8 | `registrada` | "sí" si ya está en Registro |
| 9 | `actualizada` | fecha del último guardado |
| 10 | `historial admin (JSON)` | `[{ fecha, quien, que }]`, máx. 50 |
| 11 | `banda (JSON)` | `[{ n, c, e, i }]` (`e` = email, solo en el motor) |
| 12 | `playlist` | links de YouTube y/o Spotify separados por espacio |
| 13 | `banda registrada (JSON)` | `[{ n, c, i }]`: la banda tal como era al registrar (v286) |
| 14 | `ensayo (JSON)` | `{ f, h, av: [{ d, h, s } \| { hs, s }] }` (v307): día, hora y avisos (`d` días antes a las `h`, o `hs` horas antes; `s`: desde cuándo cuenta, en ms, solo en el motor) |

Las columnas 11 a 14 se agregan solas la primera vez que se guarda una reunión con un motor nuevo. **La planilla de IBSI también las va a necesitar** (PENDIENTES.md).

Ítems de `canciones` (comentarios de `Store.js` y SPEC §5):
- Canción: `{ pid, id, tono, quien, modulante?, desde?, ordenPropio?, dinFin?, arr: [Parte] }`.
- Medley: `{ pid, tipo: 'medley', nombre, tono, quien, canciones: [{ id, quien }], arr: [Parte] }`.
- Nota: `{ pid, nota }`; privada: `{ pid, nota, priv: true, de: email }`.
- Parte: `{ pid, src | nueva, cancion?, label, rep, tono?, mostrar?, lineas?, cambios?, editado?, din?, dinAntes? }`. `arr` vacío = versión base en su orden.

### Cuentas (la crea el motor)

`CUENTAS_HEAD`: `email` · `nombre` · `primera vez` · `última vez` · `canciones cargadas`. Se anota al iniciar sesión (como mucho una escritura cada 10 min por cuenta). Es **solo una lista**: los roles no salen de acá.

### Ajustes

Figura en SPEC §5 como pestaña de la planilla. El motor no la lee ni la escribe [SIN VERIFICAR qué contiene en la planilla real].

## 7.2 La carpeta `Datos/`

La crea el motor en la raíz de la iglesia (`datos_`). **No se edita a mano** salvo para arreglar algo puntual.

| Archivo | Quién lo escribe | Contenido |
|---|---|---|
| `cancionero.json` | Importar | `Song[]` de los Word: `{ id, titulo, interprete, tono, lineas, bpm, estado: 'oficial', fuente: '<nombre del Word>', tonos, modulante, … }` |
| `canciones/<id>.json` | Importar | Una canción por archivo (mismo formato) |
| `import-estado.json` | Importar | `{ archivos: { <idDrive>: { upd, v, nombre, id, enPlanilla, dudas, cambio, error? } }, canciones: { <id>: Song }, jsonIds }` |
| `import-parrafos.json` | Importar | Copia de los párrafos de cada Word `{ archivos: { <idDrive>: { upd, ps } } }` (versión `LECTOR_V`) |
| `import-log.json` | Importar | `{ fecha, conv, reescritas, ok: [{ archivo, id, enPlanilla }], fallidas, dudas }` |
| `correcciones.json` | `corregir` (admin) | Correcciones de la base por id; se reaplican en cada importación |
| `datos-canciones.json` | `editarDatos` y otros | `{ <id>: { interprete?, tonoOriginal?, bpm?, link?, spotify?, cambios: [{ campo, antes, despues, quien, fecha }], duenos?: { link: { e, n } } } }` |
| `novedades.json` | Aprobar, corregir, editar, importar | `[{ id, tipo: 'nueva'|'actualizada', f, d? }]` (d: cuándo entró al cancionero, v336) de los últimos 3 días |
| `cargas.json` | `publicar`, revisiones | `[{ id: 'n-…', estado, email, nombre, fecha, datos, original, texto, motivo?, song? }]`; estados `publicada`, `solo-letra`, `guardada`, `aprobada`, `rechazada`, `borrada` |
| `pedidos.json` | Borrar, Links, Planilla | Pedidos de borrar, de cambio de link (`tipo: 'link'`) y datos de Usuarios (`tipo: 'dato'`) |
| `sugerencias.json` | `editarCancion` (Usuario) | Cambios de letra y acordes sugeridos |
| `avisos.json` | Avisos | `[{ id, fecha, quien, que, cancion, titulo, campo, antes, despues, leido }]`, hasta 200 |
| `sesiones.json` | Sesiones | `[{ h: hash de la llave, email, nombre, creada, uso, disp }]` |
| `perfiles.json` | `guardarPerfil` | `{ <email>: { nombre, instrumentos, act } }` |
| `tonos.json` | `misTonos` (v326) | `{ <id opaco de la cuenta>: { "<reunión>\|<canción>": [medios tonos, hora del cambio, 1 si fue en un celular] } }`. Privado de cada cuenta |
| `push.json` | `push` | `{ <email>: [{ t: token FCM, d: fecha }] }`, hasta 6 por cuenta |
| `pushcola.json` | Avisos de reunión | `{ <rid>: { t, nombre, p: { <email>: [qué cambió] } } }` |
| `Respaldos/` | `respaldar_` | Copias de la planilla antes de la primera escritura |

Los nombres de campo detallados salen del código de cada archivo del motor; lo que no figura en un comentario (por ejemplo los campos exactos de un pedido) se ve leyendo la función que lo arma (`pedirBorrar_`, `pedirCambioLink_`, `datoARevisar_`).

## 7.3 Lo que se guarda en el teléfono

`localStorage` (con `prueba:` adelante en la copia de prueba):

| Clave | Contenido | Dónde |
|---|---|---|
| `cancionero:prefs` | Preferencias: cifrado (`not`), A−/A+ (`adj`, `sadj`), modo por canción (`modos`), claro/oscuro (`tema`), tema (`estilo`), nombre, ver notas, pantalla encendida | `app.js` (`savePrefs`) e `index.html` |
| `cancionero:api:<iglesia>:<pieza>` | Copia de `info`, `canciones`, `historial`, `reuniones`, `personas`; `at` = última actualización | `apidatasource.js` |
| `cancionero:v1:…` | Todo el modo demo | `datasource.js` |
| `cancionero.admin` | Sesión: llave del motor, email, nombre, rol | `app.js` (`ADM_KEY`) |
| `cancionero.cta` | Datos de la cuenta (perfil, revisiones, avisos, sesiones) para mostrar Ajustes al instante | `CTA_K` |
| `cancionero.cuentas`, `cancionero.mias`, `cancionero.v:<qué>:<email>` | Lista de cuentas, mis cargas, y lo último que mostró cada pantalla de la cuenta (revisiones, links…), para dibujarla al instante; se borran al cerrar sesión | `app.js` (`alInstante`) |
| `cancionero.carga` | Borrador de Cargar canción | `CARGA_KEY` |
| `cancionero.datosLocales` | Datos que guardé, hasta que el motor los devuelva | `DATOS_KEY` |
| `cancionero.push` | Token FCM de este celular | `PUSH_K` |
| `cancionero.vistos`, `cancionero.faltanX` | Novedades vistas; avisos de "canción quitada" cerrados | `app.js` |
| `cancionero-autor`, `cancionero-mis-datos` | Marca del dispositivo para datos sin cuenta | `app.js` |
| `cancionero-autovel` | Velocidad del desplazamiento por canción | `app.js` |
| `cancionero-libretam` | Tamaño de letra en Pantalla libre, por canción y por vista (v342) | `TAM_K` |
| `cancionero-diagrama` | Instrumento del diagrama por reunión | `DIAG_K` |

`sessionStorage`: `cancionero:ruta`, `cancionero:desdeInicio`, `cancionero:desdeRev` (navegación). Las cachés del service worker: `shell-<VERSION>`, `data-v1`, `fonts-v1`.

## 7.4 Cómo se relacionan

```
Word (Letra y Acordes) ──Importar──► Datos/cancionero.json + canciones/<id>.json
                                         │ id estable por archivo (import-estado.json)
planilla Canciones ──(al leer, 10 min)──►│
datos-canciones.json ──(al leer)────────►├──► a=canciones / a=todo ──► app
correcciones.json ──(al importar)───────►│
cargas.json (publicadas sin revisar) ───►┘
novedades.json ──► campo "nov" de cada canción

Reuniones (pestaña) ── ítems con id de canción y pid ──► a=reuniones (partes al día con la canción)
       └─ al pasar la fecha ──► Registro (una fila por canción) ──► historial, tono habitual, tono sugerido
Personas ◄── nombres de "Dirige"
IGLESIAS (propiedad) ── duenio/admins ──► rol de cada cuenta
```

- El **id de una canción** es el del Word: se conserva mientras se edite el **mismo** archivo. Subir otro archivo en su lugar, aunque tenga el mismo nombre, es otra canción y la vieja desaparece de las reuniones (PENDIENTES.md, "Reglas").
- Las canciones cargadas desde la app tienen id `n-…`; al aprobarlas, el Word nuevo conserva ese id.

---

# 8. Funcionalidades, una por una

[← Índice](#índice) · [Siguiente: Despliegue →](#9-despliegue-sin-claude)

Cada funcionalidad con su regla (y la decisión de SPEC §0 que la explica) y dónde está el código. Las funciones de `js/app.js` están en el índice del [capítulo 4.16](#416-índice-de-jsappjs-por-sección); las del motor en el [5.12](#512-índice-de-funciones-del-motor).

## Canciones y versiones

- **Regla cerrada** (SPEC §0, 28-11): mismo título = misma canción; sus Word son la misma canción en otro tono. Versiones distintas solo por **otro intérprete** o una **variante con nombre** ("(Simple)", "(New)", "(Con subida)", "(Himno)"). Cada versión va en su propia fila (v75), por intérprete. Dentro de una versión se muestra un Word por la regla del tono; `CONSERVA` manda por encima. Ver también la memoria "distinto paréntesis = versión distinta".
- Código: `armarGrupos`, `varianteDe`, `repDe`, `porInterprete`, `versiones`, `nombreVersion` (`app.js`); `CONSERVA`, `OCULTAS`, `TITULOS` (`grupos.js`). Versiones que vienen de la planilla: `conPlanilla_` → `versiones` (motor).
- Datos compartidos en el grupo (v140): un dato que le falta a un Word se toma de otro del mismo grupo.
- **Datos de la canción** (intérprete, tono original, BPM, YouTube, Spotify): `fichaDatos`, `botonDato`, `editarDato` (app) → `editarDatos_` (motor). Vacío lo completa cualquiera; con valor, Dueño/Admin. Nombre ✎ (Dueño/Admin): `renombrar` → `renombrarCancion_`.

## Carga de canciones

Pantalla `#/canciones/cargar`, función `cargar()` (sección "Cargar canción: armador por partes"). Necesita sesión (cualquier rol). No hay carga en demo.

- **Pegar todo** (por defecto): se pega la canción entera; primero `limpiarSitio` (`js/limpiar.js`) saca lo que no es de la canción en copias de La Cuerda, Cifra Club y Ultimate Guitar (encabezado, pie, publicidad, tablaturas, diagramas, Tono/Capo, firma) y avisa "Saqué N renglones (ver)"; con **capo**, los acordes pasan al tono que suena. Después `partirCancion` (`js/pegar.js`) arma las partes con las reglas del conversor; cada título cambia solo por su equivalencia (`equivalente`, v330: Verso → Estrofa, Estribillo → Coro, romanos a números comunes…), sin renumerar ni dejar dos partes distintas con el mismo título (`queChocan`, v331); lo de antes del primer título queda sin título, y "(xN)" va al campo de veces; dos partes son la misma solo si coinciden título, letra **y** acordes.
- **Armar por partes**: botones + Intro, + Estrofa, + PreCoro, + Coro, + Puente, + Interludio, + Final, + Otro…, "Repetir parte", arrastrar (⋮⋮), veces 1–99, vista previa en vivo Músico/Cantante. Funciones `cargaNueva`, `armarCancion`, `nombresPartes`, `idParte`, `TIPOS_PARTE`.
- **Tono sugerido**: `sugerirTono` (`music.js`, mismo puntaje que `puntaje_` del motor; 87 % de aciertos medido en PRUEBA) y aviso al publicar si no coincide (`mismoTonoOrelativo`, `tonoSugerido`, `transponerTexto`).
- **Limpiador al pegar**: `limpiarPegado` (`texto.js`) saca caracteres invisibles; `juntarAcordes` une renglones seguidos de solo acordes con " | ".
- **Borrador** en el teléfono (`cancionero.carga`, `leerCarga`, `guardarCarga`); "Empezar de nuevo", "Cancelar".
- **Publicar**: `textoCanonico` arma el texto con formato de Word → `publicar` → `publicarCarga_` (`Cargas.js`) lo convierte con `convertirParrafos_`. Resultado: con acordes → publicada; solo letra → publicada "sin acordes todavía"; sin letra → guardada para revisión. Se ve al instante con "Nueva · sin revisar". Dueño/Admin: queda aprobada en el mismo paso (v343).

## Revisiones

`#/ajustes/revisiones`, función `revisiones()` (Dueño/Admin), numerito `contarRevisiones`/`pintarNumerito`. Muestra: cargas sin revisar (Ver, **Corregir** → `cargar()` con lo cargado y "Guardar y aprobar", **Aprobar**, **Rechazar** con motivo), pedidos de borrar, datos cargados por Usuarios (`resolverPedidoDato_`), pedidos de cambio de link y cambios sugeridos (`difSugerencia` muestra qué renglones cambian; `resolverSugerencia_`). **Aprobar crea el Word** en "Letra y Acordes" con el formato de los Word actuales (`wordDeCarga_`, `docxDe_`: Times New Roman, título centrado 16 pt, acordes naranja FF7700 en negrita, modulación "(Sube a X)") y agrega la fila a la planilla (`agregarFilaPlanilla_`). Quien cargó ve el resultado en Ajustes → "Mis canciones cargadas" (`misCargasUI`).

## Editar = cargar, y guardar en el mismo Word

- El ✎ de la canción abre **el mismo editor de la carga** con la canción reconocida (v167): `editarConCarga`, `guardarEdicion`, `puedeEditarWord`, `lineasConCambios`.
- Guardar: **Dueño** → al Word; **Admin** → al Word y aviso al Dueño; **Usuario** → "Sugerir cambio" con comentario (va a Revisiones). Motor: `editarCancion_` → `guardarEnWord_`.
- `guardarEnWord_` arma el texto con las medidas de Times New Roman (`textoWordDeLineas_`), así cada acorde vuelve a caer en su sílaba, y sube **una versión nueva del mismo archivo** con Drive API v3 (v204): mismo id, mismo "Abrir", historial de versiones de Drive.
- Antes de guardar, `cambiosAlGuardar` avisa si algún renglón no se puede guardar tal cual (3 canciones en PRUEBA).
- Ocupado: la app reintenta 2 veces (v203).

## Reuniones

Pantallas `sesList`, `newSes`, `openSes`, `openSesSong`, `editSes`, `parts`, `historial`. Crear con nombre, fecha, director y clave (`createReunion` → `crearReunion`; el botón se desactiva mientras crea para no duplicar, v90).

- **Editar en apartados** (v294): `editSes` es el índice (como Ajustes: Datos, Canciones, Banda, Playlist, con `resumenEd` por fila) y `editarSec` abre cada uno. **Se guarda en dos niveles** (v305): se trabaja sobre copias en `ED` (`base`, `r` y la del apartado abierto, `sec.r`); el Guardar del apartado (`activarPieEd`) la pasa a `ED.r` y el del índice (`guardarEd`) manda un solo pedido con lo que cambió (`difEd`). El atrás con cambios lo frenan `go` y `popstate` (`frenaEd`, `retenerEd`).
- **Orden y partes**: `edCanciones` y `parts` (arrastrar con `arrastrar`/`deslizar`, ▲▼, ✕, duplicar ⧉). Se guarda con el Guardar del índice.
- **Tonos**: tono de inicio por ítem; Modulante y tono por parte (`tonosDelItem`). En la reunión, el recuadro "X · Reunión" / "Y · ↺ Volver a X".
- **Tono sugerido por persona** (v124-v125): al agregar una canción, el tono de la última vez que quien dirige la hizo ("Última vez en G (23-08-2026)"): `tonoPersona`, `txtPersona`, `historyOf`.
- **Como la última vez** y **Variantes**: `hojaComoUltima`, `ultimaVezItem`, `ultimaVezParte`, `hojaVariante` (`elegirVariante_`).
- **Acordes del ensayo** (sin clave, solo esa reunión): `hojaAcordes`, `hojaParteW` → `editarAcordes_`.
- **Dinámicas** (en el título de una parte, renglones antes o al final): `dinH`, `dlH`, campos `din`, `dinAntes`, `dinFin`. Se ven siempre y se imprimen.
- **Notas públicas** (renglones 📝 entre canciones, `{ pid, nota }`): se agregan, mueven y quitan en Editar; ojito 👁 para ocultarlas (`P.verNotas`); `notaPlegada`, `tituloNota`, `esNota`. No se imprimen (v190).
- **Notas "Solo para mí"** (v209, motor @104): `{ pid, nota, priv: true, de: email }`. Hace falta haber entrado con la cuenta (con la clave sola no se puede elegir). Solo su autor la ve, en cualquier dispositivo: la app las pide con `a=misNotas` (`pedirNotas`, `ponerNotasMias`, `privDe`) y las muestra con candado (`CANDADO`). La lista pública y la caché no las llevan (`conPrivadas_`); al guardar, una privada ajena no cambia ni se pierde (`notasPrivadas_`). No avisan ni se imprimen. Test: `pruebas/notas.test.cjs`.
- **Banda** (v182, v207): `bandaEd`, `bandaVista`, `BANDA_OPC` → `bandaOpciones` y `limpiarBanda_` (`Banda.js`). Cuentas con id opaco (sin emails) o nombres sueltos; instrumentos del perfil para elegir (ninguno marcado; con uno solo, directo).
- **Playlist** (v189): apartado de Editar (YouTube video o playlist; Spotify canción, álbum o playlist) y botón "▶ Playlist": `playlistEd`, `botonPlaylist`, `linksPlaylist` → `limpiarPlaylist_`.
- **"orden modificado"** (v206): cada canción guarda `ordenPropio` cuando se cambia la estructura a propósito en "Orden de las partes"; "Volver al orden original" lo quita. Sin `ordenPropio`, la reunión sigue al Word de hoy (`arrAlDia_` en `Tonos.js`; `ordenCambiado`, `mismaEstructura` en `songs.js`).
- **Canción borrada o rechazada** en una reunión: se quita y aparece un aviso cerrable (`avisoFaltan`, `cancionero.faltanX`).
- **Admin sobre reuniones**: editar sin clave; en Editar → Datos, "Clave nueva", reasignar director e historial del admin (`adminReunion`).
- **Borrar**: con la clave o (sin clave) solo el Dueño.
- **Registro**: al pasar la fecha (disparador diario o primera lectura).

## Historial de tonos y tono sugerido

- `historyOf`, `summary` (`songs.js`) y `historial()` (pantalla de reuniones pasadas). Tono habitual = el más usado en el Registro (`tonoHabitual`). Los Word ocultos con el mismo título suman sus usos.
- Tono sugerido al cargar: ver "Carga". Tono sugerido al armar reunión: ver "Reuniones".

## Búsqueda, ▶ Escuchar, importar

- **Búsqueda** (`search` en `songs.js`, `buscar`/`songList` en `app.js`): arriba las que coinciden por nombre o director, abajo las que coinciden solo por letra, con una línea divisoria (v153-v154).
- **▶ Escuchar** (`botonLinks`, `escuchar`, `linksDe`): con un solo link abre directo; con YouTube y Spotify, la hoja "¿Dónde la escuchás?". Sin links no hay botón (v191). Links con dueño y "Pedir cambio" (`pedirCambioLink`, `esMioLink`, `puedeLink`; motor `Links.js`).
- **Importar** (Ajustes, Dueño/Admin): `importarEnFondo` corre en segundo plano con aviso de progreso, repite tandas de ~4,5 min hasta completar y reintenta si está ocupado. Motor `importarCanciones_`.

## Sesión, perfil, usuarios y sesiones abiertas

- **Iniciar sesión**: sin sesión, la fila Mi perfil de Ajustes abre Google directo (`perfilGoogle`, v305); en Cargar canción y al abrir una invitación, botón propio "Iniciar sesión" (`botonGoogle`, `loadGsi`, `GLOG_HTML`) → token de Google → `canjearGoogle` → `a=entrar` → **llave** de 60 días guardada en `cancionero.admin`. `migrarSesion` pasa a llave las sesiones viejas (transición hasta el 24-12-2026). `revisarSesion`, `cerrarSesionMia`, evento `sesion-cerrada`.
- **Rol**: `pedirRol`, `ROLES`, `esAdmin`; un pedido `a=cuenta` trae rol, perfil, revisiones, avisos y sesiones (`datosCuenta`, `guardarCta`).
- **Perfil** (Ajustes → Mi perfil): nombre e instrumentos (`perfilUI` → `guardarPerfil_`). Lista de instrumentos: `INSTRUMENTOS_` (Voz, Piano, Teclado, Guitarra acústica, Guitarra eléctrica, Bajo, Batería, Saxo, Trompeta, Otro).
- **Usuarios** (`#/ajustes/usuarios`, Dueño y Admin): `usuarios` → `cuentas`; el Dueño además marca Administrador (`nombrarAdmin`) y oculta. Detalle (`usuario`, v295) → `cuentaDetalle`; solo el Dueño edita el nombre y los instrumentos ("Editar perfil", `editarPerfil`, v332: gana el último guardado y `piso` avisa si reemplazó otro cambio) o elimina la cuenta (`eliminarCuenta`: respaldo, la persona queda en las bandas sin cuenta; no la propia, ni la del Dueño, ni la de un Admin sin destildarlo antes). La persona tiene que haber iniciado sesión una vez.
- **Sesiones abiertas** (solo Dueño): `sesionesDuenio` → `sesiones`, `cerrarSesion`; la de este dispositivo marcada.
- **Instalar la app**: `seccionInstalar`, `activarInstalar`, `comoApp`.

## Notificaciones y su agrupado; avisos al Dueño

- **Notificaciones** (fase 5): lado de la app en el [capítulo 4.13](#413-notificaciones-lado-de-la-app). Motor `Push.js`: al guardar una reunión, `avisarReunion_` → `planAvisos_`. "Te agregaron a la banda." sale enseguida; los demás cambios (canciones, tonos, fecha, banda) se juntan en `pushcola.json` por reunión y persona, y cuando la reunión lleva **3 minutos sin cambios** (`ESPERA_MIN_`) sale **un aviso por persona** con todo ("Cambiaron los tonos y la fecha."), enviado por `avisosPendientes` → `enviarPush_`. Nunca a quien hizo el cambio (la sesión de quien edita con clave viaja como `yo`). Solo a la banda con cuenta. Los tokens muertos se borran. Las notas privadas no avisan. Tests: `pruebas/push.test.cjs`.
- **Ensayo y sus avisos** (v307): Editar → Datos (`ensayoEd`, `hojaHora`, `hojaAviso` en `js/app.js`; las ruedas son `rueda` y `ruedasHora`, v308; minutos de 1 en 1, v309); renglón en la reunión (`ensayoHTML`). Motor: `limpiarEnsayo_` valida y guarda; `avisosEnsayo` (cada 5 min) manda cada aviso a su hora, una vez, a la banda y a quien dirige. Hasta 5 avisos (`ENSAYO_AVISOS_`); atrasado más de una hora no sale (`ENSAYO_TARDE_`); sin celular no se guarda para después.
- **Avisos al Dueño** (`Avisos.js`, pantalla `avisosDuenio`): un Administrador cambió un dato con valor, borró una canción, guardó en el Word, renombró o cargó desde un borrador; o falló escribir en la planilla. "Marcar como leídos". Lo de un Administrador les llega además al celular al Dueño y a los demás Administradores (`avisarCambioAdmin_`, tipo `adm`, v333), y `sw.js` lo junta (`juntarAdm`): "Ana cargó 2 canciones". Lo pendiente de Revisiones va aparte (`avisarRevision_`, tipo `rev`, `juntarRev`), al Dueño y a los Administradores.
- **Novedades del Inicio** (`novedades`, `cuandoNov`): canciones nuevas o actualizadas de los últimos 3 días, iguales para todos.

---

# 9. Despliegue sin Claude

[← Índice](#índice) · [Siguiente: Cuentas y consolas →](#10-cuentas-y-consolas)

Todo se puede hacer con **git**, **Node.js** (para `npx` y los tests) y **clasp** (para el motor). No hay `package.json` ni build.

## 9.1 Clonar

```powershell
git clone https://github.com/Alabanza-IBSI/cancionero.git
```

```powershell
cd cancionero
```

```powershell
git checkout desarrollo
```

## 9.2 Ramas

| Rama | Para qué | Publicada en |
|---|---|---|
| `desarrollo` | **PRUEBA**: todo el trabajo diario. | GitHub Pages: https://alabanza-ibsi.github.io/cancionero/ |
| `main` | Estable de IBSI. **No se toca** sin pedido del Dueño. Es la rama por defecto del repo (`origin/HEAD`). | — (ver capítulo 12) |
| `prueba-cargar`, `prueba-guia` | Ramas de prueba ya pasadas enteras a `desarrollo` (PENDIENTES.md). `prueba-guia` está publicada en el repo aparte `cancionero-prueba`. | — |
| `prototipos-diseno` | Prototipos de diseño en pausa. **No borrar** (el Dueño los quiere retomar). | — |


## 9.3 Cómo publica GitHub Pages

GitHub Pages sirve **la rama `desarrollo`** del repo `Alabanza-IBSI/cancionero` (SPEC §0, 30-11-2026) [SIN VERIFICAR la pantalla de Settings → Pages: no se ve desde el repo]. Cada `git push` a `desarrollo` publica en uno o dos minutos. El archivo `.nojekyll` evita el procesado con Jekyll. GitHub Pages cachea unos 10 minutos; por eso `sw.js` pide los `.json` con `cache: 'no-cache'` y los archivos de la versión nueva con `cache: 'reload'`.

**Antes de cada push que cambie la app, subí `VERSION` en `sw.js`** (formato `vNNN-AAAA-MM-DD`). Sin eso, los celulares no se enteran de la versión nueva. Regla de SPEC §0 (05-12-2026) y de la memoria del proyecto.

## 9.4 clasp (el motor)

### Instalar y entrar

```powershell
npm install -g @google/clasp
```

```powershell
clasp login
```

`clasp login` abre el navegador: entrar con la **cuenta dueña del motor** (la que figura en `motor/README.md`). Guarda las credenciales en `.clasprc.json` en tu usuario: **es secreto**, nunca al repo. En esta compu está clasp 3.4.1. Hace falta tener la **Apps Script API** activada para tu usuario en https://script.google.com/home/usersettings [SIN VERIFICAR que esa sea hoy la ruta exacta].

### Conseguir `motor/.clasp.json`

Está en `.gitignore`. Para crearlo (el `scriptId` está en `motor/README.md`):

```powershell
clasp clone <scriptId> --rootDir motor
```

Ojo: `clone` baja los archivos del proyecto a `motor/`, pisando los locales con la versión que está en Google. Si ya tenés el repo al día, hacelo en una carpeta aparte y copiá solo el `.clasp.json` (con `"rootDir": ""`, como el que hay hoy en `motor/`).

### Subir y desplegar PRUEBA

```powershell
cd motor
```

```powershell
clasp push
```

```powershell
clasp create-deployment -i <ID del despliegue "prueba"> -d "prueba"
```

- `clasp push` sube los archivos de `motor/` al proyecto (reemplaza lo que hay en Google).
- `create-deployment -i` (alias `clasp deploy -i`, o `clasp update-deployment <id>`) crea una **versión nueva** y la pone en ese despliegue: **la URL no cambia**. El ID de "prueba" es el que está en la URL `CONFIG.motor.prueba` de `js/config.js` (entre `/s/` y `/exec`) y en `motor/README.md`.
- La salida dice el número de versión, por ejemplo `@105`.

### Actualizar `versionMotor`

Después de desplegar, en `js/config.js`:

```js
versionMotor: { prueba: '@105', estable: '' },
```

Se ve en Ajustes ("v210 · motor @105"). Es solo informativo (no se puede leer del motor). Como es un cambio de la app, **subí también `VERSION` en `sw.js`** y hacé push.

### Desplegar estable (al cerrar una versión)

Del `motor/README.md`:

```powershell
clasp create-version "v1.1"
```

```powershell
clasp list-versions
```

```powershell
clasp create-deployment -i <ID del despliegue "estable"> -V <número de versión> -d "estable v1.1"
```

Para volver atrás: repetir el último con el número de versión anterior. **Antes de desplegar estable, ver el capítulo 12** (`SOLO_PRUEBA` tiene que estar en `false` en ese despliegue, y nunca en el de prueba).

## 9.5 Qué versión lleva cada cosa

| Qué | Dónde | Cuándo se sube | Al 25-12-2026 |
|---|---|---|---|
| Versión de la app | `VERSION` en `sw.js` | **Cada** publicación que cambia la app (aunque sea CSS o texto) | `v312-2026-12-25` |
| Versión del motor | Número de versión del despliegue de Apps Script (`@N`) | Cada `clasp create-deployment`; anotarlo en `versionMotor` de `js/config.js` | prueba `@199`, estable `@2` |
| Versión del conversor | `CONV_V` en `motor/Importar.js` | Cada cambio en `Convertir.js` o `Tonos.js`; después, reimportar | `20` |
| Lector de Word | `LECTOR_V` en `motor/Importar.js` | Si cambia `leerDocx_` | `1` |
| Caché del motor | `CACHE_V_` en `motor/Store.js` | Si cambia el formato de lo que se guarda en caché (reinstala `calentarCache`) | `v7` |

La app nueva puede necesitar un motor nuevo: SPEC §0 dice, en cada versión, qué `@N` la acompaña. Con un motor viejo, las lecturas siguen andando (de a una) pero Mi perfil y Sesiones abiertas no cargan.

## 9.6 Probar en local

`.claude/launch.json` define el servidor de prueba: `npx --yes serve -l 5173 .` en la raíz del repo.

```powershell
npx --yes serve -l 5173 .
```

- **http://localhost:5173/?demo=1** → modo demo: datos simulados, sin Google, clave de las reuniones 1234.
- **http://localhost:5173/** → usa el motor de PRUEBA y la iglesia de `CONFIG.iglesia` (datos reales de PRUEBA: cuidado al guardar). El ingreso con Google desde `localhost` necesita ese origen autorizado en el ID de cliente OAuth [SIN VERIFICAR si está agregado].
- El service worker también corre en `localhost`: si no ves un cambio, recargá con la caché vacía o desregistrá el SW desde las herramientas del navegador (Aplicación → Service workers).
- Tests: `node pruebas/<archivo>` (capítulo 11).

## 9.7 Probar en el celular

- Abrir https://alabanza-ibsi.github.io/cancionero/ después del push (esperá a que GitHub Pages publique). La app instalada se actualiza sola al abrirla o al volver a ella: aparece la versión nueva en Ajustes.
- Para probar algo local en el celular en la misma red Wi-Fi: `serve` muestra la dirección de red (`http://192.168.x.x:5173`). En `http` que no es `localhost` no hay service worker ni notificaciones, y el demo usa un hash simple para la clave (`datasource.js`, "contexto no seguro").
- Medidas habituales de revisión: 375 y 412 px de ancho, claro y oscuro, en los tres temas (PENDIENTES.md).

---

# 10. Cuentas y consolas

[← Índice](#índice) · [Siguiente: Tests →](#11-tests)

Qué hay configurado en cada servicio y cómo rehacerlo desde cero. Lo que se describe de pantallas de Google está marcado [SIN VERIFICAR] cuando no se puede comprobar desde el repo. **Ningún valor secreto está en este manual**; los públicos se citan aclarando que lo son.

## 10.1 GitHub

- Organización **Alabanza-IBSI**, repo `Alabanza-IBSI/cancionero`. Repo aparte `Alabanza-IBSI/cancionero-prueba` (copia siempre demo, con prototipos en `prototipos/`; no borrar).
- **Pages**: desde la rama `desarrollo`, URL https://alabanza-ibsi.github.io/cancionero/ [SIN VERIFICAR la configuración en Settings → Pages].
- El repo viejo (en una cuenta personal) redirige; su Pages no (SPEC §0, 30-11).
- Para trabajar: permiso de escritura en el repo. Push directo a `desarrollo` (no hay CI ni PR obligatorios en el repo: no hay carpeta `.github/`).

## 10.2 Google Cloud

Proyecto del ID de cliente OAuth y de Firebase: `cancionero-516004` (público: aparece en `js/config.js`).

### ID de cliente OAuth (ingreso con Google)

- **Público**: `926061150112-trehviof2ot7cs8bfbn2blnbck934cl5.apps.googleusercontent.com` (en `js/config.js` → `googleClientId` y `motor/Config.js` → `GOOGLE_CLIENT_ID_`).
- **Orígenes de JavaScript autorizados**: tiene que estar `https://alabanza-ibsi.github.io` (SPEC §0, v91: lo agregó el Dueño). Para probar en local, `http://localhost:5173` [SIN VERIFICAR si está].
- **Pantalla de consentimiento**: la app está **publicada en Producción desde el 10-12-2026** (PENDIENTES.md), con política de privacidad en `privacidad.html` (https://alabanza-ibsi.github.io/cancionero/privacidad.html).
- **Rehacer desde cero** [SIN VERIFICAR los nombres exactos de los menús]: Google Cloud Console → APIs y servicios → Pantalla de consentimiento de OAuth (tipo externo, nombre "Cancionero", link de privacidad) → Credenciales → Crear credenciales → ID de cliente OAuth → Aplicación web → agregar los orígenes. Copiar el ID nuevo en `js/config.js` (`googleClientId`) y en el motor (`GOOGLE_CLIENT_ID_` o, sin desplegar, `configurarClientId('<id>')` desde el editor). Publicar la app en Producción.

### Drive API

Hace falta **habilitada** en el proyecto de Google Cloud asociado al script para el servicio avanzado Drive v3 (guardar en el mismo Word, v204) El script está asociado al proyecto **"Predeterminada"** de Apps Script, **no** a `cancionero-516004`; la Drive API se habilitó ahí al declarar el servicio avanzado en `appsscript.json` (confirmado por el Dueño, 11-12-2026). El proyecto `cancionero-516004` es el del ID de cliente OAuth y de Firebase.

## 10.3 Firebase (Cloud Messaging)

- Proyecto Firebase **`cancionero-516004`**. Configuración web **pública** en `js/config.js` → `firebase` (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId) y la **clave pública web (VAPID)** en `vapid`. Son públicas por diseño: la clave privada está solo en el motor.
- El motor usa `FCM_PROYECTO_ = 'cancionero-516004'` (`motor/Push.js`) y la API HTTP v1 (`fcm.googleapis.com/v1/projects/…/messages:send`).
- **Cuenta de servicio**: el motor firma un JWT con la clave privada de una cuenta de servicio (scope `firebase.messaging`) y lo canjea en `oauth2.googleapis.com/token` (`tokenFcm_`). La clave vive en la propiedad **`FCM_SA`** del script.
- **Rehacer o rotar la clave**: Firebase Console → Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada (baja un JSON) (confirmado por el Dueño, 11-12-2026); así se generó `FCM_SA`. En Apps Script → Configuración del proyecto → Propiedades del script → `FCM_SA` = el contenido **entero** del JSON. Borrar el JSON descargado. Para invalidar la vieja, borrarla desde Google Cloud → IAM → Cuentas de servicio → Claves.
- **Rehacer la clave web (VAPID)**: Firebase Console → Configuración del proyecto → Cloud Messaging → Certificados push web → generar par; copiar la **pública** en `CONFIG.vapid`. Los tokens viejos dejan de servir: cada celular vuelve a activar los avisos.
- Qué no está comprobado: que FCM entregue en iPhone (PENDIENTES.md; plan B: Cloudflare Worker).

## 10.4 Apps Script

- Proyecto **"Cancionero Motor"** en la cuenta dueña (`motor/README.md`). El `scriptId` está en `motor/README.md` (no da acceso por sí solo: hace falta ser editor del proyecto).
- **Despliegues**: dos Web Apps, "prueba" y "estable". Sus URL (`…/macros/s/<id>/exec`) están en `js/config.js`: son **públicas por diseño** (cualquiera puede llamar al motor; los permisos los decide el motor). Ejecutar como: el usuario que despliega; acceso: cualquiera (`appsscript.json`).
- **Propiedades del script**: `IGLESIAS` (registro maestro), `FCM_SA` (secreto), `GOOGLE_CLIENT_ID` (opcional). Ver capítulo 5.8.
- **Servicios**: Drive API v3 (servicio avanzado, declarado en `appsscript.json`; aparece en el editor bajo "Servicios").
- **Permisos (scopes)**: Drive, Hojas, conexiones externas, disparadores, email del usuario (`oauthScopes` de `appsscript.json`). La primera vez que se corre una función, Google pide autorizarlos con la cuenta dueña.
- **Activadores**: `anotarReunionesPasadas` (diario 3–4 h, creado con `activarRegistroDiario`) , `avisosPendientes`, `calentarCache` y `avisosEnsayo` (los crea el motor).
- **Ejecuciones**: menú "Ejecuciones" del editor: cada pedido y cada activador, con sus `console.log`/`console.error` y los errores internos (`exceptionLogging: STACKDRIVER`). Es el primer lugar para diagnosticar (capítulo 13).

### Rehacer el motor desde cero

1. Crear un proyecto de Apps Script con la cuenta dueña; `clasp clone`/`clasp create-script` con `--rootDir motor`; `clasp push`.
2. Correr `crearIglesiaPrueba` (autorizar permisos). El registro de la ejecución muestra el **id de la iglesia de prueba**.
3. Correr `importarPrueba` (o importar desde la app) y `activarRegistroDiario`.
4. `nombrarDuenio('<rootId>', '<email>')` para fijar el Dueño.
5. Cargar `FCM_SA` (10.3).
6. `clasp create-deployment -d "prueba"` (sin `-i` crea un despliegue nuevo con URL nueva): poner la URL en `CONFIG.motor.prueba` y el id de la iglesia en `CONFIG.iglesia`; subir `VERSION` y push.
7. Compartir la carpeta de cada iglesia con la cuenta dueña **como editor**.

## 10.5 Drive

- Carpeta "Cancionero PRUEBA" en Mi unidad de la cuenta dueña (raíz de la iglesia de prueba, id público en `CONFIG.iglesia`), con la planilla "Cancionero PRUEBA (copia de IBSI)" y `Datos/`.
- La carpeta "Letra y Acordes" que usa PRUEBA es **la real de IBSI**: PRUEBA crea Word ahí al aprobar y los manda a la papelera al borrar (autorizado por el Dueño el 01-12-2026).
- IBSI: `IBSI.rootId` y `IBSI.planillaId` en `motor/Config.js` (ids, no dan acceso sin permiso).

---

# 11. Tests

[← Índice](#índice) · [Siguiente: Pasar a estable →](#12-pasar-a-estable-con-ibsi)

Los tests son scripts de Node sin dependencias (no hay `npm install`). Cada uno se puede correr solo desde la raíz del repo:

```powershell
node pruebas/conversor.test.mjs
```

Para correr todos:

```powershell
node pruebas/correr.mjs
```

Corre en paralelo (6 a la vez; `A=<n>` lo cambia), cada prueba con su Chrome, su puerto y su carpeta temporal. Corta a los 5 minutos y guarda por dónde iba: repetir el mismo comando hasta que diga `FIN`. Con nombres (`node pruebas/correr.mjs ensayo calendario`) corre solo esas; `--nueva` empieza de cero.

Cada uno imprime las fallas y una última línea con el total. Los del motor (`.cjs`) cargan los archivos de `motor/` con `vm` y reemplazan los servicios de Google (CacheService, DriveApp, la planilla…) por objetos falsos en memoria: **no tocan nada real**.

## Los primeros, al 11-12-2026 (v210)

Al 25-12-2026 (v312) son 84. Cada archivo de `pruebas/` dice en su comentario de arriba qué cubre; esta tabla quedó con los de la v210.

| Archivo | Qué cubre | Resultado |
|---|---|---|
| `acordes.test.mjs` | `js/acordes.js`: cada acorde de los Word (inventario de `referencia/acordes-inventario.md` §7) se lee y da su dibujo de piano, guitarra y bajo, o al menos sus notas | 39 ok |
| `banda.test.cjs` | `motor/Banda.js`: validar la banda, ids opacos de cuenta, perfil, sin emails hacia la app, quién está y qué toca | 23 ok |
| `conversor.test.mjs` | `motor/Convertir.js`: reglas cerradas (paréntesis, acordes reconocidos, títulos, tono del primer renglón) y que `js/pegar.js`/`js/texto.js` coincidan con el motor; usa `canciones-prueba.json` | 94 ok |
| `limpiar.test.mjs` | `js/limpiar.js` + `partirCancion`: copias reales (`referencia/ejemplos-cargar/`) e inventadas (`pruebas/ejemplos-inventados/`) | 69 ok |
| `links.test.cjs` | `motor/Links.js`: links con dueño, pedidos de cambio | 26 ok |
| `notas.test.cjs` | Notas "Solo para mí" (`motor/Store.js`): guardar y leer, que otra cuenta no la vea, que no se pierda, que la clave sola no pueda elegirla | 17 ok |
| `persistencia.test.cjs` | Lo guardado en un pedido se lee en otro: banda en Reuniones, caché sin copias viejas, `fresco`, avisos | 31 ok |
| `planilla.test.cjs` | `motor/Planilla.js` con una planilla falsa: escribir en la fila, agregar fila con fórmulas, datos a revisión | 34 ok |
| `push.test.cjs` | `motor/Push.js`: a quién, texto, agrupado de 3 min, tokens | 18 ok |
| `sesiones.test.cjs` | `motor/Sesiones.js` y `tokenInfo_`: crear, usar, renovar, vencer (60 días y tope de 1 año), cerrar, el Dueño cerrando otra, transición del token de Google | 61 ok |
| `tonos.test.mjs` | `tonosDelItem` (`js/music.js`): casos de SPEC §7 y `sugerirTono`. Con un `cancionero.json` como argumento (`node pruebas/tonos.test.mjs cancionero.json`) compara además con `tonosTocados_` del motor en todas las modulantes | 99 ok |

Ojo: `links.test.cjs` imprime las fallas pero no termina con código de error (no llama a `process.exit`); los demás sí, así que sirven en un script que corte al primer error.

Archivos de datos: `canciones-prueba.json` (canciones reales de PRUEBA) y `ejemplos-inventados/*.txt`.

Desde la v210 se sumaron pruebas de la interfaz con Chrome sin ventana (a 375 y 412 px, con el motor simulado). Lo que **no** se prueba solo es todo lo que habla con Google de verdad (Drive, ingreso, notificaciones) y los teléfonos reales: eso, en PRUEBA y a mano.

**Antes de tocar el conversor o el motor, corré `conversor.test.mjs` y `tonos.test.mjs`** (SPEC §0, 30-11).

## Cómo agregar un test

1. Crear `pruebas/<tema>.test.mjs` (código de la app, con `import`) o `pruebas/<tema>.test.cjs` (código del motor, con `vm`).
2. Seguir el patrón de los existentes: contadores `ok`/`bad`, una función de comparación que imprime `FALLA`/`✗` con lo esperado y lo obtenido, y al final `console.log('<tema>: ' + ok + ' ok, ' + bad + ' fallas')` y `process.exit(bad ? 1 : 0)`.
3. Para el motor: leer los archivos con `fs.readFileSync(M + 'Archivo.js')`, crear un contexto `vm.createContext({ console, … })` con los servicios falsos que use (ver `persistencia.test.cjs` para CacheService en memoria y `planilla.test.cjs` para una planilla falsa) y `vm.runInContext`.
4. Agregar la línea "Correr: node pruebas/<archivo>" en el comentario de arriba y una fila en la tabla de este capítulo.

---

# 12. Pasar a estable con IBSI

[← Índice](#índice) · [Siguiente: Problemas conocidos →](#13-problemas-conocidos-y-diagnóstico)

**Solo cuando el Dueño lo diga**, después de la devolución de la banda (PENDIENTES.md §8; SPEC §0.1). Todo lo de esta lista toca datos reales de IBSI: cada paso con aprobación. Esta checklist junta lo que dicen PENDIENTES.md, SPEC y el código; no se ensayó nunca de punta a punta.

## Antes

- [ ] el Dueño aprobó pasar a estable (por escrito, con fecha en SPEC §0).
- [ ] En PRUEBA, todos los tests pasan (capítulo 11) y lo de PENDIENTES.md §3 ("Probar en el celular") está confirmado (o el Dueño decide que no frena).
- [ ] Decidir cómo queda la planilla real: **copiar la pestaña Canciones de PRUEBA** (ya alimentada por la app, con links y datos) a la planilla de IBSI, o apuntar IBSI a esa planilla (PENDIENTES.md §8; SPEC §0, 03-12). No cargar dos veces.
- [ ] Decidir si la app escribe en la planilla de IBSI. **Hoy no lo haría:** agregar la fila al aprobar una canción y guardar ahí los datos corregidos corre solo si la iglesia es de prueba (`ig.prueba` en `motor/Cargas.js`, `Planilla.js` y `Store.js`), y IBSI se registra con `prueba: false`. Si se quiere, es un cambio de código que hay que probar antes.
- [ ] Decidir si el motor estable va en **el mismo proyecto de Apps Script o en uno aparte** (ver "Activadores", abajo).
- [ ] Revisar que la planilla de IBSI tenga las pestañas Canciones, Registro y Personas con encabezados que el motor reconozca (capítulo 7.1). Reuniones y Cuentas las crea el motor.
- [ ] Hacer una copia manual de la planilla de IBSI (además del respaldo automático del motor).

## Motor estable

- [ ] En el código que va al despliegue estable: `SOLO_PRUEBA = false` en `motor/Config.js`. **Nunca** desplegar ese cambio en el despliegue "prueba".
- [ ] Registrar IBSI: correr `registrarIBSI()` desde el editor (crea `Datos/` en la carpeta de IBSI y la registra con la cuenta dueña como admin, `prueba: false`; el email del ministerio se suma como Administrador desde la app). Después `nombrarDuenio('<rootId de IBSI>', '<email del Dueño>')`.
- [ ] Compartir la carpeta raíz de IBSI con la cuenta dueña del motor **como editor** (si no lo está).
- [ ] Cargar `FCM_SA` (si el estable usa el mismo proyecto de Apps Script, la propiedad ya está). Lo hace el Dueño.
- [ ] `clasp create-version "v1.x"` y `clasp create-deployment -i <ID estable> -V <versión>` (capítulo 9.4). La app v312 necesita el código del motor **@195** o más nuevo: desplegar en estable el mismo código que PRUEBA, con `SOLO_PRUEBA = false`. Motor y app se pasan **juntos**.
- [ ] Importar los Word de IBSI desde la app (Ajustes → Importar, con la cuenta Dueño/Admin) hasta que termine. Revisar `Datos/import-log.json` (fallidas y dudas).

## Activadores

Tienen que quedar tres fijos, cada uno **una sola vez** y corriendo el código estable (`SOLO_PRUEBA = false`). Con el código de PRUEBA, `iglesia_` rechaza a IBSI y el activador la saltea sin que nadie se entere.

| Activador | Cada cuánto | Cómo se instala | Si falta |
|---|---|---|---|
| `calentarCache` (v302) | 4 h | Solo, al tocar Actualizar en Ajustes o con la caché vacía (`activarCalentar_`, `motor/Store.js`). Anota la versión de la caché en la propiedad `calentar` y no se vuelve a instalar mientras coincida | El primero que abre la app después de 6 h sin uso espera unos 10 s |
| `avisosEnsayo` (v307) | 5 min (v327) | Solo, al guardar un ensayo (`activarEnsayos_`, `motor/Push.js`). Anota la frecuencia en la propiedad `ensayo-cada` y no se vuelve a instalar mientras haya uno solo y coincida | No sale ningún aviso de ensayo |
| `anotarReunionesPasadas` | Todos los días, 3 a 4 h | A mano, una vez: correr `activarRegistroDiario` desde el editor (repetirlo no duplica) | Las reuniones pasadas se anotan recién al abrir la app |

`avisosPendientes` y `pdfsPendientes` son de un solo uso: el motor los pone y los saca.

**Si estable y PRUEBA comparten el proyecto de Apps Script, se pisan.** Los activadores y las propiedades son del proyecto, no del despliegue:

- Si PRUEBA ya instaló los suyos, el estable **no** instala otros: `calentar` ya coincide y `avisosEnsayo` ya existe.
- Cuando PRUEBA sube `CACHE_V_`, borra el `calentarCache` que haya, también el de estable, y pone el suyo.
- `avisosPendientes` y `pdfsPendientes` también se borran y se crean entre los dos: un aviso de IBSI puede quedar en manos del código de PRUEBA, que la saltea.

Lo más simple es un **proyecto aparte** para el estable; a cambio, hay que cargar ahí las propiedades del capítulo 5.8 (`IGLESIAS` y `FCM_SA`, solo el Dueño) y volver a dar los permisos. Si se deja uno solo, hay que revisar los activadores después de cada despliegue de PRUEBA.

- [ ] Tocar Actualizar y guardar un ensayo de prueba, para que se instalen los dos primeros.
- [ ] Correr `activarRegistroDiario`.
- [ ] En el editor → **Activadores**: están los tres, una vez cada uno, y la columna del despliegue muestra el estable. [SIN VERIFICAR con qué versión corre un activador creado por código: la documentación de Google no lo aclara. Mirarlo ahí y, si no es el estable, crearlo a mano eligiendo el despliegue.]
- [ ] En **Ejecuciones**, al rato: `calentarCache` y `avisosEnsayo` terminan bien y sin "Este motor es solo de prueba" para IBSI.

## App estable

- [ ] Pasar el código de `desarrollo` a `main` (merge) con aprobación.
- [ ] En `js/config.js` de `main`: `entorno: 'estable'`, `iglesia` = rootId de IBSI (o usar `?c=`), `versionMotor.estable` = el `@N` desplegado.
- [ ] Subir `VERSION` en `sw.js`.
- [ ] Decidir de qué rama publica GitHub Pages el link de IBSI [SIN VERIFICAR: hoy Pages publica `desarrollo`; SPEC §3 preveía otra ruta para la estable y no está armada].
- [ ] Orígenes OAuth: si el link cambia, agregarlo al ID de cliente (capítulo 10.2).

## Datos que la planilla de IBSI va a necesitar

- [ ] Columnas 11 a 14 de la pestaña Reuniones: **"banda (JSON)"**, **"playlist"**, **"banda registrada (JSON)"** y **"ensayo (JSON)"**. El motor las agrega solo al guardar la primera reunión (capítulo 7).
- [ ] Pestaña **Cuentas**: la crea el motor al primer ingreso.
- [ ] Desplegable B1 "Ver tonos de:" desde `Personas!A2:A` (PENDIENTES.md §9, pendiente).

## Después

- [ ] Borrar las reuniones duplicadas de PRUEBA (tarea del Dueño).
- [ ] Reemplazar el Word de "Cara a cara" (formato viejo) editando el archivo en el lugar (PENDIENTES.md §7).
- [ ] Arreglos chicos de los Word (`referencia/correcciones-word.md`) y reimportar.
- [ ] Probar en el celular con cuentas reales: entrar, cerrar la app, reiniciar y seguir adentro; notificaciones en Android e iPhone.
- [ ] Anotar todo en SPEC §0 con fecha y actualizar PENDIENTES.md y este manual.

## Cosas que no hay que olvidar

- El corte del token de Google directo fue el **25-12-2026**: solo vale la llave del motor. Falta borrar el código de transición (`migrarSesion` en la app y el camino Google de `tokenInfo_`), mejor antes del pase.
- Subir motor y app juntos: una app nueva con un motor viejo pierde Mi perfil y Sesiones abiertas.

---

# 13. Problemas conocidos y diagnóstico

[← Índice](#índice) · [Siguiente: Historia y decisiones →](#14-historia-y-decisiones)

**Dónde mirar primero:** en la app, la consola del navegador (F12) y la pestaña Red (cada pedido al motor trae `ok`, `code`, `ms` y `t`). En el motor, **Apps Script → Ejecuciones** (errores internos, `console.log`, activadores). Errores conocidos abiertos: PENDIENTES.md, "Errores conocidos a resolver".

## "El servidor está ocupado" / "El motor está ocupado"

- **Causa**: otro pedido tiene el lock del script (`conLock_`, 20 s; `conLockSes_`, 10 s). El motor **no escribió nada**.
- **Qué hace la app**: `_post` reintenta solo 2 veces (a los 2 s y a los 5 s); recién después muestra el error (v203).
- **Si se repite mucho**: buscar en Ejecuciones un pedido lento que tenga el lock (por ejemplo guardar en el Word antes de v204). Importar no usa el lock: "Ya hay una importación en curso" es la marca `importando:` de 6 min.

## Caché y datos viejos

- **Celular con una versión vieja de la app**: ¿se subió `VERSION` en `sw.js`? Sin eso, el navegador no instala la nueva. Ver la versión en Ajustes. Forzar: cerrar y abrir la app, o "Actualizar" en Ajustes.
- **Datos viejos en la app**: la app muestra lo guardado y pide lo nuevo por detrás; si hay algo a medio hacer (hoja abierta, escribiendo), espera. "Actualizar" o F5 piden `fresco=1`.
- **Cambié la planilla a mano y no se ve**: el motor cachea la pestaña Canciones 10 min; con `fresco=1` relee solo si Drive dice que cambió, y Drive tarda unos segundos en actualizar la fecha: hacer otro "Actualizar".
- **El motor devuelve algo viejo después de guardar**: no debería (generación por clave, v188, `pruebas/persistencia.test.cjs`). Si pasa, la caché del script no se puede vaciar desde una pantalla de la consola [SIN VERIFICAR]; subir el prefijo de `ck_` (`v5:` → `v6:`) y desplegar invalida todo.
- **Pedidos al motor siempre fallan sin red**: lecturas vuelven a la copia del teléfono ("Sin conexión ni datos guardados" si no hay copia); escrituras dicen "Para guardar cambios hace falta conexión".

## Reimportar no relee los Word (CONV_V)

- **Síntoma**: se cambió una regla del conversor, se desplegó y se reimportó, pero las canciones siguen igual.
- **Causa**: `CONV_V` no se subió. La importación salta los Word sin cambios ya convertidos con el mismo `CONV_V` (capítulo 6.3).
- **Arreglo**: subir `CONV_V` en `motor/Importar.js`, `clasp push`, desplegar, actualizar `versionMotor`, reimportar.
- **Otro caso**: un Word reemplazado por **otro archivo** con el mismo nombre es otra canción (id nuevo): la vieja desaparece de las reuniones. Se corrige editando el Word en el lugar.

## Notificaciones que no llegan

Revisar en orden:
1. En el celular: Ajustes → "Avisos de mis reuniones" prendido, con sesión iniciada; permiso del navegador concedido. En iPhone, iOS 16.4+ y la app abierta desde el ícono de la pantalla de inicio.
2. La persona tiene que estar **en la banda con su cuenta** (no como nombre suelto) y **no** ser quien hizo el cambio.
3. Los cambios se agrupan: el aviso sale **3 minutos después del último cambio** de esa reunión. "Te agregaron a la banda" sale enseguida.
4. `Datos/push.json` tiene el token de esa cuenta; `Datos/pushcola.json` tiene lo pendiente.
5. Apps Script → Activadores: debe aparecer `avisosPendientes` mientras hay cola. Ejecuciones: errores `FCM <código>` o `Falta FCM_SA en las Propiedades del script.` / `FCM: no se pudo autorizar`.
6. `FCM_SA` cargada y válida (capítulo 10.3). Tokens muertos (404/UNREGISTERED) se borran solos: el celular tiene que volver a activar los avisos.
7. iPhone: no está comprobado que FCM entregue (PENDIENTES.md).

## La sesión se cierra

- La llave dura **60 días desde el último uso** (se renueva una vez por día) con **tope de 1 año** (`Sesiones.js`).
- El Dueño puede cerrarla desde "Sesiones abiertas".
- Una llave de una iglesia no sirve en otra: con otro `?c=`, el motor responde `sesion`.
- Desde el **25-12-2026**, un teléfono que todavía manda el token de Google directo (sesión vieja no migrada) recibe código `sesion` y la app cierra la sesión.
- Cualquier respuesta con código `sesion` dispara `sesion-cerrada` en la app. Otros códigos (`admin`, `duenio`) **no** cierran la sesión: significan "esta cuenta no tiene permiso".
- Borrar los datos del sitio en el navegador borra `cancionero.admin`.

## Otros mensajes del motor

| Mensaje (código) | Qué pasa |
|---|---|
| Iglesia no registrada en el motor. (`iglesia`) | Falta en `IGLESIAS` o el `?c=` está mal |
| Este motor es solo de prueba… (`solo-prueba`) | `SOLO_PRUEBA` y una iglesia sin `prueba: true` o IBSI |
| El motor no tiene acceso a la carpeta… (`acceso`) | La carpeta no está compartida como editor con la cuenta dueña |
| Todavía no se importaron las canciones… (`sin-canciones`) | Falta `Datos/cancionero.json`: importar |
| Clave incorrecta. / Demasiados intentos… (`clave`, `bloqueo`) | 5 intentos → 10 min de bloqueo por reunión |
| El ingreso con Google no corresponde a esta app. | El token es de otro ID de cliente OAuth |
| Acción desconocida. (`accion`) | La app es más nueva que el motor: desplegar el motor |

---

# 14. Historia y decisiones

[← Índice](#índice) · [Siguiente: Glosario →](#15-glosario)

La fuente de verdad de las decisiones es **[SPEC §0, "Registro de decisiones"](../referencia/SPEC.md#0-registro-de-decisiones-leer-primero-en-cada-sesión)**: una línea por decisión, con fecha, la más nueva arriba. Lo que está ahí ya se decidió: no se vuelve a preguntar. Toda decisión nueva se anota ahí (§0.1).

## Resumen por etapas

| Fechas | Etapa | Qué quedó decidido (resumen de SPEC §0) |
|---|---|---|
| 26-11 a 28-11-2026 | Inicio y prototipo | Proyecto creado desde `referencia/` (SPEC, prototipo, `convert.py`). Lógica musical, motor multi-iglesia, conversor en Apps Script, reuniones con clave, arreglo por reunión, tono por parte y Modulante. Reglas cerradas: **versiones** (mismo título = misma canción; versiones solo por intérprete o variante con nombre), **intérprete: manda la planilla**, tono que se muestra (original → habitual → registrado), paréntesis = opcional, "(Sube a X)" → indicador, el tono lo manda el primer renglón, no se renombran archivos en Drive. |
| 29-11-2026 | Navegación y velocidad | Inicio como pantalla de apertura, navegación por niveles, versiones en filas, impresión grande, mostrar lo guardado y pedir lo nuevo por detrás (v77), animaciones (v78-v80). |
| 30-11-2026 | Pulido | Tema **Zafiro** principal; Escenario y Cuaderno como temas (v81-v83); atrás que cierra lo de encima (v84); repo movido a la organización **Alabanza-IBSI**; ▶ Escuchar con YouTube y Spotify; **candado `SOLO_PRUEBA`** (@54). Se diseña la etapa de **carga de canciones, roles y revisiones** (SPEC §13): se publica primero y se revisa después. Fases 1-6: roles, Cuentas, permisos y avisos, armador, Pegar todo, Publicar. |
| 01-12-2026 | Revisiones y Word | Revisiones pendientes, **Word al aprobar** con el formato de los Word de la iglesia, borrar canciones (Word a la papelera), links con dueño, tono sugerido por persona. |
| 02-12 a 05-12-2026 | Editar canciones y planilla | Editar letra y acordes desde la lista (Dueño/Admin al Word, Usuario sugiere), editar el Word desde la app es de uso cotidiano, renombrar, varias versiones en la planilla, **la app alimenta la planilla** (solo PRUEBA), datos de Usuarios a revisión, cada publicación sube `VERSION`. |
| 06-12 a 08-12-2026 | Reunión y carga desde páginas | Notas de la reunión y dinámicas, barra de pestañas abajo e Inicio con Novedades, cargar desde La Cuerda / Cifra Club / Ultimate Guitar, Compartir → Cancionero, acordes entre barras (conversor 18), **editar = cargar**, importar en segundo plano. |
| 09-12 a 10-12-2026 | Usuarios (PLAN-usuarios.md) | Sesión de 60 días con llave del motor, app publicada en Google (Producción), Mi perfil, a=cuenta y a=todo (un pedido), banda, grupos de notas (conversor 19), **notificaciones** con agrupado de 3 min, playlist, desplazamiento automático, **diagrama del acorde** (piano, guitarra con chords-db, bajo), guardar en el **mismo** Word (Drive v3), "orden modificado" solo a propósito, deslizar entre pantallas, notas "Solo para mí", Deshacer/Rehacer (v210). |

Documentos de diseño relacionados: `referencia/PLAN-usuarios.md` (fases de usuarios), `referencia/PLAN-cargar.md` (cargar desde páginas), `referencia/acordes-inventario.md` (diagramas). Estado y pendientes: [PENDIENTES.md](../PENDIENTES.md).

## Registro de versiones de la app

Generado del historial de git: el **primer commit** que menciona cada versión `(vNNN…)` en su mensaje, con la versión del motor de PRUEBA si el mensaje la nombra (`@N`). Las versiones `-prueba-cargar`/`-prueba-guia` de ramas de prueba no están. Versiones anteriores a la v49 no se nombraban en los mensajes de commit. Total: 293 commits al 11-12-2026. Para el detalle de cada una, ver SPEC §0 o `git show <commit>`.

| Versión | Fecha | Motor | Commit | Mensaje |
|---|---|---|---|---|
| v49 | 2026-11-27 |  | 6837241 | Etapa E en la iglesia de prueba: los coros de "Hay poder" en otro tono ya no salen como variantes; con solo tonos por parte la lista dice "tonos po… |
| v50 | 2026-11-27 |  | bfc70d5 | Acordes de los músicos en la reunión (✎ por parte: editar sobre la letra, nombre, historial y "Restaurar acordes"), la vista con esos acordes, "Com… |
| v51 | 2026-11-27 |  | 7ebc40a | Acordes de los músicos: un solo ✎ junto al nombre de la canción abre el modo edición (barra con "Listo", partes tocables, "editada · nombre"); se s… |
| v52 | 2026-11-28 |  | 88d92ac | Ficha: editar intérprete, tono original y BPM (confirmación, nombre e historial con fecha y hora; motor editarDatos → Datos/datos-canciones.json); … |
| v53 | 2026-11-28 |  | a6244bd | Cambios del ensayo sin nombre (solo esa reunión); datos de la canción: vacío lo completa cualquiera, con valor solo el admin; barra Actualizar solo… |
| v96 | 2026-11-30 | @55 | b765a5f | Fase 1 roles (v96, motor de PRUEBA @55): Dueño, Administrador y Usuario en el motor (miRol, verificarDuenio_, nombrarDuenio); Ajustes según el rol;… |
| v99 | 2026-11-30 | @56 | 4eeb78e | Fase 2 Cuentas (v99, motor de PRUEBA @56): pestaña Cuentas en la planilla, lista del Dueño en Ajustes con la casilla Administrador. SPEC §0 y §13.1… |
| v100 | 2026-11-30 | @57 | 97102c7 | Cuentas más rápidas (v100, motor de PRUEBA @57): token verificado en caché, filas de Cuentas en caché, lista guardada en el teléfono. SPEC §0, PEND… |
| v101 | 2026-11-30 | @58 | ae8e079 | Fase 3 permisos y avisos (v101, motor de PRUEBA @58): borrar reuniones sin clave solo el Dueño; avisos al Dueño cuando un Administrador cambia un d… |
| v102 | 2026-11-30 |  | 0c47589 | Fase 4 armador por partes (v102): Cargar canción con datos, partes, Repetir parte, arrastrar y vista previa Músico/Cantante; borrador en el teléfon… |
| v103 | 2026-11-30 |  | 1a4a673 | Armador (v103): tono sugerido con todos los acordes (puntaje del motor, 84 % en PRUEBA) y veces a mano de 1 a 99. Pruebas en tonos.test.mjs. SPEC §… |
| v104 | 2026-11-30 |  | 95731b8 | Fase 5 Pegar todo (v104): la canción entera se parte en partes con las reglas del conversor; resumen, vista previa y Corregir partes. Pruebas en co… |
| v105 | 2026-11-30 | @60 | 11687a2 | Fase 6 Publicar (v105, motor de PRUEBA @60): el motor convierte la carga con el conversor de los Word y la publica con la marca Nueva · sin revisar… |
| v106 | 2026-11-30 |  | 807deb4 | Publicar: aviso de tono (v106): si el tono elegido no es el de los acordes, pasar los acordes, publicar igualmente o seguir revisando. SPEC §0, PEN… |
| v107 | 2026-11-30 | @61 | b3b9f74 | Pegar desde páginas de acordes (v107, motor de PRUEBA @61): caracteres invisibles, acordes con º, (5-) → (b5); avisos plegados debajo de la vista p… |
| v108 | 2026-11-30 |  | e40d193 | Cargar canción (v108): renglones seguidos de solo acordes se juntan en uno con / (intro, interludio, final). SPEC §0, PENDIENTES |
| v109 | 2026-11-30 |  | 721b1e1 | Tono sugerido en canciones que modulan (v109): tono de inicio por las primeras partes (251/290, 87 %); aviso con el recorrido y cada parte transpor… |
| v110 | 2026-11-30 |  | 3f0a482 | Cargar canción: flecha de subida (v110): la vista previa marca la parte que cambia de tono y lo publicado lleva la secuencia en el título ([D - Eb]… |
| v111 | 2026-12-01 |  | 7df8ebe | Hoja (v111): los renglones de acordes con / no achican la hoja (se cortan después). SPEC §0, PENDIENTES |
| v112 | 2026-12-01 | @62 | db4affb | Borrar canción y pedidos de borrar (v112, motor de PRUEBA @62): Dueño y Administrador borran (Word a la papelera del Drive); el Usuario pide que la… |
| v113 | 2026-12-01 | @63 | 573c085 | Quien cargó una canción la puede borrar mientras esté sin revisar (v113, motor de PRUEBA @63). SPEC §0 y §13.1, PENDIENTES |
| v114 | 2026-12-01 |  | a28dcdd | Borrar canción (v114): sin la frase 'Después la podés volver a cargar.' |
| v115 | 2026-12-01 |  | 313b71a | Nombres de parte unificados al pegar (Estrofa, Precoro, Coro, Puente, Inter; Tag tal cual) y texto de Cargar canción (v115). SPEC §0, PENDIENTES |
| v116 | 2026-12-01 |  | cc33d56 | Pegar: Primera estrofa / Segundo verso también → Estrofa (v116). SPEC §0, PENDIENTES |
| v117 | 2026-12-01 |  | 63df27e | Flecha de cambio de tono en pastilla; con flecha, los acordes del título van abajo (v117). SPEC §0, PENDIENTES |
| v118 | 2026-12-01 | @64 | c69fd1d | Fase 7: Revisiones pendientes (v118, motor de PRUEBA @64): aprobar, corregir y rechazar cargas; numerito en Ajustes; Mis canciones cargadas. SPEC §… |
| v119 | 2026-12-01 | @65 | 180dd0a | Fase 8: Word al aprobar en Letra y Acordes (v119, motor de PRUEBA @65). SPEC §0 y §13, PENDIENTES |
| v120 | 2026-12-01 |  | ae19d6c | Canción abierta desde Revisiones vuelve a Revisiones; botón Revisiones con estilo (v120). SPEC §0, PENDIENTES |
| v121 | 2026-12-01 | @66 | 9b64b0a | Word al aprobar con el formato de los Word actuales (Times New Roman, acordes naranja en negrita); aprobar más rápido (v121, motor de PRUEBA @66). … |
| v122 | 2026-12-01 | @67 | 60123ee | Word al aprobar: Intro/Inter/Final con acordes al lado, acorde y letra juntos al cambiar de hoja, modulación en el título y (Sube a X) (v122, motor… |
| v123 | 2026-12-01 |  | 1076ad8 | Fase 9: reuniones con una canción borrada o rechazada: se quita y avisa con un cartel cerrable (v123). SPEC §0 y §13, PENDIENTES |
| v124 | 2026-12-01 |  | fddfffb | Tono sugerido por persona al armar una reunión: la última vez que quien dirige hizo la canción (v124). SPEC §0, PENDIENTES |
| v125 | 2026-12-01 |  | f2790a3 | Tono sugerido: dice "Última vez en G (fecha)", sin el nombre de quien dirige (v125). SPEC §0, PENDIENTES |
| v126 | 2026-12-01 | @69 | defa223 | Links de YouTube y Spotify desde Datos de la canción (v126, motor de PRUEBA @69). SPEC §0, PENDIENTES |
| v127 | 2026-12-01 | @70 | 87f2981 | Links con dueño: solo quien lo cargó o un admin lo cambia; los demás piden el cambio (v127, motor de PRUEBA @70). SPEC §0, PENDIENTES |
| v128 | 2026-12-01 | @71 | 48709a1 | Links desde el botón ▶ Escuchar / + Link del encabezado, fuera de Datos de la canción; quién lo cargó solo en el historial (v128, motor de PRUEBA @… |
| v129 | 2026-12-01 |  | 05312fd | Canciones: flecha para volver arriba (v129). SPEC §0, PENDIENTES |
| v130 | 2026-12-01 |  | f958913 | Volver arriba: centrada abajo del buscador (v130). SPEC §0, PENDIENTES |
| v131 | 2026-12-01 |  | 62f2cfa | Volver arriba sin el borde de botón del navegador (v131). SPEC §0, PENDIENTES |
| v132 | 2026-12-01 |  | 08e99cb | Cargar canción: botón Cancelar que borra todo y vuelve a Canciones (v132). SPEC §0, PENDIENTES |
| v133 | 2026-12-01 |  | 3337960 | Cancelar sin preguntar si no hay nada escrito (v133). SPEC §0, PENDIENTES |
| v134 | 2026-12-01 |  | da99a29 | Versión sin paréntesis ya no se esconde dentro de otra con paréntesis (v134). SPEC §0, PENDIENTES |
| v135 | 2026-12-01 |  | 2077947 | Paréntesis de la versión al lado del título en las listas (v135). SPEC §0, PENDIENTES |
| v136 | 2026-12-01 |  | 69ab17c | Canción: flecha de volver flotante al bajar (v136). SPEC §0, PENDIENTES |
| v137 | 2026-12-01 |  | c6b73a0 | Tono original menor se toma como su relativa mayor (v137). SPEC §0, PENDIENTES |
| v138 | 2026-12-01 |  | c998f8c | Tonos menores se muestran en menor (Am), no la relativa (v138). SPEC §0, PENDIENTES |
| v139 | 2026-12-01 |  | e7fb124 | Datos de la canción ya no se pisan con una respuesta vieja del motor (v139). SPEC §0, PENDIENTES |
| v140 | 2026-12-01 |  | 7244a5a | Datos de la canción compartidos entre los Word del mismo grupo (v140). SPEC §0, PENDIENTES |
| v141 | 2026-12-02 |  | 59b7131 | Intérprete con la misma letra en toda la lista (v141). SPEC §0, PENDIENTES |
| v142 | 2026-12-02 |  | d7cab64 | Reuniones: sin 'domingo' fijo en el aviso vacío (v142). SPEC §0, PENDIENTES |
| v143 | 2026-12-02 | @72 | be00f09 | Editar la canción desde la lista: Dueño/Admin guardan en el Word, Usuario sugiere (v143, motor de PRUEBA @72). SPEC §0 y §13.6, PENDIENTES |
| v144 | 2026-12-04 |  | f805a45 | Aviso antes de guardar en el Word cuando cambia un detalle (v144). SPEC §0 (editar Word desde la app es cotidiano), PENDIENTES |
| v145 | 2026-12-05 | @74 | 212dad4 | Cambiar el nombre de una canción con Word (v145, motor de PRUEBA @74). SPEC §0, PENDIENTES |
| v146 | 2026-12-05 | @75 | 9a4a222 | Planilla sin Confianza: el BPM de la fila cuenta siempre; columnas por encabezado (v146, motor de PRUEBA @75). SPEC §0 |
| v147 | 2026-12-05 | @76 | 2083752 | Varias versiones de la planilla con un solo Word (v147, motor de PRUEBA @76). SPEC §0 |
| v148 | 2026-12-05 |  | c0dbc39 | Datos de la canción: abrir cualquier Word de la misma versión en otro tono (v148). SPEC §0 |
| v149 | 2026-12-05 | @78 | b8b8ad6 | Tono escrito como la planilla en la lista; Actualizar relee los datos de la app (v149, motor de PRUEBA @78). SPEC §0 |
| v150 | 2026-12-05 | @79 | acc2e65 | La app alimenta la planilla de PRUEBA: datos de Dueño/Admin, versiones y fila nueva al aprobar (v150, motor de PRUEBA @79). SPEC §0 |
| v151 | 2026-12-05 | @80 | b81b6dd | Datos de un Usuario a revisión: aprobar los escribe en la planilla, rechazar los borra (v151, motor de PRUEBA @80). SPEC §0 |
| v152 | 2026-12-05 | @81 | f592da4 | Un Usuario corrige su dato pendiente de revisión (v152, motor de PRUEBA @81). SPEC §0 |
| v153 | 2026-12-05 |  | e3049ed | Búsqueda: primero por nombre, después solo por letra, con una línea entre los dos grupos (v153) |
| v154 | 2026-12-05 |  | 03da1d7 | Sube la versión para que llegue el arreglo de la línea (v154) |
| v155 | 2026-12-06 |  | d5561de | Corregir una carga: el aviso de nombre repetido no cuenta la misma canción (v155) |
| v156 | 2026-12-06 | @82 | c2d27db | Notas de la reunión (plegables, con ojito) y dinámicas por canción en la app; motor de PRUEBA @82 las guarda (v156) |
| v157 | 2026-12-07 |  | 122c8be | Barra de pestañas abajo, Inicio con novedades, pantalla siempre encendida, pedal y deslizar entre canciones de la reunión (v157) |
| v158 | 2026-12-07 |  | 5611a88 | Barra de pestañas más baja; Historial y avisos flotan arriba de la barra (v158) |
| v159 | 2026-12-07 |  | 4a9d376 | Cambiar de pestaña desliza la pantalla de costado según el orden de la barra; la barra queda quieta (v159) |
| v160 | 2026-12-07 | @83 | 11aaf5e | Novedades compartidas (3 días) desde el motor, mantenimiento (v160, motor @83) |
| v161 | 2026-12-07 |  | c45db2c | Pantalla siempre encendida: switch en vez de casilla (v161) |
| v162 | 2026-12-07 |  | d382e5d | Sin recuadro de toque ni selección de texto en botones (v162) |
| v163 | 2026-12-07 |  | db7a3bf | Sin selección de texto en toda la app, salvo campos de escritura (v163) |
| v164 | 2026-12-08 |  | 46df49e | Datos de la canción: sin la fila Word de otros tonos, una sola versión por canción (v164) |
| v165 | 2026-12-08 |  | 1c1a05c | Cargar desde La Cuerda, Cifra Club y Ultimate Guitar, Compartir → Cancionero, teclado y una sola dinámica por parte (v165) |
| v166 | 2026-12-08 |  | 52222ad | Acordes entre barras (/B-E-F#-G#m-F#-B/) se leen como acordes: en azul y transportables (v166). Motor con la misma regla, sin subir. SPEC §0, PENDI… |
| v167 | 2026-12-08 | @85 | 6e59f81 | Editar una canción con el editor de la carga; importar en segundo plano con aviso de progreso y tiempos del motor (v167, motor de PRUEBA @85) |
| v168 | 2026-12-08 | @86 | 89fd073 | Aviso de importar chico, arriba y con los colores del tema; importar guarda solo lo que cambió (v168, motor de PRUEBA @86) |
| v169 | 2026-12-08 |  | cb1b6b9 | Pie de la canción en reunión con '1 de 3', anterior y siguiente con su tono; Escenario y Cuaderno: lo elegido se distingue y sombras propias (v169) |
| v170 | 2026-12-08 |  | 52ca047 | Interruptor apagado de Ajustes con borde visible en los tres temas, claro y oscuro (v170) |
| v171 | 2026-12-09 | @87 | 4ae3189 | Sesión que no se cierra: llave del motor de 60 días (tope 1 año), convive con el token de Google; el Dueño ve y cierra sesiones (v171, motor de PRU… |
| v172 | 2026-12-10 | @88 | 429a42d | Sesiones abiertas: 'Este dispositivo' y confirmación al cerrar; token de Google directo hasta el 24-12-2026, después solo la llave (v172, motor de … |
| v173 | 2026-12-10 |  | 3ceb339 | Política de privacidad dentro de la app, enlazada desde Ajustes (v173, fase 2) |
| v174 | 2026-12-10 | @89 | 199f906 | Mi perfil en Ajustes: nombre para mostrar e instrumentos, guardado en el motor por iglesia; contacto de privacidad nuevo; app publicada en Google (… |
| v175 | 2026-12-10 |  | e689193 | Ajustes: Mi perfil arriba, secciones separadas por línea, Sesiones antes de Cuentas, chips más prolijos y Actualizar siempre a mano (v175) |
| v176 | 2026-12-10 |  | c328e8a | Mi perfil: aclaración corta (v176) |
| v177 | 2026-12-10 |  | c4c7db1 | Mi perfil: instrumentos como aptitudes, solo los elegidos y + para agregar de una lista (v177) |
| v178 | 2026-12-10 |  | ade7d58 | Usuarios: pantalla propia (antes Cuentas dentro de Ajustes), con botón en Administración (v178) |
| v179 | 2026-12-10 |  | c12201d | Mi perfil: Guardar aparece solo cuando hay un cambio (v179) |
| v180 | 2026-12-10 | @90 | c160d5e | Tiempos: un solo pedido al motor para la cuenta (a=cuenta), Ajustes al instante desde el teléfono, guardar perfil y marcar admin sin esperar (v180,… |
| v181 | 2026-12-10 | @91 | 90b1d02 | Tiempos: lecturas del arranque en un pedido (a=todo), Revisiones y lo del Usuario al instante, letras de Google sin frenar el primer dibujo (v181, … |
| v182 | 2026-12-10 | @92 | 691e950 | Banda de cada reunión: sección en Editar (cuentas o nombres, Voz e instrumentos solo para esa reunión) y banda compacta en la reunión (v182, motor … |
| v183 | 2026-12-10 | @93 | 8fab831 | Grupos de notas entre paréntesis (voz del piano): "(F# B C# F#)" y "(B-F#-B)" quedan como un grupo, en su lugar sobre la letra, y se transporta cad… |
| v184 | 2026-12-10 | @94 | 6e454f3 | Conversor 19: se releen todos los Word para los grupos de notas (v184, motor de PRUEBA @94) |
| v185 | 2026-12-10 | @95 | 506f323 | Notificaciones en el celular: interruptor en Ajustes, Firebase, avisos al sumarte a la banda o cambiar una reunión donde estás, agrupados (v185, mo… |
| v186 | 2026-12-10 | @96 | 9253e27 | Avisos agrupados al revés: esperan 3 minutos sin cambios y mandan UN aviso por reunión con todo lo que cambió (disparador por tiempo) (v186, motor … |
| v187 | 2026-12-10 |  | 7d788df | Notificaciones: al tocarla abre siempre esa reunión (app cerrada, en segundo plano o abierta); si ya no existe, Reuniones (v187) |
| v188 | 2026-12-10 | @97 | c0cf127 | Datos al día entre dispositivos: la app muestra lo nuevo aunque pida la cuenta, F5 y Actualizar traen todo fresco, el motor no guarda copias viejas… |
| v189 | 2026-12-10 | @98 | ff1e5e5 | Playlist de la reunión: campo en Editar (YouTube y/o Spotify) y botón ▶ Playlist debajo del título; columna playlist en la pestaña Reuniones (v189,… |
| v190 | 2026-12-10 |  | 5ab2ea1 | Imprimir reunión: solo las canciones; las notas de la reunión no se imprimen nunca, las dinámicas sí (v190) |
| v191 | 2026-12-10 |  | 4b58db3 | ▶ Escuchar y ▶ Playlist: con un solo link abren directo, la hoja solo con los dos; los links de la canción se cargan en Datos de la canción (v191) |
| v192 | 2026-12-10 | @99 | 3a97277 | Actualizar y F5 rápidos: el motor relee la planilla solo si Drive dice que cambió (lo que guarda el motor ya limpia su caché); por detrás, con Actu… |
| v193 | 2026-12-10 |  | 99cbf85 | Fase 6: desplazamiento automático en la canción (▶ en los controles, 5 velocidades recordadas por canción, pausa al tocar, se detiene al final y al… |
| v194 | 2026-12-10 |  | 6f98bbf | Desplazamiento automático: con la pastilla visible la canción deja espacio abajo (la última línea se lee entera al final); si se mueve la pantalla … |
| v195 | 2026-12-10 |  | 3e4139a | Desplazamiento automático: en una canción de reunión, los controles van dentro de la barra de Siguiente (en lugar de 2 de 3), sin agrandarla; fuera… |
| v196 | 2026-12-10 |  | 176115b | Desplazamiento automático: sin ✕ en la barra de Siguiente; el ▶ de arriba queda resaltado mientras está prendido y lo cierra; controles más angosto… |
| v197 | 2026-12-10 |  | 2b389e8 | Fase 7: diagrama del acorde en Músico (piano a dos manos, guitarra con chords-db, bajo), instrumento de la reunión, perfil o piano; los 401 acordes… |
| v198 | 2026-12-10 |  | 24f2513 | Diagrama del acorde: se abre solo tocando el acorde (no la letra ni el vacío); piano con la mano derecha siempre arriba de la izquierda (v198) |
| v199 | 2026-12-10 |  | 0b70a3f | Diagrama del acorde: cada acorde de un grupo entre paréntesis abre su hoja; piano X/Y con el bajo solo en la MI y el acorde X entero en la MD (v199) |
| v200 | 2026-12-10 |  | ea2043a | Diagrama del acorde: piano en posición fundamental desde la raíz; notas con # o b según el acorde (v200) |
| v201 | 2026-12-10 |  | 73663c1 | Reunión: corregir letra o acordes ya no muestra "arreglo modificado"; quedan "orden modificado" y "tonos por parte" (v201) |
| v202 | 2026-12-10 |  | 5d35c5d | Reunión: sin "tonos por parte"; "orden modificado" solo por orden o estructura, con tests de que corregir letra o acordes no lo dispara (v202) |
| v203 | 2026-12-10 | @100 | e8ea65b | Guardar en el Word: la app reintenta sola si el motor está ocupado; el "Abrir" de la planilla pasa al Word nuevo (v203, motor de PRUEBA @100) |
| v204 | 2026-12-10 | @101 | 93a58ad | Guardar en el mismo Word (Drive v3, mismo id e historial); el candado solo en los JSON (v204, motor de PRUEBA @101) |
| v205 | 2026-12-10 |  | 2cfe97c | Músico: Intro e Inter repetidos muestran sus acordes de la primera vez al lado del título (v205) |
| v206 | 2026-12-10 | @103 | 34a10e0 | Reunión: "orden modificado" solo si el orden se cambió a propósito; la reunión sigue al Word nuevo (v206, motor de PRUEBA @103) |
| v207 | 2026-12-10 |  | c438b94 | Banda: al agregar una cuenta, sus instrumentos del perfil se eligen (ninguno marcado; uno solo, directo) (v207) |
| v208 | 2026-12-10 |  | 9918f0c | Deslizar entre Inicio, Canciones, Reuniones y Ajustes (v208) |
| v209 | 2026-12-10 | @104 | fb2cc65 | Notas de la reunión "Solo para mí": solo las ve quien las escribió, con candado; no avisan ni se imprimen (v209, motor de PRUEBA @104) |
| v210 | 2026-12-10 |  | 91bce3b | Editor de canciones: Deshacer y Rehacer (↶ ↷ fijos arriba, Ctrl+Z / Ctrl+Y), lo escrito seguido en un paso (v210) |

---

# 15. Glosario

[← Índice](#índice) · [Siguiente: Cómo seguir programando →](#16-cómo-seguir-programando)

| Término | Significado |
|---|---|
| **App** | La PWA (lo que está en `index.html`, `css/`, `js/`). |
| **Motor** | El proyecto de Apps Script en `motor/`, publicado como Web App. |
| **PRUEBA** | El entorno de desarrollo: rama `desarrollo`, motor "prueba", iglesia "Cancionero PRUEBA". |
| **Estable / IBSI** | El entorno real de la iglesia IBSI MAS: rama `main`, motor "estable". Todavía sin usar. |
| **Iglesia** | Una carpeta raíz de Drive registrada en el motor; se elige con `?c=<id>`. |
| **Registro maestro** | La propiedad `IGLESIAS` del motor: iglesias, Dueño y admins. |
| **Dueño / Administrador / Usuario** | Roles de una cuenta de Google en una iglesia (`rolDe_`). |
| **Clave** | Los 4 números de una reunión, elegidos por quien la crea (el director). |
| **Llave** | Sesión del motor (`s1.…`), 60 días; reemplaza al token de Google en cada pedido. |
| **idToken** | Campo de los pedidos con la llave (o, hasta el 24-12-2026, el token de Google). |
| **sid** | Id corto y público de una sesión (12 hex). |
| **Word** | Un `.docx` de "Letra y Acordes": la **canción base**, versión de la casa. |
| **Song / canción** | JSON de una canción: `{ id, titulo, interprete, tono, lineas, bpm, estado, fuente, tonos, modulante, … }`. |
| **Línea** | Un renglón de la canción: `sec`, `pair`, `ch`, `ly`, `mix`, `blank` (capítulo 6). |
| **Parte / bloque** | Desde un título `[…]` hasta el siguiente. |
| **Arreglo (`arr`)** | Partes de una canción en una reunión: orden, repeticiones, tonos, acordes del ensayo, dinámicas. |
| **pid** | Id estable de un ítem de reunión o de una parte. |
| **Ítem** | Una entrada de la reunión: canción, medley o nota. |
| **Medley** | Ítem con varias canciones seguidas; siempre Modulante. |
| **Modulante** | Canción que cambia de tono; tiene secuencia ("G-Ab-A") y tono por parte. |
| **Transición** | Parte que solo sirve para pasar a otro tono ("Inter para subir a A"). |
| **Puente (acordes)** | Acordes entre paréntesis al final de una parte que llevan a la siguiente. |
| **Variante** | La misma parte con otros acordes (Coro, Coro 1, Coro 2); los músicos eligen cuál. |
| **Versión** | Otra forma de la misma canción por intérprete o variante con nombre ("(Simple)"). |
| **Tono original / habitual / registrado** | Del intérprete / el más usado en el Registro / el del Word. |
| **Cifrado** | Cómo se escriben los acordes: americano (C), latino (Do) o grados (I). |
| **Músico / Cantante** | Modo de la hoja: con acordes / solo letra. |
| **Dinámica** | Indicación de cómo tocar (en el título de una parte o en renglones propios). |
| **Nota de la reunión** | Renglón 📝 entre canciones; puede ser "Solo para mí" (privada). |
| **Banda** | Quién toca y qué en una reunión. |
| **Carga** | Canción subida desde la app (`n-…`), "Nueva · sin revisar" hasta que se aprueba. |
| **Revisiones pendientes** | Lo que espera a Dueño/Admin: cargas, pedidos de borrar, datos, links, sugerencias. |
| **Sugerencia** | Cambio de letra y acordes propuesto por un Usuario. |
| **Novedades** | Canciones nuevas o actualizadas de los últimos 3 días (Inicio). |
| **Importar / reimportar** | Convertir los Word de "Letra y Acordes" a `Datos/`. |
| **CONV_V** | Versión del conversor; subirla obliga a reconvertir los Word. |
| **VERSION** | Versión de la app en `sw.js`; subirla hace que los celulares actualicen. |
| **@N** | Número de versión de un despliegue del motor. |
| **SOLO_PRUEBA** | Candado del motor que solo atiende iglesias de prueba. |
| **conLock_** | El lock general de escrituras del motor (reentrante). |
| **fresco** | Parámetro `fresco=1`: pedir sin la caché de la planilla ("Actualizar", F5). |
| **Modo demo** | La app con datos simulados en el teléfono, sin motor (`?demo=1`). |
| **Copia de prueba** | Repo `cancionero-prueba`, siempre demo, mismo dominio (prefijo `prueba:`). |
| **SW** | Service worker (`sw.js`). |
| **FCM** | Firebase Cloud Messaging, las notificaciones. |
| **VAPID** | Clave pública web para las notificaciones (`CONFIG.vapid`). |
| **GSI** | Google Identity Services, el ingreso con Google en la app. |
| **clasp** | Herramienta de línea de comandos de Google para subir y desplegar Apps Script. |

---

# 16. Cómo seguir programando

[← Índice](#índice)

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
