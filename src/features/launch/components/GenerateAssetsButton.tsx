'use client'

import { useState, useTransition } from 'react'
import { generateLaunchAssets, type GenerationResult } from '../services/generateLaunchAssets'

interface Props {
  launchId: string
  size?: 'sm' | 'md'
}

export function GenerateAssetsButton({ launchId, size = 'md' }: Props) {
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<GenerationResult | null>(null)

  function trigger() {
    setResult(null)
    startTransition(async () => {
      try {
        const res = await generateLaunchAssets(launchId)
        setResult(res)
        if ((res.success || res.completed.length > 0) && !res.fatalError) {
          setTimeout(() => window.location.reload(), 1200)
        }
      } catch (e) {
        setResult({
          success: false,
          completed: [],
          failed: [],
          fatalError: e instanceof Error ? e.message : String(e),
        })
      }
    })
  }

  const padClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={trigger}
        disabled={isPending}
        className={`rounded-md bg-salvaje font-display font-bold text-white transition-colors hover:bg-salvaje-deep disabled:opacity-60 ${padClass}`}
      >
        {isPending ? 'Generando con IA...' : '✦ Generar con IA'}
      </button>
      {isPending && (
        <span className="text-xs text-neutral-500">
          Leyendo metodología y redactando los 10 bloques. Tarda 30-90 s.
        </span>
      )}
      {result && !isPending && <ResultSummary result={result} />}
    </div>
  )
}

function ResultSummary({ result }: { result: GenerationResult }) {
  if (result.fatalError) {
    return (
      <div className="max-w-sm rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-800">
        <strong>Falló todo:</strong> {result.fatalError}
      </div>
    )
  }
  if (result.success) {
    return (
      <span className="text-xs text-green-700">
        ✓ {result.completed.length} bloques generados
      </span>
    )
  }
  if (result.completed.length === 0) {
    return (
      <span className="text-xs text-red-600">
        Falló: {result.failed[0]?.error ?? 'error desconocido'}
      </span>
    )
  }
  return (
    <div className="max-w-sm rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
      <strong>{result.completed.length} OK · {result.failed.length} fallaron</strong>
      {result.failed.length > 0 && (
        <ul className="mt-1 list-disc pl-4">
          {result.failed.slice(0, 3).map((f, i) => (
            <li key={i}>
              <span className="font-mono">{f.step}</span>: {f.error}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
