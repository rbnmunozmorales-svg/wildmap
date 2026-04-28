---
name: Auto-generación total al terminar onboarding
description: Regla inviolable — el usuario nunca debe pulsar "Generar con IA" en primera experiencia
type: feedback
---

# Regla: auto-generación total tras onboarding

**Todo lo que la IA pueda generar debe estar generado antes de que el usuario vea la pantalla por primera vez.** Los botones "Generar con IA" o "Regenerar" existen ÚNICAMENTE como herramienta de iteración, nunca como requisito para que aparezca contenido.

## Why
El valor diferencial de WildsLaunch es el "momento wow" al acabar el onboarding: el usuario ve su lanzamiento COMPLETO redactado según la metodología del curso 11.10K — sin tocar ningún botón. Si tiene que pulsar "Generar" en cada sección, la promesa se rompe y el producto se siente como un wizard genérico con IA por encima.

Además, muchos usuarios (sobre todo el perfil Soñador) no van a pulsar esos botones por intimidación o porque no saben que son necesarios. Resultado: abandonan con pantallas vacías.

## How to apply

**Toda feature nueva que produzca contenido con IA debe:**

1. Añadir su generador al orquestador `src/features/launch/services/generateLaunchAssets.ts` (la función `generateLaunchAssets`). Esta es la función que corre tras el onboarding en `/onboarding/generando/[launchId]`.
2. Añadir su step a la lista `STEPS` de `src/features/onboarding/components/GenerandoClient.tsx` para que aparezca en la animación de progreso.
3. En la página de la feature, el botón "Regenerar con IA" puede seguir existiendo — pero solo para regenerar contenido que YA se generó la primera vez. Nunca como camino primario para crear contenido inicial.
4. Si una feature nace en Fase 4/5/6 y ya hay usuarios con launches creados antes, implementar un mecanismo de "backfill": detectar launches sin el nuevo contenido y ofrecer generarlo, pero para usuarios NUEVOS debe estar en el pipeline inicial.

## Features a las que aplica

Todas las que tengan prompts de IA. A fecha de 2026-04-24:
- ✅ Oferta (8 bloques) — en orquestador
- ✅ Avatar (Cliente Ideal + Tu Autoridad) — en orquestador
- ✅ Landing captación (11 secciones) — en orquestador (Fase 3)
- ⏳ Email Marketing (23 emails) — pendiente Fase 4, debe añadirse al orquestador
- ⏳ WhatsApp secuencia (28-35 msgs) — pendiente Fase 5, debe añadirse al orquestador
- ⏳ Encuestas (3 encuestas) — pendiente Fase 5, debe añadirse al orquestador
- ⏳ Slides del evento — pendiente Fase 6, debe añadirse al orquestador
- ⏳ Sales Page — pendiente Fase 6, debe añadirse al orquestador

## Contador esperado de steps por fase del proyecto

- **Fase 2 cerrada:** 10 steps (8 oferta + 2 avatar)
- **Fase 3 en curso:** 11 steps (+ landing)
- **Fase 4:** ~14 steps (+ 23 emails como 1 step batch + asuntos batch + flujo)
- **Fase 5:** ~17 steps (+ WA secuencia + encuestas)
- **Fase 6:** ~20 steps (+ slides + sales page)

## Impacto económico

Con prompt caching de Anthropic activo:
- Primera generación completa de un usuario nuevo: ~1 llamada por step, con cache miss inicial y cache hit para las siguientes 5 min → ~$0.50-1.50 total
- Regeneraciones posteriores: ~$0.03-0.15 cada una (mayoría cache hit)

La auto-generación total es compatible con la economía proyectada (~€10/usuario/mes de COGS).

## Recordatorio cruzado

Esta regla se refleja también en `BUSINESS_LOGIC.md` sección 5 pilares — pilar #2 "prompts metodológicos, no genéricos" implica que el usuario recibe la metodología aplicada directamente, sin tener que invocarla.
