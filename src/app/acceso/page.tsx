import { cookies } from 'next/headers'
import { Poppins } from 'next/font/google'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_SELLO, leerSello } from '@/features/acceso/sello'
import { AccesoSalvajes, type EstadoAcceso } from '@/features/acceso/components/AccesoSalvajes'
import { nombrePropio } from '@/shared/lib/nombre-propio'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
})

export const dynamic = 'force-dynamic'

/**
 * Su correo, ya escrito, si Whop nos dice qué pago acaba de hacer
 * (`?payment=pay_…`). Whop no documenta que lo añada a la redirección
 * del panel: si no llega, el campo sale vacío como siempre. Tampoco si
 * su aviso aún no ha llegado (aún no hay ficha con ese pago).
 */
async function correoDelPago(pago: string | undefined) {
  if (!pago || !/^pay_[A-Za-z0-9]{10,40}$/.test(pago)) return ''
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return ''
  try {
    const r = await fetch(`${base}/rest/v1/clientes?select=email,notas&notas=like.*pago%20${pago}*&limit=5`, {
      headers: { apikey: clave, Authorization: `Bearer ${clave}` },
      cache: 'no-store',
    })
    if (!r.ok) return ''
    // El id entero y exacto (sin comodines ni prefijos): si no, nada.
    const exacto = new RegExp(`pago ${pago}(\\n|$)`)
    const filas = (await r.json()) as { email: string; notas: string | null }[]
    return filas.find((f) => exacto.test(f.notas ?? ''))?.email ?? ''
  } catch {
    return ''
  }
}
export const metadata: Metadata = {
  title: 'Acceso exclusivo para salvajes',
  robots: { index: false, follow: false },
}

/**
 * /acceso · «ACCESO EXCLUSIVO PARA SALVAJES».
 *
 * Con sesión, el proxy ya ha pasado por el cierre de acceso y hay sello:
 * de ahí sale su programa, sin volver a la base de datos.
 */
export default async function AccesoPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; payment?: string; pronto?: string; llave?: string; sin?: string; b11?: string }>
}) {
  // Recién comprado en Whop: aún sin sesión, ya le enseñamos lo suyo.
  const sp = await searchParams
  const compra = sp.desde === 'compra'
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let estado: EstadoAcceso = compra ? 'compra' : 'fuera'
  let nombre = ''
  if (user) {
    const sello = await leerSello((await cookies()).get(COOKIE_SELLO)?.value, user.id)
    estado = sello && sello.p === 'intensivo' && !sello.a ? 'intensivo' : '1110k'
    const { data } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
    nombre = nombrePropio(data?.full_name ?? '').split(' ')[0] ?? ''
  }

  const correoInicial = compra && !user ? await correoDelPago(sp.payment) : ''

  return (
    <AccesoSalvajes
      estado={estado}
      nombre={nombre}
      email={user?.email ?? ''}
      correoInicial={correoInicial}
      nota={
        user
          ? ''
          : compra && sp.pronto === '1'
            ? 'Tu compra está terminando de llegar. Vuelve a pulsar Acceder en unos segundos.'
            : sp.llave === 'usada'
              ? 'Ese botón ya se usó o ha caducado. Entra aquí con tu correo o con Google.'
              : ''
      }
      fuente={poppins.variable}
      sinCompraInicial={!user && sp.sin === '1'}
      bloqueoOnceDiezK={estado === 'intensivo' && sp.b11 === '1'}
    />
  )
}
