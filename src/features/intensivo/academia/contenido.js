/* eslint-disable */
// EL CONTENIDO DE LA ACADEMIA DEL INTENSIVO · un solo archivo.
// Misma forma que el index.html del simulador. Lo de arriba se copia
// solo cada noche con «node scripts/intensivo-traspasar.mjs».
// ===== DESDE EL SIMULADOR · lo escribe scripts/intensivo-traspasar.mjs, no lo edites aquí =====
const S = [{"t": "Semana 1 · Mindset y fundamentos de marca + RETO 3", "s": "Directo 1 · miércoles 30 dic · días 1 a 7", "type": "", "o": "Definir los fundamentos de la marca y preparar el perfil de Instagram con criterio y claridad.", "items": [{"x": "Vídeo de Bienvenida", "d": false, "b": []}, {"x": "MINDSET: Cómo ser el siguiente caso de éxito del Intensivo", "d": false, "b": []}, {"x": "Diagnóstico y punto de partida", "d": false, "b": []}, {"x": "Formulario de Análisis de Cliente", "d": false, "b": []}, {"x": "Posicionamiento: tu cliente ideal, su problema y tu transformación", "d": false, "b": []}, {"x": "Los miedos reales y los sueños no cumplidos de tu cliente", "d": false, "b": []}, {"x": "El perfil que vende: nombre, foto, bio, enlace y destacados", "d": false, "b": []}, {"x": "Claude como copiloto para tu bio y tu posicionamiento", "d": false, "b": []}]}, {"t": "Semana 2 · Comunicación divina y reels + RETO 5", "s": "Directo 2 · miércoles 6 ene · reto días 8 a 18", "type": "", "o": "Dominio de la comunicación divina de impacto y confianza extrema para enamorarse de compartir su mensaje, así como dominar la estructura y estrategia de reels.", "items": [{"x": "RETO 3: Los 3 reels fijados: identidad, autoridad y transformación", "d": false, "b": []}, {"x": "Pilares de contenido: educar, conectar y vender", "d": false, "b": []}, {"x": "Reel Mudo: tu historia en imágenes, frases y música", "d": false, "b": []}, {"x": "El reto 5 vídeos: qué publicar cada día", "d": false, "b": []}]}, {"t": "Semana 3 · YouTube y estrategia de contenido + RETO 3", "s": "Directo 3 · miércoles 13 ene · días 15 a 33", "type": "", "o": "", "items": [{"x": "Prepara tu canal de YouTube: nombre, descripción y portada", "d": false, "b": []}, {"x": "Elige los temas que busca tu cliente ideal", "d": false, "b": []}, {"x": "Títulos que provocan curiosidad y miniaturas que no repiten el título", "d": false, "b": []}, {"x": "Comunicar con verdad: hablar con estructura sin leer", "d": false, "b": []}, {"x": "Graba, edita y publica tu vídeo de YouTube", "d": false, "b": []}]}, {"t": "Semana 4 · Tu sistema de contenido e historias + RETO TU SISTEMA", "s": "Directo 4 · miércoles 20 ene · días 22 a 33", "type": "", "o": "", "items": [{"x": "Crea un lead magnet que tu cliente quiera de verdad", "d": false, "b": []}, {"x": "El sistema de captación: del vídeo al lead magnet y a la llamada", "d": false, "b": []}, {"x": "Colócalo en YouTube y en tu bio de Instagram", "d": false, "b": []}, {"x": "Psicología de la confianza", "d": false, "b": []}, {"x": "Vender con historias: el reto de 7 días de stories", "d": false, "b": []}, {"x": "Tu sistema de contenido: generar ideas, grabar y publicar", "d": false, "b": []}]}, {"t": "Extras", "s": "Plantillas y guías de apoyo", "type": "extra", "o": "", "items": [{"x": "Historias de Instagram", "d": false, "b": []}, {"x": "Captación de Clientes · Lead Magnet", "d": false, "b": []}, {"x": "Edición con CapCut", "d": false, "b": []}, {"x": "Edición con IA", "d": false, "b": []}, {"x": "De Comentario a Venta · ManyChat", "d": false, "b": []}, {"x": "Hooks Instagram y YouTube", "d": false, "b": []}, {"x": "Ideas de Contenido", "d": false, "b": []}]}, {"t": "Bonus", "s": "Regalos de esta edición", "type": "bonus", "o": "", "items": [{"x": "Masterclass del Método OFRENDA (regalo de 11.10K)", "d": false, "b": []}, {"x": "Taller de Dominio de Venta y Oferta · domingo 31 ene", "d": false, "b": []}, {"x": "3 meses de acceso a Aura Dorada", "d": false, "b": []}]}];
const NOMBRES = ['Fundamentos y Mindset','Comunicación Divina','Estrategia y captación','Historias y sistemas'];
const ABRE = ['2026-12-30','2027-01-06','2027-01-13','2027-01-20'];
const DIRECTOS = [
  {n:'Directo 1', f:'2026-12-30', d:'miércoles 30 dic'},
  {n:'Directo 2', f:'2027-01-06', d:'miércoles 6 ene'},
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
  {t:'La Expansión', img:'re3', s:'Amplia tu mensaje de manera estratégica para atraer personas de valor.', fase:2, pide:'Pega el enlace de tu vídeo publicado en YouTube.'},
  {t:'La Puerta', img:'re4', s:'Crea tus propios sistemas de contenido y ventas', fase:3, pide:'Pega el enlace de tu lead magnet y de donde lo has colocado.'}
];
const EXTRAS_INFO = [
  {t:'Crea tu Sistema de Ideas', img:'ex7', d:'Se acabó sentarte a grabar sin saber qué decir. Las ideas salen de tus clientes.'},
  {t:'Haz que quieran escucharte', img:'ex6', d:'Tu contenido es bueno, pero se pierde en el primer segundo. Haz que se queden.'},
  {t:'Graba y Edita con IA', img:'ex4', d:'Graba bien a la primera, edita en CapCut o con IA y deja tus b-rolls listos para que la IA los use.'}
];
const BONUS_INFO = [
  {t:'Domina el arte de vender sin convencer', img:'bo1', premium:true, d:'Qué decir en una conversación para que tu cliente te pida empezar sin que tú presiones.', abre:'2026-12-30'},
  {t:'Domina la Venta Por Historias', img:'ex1', d:'Historias que venden sin que parezca que vendes, y llevan a preguntar por ti.', abre:'2026-12-30'},
  {t:'Crea tu imán de clientes automático', img:'bo3', d:'Tu regalo se entrega solo y abre conversaciones de venta mientras tú creas.', abre:'2026-12-30', lecciones:[{"t": "La estrategia completa", "d": "El camino entero, del contenido al comentario, del comentario al mensaje, del mensaje al lead magnet y de ahí a la conversación de venta. Por qué un lead magnet sin entrega automática se queda en nada."}, {"t": "Qué regalar", "d": "Cómo elegir un problema pequeño y urgente de tu cliente ideal que se resuelva en minutos. Qué formatos funcionan y cuál conviene según tu nicho."}, {"t": "Diseña tu lead magnet con IA", "d": "Crea lo que todos desean y regala lo que todos cobran."}, {"t": "Prepáralo para entregar", "d": "Dónde alojarlo para que se abra con un enlace, y la página o el formulario si quieres recoger el contacto."}, {"t": "ManyChat desde cero", "d": "Conectar tu Instagram y entender los tres disparadores: comentario, palabra clave y respuesta a una historia."}, {"t": "La automatización de entrega", "d": "Alguien comenta la palabra, recibe un mensaje privado, se le pide el correo si procede y le llega el enlace. Mensajes de seguimiento para quien no lo abre."}, {"t": "Plantillas listas para copiar", "d": "Flujos de ManyChat para un reel, una historia y la bio, con los textos de cada mensaje."}, {"t": "Llévalo a la venta", "d": "El mensaje que abre la conversación después de la entrega y cómo pasar a una llamada sin presionar."}, {"t": "Actívalo hoy", "d": "Publicar el reel con la palabra clave y comprobar el flujo de principio a fin."}]},
  {t:'Genera el deseo de comprarte', img:'bo2', premium:true, d:'La estructura que convierte lo que sabes en una oferta que todos desean comprar.', abre:'2027-01-31'}
];

// ===== SOLO WILDMAP · esto se conserva en cada traspaso =====
// Lo que el simulador no tiene. Cada hueco a null se ve como en el
// simulador (el marcador con el botón de play). Pon aquí el enlace de
// YouTube (o el id) o la URL de un .mp4 y la academia lo reproduce.
const VIDEOS = {
  bienvenida: 'https://wfhrdfgjglwgumpdspuf.supabase.co/storage/v1/object/public/wildmap/intensivo/videos/bienvenida-9a8c97f3563b5f5588fe911f.mp4', // 1080p, 7:50; el botón se activa al terminar
  clases: {},                       // '0-0': semana 1, clase 1 …
  directos: {},                     // 0: grabación del Directo 1 …
  aura: {},                         // '2027-02-03': grabación de ese miércoles
  extras: {},                       // '0': Extra 1 · '0-2': Extra 1, clase 3
  retos: {                          // 'reto-paso': '0-identidad' = Reto 1, El Ritual Salvaje
    '0-identidad': 'https://youtu.be/NNuW91sqQVE',
  },
  bonus: {                          // '2-0': Bonus 3, clase 1 · '2': todo el Bonus 3
    // Imán de clientes: la grabación de la formación del 22 dic (YouTube,
    // oculto). Para cambiarla, pega aquí
    // el enlace (YouTube o .mp4) en lugar de 'pronto'. Con 'pronto' se ve
    // el aviso «la grabación estará aquí en breve».
    2: 'https://youtu.be/nA3hDnE03wI',
  },
};
// Descargas bajo el vídeo de un extra o un bonus (misma clave que VIDEOS).
const DESCARGAS = {
  bonus: {
    2: { url: 'assets/descargas/iman-de-clientes-8364065d3221a92195e9.pdf', nombre: 'Iman de clientes - Intensivo Salvaje.pdf', texto: 'Descargar la plantilla', nota: 'PDF · 14 páginas' },
  },
};
