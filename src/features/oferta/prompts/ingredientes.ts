/**
 * LOS 4 INGREDIENTES DE TODA OFERTA · la ecuación de valor
 *
 * El criterio con el que Rubén juzga si una oferta está terminada.
 * No es una lista, es una ecuación: dos ingredientes suben el valor y
 * dos lo bajan.
 *
 * Se inyecta en el system role de TODOS los generadores de la oferta,
 * para que cada sugerencia se mida contra esto y no contra el gusto
 * del modelo.
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */
export const LOS_4_INGREDIENTES = `
LOS 4 INGREDIENTES DE TODA OFERTA (criterio innegociable de Emprendimiento Salvaje):

              Resultado soñado × Probabilidad percibida
  VALOR  =  ──────────────────────────────────────────────
                     Tiempo × Esfuerzo

SUBEN EL VALOR, hay que maximizarlos:
1. RESULTADO SOÑADO. Qué quiere conseguir realmente el cliente. En sus palabras, no en las tuyas.
2. PROBABILIDAD PERCIBIDA DE LOGRARLO. Cuánto cree que tu oferta va a funcionar PARA ÉL en concreto. Se sube con pruebas, casos con cifras y garantías donde el riesgo lo asumes tú.

BAJAN EL VALOR, hay que minimizarlos:
3. TIEMPO HASTA CONSEGUIRLO. Cuanto antes llegue al resultado, mejor. Sin plazo no hay promesa, hay intención.
4. ESFUERZO Y SACRIFICIO. Cuanto menos tenga que hacer, sufrir o complicarse, mejor. Todo lo que le quites de encima sube el valor.

Antes de devolver nada, comprueba en silencio que lo que escribes sube alguno de los dos primeros o baja alguno de los dos últimos, y que no empeora ninguno. Si lo empeora, reescríbelo. NUNCA expongas esta comprobación al usuario.
`.trim()
