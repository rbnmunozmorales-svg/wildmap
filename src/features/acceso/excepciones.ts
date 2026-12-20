import { normalizarPrograma, type Programa } from '@/features/intensivo/programa'

/**
 * LA LISTA CORTA DE EXCEPCIONES.
 *
 * Desde el cierre de acceso solo entra en WildMap quien es
 * administrador o tiene una ficha en «Tus clientes». Si alguna persona
 * tiene que entrar SIN ser cliente (un colaborador, una cuenta de
 * pruebas), su correo va aquí, en minúsculas, con una línea que diga
 * por qué y qué programa ve. Nadie más.
 *
 * También se pueden añadir sin tocar el código, con la variable de
 * entorno WILDMAP_EXCEPCIONES="correo:programa,correo:programa" (sirve
 * para las cuentas de prueba en local, que no deben vivir aquí).
 */
export const EXCEPCIONES: { email: string; motivo: string; programa: Programa | null }[] = [
  // { email: 'alguien@ejemplo.com', motivo: 'Colaborador, revisa la academia', programa: 'intensivo' },
]

function delEntorno() {
  return (process.env.WILDMAP_EXCEPCIONES ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const [email, programa] = t.split(':')
      return { email: email.trim().toLowerCase(), motivo: 'entorno', programa: normalizarPrograma(programa) }
    })
}

/** La excepción de este correo, si la hay. */
export function excepcionDe(email: string | null | undefined) {
  if (!email) return null
  const e = email.trim().toLowerCase()
  return [...EXCEPCIONES, ...delEntorno()].find((x) => x.email === e) ?? null
}
