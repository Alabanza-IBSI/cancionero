# 10. Cuentas y consolas

[← Índice](README.md) · [Siguiente: Tests →](11-tests.md)

Qué hay configurado en cada servicio y cómo rehacerlo desde cero. Lo que se describe de pantallas de Google está marcado [SIN VERIFICAR] cuando no se puede comprobar desde el repo. **Ningún valor secreto está en este manual**; los públicos se citan aclarando que lo son.

## 10.1 GitHub

- Organización **Alabanza-IBSI**, repo `Alabanza-IBSI/cancionero`. Repo aparte `Alabanza-IBSI/cancionero-prueba` (copia siempre demo, con prototipos en `prototipos/`; no borrar).
- **Pages**: desde la rama `desarrollo`, URL https://alabanza-ibsi.github.io/cancionero/ [SIN VERIFICAR la configuración en Settings → Pages].
- **Beta** (desde el 30-12-2026): organización **alabanza-ibsi-beta**, repo `alabanza-ibsi-beta/cancionero-beta`, Pages desde `main`: https://alabanza-ibsi-beta.github.io/cancionero-beta/. Tiene **Actions desactivado** a propósito (en cola no arrancaba): con `.nojekyll`, Pages publica directo; no borrar ese archivo. En la dirección anterior (`Alabanza-IBSI/cancionero-beta`) queda solo el aviso de mudanza (`mudanza-beta/`).
- El repo viejo (en una cuenta personal) redirige; su Pages no (SPEC §0, 30-11).
- Para trabajar: permiso de escritura en el repo. Push directo a `desarrollo` (no hay CI ni PR obligatorios en el repo: no hay carpeta `.github/`).

## 10.2 Google Cloud

Proyecto del ID de cliente OAuth y de Firebase: `cancionero-516004` (público: aparece en `js/config.js`).

### ID de cliente OAuth (ingreso con Google)

- **Público**: `926061150112-trehviof2ot7cs8bfbn2blnbck934cl5.apps.googleusercontent.com` (en `js/config.js` → `googleClientId` y `motor/Config.js` → `GOOGLE_CLIENT_ID_`).
- **Orígenes de JavaScript autorizados**: tienen que estar `https://alabanza-ibsi.github.io` (la alpha; SPEC §0, v91) y `https://alabanza-ibsi-beta.github.io` (la beta, 30-12-2026). Para probar en local, `http://localhost:5173` [SIN VERIFICAR si está].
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
