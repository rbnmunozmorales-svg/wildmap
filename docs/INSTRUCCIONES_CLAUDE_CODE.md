# WildsLaunch — Instrucciones para Claude Code (V4 Agent-First)

**Versión:** 2.0 (adaptada a SaaS Factory V4)
**Fecha:** Abril 2026
**Stack base:** SaaS Factory V4 Agent-First (ya instalado)
**Filosofía:** Agent-First. El usuario habla, Claude construye. Usar skills antes que codear desde cero.

---

## 0. Qué es este documento

Este documento es el **brief de producto** que Claude Code debe leer **después** de `CLAUDE.md` (que ya contiene la filosofía V4 de la Factory). Aquí se describe **qué se va a construir** (WildsLaunch) usando la Factory como base, no cómo funciona la Factory en sí.

**Orden de lectura obligatorio al arrancar una sesión:**

1. `CLAUDE.md` en la raíz — filosofía V4, skills disponibles, golden path
2. Este archivo (`docs/INSTRUCCIONES_CLAUDE_CODE.md`) — qué es WildsLaunch y cómo construirlo
3. `docs/DOCUMENTO CONJUNTO odf.pdf` — especificación funcional detallada de cada pantalla
4. `.claude/memory/MEMORY.md` — memoria persistente del proyecto WildsLaunch
5. PDFs de `docs/Metodologia/` cuando se necesiten para construir prompts concretos

---

## 1. Qué es WildsLaunch

**Definición en una línea:** Plataforma SaaS para el mercado hispanohablante que permite a infoproductores construir, estructurar y lanzar productos digitales con IA guiada por la metodología del curso 11.10K de Emprendimiento Salvaje.

**Los dos avatares:**
- 🌱 **Soñador** — quiere dedicarse al mundo digital pero no sabe qué producto crear. Necesita descubrir nicho, validar idea y que la plataforma construya por él.
- 🚀 **Lanzador** — ya vende productos digitales. Quiere automatizar lanzamientos y centralizar herramientas.

**Los 5 pilares diferenciales (nunca olvidar):**

1. **Unificación total en español** — ActiveCampaign + ClickFunnels + Kajabi + Canva + copywriter humano, todo junto y guiado por IA.
2. **Prompts metodológicos, no genéricos** — la IA habla con el método del curso 11.10K. Sin los PDFs de `docs/Metodologia/`, el producto es un ChatGPT bonito. Con ellos, es una plataforma metodológica única.
3. **WhatsApp vía QR sin Meta** — diferencial competitivo vs GoHighLevel/Polaris. Conexión en 60 segundos sin verificar empresa ni aprobar plantillas.
4. **Edición en contexto** — cada dato se edita donde vive. No hay pantalla de "Configuración" con 50 campos.
5. **Predicción del pico de ventas en el cierre** — el dashboard anticipa el pico del último día (40-60% de las ventas) basándose en la metodología.

Toda decisión técnica debe reforzar al menos uno de estos 5 pilares. Si la debilita, replantéala.

---

## 2. Stack técnico confirmado

Heredado de SaaS Factory V4, con adiciones específicas para WildsLaunch. **No mezclar stacks** ni proponer alternativas sin aprobación explícita de Anha.

| Capa | Tecnología | Dónde vive |
|------|------------|------------|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | `src/app/` |
| Estilos | Tailwind CSS 3.4 | `tailwind.config.ts` + clases inline |
| Componentes | shadcn/ui | `src/shared/components/ui/` |
| Base de datos | **Supabase** (Auth + DB + RLS + Storage) | Migrations vía skill `supabase` |
| Estado | Zustand | `src/features/[feature]/store/` |
| Validación | Zod | Co-localizado con tipos en `src/features/[feature]/types/` |
| IA | **Vercel AI SDK v5 + OpenRouter** (modelo: `anthropic/claude-sonnet-4.5`) | `src/features/ai/` y prompts en cada feature |
| Pagos | **Polar (Merchant of Record)** — skill `add-payments` | `src/features/payments/` |
| Emails | **Resend + React Email** — skill `add-emails` | `src/features/emails/` |
| WhatsApp | **Evolution API self-hosted** vía Baileys (NO Meta oficial) | Droplet separado + `src/features/whatsapp/` |
| Calendly | OAuth para embebido en Sales Page | `src/features/calendly/` |
| Storage | Supabase Storage (logos, imágenes, vídeos de usuario) | Bucket `wildslaunch-assets` |
| Testing | Playwright CLI | `tests/` |
| Deploy | Vercel (app principal) + DigitalOcean (Evolution API) | — |

**Identidad visual WildsLaunch:**
- Color primario: granate oscuro `#7A1F2B`
- Fondos: blanco y grises muy claros (`#FAFAFA`, `#F5F5F5`)
- Tipografías: **Roboto** para negritas (títulos, métricas, botones) + **Lato** para el resto
- Logo: en `public/images/logo-wildslaunch.png`

---

## 3. Arquitectura feature-first de WildsLaunch

Respetamos la estructura V4. Cada área del producto es una **feature** en `src/features/`:

```
src/
├── app/
│   ├── (auth)/                     ← login, register (del skill add-login)
│   ├── (main)/                     ← rutas autenticadas
│   │   ├── onboarding/
│   │   │   ├── sonador/            ← cuestionario Ikigai 8 preguntas
│   │   │   └── lanzador/           ← cuestionario directo 5 bloques
│   │   ├── dashboard/
│   │   ├── mi-lanzamiento/
│   │   │   ├── oferta/             ← 8 bloques generados por IA
│   │   │   └── avatar/             ← Cliente Ideal + Tu Autoridad
│   │   ├── slides/
│   │   ├── landing/
│   │   │   ├── captacion/
│   │   │   └── venta/
│   │   ├── crm/
│   │   │   ├── leads/
│   │   │   └── pipeline/
│   │   ├── email/
│   │   ├── whatsapp/
│   │   │   ├── conversaciones/
│   │   │   └── secuencia/
│   │   ├── ventas/
│   │   ├── calendario/
│   │   └── cuenta/
│   ├── (public)/
│   │   └── [slug]/                 ← landings publicadas por usuarios
│   └── layout.tsx
│
├── features/
│   ├── onboarding/
│   │   ├── components/             ← IkigaiForm, LanzadorForm, ProfileSelector
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   ├── store/
│   │   └── prompts/                ← propuestasNegocio.ts
│   │
│   ├── launch/                     ← el concepto central
│   │   ├── components/
│   │   ├── hooks/                  ← useActiveLaunch, useLaunches
│   │   ├── services/
│   │   ├── types/
│   │   └── store/
│   │
│   ├── oferta/
│   │   ├── components/             ← HeadlineBlock, IncluyeBlock, etc.
│   │   ├── services/
│   │   ├── types/
│   │   └── prompts/
│   │       ├── headline.ts
│   │       ├── descripcionProblema.ts
│   │       ├── solucion.ts
│   │       ├── incluye.ts
│   │       ├── escasezUrgenciaGarantia.ts
│   │       ├── nombreEvento.ts
│   │       └── cta.ts
│   │
│   ├── avatar/
│   │   ├── components/
│   │   ├── services/
│   │   ├── types/
│   │   └── prompts/
│   │       ├── clienteIdeal.ts
│   │       └── tuAutoridad.ts
│   │
│   ├── slides/
│   │   ├── components/             ← SlideGrid, SlideEditor, GammaFlow
│   │   ├── services/               ← generateSlideDeck, exportPPTX, exportPDF
│   │   ├── types/
│   │   └── prompts/
│   │       ├── despegue.ts
│   │       ├── vuelo.ts
│   │       ├── aterrizaje.ts
│   │       ├── cierre.ts
│   │       └── guionPresentador.ts
│   │
│   ├── landing/
│   │   ├── components/             ← LandingBuilder, LandingPreview, LandingPublisher
│   │   ├── services/               ← publishLanding, connectDomain
│   │   ├── types/
│   │   └── prompts/
│   │       ├── captacion.ts
│   │       └── venta.ts
│   │
│   ├── crm/
│   │   ├── components/             ← LeadsTable, PipelineKanban, LeadCard
│   │   ├── services/
│   │   ├── types/
│   │   └── store/
│   │
│   ├── email/                      ← base del skill add-emails + extensiones
│   │   ├── components/             ← FlowEditor, EmailEditor, SequenceCanvas
│   │   ├── services/
│   │   ├── types/
│   │   └── prompts/
│   │       ├── flujoCompleto.ts    ← 23 emails en 4 fases
│   │       ├── asuntos.ts
│   │       └── cuerpo.ts
│   │
│   ├── whatsapp/
│   │   ├── components/             ← QRModal, ConversationsList, SequenceTimeline
│   │   ├── services/
│   │   │   ├── evolutionClient.ts  ← HTTP a Evolution API
│   │   │   ├── session.ts          ← QR + reconexión
│   │   │   ├── sender.ts
│   │   │   ├── receiver.ts
│   │   │   └── warmup.ts
│   │   ├── types/
│   │   └── prompts/
│   │       ├── secuenciaLanzamiento.ts ← 28-35 mensajes en 4 fases
│   │       └── respuesta1a1.ts
│   │
│   ├── surveys/
│   │   ├── components/
│   │   ├── services/
│   │   ├── types/
│   │   └── prompts/
│   │       ├── avatarSegmentation.ts   ← D-5
│   │       ├── painPointDeepDive.ts    ← D-2
│   │       └── commitmentCheck.ts      ← D-1
│   │
│   ├── payments/                   ← del skill add-payments, extendido
│   │   └── ... (ver skill)
│   │
│   ├── calendly/
│   │   ├── services/
│   │   └── components/
│   │
│   └── ai/                         ← AI helpers compartidos
│       ├── services/
│       │   ├── openrouter.ts       ← cliente base
│       │   └── readMetodologia.ts  ← utilidad clave (ver sección 5)
│       └── types/
│
└── shared/
    ├── components/
    │   ├── ui/                     ← shadcn/ui
    │   ├── layout/
    │   │   ├── Sidebar.tsx         ← barra lateral granate
    │   │   ├── HeaderActions.tsx   ← + Nuevo lanzamiento, ✦ Generar con IA
    │   │   └── FloatingAIButton.tsx
    │   └── common/
    ├── hooks/
    ├── lib/
    ├── stores/
    ├── types/
    └── utils/
```

**Regla:** todo lo **específico de una feature** vive dentro de `src/features/[feature]/`. Solo lo **reutilizable entre features** sube a `src/shared/`. Nunca al revés.

---

## 4. Cómo usar los skills V4 existentes

Tu SaaS Factory tiene 19 skills. **Antes de codear un módulo desde cero, revisa si hay un skill que lo resuelve.** Estos son los que aplican directamente a WildsLaunch:

| Skill | Cuándo usarlo en WildsLaunch |
|-------|------------------------------|
| `new-app` | **NO usar.** Este proyecto ya está arrancado. Saltar. |
| `primer` | Al arrancar cada sesión nueva para cargar contexto del proyecto. |
| `add-login` | **Fase 1**: autenticación completa (email + Google + profiles + RLS). |
| `supabase` | Para todo lo relacionado con BD: crear tablas, RLS, migraciones, queries. |
| `prp` | **Obligatorio antes de cada fase compleja**. Generar PRP antes de `bucle-agentico`. |
| `bucle-agentico` | Features complejas: onboarding IA, generación Oferta/Avatar, flujos email, secuencia WhatsApp, slides. |
| `ai` | Templates concretos: `single-call`, `structured-outputs`, `tools`, `rag`. |
| `add-emails` | **Fase 4**: base técnica de Resend + React Email + batch + unsubscribe. |
| `add-payments` | **Fase 6**: integración con Polar. Checkout, webhooks, suscripciones. |
| `image-generation` | Generar logos del Soñador (sin marca) + fondos de slides. |
| `playwright-cli` | Testing automatizado de flujos críticos. |
| `memory-manager` | Después de cada sesión, persistir decisiones en `.claude/memory/MEMORY.md`. |
| `add-mobile` | **Opcional** fase tardía: PWA instalable + push notifications. |
| `website-3d` | **Opcional**: para landing comercial de wildslaunch.es. NO es prioridad MVP. |

**Skills que NO usaremos** en WildsLaunch: `eject-sf`, `update-sf`, `autoresearch`, `skill-creator`.

---

## 5. Cómo se construyen los prompts de IA

Este es el corazón del producto. Sin prompts metodológicos, WildsLaunch es ChatGPT con interfaz bonita. **Regla sagrada:** cada prompt lee los PDFs relevantes de `docs/Metodologia/` antes de componer la llamada al modelo.

### 5.1 Mapa de metodología → módulo

Estos son los 22 PDFs que Anha ya subió a `docs/Metodologia/`, con su asignación a módulos:

| PDF | Módulo que lo usa |
|-----|-------------------|
| `1_📜 Como Recopilar Casos de éxito.pdf` | Avatar (Tu Autoridad) + Landing (testimonios) |
| `2_📜 Pregunta a tu Comunidad.pdf` | Avatar (Cliente Ideal) |
| `3_M3 - OFERTA IRRESISTIBLE.pdf` | Oferta (bloques 4, 5 — Incluye + Escasez/Urgencia/Garantía) |
| `4_BRUJULA - CARTA AL FUTURO.pdf` | Onboarding Soñador (Ikigai) |
| `5_11.10K - MAPA de RUTA.pdf` | Calendario + Timeline general |
| `6_11.10k - ESTRUCTURA de Evento.pdf` | Slides del Evento (4 fases) |
| `7_M3 - METODO.pdf` | Oferta (bloque 3 — Tu solución diferenciada) |
| `8_E1 - Calendario 11.10k.pdf` | Calendario del lanzamiento |
| `9_📜 Auditorioa de tu Oferta.pdf` | Oferta (validación cruzada) |
| `10_📜 Profesionaliza Tu Perfil.pdf` | Avatar (Tu Autoridad) + Landing |
| `11_📜 Manual Del Gran Vendedor Salvaje.pdf` | Sales Page + Slides (Aterrizaje) + Emails carrito |
| `12_📜 Reto de Marca SALVAJE.pdf` | Identidad de marca (onboarding) |
| `13_Libro de Stories IG.pdf` | (futuro) módulo contenido social |
| `14_M3 - AVATAR.pdf` | **Avatar (Cliente Ideal) — documento maestro** |
| `15_📜 Como Escribir anuncios ganadores.pdf` | Landing + WhatsApp teasers |
| `16_Copy of 📜 Pregunta a tu Comunidad.pdf` | Encuestas WhatsApp (duplicado #2) |
| `17_LAS 11 LLAVES.pdf` | Transversal — principios del método |
| `18_M3 - PROPUESTA UNICA DE VALOR.pdf` | **Oferta (Headline) — documento maestro** |
| `19_Prompt para Crear Tu Contenido de IG.pdf` | (futuro) módulo contenido social |
| `20_M2 - MICRONICHO.pdf` | Onboarding Soñador (propuestas) |
| `21_❗️📜 Pixel.pdf` | (futuro) módulo publicidad |
| `22_📜 Brand Book SALVAJE.pdf` | Identidad de marca + Tono transversal |
| `avatar.pdf` | Avatar (complementario a #14) |

**Subcarpetas** (contienen slides, plantillas y ejemplos reales):
- `docs/Metodologia/DIAPOSITIVAS/` → alimenta Slides
- `docs/Metodologia/EVENTO/` → alimenta Slides + Email del evento
- `docs/Metodologia/Oferta/` → alimenta Oferta
- `docs/Metodologia/WEB CAPTACION/` → alimenta Landing Captación

Claude Code debe **explorar estas subcarpetas** al implementar cada módulo y **referenciar los archivos específicos** en los prompts.

### 5.2 Estructura canónica de un prompt

Cada prompt es una función tipada que vive en `src/features/[feature]/prompts/`. Ejemplo canónico:

```typescript
// src/features/oferta/prompts/headline.ts

import { openrouter } from '@/features/ai/services/openrouter'
import { readMetodologia } from '@/features/ai/services/readMetodologia'
import { generateText } from 'ai'
import { z } from 'zod'

const HeadlineInputSchema = z.object({
  nicho: z.string(),
  avatar: z.string(),
  dolor: z.string(),
  transformacion: z.string(),
  diferenciador: z.string(),
  tonoMarca: z.enum(['cercano', 'profesional', 'mistico', 'agresivo']),
})

export type HeadlineInput = z.infer<typeof HeadlineInputSchema>

export async function generateHeadline(input: HeadlineInput): Promise<string> {
  const parsed = HeadlineInputSchema.parse(input)

  // 1. Leer los dos PDFs relevantes de metodología
  const pup = await readMetodologia('18_M3 - PROPUESTA UNICA DE VALOR.pdf')
  const oferta = await readMetodologia('9_📜 Auditorioa de tu Oferta.pdf')

  // 2. Componer prompt
  const systemPrompt = `Eres el generador de headlines de WildsLaunch, 
especializado en Propuesta Única de Valor según la metodología de Emprendimiento Salvaje.

METODOLOGÍA DE PROPUESTA ÚNICA DE VALOR:
${pup}

AUDITORÍA DE OFERTA (criterios de validación):
${oferta}

REGLAS INVIOLABLES DEL HEADLINE:
- Entenderse en menos de 5 segundos
- Reflejar el problema principal del cliente ideal
- Comunicar la transformación concreta que se consigue
- Dejar intuir el diferenciador del método
- NO puede ser genérico. NO puede hablar de sueños vagos.
- DEBE nombrar a una persona específica con un problema específico y una transformación específica.

VALIDACIÓN INTERNA antes de responder:
1. ¿Se entiende en 5 segundos? Si no, reescribe.
2. ¿Nombra un problema concreto? Si no, reescribe.
3. ¿Nombra una transformación concreta? Si no, reescribe.
4. ¿Se intuye el diferenciador? Si no, reescribe.

Output: SOLO el texto del headline, sin comillas ni explicaciones. Una sola línea.`

  const userPrompt = `Genera el headline para este lanzamiento:
- Nicho: ${parsed.nicho}
- Avatar: ${parsed.avatar}
- Dolor principal: ${parsed.dolor}
- Transformación prometida: ${parsed.transformacion}
- Diferenciador: ${parsed.diferenciador}
- Tono de marca: ${parsed.tonoMarca}`

  const { text } = await generateText({
    model: openrouter('anthropic/claude-sonnet-4.5'),
    system: systemPrompt,
    prompt: userPrompt,
    maxTokens: 200,
  })

  return text.trim()
}
```

### 5.3 La utilidad clave: `readMetodologia()`

Vive en `src/features/ai/services/readMetodologia.ts`. Abre el PDF, extrae texto con `pdf-parse`, y **cachea en memoria** para no re-leer el PDF en cada llamada.

```typescript
// src/features/ai/services/readMetodologia.ts

import fs from 'fs/promises'
import path from 'path'
import pdfParse from 'pdf-parse'

const cache = new Map<string, string>()

export async function readMetodologia(filename: string): Promise<string> {
  if (cache.has(filename)) return cache.get(filename)!

  const filepath = path.join(process.cwd(), 'docs', 'Metodologia', filename)
  const buffer = await fs.readFile(filepath)
  const data = await pdfParse(buffer)

  const text = data.text
  cache.set(filename, text)
  return text
}
```

### 5.4 Reglas de oro para prompts

1. **Nunca hardcodear strings de prompt dentro de componentes React.** Todo prompt vive en su archivo de `prompts/`.
2. **Siempre leer los PDFs correspondientes.** Cada archivo declara al principio qué PDFs lee.
3. **Siempre validar inputs con Zod.** Antes de componer el prompt, `schema.parse(input)`.
4. **Structured outputs cuando la IA debe devolver JSON.** Usar `generateObject()` + schema Zod en lugar de `generateText()` + parse manual.
5. **Versionar prompts.** Al modificar uno, añadir comentario `// v2.0 — 2026-05-15: mejora X`.
6. **Nunca mezclar prompts con persistencia.** El prompt devuelve texto/JSON; quien lo guarda en Supabase es el servicio.
7. **Modelo por defecto:** `anthropic/claude-sonnet-4.5`. Usar `anthropic/claude-haiku-4.5` para clasificación rápida.

---

## 6. Fases de desarrollo — Hoja de ruta priorizada

El desarrollo se organiza en **6 fases**. Las **Fases 1-3 son el MVP** que ya aporta valor comercial real. Fases 4-6 completan el producto.

### FASE 1 — Fundación autenticada y onboarding (Semana 1-2)

**Objetivo:** usuario se registra, elige perfil, completa cuestionario y llega al dashboard con su lanzamiento en borrador. Sin IA todavía.

**Ejecución:**

1. Ejecutar skill `primer` al arrancar la primera sesión.
2. Ejecutar skill `add-login` para instalar autenticación completa.
3. Crear tablas de dominio WildsLaunch en Supabase usando skill `supabase`:
   - `launches` — lanzamientos
   - `brand_identity` — identidad de marca por lanzamiento
   - `ofertas` — oferta del lanzamiento (8 bloques)
   - `avatars` — cliente ideal + tu autoridad
   - `onboarding_answers` — respuestas del cuestionario
   - Todas con RLS habilitado; solo el owner puede leer/escribir
4. Crear feature `src/features/launch/` con hook `useActiveLaunch()`.
5. Crear feature `src/features/onboarding/`:
   - `/onboarding` — selector Soñador/Lanzador
   - `/onboarding/sonador` — 8 preguntas Ikigai (Framer Motion)
   - `/onboarding/lanzador` — 5 bloques directos
   - Al completar, crear `launch` con status `DRAFT`
6. Layout `(main)/layout.tsx`:
   - Sidebar granate `#7A1F2B` con texto blanco
   - 5 bloques: Principal, Captación, Comunicación, Monetización, Cuenta
   - Tarjeta de lanzamiento activo + perfil usuario
   - Botones "+ Nuevo lanzamiento" y "✦ Generar con IA"
7. Crear 10 páginas vacías de secciones con placeholder "Próximamente".
8. Ejecutar skill `playwright-cli` para testear flujo completo.
9. Actualizar `MEMORY.md`.

**Criterio de aceptación:** usuario nuevo recorre flujo completo y llega al dashboard con `launch` en DRAFT. Colores, fuentes y layout respetan identidad WildsLaunch.

---

### FASE 2 — Generación IA de Oferta y Avatar (Semana 3-4)

**Objetivo:** al terminar onboarding, Oferta (8 bloques) y Avatar aparecen redactados por IA. Primer momento "wow".

**Ejecución:**

1. Ejecutar skill `prp` para planificar.
2. Instalar `pdf-parse`. Crear `src/features/ai/services/readMetodologia.ts`.
3. Crear cliente OpenRouter en `src/features/ai/services/openrouter.ts`.
4. Implementar los 8 prompts de Oferta leyendo PDFs según sección 5.1.
5. Implementar 2 prompts de Avatar (`clienteIdeal.ts`, `tuAutoridad.ts`).
6. Implementar prompt `propuestasNegocio.ts` para Soñador (3 propuestas tras Ikigai).
7. Al completar onboarding, generar en paralelo los 10 bloques (`Promise.all()`). Guardar en Supabase.
8. Construir `/mi-lanzamiento/oferta`:
   - 8 tarjetas en columna con contenido generado
   - Botón "Editar manualmente" (convierte tarjeta en editable)
   - Botón "✦ Editar con IA" (modal con textarea → regenera ese bloque)
   - Server Actions para guardado optimista
9. Construir `/mi-lanzamiento/avatar` con mismo patrón.
10. Implementar propagación Avatar ↔ Oferta con confirmación de usuario.
11. Ejecutar skill `bucle-agentico` si algo se complica.
12. Actualizar memoria.

**Criterio de aceptación:** usuario termina onboarding → 30-60s ve Oferta y Avatar completos basados en sus respuestas y la metodología.

---

### FASE 3 — Landing de captación publicable (Semana 5-6)

**Objetivo:** cerrar el MVP. Usuario publica landing en internet y capta leads reales. **Con esto WildsLaunch ya vale dinero.**

**Ejecución:**

1. Ejecutar skill `prp`.
2. Implementar prompt `landing/prompts/captacion.ts` (11 secciones con colores de marca).
3. Crear feature `src/features/landing/`:
   - `LandingBuilder` — editor lado a lado
   - `LandingPreview` — render con colores de marca
   - `publishLanding()` — guarda slug y activa ruta pública
4. Crear ruta `src/app/(public)/[slug]/page.tsx`.
5. Configurar wildcard DNS `*.wildslaunch.es` apuntando a Vercel.
6. Formulario de captura en landing pública:
   - Nombre, email, teléfono
   - Insertar en tabla `leads`
   - Disparar email bienvenida vía Resend
7. Ejecutar skill `add-emails` si no está instalado.
8. Crear template `EmailBienvenida` en React Email.
9. Crear tabla `leads` en Supabase con RLS.
10. Construir `/crm/leads`:
    - 4 métricas arriba
    - Buscador
    - Tabla completa
    - Export CSV
11. Implementar conexión de dominio propio (modal 3 pasos + verificación DNS).
12. Tests E2E con `playwright-cli` del flujo completo.
13. Actualizar memoria.

**🎯 MVP completado:** usuario recorre flujo desde cero y publica landing real en internet. Leads aparecen en CRM. **Ya se puede mostrar a beta testers y cobrar.**

---

### FASE 4 — Email Marketing completo (Semana 7-8)

**Objetivo:** flujo de 23 emails en 4 fases con editor visual tipo Systeme.io.

**Ejecución:**

1. Ejecutar skill `prp`.
2. Ampliar feature `src/features/email/` encima del skill `add-emails`.
3. Implementar prompt `email/prompts/flujoCompleto.ts` (23 emails, leer PDFs relevantes).
4. Crear tablas Supabase: `email_flows`, `emails`.
5. Construir `/email/flujos` con 4 flujos del lanzamiento.
6. Construir `/email/[flujoId]` con editor visual:
   - Canvas vertical infinito
   - Nodos espera (blancos) y nodos envío (granate)
   - Botón "+" entre nodos
   - Disparadores arriba
7. Editor individual al clickear nodo:
   - Asunto, preview, cuerpo rich-text
   - Panel lateral con variables
   - Botón IA integrado
8. Sistema de programación (Vercel Cron o Supabase Scheduled Functions).
9. Dashboard de métricas por email (webhooks de Resend).
10. Actualizar memoria.

**Criterio de aceptación:** 23 emails pre-construidos en flujo visual, editables, envío automático según cronología calculada desde fecha del evento.

---

### FASE 5 — WhatsApp + Encuestas (Semana 9-11)

**La fase más compleja técnicamente.** Diferencial competitivo principal.

**Ejecución:**

1. Ejecutar skill `prp` — plan detallado obligatorio.
2. Aprovisionar droplet DigitalOcean separado:
   - Docker + Docker Compose
   - Evolution API con su `docker-compose.yml`
   - API Key protegida
   - Exponer en `evolution.wildslaunch.es`
3. Crear feature `src/features/whatsapp/` con todos los servicios.
4. Endpoint `/api/whatsapp/connect` → crea instancia, devuelve QR vía SSE.
5. Componente `QRModal` con contador 20s y regeneración automática.
6. Endpoint webhook `/api/whatsapp/webhook` recibe eventos de Evolution.
7. Banner reconexión cuando status = `disconnected`.
8. Implementar prompt `whatsapp/prompts/secuenciaLanzamiento.ts` (28-35 mensajes respetando slots D-5, D-2, D-1 para encuestas).
9. Implementar 3 prompts de encuestas.
10. `/whatsapp/secuencia` — timeline vertical + editor individual + panel config.
11. `/whatsapp/conversaciones` — listado chats + panel central + ficha lead.
12. Sistema warmup progresivo (20 → 150 msgs/día en 10 días) + jitter 3-8s.
13. Banner obligatorio primera conexión (opt-in, opt-out, buenas prácticas).
14. Worker envío programado (Supabase Edge Function o Vercel Cron).
15. Actualizar memoria.

**Criterio de aceptación:** conexión <60s, secuencia 28-35 mensajes automática con warmup, encuestas en slots reservados, conversaciones 1:1 con IA.

---

### FASE 6 — Módulos restantes (Semana 12-14)

**Objetivo:** cerrar producto completo con Sales Page, Slides, Ventas, Calendario, Pipeline CRM.

**Ejecución:**

1. **Sales Page:** prompt `landing/prompts/venta.ts`, OAuth Calendly, skill `add-payments` (Polar), enlace de pago.
2. **Slides (experiencia Gamma):**
   - Paso 1: selector plantilla visual
   - Paso 2: imágenes (skill `image-generation`) o upload
   - Paso 3: deck completo (4 fases metodología)
   - Miniaturas + panel guión presentador
   - Export PPTX (`pptxgenjs`) + PDF
3. **Ventas & Pagos:** 4 KPIs, ventas recientes, gráfico con pico predicho, webhooks Polar.
4. **Calendario:** vista Timeline + vista Mes, export ICS, paneles laterales.
5. **Pipeline CRM:** kanban por producto, drag & drop (`@dnd-kit/core`), reglas automatización.
6. **`/cuenta`:** ajustes técnicos transversales al lanzamiento.
7. Actualizar memoria.

**Criterio de aceptación:** producto completo descrito en documento funcional operativo.

---

## 7. Plantilla de memoria persistente

En lugar de crear un `CLAUDE.md` propio de WildsLaunch (que chocaría con el V4 genérico), usamos el sistema de **memoria persistente** de la Factory vía skill `memory-manager`. Vive en `.claude/memory/MEMORY.md`.

**Estructura sugerida:**

```markdown
# WildsLaunch — Memoria del Proyecto

**Última actualización:** YYYY-MM-DD
**Fase actual:** [Fase 1 / 2 / ... / 6]

## Resumen ejecutivo

SaaS de lanzamientos digitales con IA para infoproductores hispanos.
Stack: SaaS Factory V4 + Supabase + Polar + Resend + Evolution API + Vercel AI SDK v5.
Diferencial: prompts metodológicos (curso 11.10K) + WhatsApp sin Meta.

## Decisiones arquitectónicas cerradas

- Base datos: Supabase (RLS en todas las tablas)
- Pagos: Polar (MoR)
- Emails: Resend + React Email
- WhatsApp: Evolution API self-hosted (NO Meta Cloud API)
- IA: Vercel AI SDK v5 + OpenRouter, modelo `anthropic/claude-sonnet-4.5`
- Color primario: #7A1F2B
- Fuentes: Roboto negritas + Lato resto

## Progreso por fase

### ✅ Fase 1 — Fundación (completada YYYY-MM-DD)
### 🚧 Fase 2 — IA Oferta y Avatar (en progreso)
Tareas hechas: [x] ...
Tareas pendientes: [ ] ...

## Metodología disponible

22 PDFs en `docs/Metodologia/` mapeados a módulos (ver sección 5.1 de INSTRUCCIONES_CLAUDE_CODE.md).

## Integraciones configuradas

- [ ] Supabase project creado (URL: ...)
- [ ] Polar account configurada
- [ ] Resend API key en .env.local
- [ ] OpenRouter API key en .env.local
- [ ] Evolution API droplet arrancado
- [ ] Wildcard DNS *.wildslaunch.es configurado

## Pendiente confirmar con Anha

[Dudas acumuladas entre sesiones]

## Próxima sesión

1. Leer este MEMORY.md
2. Identificar siguiente tarea de la fase actual
3. Confirmar con Anha antes de arrancar
```

---

## 8. Variables de entorno

Archivo `.env.local` (dev) y variables en Vercel Dashboard (prod). **Nunca commitear.**

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=       # solo backend

# OpenRouter
OPENROUTER_API_KEY=

# Resend
RESEND_API_KEY=
RESEND_FROM_EMAIL=hola@wildslaunch.es

# Polar
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=

# Evolution API
EVOLUTION_API_URL=https://evolution.wildslaunch.es
EVOLUTION_API_KEY=

# Calendly
CALENDLY_CLIENT_ID=
CALENDLY_CLIENT_SECRET=

# App
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_WILDCARD_DOMAIN=wildslaunch.es
```

---

## 9. Cuándo preguntar a Anha y cuándo decidir

**Pregunta siempre** antes de:
- Introducir dependencia no listada en sección 2
- Cambiar base de datos, pagos, emails o WhatsApp
- Modificar paleta de colores o fuentes
- Añadir/eliminar features no descritas
- Modificar prompts ya validados
- Tocar archivos de `docs/Metodologia/` (solo lectura)

**Decide tú** en:
- Refactors internos sin cambio de API público
- Nombres de variables/funciones privadas
- Extracción de componentes reutilizables
- Optimizaciones performance
- Logs, manejo errores, tests adicionales
- Qué skill V4 usar ante opciones equivalentes

---

## 10. Convenciones del código

Heredadas de V4:
- Archivos max 500 líneas, funciones max 50 líneas
- `camelCase` variables/funciones, `PascalCase` componentes, `kebab-case` archivos
- NUNCA `any`, usar `unknown`
- SIEMPRE validar inputs con Zod
- SIEMPRE RLS en tablas Supabase
- NUNCA secrets en código

Añadidas para WildsLaunch:
- **Commits en español** formato convencional: `feat: añadir prompt de headline`, `fix: corregir cálculo de relative_day`
- **Nombres de negocio en español** (`Oferta`, `Avatar`, `Lanzamiento`), técnicos en inglés (`status`, `metadata`)
- **Comentarios en español** en prompts de IA

---

## 11. Antes de cada commit

```bash
npm run typecheck      # 0 errores
npm run lint           # 0 errores
npx playwright test    # tests en verde (si aplica)
```

Y actualizar `.claude/memory/MEMORY.md` si la sesión termina.

---

**Fin del documento**
**v2.0 — Adaptado a SaaS Factory V4 Agent-First**
**Próximo paso: arrancar Fase 1 ejecutando skill `primer` + `add-login`**
