/**
 * Helper compartido por TODOS los agentes de captación.
 * Carga la metodología canónica una vez por proceso y la pasa como
 * contexto cacheado (Anthropic prompt cache 5 min).
 *
 * La fuente de verdad es:
 *   docs/Metodologia/METODOLOGIA_CAPTACION.md
 *
 * Cualquier cambio en hooks, estructuras, CTAs, frameworks Meta o
 * calendario PLF se hace en ese MD — los agentes lo recogen
 * automáticamente sin redeploy.
 */

import fs from 'node:fs/promises'
import path from 'node:path'

let _cache: string | null = null

export async function loadCaptacionMethodology(): Promise<string> {
  if (_cache) return _cache
  const filepath = path.join(
    process.cwd(),
    'docs',
    'Metodologia',
    'METODOLOGIA_CAPTACION.md'
  )
  try {
    _cache = await fs.readFile(filepath, 'utf8')
  } catch {
    _cache = ''
  }
  return _cache
}

/** Para tests: vacía el caché. */
export function clearCaptacionMethodologyCache(): void {
  _cache = null
}
