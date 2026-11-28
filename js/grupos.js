// Las canciones se agrupan solas por título (y por intérprete o variante): ver armarGrupos en js/app.js y SPEC §0.
// La lista fija de grupos que había acá se sacó el 28-11-2026 (todos tenían el mismo título e intérprete).

// Word que se muestran aunque no estén en el tono original (la app los transporta al abrir):
// Solo Cristo [A], con los acordes "a dos manos" que valen (tono original B).
export const CONSERVA = ["solo-cristo"];

// Word que no se muestran en la lista, los buscadores, al agregar a una reunión ni al armar un medley (28-11-2026).
// Siguen existiendo para el historial y las reuniones que ya los usan. Se sacan del Drive a mano (referencia/tareas-drive.md).
export const OCULTAS = [
  "vision-pastoral",                                                              // no es una canción del cancionero
  "cuanto-vales-cristo-si-vale-la-pena", "cuanto-vales-cristo-si-vale-la-pena-2", // medley de una reunión especial
  "tu-mirada-temprano", "tu-mirada-temprano-2",                                   // medley de una reunión especial
  "desde-mi-interior",                                                            // vale "Desde mi interior [C] v2"
];

// Título con que se muestra un Word cuando el nombre del archivo no sirve (sin renombrar nada en Drive).
export const TITULOS = {
  "desde-mi-interior-c-v2": "Desde mi interior",     // "Desde mi interior [C] v2.docx"
  "levanto-un-aleluya-d-new": "Levanto un aleluya",  // "(New)" es la de Bethel Music: versiones por intérprete
};
