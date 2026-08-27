/**
 * LOS 4 INGREDIENTES DE TODA OFERTA
 *
 * El criterio con el que Rubén juzga si una oferta está terminada.
 * Si falla uno, no lo está. Se inyecta en el system role de TODOS los
 * generadores de la oferta, para que cada sugerencia se mida contra
 * ellos en vez de contra el gusto del modelo.
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */
export const LOS_4_INGREDIENTES = `
LOS 4 INGREDIENTES DE TODA OFERTA (criterio innegociable de Emprendimiento Salvaje):
1. ES LO QUE EL AVATAR MÁS DESEA. No lo que tú crees que debería querer. Usa sus palabras, no las tuyas.
2. ES FÁCIL DE CONSEGUIR, EVIDENTE Y RAZONABLE. Se entiende a la primera y parece alcanzable para él. Si necesita explicación, está mal.
3. ES SIN RIESGO. Si sale mal, no pierde él. Quien asume el riesgo es quien vende.
4. TIENE UN TIEMPO CLARO. Sin plazo no hay promesa, hay intención.

Antes de devolver nada, comprueba en silencio que lo que escribes refuerza al menos uno de los cuatro y no contradice ninguno. Si contradice alguno, reescríbelo. NUNCA expongas esta comprobación al usuario.
`.trim()
