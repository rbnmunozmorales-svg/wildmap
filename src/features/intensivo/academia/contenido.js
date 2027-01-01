/* eslint-disable */
// EL CONTENIDO DE LA ACADEMIA DEL INTENSIVO · un solo archivo.
// Misma forma que el index.html del simulador. Lo de arriba se copia
// solo cada noche con «node scripts/intensivo-traspasar.mjs».
// ===== DESDE EL SIMULADOR · lo escribe scripts/intensivo-traspasar.mjs, no lo edites aquí =====
const S = [{"t": "Semana 1 · Mindset y fundamentos de marca + RETO 3", "s": "Directo 1 · miércoles 30 dic · días 1 a 7", "type": "", "o": "Definir los fundamentos de la marca y preparar el perfil de Instagram con criterio y claridad.", "items": [{"x": "Vídeo de Bienvenida", "d": false, "b": []}, {"x": "MINDSET: Cómo ser el siguiente caso de éxito del Intensivo", "d": false, "b": []}, {"x": "Diagnóstico y punto de partida", "d": false, "b": []}, {"x": "Formulario de Análisis de Cliente", "d": false, "b": []}, {"x": "Posicionamiento: tu cliente ideal, su problema y tu transformación", "d": false, "b": []}, {"x": "Los miedos reales y los sueños no cumplidos de tu cliente", "d": false, "b": []}, {"x": "El perfil que vende: nombre, foto, bio, enlace y destacados", "d": false, "b": []}, {"x": "Claude como copiloto para tu bio y tu posicionamiento", "d": false, "b": []}]}, {"t": "Semana 2 · Comunicación divina y reels + RETO 5", "s": "Directo 2 · lunes 4 ene · reto días 8 a 18", "type": "", "o": "Dominio de la comunicación divina de impacto y confianza extrema para enamorarse de compartir su mensaje, así como dominar la estructura y estrategia de reels.", "items": [{"x": "RETO 3: Los 3 reels fijados: identidad, autoridad y transformación", "d": false, "b": []}, {"x": "Pilares de contenido: educar, conectar y vender", "d": false, "b": []}, {"x": "Reel Mudo: tu historia en imágenes, frases y música", "d": false, "b": []}, {"x": "El reto 5 vídeos: qué publicar cada día", "d": false, "b": []}]}, {"t": "Semana 3 · Captación: tu imán de clientes y YouTube + RETO 3", "s": "Directo 3 · miércoles 13 ene · días 15 a 33", "type": "", "o": "Crear su imán de atracción: un lead magnet que su cliente quiera de verdad, colocado en YouTube y en su bio, para captar personas de valor.", "items": [{"x": "Crea un lead magnet que tu cliente quiera de verdad", "d": false, "b": []}, {"x": "El sistema de captación: del vídeo al lead magnet y a la llamada", "d": false, "b": []}, {"x": "Colócalo en YouTube y en tu bio de Instagram", "d": false, "b": []}, {"x": "Prepara tu canal de YouTube: nombre, descripción y portada", "d": false, "b": []}, {"x": "Elige los temas que busca tu cliente ideal", "d": false, "b": []}, {"x": "Títulos que provocan curiosidad y miniaturas que no repiten el título", "d": false, "b": []}, {"x": "Comunicar con verdad: hablar con estructura sin leer", "d": false, "b": []}, {"x": "Graba, edita y publica tu vídeo de YouTube", "d": false, "b": []}]}, {"t": "Semana 4 · Stories y tu sistema de contenido + RETO TU SISTEMA", "s": "Directo 4 · miércoles 20 ene · días 22 a 33", "type": "", "o": "Vender con historias en sus stories de Instagram y crear su propio sistema de contenido para publicar sin depender de la inspiración.", "items": [{"x": "Psicología de la confianza", "d": false, "b": []}, {"x": "Vender con historias: el reto de 7 días de stories", "d": false, "b": []}, {"x": "Tu sistema de contenido: generar ideas, grabar y publicar", "d": false, "b": []}]}, {"t": "Extras", "s": "Plantillas y guías de apoyo", "type": "extra", "o": "", "items": [{"x": "Historias de Instagram", "d": false, "b": []}, {"x": "Captación de Clientes · Lead Magnet", "d": false, "b": []}, {"x": "Edición con CapCut", "d": false, "b": []}, {"x": "Edición con IA", "d": false, "b": []}, {"x": "De Comentario a Venta · ManyChat", "d": false, "b": []}, {"x": "Hooks Instagram y YouTube", "d": false, "b": []}, {"x": "Ideas de Contenido", "d": false, "b": []}]}, {"t": "Bonus", "s": "Regalos de esta edición", "type": "bonus", "o": "", "items": [{"x": "Masterclass del Método OFRENDA (regalo de 11.10K)", "d": false, "b": []}, {"x": "Taller de Dominio de Venta y Oferta · domingo 31 ene", "d": false, "b": []}, {"x": "3 meses de acceso a Aura Dorada", "d": false, "b": []}]}];
const NOMBRES = ['Fundamentos de Marca y Mindset','Comunicación Divina','Estrategia y captación','Historias y sistemas'];
const ABRE = ['2026-12-30','2027-01-04','2027-01-13','2027-01-20'];
const DIRECTOS = [
  {n:'Directo 1', f:'2026-12-30', d:'miércoles 30 dic'},
  {n:'Directo 2', f:'2027-01-04', d:'lunes 4 ene'},
  {n:'Directo 3', f:'2027-01-13', d:'miércoles 13 ene'},
  {n:'Directo 4', f:'2027-01-20', d:'miércoles 20 ene'},
];
const AURA = ['2027-01-27','2027-02-03','2027-02-10','2027-02-17','2027-02-24','2027-03-03','2027-03-10','2027-03-17','2027-03-24']
  .map(f=>({f, n:'', t:'Dudas, marca y mentalidad', d:'miércoles'}));
const INICIO = new Date('2026-12-30T00:00');
const FIN_IS = '2027-01-31';
const RETOS = [
  {t:'La Raíz', img:'re0', s:'RePrograma tu Identidad y construye los cimientos de tu marca.', fase:0, pide:'Pega el enlace de donde lo has compartido.'},
  {t:'La Voz', img:'re2', s:'Domina tu comunicación Divina y aprende a llevarla al mundo.', fase:1, pide:'Pega los enlaces de tus 3 reels fijados y tus 5 vídeos.'},
  {t:'La Expansión', img:'re3', s:'Amplía tu mensaje de manera estratégica y capta personas de valor con tu imán de clientes.', fase:2, pide:'Pega el enlace de tu lead magnet y de tu vídeo publicado en YouTube.'},
  {t:'La Puerta', img:'re4', s:'Vende con tus stories de Instagram y crea tu propio sistema de contenido.', fase:3, pide:'Pega el enlace de tu perfil de Instagram con tus stories publicadas.'}
];
const EXTRAS_INFO = [
  {t:'Crea tu Sistema de Ideas', img:'ex7', d:'Se acabó sentarte a grabar sin saber qué decir. Las ideas salen de tus clientes.', abre:'2027-01-04'},
  {t:'Haz que quieran escucharte', img:'ex6', d:'Tu contenido es bueno, pero se pierde en el primer segundo. Haz que se queden.', abre:'2027-01-04'},
  {t:'Graba y Edita con IA', img:'ex4', d:'Graba bien a la primera, edita en CapCut o con IA y deja tus b-rolls listos para que la IA los use.', abre:'2027-01-04'}
];
const BONUS_INFO = [
  {t:'Domina tu Storyselling', img:'ex1', d:'Domina el arte de contar tu propia historia y vender con historias.', abre:'2027-01-04'},
  {t:'Domina el arte de cerrar ventas', img:'bo1', d:'Qué decir en una conversación para que tu cliente te pida empezar sin que tú presiones.', abre:'2027-01-04'},
  {t:'Crea tu imán de clientes automático', img:'bo3', premium:true, d:'Tu regalo se entrega solo y abre conversaciones de venta mientras tú creas.', abre:'2026-12-30', suelto:true, lecciones:[{"t": "Masterclass", "d": "Crea tu imán de clientes automático: tu regalo se entrega solo y abre conversaciones de venta mientras tú creas."}]},
  {t:'Genera el deseo de comprarte', img:'bo2', premium:true, d:'La estructura que convierte lo que sabes en una oferta que todos desean comprar.', abre:'2027-01-31'}
];

// ===== SOLO WILDMAP · esto se conserva en cada traspaso =====
// Lo que el simulador no tiene. Cada hueco a null se ve como en el
// simulador (el marcador con el botón de play). Pon aquí el enlace de
// YouTube (o el id) o la URL de un .mp4 y la academia lo reproduce.
const VIDEOS = {
  bienvenida: 'https://wfhrdfgjglwgumpdspuf.supabase.co/storage/v1/object/public/wildmap/intensivo/videos/bienvenida-9a8c97f3563b5f5588fe911f.mp4', // 1080p, 7:50; el botón se activa al terminar
  clases: {},                       // '0-0': semana 1, clase 1 …
  directos: {                      // 0: grabación del Directo 1 …
    0: 'https://youtu.be/Ml-hSaI-LX8', // Directo 1, 30 dic 2026 (Rubén)
  },
  aura: {},                         // '2027-02-03': grabación de ese miércoles
  extras: {},                       // '0': Extra 1 · '0-2': Extra 1, clase 3
  retos: {                          // 'reto-paso': '0-identidad' = Reto 1, El Ritual Salvaje
    '0-identidad': 'https://youtu.be/NNuW91sqQVE',
    '1-partida': 'https://wfhrdfgjglwgumpdspuf.supabase.co/storage/v1/object/public/wildmap/intensivo/videos/reto2-formacion-ee817f65704839c9442321fb.mp4', // Reto 2 · Formación (Rubén, 1 ene 2027)
  },
  bonus: {                          // '2-0': Bonus 3, clase 1 · '2': todo el Bonus 3
    // Imán de clientes: la grabación de la formación del 22 dic (YouTube,
    // oculto). Para cambiarla, pega aquí
    // el enlace (YouTube o .mp4) en lugar de 'pronto'. Con 'pronto' se ve
    // el aviso «la grabación estará aquí en breve».
    2: 'https://youtu.be/nA3hDnE03wI',
    // Domina tu Storyselling: la sesión (Rubén, 29 dic 2026)
    0: 'https://youtu.be/mV4FxnLprZo',
  },
};
// Descargas bajo el vídeo de un extra o un bonus (misma clave que VIDEOS).
const DESCARGAS = {
  extras: {
    0: { url: 'assets/descargas/20-ideas-de-contenido-7956bae9e1208f2702c0.pdf', nombre: '20 ideas de contenido - Intensivo Salvaje.pdf', texto: 'Descargar ideas' },
    1: { url: 'assets/descargas/20-ganchos-2c9bd07249d19d67fafc.pdf', nombre: '20 ganchos - Intensivo Salvaje.pdf', texto: 'Descargar ganchos' },
  },
  bonus: {
    0: { url: 'assets/descargas/raiz-cuadrada-de-tu-historia-da72845da69342a268f8.pdf', nombre: 'La raiz cuadrada de tu historia - Intensivo Salvaje.pdf', texto: 'Descargar plantilla' },
    2: { url: 'assets/descargas/iman-de-clientes-8364065d3221a92195e9.pdf', nombre: 'Iman de clientes - Intensivo Salvaje.pdf', texto: 'Descargar la plantilla', nota: 'PDF · 14 páginas' },
  },
};
// Más vídeos DEBAJO del primero de un extra o un bonus, cada uno con su
// título y, si lo tiene, su descarga (misma clave que VIDEOS).
const MAS_VIDEOS = {
  bonus: {
    // Imán de clientes: la sesión del 29 dic 2026 y su checklist (Rubén)
    2: [
      {
        titulo: 'Monta tu negocio de IA y tu sistema de captación',
        video: 'https://youtu.be/7LIdikGjXRA',
        descarga: { url: 'assets/descargas/checklist-sistema-de-captacion-e2b91e4c9bbdcfc146d0.pdf', nombre: 'Checklist de 0 a tu sistema de captacion - Intensivo Salvaje.pdf', texto: 'Descargar la checklist' },
      },
    ],
  },
};
