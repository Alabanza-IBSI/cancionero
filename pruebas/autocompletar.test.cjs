// v289: la barra de autocompletar de Chrome (llave, tarjeta, ubicación) no tiene uso en la app. Todo campo de texto de la
// app (input que no sea casilla/opción/archivo/rango, y textarea) lleva autocomplete="off"; ninguno es type="password"
// (la clave de 4 números es texto con puntos, .pin) ni pide name/email/tel/address/cc-*. Revisa el código: js/*.js y las
// páginas .html, también los campos que se arman con createElement. Correr: node pruebas/autocompletar.test.cjs
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const archivos = [...fs.readdirSync(path.join(RAIZ, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f),
  ...fs.readdirSync(RAIZ).filter(f => f.endsWith('.html'))];
const NO = /type=["']?(checkbox|radio|file|range|hidden|button|submit|color)\b/i;
const mal = [];
let campos = 0;
for (const a of archivos) {
  const s = fs.readFileSync(path.join(RAIZ, a), 'utf8');
  for (const m of s.matchAll(/<(input|textarea)\b[^>]*>/g)) {
    const t = m[0]; if (NO.test(t)) continue; campos++;
    const linea = s.slice(0, m.index).split('\n').length;
    if (!/autocomplete="off"/.test(t)) mal.push(`${a}:${linea} sin autocomplete="off": ${t.slice(0, 90)}`);
    if (/type=["']?password/.test(t)) mal.push(`${a}:${linea} type=password: ${t.slice(0, 90)}`);
  }
  for (const m of s.matchAll(/autocomplete=["'](name|email|tel|street-address|address[^"']*|cc-[^"']*|new-password|current-password|username)["']/g))
    mal.push(`${a}:${s.slice(0, m.index).split('\n').length} autocomplete="${m[1]}"`);
  // Campos armados con createElement: tienen que recibir autocomplete = 'off' en las líneas siguientes.
  for (const m of s.matchAll(/createElement\(['"](input|textarea)['"]\)/g)) {
    const resto = s.slice(m.index, m.index + 400);
    if (!/autocomplete\s*=\s*['"]off['"]|setAttribute\(['"]autocomplete['"],\s*['"]off['"]\)/.test(resto) && !/document\.execCommand\('copy'\)/.test(resto))
      mal.push(`${a}:${s.slice(0, m.index).split('\n').length} createElement('${m[1]}') sin autocomplete off`);
  }
}
if (campos < 30) mal.push(`solo encontró ${campos} campos: ¿cambió la forma de armarlos?`);
if (mal.length) { console.log('autocompletar: FALLA\n' + mal.join('\n')); process.exit(1); }
console.log(`autocompletar: ok (${campos} campos de texto con autocomplete="off", ninguno de contraseña ni de datos personales)`);
