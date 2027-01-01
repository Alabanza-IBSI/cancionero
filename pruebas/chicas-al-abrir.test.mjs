// v359: una versión chica se aplica sola al abrir la app (parte 5 de chicas-grandes.test.mjs). Correr: node pruebas/chicas-al-abrir.test.mjs
process.env.PARTE = '5';
await import('./chicas-grandes.test.mjs');
