import Link from 'next/link'
import { ForgotPasswordForm } from '@/features/auth/components'

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8 p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-salvaje">Recuperar acceso</h1>
          <p className="mt-2 text-neutral-600">Introduce tu email y te enviamos un enlace</p>
        </div>

        <ForgotPasswordForm />

        <p className="text-center text-sm text-neutral-600">
          <Link href="/login" className="font-medium text-salvaje hover:underline">
            ← Volver al login
          </Link>
        </p>
      </div>
    </div>
  )
}
