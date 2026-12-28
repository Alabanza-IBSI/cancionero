// Genera docs/manual/03-mapa-del-repositorio.md desde `git ls-files`. Falla si algún archivo no tiene descripción.
const { execSync } = require('child_process'), fs = require('fs');
const repo = process.argv[2];
const files = execSync('git -c core.quotepath=off ls-files', { cwd: repo, encoding: 'utf8' }).trim().split('\n');

const SKILL = {
  'animate': 'construir una animación desde cero', 'animate-expo': 'animaciones en React Native/Expo (no se usa en esta app)',
  'animation-performance': 'animaciones dentro del presupuesto de cuadros', 'animation-vocabulary': 'glosario de efectos de movimiento',
  'apple-design': 'criterios de diseño y movimiento estilo Apple', 'ask-emil': 'preguntas de diseño al estilo de Emil Kowalski',
  'ask-sonner': 'guía de la librería Sonner (no se usa en esta app)', 'break-ui': 'probar la interfaz con datos extremos',
  'choreograph': 'coordinar varias animaciones juntas', 'emil-design-eng': 'pulido de interfaz y animaciones',
  'find-animation-opportunities': 'buscar lugares que podrían animarse', 'gestures': 'gestos de arrastrar y deslizar',
  'impeccable': 'revisión y pulido de diseño (pbakaus/impeccable), con scripts y hooks propios', 'improve-animations': 'auditoría de animaciones',
  'learn-taste': 'aprender preferencias visuales', 'mobile-native': 'detalles para que la web se sienta app nativa',
  'pick-ui-library': 'elegir librería de interfaz', 'prototype': 'armar prototipos rápidos', 'remove-animations': 'sacar animaciones de más',
  'review-animations': 'revisar animaciones existentes', 'write-swift': 'escribir Swift (no se usa en esta app)',
};
const D = {
  '.codex/hooks.json': 'Hooks de Codex (otro asistente de IA): después de editar y al terminar corre el script de `impeccable` si existe. No lo usa la app.',
  '.gitignore': 'Lo que git no sube: `node_modules/`, `.env`, `*.local`, `.clasp.json`, `.clasprc.json`, `.playwright-mcp/`, archivos locales de `.impeccable/`.',
  '.impeccable/config.json': 'Configuración del detector de `impeccable` (límites y reglas ignoradas, por ejemplo fuentes de los temas). Solo herramienta de diseño.',
  '.impeccable/design-full.md': 'Sistema de diseño completo (tokens de Zafiro, Escenario y Cuaderno, claro y oscuro). Lo cita SPEC §0 (v81). Complementa `DESIGN.md`.',
  '.nojekyll': 'Archivo vacío: le dice a GitHub Pages que no procese el sitio con Jekyll (sirve los archivos tal cual).',
  'CLAUDE.md': 'Instrucciones para Claude Code en este proyecto: responder en español, conciso, y subir `CONV_V` al cambiar el conversor.',
  'DESIGN.md': 'Mapa del diseño visual (tokens, colores, tipografías). Detalle en `.impeccable/design-full.md`.',
  'PENDIENTES.md': 'Estado del proyecto y lo que falta: pruebas en el celular, tareas del Dueño en Drive y Word, errores conocidos, pasos para pasar a estable. Se lee junto con SPEC §0.',
  'README.md': 'Presentación de tres renglones; remite a `referencia/SPEC.md`.',
  'css/app.css': 'Todos los estilos de la app. En `:root` están los tokens del tema Zafiro (claro y oscuro): colores, fuentes, tamaños, radios, sombras. Ningún color va escrito a mano fuera de los tokens (SPEC §0).',
  'css/temas.css': 'Tokens de los temas Escenario y Cuaderno (se activan con `data-estilo` en `<html>`). Solo variables: el resto de los estilos es el de `app.css`.',
  'data/songs.json': 'Canciones de ejemplo del modo demo (formato Song, el mismo del motor). Lo lee `LocalDataSource` (`js/datasource.js`).',
  'icons/icon-192.png': 'Ícono 192×192 (manifest, apple-touch-icon y notificaciones).',
  'icons/icon-512.png': 'Ícono 512×512 del manifest.',
  'icons/icon.svg': 'Ícono vectorial (favicon y manifest).',
  'icons/maskable-512.png': 'Ícono "maskable" para Android (el sistema lo recorta en círculo o redondeado).',
  'index.html': 'Única página de la app. Carga fuentes, `css/`, define `window.TEMAS` (Escenario, Cuaderno) y aplica tema y modo antes de pintar; arma encabezado, `<main id="app">`, barra de estado, barra de pestañas y toast; carga `js/app.js` como módulo. Tiene el prefijo `prueba:` para la copia de prueba.',
  'manifest.webmanifest': 'Manifest de la PWA: nombre, colores, íconos, `start_url`/`scope` relativos y `share_target` (Compartir → Cancionero, parámetros `st`, `sx`, `su`).',
  'privacidad.html': 'Política de privacidad (pedida por Google al publicar el ingreso con Google). Enlazada desde Ajustes. Está en `FILES` de `sw.js`.',
  'skills-lock.json': 'Lista de las skills de IA instaladas en `.agents/skills` y `.claude/skills`, con su repositorio de origen y commit. No lo usa la app.',
  'sw.js': 'Service worker: `VERSION` (sube en cada publicación), caché del shell (`FILES`), estrategias de red, mensaje `version` para Ajustes, y notificaciones push (`push`, `notificationclick`).',
  'js/acordes-guitarra.js': 'Tabla `GUITARRA` de posiciones de guitarra, recorte de chords-db (licencia MIT, copiada en el encabezado del archivo).',
  'js/acordes.js': 'Diagrama del acorde: lee el acorde (`leerAcorde`), sus notas, el voicing de piano a dos manos, bajo y guitarra, y los dibuja en SVG. Funciones puras.',
  'js/apidatasource.js': 'Clase `ApiDataSource`: todos los pedidos al motor (`_get`, `_post`, `a=todo`), copia en `localStorage` y reintento si el motor está ocupado.',
  'js/app.js': 'Toda la interfaz (≈4100 renglones): estado, navegación, pantallas, hojas, reuniones, edición, carga de canciones, Ajustes, notificaciones, impresión, deslizar, desplazamiento automático y arranque.',
  'js/config.js': 'Configuración pública: entorno, URL de los motores, ID de cliente OAuth, `versionMotor`, `firebase`, clave pública VAPID e iglesia por defecto.',
  'js/datasource.js': 'Interfaz de datos (comentada arriba), `ClaveError` y `LocalDataSource` (modo demo: todo en `localStorage`).',
  'js/demo.js': 'Datos simulados del modo demo: reuniones de ejemplo (clave 1234), links, notas y novedades.',
  'js/grupos.js': 'Listas fijas por id: `CONSERVA` (Word que se muestran aunque no estén en el tono original), `OCULTAS` y `TITULOS` (título con que se muestra un Word).',
  'js/limpiar.js': '`limpiarSitio`: limpia lo copiado de La Cuerda, Cifra Club y Ultimate Guitar antes de "Pegar todo".',
  'js/music.js': 'Teoría musical: tonos, transporte, cifrados (C, Do, grados), tonos por parte (`tonosDelItem`) y tono sugerido (`sugerirTono`).',
  'js/pegar.js': '`partirCancion`: texto pegado → partes del armador, con las mismas reglas de títulos que el conversor de Word.',
  'js/prefijo.js': 'Si la página está en `/cancionero-prueba/`, agrega `prueba:` a las claves `cancionero…` de `localStorage`. Se importa primero en `app.js`.',
  'js/songs.js': 'Lógica de canciones sin DOM: bloques, variantes, arreglo por defecto, "orden modificado", líneas a mostrar, búsqueda, historial y tonos tocados.',
  'js/texto.js': 'Una parte como texto (acordes arriba de la letra) ida y vuelta: `lineasATexto`, `textoALineas`, `chordy`, `limpiarPegado`, `juntarAcordes`, `cambiosAlGuardar`.',
  'js/vista-tema.js': 'Datos fijos de la vista previa de temas: la canción "Tu amor por mi" y una reunión de ejemplo (ids `vista-…`).',
  'motor/Api.js': '`doGet`/`doPost`: lista de acciones, formato de respuesta y tiempos (`ms`, `t`).',
  'motor/Avisos.js': 'Avisos para el Dueño en `Datos/avisos.json`.',
  'motor/Banda.js': 'Banda de cada reunión: opciones (cuentas sin email), validación, ids opacos de cuenta.',
  'motor/Borrar.js': 'Borrar canciones (Word a la papelera o carga marcada "borrada") y pedidos de borrar (`Datos/pedidos.json`).',
  'motor/Cargas.js': 'Canciones cargadas desde la app (`Datos/cargas.json`): publicar, revisiones, aprobar, rechazar.',
  'motor/Config.js': 'Registro de iglesias (propiedad `IGLESIAS`), candado por proyecto (`HASH_ESTABLE_`), freno del pase (`revisarPase_`), funciones de puesta en marcha que se corren a mano y el disparador diario.',
  'motor/Convertir.js': 'Conversor de Word: lee el .docx como ZIP y arma `{ tono, lineas }` (capítulo 6).',
  'motor/Cuentas.js': 'Pestaña Cuentas de la planilla y `nombrarAdmin`.',
  'motor/Editar.js': 'Editar letra y acordes desde la app (guardar en el mismo Word), renombrar y sugerencias de Usuarios.',
  'motor/Importar.js': 'Importación de los Word por tandas; `CONV_V` y `LECTOR_V`; correcciones del admin.',
  'motor/Links.js': 'Links de YouTube/Spotify con dueño y pedidos de cambio.',
  'motor/Perfiles.js': 'Perfil (nombre e instrumentos) en `Datos/perfiles.json`; nombres en listas.',
  'motor/Planilla.js': 'Escribir en la pestaña Canciones (la app alimenta la planilla) y datos de Usuarios a revisión.',
  'motor/Push.js': 'Notificaciones por Firebase Cloud Messaging: tokens, cola agrupada, disparador y envío.',
  'motor/README.md': 'Notas del motor: entornos, cómo desplegar con clasp, puesta en marcha. Tiene los IDs de despliegue (públicos por diseño, ver capítulo 10).',
  'motor/Seguridad.js': 'Clave de 4 números (hash con sal, bloqueo), roles, verificación de tokens de Google y llaves, corte del token directo.',
  'motor/Sesiones.js': 'Sesiones de 60 días ("llave" `s1.…`) en `Datos/sesiones.json`.',
  'motor/Store.js': 'Acceso a datos: caché, `Datos/`, planilla, reuniones, lock `conLock_`, datos de canciones, novedades, playlist, notas privadas.',
  'motor/Tonos.js': 'Tono por parte, Modulante, partes de una reunión al día con la canción, tonos tocados. Sin APIs de Google: se prueba con Node.',
  'motor/Word.js': 'Arma el .docx (formato de los Word de la iglesia) para cargas aprobadas.',
  'motor/appsscript.json': 'Manifest del proyecto de Apps Script: zona horaria, servicio avanzado Drive v3, Web App (ejecuta como el dueño, acceso anónimo) y permisos OAuth.',
  'pruebas/acordes.test.mjs': 'Tests de `js/acordes.js` (cada acorde de los Word da su dibujo).',
  'pruebas/banda.test.cjs': 'Tests de `motor/Banda.js` sobre datos falsos.',
  'pruebas/canciones-prueba.json': 'Canciones reales de PRUEBA (formato Song) que usan `conversor.test.mjs` y `tonos.test.mjs`.',
  'pruebas/conversor.test.mjs': 'Tests del conversor (`motor/Convertir.js`) y de que `js/pegar.js`/`js/texto.js` coincidan con él.',
  'pruebas/limpiar.test.mjs': 'Tests de `js/limpiar.js` con copias reales e inventadas.',
  'pruebas/links.test.cjs': 'Tests de `motor/Links.js`.',
  'pruebas/notas.test.cjs': 'Tests de las notas "Solo para mí" (`motor/Store.js`).',
  'pruebas/persistencia.test.cjs': 'Tests de que lo guardado en un pedido se lee en otro (caché sin copias viejas, banda, avisos).',
  'pruebas/planilla.test.cjs': 'Tests de `motor/Planilla.js` con una planilla falsa en memoria.',
  'pruebas/push.test.cjs': 'Tests de `motor/Push.js` (a quién, texto, agrupado, tokens).',
  'pruebas/sesiones.test.cjs': 'Tests de `motor/Sesiones.js` y del corte del token de Google.',
  'pruebas/tonos.test.mjs': 'Tests de tonos por parte (`js/music.js`) y comparación con `motor/Tonos.js`.',
  'referencia/PLAN-cargar.md': 'Plan de "cargar desde páginas" (La Cuerda, Cifra Club, Ultimate Guitar). Ya implementado (v165).',
  'referencia/PLAN-usuarios.md': 'Plan por fases de usuarios: sesión, perfil, banda, avisos, desplazamiento, diagramas.',
  'referencia/SPEC.md': 'Especificación completa. §0 es el registro de decisiones con fecha: se lee primero.',
  'referencia/acordes-inventario.md': 'Inventario de los acordes de los Word y reglas de piano (§0) para los diagramas.',
  'referencia/agrupacion-por-tono.md': 'Cómo se agrupan las versiones que solo cambian de tono (histórico; hoy lo hace `armarGrupos`).',
  'referencia/correcciones-word.md': 'Lista de correcciones pendientes en los Word de "Letra y Acordes".',
  'referencia/mediciones.md': 'Mediciones cerradas de animaciones y velocidad (v75-v80).',
  'referencia/planilla-pendientes.md': 'Pendientes de la planilla de PRUEBA (títulos e intérpretes).',
  'referencia/revision-canciones-2026-11-28.md': 'Revisión de las canciones contra sus Word (28-11-2026): acordes no válidos y paréntesis.',
  'referencia/tareas-drive.md': 'Tareas a mano en el Drive (Word repetidos, ocultos, sin intérprete).',
  'referencia/datos/res_limpio.csv': 'Tabla canción|intérprete|tono|bpm|fuente|confianza usada para completar datos de la planilla (material de trabajo).',
  'referencia/archivo/convert.py': 'Conversor original en Python; `motor/Convertir.js` es su port. Ya no se usa.',
  'referencia/archivo/prototipo.html': 'Prototipo inicial de la app (referencia visual y funcional de SPEC). Ya no se usa.',
  'referencia/archivo/songs.json': 'Canciones del prototipo. Ya no se usa.',
  'referencia/archivo/propuestas/README.md': 'Explica las tres direcciones visuales propuestas (28-11-2026).',
  'referencia/archivo/propuestas/maqueta.html': 'Maqueta estática de las propuestas visuales (`?d=1|2|3&p=lista|cancion|reunion`).',
};
const PFX = [
  [/^docs\/manual\/(\d\d-.+|README)\.md$/, m => `Manual del programador: ${m[1] === 'README' ? 'índice y cómo usarlo' : 'capítulo ' + m[1]}.`],
  [/^docs\/MANUAL-PROGRAMADOR\.pdf$/, () => 'Manual del programador en PDF (lo arma `docs/manual/herramientas/pdf.js`).'],
  [/^docs\/MANUAL-PROGRAMADOR-completo\.md$/, () => 'Manual del programador en un solo archivo (lo arma `docs/manual/herramientas/juntar.js`).'],
  [/^docs\/manual\/herramientas\/(mapa-repo|juntar|verificar|pdf)\.js$/, m => ({ 'mapa-repo': 'Genera el capítulo 3 desde `git ls-files`; falla si un archivo no tiene descripción.', juntar: 'Arma el manual en un solo archivo.', verificar: 'Revisa links internos, anclas y que no haya secretos en el manual.', pdf: 'Genera `docs/MANUAL-PROGRAMADOR.pdf` (A4, portada, índice con páginas) con Paged.js y Edge/Chrome; instala lo necesario fuera del repo.' })[m[1]]],
  [/^\.(agents|claude)\/skills\/([^/]+)\//, (m) => `Skill de IA "${m[2]}" (${SKILL[m[2]] || 'herramienta de diseño'}). Copia idéntica en \`.agents/skills\` (para Codex) y \`.claude/skills\` (para Claude Code). No la usa la app.`],
  [/^referencia\/archivo\/propuestas\/(\d)-([a-z-]+?)-(cancion|lista|reunion)-(claro|oscuro)\.png$/, m => `Captura de la propuesta ${m[1]} (${m[2]}), pantalla ${m[3]}, ${m[4]}.`],
  [/^referencia\/capturas\/tokens\/(antes|despues)\/(claro|oscuro)-\d+-(.+)\.png$/, m => `Captura ${m[1]} de pasar el diseño a tokens (v81): ${m[3]}, ${m[2]}.`],
  [/^referencia\/capturas\/que-version\/(.+)\.png$/, m => `Captura de la vieja hoja "¿Qué versión?" (reemplazada en v75): ${m[1]}.`],
  [/^referencia\/capturas\/(\d+-.+)\.png$/, m => `Captura de pantalla de referencia: ${m[1]}.`],
  [/^referencia\/ejemplos-cargar\/(.+)\.txt$/, m => `Texto real copiado de una página de acordes (${m[1]}); lo usa \`pruebas/limpiar.test.mjs\`.`],
  [/^pruebas\/ejemplos-inventados\/(.+)\.txt$/, m => `Ejemplo inventado de página de acordes (${m[1]}) para \`pruebas/limpiar.test.mjs\`.`],
];
const desc = f => { if (D[f]) return D[f]; for (const [re, fn] of PFX) { const m = re.exec(f); if (m) return fn(m); } return null; };
const falta = files.filter(f => !desc(f));
if (falta.length) { console.error('SIN DESCRIPCIÓN:\n' + falta.join('\n')); process.exit(1); }

const grupos = {};
files.forEach(f => { const g = f.includes('/') ? f.split('/').slice(0, f.startsWith('.') ? 1 : (f.split('/').length > 2 ? 2 : 1)).join('/') : '(raíz)'; (grupos[g] = grupos[g] || []).push(f); });
let md = `# 3. Mapa del repositorio

[← Índice](README.md)

Lista generada con \`git ls-files\` el 11-12-2026 (rama \`desarrollo\`, commit de la v210): **${files.length} archivos**. Cada uno aparece una vez, con qué hace y de qué depende. Para volver a generarla, ver [capítulo 16](16-como-seguir-programando.md#mantener-este-manual).

## Dependencias entre archivos de la app

\`\`\`
index.html ──► css/app.css, css/temas.css, manifest.webmanifest, js/app.js (módulo)
js/app.js ──► prefijo.js, datasource.js, apidatasource.js, config.js, demo.js, music.js, texto.js,
              songs.js, grupos.js, vista-tema.js, acordes.js, pegar.js, limpiar.js
js/apidatasource.js ──► datasource.js (ClaveError)
js/acordes.js ──► acordes-guitarra.js
js/pegar.js / js/texto.js / js/music.js  ← espejan reglas de motor/Convertir.js y motor/Tonos.js
sw.js ──► lista FILES (todo lo de arriba + íconos + data/songs.json + privacidad.html)
\`\`\`

El motor (\`motor/*.js\`) es un solo proyecto de Apps Script: todos los archivos comparten el mismo espacio global (no hay \`import\`). \`Api.js\` llama a funciones de todos los demás.

## Carpetas ignoradas por git que importan

| Carpeta / archivo | Qué es | ¿Hace falta? |
|---|---|---|
| \`motor/.clasp.json\` | Le dice a clasp qué proyecto de Apps Script es (\`scriptId\`). Ignorado por \`.gitignore\`. | **Sí** para desplegar. Se crea con \`clasp clone <scriptId> --rootDir motor\` (capítulo 9). |
| \`~/.clasprc.json\` (en tu usuario) | Credenciales de \`clasp login\`. **Secreto**: nunca al repo. | Sí, en la compu de quien despliega. |
| \`node_modules/\` | No hay \`package.json\`: no se instala nada. Puede aparecer si se usa \`npx\`. | No. |
| \`.playwright-mcp/\` | Capturas y scripts sueltos de pruebas con navegador automatizado. | No. |
| \`tmp-hoja/\`, \`.tmp-hoja/\` | Capturas y páginas temporales de pruebas visuales (ignoradas en \`.git/info/exclude\`, solo en esta compu). | No. |
| \`.impeccable/config.local.json\`, \`hook.cache.json\`, \`hook.pending.json\` | Estado local de la herramienta \`impeccable\`. | No. |
| \`.claude/launch.json\` | Sin seguimiento (no ignorado): define el servidor local \`npx serve -l 5173\` para el navegador de Claude. | Útil para probar (capítulo 9). |

`;
const orden = Object.keys(grupos).sort((a, b) => (a === '(raíz)' ? -1 : b === '(raíz)' ? 1 : a.localeCompare(b)));
for (const g of orden) {
  md += `\n## ${g === '(raíz)' ? 'Raíz' : '`' + g + '/`'}\n\n| Archivo | Qué hace / de qué depende |\n|---|---|\n`;
  grupos[g].forEach(f => { md += `| \`${f}\` | ${desc(f).replace(/\|/g, '\\|')} |\n`; });
}
fs.writeFileSync(repo + '/docs/manual/03-mapa-del-repositorio.md', md);
console.log('ok', files.length, 'archivos');
