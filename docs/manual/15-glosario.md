# 15. Glosario

[← Índice](README.md) · [Siguiente: Cómo seguir programando →](16-como-seguir-programando.md)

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
| **HASH_ESTABLE_** | Huella del id del proyecto estable: el motor sabe por él qué iglesias atiende (desde el pase; antes, `SOLO_PRUEBA`). |
| **conLock_** | El lock general de escrituras del motor (reentrante). |
| **fresco** | Parámetro `fresco=1`: pedir sin la caché de la planilla ("Actualizar", F5). |
| **Modo demo** | La app con datos simulados en el teléfono, sin motor (`?demo=1`). |
| **Copia de prueba** | Repo `cancionero-prueba`, siempre demo, mismo dominio (prefijo `prueba:`). |
| **SW** | Service worker (`sw.js`). |
| **FCM** | Firebase Cloud Messaging, las notificaciones. |
| **VAPID** | Clave pública web para las notificaciones (`CONFIG.vapid`). |
| **GSI** | Google Identity Services, el ingreso con Google en la app. |
| **clasp** | Herramienta de línea de comandos de Google para subir y desplegar Apps Script. |
