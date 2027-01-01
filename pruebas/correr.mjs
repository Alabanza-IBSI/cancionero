// Corre las pruebas en paralelo (v309). Cada una con su Chrome, su puerto (los elige el sistema) y su carpeta temporal: no se pisan.
// Un comando no pasa de 5 minutos: corre lo que entra, guarda por dónde va y sale; repetir el mismo comando sigue hasta "FIN".
//   timeout -k 10 300 node pruebas/correr.mjs                    la suite completa (repetir hasta FIN)
//   timeout -k 10 300 node pruebas/correr.mjs ensayo calendario  solo esas (por nombre o parte)
//   --nueva: empieza de cero. A=<n>: cuántas a la vez (6).
import { spawn, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir, freemem } from 'node:os';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url)), A = +process.env.A || 6, MEM = .6 * 2 ** 30, T0 = Date.now(), CORTE = 285000, UNA = 280000;
const args = process.argv.slice(2), quiero = args.filter(x => !x.startsWith('--')), base = join(tmpdir(), 'cancionero-pruebas'), ESTADO = join(base, 'estado.json'), TIEMPOS = join(base, 'tiempos.json');
mkdirSync(base, { recursive: true });
const leer = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return d; } }, tiempos = leer(TIEMPOS, {});
const L = readdirSync(AQUI).filter(f => /\.test\.(mjs|cjs)$/.test(f) && (!quiero.length || quiero.some(q => f === q || f.startsWith(q)))).sort(), id = L.join();
if (!L.length) { console.log('No hay pruebas con ese nombre.'); process.exit(1); }
let E = leer(ESTADO, null); if (!E || E.id !== id || E.fin || args.includes('--nueva')) E = { id, ms: 0, hechas: {} };
// Mide tiempo de procesador: con otros Chrome al lado el mismo código da el doble o más (18-26 ms sola, 60 acompañada). Corre sola.
const SOLA = /^usuarios-app\./; let ocupada = false;
const dura = f => tiempos[f] || (f.endsWith('.cjs') ? 5000 : 120000);
const faltan = L.filter(f => !E.hechas[f]).sort((a, b) => dura(b) - dura(a)); let corren = 0, minimo = freemem();
// v364: cada prueba ocupa unos 0,7 GB, pero recién a los segundos: sin contar lo que falta de las recién lanzadas salían seis juntas con 1,2 GB libres,
// la máquina quedaba en 0,1 y alguna se colgaba o se caía. Cada lanzada reserva lo suyo 15 s; las .cjs no abren Chrome.
const PESO = .75 * 2 ** 30, lanzadas = [], libre = () => freemem() - lanzadas.filter(t => Date.now() - t < 15000).length * PESO;
const una = f => new Promise(ok => { const t = Date.now(), tmp = join(base, f); mkdirSync(tmp, { recursive: true }); let s = '', cortada = false;
  const p = spawn(process.execPath, [join(AQUI, f)], { cwd: join(AQUI, '..'), env: { ...process.env, TEMP: tmp, TMP: tmp, FUENTES: join(tmpdir(), 'cancionero-fuentes') } });
  const suma = d => { s = (s + d).slice(-6000); }; p.stdout.on('data', suma); p.stderr.on('data', suma);
  const tope = setTimeout(() => { cortada = true; spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']); }, Math.min(UNA, CORTE - (t - T0)));
  p.on('exit', c => { clearTimeout(tope); minimo = Math.min(minimo, freemem()); ok({ f, ms: Date.now() - t, c: cortada ? 124 : c, s, sola: t - T0 < 5000 }); }); });
await new Promise(fin => { const seguir = () => {
  // Una que no entra en lo que queda del comando espera al siguiente (salvo que recién empiece).
  for (let k = 0; k < faltan.length && corren < A && !ocupada;) { const f = faltan[k]; if (corren && SOLA.test(f)) { k++; continue; } if (corren && libre() < MEM + PESO) break;   // sin memoria, Chrome se cae: espera a que termine otra
    if (Date.now() - T0 > 5000 && Date.now() - T0 + dura(f) * 1.2 > CORTE) { k++; continue; }
    faltan.splice(k, 1); corren++; if (!f.endsWith('.cjs')) lanzadas.push(Date.now()); ocupada = SOLA.test(f); una(f).then(r => { corren--; ocupada = false; if (r.c === 124 && !r.sola) { tiempos[f] = Math.max(dura(f) * 1.5, r.ms); }   // no le alcanzó lo que quedaba: va primera en el próximo
      else { E.hechas[f] = { c: r.c, ms: r.ms }; if (r.c !== 124) tiempos[f] = r.ms; if (r.c) console.log(`FALLA ${f} (${r.c})\n${r.s.slice(-1500)}`); }
      writeFileSync(TIEMPOS, JSON.stringify(tiempos)); writeFileSync(ESTADO, JSON.stringify(E)); seguir(); }); }
  if (!corren) { clearInterval(reloj); fin(); } }, reloj = setInterval(() => seguir(), 3000); seguir(); });
// Chrome sin ventana que hayan quedado: solo los de estas pruebas (su perfil está en la carpeta temporal de acá).
spawnSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*cancionero-pruebas*' } | % { Stop-Process -Id $_.ProcessId -Force -EA SilentlyContinue }"]);
L.forEach(f => { try { rmSync(join(base, f), { recursive: true, force: true }); } catch {} });
E.ms += Date.now() - T0; const H = Object.entries(E.hechas), mal = H.filter(([, x]) => x.c); E.fin = H.length === L.length; writeFileSync(ESTADO, JSON.stringify(E));
console.log(`${H.length} de ${L.length} · ${mal.length ? 'FALLAN: ' + mal.map(([f]) => f).join(', ') : 'todas bien'} · ${(E.ms / 60000).toFixed(1)} min · memoria libre mínima ${(minimo / 2 ** 30).toFixed(1)} GB · ${E.fin ? 'FIN' : 'SIGUE: repetir el comando'}`);
process.exit(mal.length ? 1 : 0);
