// Segunda tanda: estructura inspirada en OnStage (pestañas abajo, títulos grandes, un acento, setlist con notas)
// con dos pieles: Atril (ámbar oscuro) y la paleta actual de la app (DESIGN.md). Solo local.
const fs = require('fs'), path = require('path');
const OUT = process.argv[2];
const songs = require(path.join(OUT, '..', 'data', 'songs.json'));
const by = id => songs.find(s => s.id === id);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const LETRA = [
  { sec: 'Verso 1', din: 'La intro arranca solo piano' },
  [['Em', 'Ante ti postrado, '], ['G', 'estoy aquí']],
  [['', 'Te rindo mi '], ['D', 'ser, te rindo mi '], ['C', 'ser']],
  { sec: 'Verso 2' },
  [['Em', 'Con tu amor, atráe'], ['G', 'me Señor']],
  [['', 'Vengo a tus '], ['D', 'pies, vengo '], ['C', 'a tus pies']],
  { sec: 'Coro 1', din: 'Solo batería y voz' },
  [['', 'A ti '], ['Em', 'me rindo, a ti me '], ['G', 'rindo']],
  [['', 'Te quiero '], ['Am', 'conocer, más de ti '], ['C', 'conocer']],
];
const letra = LETRA.map(l => !Array.isArray(l)
  ? `<div class="sec"><span class="sec-n">${l.sec}</span>${l.din ? `<span class="din">${l.din}</span>` : ''}</div>`
  : `<div class="ln">${l.map(([c, t]) => `<span class="sg"><b class="ch">${c || '&nbsp;'}</b><span>${esc(t)}</span></span>`).join('')}</div>`).join('');

const REUNION = [
  { nota: 'Bienvenida y oración' },
  { id: 'a-ti-me-rindo', tono: 'G', quien: 'Raquel', din: 'Final solo piano y voz' },
  { nota: 'Lectura: Juan 3:16', det: 'Se lee Juan 3:16 y se habla del amor de Dios. Raquel invita a orar en parejas.' },
  { nota: 'Se ora' },
  { id: 'alaba', tono: 'G', quien: 'Camilo', din: 'Arranca toda la banda' },
  { nota: 'Versículo y ministración mientras arranca la siguiente' },
  { id: 'tumbas-a-jardines', tono: 'C', quien: 'Camilo' },
];
const lista = songs.slice().sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));

const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  home: ic('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>'),
  songs: ic('<path d="M4 7h11M4 12h8M4 17h6"/><path d="M17 17V7l4-1"/><circle cx="15.5" cy="17" r="2"/>'),
  cal: ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  gear: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  search: ic('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'), minus: ic('<path d="M5 12h14"/>'),
  back: ic('<path d="M15 5l-7 7 7 7"/>'), chev: ic('<path d="M9 6l6 6-6 6"/>'),
  play: ic('<path d="M7 5l12 7-12 7z"/>'), sun: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'),
  pedal: ic('<rect x="3" y="9" width="18" height="10" rx="2"/><path d="M8 9V6h8v3"/><circle cx="8" cy="14" r="1.5"/><circle cx="16" cy="14" r="1.5"/>'),
  more: ic('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
  filter: ic('<path d="M4 7h16M7 12h10M10 17h4"/>'),
};
const tabs = act => `<nav class="tabs">${[['home', 'Inicio'], ['songs', 'Canciones'], ['cal', 'Reuniones'], ['gear', 'Ajustes']].map(([k, t]) => `<a class="${k === act ? 'on' : ''}">${I[k]}<span>${t}</span></a>`).join('')}</nav>`;

function page(d) {
  let n = 0;
  const setlist = REUNION.map(x => x.nota
    ? `<li class="m"><div class="m-t">${x.nota}</div>${x.det ? `<div class="m-d">${x.det}</div>` : ''}</li>`
    : `<li class="c"><span class="c-n">${++n}</span><div class="c-b"><div class="c-t">${by(x.id).titulo}</div><div class="c-m"><span class="k">${x.tono}</span>${x.quien}${x.din ? ` · ${x.din}` : ''}</div></div>${I.chev}</li>`).join('');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cancionero · ${d.name}</title><link href="${d.fonts}" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}ul{list-style:none}a{color:inherit;text-decoration:none}
:root{${d.vars}}
body{background:var(--desk);color:var(--deskInk);font-family:var(--ui);padding:32px 24px 48px}
.hd{max-width:1620px;margin:0 auto 24px}.hd h1{font-size:22px}.hd p{opacity:.85;font-size:14px;margin-top:4px}
.row{display:flex;gap:28px;flex-wrap:nowrap;justify-content:center}.cap{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.85;margin-bottom:8px}
.ph{width:375px;height:780px;position:relative;overflow:hidden;border-radius:32px;background:var(--bg);color:var(--ink);box-shadow:0 20px 50px rgba(0,0,0,.3);display:flex;flex-direction:column}
.scr{flex:1;overflow:hidden;padding:0 18px}
svg{width:22px;height:22px;flex:none}
.top{display:flex;align-items:center;justify-content:space-between;padding:26px 0 16px}
.big{font:var(--titleW) 36px/1 var(--title);letter-spacing:-.02em}.big small{color:var(--mute);font-weight:inherit;margin-right:6px}
.rb{width:48px;height:48px;border-radius:50%;background:var(--surf);border:0;color:var(--ink);display:grid;place-items:center}
.tabs{display:flex;border-top:1px solid var(--line);background:var(--bar);padding:8px 0 14px}
.tabs a{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;color:var(--mute)}.tabs a.on{color:var(--ink)}.tabs a.on svg{color:var(--acc)}
.k{font:600 13px var(--mono);background:var(--surf2);color:var(--ink);padding:2px 8px;border-radius:6px;margin-right:6px}
/* inicio */
.hoy{background:var(--hero);color:var(--heroInk);border-radius:22px;padding:18px;margin-bottom:12px}
.hoy-k{font-size:13px;opacity:.85}.hoy-t{font:var(--titleW) 26px/1.1 var(--title);margin:6px 0 2px}.hoy-d{font-size:14px;opacity:.85}
.hoy ol{list-style:none;margin:14px 0}.hoy li{display:flex;align-items:center;padding:5px 0;font-size:16px}.hoy .k{background:var(--heroChip);color:var(--hero)}
.hoy-b{display:flex;gap:8px}.hoy-b button{flex:1;height:46px;border-radius:12px;border:0;font:600 15px var(--ui);display:flex;align-items:center;justify-content:center;gap:6px}
.b1{background:var(--heroInk);color:var(--hero)}.b2{background:rgba(255,255,255,.12);color:var(--heroInk)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tile{background:var(--surf);border-radius:20px;padding:16px;height:112px;display:flex;flex-direction:column;justify-content:space-between}
.tile b{font:700 30px var(--mono)}.tile span{color:var(--mute);font-size:14px}
.sub{font-size:15px;font-weight:600;margin:20px 0 8px}
.prox li{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line);font-size:15px}.prox span{color:var(--mute)}
/* canciones */
.srch{display:flex;align-items:center;gap:10px;height:50px;border:1px solid var(--line);border-radius:14px;padding:0 14px;color:var(--mute);margin-bottom:12px;font-size:16px}.srch span{flex:1}
.ls li{display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--surf);border-radius:16px;margin-bottom:8px}
.ls .t{font-size:17px;font-weight:600}.ls .a{display:flex;align-items:center;margin-top:5px;color:var(--mute);font-size:14px;white-space:nowrap;overflow:hidden}
.ls .k{flex:none}.ls>li>div{flex:1;min-width:0}
/* reunión */
.rh{display:flex;align-items:center;gap:10px;padding:22px 0 10px}.rh .t{font-weight:600;font-size:17px;flex:1}.cnt{background:var(--surf);border-radius:99px;padding:2px 10px;font-size:14px;color:var(--mute)}
.pill2{display:flex;background:var(--surf);border-radius:99px;padding:4px}.pill2 svg{width:20px;height:20px;margin:8px 10px}
.meta{font:var(--titleW) 26px/1.1 var(--title);margin:4px 0 2px}.meta2{color:var(--mute);font-size:14px;margin-bottom:14px}
.sl li{border-radius:16px;margin-bottom:8px}
.c{display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--surf)}.c-n{font:700 15px var(--mono);color:var(--mute);width:16px}
.c-b{flex:1}.c-t{font-size:17px;font-weight:600}.c-m{display:flex;align-items:center;color:var(--mute);font-size:13px;margin-top:5px}.c svg{color:var(--mute);width:18px}
.m{padding:10px 14px;background:var(--note);color:var(--noteInk)}.m-t{font-weight:600;font-size:15px}.m-d{font-size:13px;opacity:.85;margin-top:3px;line-height:1.45}
/* canción */
.sh{display:flex;align-items:center;gap:8px;padding:18px 14px 8px}.sh .tw{flex:1;min-width:0}.sh .t{font:var(--titleW) 21px/1.1 var(--title)}.sh .s{color:var(--mute);font-size:13px;margin-top:2px}
.rb.s{width:42px;height:42px}
.st{display:flex;gap:6px;padding:0 14px 8px;flex-wrap:wrap}.st span{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--mute);background:var(--surf);padding:4px 10px 4px 7px;border-radius:99px}.st svg{width:15px;height:15px;color:var(--acc)}
.dots{display:flex;gap:5px;margin-left:auto;align-items:center}.dots i{width:7px;height:7px;border-radius:50%;background:var(--line)}.dots i.on{background:var(--acc);width:18px;border-radius:4px}
.ctl{display:flex;justify-content:space-between;margin:0 14px;padding:6px;background:var(--surf);border-radius:14px}
.g{display:flex;align-items:center;gap:4px}.gl{font-size:12px;color:var(--mute);margin:0 4px 0 6px}
.cb{width:40px;height:40px;border-radius:10px;border:0;background:var(--surf2);color:var(--ink);display:grid;place-items:center;font:600 15px var(--ui)}.cb svg{width:18px}
.cv{font:700 20px var(--mono);color:var(--chord);width:30px;text-align:center}
.sheet{padding:6px 18px;font:var(--lyric)}
.sg{display:inline-flex;flex-direction:column;vertical-align:top;white-space:pre}.ln{margin-bottom:6px}
.ch{font:700 19px var(--mono);color:var(--chord)}
.sec{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:16px 0 6px}
.sec-n{font:700 13px var(--ui);text-transform:uppercase;letter-spacing:.08em;color:var(--sect)}
.din{font-size:13px;font-weight:600;color:var(--dinInk);background:var(--din);padding:3px 10px;border-radius:8px}
.swipe{display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding:12px 14px 16px;background:var(--bar);font-size:13px;color:var(--mute)}
.swipe b{display:block;color:var(--ink);font-size:15px}.swipe div:last-child{text-align:right}
.peek{position:absolute;right:0;top:45%;width:10px;height:90px;border-radius:8px 0 0 8px;background:var(--surf2)}
.nov li{align-items:center}.nov small{display:block;color:var(--mute);font-size:13px;margin-top:2px}.nov span{font-size:13px}
.vacio{color:var(--mute);font-size:16px;text-align:center;margin-top:220px}
.num{color:var(--mute);font-size:15px;margin-top:6px}
.hoy .q{margin-left:auto;font-size:14px;opacity:.8}
.esc{display:flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:99px;border:0;background:var(--surf2);color:var(--ink);font:600 14px var(--ui)}.esc svg{width:16px;height:16px;color:var(--acc)}
.bar{display:flex;gap:4px;padding:6px 12px 10px;justify-content:space-between;align-items:center}
.bar button{height:42px;min-width:30px;padding:0 6px;white-space:nowrap;border-radius:10px;border:1px solid var(--line);background:var(--surf);color:var(--ink);font:600 14px var(--ui)}
.bar .off{opacity:.45}
.seg{display:flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surf)}.seg button{border:0;border-radius:0}.seg button+button,.seg b+button{border-left:1px solid var(--line)}
.seg b{display:grid;place-items:center;min-width:28px;font:700 17px var(--mono);color:var(--chord);border-left:1px solid var(--line)}
.nav{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding:10px 14px 14px;background:var(--bar)}
.nav button{height:46px;border-radius:12px;border:0;background:var(--surf2);color:var(--ink);display:flex;align-items:center;gap:8px;padding:0 12px;font:600 16px var(--ui)}
.nav .p{width:46px;justify-content:center;opacity:.35}.nav .n .k{margin:0;font:700 16px var(--ui);padding:3px 9px;color:var(--chord);background:var(--bg)}.pos{color:var(--mute);font-size:14px}.nav svg{width:18px}
.grp-t{font-size:13px;color:var(--mute);text-transform:uppercase;letter-spacing:.06em;margin:6px 0 8px}
.opt{display:flex;align-items:center;gap:12px;background:var(--surf);border-radius:16px;padding:14px}.opt div{flex:1}.opt b{display:block;font-size:16px}.opt span{color:var(--mute);font-size:13px}
.tg{width:48px;height:28px;border-radius:99px;background:var(--line);position:relative;flex:none}.tg::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff}
.tg.on{background:var(--acc)}.tg.on::after{left:23px}
${d.css || ''}
</style></head><body>
<div class="hd"><h1>${d.name}</h1><p>${d.line}</p></div>
<div class="row">

<section><div class="cap">1 · Inicio</div><div class="ph"><div class="scr">
  <div class="top"><div class="big">Inicio</div></div>
  <div class="hoy"><div class="hoy-k">Próxima reunión</div><div class="hoy-t">Domingo 13-12-2026</div><div class="hoy-d">Dirige Raquel</div>
    <ol>${REUNION.filter(x => x.id).map(x => `<li><span class="k">${x.tono}</span>${by(x.id).titulo}<span class="q">${x.quien}</span></li>`).join('')}</ol>
    <div class="hoy-b"><button class="b2">Ver reunión</button><button class="b1">${I.play}Empezar</button></div></div>
  <div class="sub">Novedades</div>
  <ul class="prox nov">
    <li><div>Tumbas a jardines<small>Canción nueva</small></div><span>hoy</span></li>
    <li><div>Alaba<small>Link para escuchar</small></div><span>ayer</span></li>
    <li><div>Roca firme<small>Acordes corregidos</small></div><span>04-12</span></li>
  </ul>
</div>${tabs('home')}</div></section>

<section><div class="cap">1b · Inicio sin nada</div><div class="ph"><div class="scr">
  <div class="top"><div class="big">Inicio</div></div>
  <div class="vacio">No hay nada que ver aquí.</div>
</div>${tabs('home')}</div></section>

<section><div class="cap">2 · Canciones</div><div class="ph"><div class="scr">
  <div class="top"><div><div class="big">Canciones</div><div class="num">12 canciones</div></div><button class="rb">${I.plus}</button></div>
  <div class="srch">${I.search}<span>Nombre, intérprete o tono</span>${I.filter}</div>
  <ul class="ls">${lista.map(s => `<li><div><div class="t">${s.titulo}</div><div class="a"><span class="k">${s.tono}</span>${s.interprete}</div></div></li>`).join('')}</ul>
</div>${tabs('songs')}</div></section>

<section><div class="cap">3 · Reunión</div><div class="ph"><div class="scr">
  <div class="rh">${I.back}<span class="t">Reunión</span><div class="pill2">${I.play}${I.more}</div></div>
  <div class="meta">Domingo 13-12-2026</div><div class="meta2">Dirige Raquel · 3 canciones</div>
  <ul class="sl">${setlist}</ul>
</div>${tabs('cal')}</div></section>

<section><div class="cap">4 · Canción (formato actual)</div><div class="ph">
  <div class="sh"><button class="rb s">${I.back}</button><div class="tw"><div class="t">A ti me rindo</div><div class="s">Hillsong · Dirige Raquel</div></div><button class="esc">${I.play}Escuchar</button></div>
  <div class="bar"><span class="seg"><button>−½</button><b>G</b><button>+½</button></span><button class="off">Orig.</button><button>C</button><span class="seg"><button>A−</button><button>A+</button></span><button>Cantante</button></div>
  <div class="scr sheet">${letra}</div>
  <div class="nav"><button class="p" disabled>${I.back}</button><span class="pos">1 de 3</span><button class="n">Alaba <span class="k">G</span>${I.chev}</button></div>
</div></section>

<section><div class="cap">5 · Ajustes</div><div class="ph"><div class="scr">
  <div class="top"><div class="big">Ajustes</div></div>
  <div class="grp-t">Durante la reunión</div>
  <div class="opt"><div><b>Pantalla siempre encendida</b><span>No se apaga mientras haya una canción abierta</span></div><i class="tg on"></i></div>
</div>${tabs('gear')}</div></section>

</div></body></html>`;
}

const V = [
{ file: 'atril-v2.html', name: 'Atril v2', line: 'Atril (negro cálido y ámbar) con la estructura vista en OnStage: pestañas abajo, títulos grandes, un solo acento, notas intercaladas en la reunión',
  fonts: 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@600;800&display=swap',
  vars: `--desk:#0a0909;--deskInk:#ede6da;--bg:#121010;--bar:#171513;--surf:#1f1c19;--surf2:#2d2925;--line:#2d2925;--ink:#ede6da;--mute:#9a9186;--acc:#ffb547;
--hero:#ffb547;--heroInk:#121010;--heroChip:#121010;--chord:#ffb547;--sect:#ff6b4a;--din:#ede6da;--dinInk:#121010;--note:#2a2116;--noteInk:#ffd08a;
--ui:'Atkinson Hyperlegible',sans-serif;--title:'Atkinson Hyperlegible',sans-serif;--titleW:700;--mono:'JetBrains Mono',monospace;--lyric:400 21px/1.25 'Atkinson Hyperlegible',sans-serif`,
  css: `.hoy .k{color:#ffb547}.b2{background:rgba(18,16,16,.12)!important;color:#121010!important}` },
{ file: 'app-v2.html', name: 'App actual v2', line: 'Los colores y fuentes actuales de la app (DESIGN.md: azul marino, Fraunces, Inter, JetBrains Mono) con la estructura vista en OnStage',
  fonts: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap',
  vars: `--desk:#dfe8f5;--deskInk:#1d2236;--bg:#f2f5fa;--bar:#ffffff;--surf:#ffffff;--surf2:#e2edf9;--line:#d8e0ec;--ink:#1d2236;--mute:#566380;--acc:#06457f;
--hero:#06457f;--heroInk:#f2f5fa;--heroChip:#cfe0f7;--chord:#036cb8;--sect:#c2410c;--din:#fde7d9;--dinInk:#9a3412;--note:#dfe8f5;--noteInk:#06457f;
--ui:Inter,system-ui,sans-serif;--title:Fraunces,Georgia,serif;--titleW:600;--mono:'JetBrains Mono',monospace;--lyric:400 21px/1.25 Inter,system-ui,sans-serif`,
  css: `.ph{box-shadow:0 20px 50px rgba(6,69,127,.18)}` },
];
for (const d of V) fs.writeFileSync(path.join(OUT, d.file), page(d));
