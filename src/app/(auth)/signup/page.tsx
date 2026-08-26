import { Suspense } from 'react'
import Link from 'next/link'
import { SignupForm } from '@/features/auth/components'

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8 p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-salvaje">Emprendimiento Salvaje</h1>
          <p className="mt-2 text-neutral-600">Crea tu cuenta y lanza con IA</p>
        </div>

        {/* Suspense necesario por `useSearchParams` dentro de SignupForm */}
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-neutral-100" />}>
          <SignupForm />
        </Suspense>

        <p className="text-center text-sm text-neutral-600">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-medium text-salvaje hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}
