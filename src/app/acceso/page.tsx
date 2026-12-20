import { cookies } from 'next/headers'
import { Poppins } from 'next/font/google'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_SELLO, leerSello } from '@/features/acceso/sello'
import { AccesoSalvajes, type EstadoAcceso } from '@/features/acceso/components/AccesoSalvajes'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
})

export const dynamic = 'force-dynamic'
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
  searchParams: Promise<{ desde?: string }>
}) {
  // Recién comprado en Whop: aún sin sesión, ya le enseñamos lo suyo.
  const compra = (await searchParams).desde === 'compra'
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
    nombre = (data?.full_name ?? '').trim().split(/\s+/)[0] ?? ''
  }

  return (
    <AccesoSalvajes estado={estado} nombre={nombre} email={user?.email ?? ''} fuente={poppins.variable} />
  )
}
