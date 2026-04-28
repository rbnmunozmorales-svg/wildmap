---
name: Fase 2 — IA Oferta y Avatar (CERRADA)
description: Generación con IA funcionando al 100% — 8/8 Oferta + 2/2 Avatar con metodología del curso 11.10K
type: project
---

# Fase 2 — IA Oferta y Avatar ✅

**Cerrada:** 2026-04-24
**Estado:** 100% funcional verificado por el usuario.

## Stack final

- `ai` v6.0.168 (Vercel AI SDK)
- `@ai-sdk/anthropic` v3.0.71 (Anthropic directo, no OpenRouter)
- `pdf-parse` v2 (API `PDFParse` class, extracción con caché en memoria)
- Modelos: `claude-sonnet-4-5` (default) + `claude-haiku-4-5` (Haiku para nombre_evento y cta)
- Prompt caching oficial de Anthropic — descuento 90% en PDFs cacheados (TTL 5 min)

## Arquitectura

```
aiClient.ts              ← provider lazy con fallback a .env.local
  ↓ pickModel('sonnet' | 'haiku')
callWithMetodologia.ts   ← wrapper central con caching activo
  ↓ generateTextWithMetodologia + generateObjectWithMetodologia
11 prompts               ← cada uno declara PDFs + systemRole + userPrompt
```

## Prompts implementados (todos v2.0, refactorizados al wrapper)

### Oferta (src/features/oferta/prompts/)
1. `headline.ts` — PUV según M3 PUV + Auditoría Oferta
2. `problema.ts` — voz del creador 80-150 palabras
3. `solucion.ts` — 3 fases numeradas según M3 Método
4. `incluye.ts` — generateObject, 4-7 items tipados
5. `escasezUrgenciaGarantia.ts` — 3 micro-bloques
6. `nombreEvento.ts` — Haiku, principal + 2-3 alternativas
7. `cta.ts` — Haiku, botón + microcopy
8. `validacion.ts` — veredicto SOLIDA/MEJORABLE/DEBIL + puntos

### Avatar (src/features/avatar/prompts/)
1. `clienteIdeal.ts` — ficha concreta con nombre, dolores, objeciones, palabras literales
2. `tuAutoridad.ts` — posicionamiento, historia de origen, pruebas

### Onboarding Soñador
1. `propuestasNegocio.ts` — 3 propuestas de micronicho

## Bugs resueltos durante Fase 2

1. **next/font/google colgaba** con SWC macOS bloqueado → cambié a `<link>` directo
2. **.env.local URL con `/rest/v1/`** → `getSupabaseUrl()` normaliza con `new URL().origin`
3. **pdf-parse v2 API distinta** a v1 → reescritura con `new PDFParse({data}).getText()`
4. **pdf-parse bundling** → `serverExternalPackages: ['pdf-parse']` en next.config.ts
5. **PDFs en subcarpeta** `docs/Metodologia/PDF METODOLOGIA/` → path corregido
6. **Claude Code inyecta `ANTHROPIC_API_KEY=""` vacío al shell** → aiClient lee `.env.local` directamente como fallback
7. **Claude Code inyecta `ANTHROPIC_BASE_URL=https://api.anthropic.com`** (sin `/v1`) → baseURL forzada a `https://api.anthropic.com/v1` en createAnthropic()
8. **Schemas con `.min()/.max()/.length()` en arrays** → Anthropic rechaza; quitadas, intent en `describe()`

## Design system alineado con mockup

Cambios mayores durante Fase 2:
- Paleta `garnet` (#8B1A2B) con 7 tonos reemplazó `granate` (#7A1F2B)
- Fuentes: **Lato** (400/700/900) para todo, con Lato Bold en títulos (preferencia del usuario sobre Playfair del mockup)
- Logo PNG oficial en `public/images/logo-wildslaunch.png`
- Componentes compartidos: `Sidebar`, `Topbar`, `AppShell`, `Tabs`, `Logo`, `AIFloatingButton`, `PhasePlaceholder`
- Dashboard con métricas, checklist, actividad, mini chart, timeline fases
- Mi Lanzamiento Oferta con patrón `.offer-block` del mockup (8 bloques en una card)
- Avatar con Cliente Ideal (grid 2×3 con colores semánticos por dolor/miedo/sueño) y Tu Autoridad
- 8 placeholders por fase para secciones no implementadas (Slides, Landing, CRM, Email, WhatsApp, Ventas, Calendario, Config)

## Auto-generación tras onboarding

- Tras submit de Ikigai/Lanzador → redirige a `/onboarding/generando/[launchId]`
- Página con animación secuencial de 10 steps (checkmarks progresivos)
- `generateLaunchAssets` corre en paralelo
- Al terminar, redirige automáticamente a `/mi-lanzamiento/oferta`
- Nuevos usuarios nunca tocan "Regenerar" — aterrizan con todo listo

## Economía al escalar

Con prompt caching activo y plan €97/€147/€297:
- Coste marginal por generación completa: ~€0.30 (cache hit) / €1.50 (cache miss)
- Margen bruto esperado a 200 usuarios con mix 60/40 Standard/Pro: **~87%**
- Cache se comparte entre usuarios → mejora con escala

## Archivos clave (para futura Fase 3)

- `src/features/ai/services/aiClient.ts` — provider
- `src/features/ai/services/callWithMetodologia.ts` — wrapper con cache
- `src/features/ai/services/readMetodologia.ts` — lector PDFs
- `src/features/launch/services/generateLaunchAssets.ts` — orquestador
- `src/shared/components/layout/AppShell.tsx` — shell con sidebar + topbar + AI button

## Pendiente menor

- Borrar `/api/debug/env` (aún útil para diagnóstico, borrar en próxima fase)
- Pulir la estética visual (el usuario dijo "mejoraremos la estética más adelante")

## Próximo: Fase 3 — Landing de captación publicable (MVP comercial)

Al completar Fase 3 el producto ya vale dinero:
- Feature `landing` con prompt `captacion.ts` (11 secciones)
- Builder editor lado a lado
- Ruta pública `src/app/(public)/[slug]/page.tsx`
- Wildcard DNS `*.wildslaunch.es`
- Feature `leads` + formulario captura
- Tabla Supabase `leads` con RLS
- Email de bienvenida vía Resend (skill `add-emails`)
- Dashboard `/crm/leads` con 4 métricas + tabla
- Conexión de dominio propio con verificación DNS
