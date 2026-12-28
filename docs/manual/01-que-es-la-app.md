# 1. Qué es la app y para qué

[← Índice](README.md) · [Siguiente: Arquitectura →](02-arquitectura.md)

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
| Link | https://alabanza-ibsi.github.io/cancionero/ (GitHub Pages desde `desarrollo`, SPEC §0 del 30-11) | Mismo repo; ver [capítulo 12](12-pasar-a-estable.md) |
| Motor | Despliegue "prueba" (`CONFIG.motor.prueba`), versión `@211` al 28-12-2026 (`js/config.js` → `versionMotor`) | Despliegue "estable", versión `@2`, sin tocar (PENDIENTES.md) |
| Iglesia | "Cancionero PRUEBA": copia de la planilla de IBSI en el Drive del dueño; **lee y escribe la carpeta "Letra y Acordes" real de IBSI** (autorizado el 01-12-2026) | IBSI MAS, datos reales; se registra con `registrarIBSI()` recién al pasar a estable |
| Candado | `iglesia_` en `motor/Config.js`: el motor solo atiende iglesias con `prueba: true` y nunca la carpeta de IBSI | El proyecto ESTABLE (`HASH_ESTABLE_`) no atiende iglesias de prueba (desde el pase) |

`js/config.js` elige el entorno por la dirección (desde el pase, [capítulo 12](12-pasar-a-estable.md)). La regla de trabajo (SPEC §0.1): **nada a `main`, ni a la planilla o el Drive de IBSI, sin pedido explícito del Dueño.**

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
