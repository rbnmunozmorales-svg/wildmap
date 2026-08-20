import { UpdatePasswordForm } from '@/features/auth/components'

export default function UpdatePasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8 p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-salvaje">Nueva contraseña</h1>
          <p className="mt-2 text-neutral-600">Establece tu nueva contraseña</p>
        </div>

        <UpdatePasswordForm />
      </div>
    </div>
  )
}
