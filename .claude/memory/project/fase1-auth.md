---
name: Fase 1 — Auth + Onboarding
description: Estado de la Fase 1 (auth + tablas de dominio + onboarding Soñador/Lanzador)
type: project
---

# Fase 1 — Auth + Tablas de dominio + Onboarding

**Última actualización:** 2026-04-24
**Estado:** Código terminado y build pasa. Migración de tablas de dominio pendiente de aplicar.

## Hecho

### Auth
- Proxy Next.js 16 (`proxy.ts`) protegiendo 10 rutas del brief
- Server actions en `src/actions/auth.ts`
- `useAuth()` hook con user + profile
- 6 páginas auth: `/login`, `/signup`, `/check-email`, `/forgot-password`, `/update-password`, `/callback`
- Componentes en `src/features/auth/components/` (granate + español)
- Migración `20260424000000_profiles.sql` ya **aplicada** por el usuario

### Tablas de dominio
- Migración `20260424010000_domain_tables.sql` **pendiente de aplicar** en el Dashboard SQL Editor
- 5 tablas nuevas: `launches`, `brand_identity`, `ofertas`, `avatars`, `onboarding_answers`
- 2 columnas nuevas en `profiles`: `profile_type`, `onboarded_at`
- Enum `launch_status` (DRAFT/CALENTAMIENTO/EVENTO/CARRITO/CERRADO)
- Trigger `set_updated_at` compartido
- RLS en todas las tablas (cascada al `owner_id` de `launches`)

### Feature launch
- `src/features/launch/types/index.ts`
- `src/features/launch/services/launchService.ts` — `getActiveLaunchServer()` + `createDraftLaunch()`
- `src/features/launch/hooks/useActiveLaunch.ts`

### Feature onboarding
- `src/features/onboarding/types/index.ts` — schemas Zod (`ikigaiSchema`, `lanzadorSchema`) + catálogos (`ikigaiQuestions`, `tiposProducto`, `tonos`)
- `src/features/onboarding/services/onboardingService.ts` — server actions `setProfileType`, `submitIkigai`, `submitLanzador`
- Componentes:
  - `ProfileSelector` — selector 🌱/🚀 con framer-motion
  - `IkigaiForm` — 8 preguntas progresivas con animaciones + barra de progreso + atajo ⌘+Enter
  - `LanzadorForm` — 5 bloques stepped con selectores visuales

### Pages
- `/onboarding` — selector (redirige a /dashboard si ya onboarded)
- `/onboarding/sonador` — Ikigai
- `/onboarding/lanzador` — 5 bloques
- `(main)/onboarding/layout.tsx` — header simple sin sidebar
- `/dashboard` — gate: redirige a `/onboarding` si `onboarded_at` es null; muestra launch activo con status, perfil, precio, carrito, fecha

### Deps instaladas en esta fase
- `zod` (validación en server actions + types)
- `framer-motion` (animaciones progresivas en Ikigai y selectores)

## Identidad visual aplicada

- Paleta `granate` 50-900 con DEFAULT `#7A1F2B`
- Fuentes Roboto (display) + Lato (body) via `next/font`
- Layout raíz en español

## Pendiente inmediato

1. **Aplicar `20260424010000_domain_tables.sql`** en https://supabase.com/dashboard/project/uftqmkagonmzuspspqxg/sql/new
2. Probar flujo end-to-end con Playwright tras aplicar la migración

## Próximo (Fase 2)

- Configurar `OPENROUTER_API_KEY` en `.env.local`
- Instalar `ai`, `@openrouter/ai-sdk-provider`, `pdf-parse`
- Crear `src/features/ai/services/openrouter.ts` + `readMetodologia.ts`
- Implementar 8 prompts de Oferta + 2 de Avatar + propuestas de negocio para Soñador
- Al completar onboarding, generar en paralelo los 10 bloques (`Promise.all`)
- Pages `/mi-lanzamiento/oferta` y `/mi-lanzamiento/avatar`

## Issues detectados / decisiones

- `next lint` roto (Next 16 + ESLint 9 sin flat config) — pre-existente, no bloqueante
- Turbopack native bindings bloqueados por firma macOS — usar `--webpack` (ya configurado en `npm run dev`)
- Pedir al usuario aplicar migraciones en Dashboard SQL Editor (no hay CLI linkeada ni RPC `exec_sql`)
- Identidad visual aplicada desde el inicio en auth + onboarding para evitar retrabajo (estaba locked en BUSINESS_LOGIC.md)
