'use server'

import { z } from 'zod'
import { mandarLlave } from '@/features/admision/llave'
import { excepcionDe } from './excepciones'

/**
 * EL ENLACE DE ACCESO DE «ACCESO EXCLUSIVO PARA SALVAJES».
 *
 * Quien no tiene sesión escribe su correo y recibe un enlace que le
 * deja dentro sin contraseña, en el programa que eligió.
 *
 * ⛔ SOLO SALE si ese correo es de un cliente (tiene ficha en «Tus
 * clientes»), de un administrador o de una excepción. Así un enlace
 * nunca crea una cuenta nueva. Y SIEMPRE responde lo mismo, exista o
 * no: una puerta que contesta "ese correo no está" es una lista de
 * clientes servida a cualquiera que pruebe direcciones.
 */
const entrada = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  destino: z.enum(['is', 'k']),
})

async function esDeAlguien(
  email: string,
): Promise<{ si: boolean; nombre: string; fallo?: boolean }> {
  if (excepcionDe(email)) return { si: true, nombre: 'Salvaje' }
  const admins = (process.env.ADMIN_EMAILS ?? 'rbn.munozmorales@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
  if (admins.includes(email)) return { si: true, nombre: 'Rubén' }

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return { si: false, nombre: '', fallo: true }
  try {
    const r = await fetch(
      `${base}/rest/v1/clientes?select=nombre&email=ilike.${encodeURIComponent(email.replace(/[%_*]/g, ''))}&limit=1`,
      { headers: { apikey: clave, Authorization: `Bearer ${clave}` }, cache: 'no-store' },
    )
    if (!r.ok) return { si: false, nombre: '', fallo: true }
    const filas = (await r.json()) as { nombre: string }[]
    return filas[0] ? { si: true, nombre: filas[0].nombre } : { si: false, nombre: '' }
  } catch {
    return { si: false, nombre: '', fallo: true }
  }
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * @param compra Viene de pagar en Whop. Si su ficha aún no está (el aviso
 *   de Whop tarda unos segundos), se espera un poco antes de responder.
 */
export async function pedirEnlaceAcceso(email: string, destino: string, compra = false) {
  const datos = entrada.safeParse({ email, destino })
  if (!datos.success) return { ok: false, error: 'Ese correo no tiene buena pinta' }

  let { si, nombre, fallo } = await esDeAlguien(datos.data.email)
  for (let i = 0; compra && !si && !fallo && i < 6; i++) {
    await espera(2500)
    ;({ si, nombre, fallo } = await esDeAlguien(datos.data.email))
  }
  // Si no hemos podido mirarlo, se dice: nada de «te lo hemos enviado» sin enviarlo.
  if (fallo) return { ok: false, error: 'No hemos podido comprobarlo ahora. Prueba en un minuto.' }
  if (si) {
    const is = datos.data.destino === 'is'
    const r = await mandarLlave(
      'magiclink',
      datos.data.email,
      nombre,
      is ? 'Tu acceso al Intensivo Salvaje' : 'Tu acceso a WildMap',
      { next: is ? '/intensivo?desde=acceso' : '/camino', programa: is ? 'intensivo' : undefined },
    )
    if (!r.ok) console.error(`[acceso] el enlace no salió: ${r.error}`)
  } else {
    console.warn(`[acceso] enlace pedido por un correo sin ficha`)
  }
  return { ok: true }
}
