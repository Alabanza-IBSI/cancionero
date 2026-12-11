# 2. Arquitectura

[← Índice](README.md) · [Siguiente: Mapa del repositorio →](03-mapa-del-repositorio.md)

## Las piezas

| Pieza | Tecnología | Dónde vive | Qué hace |
|---|---|---|---|
| **App** | PWA: HTML, CSS y JavaScript con módulos ES, **sin framework ni build** | Repo `Alabanza-IBSI/cancionero`, servida por **GitHub Pages** | Toda la interfaz. Guarda una copia de los datos en el teléfono y funciona sin conexión para leer. |
| **Service worker** | `sw.js` | Junto a la app | Guarda los archivos de la app (abre sin red), avisa la versión y muestra las notificaciones. |
| **Motor** | Google Apps Script (V8), publicado como **Web App** | Proyecto "Cancionero Motor" en la cuenta dueña | API JSON (`doGet`/`doPost`): lee y escribe Drive y la planilla, convierte los Word, verifica claves y cuentas, manda notificaciones. |
| **Drive de la iglesia** | Google Drive | Cuenta de la iglesia (compartida con el motor) | Word fuente ("Letra y Acordes") y carpeta `Datos/` con los JSON que genera el motor. |
| **Planilla** | Google Sheets | Dentro de la carpeta de la iglesia | Canciones (datos de cada una), Registro (historial), Personas, Reuniones, Cuentas. |
| **Registro maestro** | Propiedades del script (`IGLESIAS`) | Proyecto de Apps Script | Iglesias, sus carpetas, Dueño y admins. |
| **Google Identity** | Google Identity Services (GSI) + ID de cliente OAuth | Google Cloud, proyecto `cancionero-516004` [SIN VERIFICAR el nombre exacto del proyecto en la consola] | Ingreso con Google. El motor verifica el token en `oauth2.googleapis.com/tokeninfo`. |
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
