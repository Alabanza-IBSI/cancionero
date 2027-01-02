// Configuración pública de la PWA (sin secretos: las URL de Web App son públicas por diseño).
// - Pase a estable: el entorno sale de la dirección, así el mismo código sirve para las dos y un merge no las cruza:
//   …/cancionero/ → la alpha oficial (motor estable, IBSI). …/cancionero-beta/ y todo lo demás (localhost) → PRUEBA.
//   OJO: no publicar esto en …/cancionero/ antes del día del pase.
// - La iglesia se toma de ?c=<id de carpeta raíz>; si no hay, se usa `iglesia` de acá.
// - Sin iglesia, o con ?demo=1, la app funciona en modo demo (datos simulados en el teléfono).
const ESTABLE = globalThis.location?.pathname.startsWith('/cancionero/') === true;
const PRUEBA = '1BjV_7ZrAKoO0IW6F92YGLj8bGyMfjDnc', IBSI = '1-UJSGbhH7vfbSYpiOoygZ-R4e7MECFcD';   // carpetas raíz (no dan acceso)
export const CONFIG = {
  entorno: ESTABLE ? 'estable' : 'prueba',
  // Nombre visible de cada versión de la alpha. Por dentro sigue el número de sw.js (vNNN): con él se comparan las versiones.
  visibles: ESTABLE ? { v345: 'v1.0.0', v348: 'v1.0.0', v351: 'v1.0.0', v352: 'v1.0.0', v353: 'v1.0.0', v354: 'v1.0.0', v355: 'v1.0.0', v356: 'v1.0.0' } : {},
  // Nota de cada versión grande de la alpha: { v400: ['Un párrafo.', 'Otro.'] }. Sale una vez, con esa versión ya abierta. El texto lo aprueba el Dueño.
  notas: {},
  motor: {
    prueba: 'https://script.google.com/macros/s/AKfycbwTr_TJAMkMLbJYjT733HQgMdeia74ChuPxnk8FHCm-fPZe77me3drkaZ6Kv5U0c7hCtw/exec',
    estable: 'https://script.google.com/macros/s/AKfycbxNqwiZRhyBIV6LekiRzvq2fh6y660tZaqRntNl3-WsDr77cOYKqFUT0XjBR2ZJJPsxwA/exec',
  },
  // ID de cliente OAuth (público) para "Ingresar como administrador" en Ajustes. Vacío = sin ingreso.
  googleClientId: '926061150112-trehviof2ot7cs8bfbn2blnbck934cl5.apps.googleusercontent.com',
  // Versión desplegada del motor de cada entorno (se ve al final de Ajustes). Subirla al desplegar con clasp.
  versionMotor: { prueba: '@224', estable: '@7' },
  // Notificaciones (fase 5): Firebase del proyecto "Cancionero". Todo público (la clave privada está solo en el motor).
  // La alpha y la beta, cada una con su app web (appId): con la misma, cada una anula las notificaciones de la otra en el celular.
  firebase: { apiKey: 'AIzaSyB_uCY_dZEgIBdsxkCUm2L1kyIKBbp5bHU', authDomain: 'cancionero-516004.firebaseapp.com', projectId: 'cancionero-516004',
    storageBucket: 'cancionero-516004.firebasestorage.app', messagingSenderId: '926061150112',
    appId: globalThis.location?.pathname.startsWith('/cancionero-beta/') ? '1:926061150112:web:fcd0bb2daf5fdde061eec5' : '1:926061150112:web:ef906ff9eaa98d9161eec5' },
  vapid: 'BAm45nm6PRSFEz3QMx-cgkGtt_5yL3Pc9TVouiB46bazdbjxqRjKDPehkk9rCInp_I2xdZR2IktMyVL5jd47Vmg',
  iglesia: ESTABLE ? IBSI : PRUEBA,
  heredaDe: ESTABLE ? PRUEBA : '',   // la copia sin conexión que la banda ya tiene en el celular (js/app.js)
};
