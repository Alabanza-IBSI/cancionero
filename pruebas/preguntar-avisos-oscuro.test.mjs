// v309: preguntar-avisos.test.mjs a 375 y 412 px, oscuro. Correr: node pruebas/preguntar-avisos-oscuro.test.mjs
process.env.OSCURO = '1';
await import('./preguntar-avisos.test.mjs');
