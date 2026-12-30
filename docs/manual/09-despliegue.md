# 9. Despliegue sin Claude

[← Índice](README.md) · [Siguiente: Cuentas y consolas →](10-cuentas-y-consolas.md)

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
| `main` | **Alpha**, la app de la banda. Solo con pedido del Dueño. | GitHub Pages: https://alabanza-ibsi.github.io/cancionero/ |
| `desarrollo` | Todo el trabajo diario. Un push acá no publica nada. | **Beta**, al subirla al repo `cancionero-beta`: https://alabanza-ibsi-beta.github.io/cancionero-beta/ |
| `prueba-cargar`, `prueba-guia` | Ramas de prueba ya pasadas enteras a `desarrollo` (PENDIENTES.md). `prueba-guia` está publicada en el repo aparte `cancionero-prueba`. | — |
| `prototipos-diseno` | Prototipos de diseño en pausa. **No borrar** (el Dueño los quiere retomar). | — |


## 9.3 Cómo publica GitHub Pages

**Desde el 28-12-2026 Pages sirve `main` (la alpha); la beta se publica con `git push https://github.com/alabanza-ibsi-beta/cancionero-beta.git desarrollo:main`.** Lo que sigue es de antes: GitHub Pages servía **la rama `desarrollo`** del repo `Alabanza-IBSI/cancionero` (SPEC §0, 30-11-2026) [SIN VERIFICAR la pantalla de Settings → Pages: no se ve desde el repo]. Cada `git push` a `desarrollo` publica en uno o dos minutos. El archivo `.nojekyll` evita el procesado con Jekyll. GitHub Pages cachea unos 10 minutos; por eso `sw.js` pide los `.json` con `cache: 'no-cache'` y los archivos de la versión nueva con `cache: 'reload'`.

**Antes de cada push que cambie la app, subí `VERSION` en `sw.js`** (formato `vNNN-AAAA-MM-DD`; la primera es la de la beta, la segunda la de la alpha: solo la de la app que se publica). Sin eso, los celulares no se enteran de la versión nueva. Regla de SPEC §0 (05-12-2026) y de la memoria del proyecto.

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

Para volver atrás: repetir el último con el número de versión anterior. **Antes de desplegar estable, ver el capítulo 12** (desde el pase el estable va en su propio proyecto de Apps Script, con el mismo código).

## 9.5 Qué versión lleva cada cosa

| Qué | Dónde | Cuándo se sube | Al 25-12-2026 |
|---|---|---|---|
| Versión de la app | `VERSION` en `sw.js`, una por app | **Cada** publicación que cambia la app (aunque sea CSS o texto) | `v312-2026-12-25` |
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

- Abrir https://alabanza-ibsi.github.io/cancionero/ después del push (esperá a que GitHub Pages publique). La app instalada baja la versión nueva sola y la aplica al abrirla después de cerrarla del todo: se ve en Ajustes.
- Para probar algo local en el celular en la misma red Wi-Fi: `serve` muestra la dirección de red (`http://192.168.x.x:5173`). En `http` que no es `localhost` no hay service worker ni notificaciones, y el demo usa un hash simple para la clave (`datasource.js`, "contexto no seguro").
- Medidas habituales de revisión: 375 y 412 px de ancho, claro y oscuro, en los tres temas (PENDIENTES.md).
