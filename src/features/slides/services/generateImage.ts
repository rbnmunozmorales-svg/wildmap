'use server'

import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@/lib/supabase/server'
import {
  categorizeSlide,
  mapSlideFunctionToScene,
} from '@/features/images/types/scenes'
import type { SlidePhase } from '../types'

// ─── OpenRouter + Gemini image generation ──────────────────────────────────

const OPENROUTER_API = 'https://openrouter.ai/api/v1/chat/completions'
// Lista ordenada de modelos de imagen disponibles en OpenRouter — probamos
// en cascada hasta que uno funcione. (Verificado contra GET /api/v1/models
// el 2026-04-26: gemini-2.5-flash-image-preview NO existe, los activos son
// los de abajo.)
const IMAGE_MODELS = [
  'google/gemini-2.5-flash-image',
  'google/gemini-3.1-flash-image-preview',
  'google/gemini-3-pro-image-preview',
] as const
const STORAGE_BUCKET = 'wildslaunch-assets'

// (readKey está definida más abajo como helper genérico para múltiples envs)

// ─── Construcción del prompt visual ─────────────────────────────────────────

interface SlideImageInput {
  slideId: string
  deckId: string
  function_label: string
  audience_text: string
  phase: SlidePhase
  /** Tema del lanzamiento en lenguaje natural — ej. "reconexión femenina, energía cíclica". */
  launchTheme: string
}

/**
 * Construye un prompt en INGLÉS optimizado para Gemini image generation.
 * Estilo siempre fotográfico/cinematográfico, sin texto, sin letras,
 * sin palabras (los modelos generativos a veces meten texto basura).
 */
function buildImagePrompt(input: SlideImageInput): string {
  const text = stripHtml(input.audience_text).slice(0, 220)

  // Determina el "vibe" según fase
  const vibeByPhase: Record<SlidePhase, string> = {
    despegue: 'warm golden hour, soft cinematic light, intimate emotional mood',
    vuelo: 'natural daylight, expansive landscape, hopeful and confident energy',
    aterrizaje: 'editorial photography, balanced composition, decisive moment',
    cierre: 'dramatic backlight, strong silhouette, decisive action energy',
  }
  const vibe = vibeByPhase[input.phase] ?? 'soft natural light, cinematic composition'

  // Sub-tema GENÉRICO derivado de la categoría/escena del slide. Sin
  // matching de strings concretos del nicho — la categorización vive en
  // `scenes.ts` y aquí solo traducimos a un "subject" visual.
  const cat = categorizeSlide(input.function_label)
  const sceneKey = cat === 'CREATOR_SCENE' ? mapSlideFunctionToScene(input.function_label) : null

  let subject: string
  if (sceneKey === 'historia_crisis') {
    subject = 'a person in a moment of quiet introspection, vulnerable but resilient'
  } else if (sceneKey === 'historia_climax') {
    subject = 'a person standing tall in a moment of breakthrough, looking forward'
  } else if (sceneKey === 'historia_gancho') {
    subject = 'a candid documentary photograph of a real person in their everyday environment'
  } else if (sceneKey === 'historia_puente') {
    subject = 'a person smiling warmly at camera in a bright natural workspace, productive mood'
  } else if (sceneKey === 'cierre_poder') {
    subject = 'powerful symbolic image of decision and forward motion'
  } else if (sceneKey === 'clave_historia_dinamica') {
    subject = 'a person engaged in a meaningful action that illustrates the lesson, environmental storytelling'
  } else if (cat === 'CONTEXTUAL') {
    // CONTEXTUAL sin escena específica del creador → escena temática
    // basada en el audience_text del slide. Sin matching hardcoded.
    subject = `a contextual scene that visualizes the slide topic naturally and authentically`
  } else {
    subject = 'symbolic and atmospheric scene aligned with the topic'
  }

  return [
    'Cinematic photographic style, editorial quality, shallow depth of field.',
    `Subject: ${subject}.`,
    `Topic context: ${input.launchTheme}.`,
    `Slide intent: ${input.function_label} — ${text}.`,
    `Mood: ${vibe}.`,
    'Composition: rule of thirds, room for overlay text on top, no busy details.',
    // Bloqueo agresivo de texto/letras dentro de la imagen — los modelos
    // Gemini/DALL-E tienden a meter "garabatos" tipográficos si no se
    // enfatiza repetidamente. Repetimos la negación en varias formas.
    'ABSOLUTELY NO text, no words, no letters, no typography, no writing, no signs, no captions, no labels, no watermarks, no logos, no numbers, no symbols, no calligraphy, no handwriting.',
    'The image must be PURELY PHOTOGRAPHIC. If any text would naturally appear in the scene (signs, books, papers, screens), they must be blank, blurred, or absent.',
    '16:9 horizontal aspect ratio.',
  ].join(' ')
}

// ─── Llamada a OpenRouter ───────────────────────────────────────────────────

interface ImageBytes {
  base64: string
  mime: string
}

interface CallResult {
  bytes: ImageBytes | null
  /** Mensaje legible al usuario si todo falla. */
  userError?: string
}

function readKey(name: string): string | null {
  const env = process.env[name]?.trim()
  if (env) return env
  try {
    const file = path.join(process.cwd(), '.env.local')
    const content = fs.readFileSync(file, 'utf8')
    const re = new RegExp('^' + name + '\\s*=\\s*(.+)$', 'm')
    const m = content.match(re)
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  } catch {
    // ignore
  }
  return null
}

async function callGeminiImage(prompt: string): Promise<CallResult> {
  const apiKey = readKey('OPENROUTER_API_KEY')
  if (!apiKey) {
    return {
      bytes: null,
      userError: 'OPENROUTER_API_KEY no configurada en el servidor',
    }
  }

  const fullPrompt = `${prompt}\n\nGenerate the image with aspect ratio 16:9. Return ONLY the image, no text.`

  let lastUserError: string | undefined

  // Intentamos cada modelo en cascada hasta uno que responda imagen.
  for (const model of IMAGE_MODELS) {
    try {
      const resp = await fetch(OPENROUTER_API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://wildslaunch.com',
          'X-Title': 'Emprendimiento Salvaje Slides',
        },
        body: JSON.stringify({
          model,
          modalities: ['image', 'text'],
          messages: [{ role: 'user', content: [{ type: 'text', text: fullPrompt }] }],
        }),
      })

      if (!resp.ok) {
        const t = await resp.text().catch(() => '')
        console.error(
          `[generateImage] ${model} → HTTP ${resp.status}: ${t.slice(0, 200)}`
        )
        // Detectar errores que NO van a mejorar reintentando con otro modelo
        if (resp.status === 402 || /insufficient credits/i.test(t)) {
          lastUserError =
            'Tu cuenta de OpenRouter no tiene créditos para generación de imágenes. Compra créditos en https://openrouter.ai/settings/credits para activar la generación automática.'
          break // no sigas intentando — todos los modelos darán el mismo error
        }
        if (resp.status === 401 || resp.status === 403) {
          lastUserError = 'OPENROUTER_API_KEY inválida o sin permisos.'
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
      if (!message) {
        console.error(`[generateImage] ${model} → sin choices`)
        continue
      }

      // Path 1: content array con image_url
      if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (part.type === 'image_url' && part.image_url?.url) {
            const b = parseDataUrl(part.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 2: campo images (Gemini reciente)
      if (Array.isArray(message.images)) {
        for (const img of message.images) {
          if (img.image_url?.url) {
            const b = parseDataUrl(img.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 3: content como string base64
      if (typeof message.content === 'string' && message.content.startsWith('data:image')) {
        const b = parseDataUrl(message.content)
        if (b) return { bytes: b }
      }

      console.error(
        `[generateImage] ${model} → respuesta sin imagen, payload:`,
        JSON.stringify(data).slice(0, 300)
      )
    } catch (e) {
      console.error(
        `[generateImage] ${model} → excepción:`,
        e instanceof Error ? e.message : e
      )
    }
  }

  console.error('[generateImage] ✗ Ningún modelo de imagen respondió correctamente')
  return { bytes: null, userError: lastUserError }
}

// ─── Fallback: OpenAI DALL-E ────────────────────────────────────────────────

async function callOpenAIDallE(prompt: string): Promise<CallResult> {
  const apiKey = readKey('OPENAI_API_KEY')
  if (!apiKey) return { bytes: null }

  try {
    const resp = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
        size: '1792x1024', // ratio ~16:9
        quality: 'standard',
        n: 1,
        response_format: 'b64_json',
      }),
    })
    if (!resp.ok) {
      const t = await resp.text().catch(() => '')
      console.error(`[generateImage] OpenAI HTTP ${resp.status}: ${t.slice(0, 200)}`)
      return {
        bytes: null,
        userError:
          resp.status === 401
            ? 'OPENAI_API_KEY inválida'
            : `OpenAI HTTP ${resp.status}`,
      }
    }
    const json = (await resp.json()) as {
      data?: Array<{ b64_json?: string }>
    }
    const b64 = json.data?.[0]?.b64_json
    if (!b64) return { bytes: null }
    return { bytes: { base64: b64, mime: 'image/png' } }
  } catch (e) {
    console.error('[generateImage] OpenAI excepción:', e instanceof Error ? e.message : e)
    return { bytes: null }
  }
}

/**
 * Orquestador: prueba OpenRouter (Gemini) → OpenAI DALL-E en cascada.
 * Devuelve el primer éxito. Si todos fallan, devuelve el mejor mensaje de
 * error disponible para mostrar al usuario.
 */
async function callImageProvider(prompt: string): Promise<CallResult> {
  const r1 = await callGeminiImage(prompt)
  if (r1.bytes) return r1

  // Replicate fue eliminado del stack (2026-04-28). El proyecto usa
  // OpenRouter como proveedor único; OpenAI DALL-E se mantiene como
  // fallback opcional si el usuario configura OPENAI_API_KEY.
  const hasOpenAI = !!readKey('OPENAI_API_KEY')
  if (hasOpenAI) {
    const r3 = await callOpenAIDallE(prompt)
    if (r3.bytes) return r3
    if (r3.userError) return r3
  }

  return r1 // mantenemos el mensaje de OpenRouter como principal
}

function parseDataUrl(url: string): ImageBytes | null {
  const m = url.match(/^data:(image\/[^;]+);base64,(.+)$/)
  if (!m) return null
  return { mime: m[1], base64: m[2] }
}

// ─── Upload a Supabase Storage ──────────────────────────────────────────────

async function uploadToStorage(
  deckId: string,
  slideId: string,
  bytes: ImageBytes
): Promise<string | null> {
  const supabase = await createClient()
  const ext = bytes.mime === 'image/jpeg' ? 'jpg' : bytes.mime === 'image/webp' ? 'webp' : 'png'
  const objectPath = `slides/${deckId}/${slideId}.${ext}`

  const buffer = Buffer.from(bytes.base64, 'base64')

  const { error: upErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: bytes.mime,
      upsert: true,
      cacheControl: '3600',
    })
  if (upErr) {
    console.error('[generateImage] Storage upload error:', upErr.message)
    return null
  }

  const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath)
  // Cache-bust para que el navegador no sirva la versión anterior tras regenerar
  return `${pub.publicUrl}?v=${Date.now()}`
}

// ─── API pública ────────────────────────────────────────────────────────────

export interface GenerateImageResult {
  url: string | null
  /** Mensaje legible para mostrar al usuario si falla. */
  error?: string
}

/**
 * Genera una imagen para un slide y la sube a Storage.
 *
 * Cascada de proveedores: OpenRouter (Gemini) → OpenAI (DALL-E 3, opcional).
 * Solo se intenta el siguiente si el anterior falla con error de
 * configuración. NUNCA lanza — diseñado para correr en Promise.all sin
 * tirar abajo todo el batch.
 */
export async function generateSlideImage(
  input: SlideImageInput
): Promise<GenerateImageResult> {
  const t0 = Date.now()
  try {
    const prompt = buildImagePrompt(input)
    console.log(`[generateImage] ▶ slide ${input.slideId} (${input.function_label})`)
    const result = await callImageProvider(prompt)
    if (!result.bytes) {
      console.error(
        `[generateImage] ✗ No bytes para slide ${input.slideId}${
          result.userError ? ' · ' + result.userError : ''
        }`
      )
      return { url: null, error: result.userError ?? 'No se pudo generar la imagen' }
    }
    const url = await uploadToStorage(input.deckId, input.slideId, result.bytes)
    if (!url) {
      console.error(`[generateImage] ✗ Upload fallido para slide ${input.slideId}`)
      return { url: null, error: 'No se pudo subir la imagen al storage' }
    }
    console.log(
      `[generateImage] ✓ slide ${input.slideId} en ${Math.round((Date.now() - t0) / 1000)}s · ${url}`
    )
    return { url }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'error inesperado'
    console.error('[generateImage] excepción:', msg)
    return { url: null, error: msg }
  }
}

/**
 * Regenera la imagen de un slide existente y actualiza `slides.image_url`.
 * Se llama desde el panel lateral con el botón "Regenerar imagen".
 */
export async function regenerateSlideImage(
  slideId: string
): Promise<{ success: boolean; image_url?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: slide, error: sErr } = await supabase
      .from('slides')
      .select('id, deck_id, function_label, audience_text, phase, slide_decks!inner(launch_id)')
      .eq('id', slideId)
      .maybeSingle()
    if (sErr) throw sErr
    if (!slide) return { success: false, error: 'Slide no encontrado' }

    // Tema del launch
    const deckRel = slide.slide_decks as { launch_id: string } | { launch_id: string }[]
    const launchId = Array.isArray(deckRel) ? deckRel[0]?.launch_id : deckRel?.launch_id
    const { data: launch } = await supabase
      .from('launches')
      .select('event_name, event_promise, event_transformation, name')
      .eq('id', launchId)
      .maybeSingle()
    const launchTheme = [launch?.event_name, launch?.event_promise, launch?.event_transformation]
      .filter(Boolean)
      .join(' · ') || 'business launch event'

    const result = await generateSlideImage({
      slideId: slide.id as string,
      deckId: slide.deck_id as string,
      function_label: slide.function_label as string,
      audience_text: (slide.audience_text as string) ?? '',
      phase: slide.phase as SlidePhase,
      launchTheme,
    })
    if (!result.url) {
      return { success: false, error: result.error ?? 'No se pudo generar la imagen' }
    }

    // Al regenerar, reseteamos el encuadre — la imagen nueva no tiene
    // por qué heredar el zoom/pan que tenía la anterior.
    const { error: uErr } = await supabase
      .from('slides')
      .update({
        image_url: result.url,
        image_scale: 1,
        image_position_x: 0,
        image_position_y: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', slideId)
    if (uErr) throw uErr

    return { success: true, image_url: result.url }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
