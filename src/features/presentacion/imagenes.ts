import type { Diapositiva } from './tipos'

/**
 * QUÉ IMÁGENES PINTA EL SISTEMA.
 *
 * Solo dos cosas: las seis láminas de tu historia, que son TU CARA y
 * no se pueden buscar en ningún banco, y los iconos de línea del
 * índice, que son un trazo y siempre salen bien.
 *
 * Los mockups de los entregables NO. De esos se da el prompt y los
 * creas tú en ChatGPT: ver el producto antes de enseñarlo en una sala
 * es parte del trabajo, no un trámite. Ver [[mockups.ts]].
 */

/** Las seis láminas de su historia, con el encuadre que le va a cada una. */
export const SU_HISTORIA: Record<string, 'medio' | 'entera'> = {
  'historia-gancho': 'medio',
  'historia-contexto': 'medio',
  'historia-crisis': 'medio',
  'historia-decision': 'medio',
  'historia-climax': 'entera',
  'historia-puente-final': 'entera',
}

/** ¿Queda algo por pintar? Lo que dispara las tandas al entrar. */
export function faltanImagenes(laminas: Diapositiva[]): boolean {
  return laminas.some(
    (l) =>
      (SU_HISTORIA[l.id] && !l.imagen?.url) ||
      (l.plantilla === 'tarjetas' && l.bloques.some((_, n) => !l.iconos?.[n])),
  )
}
