import type { LaunchContext } from '@/features/ai/types'

/**
 * SU MARCA INTERNA, DENTRO DEL ENCARGO.
 *
 * Es la diferencia entre un guion correcto y un guion suyo. Sin esto,
 * la IA escribe lo que escribiría cualquiera del nicho: bien hecho y de
 * nadie. Con el mensaje y el enemigo delante, cada pieza defiende algo.
 *
 * Y el mensaje no se parafrasea. Repetirlo con otras palabras cada vez
 * es exactamente lo contrario de lo que construye una marca: lo que
 * cala es la MISMA frase, dicha muchas veces.
 */
export function bloqueMarcaInterna(ctx: LaunchContext): string {
  const partes = [
    ctx.marca_mensaje && `EL MENSAJE QUE REPITE, y se escribe LITERAL, sin
parafrasear y sin buscarle sinónimos:
"${ctx.marca_mensaje}"`,
    ctx.marca_enemigo && `CONTRA QUÉ ESCRIBE:\n${ctx.marca_enemigo}`,
    ctx.marca_factor_x && `POR QUÉ LE ELIGEN A ÉL:\n${ctx.marca_factor_x}`,
    ctx.marca_percepcion && `CÓMO QUIERE QUE LE PERCIBAN:\n${ctx.marca_percepcion}`,
    ctx.marca_valores && `LO QUE NO NEGOCIA:\n${ctx.marca_valores}`,
    ctx.marca_vision && `A DÓNDE LLEVA A SU GENTE:\n${ctx.marca_vision}`,
  ].filter(Boolean)

  if (partes.length === 0) return ''

  return `SU MARCA INTERNA. Esto manda sobre el tono y sobre el fondo.

${partes.join('\n\n')}

CÓMO SE USA
· Cada pieza defiende su mensaje o ataca a su enemigo. Una que no haga
  ninguna de las dos cosas está de más.
· El mensaje, cuando aparezca, va con sus palabras exactas.
· Nunca escribas en contra de lo que él ha declarado creer.
· Si algo de lo que vas a escribir no encaja con cómo quiere que le
  perciban, se cambia. Eso manda sobre cualquier fórmula que convierta
  mejor.`
}
