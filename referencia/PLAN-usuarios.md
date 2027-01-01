# Plan: usuarios, sesión, banda, avisos y ayudas al tocar

Estado: **borrador para OK del Dueño** (09-12-2026). No hay código escrito. Una fase por prompt.

Revisión independiente: se mandó a Codex (claudex-loop) y volvió **BLOCKED**: su entorno de solo lectura le rechazó leer el plan y el repositorio, así que no revisó nada. El plan **no tiene aprobación de Codex**; lo revisó solo Claude.

## Cómo funciona hoy (leído del código)

- **Entrar:** botón de Google Sign-In (GIS, `js/app.js` ~2399). Google devuelve un *ID token* que dura **1 hora**; la app lo guarda en `localStorage` y lo manda en cada acción. Al vencer, la sesión se cierra (`sesionG`, `esAdmin`: `exp*1000 > Date.now()+60000`). **Por eso se cierra sola.**
- **Motor:** verifica ese token en cada pedido (`motor/Seguridad.js`: `verificarCuenta_`, `verificarAdmin_`, `verificarDuenio_`). El rol sale del email: Dueño / Admin del **registro maestro** (Script Properties), cualquier otra cuenta = Usuario. La pestaña "Cuentas" de la planilla es solo para mirar.
- **Permisos:** los permisos de Drive/Sheets (`motor/appsscript.json`) los usa el **motor como su dueño** (`executeAs: USER_DEPLOYING`). A los usuarios solo se les pide identidad (nombre y email). Esto es clave para el punto 2.
- **Reuniones con PIN** (4 dígitos) o sesión de admin. Revisiones, carga y edición del Word usan la sesión de Google.

## Objetivo y criterios de aceptación

1. Entrás con Google **una vez** y seguís adentro **60 días** (renovables solos mientras uses la app), con la app cerrada y el teléfono reiniciado. Cerrar sesión o que el Dueño te saque funciona al instante.
2. Cualquier persona puede entrar (no solo "usuarios de prueba") sin la pantalla de "app no verificada".
3. Perfil: nombre + lo que tocás (Voz, Piano, Guitarra, Bajo, Batería, y "Otro" con texto).
4. Cada reunión tiene su banda: personas con voz, instrumento o voz + instrumento; arranca del perfil y se cambia por reunión.
5. Con la app instalada y cerrada llega un aviso cuando te agregan a una reunión y cuando cambia una reunión donde estás.
6. Desplazamiento automático en la canción, prender/apagar y velocidad.
7. Tocar un acorde muestra su diagrama para piano, guitarra o bajo, según tu instrumento en la reunión (o el del perfil).
- **En todas las fases:** las cuentas, roles (Dueño, Admin, Usuario), Revisiones, cargas, reuniones y PIN siguen funcionando igual. El modo demo y la copia de prueba no hablan con Google.

---

## a) Cada punto: cómo y qué riesgo

### 1. Sesión que no se cierra (primero)
**Cómo:** Google se usa **solo para probar quién sos, una vez**. Con ese ID token el motor crea **su propia sesión**: un código largo al azar (como una llave) que la app guarda. El motor guarda solo el *hash* de esa llave, con email, fecha de creación, último uso y dispositivo ("Android · Chrome"). Cada pedido manda la llave en vez del token de Google; el motor busca el email y saca el rol del registro maestro **como hoy** (si el Dueño te saca de admin, el cambio vale en el próximo pedido).
- Dura 60 días desde el último uso (se renueva sola). Máximo absoluto 1 año, y después Google otra vez.
- "Cerrar sesión" borra la llave en el teléfono y en el motor. El Dueño ve en Cuentas las sesiones abiertas de cada persona y puede cerrarlas.
- Dónde se guardan: un archivo `sesiones.json` **por iglesia** (el motor atiende varias; una llave de una iglesia no sirve en otra) en su carpeta de datos (como `cargas.json`), con caché del motor (`CacheService`) para no leer el Drive en cada pedido. **No** en la planilla.
- Las acciones con PIN de reunión siguen igual: la llave reemplaza al token de Google, no al PIN.
- La app: quita la cuenta regresiva de 1 h; al abrir, si hay llave, ya estás adentro (sin red: se asume adentro y se revisa al volver la conexión).
- "Que se sienta como entrar a la app": pantalla propia "Entrar al Cancionero" con un solo botón "Continuar con Google"; después, nunca más. Se prueba **One Tap / entrar automático** de GIS para que la primera vez sea un toque.
- **Transición:** las sesiones de hoy (token de Google guardado) se cambian solas por una llave la primera vez que la app nueva abre con un token todavía válido; si venció, se pide entrar una vez más. Hasta el 24-12-2026 inclusive el motor acepta **las dos cosas** (token de Google o llave), así una app vieja en caché no se rompe.

**Riesgo:** alto si se hace mal (es la puerta de todo), bajo para los datos.
- Robar la llave del teléfono = entrar como esa persona hasta que se cierre. Se mitiga: llave larga, solo el hash en el servidor, cierre remoto por el Dueño, HTTPS siempre.
- **iPhone:** la app instalada (pantalla de inicio) tiene su almacenamiento **separado de Safari** y **exento del borrado de 7 días** de WebKit (comprobado en la doc de WebKit). Hay que entrar una vez dentro de la app instalada aunque ya se haya entrado en Safari. No usar cookies escritas por JavaScript (esas sí vencen a los 7 días en iOS): usar `localStorage`/IndexedDB.
- Apps Script: escribir `sesiones.json` en cada pedido sería lento; se escribe el "último uso" como mucho una vez por día por sesión, con `LockService`.
- Google Sign-In dentro de la app instalada en iPhone a veces abre una ventana aparte: **no comprobado**, se prueba en la fase 1.

### 2. Publicar en Google (pasar de Prueba a Producción)
**Qué se pide hoy a los usuarios:** solo identidad (`openid`, email, perfil). Son permisos **no sensibles**. Los permisos de Drive los usa el motor como dueño y **no se le piden a nadie**.
**Cómo:** en Google Cloud → "Público" (Audience) → "Publicar app". Con solo permisos básicos **no hace falta verificación de Drive** (esa es la cara y lenta, con evaluación de seguridad para permisos restringidos).
- Doc de Google (comprobado): en modo Prueba solo entran los "usuarios de prueba" (tope 100); una página dice que con solo nombre/email/perfil esa restricción no aplica, otras dicen que sí. **Por eso conviene publicar igual**: sacamos la duda.
- Al publicar, Google puede pedir **verificación de marca** solo si se muestra logo o nombre en la pantalla de Google. Para eso piden: página de inicio, política de privacidad y (si se quiere) términos, en un **dominio verificado** que sea tuyo. Opción mínima: sin logo, solo nombre "Cancionero", y la política de privacidad en una página del mismo sitio.
- **Achicar permisos:** ya están al mínimo del lado usuario. Del lado motor (`drive` completo) no afecta la publicación porque no es una pantalla que vean los usuarios; no se toca.
- Plazos (doc de Google, no comprobado el tiempo real): verificación de marca 2-3 días hábiles; la de permisos sensibles semanas. No la necesitamos.

**Riesgo:** bajo para lo que funciona. Si el client ID cambia, se rompe el login: **no se cambia**, se publica el mismo proyecto.

### 3. Perfil básico
**Cómo:** en Ajustes → "Mi perfil": nombre (arranca con el de Google) y lo que tocás (casillas: Voz, Piano, Guitarra, Bajo, Batería, Otro + texto). Se guarda en el motor (`perfiles.json` por iglesia, por email). Sin foto, sin tipos de voz.
**Riesgo:** bajo. Solo agrega datos. La pestaña Cuentas puede mostrar el nombre del perfil.

### 4. Quién toca en cada reunión
**Cómo:** en editar reunión, sección "Banda": lista de personas (de las cuentas que entraron) con chips Voz / instrumento. Al agregar a alguien se copian los de su perfil; se cambian solo para esa reunión. Se guarda dentro de la reunión (`r.banda = [{ email, nombre, voz: true, inst: ['Guitarra'] }]`). Se ve en la reunión (lectura) para todos.
- También se puede agregar a alguien **sin cuenta** (solo nombre), para no dejar afuera a nadie; ese no recibe avisos.
- Quién la edita: el que puede editar la reunión hoy (PIN del director o admin). Sin cambios en eso.
**Riesgo:** medio. Toca el formato de la reunión: las reuniones viejas no tienen `banda` y tienen que seguir abriendo igual (campo opcional). Hay que revisar impresión, historial y el guardado sin conflictos (dos personas editando).

### 5. Avisos en el celular con la app cerrada
**Qué se puede (doc oficial comprobada):**
- **Android (Chrome):** Web Push funciona con la app instalada o incluso sin instalar, con la app cerrada.
- **iPhone/iPad:** desde **iOS 16.4**, solo si la app está **agregada a la pantalla de inicio** (manifest con `display: standalone`, ya lo tenemos). El permiso se pide **solo al tocar un botón** ("Activar avisos"). Cada aviso que llega se tiene que mostrar (Safari quita el permiso si el service worker no muestra nada).
- No llegan avisos desde la app abierta en Safari común en iPhone.

**Servidor:** Web Push necesita firmar cada envío con una clave de curva elíptica (VAPID, ECDSA P-256) y cifrar el contenido. **Apps Script no tiene ECDSA** (solo firmas RSA), así que no alcanza solo. Alternativa más simple y gratis: **Firebase Cloud Messaging (FCM)**.
- La app se suscribe con el SDK web de Firebase y guarda su token en el motor (por email).
- El motor (Apps Script) manda los avisos a la **API HTTP v1 de FCM** con una cuenta de servicio: eso sí se puede porque usa firma RSA (`Utilities.computeRsaSha256Signature`) para sacar el token de acceso. FCM hace el Web Push a Chrome y a Safari.
- Plan B si FCM falla con iPhone: un Cloudflare Worker gratis con la librería `web-push` que el motor llama.
- Cuándo se avisa: al guardar una reunión, el motor compara la banda vieja con la nueva (te agregaron) y, si cambió canciones, tonos, fecha u hora, avisa a la banda. Se agrupan los cambios: como mucho un aviso cada 10 min por reunión.
**Riesgo:** medio. Agrega una pieza nueva (Firebase) y una clave de cuenta de servicio guardada en Script Properties. El service worker (`sw.js`) se toca: un error ahí afecta la app sin conexión. FCM con iPhone: **no comprobado en la doc** (la doc de FCM no menciona Safari explícitamente); se prueba al principio de esa fase y si falla se va al plan B.

### 6. Desplazamiento automático
**Hecho (v193, 10-12-2026):** ▶ en la fila de controles, pastilla abajo con 5 velocidades, pausa al tocar, se detiene al final y al cambiar de canción, pantalla encendida mientras corre.
**Cómo:** botón ▶ en la canción (Cantante y Músico). Baja la pantalla suave a velocidad elegida (5 niveles, o según BPM y duración si los hay). Pausa al tocar la pantalla o al deslizar, sigue con otro toque. La velocidad se recuerda por canción en el teléfono. Usa la pantalla siempre encendida que ya existe.
**Riesgo:** bajo. Choca con: el ajuste automático del tamaño de letra, deslizar para pasar de canción, el pedal y el pie nuevo. Se prueba con todos. (Nota: la memoria del proyecto dice que antes se decidió **no** hacer autoscroll; ahora lo pedís, se respeta lo nuevo.)

### 7. Diagrama del acorde
**Hecho (v197, 10-12-2026):** hojita al tocar un acorde en Músico, Piano / Guitarra / Bajo, instrumento de la reunión → perfil → piano. Inventario en `referencia/acordes-inventario.md`.
**Cómo:** tocar un acorde abre una hojita con el diagrama:
- **Piano:** teclado de 2 octavas con las teclas del acorde marcadas (se calcula de las notas, no hace falta tabla).
- **Guitarra:** forma más común (tabla de posiciones abiertas y con cejilla por tipo de acorde: mayor, menor, 7, maj7, m7, sus2, sus4, add9, dim, aug, con bajo /X).
- **Bajo:** la fundamental (y la nota del bajo en /X) en el diapasón, con 1-2 posiciones.
- El acorde se lee con el lector de acordes que ya existe (`js/music.js`), ya transportado. Si un acorde es raro y no está en la tabla de guitarra, se muestran las notas.
- Hoy tocar un acorde no hace nada en modo lectura; en modo edición abre el editor: el diagrama **solo fuera de edición**.
**Riesgo:** bajo-medio. Toques sin querer al leer (se mitiga: hace falta un toque, no aparece al deslizar). Tamaño: tabla de guitarra chica, dibujada en SVG, sin librerías.

---

## b) Fases en orden

| # | Fase | Entra | Qué probás vos | Trabajo |
|---|---|---|---|---|
| 1 | **Sesión que no se cierra** | Llave propia del motor, `sesiones.json`, convivencia 2 semanas con el token de Google, pantalla "Entrar al Cancionero", cerrar sesión, cierre remoto por el Dueño en Cuentas | Entrar en Android e iPhone (app instalada); cerrar la app, reiniciar el teléfono, abrir al otro día: seguís adentro. Revisiones, cargar, editar Word, entrar a reunión sin PIN como admin. Cerrar sesión. Que el Dueño cierre la sesión de otro. Que un admin quitado pierda permisos. | Grande |
| 2 | **Publicar en Google** | Página de política de privacidad en el sitio, revisión de la pantalla de Google; **vos** publicás en la consola | Entrar con una cuenta que **no** está en usuarios de prueba, sin cartel de "no verificada". | Chico (código) |
| 3 | **Perfil** | Ajustes → Mi perfil (nombre + qué tocás), `perfiles.json`, nombre en Cuentas | Cargar perfil en dos teléfonos con la misma cuenta y ver que coincide. | Chico |
| 4 | **Banda por reunión** | Sección Banda en editar reunión, chips voz/instrumento, personas sin cuenta, vista en la reunión e impresión | Armar la banda de una reunión de PRUEBA; cambiar instrumento solo ahí; que el perfil no cambie; reuniones viejas abren igual. | Mediano |
| 5 | **Avisos** | Proyecto Firebase, botón "Activar avisos", suscripción, envío desde el motor al agregar a alguien o cambiar la reunión, agrupado | Con la app cerrada: te agrego a una reunión → llega aviso (Android y iPhone instalada). Cambio un tono → llega a la banda. Tocar el aviso abre la reunión. | Grande |
| 6 | **Desplazamiento automático** | Botón ▶, velocidades, pausa al tocar | Probar en Cantante y Músico, con pedal, deslizar y el pie de la reunión. | Chico |
| 7 | **Diagramas de acordes** | Hojita con piano, guitarra, bajo; instrumento de la reunión o del perfil | Tocar acordes comunes y raros, transportados, en los 3 instrumentos. | Mediano |

Cada fase: sube `VERSION` en `sw.js`, va a `desarrollo` con push, se prueba con PRUEBA solo leyendo salvo lo que la fase necesite escribir (sesiones, perfil, banda en una reunión de prueba).

## c) Lo que tenés que hacer vos (fuera del código)

**Antes de la fase 1:** nada.

**Fase 2 (publicar en Google):**
1. Decidir la URL de la política de privacidad (yo dejo la página escrita en el sitio; ver duda 3).
2. Si querés logo en la pantalla de Google: verificar el dominio en Google Search Console (solo si es un dominio tuyo; `github.io` no se puede verificar como tuyo). Recomendado: **sin logo**, así no hace falta.
3. Google Cloud → proyecto "Cancionero" → Google Auth Platform → **Branding**: nombre "Cancionero", email de soporte, página de inicio y política de privacidad (las URLs que dejemos).
4. **Data access / Permisos:** confirmar que solo figuran `openid`, `.../userinfo.email`, `.../userinfo.profile`. Si hay otros, sacarlos.
5. **Audience / Público:** "Publish app" → confirmar. Si Google pide verificación de marca, mandarla (2-3 días hábiles según Google).
6. Probar con una cuenta que no sea de prueba.

**Fase 5 (avisos):**
1. Entrar a console.firebase.google.com → "Agregar proyecto" → elegir el proyecto existente "Cancionero" (así no se crea otro) → sin Analytics.
2. Agregar una app **Web**; copiarme el objeto de configuración (no es secreto).
3. Cloud Messaging → Web Push certificates → "Generate key pair"; copiarme la **clave pública** (VAPID).
4. Configuración → Cuentas de servicio → "Generar nueva clave privada" (JSON). **No me la pegues en el chat**: la guardás vos en el motor de PRUEBA → Configuración del proyecto → Propiedades del script → `FCM_SA` = contenido del JSON. Yo te digo el nombre exacto.
5. En un iPhone con iOS 16.4 o más nuevo: instalar la app en la pantalla de inicio para probar.

**Cada fase:** desplegar el motor de PRUEBA cuando te lo pida (no lo subo yo).

## Decisiones del Dueño (09-12-2026)

1. Sesión: 60 días desde el último uso, tope 1 año.
2. Sin internet: te deja adentro y revisa al volver la conexión.
3. Política de privacidad: página simple dentro de la app, a nombre del Dueño. Se revisa en la fase 2.
4. Logo en la pantalla de Google: no por ahora; más adelante sí.
5. Instrumentos: Voz, Piano, Teclado, Guitarra acústica, Guitarra eléctrica, Bajo, Batería, Saxo, Trompeta, Otro.
6. Personas sin cuenta en la banda: sí, se agregan por nombre.
7. Arma la banda el director, que es quien crea la reunión (con su clave). Dueño y Admin también pueden.
8. Avisos: te agregan a una reunión; y en una reunión donde estás, cambios de canciones, tonos, fecha o banda.
9. Firebase: sí.
10. Desplazamiento: velocidad a mano, 5 velocidades, recuerda la última por canción. Se revisa al probarlo.
11. Guitarra: queda abierto; se define en la fase 7.
12. Si solo cantás: instrumento del perfil; si no tiene, piano.

## Fase 1 hecha (09-12-2026, v171)

- Motor: `motor/Sesiones.js` (llave `s1.…`, hash en `Datos/sesiones.json` por iglesia), acciones `entrar`, `salir`, `sesiones`, `cerrarSesion`; `tokenInfo_` acepta llave o token de Google (transición). Una llave que no vale da siempre el código `sesion`.
- App: `entrar` al volver de Google; las sesiones viejas se cambian solas por una llave; sin conexión sigue adentro; al abrir y al volver la red revisa el rol; "Cerrar sesión" borra la llave; el Dueño ve y cierra sesiones en Ajustes. Un error "no sos admin" ya no saca de la sesión.
- Tests: `node pruebas/sesiones.test.cjs` (crear, usar, renovar, vencer a los 60 días y al año, salir, Dueño cerrando la de otro, admin quitado, token de Google, corte).
- **Corte de la transición (decidido 10-12-2026):** la entrada directa con el token de Google se acepta **hasta el 24-12-2026 inclusive**; desde el 25-12-2026 (hora de Argentina) solo la llave, y Google sirve únicamente para `entrar`. Programado en el motor (`FIN_TOKEN_GOOGLE_`); quien tenga una sesión vieja sin cambiar a llave tendrá que entrar de nuevo una vez.
- v172 (10-12): en "Sesiones abiertas" la de este dispositivo aparece primera con "Este dispositivo" (el motor da su id al entrar y al revisar el rol); cerrar cualquiera pide confirmación.

## d) Dudas para decidir (respondidas arriba)

1. **Duración de la sesión:** ¿60 días desde el último uso, con tope de 1 año? (Recomendado.) ¿O sin tope?
2. **Sin internet al abrir:** ¿se asume que seguís adentro y se revisa al volver la red? (Recomendado: sí.)
3. **Política de privacidad:** ¿una página en el mismo sitio de la app (recomendado) o un Google Doc público? ¿A nombre de quién (vos, la iglesia)?
4. **Logo en la pantalla de Google:** ¿sin logo (recomendado, evita verificar dominio) o con logo?
5. **Instrumentos de la lista:** Voz, Piano, Guitarra, Bajo, Batería, ¿agregamos Teclado/Sintetizador, Guitarra eléctrica, Violín, Percusión, o "Otro" con texto alcanza?
6. **Personas sin cuenta en la banda:** ¿se permiten (solo nombre, sin avisos)? (Recomendado: sí.)
7. **Quién arma la banda:** ¿el que edita la reunión (PIN o admin), como hoy? ¿O cada uno puede anotarse/bajarse solo?
8. **Avisos:** ¿qué cambios avisan? Propuesta: te agregan o te sacan; cambian canciones, tonos, fecha u hora; no avisa por notas ni por el orden. ¿Avisos también al director?
9. **Firebase:** ¿OK sumar Firebase (gratis) al proyecto "Cancionero"? Es la única pieza nueva.
10. **Autoscroll:** ¿velocidad fija elegida a mano (5 niveles) o que intente calcularla con BPM? (Recomendado: a mano, se recuerda por canción.)
11. **Guitarra:** ¿mostrar una sola forma (la más común) o varias deslizando?
12. **Instrumento para el diagrama si en la reunión tenés voz + guitarra:** guitarra. ¿Y si solo voz? Propuesta: el primer instrumento del perfil; si no tenés ninguno, piano.

## Qué comprobé y qué no (doc oficial)

Comprobado:
- Modo Prueba limita a usuarios de prueba (tope 100); verificación solo necesaria para mostrar logo o para permisos sensibles/restringidos. Las páginas de Google se contradicen sobre si los permisos básicos quedan exentos en modo Prueba. ([Audience](https://support.google.com/cloud/answer/15549945), [Verificación de marca](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification), [FAQ](https://support.google.com/cloud/answer/9110914))
- Web Push en iPhone: iOS 16.4+, solo app en pantalla de inicio, permiso con un toque, cada push debe mostrar un aviso. ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [Apple](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers))
- App de pantalla de inicio en iOS exenta del borrado de 7 días; cookies escritas por JavaScript sí topeadas a 7 días. ([WebKit tracking prevention](https://webkit.org/tracking-prevention/))
- FCM HTTP v1 se autoriza con token OAuth de cuenta de servicio. ([FCM v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api))

No comprobado (se prueba al empezar la fase):
- FCM entregando a Safari/iOS en app instalada (la doc consultada no lo dice explícitamente).
- Google Sign-In dentro de la app instalada en iPhone (ventana aparte o no).
- Que Apps Script no tenga ECDSA: sale de la referencia de `Utilities` que conozco (solo RSA/HMAC); no la volví a abrir hoy.
- Tiempos reales de la verificación de marca.

## Fase 2 hecha (10-12-2026, v173)
- Página `privacidad.html` (responsable: el equipo del Cancionero; contacto: el email de soporte de la pantalla de Google), enlazada abajo de Ajustes y guardada para usar sin internet.
- Permisos: la app usa solo "Sign in with Google" (`google.accounts.id`), que pide `openid`, `email` y `profile`. Los permisos de Drive los usa el motor como dueño, nunca se piden a los usuarios.
- **Hecho por el Dueño (10-12-2026): la app está publicada en Google (pasó de Prueba a Producción).** Cualquier cuenta de Google puede entrar; los roles siguen saliendo del motor.

## Fase 3 hecha (10-12-2026, v174, motor de PRUEBA @89)
- "Mi perfil" en Ajustes (con sesión): nombre para mostrar (arranca con el de Google; vacío = vuelve al de Google) e instrumentos (Voz, Piano, Teclado, Guitarra acústica, Guitarra eléctrica, Bajo, Batería, Saxo, Trompeta, Otro; uno o varios).
- Se guarda en `Datos/perfiles.json` de cada iglesia, por email (motor/Perfiles.js). No toca la planilla, las cuentas ni los roles.
- El nombre del perfil reemplaza al de Google en Cuentas, Sesiones abiertas, avisos y Revisiones (cargas, pedidos, sugerencias), y en lo que se anota a nombre de la cuenta desde ahora.
- Tests: `node pruebas/sesiones.test.cjs` (guardar, leer, validar, otra iglesia, listas, nombre vacío, rol sin cambios).

## Fase 4 hecha (10-12-2026, v182, motor de PRUEBA @92)
- Editar reunión → "Banda": agregar personas eligiendo una cuenta (sin ver emails) o escribiendo un nombre; a alguien agregado por nombre se le puede elegir su cuenta después. Cada persona: Voz y/o instrumentos; con cuenta arranca con su perfil y se cambia solo para esa reunión. Se guarda sola, con las mismas reglas que editar la reunión (clave del director, Dueño o Admin).
- En la reunión: arriba de la lista, compacta (Voces / Instrumentos). Inicio sin cambios. Reuniones viejas sin banda; "Como la última vez" no la copia.
- Motor (motor/Banda.js): r.banda = [{ n, c, e, i }] dentro de la reunión. c = id opaco de la cuenta (desde la v366, con el secreto del motor); e = email, solo en el motor (la app nunca lo ve). a=bandaOpciones da las cuentas para elegir.
- Para la fase 5: `cuentasEnReunion_(r)` (emails de los que tienen cuenta). Para la fase 7: `instrumentosEn_(r, email o nombre)`.
- Tests: `node pruebas/banda.test.cjs`.

## Fase 5 hecha (10-12-2026, v185, motor de PRUEBA @95)
- Ajustes → "Notificaciones": interruptor (pide permiso al tocarlo). Sin soporte lo dice (iPhone: iOS 16.4+ y app en pantalla de inicio). Sin cuenta: pide entrar.
- Firebase proyecto `cancionero-516004`; config y clave pública en js/config.js; clave privada solo en Propiedades del script del motor de PRUEBA (`FCM_SA`). SDK 13.5.0 desde gstatic, solo al activar.
- Motor (motor/Push.js): tokens por cuenta en Datos/push.json (un celular = una cuenta, hasta 6 por cuenta). Al guardar una reunión: "Te agregaron a la banda." al nuevo; "Cambiaron las canciones / la fecha / la banda." al resto de la banda con cuenta. Nunca a quien editó (con clave, la app manda su sesión en `yo`). Agrupado (v186, motor @96): los cambios se juntan en Datos/pushcola.json y, con 3 minutos sin cambios en la reunión, sale UN aviso por persona con todo ("Cambiaron los tonos y la fecha."); lo manda el disparador por tiempo `avisosPendientes` (uno solo, se reprograma con cada cambio). "Te agregaron a la banda." sale enseguida.
- sw.js muestra el aviso y al tocarlo abre `#/reunion/<id>`.
- Tests: `node pruebas/push.test.cjs`. Al pasar a estable: poner `FCM_SA` también en el motor estable.
