import Link from 'next/link'
import { TRAS_ENTRAR } from '@/lib/rutas'
import { createClient } from '@/lib/supabase/server'
import { LlaveNueva, PuertaDelEnlace, UpdatePasswordForm } from '@/features/auth/components'
import { LogoCompleto } from '@/shared/components/layout/Logo'

/**
 * DONDE ELIGE SU CONTRASEÑA.
 *
 * Es la primera pantalla de WildMap que ve un cliente que acaba de
 * pagar. Antes decía "Nueva contraseña · Establece tu nueva contraseña",
 * que es el texto de recuperar una cuenta olvidada: sin logo, sin su
 * nombre y sin nada que dijera dónde había entrado.
 *
 * Su correo se enseña como DATO, no como campo. Al llegar por su
 * enlace ya viene identificado, así que no hay nada que decidir ahí, y
 * un campo escrito invita a tocar lo que no se toca.
 *
 * Todo lo de dentro va detrás de `PuertaDelEnlace`, que es quien canjea
 * los vales que trae el enlace del correo. Sin ella, esta pantalla se
 * pintaba con la sesión que hubiera en la cookie, y quien abriera el
 * correo teniendo otra cuenta abierta acababa cambiándose la
 * contraseña a sí mismo.
 */
export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ llave?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // `/entrar` manda aquí con este aviso cuando el vale no se pudo
  // canjear. Es el caso de siempre: el enlace ya se había abierto.
  const { llave } = await searchParams
  const rota = llave === 'rota' || llave === 'caducada'

  const nombre = (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0]

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md p-8">
        <div className="text-center">
          <LogoCompleto width={190} className="mx-auto h-auto" />
        </div>

        <h1 className="mt-9 text-center text-[27px] font-bold leading-[1.2] tracking-[-0.02em] text-neutral-900">
          {nombre ? `Bienvenido, ${nombre}` : 'Elige tu contraseña'}
        </h1>
        <p className="mt-3 text-center text-[14px] leading-[1.7] text-neutral-500">
          Ya estás dentro. Si quieres, ponte una contraseña para la
          próxima vez. Y si no, entra directamente.
        </p>

        {rota ? (
          <LlaveNueva motivo={llave === 'rota' ? 'rota' : 'caducada'} />
        ) : (
        <PuertaDelEnlace sinSesion={!user}>
          {user?.email && (
            <p className="mt-6 rounded-lg border border-neutral-200 bg-cream px-4 py-3 text-center text-[13px] text-neutral-600">
              Entras como{' '}
              <span className="font-bold text-neutral-900">{user.email}</span>
            </p>
          )}

          <div className="mt-6">
            <UpdatePasswordForm />
          </div>

          {/* LA SALIDA, Y NO ES UN DETALLE.
              Esta pantalla obligaba a elegir contraseña para pasar. Y
              quien llega aquí ya ha demostrado quién es: ha abierto un
              enlace que solo estaba en SU correo. Pedirle además que se
              invente una contraseña es poner una puerta detrás de otra
              puerta, y ahí es donde se quedaban paradas.
              Ahora la contraseña es opcional y esto lleva dentro. */}
          <p className="mt-6 border-t border-neutral-200 pt-5 text-center">
            <Link
              href={TRAS_ENTRAR}
              className="text-[13.5px] font-bold text-neutral-900 underline underline-offset-4"
            >
              Entrar sin poner contraseña →
            </Link>
          </p>
        </PuertaDelEnlace>
        )}
      </div>
    </div>
  )
}
