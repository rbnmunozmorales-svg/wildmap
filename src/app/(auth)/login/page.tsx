import { Suspense } from 'react'
import Link from 'next/link'
import { LoginForm } from '@/features/auth/components'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8 p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-salvaje">Emprendimiento Salvaje</h1>
          <p className="mt-2 text-neutral-600">Entra a tu cuenta</p>
        </div>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>

        <p className="text-center text-sm text-neutral-600">
          ¿Aún no tienes cuenta?{' '}
          <Link href="/signup" className="font-medium text-salvaje hover:underline">
            Crear cuenta
          </Link>
        </p>
      </div>
    </div>
  )
}
