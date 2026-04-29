'use server'

// Generador de logos con OpenRouter + Gemini Flash Image (mismo patrón
// que `creatorImageGenerator`). Genera N propuestas de logo en paralelo
// usando los colores de marca + nombre del negocio. Sin Replicate, sin
// fal.ai — solo OpenRouter, igual que el resto del stack.
//
// Llamada al usuario:
//   const res = await generateLogosWithAI({
//     launchId, productName, primaryColor, secondaryColor, count: 5
//   })
//   if (res.error) showError()
//   else setLogos(res.urls)  // 5 URLs públicas en Storage

import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@/lib/supabase/server'

const OPENROUTER_API = 'https://openrouter.ai/api/v1/chat/completions'

const IMAGE_MODELS = [
  'google/gemini-2.5-flash-image',
  'google/gemini-3.1-flash-image-preview',
  'google/gemini-3-pro-image-preview',
] as const

const STORAGE_BUCKET = 'wildslaunch-assets'

// ─── Helpers ────────────────────────────────────────────────────────────────

function readKey(name: string): string | null {
  const env = process.env[name]?.trim()
  if (env) return env
  try {
    const file = path.join(process.cwd(), '.env.local')
    const content = fs.readFileSync(file, 'utf8')
    const re = new RegExp('^' + name + '\\s*=\\s*(.+)$', 'm')
    const m = content.match(re)
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  } catch {}
  return null
}

interface ImgBytes {
  base64: string
  mime: string
}

function parseDataUrl(url: string): ImgBytes | null {
  const m = url.match(/^data:(image\/[^;]+);base64,(.+)$/)
  if (!m) return null
  return { mime: m[1], base64: m[2] }
}

const LOGO_STYLES = [
  'minimalist wordmark with negative space play, single weight bold sans-serif',
  'monogram inside circular badge with thin outer ring',
  'geometric icon (abstract shape) paired with the brand name in clean type',
  'editorial serif logo with elegant kerning, refined and timeless',
  'modern stacked logo with the icon centered above the brand name',
] as const

function buildLogoPrompt(params: {
  productName: string
  primaryColor: string
  secondaryColor: string
  variantIdx: number
}): string {
  const { productName, primaryColor, secondaryColor, variantIdx } = params
  const style = LOGO_STYLES[variantIdx % LOGO_STYLES.length]
  return [
    `Design a professional brand logo for "${productName}".`,
    `Style: ${style}.`,
    `Color palette: primary ${primaryColor}, secondary ${secondaryColor} as accent. White background, NO color outside the palette.`,
    'Centered composition, square 1:1 aspect ratio, ample white margin around the logo.',
    'High contrast, vector-quality look, sharp clean edges, suitable for printing on white paper and on dark backgrounds.',
    'The brand name MUST be readable, correctly spelled, and rendered in clean professional typography.',
    'NO photographs, NO 3D rendering, NO gradients except subtle, NO shadows, NO mockups, NO frames, NO additional text beyond the brand name and an optional short tagline (max 4 words).',
    'NO watermarks, NO author signatures.',
    'Output: only the generated logo image, no explanation.',
  ].join(' ')
}

interface CallResult {
  bytes: ImgBytes | null
  userError?: string
  silent?: boolean
}

async function callOpenRouterImage(prompt: string): Promise<CallResult> {
  const apiKey = readKey('OPENROUTER_API_KEY')
  if (!apiKey) {
    return { bytes: null, userError: 'OPENROUTER_API_KEY no configurada en .env.local' }
  }

  const content: Array<{ type: string; text?: string }> = [
    { type: 'text', text: prompt },
  ]

  let lastUserError: string | undefined
  let billingFatal = false

  for (const model of IMAGE_MODELS) {
    try {
      const resp = await fetch(OPENROUTER_API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://wildslaunch.com',
          'X-Title': 'WildsLaunch Brand Logos',
        },
        body: JSON.stringify({
          model,
          modalities: ['image', 'text'],
          messages: [{ role: 'user', content }],
        }),
      })

      if (!resp.ok) {
        const t = await resp.text().catch(() => '')
        console.error(`[generateLogosAI] ${model} → HTTP ${resp.status}:`, t.slice(0, 200))
        if (resp.status === 402 || /insufficient credits/i.test(t)) {
          lastUserError = 'OpenRouter sin créditos para imágenes.'
          billingFatal = true
          break
        }
        if (resp.status === 401 || resp.status === 403) {
          lastUserError = 'OPENROUTER_API_KEY inválida o sin permisos.'
          billingFatal = true
          break
        }
        lastUserError = `OpenRouter ${model}: HTTP ${resp.status}`
        continue
      }

      const data = (await resp.json()) as {
        choices?: Array<{
          message?: {
            content?:
              | string
              | Array<{ type: string; text?: string; image_url?: { url: string } }>
            images?: Array<{ image_url?: { url: string }; type?: string }>
          }
        }>
      }

      const message = data.choices?.[0]?.message
      if (!message) continue

      // Path 1: content array con image_url
      if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (part.type === 'image_url' && part.image_url?.url) {
            const b = parseDataUrl(part.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 2: campo `images` (más común en Gemini reciente)
      if (Array.isArray(message.images)) {
        for (const img of message.images) {
          if (img.image_url?.url) {
            const b = parseDataUrl(img.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 3: content string con data url
      if (typeof message.content === 'string' && message.content.startsWith('data:image')) {
        const b = parseDataUrl(message.content)
        if (b) return { bytes: b }
      }
    } catch (e) {
      console.error(
        `[generateLogosAI] ${model} → excepción:`,
        e instanceof Error ? e.message : e
      )
    }
  }

  return { bytes: null, userError: lastUserError, silent: billingFatal }
}

async function uploadLogo(launchId: string, slug: string, bytes: ImgBytes): Promise<string | null> {
  const supabase = await createClient()
  const objectPath = `logos/${launchId}/ai-${slug}-${Date.now()}.png`
  const buffer = Buffer.from(bytes.base64, 'base64')
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: 'image/png',
      upsert: true,
      cacheControl: '3600',
    })
  if (error) {
    console.error('[generateLogosAI] storage error:', error.message)
    return null
  }
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath)
  return `${data.publicUrl}?v=${Date.now()}`
}

// ─── API pública ────────────────────────────────────────────────────────────

export interface GenerateLogosResult {
  urls: string[]
  error?: string
  /** True si todo falló por billing/auth — muestra mensaje accionable. */
  silent?: boolean
}

/**
 * Genera N logos en paralelo usando OpenRouter Gemini Flash Image.
 * Cada llamada usa un `style` distinto del array `LOGO_STYLES` para que
 * los 5 resultados sean visualmente diferentes (no copias del mismo).
 *
 * Devuelve URLs públicas ya subidas a Supabase Storage. Si OpenRouter
 * falla en TODAS las llamadas, devuelve `{ urls: [], error }` — el
 * `LogoBlock` muestra el error al usuario.
 *
 * No tira excepciones — patrón seguro para usar en client component
 * via server action.
 */
export async function generateLogosWithAI(params: {
  launchId: string
  productName: string
  primaryColor: string
  secondaryColor: string
  /** Cuántos logos generar (default 5). */
  count?: number
}): Promise<GenerateLogosResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { urls: [], error: 'No autenticado' }

  const { data: launch } = await supabase
    .from('launches')
    .select('owner_id')
    .eq('id', params.launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) {
    return { urls: [], error: 'No autorizado' }
  }

  const count = params.count ?? 5
  const tasks: Promise<{ url: string | null; result: CallResult }>[] = []

  for (let i = 0; i < count; i++) {
    const prompt = buildLogoPrompt({
      productName: params.productName,
      primaryColor: params.primaryColor,
      secondaryColor: params.secondaryColor,
      variantIdx: i,
    })
    tasks.push(
      callOpenRouterImage(prompt).then(async (result) => {
        if (!result.bytes) return { url: null, result }
        const url = await uploadLogo(params.launchId, `v${i + 1}`, result.bytes)
        return { url, result }
      })
    )
  }

  const settled = await Promise.all(tasks)
  const urls = settled
    .map((s) => s.url)
    .filter((u): u is string => !!u)

  if (urls.length === 0) {
    // Buscar el primer error útil
    const firstError = settled.find((s) => s.result.userError)?.result
    const silent = settled.every((s) => s.result.silent === true)
    return {
      urls: [],
      error: firstError?.userError ?? 'No se pudo generar ningún logo',
      silent,
    }
  }

  return { urls }
}
