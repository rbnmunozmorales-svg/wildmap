'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[dashboard]', error)
  }, [error])

  return (
    <div className="min-h-screen bg-neutral-50 p-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6">
          <h1 className="font-display text-2xl font-bold text-red-900">
            Algo falló cargando el dashboard
          </h1>
          <p className="mt-2 text-sm text-red-800">
            <strong>Mensaje:</strong> {error.message || 'Error desconocido'}
          </p>
          {error.digest && (
            <p className="mt-1 text-xs text-red-700">
              Digest: <code className="rounded bg-red-100 px-1">{error.digest}</code>
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-salvaje px-4 py-2 text-sm font-bold text-white hover:bg-salvaje-deep"
            >
              Reintentar
            </button>
            <Link
              href="/dashboard"
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
            >
              Recargar
            </Link>
          </div>
        </div>
        <p className="text-xs text-neutral-500">
          Si el error persiste, revisa el terminal donde corre <code>npm run dev</code>.
          Normalmente la causa exacta aparece en los logs.
        </p>
      </div>
    </div>
  )
}
