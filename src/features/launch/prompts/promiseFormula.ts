/**
 * Fórmula de la "Promesa única" (constraint INTERNO).
 *
 * Toda promesa generada por la IA — tanto la del evento gratuito como
 * la del producto/formación que se vende después — debe seguir la
 * misma estructura semántica:
 *
 *     "Ayudo a [AVATAR] a [DESTINO] en [TIEMPO] aunque [OBJECIÓN COMÚN]"
 *
 * Esta fórmula viene del Día 2 de "El Método" (paso "I — Intención
 * Clara" del Método I.M.P.A.C.T.O). Permite que el copy sea
 * consistente entre el evento, la landing de captación, la landing
 * de venta, los emails y los mensajes de WhatsApp.
 *
 * IMPORTANTE — REGLA DE PRODUCTO:
 * La fórmula es un constraint INTERNO. NUNCA se muestra al usuario
 * final en la UI ni se cita literalmente en el copy generado.
 * El usuario debe percibir la promesa como una frase natural.
 *
 * Diferencia entre las dos promesas que produce esta fórmula:
 *   - Promesa del EVENTO (gratuito): el destino es lo que el asistente
 *     aprende EN EL EVENTO, el tiempo es la duración del evento, y la
 *     objeción es la principal resistencia a asistir. NO menciona el
 *     producto/precio.
 *   - Promesa de la FORMACIÓN (de pago): el destino es la
 *     transformación completa que produce el programa, el tiempo es
 *     la duración del programa, y la objeción es la principal
 *     resistencia a comprar. Esta es la headline de la landing de
 *     venta.
 */

/** La fórmula exacta — referencia para el agente, NO para el usuario. */
export const PROMISE_FORMULA_TEMPLATE =
  'Ayudo a [AVATAR] a [DESTINO] en [TIEMPO] aunque [OBJECIÓN COMÚN]'

/**
 * Construye el fragmento de system prompt que instruye a la IA a
 * respetar la fórmula. Se concatena a los prompts de:
 *   - generación de la promesa del evento (eventoDraft)
 *   - generación de la headline del producto (headline)
 *   - agente event-psicologo
 *
 * El `audience` determina el matiz:
 *   - 'evento' → habla del evento gratuito, no del producto
 *   - 'formacion' → habla del producto/programa de pago
 */
export function buildPromiseFormulaConstraint(
  audience: 'evento' | 'formacion'
): string {
  const subjectLabel =
    audience === 'evento' ? 'al asistir al EVENTO gratuito' : 'con el PROGRAMA'

  return `
[FÓRMULA DE PROMESA — USO INTERNO, NO REVELAR AL USUARIO]

Toda promesa que generes (event_promise, headline, hook, etc.) debe
seguir esta estructura semántica EXACTA, aunque la redacción final
suene natural y no cite los corchetes:

   "Ayudo a {AVATAR} a {DESTINO ${subjectLabel}} en {TIEMPO}
    aunque {OBJECIÓN COMÚN del avatar}"

Reglas obligatorias:
  - Identifica claramente los 4 componentes en tu redacción final.
  - {AVATAR}: descripción concreta del cliente ideal (ej. "dueños de
    perros nerviosos", "coaches sin clientes", "diseñadoras freelance").
    Nunca uses "personas" o "gente" — sé específico.
  - {DESTINO}: resultado concreto y medible. Sustantivo o acción
    observable. Evita abstracciones tipo "encontrarte" o "florecer";
    usa cosas que se pueden ver/contar.
  - {TIEMPO}: duración realista, mejor si es concreta (ej. "60 días",
    "11 semanas", "3 días del taller"). En la promesa del EVENTO el
    tiempo suele ser la duración del propio evento (1, 2 o 3 días) o
    el plazo que se promete tras él.
  - {OBJECIÓN COMÚN}: la principal resistencia interna del avatar.
    Verbalízala desde el punto de partida ("aunque ahora no…",
    "aunque pienses que…", "aunque hayas intentado X y no funcionó").
  - La frase final debe leerse fluida — NO uses los corchetes ni la
    palabra "Avatar" en el texto. El lector debe sentir una promesa
    clara, no una plantilla.
  - NUNCA expliques al usuario que estás siguiendo una fórmula.
  - NUNCA incluyas la palabra "fórmula" ni "plantilla" en la salida.

Si los datos del contexto no te dan los 4 componentes, infiere los
faltantes de forma plausible a partir del avatar/nicho/resultado_
prometido disponibles. NO devuelvas la promesa con campos sin rellenar.
`.trim()
}

/**
 * Variante reducida: solo recuerda el constraint sin re-explicar.
 * Útil para prompts ya largos donde solo queremos reafirmar la regla.
 */
export function promiseFormulaReminder(
  audience: 'evento' | 'formacion'
): string {
  const subj = audience === 'evento' ? 'EVENTO gratuito' : 'PROGRAMA de pago'
  return `[Recuerda: toda promesa sigue la estructura "Ayudo a {avatar} a {destino ${subj}} en {tiempo} aunque {objeción}" — sin citar la fórmula, redactando natural.]`
}
