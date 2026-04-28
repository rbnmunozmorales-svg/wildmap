# WildsLaunch — BUSINESS_LOGIC.md

**Versión:** 1.0
**Fecha:** 2026-04-24
**Fuentes:** `docs/INSTRUCCIONES_CLAUDE_CODE.md` + `docs/DOCUMENTO CONJUNTO odf.pdf` + `docs/Metodologia/` (22 PDFs + catálogos emails/encuestas)
**Dominio:** wildslaunch.es

---

## 1. Visión del producto

**Una línea:** Plataforma SaaS en español que permite a infoproductores construir, estructurar y lanzar productos digitales con IA guiada por la metodología del curso 11.10K de Emprendimiento Salvaje.

**Problema que resuelve:** Hoy un infoproductor hispanohablante necesita pagar y dominar por separado ActiveCampaign (email) + ClickFunnels (landings) + Kajabi (curso) + Canva + copywriter + gestión manual del lanzamiento. WildsLaunch **unifica todo en una sola plataforma guiada por IA que habla con el método del curso**, no genérica.

**Mercado:** hispanohablante. Primera versión dirigida al ecosistema de Emprendimiento Salvaje (alumnos del curso 11.10K).

**Origen del nombre:** "Wild" (salvaje) + "Launch" (lanzamiento). Conecta con el ecosistema Emprendimiento Salvaje.

---

## 2. Los 5 pilares diferenciales (inamovibles)

Toda decisión de producto o técnica debe reforzar al menos uno. Si debilita alguno, se replantea.

| # | Pilar | Qué significa |
|---|-------|---------------|
| 1 | **Unificación total en español** | ActiveCampaign + ClickFunnels + Kajabi + Canva + copywriter humano — todo junto en una plataforma guiada por IA. |
| 2 | **Prompts metodológicos, no genéricos** | La IA lee los 22 PDFs del curso 11.10K antes de responder. Sin metodología es ChatGPT bonito; con ella es una plataforma única. |
| 3 | **WhatsApp vía QR sin Meta** | Conexión en 60 segundos con Evolution API self-hosted. Sin verificar empresa ni aprobar plantillas. Diferencial vs GoHighLevel/Polaris. |
| 4 | **Edición en contexto** | Cada dato se edita donde vive. NO existe pantalla de "Configuración" con 50 campos sueltos. |
| 5 | **Predicción del pico de ventas en el cierre** | El dashboard anticipa el pico del último día (40-60% de las ventas) basándose en la metodología del método. |

---

## 3. Los dos avatares del usuario

WildsLaunch tiene **dos rutas de entrada mutuamente excluyentes** según el perfil que elige el usuario al registrarse.

### 🌱 Soñador (Avatar A)
- **Quién es:** quiere dedicarse al mundo digital pero todavía no sabe de qué producto hablar ni cuál es su expertise.
- **Lo que necesita:** descubrir su nicho, validar la idea y que la plataforma construya por él sus primeros activos.
- **Flujo:** Cuestionario Ikigai (8 preguntas) → la IA propone 3 ideas de negocio → elige una → onboarding de construcción del producto.

### 🚀 Lanzador (Avatar B, también llamado "Experto")
- **Quién es:** ya vende productos o servicios digitales. Conoce su mercado.
- **Lo que necesita:** automatizar lanzamientos, centralizar herramientas, escalar con IA.
- **Flujo:** Se salta Ikigai. Entra directo al cuestionario de 5 bloques (tipo producto → info → marca → tono → estructura comercial).

---

## 4. Flujo completo de experiencia de usuario

### 4.1 Registro y selección de perfil
Entrada → nombre, email, contraseña → **pantalla de selección de perfil** (obligatoria):
- 🌱 **SOY SOÑADOR** — "quiero dedicarme al mundo digital pero no sé por dónde empezar"
- 🚀 **EXPERTO** — "ya tengo un producto o servicio digital y quiero lanzarlo/automatizarlo"

La elección determina el flujo posterior completo.

### 4.2 Ruta del Soñador — Cuestionario Ikigai (8 preguntas)

Formato Typeform: pantalla completa, 1 pregunta visible, transición animada. Conversacional, no formulario. Organizado en 4 áreas del Ikigai × 2 preguntas cada una:

**🔴 AMAS (Pasión)**
1. ¿De qué tema hablarías sin parar aunque nadie te pagara, y cuánto tiempo llevas obsesionado/a con él?
2. ¿Qué tipo de contenido consumes compulsivamente — y qué formato te engancha más (vídeos, libros, comunidades, retos)?

**🟡 SE TE DA BIEN (Habilidades)**
3. ¿Qué problema has resuelto para ti mismo que ves que otros siguen teniendo una y otra vez?
4. ¿Qué te piden ayuda con más frecuencia las personas que te rodean, aunque tú lo veas como "algo obvio"?

**🟢 EL MUNDO NECESITA (Misión)**
5. ¿Quién eras tú hace 3-5 años que hoy necesitaría exactamente lo que tú ya sabes?
6. ¿Qué te frustra ver que se enseña mal o que nadie está enseñando todavía en internet?

**🔵 TE PAGARÍAN (Mercado)**
7. ¿Has pagado tú alguna vez por aprender algo parecido a lo que sabes? ¿Cuánto y por qué valió la pena?
8. Si alguien aplicara lo que tú sabes, ¿qué resultado concreto y medible conseguiría en 30-90 días?

**Output IA:** 3 propuestas de negocio concretas con nicho + avatar + destino. Usuario elige una o pide 3 más. Prompt lee `20_M2 - MICRONICHO.pdf` + `4_BRUJULA - CARTA AL FUTURO.pdf`.

### 4.3 Construcción del producto digital (ambas rutas) — 5 bloques

Mensaje de bienvenida IA: *"¡Perfecto, me encanta tu elección! Ahora vamos a construirlo juntos..."*

**Bloque 1 — Identidad de marca**
- Nombre del proyecto (IA propone 3 si no tiene)
- Colores: 6-8 paletas predefinidas agrupadas por sensación (confianza, energía, calma, lujo...) o hex propio
- Logo: subir (PNG/SVG/JPG) o generar con IA (estilo, símbolo, referentes)

**Bloque 2 — Formato del producto** (selector visual con miniaturas)
- 📚 Curso online en vídeo
- 📄 Ebook o guía PDF
- 🎓 Taller o masterclass en directo
- 🤝 Mentoría o programa de acompañamiento
- 🌐 Comunidad con acceso a recursos
- 🛠️ Plantillas/herramientas descargables

**Bloque 3 — Estructura y contenido**
- Resultado principal que obtendrá el cliente
- Tiempo en conseguirlo
- Fases/pasos naturales → IA genera índice de módulos

**Bloque 4 — Tono y estilo de comunicación**
- ¿Cómo describirías el tono? (cercano/divertido, profesional/directo, inspirador/motivador, místico, agresivo...)
- ¿Algún referente (creador, marca, estilo) que admires?

**Bloque 5 — Estructura comercial y lanzamiento**
- **Duración del programa** (7d / 21d / 4sem / 6sem / 8sem / 3m / personalizada)
- **Fecha de lanzamiento** (calendario o horizonte aprox → la plataforma genera cronograma inverso)
- **Duración del carrito abierto** (3, 5 o 7 días)
- **Precio de venta** (final + opcional early bird)
- **Precio de acceso anticipado** (opcional, con límite de plazas/tiempo)

Al terminar → producto pre-construido con Oferta, Avatar, identidad visual y textos. Usuario entra al dashboard con `launch.status = DRAFT`.

### 4.4 Ruta del Lanzador — variantes del cuestionario

El Lanzador se salta Ikigai y en el **Bloque 1** elige el tipo de producto entre: Formación/Curso, Masterclass/Taller, Membresía/Suscripción, Mentoría/Consultoría, Producto descargable, Programa de resultados, Comunidad privada. Las preguntas del resto de bloques se adaptan (ej. membresía → periodicidad del contenido; mentoría → individual/grupo, plazas, proceso de selección).

---

## 5. La aplicación — Interfaz principal

### 5.1 Identidad visual (inamovible)
- **Color primario:** granate oscuro `#7A1F2B`
- **Fondos:** blanco y grises claros (`#FAFAFA`, `#F5F5F5`)
- **Tipografías:** **Roboto** para negritas (títulos, métricas, botones) + **Lato** para el resto
- **Logo:** `public/images/logo-wildslaunch.png` (esquina superior izquierda sidebar, tagline "Lanzamientos con IA")

### 5.2 Estructura fija: Sidebar + contenido

**Sidebar granate oscuro** (texto blanco). De arriba abajo:
1. Logo + tagline
2. **Tarjeta de lanzamiento activo** con badge "Activo" (verde) — pieza central; el usuario puede saltar entre lanzamientos aquí
3. 5 bloques de navegación:
   - **Principal:** Dashboard · Mi Lanzamiento · Slides del Evento
   - **Captación:** Landing Pages · CRM (Leads) `[badge con nº leads]`
   - **Comunicación:** Email Marketing · WhatsApp `[badge con nº mensajes pendientes]`
   - **Monetización:** Ventas · Calendario
   - **Cuenta:** Configuración
4. Perfil del usuario (avatar circular, nombre, plan activo, precio mensual)

**Header global** (fuera del sidebar, siempre visible):
- `+ Nuevo lanzamiento` (secundario con borde)
- `✦ Generar con IA` (granate sólido, acción principal)

**Botón flotante** granate con chispa/rayo en esquina inferior derecha → asistente IA contextual disponible en cualquier pantalla.

### 5.3 Dashboard principal (primera pantalla post-onboarding)

- **Título:** "Dashboard — [nombre del lanzamiento]" + línea granate fina debajo.
- **Fila 1 — 4 métricas horizontales:**
  1. Leads captados (nº grande + variación semana en verde)
  2. Ventas confirmadas (nº + total €)
  3. Tasa de conversión % (con valoración cualitativa)
  4. Días para el evento (borde izquierdo granate grueso + fecha exacta)
- **Fila 2 — Checklist de activación + Actividad reciente** (dos columnas):
  - **Checklist:** cada paso con check verde, badge estado (Completo / Live / Activo / Conectar →) y barra de progreso total del lanzamiento
  - **Actividad reciente:** timeline en tiempo real de registros, emails enviados con %apertura, compras con importe, leads añadidos a WhatsApp
- **Fila 3 — Leads por día (gráfico de barras) + Fase del lanzamiento (timeline vertical):**
  - Gráfico con barra del día de hoy en granate oscuro sólido, días anteriores en granate claro
  - Timeline con 4 fases: Calentamiento → Recordatorio → Evento Live → Carrito abierto. Fase activa marcada con punto verde pulsante.

---

## 6. Módulos del producto

Orden según sidebar. Todos consumen de la misma `launch` activa.

### 6.1 Mi Lanzamiento → Oferta (8 bloques)
Ocho tarjetas en columna, cada una editable manualmente o con IA (modal con textarea). Cada bloque tiene su prompt que lee PDFs de metodología:

| Bloque | PDFs que alimenta el prompt |
|--------|------------------------------|
| 1. Headline / Propuesta Única de Valor | `18_M3 - PROPUESTA UNICA DE VALOR.pdf` + `9_📜 Auditoria de tu Oferta.pdf` |
| 2. Descripción del problema | `14_M3 - AVATAR.pdf` + `2_📜 Pregunta a tu Comunidad.pdf` |
| 3. Tu solución diferenciada | `7_M3 - METODO.pdf` |
| 4. Qué incluye | `3_M3 - OFERTA IRRESISTIBLE.pdf` |
| 5. Escasez / Urgencia / Garantía | `3_M3 - OFERTA IRRESISTIBLE.pdf` |
| 6. Nombre del evento | `6_11.10k - ESTRUCTURA de Evento.pdf` |
| 7. CTA principal | `11_📜 Manual Del Gran Vendedor Salvaje.pdf` |
| 8. Validación cruzada | `9_📜 Auditoria de tu Oferta.pdf` |

### 6.2 Mi Lanzamiento → Avatar (2 bloques)
- **Cliente Ideal** — doc maestro `14_M3 - AVATAR.pdf` + `avatar.pdf` + `2_📜 Pregunta a tu Comunidad.pdf`
- **Tu Autoridad** — `10_📜 Profesionaliza Tu Perfil.pdf` + `1_📜 Como Recopilar Casos de éxito.pdf`

**Regla:** propagación Avatar ↔ Oferta con confirmación del usuario (editar Cliente Ideal puede sugerir regenerar Headline).

### 6.3 Slides del Evento (experiencia estilo Gamma)
Flujo 3 pasos:
1. **Plantilla visual** (selector)
2. **Imágenes** — generación IA (skill `image-generation` con OpenRouter+Gemini) o upload
3. **Deck completo** en 4 fases metodológicas según `6_11.10k - ESTRUCTURA de Evento.pdf`:
   - **Despegue** — apertura, promesa, quién eres
   - **Vuelo** — contenido de valor
   - **Aterrizaje** — transición a oferta
   - **Cierre** — pitch de venta (`11_📜 Manual Del Gran Vendedor Salvaje.pdf`)

UI: miniaturas de slides + editor lateral + panel de guión presentador. Export a **PPTX** (`pptxgenjs`) y **PDF**.

### 6.4 Landing Pages — Captación y Venta

**Captación:** 11 secciones con colores de marca. Prompt `captacion.ts` lee `15_📜 Como Escribir anuncios ganadores.pdf` + PDFs de `WEB CAPTACION/`.

**Venta:** prompt `venta.ts` lee `11_📜 Manual Del Gran Vendedor Salvaje.pdf` + casos de éxito. Integra Calendly embebido + enlace Polar.

**Builder:** editor lado a lado (inputs izquierda ↔ preview derecha). Publicación genera `slug` y activa ruta pública en `src/app/(public)/[slug]/page.tsx`. Conexión de dominio propio vía modal de 3 pasos con verificación DNS. Subdominios bajo wildcard `*.wildslaunch.es`.

**Formulario de captura:** nombre + email + teléfono → insert en `leads` → dispara email de bienvenida (Resend).

### 6.5 CRM — Leads y Pipeline
- **/crm/leads:** 4 métricas + buscador + tabla con paginación + export CSV
- **/crm/pipeline:** Kanban por producto, drag & drop (`@dnd-kit/core`), reglas de automatización (lead entra → WhatsApp seq, lead confirma asistencia → emails+WA, etc.)

### 6.6 Email Marketing — 23 emails en 4 fases

Flujo completo del método **"El Método"** de Emprendimiento Salvaje. Todos los timings son **relativos al evento** (no fechas absolutas).

| Fase | Ventana | Emails | Propósito |
|------|---------|--------|-----------|
| 1. Calentamiento Pre-Evento | D-3 → D-1 | 2 | Urgencia de asistencia EN DIRECTO. Anti-objeción "ya veré la grabación" |
| 2. Durante el Evento | D+0 → D+3 | 9 | Hype, FOMO, social proof en vivo |
| 3. Carrito Abierto | D+4 → D+9 | 6 | Venta, objeciones, anclas de precio |
| 4. Cierre de Carrito | D+10 → D+18 | 6 (incl. 2 post-compra) | Escasez extrema + bienvenida compradores |

**Patrones clave (del catálogo real):**
- **Asuntos** siguen 6 patrones: preguntas, frases incompletas, curiosidad/sorpresa, números/urgencia, empatía, narración. NUNCA "URGENTE", emojis spam, "GRATIS", "Haz clic aquí".
- **Cuerpo** 150-300 palabras, 3-4 párrafos cortos (1-3 líneas), primera línea corta con impacto, historia→enseñanza→aplicación, CTA clara con color, PD estratégico, firma personal.
- **Densidad:** concentrada pre-evento, máxima durante evento, diaria en carrito, aceleración 2-4h en últimas 48h.
- **Anclas de precio graduales:** Fase 1 sin precio → Fase 2 anchor alto ("10.000€") → Fase 3 precio real → Fase 4 comparativa.

**Variables parametrizables** (heredadas del `launch`):
`[NOMBRE_EVENTO]`, `[FECHA_EVENTO]`, `[DIAS_CARRITO_ABIERTO]`, `[PRECIO_FINAL]`, `[PRECIO_ANCHOR]` (1.5-2x final), `[REGALO_BLOQUEADO]`, `[HISTORIA_DOLOR_PRINCIPAL]`, `[HISTORIAS_EXITO]` (3-5 con números), `[OBJECIONES_PRINCIPALES]` (3-4), `[NOMBRE_CREADOR]`, `[APLICACION_IA_O_BONUS]`, `[ENLACE_WHATSAPP]`, `[GARANTIA]`.

**Editor visual tipo Systeme.io:**
- Canvas vertical infinito
- Nodos de **espera** (blancos) y de **envío** (granate)
- Botón "+" entre nodos
- Disparadores arriba (ej. etiqueta "lanzamiento_[slug]")
- Al clickear nodo → editor individual con asunto, preview, cuerpo rich-text, panel lateral de variables, botón IA

Programación: Vercel Cron o Supabase Scheduled Functions. Métricas por email vía webhooks de Resend.

### 6.7 WhatsApp — Conversaciones + Secuencia del lanzamiento

**Diferencial arquitectónico:** **Evolution API self-hosted** (vía Baileys, no Meta Cloud API) en droplet DigitalOcean separado (`evolution.wildslaunch.es`). Conexión por **QR en <60 segundos**, sin verificar empresa ni plantillas aprobadas.

**Endpoints:**
- `POST /api/whatsapp/connect` → crea instancia, devuelve QR vía SSE
- `POST /api/whatsapp/webhook` → recibe eventos de Evolution

**UI:**
- `QRModal` con contador 20s y regeneración automática
- Banner de reconexión cuando status = `disconnected`
- `/whatsapp/secuencia` → timeline vertical + editor individual + panel config
- `/whatsapp/conversaciones` → listado chats + panel central + ficha lead a la derecha

**Secuencia del lanzamiento** (prompt `secuenciaLanzamiento.ts`): 28-35 mensajes en 4 fases paralelas al email, con **slots reservados** para encuestas en D-5, D-2, D-1.

**Seguridad y reputación:**
- **Warmup progresivo:** 20 → 150 mensajes/día durante 10 días
- **Jitter** aleatorio 3-8 segundos entre envíos
- **Banner obligatorio** en primera conexión: opt-in, opt-out, buenas prácticas

**Respuesta 1:1:** prompt `respuesta1a1.ts` responde en el tono de marca del usuario aprovechando contexto del avatar + oferta.

### 6.8 Encuestas (embebidas en WhatsApp)

3 encuestas por ciclo, con datos reales de 157 votos en 2 lanzamientos del curso:

| # | Tipo | Timing | Pregunta tipo | Mecánica |
|---|------|--------|---------------|----------|
| 1 | Segmentación por avatar | D-5 (D-7 a D-3) | "¿Con cuál te identificas más?" | 3 opciones básico→intermedio→aspiracional |
| 2 | Dolor / Sistema profundo | D-2 (D-3 a D-2) | "¿Qué sistema necesitas dominar YA mismo?" | 3 opciones + **"Todos los anteriores"** (gana 71% → justifica high-ticket) |
| 3 | Compromiso de asistencia | D-1 | "¿Cómo esperas el directo?" | 3 opciones: positiva / neutra / negativa. Los positivos tienen 3x probabilidad de asistir (Cialdini). |

**Reglas inviolables de generación (10 puntos):**
1. 3-4 opciones (nunca más)
2. Opciones de 8-15 palabras
3. Cada opción es frase completa autodescriptiva en 1ª persona
4. Orden básico → aspiracional
5. Pregunta máx 15 palabras, termina en "?"
6. "Todos los anteriores" SOLO en encuestas de dolor/sistemas
7. Siempre mensaje de contexto 1-5 min antes (nunca fría)
8. Opciones alineadas con los pilares del producto del usuario
9. Lenguaje del avatar, no del vendedor
10. Mensaje de refuerzo planificado 2-4h después

### 6.9 Ventas & Pagos
- 4 KPIs superiores
- Ventas recientes (timeline)
- **Gráfico con pico predicho** del último día del carrito (40-60% de ventas) — pilar #5
- Backend: skill `add-payments` → **Polar** (Merchant of Record) + webhooks → tabla `ventas` + acceso a producto.

### 6.10 Calendario
- **Timeline** (vista default) → líneas horizontales con hitos del lanzamiento
- **Vista Mes** clásica
- Paneles laterales con detalles
- Export **ICS** para importar a Google Calendar / Apple Calendar

### 6.11 Configuración
Ajustes técnicos transversales al lanzamiento activo (dominio, Calendly, Polar, WhatsApp, Resend). **No es un "panel de configuración" con 50 campos** — respeta pilar #4: cada dato se edita donde vive. Esta pantalla solo centraliza lo estrictamente técnico (API keys, dominio, estado de conexiones).

---

## 7. Modelo de datos (Supabase)

**Todas las tablas con RLS habilitado.** Solo el `owner` puede leer/escribir.

| Tabla | Rol |
|-------|-----|
| `auth.users` | Supabase Auth (email/password + Google OAuth) |
| `profiles` | Extensión del user: nombre, avatar, plan activo, stripe/polar customer id |
| `launches` | Lanzamientos. FK al owner. `status` DRAFT/CALENTAMIENTO/EVENTO/CARRITO/CERRADO |
| `brand_identity` | Colores, logo, tipografías, tono por lanzamiento |
| `ofertas` | 8 bloques de la oferta |
| `avatars` | Cliente Ideal + Tu Autoridad |
| `onboarding_answers` | Respuestas del cuestionario (Ikigai o Lanzador) |
| `landings` | Landing Captación y Venta (slug, published, body JSON) |
| `leads` | Nombre, email, teléfono, tags, source, launch_id |
| `email_flows` | Flujos (calentamiento / evento / carrito / cierre) |
| `emails` | 23 emails por flujo (asunto, preview, cuerpo, timing relativo) |
| `whatsapp_sessions` | Instancia Evolution, status, QR, warmup_day |
| `whatsapp_messages` | Mensajes recibidos/enviados |
| `whatsapp_sequence` | 28-35 mensajes programados con timing relativo |
| `surveys` | 3 encuestas del ciclo + votos |
| `slides` | Deck por lanzamiento, 4 fases, guión presentador |
| `ventas` | Pagos confirmados (webhook Polar) |
| `pipeline_stages` + `pipeline_cards` | Kanban CRM |

**Convenciones:**
- Nombres de negocio en español (`Oferta`, `Avatar`, `Lanzamiento`), técnicos en inglés (`status`, `created_at`)
- Timestamps: `created_at`, `updated_at` con trigger
- Enum de estados en columna `status`
- Ninguna tabla sin RLS. Ninguna columna sensible accesible desde anon.

---

## 8. Stack técnico confirmado

| Capa | Tecnología | Ubicación |
|------|------------|-----------|
| Framework | Next.js 16 App Router + React 19 + TypeScript 5.7 strict | `src/app/` |
| Estilos | Tailwind CSS 3.4 | clases inline + `tailwind.config.ts` |
| Componentes | shadcn/ui | `src/shared/components/ui/` |
| BD/Auth/Storage | **Supabase** (PostgreSQL + RLS) | migraciones vía skill `supabase` |
| Estado | Zustand | `src/features/[feature]/store/` |
| Validación | Zod | co-localizado con `types/` |
| IA | **Vercel AI SDK v6 + Anthropic directo** | modelo default `claude-sonnet-4-5`, rápido `claude-haiku-4-5`, prompt caching siempre activo sobre los PDFs |
| Pagos | **Polar** (Merchant of Record) | skill `add-payments` |
| Emails | **Resend + React Email** | skill `add-emails` |
| WhatsApp | **Evolution API** (self-hosted via Baileys, NO Meta) | droplet DigitalOcean + `src/features/whatsapp/` |
| Calendly | OAuth para embed en Sales Page | `src/features/calendly/` |
| Storage | Supabase Storage bucket `wildslaunch-assets` | logos, imágenes, vídeos |
| Testing | Playwright CLI | `tests/` |
| Deploy | Vercel (app) + DigitalOcean (Evolution API) | — |

**No mezclar stacks ni proponer alternativas sin aprobación.**

---

## 9. Arquitectura de prompts de IA (corazón del producto)

### 9.1 Regla sagrada
Cada prompt **lee los PDFs relevantes de `docs/Metodologia/` antes de llamar al modelo**. Sin esto, WildsLaunch es ChatGPT con interfaz bonita.

### 9.2 Utilidad compartida: `readMetodologia()`
Vive en `src/features/ai/services/readMetodologia.ts`. Usa `pdf-parse` + caché en memoria. Evita re-leer el PDF en cada llamada.

### 9.3 Estructura canónica de un prompt
Cada prompt es una función tipada en `src/features/[feature]/prompts/[nombre].ts`:
1. Schema Zod del input → `parse(input)`
2. Declara `PDFS` (array) y `SYSTEM_ROLE` (string) como constantes
3. Llama `generateTextWithMetodologia()` o `generateObjectWithMetodologia()` del wrapper en `src/features/ai/services/callWithMetodologia.ts`
4. El wrapper internamente: lee los PDFs (cache en memoria), los inyecta en el system message con `cacheControl: ephemeral` para activar el **prompt caching de Anthropic** (descuento 90% en reads cacheados, TTL 5 min)
5. Devuelve texto/objeto — **nunca escribe a Supabase** (eso lo hace el servicio)

### 9.4 Reglas de oro
1. Nunca hardcodear strings de prompt en componentes React
2. Siempre pasar los PDFs al wrapper — nunca leer PDFs directo en el prompt
3. Siempre validar inputs con Zod
4. `generateObjectWithMetodologia()` con schema cuando IA debe devolver JSON
5. Versionar prompts (`// v2.0 — 2026-05-15: mejora X`)
6. Nunca mezclar prompts con persistencia
7. Modelo default `claude-sonnet-4-5`; Haiku 4.5 (`tier: 'haiku'`) solo para clasificación/short outputs
8. **Nunca bypassear el wrapper** — el caching económico depende de que todos pasen por él

### 9.5 Por qué Anthropic directo (no OpenRouter) y por qué importa a escala

Para un SaaS donde cada prompt re-usa 1-3 PDFs de ~30k tokens cada uno, el prompt caching no es un "nice-to-have" — es la diferencia entre un negocio con margen y uno inviable. Comparativa estimada para 200 usuarios con 2 generaciones/mes cada uno:

| | Sin caching (OpenRouter) | Con caching (Anthropic directo) |
|---|---|---|
| Coste primer prompt | ~$0.15 | ~$0.15 |
| Coste prompts cacheados | ~$0.15 | ~$0.015 (90% descuento) |
| Factura mensual @ 200 usuarios × 2 gens | ~$1,200 | ~$240 |
| Margen con $29/mes × 200 usuarios | $4,500 | $5,460 |

Adicionalmente: `prompt-cache` se comparte entre usuarios (la metodología es la misma), así que el ahorro escala mejor que lineal conforme crece la base.

**Capa de abstracción:** `src/features/ai/services/aiClient.ts` expone `modelSonnet`/`modelHaiku` que en el futuro se pueden cambiar a OpenRouter u otro provider con 1 línea (todo el resto del código pasa por `pickModel()` + el wrapper).

### 9.5 Mapa metodología → módulo (22 PDFs)

| PDF | Módulo que lo usa |
|-----|-------------------|
| `1_Como Recopilar Casos de éxito` | Avatar (Tu Autoridad) + Landing (testimonios) |
| `2_Pregunta a tu Comunidad` | Avatar (Cliente Ideal) |
| `3_M3 - OFERTA IRRESISTIBLE` | Oferta (bloques 4, 5) |
| `4_BRUJULA - CARTA AL FUTURO` | Onboarding Soñador (Ikigai) |
| `5_11.10K - MAPA de RUTA` | Calendario + Timeline |
| `6_11.10k - ESTRUCTURA de Evento` | Slides (4 fases) |
| `7_M3 - METODO` | Oferta (bloque 3 — solución) |
| `8_E1 - Calendario 11.10k` | Calendario del lanzamiento |
| `9_Auditoria de tu Oferta` | Oferta (validación cruzada) |
| `10_Profesionaliza Tu Perfil` | Avatar (Tu Autoridad) + Landing |
| `11_Manual Del Gran Vendedor Salvaje` | Sales Page + Slides Aterrizaje + Emails carrito |
| `12_Reto de Marca SALVAJE` | Identidad de marca (onboarding) |
| `13_Libro de Stories IG` | (Futuro) contenido social |
| `14_M3 - AVATAR` | **Avatar (Cliente Ideal) — maestro** |
| `15_Como Escribir anuncios ganadores` | Landing + WhatsApp teasers |
| `16_Pregunta a tu Comunidad (duplicado)` | Encuestas WhatsApp |
| `17_LAS 11 LLAVES` | Transversal (principios del método) |
| `18_M3 - PROPUESTA UNICA DE VALOR` | **Oferta (Headline) — maestro** |
| `19_Prompt para Crear Tu Contenido de IG` | (Futuro) contenido social |
| `20_M2 - MICRONICHO` | Onboarding Soñador (propuestas) |
| `21_Pixel` | (Futuro) publicidad |
| `22_Brand Book SALVAJE` | Identidad de marca + tono transversal |
| `avatar.pdf` | Avatar (complementario a #14) |

**Subcarpetas** (slides, plantillas, ejemplos reales):
- `DIAPOSITIVAS/` → Slides
- `EVENTO/` → Slides + Email del evento
- `Oferta/` → Oferta
- `WEB CAPTACION/` → Landing Captación

---

## 10. Hoja de ruta de 6 fases

**Fases 1-3 = MVP comercializable.** Fases 4-6 completan el producto.

| Fase | Semana | Objetivo | Criterio aceptación |
|------|--------|----------|---------------------|
| **1. Fundación + Onboarding** | 1-2 | Registro → selector perfil → cuestionario → dashboard vacío | Usuario nuevo llega al dashboard con `launch` en DRAFT. Identidad visual respetada. |
| **2. IA de Oferta y Avatar** | 3-4 | Al terminar onboarding, Oferta (8 bloques) + Avatar generados por IA en 30-60s | "Momento wow" — contenido redactado según metodología del curso |
| **3. Landing Captación publicable** | 5-6 | Usuario publica landing real y capta leads | **MVP cerrado. Ya vale dinero.** Leads aparecen en CRM + email bienvenida. |
| **4. Email Marketing completo** | 7-8 | 23 emails en editor visual + envío automático | Timing relativo al evento calculado correctamente |
| **5. WhatsApp + Encuestas** | 9-11 | Conexión QR <60s + secuencia 28-35 msgs + warmup + encuestas | La fase técnicamente más compleja. Diferencial #3. |
| **6. Módulos restantes** | 12-14 | Sales Page, Slides (Gamma-like), Ventas/Pagos, Calendario, Pipeline | Producto completo descrito operativo |

---

## 11. Variables de entorno

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=       # solo backend

# Anthropic (IA)
ANTHROPIC_API_KEY=

# Resend (emails)
RESEND_API_KEY=
RESEND_FROM_EMAIL=hola@wildslaunch.es

# Polar (pagos)
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=

# Evolution API (WhatsApp)
EVOLUTION_API_URL=https://evolution.wildslaunch.es
EVOLUTION_API_KEY=

# Calendly
CALENDLY_CLIENT_ID=
CALENDLY_CLIENT_SECRET=

# App
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_WILDCARD_DOMAIN=wildslaunch.es
```

Nunca commitear. Dev en `.env.local`, prod en Vercel Dashboard.

---

## 12. Cuándo preguntar a Anha vs decidir

**Preguntar siempre antes de:**
- Introducir dependencia no listada en sección 8
- Cambiar base de datos, pagos, emails o WhatsApp
- Modificar paleta de colores o fuentes
- Añadir/eliminar features no descritas en este doc
- Modificar prompts ya validados
- Tocar archivos de `docs/Metodologia/` (solo lectura)

**Decidir tú en:**
- Refactors internos sin cambio de API pública
- Nombres de variables/funciones privadas
- Extracción de componentes reutilizables
- Optimizaciones de performance
- Logs, manejo errores, tests adicionales
- Qué skill V4 usar entre opciones equivalentes

---

## 13. Convenciones de código

Heredadas de SaaS Factory V4:
- Archivos máx 500 líneas, funciones máx 50 líneas
- `camelCase` variables/funciones, `PascalCase` componentes, `kebab-case` archivos
- NUNCA `any` → usar `unknown`
- SIEMPRE validar inputs con Zod
- SIEMPRE RLS en tablas Supabase
- NUNCA secrets en código

Añadidas para WildsLaunch:
- **Commits en español** convencional: `feat: añadir prompt de headline`, `fix: corregir cálculo de relative_day`
- **Nombres de negocio en español** (`Oferta`, `Avatar`, `Lanzamiento`); técnicos en inglés (`status`, `metadata`)
- **Comentarios en español** dentro de los prompts de IA

**Pre-commit:**
```bash
npm run typecheck      # 0 errores
npm run lint           # 0 errores
npx playwright test    # verde si aplica
```

Y actualizar `.claude/memory/MEMORY.md` al cerrar sesión.

---

## 14. Diccionario (términos del dominio)

- **Lanzamiento** — instancia completa del producto a vender con sus activos (Oferta, Avatar, Landings, Emails, WhatsApp, Slides). Un usuario puede tener varios; solo uno es el "activo".
- **Oferta** — paquete de 8 bloques que describe qué se vende, a quién y por qué.
- **Avatar** — Cliente Ideal (a quién le hablas) + Tu Autoridad (por qué deben escucharte).
- **Evento / Directo** — webinar en vivo que dispara la venta. Eje temporal de todo el lanzamiento.
- **Carrito** — ventana de días en que el producto está disponible (3/5/7).
- **Calentamiento** — fase D-3 a D-1 antes del evento.
- **Cierre** — últimas 48h antes de cerrar el carrito. Pico de ventas predicho 40-60%.
- **Método / Ciclo 11.10K** — metodología del curso que alimenta todos los prompts.
- **Warmup** — período de 10 días donde se sube gradualmente el volumen de WhatsApp (20 → 150 msg/día) para no quemar el número.

---

**Fin del documento.**
**Próximo paso:** ejecutar skill `primer` al arrancar la siguiente sesión + iniciar **Fase 1** (skill `add-login` + tablas Supabase base).
