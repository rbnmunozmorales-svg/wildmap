'use server'

/**
 * Generador text-to-image para el panel "Crear con IA" del editor de
 * slides. Mismo patrón que `creatorImageGenerator.ts` y
 * `generateLogosAI.ts`: OpenRouter + Gemini Flash Image, cascada de
 * modelos. Sin Replicate, sin fal.ai (ver memoria del proyecto).
 */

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

/**
 * Construye el prompt enriquecido. La descripción del usuario va tal
 * cual (puede ser en español); añadimos refuerzos de estilo y reglas
 * "no text" en inglés que Gemini respeta mejor.
 */
function buildPrompt(userPrompt: string): string {
  return [
    'Generate a photorealistic image based on this description:',
    userPrompt,
    '.',
    'Editorial photography style, natural lighting, sharp focus, 16:9 aspect ratio.',
    'NO text, NO words, NO letters, NO captions, NO watermarks, NO logos, NO numbers.',
    'If signs or screens appear, they must be blank or blurred.',
    'Output: only the generated image, no explanation.',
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

  const content = [{ type: 'text', text: prompt }]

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
          'X-Title': 'Emprendimiento Salvaje Slide AI Images',
        },
        body: JSON.stringify({
          model,
          modalities: ['image', 'text'],
          messages: [{ role: 'user', content }],
        }),
      })

      if (!resp.ok) {
        const t = await resp.text().catch(() => '')
        console.error(`[generateSlideImageAI] ${model} → HTTP ${resp.status}:`, t.slice(0, 200))
        if (resp.status === 402 || /insufficient credits/i.test(t)) {
          lastUserError = 'OpenRouter sin créditos para imágenes.'
          billingFatal = true
          break
        }
        if (resp.status === 401 || resp.status === 403) {
          lastUserError = 'OPENROUTER_API_KEY inválida.'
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

      // Buscar la imagen en los varios formatos de respuesta de Gemini
      if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (part.type === 'image_url' && part.image_url?.url) {
            const b = parseDataUrl(part.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      if (Array.isArray(message.images)) {
        for (const img of message.images) {
          if (img.image_url?.url) {
            const b = parseDataUrl(img.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      if (typeof message.content === 'string' && message.content.startsWith('data:image')) {
        const b = parseDataUrl(message.content)
        if (b) return { bytes: b }
      }
    } catch (e) {
      console.error(
        `[generateSlideImageAI] ${model} → excepción:`,
        e instanceof Error ? e.message : e
      )
    }
  }

  return { bytes: null, userError: lastUserError, silent: billingFatal }
}

async function uploadGeneratedImage(
  launchId: string,
  bytes: ImgBytes
): Promise<string | null> {
  const supabase = await createClient()
  const objectPath = `slides/${launchId}/ai-${Date.now()}.png`
  const buffer = Buffer.from(bytes.base64, 'base64')
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: 'image/png',
      upsert: true,
      cacheControl: '3600',
    })
  if (error) {
    console.error('[generateSlideImageAI] storage error:', error.message)
    return null
  }
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath)
  return `${data.publicUrl}?v=${Date.now()}`
}

async function resolveLaunchIdFromSlideId(slideId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('slides')
    .select('deck_id')
    .eq('id', slideId)
    .maybeSingle()
  if (!data) return null
  const { data: deck } = await supabase
    .from('slide_decks')
    .select('launch_id')
    .eq('id', data.deck_id)
    .maybeSingle()
  return deck?.launch_id ?? null
}

export interface GenerateSlideImageResult {
  url: string | null
  error?: string
  silent?: boolean
}

/**
 * API pública. Recibe descripción del usuario y slideId (para resolver
 * el launch y guardar en `slides/{launchId}/ai-...png`). Devuelve URL
 * pública lista para meter en `editor.extras[].src`.
 */
export async function generateSlideImageAI(
  prompt: string,
  slideId: string
): Promise<GenerateSlideImageResult> {
  const trimmed = prompt.trim()
  if (!trimmed) return { url: null, error: 'Describe la imagen que quieres generar' }

  const launchId = await resolveLaunchIdFromSlideId(slideId)
  if (!launchId) return { url: null, error: 'No se pudo resolver el lanzamiento' }

  const fullPrompt = buildPrompt(trimmed)
  const result = await callOpenRouterImage(fullPrompt)

  if (!result.bytes) {
    return {
      url: null,
      error: result.userError ?? 'No se pudo generar la imagen',
      silent: result.silent,
    }
  }

  const url = await uploadGeneratedImage(launchId, result.bytes)
  if (!url) return { url: null, error: 'Error guardando la imagen' }

  return { url }
}
