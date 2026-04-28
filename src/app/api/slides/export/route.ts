import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { buildPPTXBuffer } from '@/features/slides/services/exportPPTX'
import { buildPDFBuffer } from '@/features/slides/services/exportPDF'
import type { Slide, SlideDeck } from '@/features/slides/types'

// Importante: pptxgenjs y jspdf usan APIs de Node — runtime explícito.
export const runtime = 'nodejs'

const bodySchema = z.object({
  deckId: z.string().uuid(),
  format: z.enum(['pptx', 'pdf']),
})

/**
 * POST /api/slides/export
 *
 * Body: { deckId, format }
 *
 * Genera el archivo en el servidor con pptxgenjs/jsPDF (módulos Node) y lo
 * devuelve como binary con `Content-Disposition: attachment`. RLS valida
 * que el usuario es owner del lanzamiento dueño del deck.
 */
export async function POST(req: Request) {
  try {
    const json = await req.json()
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid body' },
        { status: 400 }
      )
    }
    const { deckId, format } = parsed.data

    const supabase = await createClient()

    // Cargar deck (RLS bloquea si el user no es owner del launch)
    const { data: deck, error: deckErr } = await supabase
      .from('slide_decks')
      .select('*, launches!inner(event_name, name)')
      .eq('id', deckId)
      .maybeSingle()
    if (deckErr) throw deckErr
    if (!deck) {
      return NextResponse.json({ ok: false, error: 'Deck no encontrado' }, { status: 404 })
    }

    const launchRel = deck.launches as { event_name: string | null; name: string } | { event_name: string | null; name: string }[] | null
    const launch = Array.isArray(launchRel) ? launchRel[0] : launchRel
    // Usa el nombre del lanzamiento (`name`) como título canónico del deck
    // — coincide con el sidebar y con el título mostrado en /slides.
    const eventName = launch?.name ?? launch?.event_name ?? 'presentacion'

    // Slides ordenados
    const { data: slides, error: slidesErr } = await supabase
      .from('slides')
      .select('*')
      .eq('deck_id', deckId)
      .order('position', { ascending: true })
    if (slidesErr) throw slidesErr
    if (!slides || slides.length === 0) {
      return NextResponse.json({ ok: false, error: 'Deck sin slides' }, { status: 400 })
    }

    const data = {
      deck: deck as unknown as SlideDeck,
      slides: slides as Slide[],
    }

    // Generar buffer según formato
    if (format === 'pptx') {
      const { buffer, filename } = await buildPPTXBuffer(data, eventName)
      // Convertir Buffer → Uint8Array (lo que la Web Response acepta)
      const bytes = new Uint8Array(buffer)
      return new Response(bytes, {
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-store',
        },
      })
    }

    // PDF
    const { buffer, filename } = await buildPDFBuffer(data, eventName)
    const bytes = new Uint8Array(buffer)
    return new Response(bytes, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : 'Error generando export' },
      { status: 500 }
    )
  }
}
