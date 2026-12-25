// v304: al crear una invitación se abre SOLO el menú de Compartir del sistema, apenas el motor confirma y con un único pedido,
// con el texto y el link. El navigator.share simulado cumple la regla real de Chrome y Safari: sin un toque de los últimos 5 s
// (navigator.userActivation) tira NotAllowedError. Casos: motor lento pero a tiempo; motor muy lento (hoja "La invitación está
// lista" con un botón); cerrar el menú sin elegir (queda creada: "Invitar" otra vez usa la misma, sin pedir otra, y está en
// Invitaciones con Compartir); sin menú (PC): copia y "Link copiado"; el motor falla: avisa y no comparte. Android y iPhone (solo
// cambia el navegador que dice ser). Toques reales a 375 y 412 px, claro y oscuro. CAPTURAS=<carpeta>.
// Correr: node pruebas/compartir-invitacion.test.mjs
import { arrancar } from './app-comun.mjs';
const REU = { id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Ana', canciones: [], banda: [] }, espera = ms => new Promise(ok => setTimeout(ok, ms));
let LENTO = 0, FALLA = false, INVS = [], n0 = 0;
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [REU], personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'crearInvitacion') { if (LENTO) await espera(LENTO); if (FALLA) return { __err: { code: 'limite', error: 'Llegaste al límite de invitaciones por hoy.' } };
    const token = String(++n0).padStart(24, 'a'); INVS.unshift({ id: 'i' + n0, de: 'Yo', reunion: b.reunion ? 'Domingo' : '', rid: b.reunion || '', token, creada: new Date().toISOString(), vence: '2031-01-01T10:00:00Z', estado: 'activa', usos: [] }); return { token, vence: '', reunion: null }; }
  if (a === 'invitaciones') return INVS;
  return [];
};
const A = await arrancar(motor, 'compinv'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); }, creadas = () => PEDIDOS.filter(p => p.a === 'crearInvitacion').length;
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center' }); true`);
  // la hoja sube con animación: se toca cuando quedó quieta
  await ev(`(async () => { const e = document.querySelector(${JSON.stringify(sel)}); for (let a = -1, i = 0; i < 60; i++) { const t = e.getBoundingClientRect().top; if (t === a && !document.getAnimations().some(x => x.playState === 'running' && x.effect.target && x.effect.target.contains(e))) break; a = t; await new Promise(r => setTimeout(r, 50)); } return true; })()`);
  const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [r] }, S); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
// MODO: 'manda' | 'cierra'. __sh: cada menú que se abrió; __no: las veces que el navegador no lo dejó abrir.
const FALSO = `window.__sh = []; window.__no = 0; window.__modo = 'manda'; if (!localStorage.getItem('test.sinShare')) Object.defineProperty(navigator, 'share', { configurable: true, value: async d => {
  if (!navigator.userActivation.isActive) { window.__no++; throw new DOMException('sin toque', 'NotAllowedError'); } window.__sh.push(d); if (window.__modo === 'cierra') throw new DOMException('cerró', 'AbortError'); } });`;
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: FALSO }, S);
const UA = { android: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const sh = () => ev('window.__sh'), aviso = () => ev(`document.querySelector('#toast').hidden ? '' : document.querySelector('#toast .tm').textContent`);
const TXT = k => `Te invito a unirte al Cancionero. ${A.URL0}?inv=${String(k).padStart(24, 'a')}`, TXTR = k => `Te invito a unirte a la reunión del Domingo 05-01-2031 en el Cancionero. ${A.URL0}?inv=${String(k).padStart(24, 'a')}`;
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc, cel] of [[375, false, 'iphone'], [375, true, 'android'], [412, false, 'android'], [412, true, 'iphone']]) {
    const n = `${w} ${cel} ${osc ? 'oscuro' : 'claro'}`; await cdp('Emulation.setUserAgentOverride', { userAgent: UA[cel] }, S);
    await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`); INVS = []; FALLA = false; LENTO = 2500; PEDIDOS.length = 0;
    // 1. Ajustes: el motor tarda 2,5 s; un toque, un pedido y el menú se abre solo.
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('#ajinv')`, 15000); ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    await tocar('#ajinv'); await hasta(`document.querySelector('#ajinv').disabled && document.querySelector('#ajinv small').textContent === 'Creando…'`, 1500).catch(() => fallas.push(`${n}: no dice "Creando…"`));
    ok((await sh()).length === 0, `${n}: compartió antes de que el motor confirme`); await foto(`creando-${w}-${cel}`);
    await hasta('window.__sh.length === 1'); let k = n0;
    ok((await sh())[0].text === TXT(k) && Object.keys((await sh())[0]).join() === 'text', `${n}: texto ${JSON.stringify(await sh())}`);
    await hasta(`!document.querySelector('#ajinv').disabled`); ok(creadas() === 1 && !(await ev(`!!document.querySelector('#ci-t')`)) && !(await aviso()), `${n}: pedidos ${creadas()}, hoja o aviso de más`);
    ok((await txt('#ajinv small'))[0] === 'Link por 7 días', `${n}: la fila quedó en ${await txt('#ajinv small')}`);
    // 2. Cierra el menú sin elegir: queda creada; otra vez "Invitar" es la misma, y ahora la manda; la siguiente ya es nueva.
    LENTO = 0; await ev(`window.__modo = 'cierra'`); await tocar('#ajinv'); await hasta('window.__sh.length === 2'); await hasta(`!document.querySelector('#ajinv').disabled`); k = n0;
    ok(creadas() === 2 && INVS.length === 2 && !(await aviso()), `${n}: al cerrar el menú: creadas ${creadas()}, aviso ${await aviso()}`);
    await ev(`window.__modo = 'manda'`); await tocar('#ajinv'); await hasta('window.__sh.length === 3'); await hasta(`!document.querySelector('#ajinv').disabled`);
    ok(creadas() === 2 && (await sh())[2].text === TXT(k), `${n}: no volvió a usar la que no mandó`);
    await tocar('#ajinv'); await hasta('window.__sh.length === 4'); ok(creadas() === 3 && (await sh())[3].text === TXT(k + 1), `${n}: después de mandarla no creó una nueva`);
    // 3. Desde la banda, con la reunión, cerrando el menú; se comparte desde Invitaciones con el mismo texto y link.
    await abrir('#/reunion/r1'); await tocar('#ed'); await tocar('[data-re="banda"]'); await tocar('#bad'); await tocar('[data-pinv]'); await ev(`window.__modo = 'cierra'`); LENTO = 1500; await tocar('#binv #y');
    await hasta(`document.querySelector('#binv #y')?.textContent === 'Creando…'`, 1500).catch(() => fallas.push(`${n}: la banda no dice "Creando…"`));
    await hasta('window.__sh.length === 1'); k = n0; ok((await sh())[0].text === TXTR(k), `${n}: texto de la reunión ${JSON.stringify(await sh())}`); LENTO = 0;
    await abrir('#/ajustes/invitaciones'); await hasta(`document.querySelectorAll('.invl > li').length === ${INVS.length}`, 15000); await ev(`window.__modo = 'cierra'`);
    ok(await ev(`(() => { const b = document.querySelector('[data-com="i${k}"]'), r = b.getBoundingClientRect(); return r.height >= 44 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; })()`), `${n}: botón Compartir chico o afuera`); await foto(`lista-${w}-${osc ? 'oscuro' : 'claro'}`);
    for (const v of [1, 2]) { await tocar(`[data-com="i${k}"]`); await hasta(`window.__sh.length === ${v}`); ok((await sh())[v - 1].text === TXTR(k), `${n}: desde la lista ${JSON.stringify(await sh())}`); }
    ok(creadas() === 4, `${n}: compartir desde la lista creó otra`);
    await tocar(`[data-anu="i${k}"]`); await hasta(`!!document.querySelector('[data-ivq="i${k}"] #y')`); ok(!!(await ev(`document.querySelector('[data-iv="i${k}"]').textContent.includes('¿Anular?')`)), `${n}: Anular dejó de andar`);
    // 4. El motor falla: avisa y no comparte.
    await abrir('#/ajustes'); FALLA = true; await tocar('#ajinv'); await hasta(`/límite de invitaciones/.test(document.querySelector('#toast .tm')?.textContent || '')`); ok((await sh()).length === 0 && !(await ev(`document.querySelector('#ajinv').disabled`)), `${n}: con error compartió o quedó trabado`); FALLA = false;
    // 5. Sin menú (PC): copia y avisa.
    await ev(`localStorage.setItem('test.sinShare', '1'); true`); await abrir('#/ajustes'); await tocar('#ajinv'); await hasta(`!!window.__copia`); ok(await ev('window.__copia') === TXT(n0), `${n}: copiado ${await ev('window.__copia')}`);
    await hasta(`document.querySelector('#toast .tm')?.textContent === 'Link copiado'`).catch(async () => fallas.push(`${n}: aviso ${await aviso()}`)); await ev(`localStorage.removeItem('test.sinShare'); true`);
  }
  // 6. El motor tarda más de lo que el celular espera después de un toque: hoja con un botón, y con ese toque se abre.
  for (const w of [375, 412]) { await pantalla(w, false); await abrir('#/ajustes'); LENTO = 6500; const c = creadas(); await tocar('#ajinv'); await hasta(`!!document.querySelector('#ciy')`, 12000);
    ok(await ev('window.__no') === 1 && (await sh()).length === 0 && !(await ev('window.__copia')), `${w} lento: no era el caso`); ok((await txt('#ci-t'))[0] === 'La invitación está lista' && (await txt('#ciy'))[0] === 'Compartir', `${w} lento: hoja ${await txt('.tsheet')}`); await pausa(500); await foto('lento-' + w);
    ok(await ev(`(() => { const b = document.querySelector('#ciy'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; })()`), `${w} lento: algo tapa el botón`);
    await tocar('#ciy'); await hasta('window.__sh.length === 1'); await hasta(`!document.querySelector('#ciy')`); ok((await sh())[0].text === TXT(n0) && creadas() === c + 1, `${w} lento: ${JSON.stringify(await sh())}`); LENTO = 0; }
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href')); } catch {} }
await A.fin();
if (fallas.length) { console.log('compartir-invitacion: FALLA', fallas); process.exit(1); }
console.log('compartir-invitacion: ok (el menú se abre solo; cerrar sin elegir; lista; error; sin menú; motor lento; 375/412)');
process.exit(0);
