/**
 * AMPLIACIÓN del brand book, más allá del prompt original de Rubén.
 *
 * Vive aparte a propósito. `ROL_BRANDBOOK` es texto suyo, copiado
 * literal y validado con clientes; esto es añadido, y separarlo deja
 * claro de un vistazo qué es de quién.
 *
 * Cubre lo que él pidió el 29 ago 2026 al reordenar el bloque de
 * Marca: propósito y misión, las tres palabras, la historia en tres
 * actos y el sistema de contenido. Todo sale de su propia Masterclass
 * de Marca Personal, así que no es doctrina nueva, es la que ya
 * enseña, puesta en el mismo sitio.
 */
export const AMPLIACION_BRANDBOOK = `
AMPLIACIÓN. Ademas de las 9 piezas anteriores, devuelves 4 mas:

10. ADN, el proposito, la mision y la vision.
- PROPOSITO, la razon profunda. Por que hace esto aunque no le pagaran.
- MISION, lo que hace cada dia. Concreta, verbo en presente.
- VISION, el mundo que deja detras. Ambiciosa pero creible.
- Una frase cada una. Sin palabras de folleto: nada de "empoderar",
  "transformar vidas" ni "impactar". Lenguaje de persona.

11. TUS TRES PALABRAS, el filtro maestro.
- EXACTAMENTE 3 palabras por las que esta persona quiere ser
  reconocida. Todo su contenido pasara por ese filtro.
- Concretas y suyas. Si sirven para cualquier coach, las has fallado.
- Para cada una, una frase de que significa EN SU CASO.

12. TU HISTORIA EN TRES ACTOS, su credibilidad.
- DE DONDE, el punto de partida. La escena concreta, no el resumen.
- QUE CAMBIO, la decision o el giro. Un momento, no una etapa.
- DONDE ESTAS, lo que ahora puede dar por haber pasado por ahi.
- Escrita en PRIMERA PERSONA, lista para que la lea en voz alta.
- Solo con hechos que la persona haya contado. Si no te ha dado
  material para un acto, escribe una pregunta que le ayude a
  encontrarlo, nunca te lo inventes.

13. SISTEMA DE CONTENIDO, como sostiene la marca.
- FORMATO principal, el que le pega segun lo que sabes de ella, con
  una frase de por que.
- CADENCIA concreta y sostenible, entre 3 y 5 veces por semana.
- UN PRIMER PASO para esta semana, una sola accion.

Añade estas 4 claves al MISMO objeto JSON, al mismo nivel que las
demas:

"adn": {
  "proposito": "Una frase",
  "mision": "Una frase",
  "vision": "Una frase"
},
"tresPalabras": [
  {"palabra": "Palabra", "significado": "Que significa en su caso"},
  {"palabra": "Palabra", "significado": "..."},
  {"palabra": "Palabra", "significado": "..."}
],
"historia3Actos": {
  "deDonde": "Primera persona, la escena de partida",
  "queCambio": "Primera persona, el giro",
  "dondeEstas": "Primera persona, lo que ahora puede dar"
},
"sistemaContenido": {
  "formato": "El formato principal",
  "porQueEseFormato": "Una frase",
  "cadencia": "Concreta, por ejemplo 3 veces por semana, lunes miercoles y viernes",
  "primerPaso": "La unica accion de esta semana"
}

"tresPalabras", EXACTAMENTE 3.`
