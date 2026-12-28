// Pone a la versión del pase el número que sigue al último publicado (origin/desarrollo). Correr justo antes de desplegar y publicar:
//   git fetch && node pase/numero.mjs      Lo comprueba pruebas/pase.test.cjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const RE = /VERSION = 'v(\d+)-[^']*'/, pub = RE.exec(execFileSync('git', ['show', 'origin/desarrollo:sw.js'], { encoding: 'utf8' })), n = +pub[1] + 1;
const d = new Date(), hoy = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
for (const [f, re, por] of [['sw.js', RE, `VERSION = 'v${n}-${hoy}'`], ['js/config.js', /\{ v\d+: 'v1\.0\.0'/, `{ v${n}: 'v1.0.0'`], ['motor/Config.js', /PASE_MIN_V_ = \d+/, `PASE_MIN_V_ = ${n}`]]) {
  const p = new URL('../' + f, import.meta.url), s = readFileSync(p, 'utf8'); if (!re.test(s)) throw new Error('No encuentro el número en ' + f); writeFileSync(p, s.replace(re, por));
}
console.log(`Publicada: v${pub[1]}. La del pase: v${n}.`);
