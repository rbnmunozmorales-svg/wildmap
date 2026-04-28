# Fase 4 — Email Marketing (23 emails / 4 fases)

**Estado**: código completo, integración Resend funcional, pendiente smoke-test E2E real.

## Arquitectura

`src/features/email/`:
- `types/index.ts` — Zod: EmailFlow, EmailNode, FlowMetrics, EmailPhase, NodeType, EMAIL_VARIABLES
- `services/`
  - `emailFlow.ts` — CRUD: list/get/toggle/insert/update/move/duplicate/delete + métricas + counts
  - `emailSender.ts` — Resend REST API (sin SDK) + render de variables `{{...}}`
  - `scheduler.ts` — `recompileFlowSchedule(flow)` aplica `event_date + day_offset/hour/minute` a cada send. `fetchDueNodes()` para el cron.
- `prompts/`
  - `flujoCompleto.ts` — `generarFlujoCompleto()`: llama a Anthropic Sonnet con `generateObject` + Zod schema `length(23)`. Inserta wait+send pares en sus 4 flows. Recompila schedule.
  - `asuntos.ts` — `generarVariantesAsunto()`: 3 variantes con patrón.
  - `cuerpo.ts` — `generarCuerpoEmail()` + `mejorarParrafo()`.
- `components/`
  - `FlowList.tsx` — 4 tarjetas con toggle + botón "✦ Generar flujo completo con IA"
  - `FlowEditor.tsx` — canvas vertical con conectores entre nodos
  - `TriggerNode.tsx` / `WaitNode.tsx` / `SendNode.tsx` / `InsertButton.tsx`
  - `EmailEditor.tsx` — drawer 2-columnas: editor (subject/preview/textarea HTML + toolbar formato + IA) + panel acordeones (config/adjuntos/variables)

## Rutas

- `/email` → `FlowList` con KPIs + CTA generar
- `/email/[flujoId]` → `FlowEditor` con canvas
- `/api/email/webhook` → eventos Resend (delivered/opened/clicked/bounced)
- `/api/cron/email-sender` → tirado por Vercel Cron cada 5 min (`vercel.json`)

## Base de datos

`supabase/migrations/20260427000000_email_marketing.sql`:
- `email_flows` (4 por launch, status active|paused, UNIQUE launch_id+phase)
- `email_nodes` (trigger/wait/send, position, day_offset+hour+minute, subject+preview+body_html, scheduled_at, status pending|queued|sent|failed)
- `email_metrics` (1 por node+lead, sent/delivered/opened/clicked/bounced)
- RLS: solo owner del launch
- RPC `ensure_default_email_flows_for_launch` crea los 4 flows
- RPC `record_email_event` (SECURITY DEFINER) — usado por el webhook anon

## Plan de los 23 emails (timing)

Pre-event: D-3 10:00, D-1 10:00 (2)
Event: D0 08/20, D1 08/18/21, D2 08/15/18/21 (9)
Cart open: D3..D7 con 6 emails (anclaje precio, prueba social, garantía, escasez)
Close: D8 10/18/21, D9 00/09, D10 10:00 (6)

Definido en `prompts/flujoCompleto.ts` const `PLAN`.

## Variables de personalización (Resend render)

`{{nombre_lead}}`, `{{nombre_evento}}`, `{{fecha_evento}}`, `{{hora_evento}}`, `{{precio}}`, `{{plazas_disponibles}}`, `{{enlace_inscripcion}}`, `{{enlace_checkout}}`, `{{enlace_grabacion}}`, `{{nombre_regalo}}`.

## Configuración pendiente para producción

- Verificar dominio en Resend (`hola@wildslaunch.es`)
- Configurar webhook Resend → `https://wildslaunch.es/api/email/webhook`
- Definir `CRON_SECRET` en Vercel + headers para `x-cron-secret`
- `RESEND_FROM_NAME` y `RESEND_FROM_EMAIL` en `.env.local`
