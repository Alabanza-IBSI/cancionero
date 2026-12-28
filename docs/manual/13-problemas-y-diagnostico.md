# 13. Problemas conocidos y diagnóstico

[← Índice](README.md) · [Siguiente: Historia y decisiones →](14-historia-y-decisiones.md)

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
| Este motor es solo de prueba… (`solo-prueba`) | Una iglesia sin `prueba: true`, o IBSI, pedida al motor de PRUEBA |
| Estamos trabajando en el cancionero… / No se guardó: hay una versión nueva… (`pase`) | El freno del pase (capítulo 12): propiedad `pase` del proyecto |
| El motor no tiene acceso a la carpeta… (`acceso`) | La carpeta no está compartida como editor con la cuenta dueña |
| Todavía no se importaron las canciones… (`sin-canciones`) | Falta `Datos/cancionero.json`: importar |
| Clave incorrecta. / Demasiados intentos… (`clave`, `bloqueo`) | 5 intentos → 10 min de bloqueo por reunión |
| El ingreso con Google no corresponde a esta app. | El token es de otro ID de cliente OAuth |
| Acción desconocida. (`accion`) | La app es más nueva que el motor: desplegar el motor |
