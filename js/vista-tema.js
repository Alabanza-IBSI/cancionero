// Datos fijos de la vista previa de temas (Ajustes → Tema): no dependen del motor ni de la conexión.
// La canción es la real "Sublime Gracia [F]" de la lista (copiada el 30-11-2026): corta, con [Coro] x2 y un acorde
// opcional (Bbm/C#). La reunión es de ejemplo, con canciones reales; no existe en ningún lado.
// Los id empiezan con "vista-" para no mezclarse nunca con los de la lista.
export const VISTA_CANCIONES = [
  { id: 'vista-sublime-gracia', titulo: 'Sublime Gracia', interprete: '', tono: 'F', tonoOriginal: 'F', metaVista: 'Tono habitual F', lineas: [
    { t: 'blank' }, { t: 'blank' }, { t: 'sec', v: 'Verso 1', tono: 'F' }, { t: 'blank' },
    { t: 'pair', segs: [['', 'Su'], ['F', 'blime gracia '], ['Bb', 'del se'], ['F', 'ñor Que a un pecador '], ['C', 'salvó']] },
    { t: 'pair', segs: [['', 'Fui '], ['F', 'ciego '], ['F/A', 'más hoy '], ['Bb', 'veo '], ['F', 'yo '], ['Dm', 'Perdido '], ['C', 'y Él me '], ['Bb', 'halló'], ['F', '']] },
    { t: 'blank' },
    { t: 'pair', segs: [['', 'Su '], ['F', 'gracia '], ['F/A', 'me ense'], ['Bb', 'ñó a te'], ['F', 'mer Mis du'], ['Dm', 'das ahuyentó'], ['C', '']] },
    { t: 'pair', segs: [['', 'Oh '], ['F', 'cuán pre'], ['F/A', 'cioso '], ['Bb', 'fue a mí '], ['F', 'ser Cuando '], ['Dm', 'Él me '], ['C', 'transformó'], ['B', ''], ['F', '']] },
    { t: 'blank' }, { t: 'blank' }, { t: 'sec', v: 'Coro', tono: 'F' }, { t: 'blank' },
    { t: 'pair', segs: [['', 'De mis ca'], ['Bb', 'de'], ['C', 'nas libre '], ['F', ''], ['F/A', 'soy Mi salva'], ['Bb', ''], ['C', 'dor me resca'], ['F', ''], ['Am', 'tó']] },
    { t: 'pair', segs: [['', 'Y como el '], ['Bb', 'mar '], ['C', 'fluye su a'], ['F', ''], ['Dm', 'mor Subli'], ['Gm', 'me gra'], ['C', 'cia y a'], ['Bb', 'mor'], ['F', '']] },
    { t: 'blank' }, { t: 'blank' }, { t: 'sec', v: 'Verso 2', tono: 'F' }, { t: 'blank' },
    { t: 'pair', segs: [['', 'En '], ['F', 'los peligros '], ['Bb', 'y aflicción '], ['F', 'Que yo he '], ['Dm', 'tenido a'], ['C', 'quí']] },
    { t: 'pair', segs: [['', 'Su '], ['F', 'gracia '], ['F7/D#', 'siempre '], ['Bb/D', 'me li'], ['Bbm/C#', 'bró Y me '], ['F', 'guiará '], ['C', 'al ho'], ['Bb', 'gar'], ['F', '']] },
    { t: 'blank' }, { t: 'blank' }, { t: 'sec', v: 'Coro x2', tono: 'F' }, { t: 'blank' }, { t: 'sec', v: 'Verso 3', tono: 'F' }, { t: 'blank' },
    { t: 'pair', segs: [['F', 'Y cuando en Zion '], ['Bb', 'por si'], ['F', 'glos mil Brillando '], ['F/A', 'esté '], ['C', 'cual sol']] },
    { t: 'pair', segs: [['', 'Yo '], ['F', 'canta'], ['F7/D#', 'ré por '], ['Bb/D', 'siempre '], ['Bbm/C#', 'allí Su a'], ['F', 'mor '], ['C', 'que me '], ['Bb', 'salvó'], ['(Bbm/C#)', '']] },
    { t: 'blank' },
    { t: 'pair', segs: [['', 'Su a'], ['F', 'mor '], ['C', 'que me '], ['Bb', 'salvó'], ['(Bbm/C#)', '']] },
    { t: 'pair', segs: [['', 'Su '], ['Gm', 'amor '], ['C', 'que me '], ['Bb', 'salvó'], ['F', '']] }
  ], bpm: null, tonos: ['F'], modulante: false },
  // Para la reunión de ejemplo alcanzan título y tono (la lista no muestra la letra).
  { id: 'vista-solo-cristo', titulo: 'Solo Cristo', interprete: 'Hillsong UNITED', tono: 'B', tonoOriginal: 'B', lineas: [], tonos: ['B'] },
  { id: 'vista-quien-mas', titulo: 'Quién más', interprete: 'Gateway Worship Español / Miel San Marcos / Waleska Morales', tono: 'Ab', tonoOriginal: 'Ab', lineas: [], tonos: ['Ab'] },
  { id: 'vista-ya-no-soy-esclavo', titulo: 'Ya no soy esclavo', interprete: 'Bethel Music', tono: 'Bb', tonoOriginal: 'Bb', lineas: [], tonos: ['Bb'] },
  { id: 'vista-digno', titulo: 'Digno', interprete: 'Elevation Worship', tono: 'Eb', tonoOriginal: 'Eb', lineas: [], tonos: ['Eb'] }
];
export const VISTA_REUNION = { id: 'vista-reunion', nombre: 'Reunión de ejemplo', fecha: '2026-12-06', director: 'Camilo', canciones: [
  { id: 'vista-solo-cristo', tono: 'B', quien: 'Carla', arr: [] },
  { id: 'vista-sublime-gracia', tono: 'F', quien: 'Camilo', arr: [] },
  { id: 'vista-quien-mas', tono: 'Ab', quien: 'Enoc', arr: [] },
  { id: 'vista-ya-no-soy-esclavo', tono: 'Bb', quien: 'Raquel', arr: [] },
  { id: 'vista-digno', tono: 'Eb', quien: 'Camilo', arr: [] }
] };
