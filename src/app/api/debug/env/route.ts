import { NextResponse } from 'next/server'
import { generateText } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * DIAGNOSTIC ONLY — borrar antes de producción.
 */
export async function GET() {
  const interesting = [
    'ANTHROPIC_API_KEY',
    'OPENROUTER_API_KEY',
    'NEXT_PUBLIC_SUPABASE_URL',
  ]
  const report = interesting.map((k) => {
    const v = process.env[k]
    return {
      key: k,
      present: !!v,
      length: v?.length ?? 0,
      preview: v ? `${v.slice(0, 10)}...` : null,
    }
  })

  // Prueba real contra Anthropic con una llamada mínima
  let aiTest:
    | { ok: true; text: string }
    | { ok: false; error: string; detail: Record<string, unknown> } = {
    ok: false,
    error: 'no ejecutado',
    detail: {},
  }
  try {
    const { text } = await generateText({
      model: pickModel('haiku'),
      prompt: 'Di "hola" en una palabra.',
    })
    aiTest = { ok: true, text }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const detail: Record<string, unknown> = {}
    if (e && typeof e === 'object') {
      for (const key of [
        'name',
        'statusCode',
        'status',
        'url',
        'responseBody',
        'responseHeaders',
        'cause',
        'data',
      ]) {
        const v = (e as Record<string, unknown>)[key]
        if (v !== undefined) detail[key] = v
      }
    }
    aiTest = { ok: false, error: msg, detail }
  }

  return NextResponse.json({
    env_report: report,
    ai_test: aiTest,
  })
}
