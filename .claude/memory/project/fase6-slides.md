# Fase 6 — Slides del Evento (~42 slides estructura "El Método")

**Estado**: código completo, generación IA + exports PPTX/PDF funcionales.

## Arquitectura

`src/features/slides/`:
- `types/index.ts` — Zod: SlideDeck, Slide, SlidePhase, SlideTemplate (6),
  ImageMode (3), DeckStatus, TEMPLATES con preview tokens, PHASE_BADGE.
- `prompts/` — guidelines por fase + `structure.ts` con `DECK_PLAN`
  (42 slides numerados con función + brief), guionPresentador.
- `services/`
  - `generateDeck.ts` — llamada única `generateObject(Sonnet)` con plan +
    contexto del launch (oferta + avatar). Persiste 42 slides en lotes.
    Idempotente: borra slides previos del deck antes de insertar.
  - `deckCRUD.ts` — getDeckForActiveLaunch, updateSlide (auto-save on blur),
    deleteDeckForActiveLaunch.
  - `exportPPTX.ts` — pptxgenjs LAYOUT_WIDE · master con barra acento ·
    layout adaptado (título grande si ≤2 líneas, título+cuerpo si más) ·
    `addNotes(script + direction + duration)` para que PowerPoint muestre
    las notas del presentador.
  - `exportPDF.ts` — jsPDF apaisado A4 · header con número/función/fase ·
    cuerpo · footer con guión + indicaciones en granate.
- `components/`
  - `SlideCreationFlow.tsx` — wizard 3 pasos (Plantilla → Imágenes → Generando)
    con stepper visual y rotación de mensajes de progreso.
  - `TemplateSelector.tsx` — 6 plantillas con MINIATURAS REALES (cada una
    es un mini-slide con su estilo aplicado). Acento dinámico = brand.
  - `ImageSelector.tsx` — 3 opciones (IA · upload · sin imágenes).
  - `SlideCard.tsx` — miniatura con número (sup-izq), función narrativa
    (sup-dcha), título extraído del HTML, badge de fase abajo.
  - `SlideGrid.tsx` — grid 4-col agrupado por fase, panel lateral abierto
    al click, barra inferior fija (`left-[228px]` + Regenerar / PDF / PPTX).
  - `ScriptPanel.tsx` — panel 380px con audience_text (textarea HTML),
    script_text, duration, direction_notes (granate), botón ✦ Refinar IA.

## Rutas

- `/slides` — server component → si no hay deck redirige a `/slides/new`,
  si hay deck → `<SlideGrid>`
- `/slides/new` — server component → `<SlideCreationFlow>`. Si ya hay deck
  ready, redirige a `/slides` (no se abre wizard sobre deck existente —
  hay que pulsar "Regenerar" desde la grid)

## Base de datos

`supabase/migrations/20260428000000_slides.sql`:
- `slide_decks` (1 por launch · template (6) · image_mode (3) · status
  generating|ready|error · UNIQUE launch_id)
- `slides` (UNIQUE deck_id+position · phase 4 valores · function_label ·
  audience_text + script_text + duration_estimate + direction_notes +
  image_url)
- RLS por owner del launch.

## Plan canónico de 42 slides

`prompts/structure.ts` const `DECK_PLAN`:
- Despegue (10): bienvenida → interacción → avatar → problema/promesa →
  oportunidad → reglas → 3 historia personal → puente
- Vuelo (12): 3 claves × 4 (Intro · Teoría · Historia · Ejercicio con
  ancla precio sutil → media → alta)
- Aterrizaje (14): historia transición → pedir permiso → nombre programa
  → diferencia → recordatorio avatar → entregables → bonus 1 → bonus 2
  → precio → bonus acción rápida → garantía → repaso → CTA → resolución dudas
- Cierre (6): CTA · testimonio 1 · CTA · testimonio 2 · CTA · cierre poder

## Plantillas (6)

minimalist_light · dark_accent · corporate · modern_geometric ·
warm_textured · bold_impact. Cada una con tema { background, title,
body, accent }. El `accent` se sustituye por `brand_identity.colors.primary`
en runtime (en miniaturas y en el export).

## Export PPTX (notas del presentador)

`pptxgenjs` con `LAYOUT_WIDE` (16:9 a 13.33"×7.5"). Cada slide:
- master con fondo y barra acento
- header: `nº. FUNCIÓN` en color acento
- contenido (título grande si ≤2 líneas, título+cuerpo si más)
- imagen opcional (image_url)
- **`addNotes(script + direction + duration)`** ← campo Notes nativo de PowerPoint
- nombre archivo: `<EventName>_presentacion.pptx`

## Pendiente para producción

- Image generation real (modo `ai` en wizard) — actualmente solo guarda
  el `image_mode` pero no genera imágenes; integrar con skill
  `image-generation` (OpenRouter+Gemini).
- Upload de imágenes manual a Supabase Storage cuando `image_mode='manual'`.
- Editor inline del audience_text con TipTap (igual que email) — actualmente
  textarea con HTML editable.
- Plantillas visuales más sofisticadas en el export PPTX (header de color,
  shapes, etc.).

## Verificación

- Migración aplicada vía Management API.
- `tsc --noEmit` limpio.
- `pptxgenjs@4.0.1` y `jspdf@4.2.1` instalados.
