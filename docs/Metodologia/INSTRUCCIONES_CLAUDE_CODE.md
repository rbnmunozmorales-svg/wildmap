# INSTRUCCIONES PARA CLAUDE CODE
## Email Marketing - Implementación en WildsLaunch

---

## 1. ESTRUCTURA DE CARPETAS

```
src/
├── prompts/
│   ├── email-marketing/
│   │   ├── index.ts (función principal)
│   │   ├── asuntos.ts (generador de asuntos)
│   │   ├── hooks.ts (generador de hooks emocionales)
│   │   ├── fases.ts (estructura de fases)
│   │   └── templates.ts (templates por fase)
│   └── docs/
│       ├── METODOLOGIA_EMAIL_MARKETING_WILDSLAUNCH.md
│       ├── CATALOGO_23_EMAILS_EL_METODO.md
│       └── INSTRUCCIONES_PARA_CLAUDE_CODE.md
├── types/
│   └── email.ts (tipos TypeScript para emails)
└── utils/
    └── emailGenerator.ts (funciones auxiliares)
```

---

## 2. TIPOS TYPESCRIPT

```typescript
// src/types/email.ts

export interface EmailGenerationInput {
  nombreEvento: string;
  fechaEvento: Date;
  diasCarritoAbierto: number; // ej: 6
  diasCierre: number; // ej: 8
  precioFinal: number;
  precioAnchor: number;
  regaloBloqueado: string;
  historiadorPrincipal: string;
  historiasExito: {
    nombre: string;
    cantidad: string; // ej: "+11.000€"
    cita: string;
  }[];
  objecionesPrincipales: string[];
  nombreCreador: string;
  aplicacionIAOBonus: string;
  enlaceWhatsApp: string;
  garantia: string;
  avatarDescripcion: string;
}

export interface Email {
  numero: number;
  fase: "precalentamiento" | "evento" | "carrito" | "cierre";
  diasDesdeLanzamiento: number; // relativo
  asunto: string;
  vistaPrevia: string;
  cuerpo: string;
  cta: string;
  tipo: EmailType;
  timing?: string; // ej: "mañana de madrugada"
}

export type EmailType = 
  | "urgencia" 
  | "social-proof" 
  | "objecion-handling" 
  | "hype" 
  | "escasez" 
  | "empatia" 
  | "onboarding" 
  | "friccion";
```

---

## 3. FUNCIÓN PRINCIPAL — GENERADOR DE FLUJO

```typescript
// src/prompts/email-marketing/index.ts

import Anthropic from "@anthropic-ai/sdk";
import { EmailGenerationInput, Email } from "../../types/email";

const client = new Anthropic();

export async function generateEmailSequence(
  input: EmailGenerationInput
): Promise<Email[]> {
  // 1. Generar estructura de 23 emails
  const structure = generateEmailStructure(input);

  // 2. Para cada email, llamar a Claude con prompt especializado
  const emails: Email[] = [];

  for (const emailSpec of structure) {
    const email = await generateSingleEmail(emailSpec, input);
    emails.push(email);
  }

  return emails;
}

function generateEmailStructure(input: EmailGenerationInput) {
  // Estructura relativa
  const structure = [
    // FASE 1
    {
      numero: 1,
      fase: "precalentamiento",
      diasDesdeLanzamiento: -3,
      tipo: "urgencia",
      objetivo: "Atacar objeción principal: 'veré la grabación después'"
    },
    {
      numero: 2,
      fase: "precalentamiento",
      diasDesdeLanzamiento: -2,
      tipo: "friccion",
      objetivo: "Crear descargable bloqueado con contraseña"
    },
    // FASE 2 (9 emails en 4 días)
    {
      numero: 3,
      fase: "evento",
      diasDesdeLanzamiento: 0,
      tipo: "social-proof",
      timing: "7 AM"
    },
    // ... (completo en codigo real)
    // FASE 3 (6 emails en 6 días)
    // FASE 4 (6 emails en 8 días)
  ];

  return structure;
}

async function generateSingleEmail(
  spec: any,
  input: EmailGenerationInput
): Promise<Email> {
  const systemPrompt = `Eres un experto en email marketing de lanzamientos digitales.
Tu tarea es generar un email siguiendo EXACTAMENTE la metodología de "El Método" de Emprendimiento Salvaje.

RESTRICCIONES CRÍTICAS:
1. El asunto NUNCA debe parecer spam. Sin "URGENTE" genérico, sin emojis spam, sin "GRATIS".
2. El asunto debe seguir UNO de estos patrones:
   - Pregunta directa: "¿Dónde estás?, No te vemos"
   - Frase incompleta: "Me gustaría no tener que decirte esto pero..."
   - Curiosidad: "Me han enviado un audio, mira"
   - Número: "6 para 6" (SOLO si es escasez real)
   - Empatía: "Que putada..."
   - Narración: "La última vez la grabación falló"

3. El cuerpo DEBE ser:
   - 150-300 palabras
   - Párrafos cortos (1-3 líneas máximo)
   - Tone conversacional, 1ra persona
   - Historia → Enseñanza → Aplicación
   - Siempre con CTA clara

4. Para ESTA FASE (${spec.fase}), el propósito es: ${spec.objetivo}
5. Mantén la voz de ${input.nombreCreador}, creador del evento.
6. El avatar es: ${input.avatarDescripcion}
7. Objeciones principales a tocar (si corresponde a fase): ${input.objecionesPrincipales.join(", ")}`;

  const userPrompt = `Genera el EMAIL ${spec.numero} (${spec.tipo}) para la FASE ${spec.fase}.

CONTEXTO DEL LANZAMIENTO:
- Evento: ${input.nombreEvento}
- Fecha evento: ${input.fechaEvento.toLocaleDateString("es-ES")}
- Precio final: ${input.precioFinal}€
- Precio anchor: ${input.precioAnchor}€
- Regalo bloqueado: ${input.regaloBloqueado}
- Historia principal del dolor: ${input.historiadorPrincipal}
- Aplicación/Bonus especial: ${input.aplicacionIAOBonus}
- Garantía: ${input.garantia}
- Enlace WhatsApp: ${input.enlaceWhatsApp}

TESTIMONIOS DISPONIBLES (si esta fase lo requiere):
${input.historiasExito.map(h => `- ${h.nombre}: "${h.cita}" (${h.cantidad})`).join("\n")}

REQUISITOS ESPECÍFICOS PARA ESTE EMAIL:
- Tipo: ${spec.tipo}
- Objetivo: ${spec.objetivo}
- Días desde lanzamiento: ${spec.diasDesdeLanzamiento}

RESPONDE EN JSON VÁLIDO:
{
  "asunto": "texto del asunto (máx 60 caracteres)",
  "vistaPrevia": "texto que aparece en bandeja (máx 50 caracteres)",
  "cuerpo": "cuerpo del email en HTML/texto plano (150-300 palabras)",
  "cta": "texto del botón CTA (ej: 'Quiero mi acceso')"
}`;

  const response = await client.messages.create({
    model: "claude-opus-4-6", // Usar modelo potente
    max_tokens: 1000,
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: userPrompt,
      },
    ],
  });

  // Parsear respuesta JSON
  const content = response.content[0];
  if (content.type !== "text") throw new Error("Response is not text");

  const emailData = JSON.parse(content.text);

  return {
    numero: spec.numero,
    fase: spec.fase,
    diasDesdeLanzamiento: spec.diasDesdeLanzamiento,
    asunto: emailData.asunto,
    vistaPrevia: emailData.vistaPrevia,
    cuerpo: emailData.cuerpo,
    cta: emailData.cta,
    tipo: spec.tipo,
    timing: spec.timing,
  };
}
```

---

## 4. PROMPTS ESPECIALIZADOS POR FASE

### FASE 1: Urgencia + Fricción

```
FASE 1 (Pre-evento, -3 a -2 días)
OBJETIVO: Generar urgencia de asistencia EN DIRECTO.
MECÁNICA: Email 1 ataca objeción ("veré la grabación"). Email 2 crea fricción (descargable bloqueado).

GENERADOR DE ASUNTOS (FASE 1):
Usa UNO de estos patrones:
- "La última vez [lo que falló]"
- "Tienes un regalo esperándote"
- "Me gustaría no tener que decirte esto pero..."
- "[NOMBRE_CREADOR], ¿hablamos?"

CONTENIDO EMAIL 1:
- Abre con historia real del dolor
- Amplifica el miedo ("Esas personas no vieron nada")
- Anticipa objeción interior ("la vocecita de siempre")
- Cierra con diferenciación (por qué SÍ vale asistir)
- CTA: Fecha/hora + WhatsApp

CONTENIDO EMAIL 2:
- Anuncia descargable exclusivo
- "Está bloqueado con contraseña. Solo en directo desvelaré la contraseña."
- Anuncia bonus especial (app IA, grabación, etc.)
- Crea FOMO sobre el bonus
- CTA: Descargar + Confirmar asistencia
```

### FASE 2: Hype + Venta en Vivo

```
FASE 2 (Evento, +0 a +3 días)
OBJETIVO: Mantener hype, dirigir a sesión en vivo, mostrar app/bonus en tiempo real.

DENSIDAD: 9 emails en 4 días (máxima)
TIMING: 7 AM (pre-evento), 10 AM (1h antes), 11 AM (durante), + diarios

PATRONES DE ASUNTOS:
- "Me han enviado un audio, mira" (UGC)
- "Esto no te lo esperabas pero..." (sorpresa)
- "¿Dónde estás?, No te vemos" (FOMO directo)
- "En 1 hora lo sabrás" (urgencia inmediata)
- "[EN DIRECTO] Cómo [resultado específico]" (durante venta en vivo)

CONTENIDO:
- Cada email mantiene el tono conversacional
- Usa testimonios de asistentes si es posible
- Introduce "anclas de precio sutiles" ("venderán 10.000€ en esto")
- Genera interactividad
- Recuerda sobre la app/bonus especial

ÚLTIMO EMAIL DE FASE (Email 11):
- Se envía DURANTE la sesión de venta en vivo
- Asunto: "[EN DIRECTO] Cómo vender tu formación"
- Refuerza lo que está pasando ahora
- CTA: Abrir chat en vivo, hacer pregunta, etc.
```

### FASE 3: Venta Directa + Objeciones

```
FASE 3 (Carrito abierto, +4 a +9 días)
OBJETIVO: Venta directa. Despejar objeciones. Prueba social.

DENSIDAD: 6 emails en 6 días (diario consistente)

MAPEO DE OBJECIONES A EMAILS:
Email 1: "¿Qué exactamente incluye?" → Email de contenidos
Email 2: "¿Funciona realmente?" → Email de testimonios
Email 3: "¿Qué pasa si no me funciona?" → Email de garantía
Email 4: "Es demasiado caro" → Email de precio + comparativa
Email 5-6: Escasez + últimas resistencias

PATRONES DE ASUNTOS:
- "Poco más que añadir que esto..." (soft sell)
- "Lo avisamos... y sucedió" (FOMO retrospectivo)
- "Que putada..." (empatía)
- "en serio vas a leer esto?" (pattern interrupt)

CONTENIDO:
- Cada email toca UNA objeción
- Usa números (testimonios con cifras: "+11.000€")
- Menciona precio anchor ("venderán 10.000€")
- Cierra con precio real (siempre < anchor)
```

### FASE 4: Cierre + Post-venta

```
FASE 4 (Cierre de carrito, +10 a +18 días)
OBJETIVO: Escasez real. Urgencia extrema. Bienvenida a compradores.

DENSIDAD: 6 emails en 8 días (aceleración en últimas 48h)

TIMELINE:
- Email 1: "Se acabó, cerramos en X días" (anuncio oficial)
- Emails 2-4: Días previos, 1 por día
- Emails 5-6: Últimas 48h, 2-4 horas aparte
- Email 7: POST-CIERRE para NO compradores (empatía)
- Email 8: POST-COMPRA para SÍ compradores (bienvenida + regalo)

PATRONES DE ASUNTOS:
- "Se acabó‼️ cerramos [NOMBRE]" (anuncio oficial)
- "Este correo no es APTO para todos" (filtrado)
- "Jamás pensé que escucharía esto" (último testimonio)
- "6 para 6" (número de plazas disponibles)
- "Lo siento," (empatía final)
- "ENHORABUENA" (bienvenida post-venta)
- "Regalo(s) no solicitado" (sorpresa post-venta)

MECANISMOS DE URGENCIA:
- Números explícitos ("6 plazas", "2 horas")
- Fechas/horas concretas ("cierra hoy a las 6:47 AM")
- Escasez REAL (se cierran realmente las inscripciones)

EMAILS POST-CIERRE:
- Email 7 (NO compradores): Empatía, "la próxima vez será diferente"
- Email 8 (SÍ compradores): Bienvenida + instrucciones + regalo sorpresa
```

---

## 5. INTEGRACIÓN CON WILDSLAUNCH

### Punto de entrada en flujo de lanzamiento

```typescript
// En /src/lib/launchService.ts

export async function generateLaunchAssets(launchData: LaunchData) {
  // ... otros assets (slides, landing, etc.)

  // Generar flujo de Email Marketing
  const emailInput: EmailGenerationInput = {
    nombreEvento: launchData.nombreEvento,
    fechaEvento: launchData.fechaEvento,
    diasCarritoAbierto: launchData.diasCarritoAbierto || 6,
    diasCierre: launchData.diasCierre || 8,
    precioFinal: launchData.precioFinal,
    precioAnchor: launchData.precioAnchor,
    regaloBloqueado: launchData.regaloBloqueado,
    historiadorPrincipal: launchData.historiador,
    historiasExito: launchData.testimonios,
    objecionesPrincipales: launchData.avatar.objeciones,
    nombreCreador: launchData.nombreCreador,
    aplicacionIAOBonus: launchData.bonusEspecial,
    enlaceWhatsApp: launchData.enlaceWhatsApp,
    garantia: launchData.garantia,
    avatarDescripcion: launchData.avatar.descripcion,
  };

  const emailSequence = await generateEmailSequence(emailInput);

  // Guardar en BD
  await saveLaunchEmails(launchData.id, emailSequence);

  // Crear flujo en Systeme.io (via API)
  await createSystemeioWorkflow(emailSequence, launchData);

  return emailSequence;
}
```

---

## 6. CHECKLIST DE CALIDAD

Antes de retornar cualquier email, validar:

```typescript
function validateEmail(email: Email): boolean {
  const checks = [
    { test: email.asunto.length <= 60, msg: "Asunto > 60 caracteres" },
    { test: !email.asunto.includes("URGENTE"), msg: "Asunto genérico 'URGENTE'" },
    { test: !email.asunto.includes("GRATIS"), msg: "Asunto contiene 'GRATIS'" },
    { test: !email.asunto.startsWith("Haz"), msg: "Asunto empieza con 'Haz clic'" },
    { test: /\d+/.test(email.cuerpo), msg: "Sin números o datos en cuerpo" },
    { test: email.cta.length > 5, msg: "CTA muy corta o vacía" },
    { test: email.cuerpo.split(" ").length >= 150, msg: "Email < 150 palabras" },
    { test: email.cuerpo.split(" ").length <= 300, msg: "Email > 300 palabras" },
  ];

  return checks.every(check => {
    if (!check.test) console.warn(`⚠️ Email #${email.numero}: ${check.msg}`);
    return check.test;
  });
}
```

---

## 7. NOTAS TÉCNICAS IMPORTANTES

1. **API de Claude**: Usa `claude-opus-4-6` para máxima calidad de emails
2. **Retries**: Implementar retry logic en caso de fallo de API
3. **Rate limiting**: Espaciar llamadas a Claude (máx 1 email/segundo)
4. **Caching**: Los templates de asuntos pueden cachearse por fase
5. **Personalización**: Insertar variables del lanzamiento en cada email
6. **Verificación**: Siempre validar estructura JSON antes de guardar

---

## 8. DEPLOYMENT

```bash
# Copiar archivos de metodología a project
cp METODOLOGIA_EMAIL_MARKETING_WILDSLAUNCH.md src/prompts/docs/
cp CATALOGO_23_EMAILS_EL_METODO.md src/prompts/docs/

# Crear carpeta de prompts
mkdir -p src/prompts/email-marketing

# Implementar funciones
# - src/prompts/email-marketing/index.ts
# - src/types/email.ts
# - src/utils/emailGenerator.ts

# Test
npm run test -- email-marketing.test.ts

# Deploy
npm run build && npm run deploy
```

---

**DOCUMENTO FINAL PARA CLAUDE CODE**
**Versión**: 1.0
**Última actualización**: 23 de Abril de 2026
**Autor**: Extracción de metodología de "El Método" — Emprendimiento Salvaje
