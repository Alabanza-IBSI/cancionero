# Herramientas del pase a estable

Temporales. No están en `motor/` a propósito: se suben al HEAD del proyecto que corresponde solo el rato en que se usan, se corren desde el editor y se sacan. No llevan datos de personas: los toman de PRUEBA al correr.

| Archivo | Proyecto | Qué hace |
|---|---|---|
| `Prueba.js` | PRUEBA | Limpieza del Registro, copia de los Word, freno, entrega de datos (`Datos/pase.json`), cambio a la copia, limpieza y apertura de la beta |
| `Migrar.js` | ESTABLE | Informe de diferencias, migración y verificación |
| `numero.mjs` | La PC | Le pone a la versión del pase el número que sigue al último publicado |

**Orden.** Antes que nada: P `verLimpieza` (se le muestra al Dueño) y `limpiarRegistro`; `verBorradas` y `limpiarBorradas`. Ensayo: P `entregarEnsayo` → E `crearEnsayo`, `informe`, `adelantarCanciones`, `migrar`, `verificar`.
El día: P `copiarWords` y E `adelantarCanciones` (antes, con la banda usando la app) → P `frenar` → E `ponerFreno`, `informe`, `migrar`, `verificar` → **confirma el Dueño** → E `abrir` → Pages → P `usarCopia`, `limpiarPrueba`, `abrirBeta`.

**Volver atrás.** Antes de `abrir`: P `soltar` y listo (PRUEBA no cambió). La planilla real se recupera de la copia de `Datos/Respaldos`.

`copiarWords` y `adelantarCanciones` se repiten hasta que digan que no falta nada. `migrar` revisa todo antes de escribir (si falla ahí, no cambió nada) y se puede repetir; si Google la corta mientras escribe la planilla, hay que restaurar el respaldo. Pruebas: `pase.test.cjs`.

## Guion del martes 29-12

P: proyecto de PRUEBA, archivo `Prueba`. E: "Cancionero ESTABLE", archivo `Migrar`.

**Antes, sin frenar a nadie** (hecho el 28-12: huella igual, IBSI registrada, 316 canciones y 296 Word copiados; el martes, solo repetir el punto 3)
1. E `borrarEnsayo`, `crearEnsayo`, `informe`: la huella tiene que seguir siendo `4c935043`. Después, `borrarEnsayo`.
2. E `registrarIBSI` (crea `Datos` en la carpeta real; pide el OK del Dueño).
3. E `adelantarCanciones` y P `copiarWords`, hasta "faltan 0".
4. **Número de la versión.** (Hecho el 28-12: v345, PRUEBA @213, ESTABLE @3; se repite solo si se publica algo más.) `git fetch`, sumar `desarrollo` si hubo publicaciones, `node pase/numero.mjs` y la prueba `pase`. Subir el motor a PRUEBA **sin `Prueba.js`**, desplegarlo, anotarlo en `versionMotor.prueba` y volver a subir `Prueba.js`. Sin esto la beta dejaría guardar a la app de la banda: el motor @211 aceptaba desde la v340, que ya es la de la banda. Si después se publica algo más antes del pase, se repite.
5. **`Migrar.js` cambió el 28-12** (`abrir` deja puesto `avisosEnsayo`): subirlo al HEAD de ESTABLE, con el OK del Dueño. No hace falta desplegar.
6. **Permiso de Pages.** Revisado el 28-12: el entorno `github-pages` acepta solo `desarrollo` y `gh-pages`; con `main` GitHub puede rechazar la publicación. Volver a mirarlo: `gh api repos/Alabanza-IBSI/cancionero/environments/github-pages/deployment-branch-policies --jq '.branch_policies[].name'`. Si falta `main`, con el OK del Dueño: `gh api -X POST repos/Alabanza-IBSI/cancionero/environments/github-pages/deployment-branch-policies -f name=main`. No cambia lo publicado. `desarrollo` se queda en la lista, por si hay que volver atrás.

**20:00**
1. P `frenar` → E `ponerFreno`, `informe`, `migrar`, `verificar`. Si el informe dice "OJO", borrar esas filas de Canciones de PRUEBA y repetirlo antes de `migrar`.
2. El Dueño confirma → E `abrir`.
3. `pase-estable` a `main` (avance directo) → comprobar que `main` está permitida ("Antes", punto 6) → Pages a `main` → comprobar v1.0.0 en …/cancionero/ → `desarrollo`.
4. El Dueño entra a la alpha, mira y guarda algo.

**Después**
1. P: propiedad `pase-quedan`, `copiarWords`, `usarCopia`, `limpiarPrueba`, `abrirBeta`. Comprobar que un pedido de guardado con la versión anterior a la del pase contesta `pase`.
2. Subir a `cancionero-beta`, encender su Pages y probar las notificaciones.
3. Sacar `Prueba` y `Migrar` de los HEAD. Activadores (los tres de ESTABLE) y ejecuciones, 48 h.

**Cuentas de la beta.** `pase-quedan` solo dice qué sesiones de PRUEBA no se cierran al limpiar; no es una lista de permitidos. Los emails van en esa propiedad del proyecto, nunca en el repo. **Sumar a alguien después:** pasarle el link de la beta; entra con Google y activa las notificaciones en Ajustes. Para que sea Administrador, el Dueño lo nombra en la beta (Ajustes → Usuarios). No se repite nada del pase. Lo mismo al revés: cualquiera con el link puede entrar.
