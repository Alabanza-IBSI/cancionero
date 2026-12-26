// v318: salir de Corregir canción o de Nueva reunión (flecha o atrás del celular) con cambios pregunta como Editar reunión: "Cancelar"
// deja todo igual, "Salir igual" sale y borra el borrador. Sin cambios sale directo; mientras guarda no se sale; recargar deja el aviso.
// 375 y 412 px (zoom 100 %), claro y oscuro, motor simulado. Correr: node pruebas/salir-editores.test.mjs   CAPTURAS=<carpeta>
import { arrancar } from './app-comun.mjs';
const linea = (a, b) => ({ t: 'pair', segs: [['G', a], ['C', b]] });
const S1 = { id: 's1', titulo: 'Uno de prueba', tono: 'G', fuente: 'Uno de prueba [G].docx', lineas: [{ t: 'sec', v: 'Estrofa', tono: 'G' }, linea('Letra inventada ', 'uno')] };
const REVS = { cargas: [{ id: 'k1', titulo: 'Carga inventada', email: 'otro@x.com', nombre: 'Otro', fecha: '2026-12-20T10:00:00Z', estado: 'publicada', datos: { titulo: 'Carga inventada', tono: 'G' }, original: '[Coro]\nG     C\nLetra cargada' }], pedidos: [], sugerencias: [], planilla: [] };
let soltar = null; const espera = () => new Promise(r => { soltar = r; });
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [S1], historial: [], reuniones: [], personas: ['Celia', 'Benito'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: REVS, avisos: [], sesiones: [], borradores: [] };
  if (a === 'revisiones') return REVS;
  if (a === 'editarCancion' || a === 'crearReunion') { await espera(); return { __err: { code: 'dato', error: 'No se aceptó.' } }; }
  return [];
};
const A = await arrancar(motor, 'salir-ed'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); }, J = JSON.stringify;
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`), hay = s => ev(`!!document.querySelector(${J(s)})`);
const tocar = async sel => { await hasta(`!!document.querySelector(${J(sel)})`); await quieto(); await ev(`document.querySelector(${J(sel)}).click(); true`); };
const recargar = async () => { await ev('window.__antes = 1; true'); await cdp('Page.reload', {}, S); await hasta(`!window.__antes && document.readyState === 'complete' && !document.querySelector('.esq')`, 20000); await pausa(300); await quieto(); };
const enPant = h => hasta(`location.hash === ${J(h)}`), sinHoja = () => hasta(`!document.querySelector('.tsheetw')`);
const salir = { flecha: () => tocar('a.back'), 'atrás': async () => { await quieto(); await ev('history.back(); true'); } };
const escribir = async (sel, t) => { await hasta(`!!document.querySelector(${J(sel)})`); await quieto(); await ev(`(() => { const e = document.querySelector(${J(sel)}); e.focus(); e.setSelectionRange(e.value.length, e.value.length); return true; })()`); await cdp('Input.insertText', { text: t }, S); };
const partes = async () => { await tocar('#cg-corr'); await hasta(`!!document.querySelector('[data-tx="0"]')`); };
const AV = '.seguir, .cgpend';
const EDS = {
  Corregir: { k: 'cancionero.corrige.s1', ruta: '#/canciones/corregir', fuera: '#/canciones', aviso: 'Seguir editando Uno de prueba',
    entrar: async () => { await abrir('#/cancion/s1/m'); await tocar('#edm'); await enPant('#/canciones/corregir'); }, cambiar: async () => { await partes(); await escribir('[data-tx="0"]', ' cambio'); },
    ver: `[...document.querySelectorAll('[data-tx], #cg-todo')].map(e => e.value)`, volver: async () => { await ev(`location.hash = '#/cancion/s1/m'; true`); await tocar('#edm'); await hasta(`!!document.querySelector('#cg-corr')`); }, guardar: async () => { await tocar('#cg-pub'); await tocar('#cg-pres #y'); } },
  Nueva: { k: 'cancionero.reunion.nueva', ruta: '#/reuniones/nueva', fuera: '#/reuniones', aviso: 'Seguir editando Nueva reunión',
    entrar: async () => { await abrir('#/reuniones'); await tocar('#nw'); await enPant('#/reuniones/nueva'); }, cambiar: () => escribir('#fn', ' cambio'),
    ver: `['#fd', '#fn', '#fp', '#fk'].map(s => document.querySelector(s).value)`, volver: async () => { await ev(`location.hash = '#/reuniones'; true`); await tocar('#nw'); await hasta(`!!document.querySelector('#fk')`); }, guardar: async () => { await escribir('#fk', '4821'); await tocar('#f .primary'); } },
};
let paso = '';
try {
  for (const w of [375, 412]) for (const osc of [false, true]) {
    await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', '{}'); true`);
    for (const [e, E] of Object.entries(EDS)) { const n = `${w}-${osc ? 'oscuro' : 'claro'} ${e}`, borr = () => ev(`localStorage.getItem('${E.k}')`), ver = () => ev(`JSON.stringify(${E.ver})`);
      const dialogo = async q => { await hasta(`!!document.querySelector('.tsheetw:not(.cierra) #ed-t')`); await quieto(); ok(J([await txt('#ed-t'), await txt('.tsheet .cbtn button')]) === '[["Si salís, no se guardan los cambios."],["Cancelar","Salir igual"]]' && await ev(`document.querySelector('#eds').classList.contains('danger') && location.hash === '${E.ruta}'`), `${n} ${q}: diálogo ${await txt('.tsheet')}`); };
      for (const [q, irse] of Object.entries(salir)) {
        paso = `${n} ${q} sin cambios`; await E.entrar(); ok(await ev(`innerWidth === ${w} && visualViewport.scale === 1`), `${n}: ancho o zoom`); if (e === 'Corregir') await partes(); await irse(); await hasta(`location.hash !== '${E.ruta}'`); await quieto(); ok(!await hay('.tsheetw') && await borr() === null, `${paso}: preguntó o dejó borrador`);
        paso = `${n} ${q} Cancelar`; await E.entrar(); await E.cambiar(); await pausa(700); const v = await ver(), b = await borr(); ok(!!b, `${n}: sin borrador`);
        for (const c of ['botón', 'atrás']) { await irse(); await dialogo(q); if (c === 'botón') { if (q === 'flecha') await foto('salir-' + n.replace(' ', '-')); await tocar('#edq'); } else await ev('history.back(); true'); await sinHoja(); await pausa(300); ok(await ver() === v && await borr() === b && await ev('location.hash') === E.ruta, `${paso} (${c}): cambió algo`); }
        paso = `${n} ${q} Salir igual`; await irse(); await dialogo(q); await tocar('#eds'); await enPant(E.fuera); await sinHoja(); await pausa(700); ok(await borr() === null && await ev(`document.querySelector('#app').children.length > 0`), `${paso}: borrador o pantalla vacía`);
        await recargar(); ok(await borr() === null && !await hay(AV), `${paso}: al recargar hay aviso`); await E.volver(); ok(!await hay(AV) && await ver() !== v, `${paso}: al volver ofrece Recuperar`);
      }
      paso = n + ' recargar'; await E.entrar(); await E.cambiar(); await pausa(700); const v = await ver(); await recargar(); await hasta(`!!document.querySelector('.seguir')`); ok((await txt('.segir'))[0] === E.aviso, `${paso}: ${await txt('.segir')}`);
      await tocar('.segir'); await hasta(`JSON.stringify(${E.ver.replace('.value)', '?.value)')}) === ${J(v)}`).catch(async () => fallas.push(`${paso}: no volvió igual ${await ver()} / ${v}`)); ok(!await hay('.tsheetw'), `${paso}: preguntó al recuperar`);
      // Mientras guarda no se sale ni se pregunta; si falla, todo sigue y se puede salir.
      paso = n + ' guardando'; soltar = null; await E.guardar(); for (let i = 0; !soltar && i < 50; i++) await pausa(100); await ev('history.back(); true'); await pausa(500); ok(await ev('location.hash') === E.ruta && !await hay('.tsheetw') && !!await borr(), `${paso}: salió`);
      soltar(); await hasta(`/No se aceptó/.test(document.querySelector('#app').innerText)`); await salir.flecha(); await dialogo('después de fallar'); await tocar('#eds'); await hasta(`location.hash !== '${E.ruta}'`); await sinHoja(); ok(await borr() === null, `${paso}: después de fallar quedó borrador`);
    }
    paso = `${w} solo la clave`; await EDS.Nueva.entrar(); await escribir('#fk', '48'); await salir.flecha(); await hasta(`!!document.querySelector('#eds')`); await tocar('#eds'); await enPant('#/reuniones'); await sinHoja();
    paso = `${w} revisión`; await abrir('#/ajustes/revisiones'); await tocar('[data-cor]'); await partes(); await escribir('[data-tx="0"]', ' x'); await salir.flecha(); await hasta(`!!document.querySelector('#eds')`); await tocar('#eds'); await enPant('#/ajustes/revisiones'); await sinHoja(); ok(await ev(`!localStorage.getItem('cancionero.corrige.r-k1')`), `${paso}: quedó borrador`);
  }
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await foto('falla').catch(() => {}); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 300)')); } catch {} }
await A.fin();
if (fallas.length) { console.log('salir-editores: FALLA', fallas); process.exit(1); }
console.log('salir-editores: ok (Corregir y Nueva reunión, flecha y atrás, con y sin cambios, guardando, recarga; 375/412 claro/oscuro)');
process.exit(0);
