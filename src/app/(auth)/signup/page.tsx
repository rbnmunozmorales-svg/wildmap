import { redirect } from 'next/navigation'

/**
 * EL REGISTRO PÚBLICO, CERRADO desde el 5 sep 2026.
 *
 * A WildMap no se entra por tu cuenta. Se entra porque Rubén te
 * admite y te llega tu llave. Quien escriba esta dirección a mano
 * acaba en la pantalla de acceso, que es la única puerta.
 *
 * La pantalla no se borra, redirige: hay correos antiguos y enlaces
 * por ahí que apuntan aquí, y un 404 deja a esa persona sin saber a
 * dónde ir.
 */
export default function SignupPage() {
  redirect('/login')
}
