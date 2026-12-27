// v332: Usuarios → detalle → "Editar perfil" (Chrome sin ventana, motor simulado, datos inventados), a 375 y 412 px reales, claro y
// oscuro. Solo el Dueño; Cancelar no manda nada; Guardar manda nombre, instrumentos y lo que se veía (base); con eso la cuenta aparece
// en "Elegir su cuenta" de la banda, sin recargar; si había otro cambio, se avisa. También en Mi perfil, y "Disponible" manda solo eso.
// Correr: node pruebas/editar-perfil-app.test.mjs   (CAPTURAS=carpeta guarda capturas)
import { arrancar } from './app-comun.mjs';
const OPS = ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica', 'Bajo', 'Batería', 'Saxo', 'Trompeta', 'Otro'];
let ROL, CTAS, PISO, FALLA, PERFIL; const YO = { duenio: 'due@x.com', admin: 'adm@x.com', usuario: 'ana@x.com' };
const reiniciar = rol => { ROL = rol; PISO = FALLA = false; PERFIL = { nombre: 'Ana', ok: true, opciones: OPS, instrumentos: ['Voz'], google: 'Ana', disponible: true };
  CTAS = [['cdue', 'due@x.com', 'Dora Dueña', 'duenio', ['Voz']], ['crob', 'rober@x.com', 'rober123', 'usuario', []]].map(([c, email, nombre, rol, instrumentos]) => ({ c, email, nombre, rol, instrumentos, bandas: 0, cargadas: 0, oculto: false, director: '', reuniones: [], cargas: [], canciones: [], invitaciones: [] })); };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-26', director: 'Eva', canciones: [], banda: [{ n: 'Rober', c: '', i: [] }] }], personas: ['Eva'] };
  if (a === 'cuenta') return { email: YO[ROL], rol: ROL, sid: 'a', celulares: 1, perfil: PERFIL, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'cuentas') return CTAS;
  if (a === 'cuentaDetalle') return CTAS.find(x => x.c === b.c);
  if (a === 'editarPerfil') { if (FALLA) return { __err: { code: 'x', error: 'El motor está ocupado.' } }; const x = CTAS.find(y => y.c === b.c); Object.assign(x, { nombre: b.nombre, instrumentos: b.instrumentos }); return { ...x, ...(PISO ? { piso: true } : {}) }; }
  if (a === 'guardarPerfil') { PERFIL = { ...PERFIL, ...(b.nombre !== undefined ? { nombre: b.nombre, instrumentos: b.instrumentos } : {}), ...(b.disponible !== undefined ? { disponible: b.disponible } : {}) }; return { ...PERFIL, ...(PISO ? { piso: true } : {}) }; }
  if (a === 'bandaOpciones') return CTAS.filter(x => x.instrumentos.length).map(({ c, nombre, instrumentos }) => ({ c, nombre, instrumentos }));
  if (/^(sesiones|avisos|pedidos|misPedidosLink|misBorradores|directores)$/.test(a)) return [];
  return {};
};
const { limpio, ev, hasta, abrir, foto, pantalla, sesion, txt, PEDIDOS, fin } = await arrancar(motor, 'editar-perfil');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, J = JSON.stringify;
const clic = s => ev(`(() => { const e = document.querySelector(${J(s)}); if (!e) throw new Error('no está ' + ${J(s)}); e.click(); return true; })()`), hay = s => ev(`!!document.querySelector(${J(s)})`);
const pedidos = a => PEDIDOS.filter(p => p.a === a).map(p => p.b), ir = h => ev(`location.hash = ${J(h)}; true`);
const escribir = v => ev(`(() => { const i = document.querySelector('#pfn'); i.value = ${J(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const reposo = () => hasta(`!document.getAnimations().some(a => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)`);
const aviso = t => hasta(`document.querySelector('#toast')?.textContent.includes(${J(t)})`), llego = (a, n) => hasta('true').then(async () => { for (const t = Date.now(); pedidos(a).length < n;) { if (Date.now() - t > 8000) throw new Error('no llegó ' + a); await ev('new Promise(r => setTimeout(r, 50, true))'); } });
const entra = () => ev(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#upf input, #upf button')].filter(e => e.getClientRects().length).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 32; })`);
// Banda de r1 → "Elegir su cuenta" de Rober: los nombres que se ofrecen.
const ofrecidas = async () => { await ir('#/reunion/r1'); await hasta(`!!document.querySelector('#ed')`); await clic('#ed'); await hasta(`!!document.querySelector('[data-re="banda"]')`); await clic('[data-re="banda"]'); await hasta(`!!document.querySelector('[data-bv="0"]')`);
  await clic('[data-bv="0"]'); await hasta(`!!document.querySelector('#bps li') && !document.querySelector('#bps').textContent.includes('Cargando')`); await reposo(); return txt('#bps [data-pc] b'); };
try {
  // Admin: ve la cuenta y no puede editarla.
  reiniciar('admin'); await limpio(); await sesion('admin', { email: YO.admin }); await abrir('#/ajustes/usuarios/crob'); await hasta(`document.querySelectorAll('.usd').length === 5`);
  ok(!(await hay('#use')) && !(await hay('#upf')), 'Admin: ve Editar perfil');

  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) { const n = `${w} ${osc ? 'oscuro' : 'claro'}`;
    reiniciar('duenio'); PEDIDOS.length = 0; await limpio(); await pantalla(w, osc); await sesion('duenio', { email: YO.duenio });
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('#/ajustes/usuarios/cdue'); await hasta(`document.querySelectorAll('.usd').length >= 5`); ok(await ev('innerWidth') === w, n + ': ancho real'); ok(!(await hay('#use')), n + ': la propia va en Mi perfil');
    ok(!(await ofrecidas()).includes('Roberto Prueba'), n + ': antes no se ofrece');
    await clic('.tsheet .ok'); await hasta(`!document.querySelector('.tsheet')`); await reposo();   // la lista de cuentas queda pedida
    await ir('#/ajustes/usuarios/crob'); await hasta(`!!document.querySelector('#use')`); await reposo(); await foto('perfil-ver-' + n);
    ok(!(await hay('#us .ix')), n + ': × sin editar');
    // Cancelar.
    await clic('#use'); await hasta(`!!document.querySelector('#upf')`); await reposo();
    ok(await ev(`document.querySelector('#pfn').value === 'rober123' && document.querySelector('#upf #y').disabled && document.activeElement !== document.querySelector('#pfn')`), n + ': al abrir');
    await escribir('Otro nombre'); await clic('#upf #iadd'); await clic('#upf [data-a="Voz"]'); await clic('#upf #n'); await hasta(`!document.querySelector('#upf')`);
    ok(!pedidos('editarPerfil').length && (await txt('#ust'))[0] === 'rober123' && (await txt('#usp'))[0].includes('Todavía no eligió ninguno.'), n + ': Cancelar deja todo igual');
    // Lo que falta se dice, sin mandar nada.
    await clic('#use'); await hasta(`!!document.querySelector('#upf')`); await escribir('Roberto Prueba'); await clic('#upf #y'); ok((await txt('#upf .err'))[0] === 'Elegí un instrumento, o Voz si canta', n + ': sin instrumento');
    await clic('#upf #iadd'); ok(J(await ev(`[...document.querySelectorAll('#upf [data-a]')].map(e => e.textContent)`)) === J(OPS), n + ': las opciones de siempre');
    await reposo(); ok(await entra(), n + ': el formulario no entra'); await foto('perfil-opciones-' + n);
    await clic('#upf [data-a="Voz"]'); await clic('#upf #iadd'); await clic('#upf [data-a="Bajo"]'); await clic('#upf [data-q="Voz"]');
    await escribir('  '); await clic('#upf #y'); ok((await txt('#upf .err'))[0] === 'Escribí el nombre.' && !pedidos('editarPerfil').length, n + ': sin nombre');
    // El motor falla: se dice y lo escrito sigue.
    await escribir('  Roberto   Prueba '); FALLA = true; await clic('#upf #y'); await hasta(`document.querySelector('#upf .err').textContent === 'El motor está ocupado.'`); ok(await ev(`!document.querySelector('#upf #y').disabled && document.querySelector('#pfn').value.includes('Roberto')`), n + ': se puede repetir');
    await foto('perfil-editar-' + n); FALLA = false; const todo = pedidos('todo').length;
    await clic('#upf #y'); await hasta(`!document.querySelector('#upf') && document.querySelector('#ust').textContent === 'Roberto Prueba'`); await aviso('Perfil guardado.');
    ok(J((({ c, nombre, instrumentos, base }) => ({ c, nombre, instrumentos, base }))(pedidos('editarPerfil').slice(-1)[0])) === J({ c: 'crob', nombre: 'Roberto Prueba', instrumentos: ['Bajo'], base: { nombre: 'rober123', instrumentos: [] } }), n + ': pedido ' + J(pedidos('editarPerfil').slice(-1)));
    ok((await txt('#usp .ichip')).join() === 'Bajo', n + ': instrumentos nuevos'); await llego('todo', todo + 1);
    await ir('#/ajustes/usuarios'); await hasta(`!!document.querySelector('.usrs')`); ok((await txt('.usrs b')).includes('Roberto Prueba'), n + ': en la lista');
    // Vincular, sin recargar.
    ok((await ofrecidas()).includes('Roberto Prueba'), n + ': no aparece al vincular'); await foto('perfil-vincular-' + n);
    await clic('#bps [data-pc="crob"]'); await hasta(`document.querySelector('#bnd .bnd li b')?.textContent === 'Roberto Prueba' && !document.querySelector('[data-bv="0"]')`); ok((await txt('#bnd .bnd .ichip')).length === 1, n + ': vinculada con su instrumento');
  }
  // Otro lo cambió mientras tanto: se guarda igual y se avisa.
  reiniciar('duenio'); PISO = true; await limpio(); await sesion('duenio', { email: YO.duenio }); await abrir('#/ajustes/usuarios/crob'); await hasta(`!!document.querySelector('#use')`);
  await clic('#use'); await hasta(`!!document.querySelector('#upf')`); await escribir('Rober'); await clic('#upf #iadd'); await clic('#upf [data-a="Saxo"]'); await clic('#upf #y'); await aviso('Guardado. Pisó otro cambio reciente');
  ok(!(await ev(`localStorage['cancionero.cuentas'] || ''`)).includes('piso'), 'piso no queda guardado');
  // La persona, en Mi perfil: manda lo que veía y se le avisa igual. "Disponible" manda solo eso.
  reiniciar('usuario'); PISO = true; PEDIDOS.length = 0; await limpio(); await sesion('usuario', { email: YO.usuario, nombre: 'Ana' }); await abrir('#/ajustes/perfil'); await hasta(`document.querySelector('#pfn')?.value === 'Ana' && !!document.querySelector('[data-q="Voz"]')`);
  await escribir('Anita'); await clic('#pfg'); await aviso('Guardado. Pisó otro cambio reciente');
  ok(J(pedidos('guardarPerfil')[0].base) === J({ nombre: 'Ana', instrumentos: ['Voz'] }), 'Mi perfil: base ' + J(pedidos('guardarPerfil')[0])); ok(!(await ev(`localStorage['cancionero.cta']`)).includes('piso'), 'Mi perfil: piso no queda guardado');
  PISO = false; await ir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#pfd')`); await clic('#pfd'); await llego('guardarPerfil', 2);
  const d = pedidos('guardarPerfil')[1]; ok(d.disponible === false && !('nombre' in d) && !('instrumentos' in d), 'disponible: ' + J(d));
} catch (e) { fallas.push(String(e.stack || e)); } finally { await fin(); }
console.log(fallas.length ? 'editar-perfil-app: FALLA ' + JSON.stringify(fallas, null, 1) : `editar-perfil-app: ok (${bien} comprobaciones)`); process.exit(fallas.length ? 1 : 0);
