// v301: una fecha nunca se parte en dos renglones ni queda cortada con "…" (SPEC §0). Recorre las pantallas, los menús y las
// preguntas con fechas (títulos, listas, avisos, historial) a 360, 375 y 412 px, con nombres de reunión cortos y largos, contra
// un motor simulado y datos inventados. Al final, el control: sin la regla, las encuentra partidas.
// Correr: node pruebas/fechas.test.mjs   (CAPTURAS=carpeta guarda capturas)
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
import { defArr } from '../js/songs.js';

const F = '2026-11-20T10:00:00Z', LARGO = 'Reunión de jóvenes y adolescentes de la iglesia 26-12-2027', MOT = 'el del 12-11-2026 suena mejor que el del 20-11-2026';
const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 6).map((s, i) => ({ ...s, id: 'c' + i, datosCambios: [{ fecha: F, quien: 'Celia Inventada', campo: 'bpm', antes: '70', despues: '72' }] }));
const items = SONGS.slice(0, 3).map((s, i) => ({ pid: 'p' + i, id: s.id, tono: s.tono || 'G', quien: 'Benito', arr: defArr(s) }));
const reu = (id, nombre, fecha) => ({ id, nombre, fecha, director: 'Benito', banda: [{ n: 'Leandro', c: 'cl', i: ['Voz'] }], canciones: items });
const REUS = [reu('r1', 'Domingo 27-12-2027', '2027-12-27'), reu('r2', LARGO, '2027-12-26'), reu('r3', '', '2027-12-19'), reu('r4', 'Encuentro', '2026-11-08'), reu('r5', 'Domingo 01-11-2026', '2026-11-01')];
const BANDAS = REUS.map(r => ({ id: r.id, nombre: r.nombre, fecha: r.fecha, dirigio: true, toca: ['Voz', 'Guitarra acústica'], toco: ['Voz', 'Guitarra acústica'] }));
const CANC = SONGS.map(s => ({ id: s.id, titulo: s.titulo, f: '2026-11-01', t: 'C', tonos: [{ t: 'C', f: '2026-11-01', veces: 1 }, { t: 'B', f: '2025-06-01', veces: 2 }] }));
const CTA = { c: 'cc', email: 'celia.inventada@ejemplo.com', nombre: 'Celia', rol: 'usuario', instrumentos: ['Voz'], bandas: 5, cargadas: 2, director: 'Celia', reuniones: BANDAS, canciones: CANC,
  cargas: [{ titulo: 'Canción nueva', estado: 'publicada', fecha: F }, { titulo: 'A medias', estado: 'borrador', fecha: F }], invitaciones: [{ reunion: LARGO, creada: F, vence: '2027-12-30T10:00:00Z', estado: 'activa', usos: 1 }] };
const ped = (id, tipo, x) => ({ id, tipo, cancion: 'c0', titulo: SONGS[0].titulo, nombre: 'Celia Inventada', quien: 'Celia Inventada', motivo: MOT, fecha: F, campo: 'bpm', antes: '70', valor: '72', n: 'Benito', aparece: 3, ...x });
const LINK = ped('q4', 'link', { campo: 'link', valor: 'https://ejemplo.com/cancion' });
const REV = { cargas: [{ id: 'c1', titulo: 'Canción nueva', estado: 'publicada', nombre: 'Celia Inventada', email: 'celia.inventada@ejemplo.com', fecha: F, texto: 'x' }], planilla: [],
  pedidos: [ped('q1', 'borrar'), ped('q2', 'dato'), ped('q3', 'soy'), LINK], sugerencias: [{ id: 'g1', cancion: 'c0', titulo: SONGS[0].titulo, nombre: 'Celia Inventada', nota: MOT, fecha: F, tono: 'C', lineas: SONGS[0].lineas || [] }] };
const SESI = ['a', 'b', 'c'].map(sid => ({ sid, email: 'd@x.com', nombre: 'Leandro', disp: 'Samsung Galaxy A54 de prueba', uso: F, v: 'v288' }));
const PERFIL = { nombre: 'Leandro', opciones: ['Voz', 'Piano'], instrumentos: ['Voz'], google: 'Leandro', disponible: true, ok: true, noSoy: [], pidio: [] };
const INV = (id, estado, x) => ({ id, de: 'Celia', reunion: LARGO, creada: F, vence: estado === 'activa' ? '2027-12-30T10:00:00Z' : F, estado, usos: [{ nombre: 'Nicolás Inventado del Ejemplo', cuando: F }], ...x });
const AVISOS = ['a1', 'a2'].map(id => ({ id, quien: 'Ada', que: 'dato', campo: 'interprete', antes: 'Vivo del 12-11-2026', despues: 'Conjunto Inventado, grabado el 20-11-2026', titulo: SONGS[0].titulo, fecha: new Date(Date.now() - 3 * 864e5).toISOString(), leido: false }));
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia de prueba', actualizado: '2026-12-29T02:27:33.352Z' }, canciones: SONGS, historial: SONGS.map(s => ({ fecha: '2026-11-01', titulo: s.titulo, tono: 'C', quien: 'Benito', id: s.id })), reuniones: REUS, personas: ['Benito', 'Leandro'] }
  : a === 'cuenta' ? { email: 'd@x.com', rol: 'duenio', sid: 'a', celulares: 1, perfil: PERFIL, revisiones: REV, avisos: AVISOS, sesiones: SESI, borradores: [{ id: 'b1', titulo: 'A medias', interprete: 'Conjunto Inventado de la Ciudad', fecha: F }] }
  : a === 'perfil' ? PERFIL : a === 'revisiones' ? REV : a === 'miRol' ? { email: 'd@x.com', rol: 'duenio' } : a === 'cuentas' ? [CTA] : a === 'cuentaDetalle' ? CTA
  : a === 'miRegistro' ? { persona: 'Leandro', canciones: CANC, reuniones: BANDAS } : a === 'sesiones' ? SESI : a === 'avisos' ? AVISOS : a === 'misPedidosLink' ? [LINK]
  : a === 'invitaciones' ? [INV('i1', 'activa'), INV('i2', 'anulada', { anulada: F }), INV('i3', 'vencida')]
  : /^misCargas/.test(a) ? [{ id: 'k1', titulo: 'Canción nueva', estado: 'rechazada', rechazo: MOT, fecha: F }] : a === 'misBorradores' ? [{ id: 'b1', titulo: 'A medias', interprete: 'Conjunto Inventado de la Ciudad', fecha: F }]
  : /^(directores|pedidos|bandaOpciones)$/.test(a) ? [] : {};

const { limpio, cdp, S, ev, hasta, abrir, foto, pantalla, sesion, fin } = await arrancar(motor, 'fechas');
let mal = 0, vistas = 0;
const ok = (n, v) => { if (!v) mal++; console.log(`${v ? 'ok ' : 'MAL'} ${n}`); };
// Fechas a la vista: cuántas hay y cuáles están partidas (más de un renglón) o cortadas por un borde que esconde.
const mirar = () => ev(`document.fonts.ready.then(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), M = []; let n = 0;
  while (w.nextNode()) { const t = w.currentNode, p = t.parentElement; if (p.closest('script, style, select, .lines')) continue;
    for (const m of t.data.matchAll(/\\d{1,2}[-/]\\d{1,2}(?:[-/]\\d{2,4})?/g)) {
      const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); const L = [...r.getClientRects()].filter(x => x.width > 0); if (!L.length) continue;
      if (p.closest('.sr')) continue; n++;
      const b = r.getBoundingClientRect(); let corta = b.right > innerWidth + 1 || b.left < -1;
      for (let e = p; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') { const c = e.getBoundingClientRect(); if (b.right > c.right + 1 || b.left < c.left - 1) corta = true; }
      if (new Set(L.map(x => Math.round(x.top))).size > 1 || corta) M.push((corta ? 'cortada' : 'partida') + ' «' + t.parentElement.closest('p,li,h2,h3,button,a,small,div').textContent.trim().slice(0, 70) + '» ' + (p.closest('[class]')?.className || p.tagName)); } }
  return { n, M }; })`);
const revisar = async (donde, min = 1) => {
  await hasta(`document.querySelectorAll('fe-cha').length >= ${min}`).catch(() => {}); await hasta(`!document.getAnimations().some(a => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)`);
  const { n, M } = await mirar(); vistas += n; ok(`${donde}: ${n} fechas${M.length ? ' · ' + [...new Set(M)].join(' | ') : ''}`, n >= min && !M.length); };
const tocar = async s => { await hasta(`!!document.querySelector(${JSON.stringify(s)})`); await ev(`document.querySelector(${JSON.stringify(s)}).click(); true`); };
try {
  for (const w of [360, 375, 412]) {
    await limpio(); await pantalla(w, false); await sesion('duenio', { email: 'd@x.com', nombre: 'Leandro', perfilOk: true });
    await ev(`localStorage.setItem('cancionero:prefs', '{"modos":{"r1":"m","r2":"m","r3":"m","r4":"m"}}'); true`);
    for (const [h, min] of [['#/inicio', 1], ['#/reuniones', 2], ['#/historial', 1], ['#/reunion/r1', 1], ['#/reunion/r2', 1], ['#/reunion/r3', 1], ['#/reunion/r4/editar', 0], ['#/cancion/c0', 1], ['#/ajustes', 1],
      ['#/ajustes/avisos', 1], ['#/ajustes/revisiones', 6], ['#/ajustes/sesiones', 3], ['#/ajustes/dispositivos', 3], ['#/ajustes/invitaciones', 5], ['#/ajustes/cargadas', 2], ['#/ajustes/borradores', 1],
      ['#/ajustes/registro/canciones', 3], ['#/ajustes/registro/reuniones', 5], ['#/ajustes/usuarios/cc', 10]]) {
      await abrir(h); await revisar(`${w} · ${h}`, min); if (/r1$|r2$|revisiones|usuarios|invitaciones|reuniones$/.test(h)) await foto(h.slice(2).replace(/\W/g, '-') + '-' + w); }
    await abrir('#/ajustes/invitaciones'); await hasta(`!!document.querySelector('.invbs')`); ok(`${w} · los botones no tapan “Anulada el …”`, await ev(`[...document.querySelectorAll('.invl > li')].every(l => { const m = l.querySelector('.invm'); return m.scrollWidth <= m.clientWidth + 1 && l.querySelector('.invbs').getBoundingClientRect().top >= m.getBoundingClientRect().bottom; })`));
    await abrir('#/ajustes/usuarios/cc'); await ev(`document.querySelectorAll('details').forEach(d => { d.open = true; }); true`); await revisar(`${w} · detalle con todo desplegado`, 10);
    await abrir('#/cancion/c0'); await tocar('#ppb'); await ev(`document.querySelectorAll('details').forEach(d => { d.open = true; }); true`); await revisar(`${w} · canción, tonos por persona e historial de cambios`, 3);
    for (const r of ['r1', 'r2']) {
      await abrir('#/reunion/' + r); await tocar('#ed'); await revisar(`${w} · editar ${r}, con la flecha que la nombra`, 2); if (r === 'r2') await foto('editar-r2-' + w); await tocar('[data-re="banda"]'); await hasta(`!!document.querySelector('#bnd')`); await revisar(`${w} · banda de ${r}`, 0);
      await abrir('#/reunion/' + r); await tocar('#rmas'); await revisar(`${w} · menú de ${r}`, 1); }
    // Cualquier texto que aparezca, en cualquier ancho y lugar: título, aviso, botón (flex) y ayuda.
    await ev(`(() => { const d = document.createElement('div'); d.id = 'zz'; d.innerHTML = [60, 90, 120, 150, 180, 210, 240, 270, 300].map(a => ['h2 class="title"', 'p class="err"', 'button style="display:flex;width:100%"', 'small'].map(e => '<div style="width:' + Math.max(a, e[0] === 'h' ? 190 : 100) + 'px"><' + e + '>Quedó para el Domingo 27-12-2026 (antes, 5/1)</' + e.split(' ')[0] + '></div>').join('')).join(''); document.querySelector('#app').append(d); return true; })()`);
    await revisar(`${w} · a todos los anchos`, 70);
    ok(`${w} · en un botón flex el texto sigue siendo una pieza y no pierde espacios`, await ev(`(() => { const b = document.querySelector('#zz button'); return b.children.length === 1 && b.textContent === 'Quedó para el Domingo 27-12-2026 (antes, 5/1)'; })()`));
    ok(`${w} · “Domingo” arriba y la fecha entera abajo`, await ev(`(() => { const d = document.createElement('div'); d.style.width = '200px'; d.innerHTML = '<h2 class="title">Domingo 27-12-2026</h2>'; document.querySelector('#app').append(d); return new Promise(ok => requestAnimationFrame(() => {
      const h = d.firstChild, f = h.querySelector('fe-cha'), r = document.createRange(); r.selectNode(h.firstChild); const a = r.getBoundingClientRect(), b = f.getBoundingClientRect(); ok(f.textContent === '27-12-2026' && f.getClientRects().length === 1 && b.top >= a.bottom - 8); })); })()`));
  }
  ok(`${vistas} fechas miradas`, vistas > 450);
  await ev(`(() => { const s = document.createElement('style'); s.textContent = 'fe-cha { white-space: normal !important; }'; document.head.append(s); return true; })()`);
  ok('sin la regla, el control las encuentra partidas', (await mirar()).M.some(x => x.startsWith('partida')));
  // v346: lo importado a la noche decía el día siguiente (la hora del motor está en UTC).
  await cdp('Emulation.setTimezoneOverride', { timezoneId: 'America/Argentina/Buenos_Aires' }, S); await abrir('#/ajustes'); await hasta(`document.body.innerText.includes('importadas el')`);
  ok('importado a las 23:27 del 28: dice 28', await ev(`document.body.innerText.includes('Canciones importadas el 28-12-2026')`));
} catch (e) { ok(e.stack, false); }
await fin(); console.log(mal ? `${mal} MAL` : 'TODO OK'); process.exit(mal ? 1 : 0);
