import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { Instrument_Serif } from 'next/font/google'
import { createClient } from '@/lib/supabase/server'
import { TRAS_ENTRAR } from '@/lib/rutas'
import { LoginForm } from '@/features/auth/components'
import { LogoCompleto } from '@/shared/components/layout/Logo'

/** La misma serif en cursiva que la portada de wildmap.es. Quien llega
 *  desde el botón de la web oficial reconoce la casa al instante. */
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  display: 'swap',
})

export const dynamic = 'force-dynamic'

/**
 * LA PUERTA.
 *
 * Quien ya tiene la sesión abierta NO ve un formulario: entra. Casi
 * nadie cierra sesión, así que enseñarle una casilla de contraseña a
 * alguien que ya está dentro es pedirle que recuerde algo que no
 * necesita. Este es el enlace al que apunta el botón "Acceso para
 * salvajes" de emprendimientosalvaje.com, y para un cliente tiene que
 * ser un clic y nada más.
 */
export default async function LoginPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) redirect(TRAS_ENTRAR)

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8 p-8">
        {/* QUÉ ES ESTO, ANTES DE PEDIR NADA.
            Aquí ponía "Entra a tu cuenta", que solo le sirve a quien ya
            sabe lo que hay dentro. A esta pantalla llega también gente
            desde la web oficial que no lo sabe, y una casilla de
            contraseña sin contexto no convence a nadie. */}
        <div className="text-center">
          <LogoCompleto width={190} className="mx-auto h-auto" />
          <p
            className={`${serif.className} mx-auto mt-3 max-w-[26ch] text-[19px] leading-[1.4] text-neutral-500`}
          >
            El sistema gamificado de 11 pasos para superar los 10k
          </p>
        </div>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>

        {/* Aquí había un "¿Aún no tienes cuenta? Crear cuenta".
            En 11.10K nadie se crea una cuenta: entra porque Rubén le
            admite y le manda su llave.

            LA SEGUNDA PUERTA.
            A esta pantalla llega también quien NO es cliente, desde el
            botón "Acceso para salvajes" de emprendimientosalvaje.com.
            Sin esta línea veía una casilla de contraseña que no podía
            rellenar y se iba. Va callada y debajo: quien viene a entrar
            no tiene que esquivarla, y quien no puede entrar encuentra
            por dónde seguir. */}
        <p className="border-t border-neutral-200 pt-6 text-center text-[13px] leading-[1.7] text-neutral-500">
          ¿Todavía no eres cliente?
          <br />
          <a
            href="https://calendly.com/emprendimientosalvaje/auditoria-de-negocio"
            className="font-semibold text-neutral-900 underline underline-offset-4 decoration-neutral-300 transition-colors hover:decoration-neutral-900"
          >
            Reserva tu llamada de claridad
          </a>
        </p>
      </div>
    </div>
  )
}
