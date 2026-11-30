// Datos fijos de la vista previa de temas (Ajustes → Tema): no dependen del motor ni de la conexión.
// La canción es la real "Tu amor por mi" (Marcos Witt) de la lista, copiada el 30-11-2026 tal como está (escrita en B,
// se muestra en su tono original, D): corta, entra entera a 375 y a 360 px en Músico con todos sus botones; tiene
// acordes opcionales entre paréntesis y la Estrofa repetida (v83; antes Sublime Gracia, que no entraba).
// La reunión es de ejemplo, con canciones reales; no existe en ningún lado.
// Los id empiezan con "vista-" para no mezclarse nunca con los de la lista.
export const VISTA_CANCIONES = [
  { id: 'vista-tu-amor-por-mi', titulo: 'Tu amor por mi', interprete: 'Marcos Witt', tono: 'B', tonoOriginal: 'D', metaVista: 'Tono original D', lineas: [
    { t: 'blank' }, { t: 'sec', v: 'Estrofa', tono: 'B' }, { t: 'blank' },
    { t: 'pair', segs: [['B', 'Tu amor  '], ['F#/B', 'por '], ['F#/Eb', '  mi,'], ['F#/G#', ' es más dulce que la miel.'], ['F#/Eb', '']] },
    { t: 'pair', segs: [['', 'Y tu mi'], ['G#m/E', 'seri'], ['B/Eb', 'cordia es nue'], ['E/C#', 'va ca'], ['Bsus/F#', 'da día.'], ['F#', '']] },
    { t: 'ch', v: '(F#/Eb)', puente: true },
    { t: 'blank' }, { t: 'sec', v: 'Coro', tono: 'B' }, { t: 'blank' },
    { t: 'pair', segs: [['', 'Es por e'], ['E', 'so que te a'], ['B/Eb', 'labo, es por e'], ['A', ''], ['E/G#', 'so que te sirvo.']] },
    { t: 'pair', segs: [['B/F#', 'Es por e'], ['G#m/F', 'so que te doy to'], ['E/C#', 'do mi amor.'], ['Bsus/F#', ''], ['-', ''], ['F#/Eb', '']] },
    { t: 'pair', segs: [['', 'Es por e'], ['E', 'so que te a'], ['B/Eb', 'labo, es por e'], ['A', ''], ['E/G#', 'so que te sirvo.']] },
    { t: 'pair', segs: [['B/F#', 'Es por eso que te doy to'], ['F#', 'do mi a'], ['B', 'mor.'], ['(A/C#)', ''], ['–', ''], ['(B/Eb)', '']] },
    { t: 'ch', v: '(F#/Eb) – (F#)', puente: true },
    { t: 'sec', v: 'Estrofa', tono: 'B' }, { t: 'blank' }, { t: 'sec', v: 'Final', tono: 'B' },
    { t: 'pair', segs: [['B/F#', 'Es por eso que te doy to'], ['F#', 'do mi a'], ['G', 'mor.']] }
  ], bpm: null, tonos: ['B'], modulante: false },
  // Para la reunión de ejemplo alcanzan título y tono (la lista no muestra la letra).
  { id: 'vista-solo-cristo', titulo: 'Solo Cristo', interprete: 'Hillsong UNITED', tono: 'B', tonoOriginal: 'B', lineas: [], tonos: ['B'] },
  { id: 'vista-quien-mas', titulo: 'Quién más', interprete: 'Gateway Worship Español / Miel San Marcos / Waleska Morales', tono: 'Ab', tonoOriginal: 'Ab', lineas: [], tonos: ['Ab'] },
  { id: 'vista-ya-no-soy-esclavo', titulo: 'Ya no soy esclavo', interprete: 'Bethel Music', tono: 'Bb', tonoOriginal: 'Bb', lineas: [], tonos: ['Bb'] },
  { id: 'vista-digno', titulo: 'Digno', interprete: 'Elevation Worship', tono: 'Eb', tonoOriginal: 'Eb', lineas: [], tonos: ['Eb'] }
];
export const VISTA_REUNION = { id: 'vista-reunion', nombre: 'Reunión de ejemplo', fecha: '2026-12-06', director: 'Camilo', canciones: [
  { id: 'vista-solo-cristo', tono: 'B', quien: 'Carla', arr: [] },
  { id: 'vista-tu-amor-por-mi', tono: 'D', quien: 'Camilo', arr: [] },
  { id: 'vista-quien-mas', tono: 'Ab', quien: 'Enoc', arr: [] },
  { id: 'vista-ya-no-soy-esclavo', tono: 'Bb', quien: 'Raquel', arr: [] },
  { id: 'vista-digno', tono: 'Eb', quien: 'Camilo', arr: [] }
] };
