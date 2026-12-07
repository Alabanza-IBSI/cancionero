// Dos direcciones nuevas que reemplazan a Himnario y Señal.
module.exports = (set, stroke, fill, P) => [
{
  file: 'vitral.html', name: 'Vitral', line: 'Azul petróleo profundo con acordes verde agua, partes con rieles de color y botones redondos y llenos, como luz entrando por un vitral',
  fonts: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Figtree:wght@500;700;800&display=swap',
  fontsTxt: 'Bricolage Grotesque (títulos) · Figtree (letra, acordes y UI)',
  colors: '#0c1d21 fondo · #13292e superficie · #e6f1ef texto · #5fe0c8 acordes · #ffd27a partes · #f28b82 dinámicas · #88a6a3 secundario',
  desk: '#081417', deskInk: '#e6f1ef', body: "'Figtree',sans-serif",
  icons: set(p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`),
  css: `
.ph{background:#0c1d21;color:#e6f1ef;border-radius:40px;border:6px solid #1b3439}
.top{display:flex;align-items:center;gap:12px;padding:22px 18px 12px}
.brand{font:800 30px/1 'Bricolage Grotesque';letter-spacing:-.03em;flex:1}
.ib{width:48px;height:48px;border-radius:50%;background:#13292e;border:0;color:#e6f1ef;display:grid;place-items:center}
.ttl-w{flex:1;min-width:0}.ttl{font:800 22px/1.1 'Bricolage Grotesque';letter-spacing:-.02em;flex:1}.sub,.cnt{color:#88a6a3;font-size:14px;font-weight:500}
.cnt{background:#13292e;padding:6px 12px;border-radius:99px;font-weight:800;color:#5fe0c8}
.key{font:800 16px 'Figtree';color:#0c1d21;background:#5fe0c8;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none}
.doors{display:grid;grid-template-columns:1.25fr 1fr;gap:10px;margin:8px 18px}
.door{border-radius:28px;padding:18px;display:flex;flex-direction:column;gap:2px;min-height:150px;color:#0c1d21}
.door:first-child{background:#5fe0c8}.door:last-child{background:#ffd27a}
.door-i{width:44px;height:44px;border-radius:50%;background:rgba(12,29,33,.12);display:grid;place-items:center;margin-bottom:auto}
.door-t{font:800 22px 'Bricolage Grotesque';margin-top:24px}.door-s{font-weight:700;font-size:13px;opacity:.75}
.next{margin:16px 18px;background:#13292e;border-radius:28px;padding:18px}
.next-k{display:flex;justify-content:space-between;align-items:center;color:#88a6a3;font-size:13px;font-weight:700}
.tag{background:#f28b82;color:#0c1d21;padding:4px 12px;border-radius:99px;font-weight:800}
.next-t{font:800 26px/1.1 'Bricolage Grotesque';margin:12px 0 2px}.next-d{color:#88a6a3;margin-bottom:12px}
.next-l li{display:flex;align-items:center;gap:12px;padding:6px 0;font-size:17px;font-weight:700}
.btn{margin-top:14px;width:100%;height:56px;border-radius:99px;border:0;background:#e6f1ef;color:#0c1d21;font:800 16px 'Figtree';display:flex;align-items:center;justify-content:center;gap:8px}
.search{display:flex;align-items:center;gap:10px;margin:4px 18px 10px;height:54px;padding:0 18px;border-radius:99px;background:#13292e;color:#88a6a3}
.search input{background:none;border:0;color:#e6f1ef;font:500 16px 'Figtree';flex:1;outline:0}.search input::placeholder{color:#88a6a3}
.songs{padding:0 10px}.songs li{display:flex;align-items:center;gap:12px;padding:10px;border-radius:20px}
.songs li:nth-child(odd){background:#10252a}
.sb{flex:1;min-width:0}.st{font-weight:800;font-size:17px}.sa{color:#88a6a3;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctl{display:flex;justify-content:space-between;margin:0 18px 6px;background:#13292e;border-radius:99px;padding:6px}
.grp{display:flex;align-items:center;gap:4px}.gl{font-size:12px;font-weight:700;color:#88a6a3;margin:0 4px 0 10px}
.cb{width:44px;height:44px;border-radius:50%;border:0;background:#1b3439;color:#e6f1ef;display:grid;place-items:center;font-weight:800}
.cb.sm{font-size:13px}.cb.lg{font-size:20px}.cv{font:800 20px 'Figtree';color:#5fe0c8;width:30px;text-align:center}
.sheet{padding:6px 18px 18px;font:500 21px/1.25 'Figtree'}
.ch{font:800 19px 'Figtree';color:#5fe0c8;margin-bottom:1px}
.sec{margin:18px 0 8px -18px;padding:6px 18px 6px 14px;border-left:4px solid #ffd27a;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.sec-n{font:800 16px 'Bricolage Grotesque';color:#ffd27a}
.din{font-size:13px;font-weight:800;color:#0c1d21;background:#f28b82;padding:3px 10px;border-radius:99px}
.meet{padding:4px 14px;display:flex;flex-direction:column;gap:8px}
.rs{display:flex;align-items:center;gap:12px;padding:14px;background:#13292e;border-radius:24px}
.rs-n{font:800 14px 'Figtree';color:#88a6a3;width:14px}.rs-b{flex:1}.rs-t{font:800 19px 'Bricolage Grotesque'}.rs-m{color:#88a6a3;font-size:13px}
.rs-m em{color:#f28b82;font-style:normal;font-weight:700}
.nota{display:flex;gap:10px;padding:2px 14px;color:#ffd27a;font-size:14px;font-weight:700}.nota svg{width:18px;height:18px}
.nota-d{color:#88a6a3;font-weight:500;margin-top:3px;line-height:1.4}`,
},
{
  file: 'cuaderno.html', name: 'Cuaderno', line: 'Cuaderno del ensayo: papel cuadriculado, acordes en birome azul, notas a mano como papelitos pegados y botones de borde irregular',
  fonts: 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&family=Kalam:wght@700&display=swap',
  fontsTxt: 'Lexend (letra y UI, hecha para leer fácil) · Kalam (títulos y notas a mano)',
  colors: '#f7f5ef papel · #dfe6ef cuadrícula · #1e2a3a texto · #1f4fd1 acordes (birome) · #d8462c partes (marcador) · #ffe98a papelito · #5f6b7a secundario',
  desk: '#c9cfc6', deskInk: '#1e2a3a', body: "'Lexend',sans-serif",
  icons: set(p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`),
  css: `
.ph{background:#f7f5ef;background-image:linear-gradient(#dfe6ef 1px,transparent 1px),linear-gradient(90deg,#dfe6ef 1px,transparent 1px);background-size:24px 24px;color:#1e2a3a;border-radius:14px;border-left:14px solid #1e2a3a}
.top{display:flex;align-items:center;gap:10px;padding:18px 16px 10px}
.brand{font:700 34px/1 'Kalam';flex:1;transform:rotate(-1.5deg)}
.ib{width:46px;height:46px;background:#f7f5ef;border:2px solid #1e2a3a;border-radius:255px 15px 225px 15px/15px 225px 15px 255px;color:#1e2a3a;display:grid;place-items:center}
.ttl-w{flex:1;min-width:0}.ttl{font:700 25px/1.05 'Kalam';flex:1}.sub,.cnt{color:#5f6b7a;font-size:13px}
.cnt{font:700 22px 'Kalam';color:#d8462c}
.key{font:700 16px 'Lexend';color:#1f4fd1;min-width:42px;height:38px;display:grid;place-items:center;border:2px solid #1f4fd1;border-radius:50% 45% 50% 40%/45% 50% 40% 50%;background:#f7f5ef}
.doors{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:6px 16px}
.door{background:#fff;border:2px solid #1e2a3a;border-radius:255px 15px 225px 15px/15px 225px 15px 255px;padding:16px;display:flex;flex-direction:column;color:#1e2a3a;box-shadow:3px 4px 0 #1e2a3a}
.door:last-child{transform:rotate(1deg)}
.door-i{color:#1f4fd1;margin-bottom:18px}.door-t{font:700 24px 'Kalam'}.door-s{color:#5f6b7a;font-size:13px}
.next{margin:22px 16px;background:#fff;border:2px solid #1e2a3a;padding:16px;position:relative}
.next::before{content:'';position:absolute;top:-12px;left:40%;width:80px;height:22px;background:rgba(255,233,138,.85);transform:rotate(-3deg)}
.next-k{display:flex;justify-content:space-between;font-size:13px;color:#5f6b7a}.tag{color:#d8462c;font:700 18px 'Kalam'}
.next-t{font:700 30px/1 'Kalam';margin:4px 0}.next-d{color:#5f6b7a;margin-bottom:10px;font-size:14px}
.next-l li{display:flex;align-items:center;gap:12px;padding:5px 0;font-size:17px}
.btn{margin-top:14px;width:100%;height:54px;background:#1f4fd1;color:#fff;border:0;border-radius:255px 15px 225px 15px/15px 225px 15px 255px;font:600 16px 'Lexend';display:flex;align-items:center;justify-content:center;gap:8px}
.search{display:flex;align-items:center;gap:10px;margin:4px 16px 8px;padding:0 14px;height:52px;background:#fff;border:2px solid #1e2a3a;border-radius:255px 15px 225px 15px/15px 225px 15px 255px;color:#5f6b7a}
.search input{border:0;background:none;font:400 16px 'Lexend';flex:1;outline:0;color:#1e2a3a}
.songs{margin:0 16px}.songs li{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1.5px solid #b8c4d4}
.sb{flex:1;min-width:0}.st{font-weight:600;font-size:17px}.sa{color:#5f6b7a;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctl{display:flex;justify-content:space-between;padding:4px 16px 10px}
.grp{display:flex;align-items:center;gap:4px}.gl{font:700 15px 'Kalam';color:#5f6b7a;margin-right:2px}
.cb{width:40px;height:40px;background:#fff;border:2px solid #1e2a3a;border-radius:50% 45% 50% 40%/45% 50% 40% 50%;display:grid;place-items:center;font:600 16px 'Lexend';color:#1e2a3a}
.cb.sm{font-size:12px}.cb.lg{font-size:20px}.cv{font:700 22px 'Lexend';color:#1f4fd1;width:34px;text-align:center}
.sheet{padding:4px 16px 16px;font:400 21px/1.3 'Lexend'}
.ch{font:700 19px 'Lexend';color:#1f4fd1}
.sec{margin:16px 0 6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.sec-n{font:700 22px 'Kalam';color:#d8462c;background:linear-gradient(transparent 55%,rgba(216,70,44,.18) 55%)}
.din{font:700 16px 'Kalam';background:#ffe98a;padding:2px 10px;transform:rotate(-1.5deg);box-shadow:1px 2px 0 rgba(0,0,0,.15)}
.meet{padding:2px 16px}
.rs{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1.5px solid #b8c4d4}
.rs-n{font:700 30px/1 'Kalam';color:#d8462c;width:20px}.rs-b{flex:1}.rs-t{font-weight:700;font-size:18px}.rs-m{color:#5f6b7a;font-size:13px}
.rs-m em{font:700 15px 'Kalam';color:#1e2a3a;background:#ffe98a;padding:0 4px;font-style:normal}
.nota{display:flex;gap:8px;margin:10px 0 10px 18px;padding:8px 12px;background:#ffe98a;font:700 17px/1.4 'Kalam';box-shadow:2px 3px 0 rgba(0,0,0,.12)}
.nota:nth-child(odd){transform:rotate(-.8deg)}.nota:nth-child(even){transform:rotate(.7deg)}
.nota svg{width:18px;height:18px;flex:none;margin-top:2px}.nota-d{font:400 14px/1.4 'Lexend';margin-top:4px}`,
},
];
