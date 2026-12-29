// v350: quien tiene abierta una versión anterior termina y guarda sin error aunque ya se haya publicado la nueva, hasta volver a abrir
// la app. Abre en Chrome la app ANTERIOR de verdad (los archivos de su commit) contra el motor de AHORA (doPost real, con el Drive y la
// planilla falsos de todo-o-nada): se publica la nueva, no se recarga, y todo se guarda. Dos anteriores: la mínima que acepta el motor
// (PASE_MIN_V_) y la última antes de esta. Datos inventados. Correr: node pruebas/version-anterior.test.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { arrancar, SITIO, RAIZ } from './app-comun.mjs';
import { leerSitio } from './fuentes.mjs';
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, maxBuffer: 2 ** 28 }), J = JSON.stringify, num = t => +/VERSION = 'v(\d+)-/.exec(t)[1];
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, igual = (a, b, n) => ok(J(a) === J(b), `${n}: ${J(a)} ≠ ${J(b)}`);

// La mínima no sube sin el OK del Dueño (SPEC §0, 29-12-2026): deja afuera a quien tiene la app abierta. Con su OK, cambiar también acá.
const MIN = +/PASE_MIN_V_ = (\d+)/.exec(readFileSync(join(RAIZ, 'motor/Config.js'), 'utf8'))[1], AHORA = num(readFileSync(join(RAIZ, 'sw.js'), 'utf8'));
igual(MIN, 345, 'cambió la versión mínima del motor sin anotar el OK del Dueño');

// Los archivos de cada versión anterior, de su commit.
const BASE = mkdtempSync(join(tmpdir(), 'anterior-')), COMMITS = new Map();
for (const c of String(git('log', '--format=%H', '-n', '40', '--', 'sw.js')).trim().split('\n')) { const v = num(String(git('show', c + ':sw.js'))); if (v < AHORA && !COMMITS.has(v)) COMMITS.set(v, c); if (v <= MIN) break; }
const ANTES = [...new Set([MIN, Math.max(...COMMITS.keys())])];
for (const v of ANTES) { if (!COMMITS.has(v)) throw new Error('no está en git la v' + v);
  for (const f of String(git('ls-tree', '-r', '--name-only', COMMITS.get(v), '--', 'index.html', 'privacidad.html', 'sw.js', 'manifest.webmanifest', 'manifest-beta.webmanifest', 'js', 'css', 'icons', 'data')).trim().split('\n')) {
    const d = join(BASE, 'v' + v, f); mkdirSync(dirname(d), { recursive: true }); writeFileSync(d, git('show', COMMITS.get(v) + ':' + f)); } }
let VER = 0; SITIO.cambia = (p, b) => { const f = VER && join(BASE, 'v' + VER, relative(RAIZ, p)); return f && existsSync(f) ? leerSitio(f) : b; };

// El motor de ahora, con el freno de la beta puesto. Uno nuevo por cada versión.
const AQUI = join(RAIZ, 'pruebas'), fuente = readFileSync(join(AQUI, 'todo-o-nada.test.cjs'), 'utf8').split('// 1. Aprobar: un solo viaje'); if (fuente.length !== 2) throw new Error('todo-o-nada cambió: no encuentro el armado');
const motorNuevo = () => { const K = new Function('require', '__dirname', 'process', fuente[0] + '; return { D, H, ctx, run, vivos, ARCH, ERR };')(createRequire(join(AQUI, 'x.cjs')), AQUI, process);
  K.run(readFileSync(join(RAIZ, 'motor/TonosCuenta.js'), 'utf8'));   // el armado no lo trae
  K.run(`PropertiesService.getScriptProperties().setProperty('pase', 'beta')`); return K; };
let K = null, POSTS = [], MAL = [];
const motor = (a, b) => { K.run('GEN_LEIDA_ = {}; DATOS_ = {};'); const x = JSON.parse((b.a ? K.ctx.doPost({ postData: { contents: J(b) } }) : K.ctx.doGet({ parameter: { a } })).s);
  if (b.a) POSTS.push(b); if (!x.ok) MAL.push([a, x.code, x.error, x.code === 'interno' ? K.ERR.at(-1).slice(0, 160) : '']); return x.ok ? x.data : { __err: { code: x.code, error: x.error } }; };
K = motorNuevo();
const { limpio, cdp, S, ev, hasta, pausa, abrir, sesion, fin } = await arrancar(motor, 'anterior');
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`), tocar = async s => { await hasta(`!!document.querySelector(${J(s)})`); await quieto(); await ev(`document.querySelector(${J(s)}).click(); true`); };
const poner = async (s, v) => { await hasta(`!!document.querySelector(${J(s)})`); await ev(`(() => { const e = document.querySelector(${J(s)}); e.value = ${J(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); };
const ir = h => ev(`location.hash = ${J(h)}; true`), DUE = 'due@x.com', fila = () => K.H.Reuniones.v.find(f => /^Reunión/.test(f[1]));
// Espera a que el motor lo tenga guardado.
const guardo = async (n, f) => { for (let i = 0; i < 80; i++) { try { if (f()) return ok(true); } catch {} await pausa(100); } throw new Error(`${n}: no se guardó. Rechazos: ${J(MAL)}`); };
const pregunta = w => `new Promise(ok => { const m = new MessageChannel(); m.port1.onmessage = e => ok(+e.data.slice(1).split('-')[0]); ${w}.postMessage('version', [m.port2]); })`;
for (const v of ANTES) { let paso = 'abrir'; const n = 'v' + v; try {
  K = motorNuevo(); VER = v; POSTS = []; MAL = []; await limpio();
  await ev(`navigator.serviceWorker.getRegistrations().then(L => Promise.all(L.map(x => x.unregister()))).then(() => caches.keys()).then(L => Promise.all(L.map(x => caches.delete(x)))).then(() => localStorage.setItem('cancionero.bienvenida', '1')).then(() => true)`);
  await sesion('duenio', { token: 's1.' + DUE, email: DUE, perfilOk: true }); await abrir('#/reuniones'); await hasta(`!!navigator.serviceWorker.controller`, 20000);
  igual(await ev(pregunta('navigator.serviceWorker.controller')), v, n + ': la app abierta');
  paso = 'sale la nueva'; await ev('window.__marca = 1; true'); VER = 0; await ev(`document.dispatchEvent(new Event('visibilitychange')); true`);
  await hasta(`navigator.serviceWorker.getRegistration().then(r => r.waiting ? ${pregunta('r.waiting')} : 0).then(x => x === ${AHORA})`, 20000); MAL = []; POSTS = [];
  paso = 'Nueva reunión'; await ir('#/reuniones/nueva'); await poner('#fd', '2027-04-04'); await poner('#fn', 'Reunión inventada'); await poner('#fk', '4821'); await tocar('#f .primary'); await guardo(paso, fila); const id = fila()[0]; await hasta(`location.hash === '#/reunion/${id}/editar'`);
  paso = 'Editar reunión'; await tocar('[data-re="datos"]'); await poner('#drn', 'Reunión cambiada'); await tocar('#edsi'); await hasta(`location.hash === '#/reunion/${id}/editar'`); await tocar('#edsi'); await guardo(paso, () => fila()[1] === 'Reunión cambiada');
  await hasta(`!/editar/.test(location.hash)`);
  paso = 'Cargar canción'; await ir('#/canciones/cargar'); await poner('#cg-titulo', 'Canción inventada'); await poner('#cg-tono', 'G'); await poner('#cg-todo', '[Coro]\nG     C     D     G\nLetra inventada para probar'); await tocar('#cg-rec'); await tocar('#cg-pub'); await guardo(paso, () => K.D('cargas.json')[0].datos.titulo === 'Canción inventada'); const s = K.D('cargas.json')[0].id;
  paso = 'Corregir canción'; await hasta(`location.hash.startsWith('#/cancion/')`); await ir(`#/cancion/${s}/m`); await tocar('#edm'); await tocar('#cg-rec'); await tocar('#cg-corr'); await hasta(`!!document.querySelector('[data-tx="0"]')`);
  await poner('[data-tx="0"]', 'G     C     D     G\nLetra corregida para probar'); await tocar('#cg-pub'); await tocar('#cg-pres #y, .cgfin #y'); await guardo(paso, () => J(K.D(s + '.json')).includes('corregida')); await hasta(`!/corregir/.test(location.hash)`);
  paso = 'Mi perfil'; await ir('#/ajustes/perfil'); await poner('#pfn', 'Dora Inventada'); await tocar('#pfg'); await guardo(paso, () => J(K.D('perfiles.json')[DUE]).includes('Dora Inventada'));
  // Lo demás, con el código de esa versión que arma los pedidos.
  paso = 'otros guardados'; const r = await ev(`(async () => { const { ApiDataSource } = await import('./js/apidatasource.js'), { CONFIG } = await import('./js/config.js'), d = new ApiDataSource({ url: CONFIG.motor[CONFIG.entorno], iglesia: 'A' }), t = ${J('s1.' + DUE)}; d.v = 'v${v}'; const mal = [];
    const va = async (n, f) => { try { return await f(); } catch (e) { mal.push(n + ': ' + e.message); } };
    await va('datos', () => d.editarDatos({ cancion: ${J(s)}, campos: { bpm: '90' }, idToken: t })); await va('nombre', () => d.renombrarCancion(t, ${J(s)}, 'Canción con otro nombre'));
    const c = { datos: { titulo: 'Borrador inventado', tono: 'G' }, original: '[Coro]\\nG\\nletra', texto: '[Coro]\\nG\\nletra' }, b = await va('borrador', () => d.guardarBorrador(t, c)); if (b) await va('borrar borrador', () => d.borrarBorrador(t, b.id));
    await va('disponible', () => d.guardarPerfil(t, { disponible: false })); await va('invitación', () => d.crearInvitacion(t)); await va('borrar reunión', () => d.deleteReunion(${J(id)}, { idToken: t })); return mal; })()`);
  igual(r, [], n + ': otros guardados'); ok(!!fila()[6], n + ': borrar la reunión'); ok(J(K.D('cancionero.json')).includes('Canción con otro nombre'), n + ': cambiar el nombre');
  igual(MAL, [], n + ': el motor rechazó'); igual([...new Set(POSTS.map(b => b.v))], ['v' + v], n + ': pedidos de otra versión'); igual(await ev('window.__marca'), 1, n + ': se recargó sola');
  paso = 'volver a abrir'; await cdp('Page.navigate', { url: 'about:blank' }, S); await pausa(700); await abrir('#/reuniones'); await hasta(`!!navigator.serviceWorker.controller`, 20000); igual(await ev(pregunta('navigator.serviceWorker.controller')), AHORA, n + ': al volver a abrir');
} catch (e) { fallas.push(`${n} ${paso}: ${String(e.message || e).slice(0, 400)} · ${J(MAL)} · ${await ev('location.hash + " " + document.body.innerText.slice(0, 300)').catch(() => '')}`); } }
await fin(); rmSync(BASE, { recursive: true, force: true });
console.log(`version-anterior: ${bien} bien, ${fallas.length} mal (${ANTES.map(v => 'v' + v).join(' y ')} contra el motor de la v${AHORA})`); fallas.forEach(f => console.log('FALLA ' + f)); process.exit(fallas.length ? 1 : 0);
