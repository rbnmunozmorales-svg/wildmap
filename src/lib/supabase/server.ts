import { cache } from 'react'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getSupabaseUrl, getSupabaseAnonKey } from './env'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

/**
 * Cliente de Supabase para el servidor, UNO POR PETICION.
 *
 * ---------------------------------------------------------------
 *  POR QUE ESTA MEMOIZADO
 * ---------------------------------------------------------------
 * `auth.getUser()` NO lee una cookie: hace una llamada de red al
 * servidor de autenticacion de Supabase para validar el token. Eso
 * es correcto por seguridad, pero cuesta un viaje de ida y vuelta.
 *
 * En el codigo hay 80 llamadas a `auth.getUser()` repartidas en 48
 * ficheros. Pintar una sola pantalla encadenaba seis o siete.
 *
 * Medido el 26 ago 2026, con Ruben en Lombok y la base de datos en
 * Europa, la latencia es de 309 ms por viaje y ~1.030 ms por consulta
 * completa. Resultado, `/dashboard` tardaba 9,9 s y
 * `/mi-lanzamiento/oferta` 11,3 s, casi todo esperando la red.
 *
 * Aqui se resuelve en un solo punto en vez de tocar 80:
 *
 *   1. `createClient` va envuelto en `cache()` de React, asi que
 *      todos los que lo pidan dentro de la MISMA peticion reciben la
 *      misma instancia.
 *   2. Sobre esa instancia se memoiza `auth.getUser()`. La primera
 *      llamada viaja, las demas reutilizan la misma promesa.
 *
 * `cache()` vive en el ambito de UNA peticion de React. No comparte
 * nada entre peticiones ni entre usuarios, asi que no hay riesgo de
 * servirle a alguien la sesion de otro.
 *
 * Nota: en produccion el servidor corre junto a la base de datos y
 * cada viaje cuesta milisegundos. Esto es sobre todo un arreglo para
 * el desarrollo desde lejos, pero rebajar viajes mejora a todos.
 */
export const createClient = cache(async () => {
  const cookieStore = await cookies()

  const client = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Ignore en Server Components
        }
      },
    },
  })

  const getUserOriginal = client.auth.getUser.bind(client.auth)
  let enVuelo: ReturnType<typeof getUserOriginal> | null = null

  client.auth.getUser = ((jwt?: string) => {
    // Si alguien pasa un token concreto no se memoiza, porque ya no
    // es "el usuario de esta peticion".
    if (jwt !== undefined) return getUserOriginal(jwt)
    if (!enVuelo) enVuelo = getUserOriginal()
    return enVuelo
  }) as typeof client.auth.getUser

  return client
})
