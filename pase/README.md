# Herramientas del pase a estable (v340)

Temporales. No están en `motor/` a propósito: se suben al HEAD del proyecto que corresponde solo el rato en que se usan, se corren desde el editor y se sacan. No llevan datos de personas: los toman de PRUEBA al correr.

| Archivo | Proyecto | Qué hace |
|---|---|---|
| `Prueba.js` | PRUEBA | Limpieza del Registro, copia de los Word, freno, entrega de datos (`Datos/pase.json`), cambio a la copia, limpieza y apertura de la beta |
| `Migrar.js` | ESTABLE | Informe de diferencias, migración y verificación |

**Orden.** Antes que nada: P `verLimpieza` (se le muestra al Dueño) y `limpiarRegistro`; `verBorradas` y `limpiarBorradas`. Ensayo: P `entregarEnsayo` → E `crearEnsayo`, `informe`, `adelantarCanciones`, `migrar`, `verificar`.
El día: P `copiarWords` y E `adelantarCanciones` (antes, con la banda usando la app) → P `frenar` → E `ponerFreno`, `informe`, `migrar`, `verificar` → **confirma el Dueño** → E `abrir` → Pages → P `usarCopia`, `limpiarPrueba`, `abrirBeta`.

**Volver atrás.** Antes de `abrir`: P `soltar` y listo (PRUEBA no cambió). La planilla real se recupera de la copia de `Datos/Respaldos`.

`copiarWords` y `adelantarCanciones` se repiten hasta que digan que no falta nada. `migrar` revisa todo antes de escribir (si falla ahí, no cambió nada) y se puede repetir; si Google la corta mientras escribe la planilla, hay que restaurar el respaldo. Pruebas: `pase.test.cjs`.
