import Link from 'next/link'

export default function CheckEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 p-8 text-center">
        <h1 className="font-display text-3xl font-bold text-salvaje">Revisa tu email</h1>
        <p className="text-neutral-600">
          Te hemos enviado un enlace de confirmación. Haz click en el enlace del email
          para activar tu cuenta y entrar a Emprendimiento Salvaje.
        </p>
        <Link
          href="/login"
          className="inline-block text-sm font-medium text-salvaje hover:underline"
        >
          ← Volver al login
        </Link>
      </div>
    </div>
  )
}
