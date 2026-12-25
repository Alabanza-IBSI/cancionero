// v306: calendario de la app (hoja "Fecha"). Toques reales a 375 y 412 px, claro y oscuro:
// - Alto fijo: en meses de 4, 5 y 6 semanas, la hoja, las flechas y el título están en el mismo lugar. 6 toques en el mismo punto
//   de › pasan 6 meses; 6 en ‹ vuelven. - Abre en el mes del día elegido. - Elegido (relleno) y hoy (borde) se distinguen.
// - Deslizar a los costados cambia de mes, en diagonal o hacia abajo no, y nunca elige un día. CAPTURAS=<carpeta>
// Correr: node pruebas/calendario.test.mjs
import { arrancar } from './app-comun.mjs';
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [], personas: ['Ana'] }
  : a === 'cuenta' ? { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], ok: true }, avisos: [], sesiones: [], borradores: [] } : [];
const A = await arrancar(motor, 'calen'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); }, H = `.tsheetw:not(.cierra) .calh`;
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const nombre = (y, m) => { const d = new Date(y, m - 1, 1), t = MES[d.getMonth()]; return `${t[0].toUpperCase()}${t.slice(1)} ${d.getFullYear()}`; };
const centro = sel => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
const toque = async (a, b) => { const T = (type, p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] }, S); await T('touchStart', a);
  if (b) for (let k = 1; k <= 6; k++) await T('touchMove', { x: a.x + (b.x - a.x) * k / 6, y: a.y + (b.y - a.y) * k / 6 }); await T('touchEnd'); };
const titulo = () => ev(`document.querySelector('${H} .calt').textContent`);
const lugar = () => ev(`JSON.stringify(['', '[data-mes="-1"]', '[data-mes="1"]', '.calt', '.ok'].map(s => { const e = document.querySelector(('${H} ' + s).trim()), r = e.getBoundingClientRect(); return [r.top, r.height, r.width, r.left]; }))`);
const abrirEn = async v => { await hasta(`!document.querySelector('.tsheetw')`); await ev(`(() => { const m = document.querySelector('#fd'); m.value = '${v}'; m.dispatchEvent(new Event('input', { bubbles: true })); m.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await toque(await centro('#fd + .elegir'));
  await hasta(`!!document.querySelector('${H}') && !document.getAnimations().some(a => a.playState === 'running')`); };
const cerrar = async () => { await toque(await centro(H + ' .ok')); await hasta(`!document.querySelector('.tsheetw')`); };
const estilo = iso => ev(`(() => { const e = document.querySelector('${H} [data-dia="${iso}"]'), c = getComputedStyle(e); return { fondo: c.backgroundColor, borde: c.borderTopColor, ancho: c.borderTopWidth, sombra: c.boxShadow, sel: e.getAttribute('aria-selected'), hoy: e.getAttribute('aria-current') }; })()`);
const VACIO = 'rgba(0, 0, 0, 0)';
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await abrir('#/reuniones/nueva'); await hasta(`!!document.querySelector('#fd + .elegir')`, 15000); await pausa(300); ok(await ev('innerWidth') === w, `${n}: ancho`);
    // Meses de 4, 5 y 6 semanas: abre en el del día elegido, y todo está en el mismo lugar.
    const L = {}; for (const [v, sem] of [['2027-02-10', 4], ['2027-03-10', 5], ['2027-08-10', 6]]) { await abrirEn(v); const [y, m] = v.split('-').map(Number);
      ok(await titulo() === nombre(y, m), `${n}: con ${v} abrió ${await titulo()}`); L[sem] = await lugar();
      ok(await ev(`new Set([...document.querySelectorAll('${H} [data-dia]')].map(b => b.offsetTop)).size`) === sem, `${n}: ${v} no ocupa ${sem} semanas`); await foto(`calendario-${sem}-${n}`); if (sem !== 6) await cerrar(); }
    ok(L[4] === L[5] && L[5] === L[6], `${n}: se movió ${JSON.stringify(L)}`);
    ok(await ev(`(() => { const h = document.querySelector('${H}'); return h.getBoundingClientRect().top >= 0 && h.scrollHeight <= h.clientHeight && h.scrollWidth <= h.clientWidth; })()`), `${n}: la hoja no entra entera`); await cerrar();
    // 6 toques en el mismo punto, seguidos.
    await abrirEn('2026-12-10'); const l0 = await lugar(), der = await centro(H + ' [data-mes="1"]'), izq = await centro(H + ' [data-mes="-1"]');
    for (let k = 1; k <= 6; k++) { await toque(der); await pausa(80); ok(await titulo() === nombre(2026, 12 + k), `${n}: toque ${k} en ›: ${await titulo()}`); ok(await lugar() === l0, `${n}: se movió en ${await titulo()}`); }
    ok(await titulo() === 'Junio 2027', `${n}: 6 toques en › ${await titulo()}`); for (let k = 0; k < 6; k++) { await toque(izq); await pausa(80); } ok(await titulo() === 'Diciembre 2026', `${n}: 6 toques en ‹ ${await titulo()}`);
    // Deslizar.
    const c = await centro(H + ' .calg'), de = async (dx, dy, t, q) => { await toque({ x: c.x - dx / 2, y: c.y - dy / 2 }, { x: c.x + dx / 2, y: c.y + dy / 2 }); await pausa(200); ok(await ev(`!!document.querySelector('${H}')`) && await titulo() === t, `${n}: ${q}: ${await titulo()}`); };
    await de(-150, 5, 'Enero 2027', 'deslizar a la izquierda'); await de(150, -5, 'Diciembre 2026', 'deslizar a la derecha'); await de(-60, 90, 'Diciembre 2026', 'en diagonal'); ok(await lugar() === l0, `${n}: deslizar movió la hoja`);
    ok(await ev(`document.querySelector('#fd').value`) === '2026-12-10', `${n}: deslizar eligió un día`); await cerrar();
    // Elegido y hoy: distintos entre sí y de los demás; también cuando son el mismo día.
    const hoy = await ev(`(d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date())`), otro = hoy.slice(0, 8) + (hoy.endsWith('15') ? '16' : '15'), comun = hoy.slice(0, 8) + (hoy.endsWith('08') ? '09' : '08');
    await abrirEn(otro); const e = await estilo(otro), h = await estilo(hoy), x = await estilo(comun); await foto('calendario-hoy-' + n);
    ok(e.sel === 'true' && e.fondo !== VACIO && !e.hoy, `${n}: elegido ${JSON.stringify(e)}`); ok(h.hoy === 'date' && h.fondo === VACIO && h.borde !== VACIO && h.ancho === '2px', `${n}: hoy ${JSON.stringify(h)}`); ok(x.fondo === VACIO && x.borde === VACIO, `${n}: un día común ${JSON.stringify(x)}`);
    await cerrar(); await abrirEn(hoy); const a = await estilo(hoy); await foto('calendario-mismo-' + n); ok(a.fondo === e.fondo && a.sombra !== 'none' && a.hoy === 'date', `${n}: hoy elegido ${JSON.stringify(a)}`);
    // Elegir un día de otro mes y volver a abrir: en ese mes.
    await toque(await centro(H + ' [data-mes="1"]')); await pausa(80); const dia = await ev(`document.querySelectorAll('${H} [data-dia]')[19].dataset.dia`); await toque(await centro(`${H} [data-dia="${dia}"]`)); await hasta(`document.querySelector('#fd').value === '${dia}' && !document.querySelector('.tsheetw')`);
    await toque(await centro('#fd + .elegir')); await hasta(`!!document.querySelector('${H}')`); ok(await titulo() === nombre(...dia.split('-').map(Number)), `${n}: volver a abrir: ${await titulo()}`); }
} catch (e) { fallas.push(String(e.stack || e)); }
await A.fin();
if (fallas.length) { console.log('calendario: FALLA', fallas); process.exit(1); }
console.log('calendario: ok (alto fijo con 4, 5 y 6 semanas, 6 toques seguidos, deslizar, elegido y hoy; 375/412 claro/oscuro)');
process.exit(0);
