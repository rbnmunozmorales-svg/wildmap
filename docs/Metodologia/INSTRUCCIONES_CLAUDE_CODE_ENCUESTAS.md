# INSTRUCCIONES PARA CLAUDE CODE
## Encuestas del Lanzamiento — Implementación en WildsLaunch

---

## 1. ESTRUCTURA DE CARPETAS

```
src/
├── prompts/
│   └── surveys/
│       ├── index.ts                 (función principal generadora)
│       ├── avatarSegmentation.ts    (encuesta avatar)
│       ├── painPointDeepDive.ts     (encuesta dolor/sistemas)
│       ├── commitmentCheck.ts       (encuesta compromiso)
│       └── validators.ts            (checklist de calidad)
├── docs/
│   ├── METODOLOGIA_ENCUESTAS_WILDSLAUNCH.md
│   ├── CATALOGO_ENCUESTAS_EL_METODO.md
│   └── INSTRUCCIONES_CLAUDE_CODE_ENCUESTAS.md
├── types/
│   └── surveys.ts                   (tipos TypeScript)
├── services/
│   ├── surveyDispatcher.ts          (envío vía whatsapp-web.js)
│   └── surveyResultsAnalyzer.ts     (análisis de resultados)
└── hooks/
    └── useSurveyResults.ts          (React hook para el dashboard)
```

---

## 2. TIPOS TYPESCRIPT

```typescript
// src/types/surveys.ts

export type SurveyType = 
  | 'avatar_segmentation'      // D-7 a D-3: identificar nivel del lead
  | 'pain_point_deep_dive'     // D-3 a D-2: validar necesidad de método
  | 'commitment_check'         // D-1: asegurar asistencia
  | 'custom';                  // Personalizada por el cliente

export interface SurveyGenerationInput {
  // Contexto del lanzamiento
  surveyType: SurveyType;
  fechaEvento: Date;
  diaRelativo: number;              // -7, -3, -1, etc.
  horaEnvio: string;                // "11:57"
  
  // Avatar del cliente final
  avatar: {
    nicho: string;                  // "coaches de salud holística"
    nivelPromedio: 'principiante' | 'intermedio' | 'avanzado' | 'mixto';
    doloresPrincipales: string[];   // Mín 3, máx 5
    deseosPrincipales: string[];    // Mín 3, máx 5
  };
  
  // Producto (solo relevante para pain_point_deep_dive)
  producto: {
    nombre: string;
    pilaresMetodo: string[];        // Los 3 pilares que se alinean con las opciones
  };
  
  // Tono
  tonoMarca: 'agresivo' | 'cercano' | 'místico' | 'profesional';
  
  // Opciones de generación
  opciones: {
    incluirTodosLosAnteriores?: boolean;  // Auto-true si surveyType === 'pain_point_deep_dive'
    numeroOpciones?: 3 | 4;               // Default: 3 para avatar, 4 para dolor
    idioma?: 'es' | 'en' | 'pt';          // Default: 'es'
  };
}

export interface SurveyOption {
  texto: string;                    // 8-15 palabras, primera persona
  funcionEstrategica: 'principiante' | 'intermedio' | 'avanzado' | 'dolor_especifico' | 'todos';
  sugerenciaVotoEsperado?: number;  // % esperado de votos (para analytics)
  etiquetaCRM: string;              // Tag que se aplica al lead si vota esta opción
}

export interface GeneratedSurvey {
  id: string;
  tipo: SurveyType;
  timingRelativo: {
    dia: number;
    hora: string;
    franjaHoraria: 'mañana' | 'mediodia' | 'tarde' | 'noche';
  };
  
  // Pipeline completo
  mensajePrevio: string;            // 1-2 líneas de contexto, 5-15 min antes
  mensajeIntroduccion: string;      // Justo antes de la encuesta
  
  // La encuesta en sí
  pregunta: string;                 // Máx 15 palabras, termina en "?"
  instrucciones: string;            // "Selecciona una opción o más."
  opciones: SurveyOption[];
  
  // Seguimiento
  mensajeRefuerzo: string;          // 2-4h después
  
  // Lógica de reacción basada en resultados
  reaccionesAutomaticas?: {
    siGanaPrincipiantes: string;    // Qué mensaje ajustar después
    siGanaIntermedios: string;
    siGanaAvanzados: string;
    siGanaTodosLosAnteriores: string;
  };
  
  // Metadata
  generadoEl: Date;
  versionMetodologia: string;
  notasGeneracion?: string[];
}

export interface SurveyResult {
  surveyId: string;
  fechaEnvio: Date;
  fechaCierre?: Date;
  totalVotos: number;
  respuestasPorOpcion: Array<{
    opcionTexto: string;
    votos: number;
    porcentaje: number;
    leadsIds: string[];             // IDs de los leads que votaron esta opción
  }>;
  opcionGanadora: string;
  avatarDominanteDetectado?: string;  // Inferido de los votos
  sugerenciasAjusteContenido?: string[];  // IA analiza y sugiere ajustes
}

export interface SurveyFlow {
  launchId: string;
  cliente: string;
  encuestas: GeneratedSurvey[];     // Normalmente 3 por lanzamiento
  generadoEl: Date;
  versionMetodologia: string;
}
```

---

## 3. PROMPT MAESTRO PARA CLAUDE

```typescript
// src/prompts/surveys/index.ts

export const SURVEY_MASTER_PROMPT = `
Eres el sistema de generación de encuestas estratégicas para lanzamientos 
digitales de WildsLaunch. Tu metodología se basa en el análisis de 4 encuestas 
reales del grupo "El Método" (Emprendimiento Salvaje), con 157 votos totales 
validados y una tasa de conversión probada.

OBJETIVO: Generar una encuesta estratégica EMBEBIDA en un pipeline completo 
de mensajes (contexto previo + encuesta + refuerzo posterior), lista para 
enviar vía WhatsApp o embebida en email.

ENTRADA DEL CLIENTE:
{input}

METODOLOGÍA OBLIGATORIA:

1. TIPOS DE ENCUESTA Y SUS REGLAS:

   a) AVATAR_SEGMENTATION (D-7 a D-3):
      - 3 o 4 opciones
      - Orden: Básico → Intermedio → Aspiracional
      - NUNCA incluir "Todos los anteriores"
      - Cada opción es una frase en primera persona
      - Las opciones deben corresponder a niveles REALES del nicho

   b) PAIN_POINT_DEEP_DIVE (D-3 a D-2):
      - 3 opciones específicas + 1 "Todos los anteriores" (OBLIGATORIO)
      - Cada opción describe un "sistema" o "habilidad" que el lead necesita
      - Las 3 opciones específicas DEBEN alinearse con los 3 pilares del producto
      - La opción "Todos los anteriores" es la que psicológicamente ganará
      - Esto justifica la necesidad de un método completo (high-ticket)

   c) COMMITMENT_CHECK (D-1):
      - 3 opciones EXACTAS (nunca 4)
      - Orden fijo: Positiva → Neutra → Negativa
      - Las opciones deben ser declaraciones públicas creíbles
      - Objetivo: Usar principio de consistencia de Cialdini

2. REGLAS DE FORMATO INVIOLABLES:
   - Pregunta: máximo 15 palabras, termina en "?"
   - Opciones: 8-15 palabras cada una, NUNCA 1-3 palabras
   - Cada opción en primera persona ("tengo", "ya doy", "quiero")
   - Sin jerga técnica (usar el lenguaje del avatar)
   - Sin mayúsculas en la pregunta (reservar mayúsculas para mensajes de refuerzo)

3. PIPELINE COMPLETO OBLIGATORIO:
   Cada encuesta incluye SIEMPRE 4 elementos:
   - mensajePrevio: 1-2 líneas que enmarcan (5-15 min antes)
   - mensajeIntroduccion: 1 línea inmediatamente antes ("Ahora dime, con total honestidad" o similar)
   - La encuesta
   - mensajeRefuerzo: 2-4h después, refuerza el valor del evento (no habla de la encuesta)

4. FÓRMULAS DE REDACCIÓN POR TIPO DE OPCIÓN:
   
   Para avatar:
   - Principiante: "Tengo [capital inicial] pero no sé [verbo acción + objetivo]"
   - Intermedio: "Ya [acción actual] pero quiero [siguiente nivel]"
   - Avanzado: "Ya [logro actual] y me gustaría [objetivo sofisticado]"
   
   Para dolor:
   - "Un sistema de [CATEGORIA] que [VERBO_ACCION] [RESULTADO_CONCRETO]"
   - Ejemplo: "Un sistema de contenido que atraiga a los seguidores correctos"
   
   Para compromiso:
   - Positiva: "Estoy deseando y estaré puntual"
   - Neutra: "[razón neutra] y estoy dudando si asistir"
   - Negativa: "No podré estar aunque me gustaría"

5. TONO SEGÚN tonoMarca:
   - agresivo: Preguntas directas, sin suavizar ("¿De verdad quieres…?")
   - cercano: Conversacional, con pausa emocional ("Déjame preguntarte algo…")
   - místico: Metafórico, apela a propósito ("¿Qué sientes que es tu siguiente paso?")
   - profesional: Estructurado, neutro ("¿En qué etapa de tu proyecto te encuentras?")

6. ALINEACIÓN CON PRODUCTO (para pain_point_deep_dive):
   Las 3 opciones específicas DEBEN ser los 3 pilares del producto que se 
   vende después. Ejemplo:
   - Si el producto enseña [captación + ventas + entrega], las opciones son:
     * "Un sistema de captación que…"
     * "Un sistema de ventas que…"
     * "Un sistema de entrega que…"

7. METADATA Y TAGS CRM:
   Cada opción debe tener una etiquetaCRM única y coherente:
   - "avatar_principiante" / "avatar_intermedio" / "avatar_avanzado"
   - "dolor_captacion" / "dolor_ventas" / "dolor_entrega" / "dolor_multiple"
   - "compromiso_alto" / "compromiso_dudoso" / "compromiso_bajo"

OUTPUT:
Objeto JSON con el schema GeneratedSurvey. Todos los campos obligatorios rellenos.
Incluir reaccionesAutomaticas con sugerencias de cómo ajustar el contenido 
siguiente según qué opción gane.

CHECKLIST FINAL (validar antes de devolver):
[ ] Pregunta de máximo 15 palabras y termina en "?"
[ ] Opciones en primera persona
[ ] 3 o 4 opciones según tipo
[ ] Si es pain_point_deep_dive → incluye "Todos los anteriores"
[ ] Las opciones se alinean con los pilares del producto (si aplica)
[ ] Pipeline completo (mensaje previo + intro + encuesta + refuerzo)
[ ] Tono coherente con tonoMarca
[ ] Cada opción tiene etiquetaCRM única
[ ] reaccionesAutomaticas cubiertas

EMPIEZA A GENERAR.
`;

export async function generateSurvey(
  input: SurveyGenerationInput
): Promise<GeneratedSurvey> {
  const prompt = SURVEY_MASTER_PROMPT.replace('{input}', JSON.stringify(input, null, 2));
  
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 3000,
    messages: [{ role: 'user', content: prompt }],
  });
  
  const survey = JSON.parse(extractJSON(response.content[0].text));
  
  return validateSurvey(survey);
}

// Generar las 3 encuestas del ciclo completo
export async function generateSurveyFlow(
  baseInput: Omit<SurveyGenerationInput, 'surveyType' | 'diaRelativo' | 'horaEnvio'>
): Promise<SurveyFlow> {
  const encuestas = await Promise.all([
    generateSurvey({
      ...baseInput,
      surveyType: 'avatar_segmentation',
      diaRelativo: -5,
      horaEnvio: '11:57',
    }),
    generateSurvey({
      ...baseInput,
      surveyType: 'pain_point_deep_dive',
      diaRelativo: -2,
      horaEnvio: '11:48',
    }),
    generateSurvey({
      ...baseInput,
      surveyType: 'commitment_check',
      diaRelativo: -1,
      horaEnvio: '15:28',
    }),
  ]);
  
  return {
    launchId: generateId(),
    cliente: baseInput.producto.nombre,
    encuestas,
    generadoEl: new Date(),
    versionMetodologia: 'v1.0-april-2026',
  };
}
```

---

## 4. ENVÍO VÍA WHATSAPP-WEB.JS

```typescript
// src/services/surveyDispatcher.ts

import { Client, Poll } from 'whatsapp-web.js';
import { GeneratedSurvey } from '../types/surveys';

export class SurveyDispatcher {
  constructor(private client: Client) {}
  
  async dispatchSurveyPipeline(
    groupId: string,
    survey: GeneratedSurvey,
    scheduling: {
      previoEnviadoEn: Date;
      encuestaEnviadaEn: Date;
      refuerzoEnviadoEn: Date;
    }
  ): Promise<{
    previoId?: string;
    encuestaId?: string;
    refuerzoId?: string;
  }> {
    const chat = await this.client.getChatById(groupId);
    
    // 1. Mensaje previo (5-15 min antes)
    await this.scheduleAt(scheduling.previoEnviadoEn, async () => {
      const sent = await chat.sendMessage(survey.mensajePrevio);
      return sent.id._serialized;
    });
    
    // 2. Intro + Encuesta (momento exacto)
    await this.scheduleAt(scheduling.encuestaEnviadaEn, async () => {
      // Primero el mensaje de introducción
      await chat.sendMessage(survey.mensajeIntroduccion);
      
      // Luego la encuesta nativa de WhatsApp
      const poll = new Poll(survey.pregunta, survey.opciones.map(o => o.texto), {
        allowMultipleAnswers: true,
      });
      const sent = await chat.sendMessage(poll);
      return sent.id._serialized;
    });
    
    // 3. Refuerzo (2-4h después)
    await this.scheduleAt(scheduling.refuerzoEnviadoEn, async () => {
      const sent = await chat.sendMessage(survey.mensajeRefuerzo);
      return sent.id._serialized;
    });
    
    return { /* ids */ };
  }
  
  private async scheduleAt(date: Date, fn: () => Promise<string>) {
    // Integrar con cron job / job queue (BullMQ recomendado)
    // ...
  }
}
```

---

## 5. ANÁLISIS DE RESULTADOS

```typescript
// src/services/surveyResultsAnalyzer.ts

import { SurveyResult, GeneratedSurvey } from '../types/surveys';

export class SurveyResultsAnalyzer {
  async analyzeResults(
    survey: GeneratedSurvey,
    votosBrutos: Array<{ opcionTexto: string; votos: number }>
  ): Promise<SurveyResult> {
    const totalVotos = votosBrutos.reduce((sum, v) => sum + v.votos, 0);
    
    const respuestas = votosBrutos.map(v => ({
      opcionTexto: v.opcionTexto,
      votos: v.votos,
      porcentaje: totalVotos > 0 ? (v.votos / totalVotos) * 100 : 0,
      leadsIds: [], // Populado desde el CRM
    }));
    
    const opcionGanadora = respuestas.reduce((max, r) => 
      r.votos > max.votos ? r : max
    );
    
    // Inferir avatar dominante
    const avatarDominante = this.inferAvatarFromWinner(survey, opcionGanadora);
    
    // Sugerencias de ajuste
    const sugerencias = await this.generateContentAdjustments(
      survey,
      opcionGanadora,
      respuestas
    );
    
    return {
      surveyId: survey.id,
      fechaEnvio: survey.timingRelativo.hora ? new Date() : new Date(),
      totalVotos,
      respuestasPorOpcion: respuestas,
      opcionGanadora: opcionGanadora.opcionTexto,
      avatarDominanteDetectado: avatarDominante,
      sugerenciasAjusteContenido: sugerencias,
    };
  }
  
  private inferAvatarFromWinner(
    survey: GeneratedSurvey,
    ganadora: { opcionTexto: string }
  ): string | undefined {
    const opcionEncontrada = survey.opciones.find(o => o.texto === ganadora.opcionTexto);
    return opcionEncontrada?.funcionEstrategica;
  }
  
  private async generateContentAdjustments(
    survey: GeneratedSurvey,
    ganadora: any,
    todas: any[]
  ): Promise<string[]> {
    // Llamar a Claude para sugerir ajustes al contenido siguiente
    // basado en qué opción ganó
    
    const prompt = `
    La encuesta "${survey.pregunta}" ha cerrado con estos resultados:
    ${todas.map(r => `- ${r.opcionTexto}: ${r.votos} votos (${r.porcentaje.toFixed(1)}%)`).join('\n')}
    
    La opción ganadora es: "${ganadora.opcionTexto}"
    
    Sugiere 3 ajustes concretos al contenido posterior del lanzamiento 
    (emails, mensajes WhatsApp, slides del evento) para alinearlo con 
    este resultado. Devuelve un array JSON de strings.
    `;
    
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 500,
      messages: [{ role: 'user', content: prompt }],
    });
    
    return JSON.parse(extractJSON(response.content[0].text));
  }
}
```

---

## 6. VALIDADORES

```typescript
// src/prompts/surveys/validators.ts

import { GeneratedSurvey } from '../../types/surveys';

export function validateSurvey(survey: GeneratedSurvey): GeneratedSurvey {
  const warnings: string[] = [];
  
  // 1. Validar pregunta
  const palabrasPregunta = survey.pregunta.split(/\s+/).length;
  if (palabrasPregunta > 15) {
    warnings.push(`Pregunta demasiado larga: ${palabrasPregunta} palabras (máx 15)`);
  }
  if (!survey.pregunta.trim().endsWith('?')) {
    warnings.push('La pregunta no termina con "?"');
  }
  
  // 2. Validar número de opciones
  const n = survey.opciones.length;
  if (survey.tipo === 'pain_point_deep_dive' && n !== 4) {
    warnings.push(`pain_point_deep_dive debe tener 4 opciones (tiene ${n})`);
  }
  if (survey.tipo === 'avatar_segmentation' && (n < 3 || n > 4)) {
    warnings.push(`avatar_segmentation debe tener 3 o 4 opciones (tiene ${n})`);
  }
  if (survey.tipo === 'commitment_check' && n !== 3) {
    warnings.push(`commitment_check debe tener 3 opciones (tiene ${n})`);
  }
  
  // 3. Validar largo de opciones
  survey.opciones.forEach((opt, i) => {
    const palabras = opt.texto.split(/\s+/).length;
    if (palabras < 6) {
      warnings.push(`Opción #${i+1} muy corta: "${opt.texto}" (${palabras} palabras, mín 6)`);
    }
    if (palabras > 18) {
      warnings.push(`Opción #${i+1} muy larga: ${palabras} palabras (máx 18)`);
    }
  });
  
  // 4. "Todos los anteriores" solo en pain_point_deep_dive
  const tieneTodos = survey.opciones.some(o => 
    o.texto.toLowerCase().includes('todos los anteriores')
  );
  if (survey.tipo === 'pain_point_deep_dive' && !tieneTodos) {
    warnings.push('pain_point_deep_dive debe incluir "Todos los anteriores"');
  }
  if (survey.tipo !== 'pain_point_deep_dive' && tieneTodos) {
    warnings.push('"Todos los anteriores" solo se usa en pain_point_deep_dive');
  }
  
  // 5. Pipeline completo
  if (!survey.mensajePrevio) warnings.push('Falta mensajePrevio');
  if (!survey.mensajeIntroduccion) warnings.push('Falta mensajeIntroduccion');
  if (!survey.mensajeRefuerzo) warnings.push('Falta mensajeRefuerzo');
  
  // 6. EtiquetasCRM únicas
  const etiquetas = survey.opciones.map(o => o.etiquetaCRM);
  const duplicadas = etiquetas.filter((e, i) => etiquetas.indexOf(e) !== i);
  if (duplicadas.length > 0) {
    warnings.push(`etiquetasCRM duplicadas: ${duplicadas.join(', ')}`);
  }
  
  if (warnings.length > 0) {
    console.warn('⚠️ Validación Survey:', warnings);
    survey.notasGeneracion = [...(survey.notasGeneracion || []), ...warnings];
  }
  
  return survey;
}
```

---

## 7. EJEMPLO DE USO END-TO-END

```typescript
// Ejemplo: cliente genera las 3 encuestas de su lanzamiento

const baseInput = {
  fechaEvento: new Date('2026-06-20T11:00:00'),
  
  avatar: {
    nicho: 'coaches de salud holística',
    nivelPromedio: 'mixto',
    doloresPrincipales: [
      'no saben captar clientes con regularidad',
      'sesiones sueltas sin estructura',
      'quemados del 1 a 1',
    ],
    deseosPrincipales: [
      'tener agenda llena de clientes de alto valor',
      'construir programas grupales',
      'libertad de tiempo',
    ],
  },
  
  producto: {
    nombre: 'Consulta Escalable',
    pilaresMetodo: [
      'captación sistemática via contenido',
      'ventas por llamadas estructuradas',
      'entrega grupal escalable',
    ],
  },
  
  tonoMarca: 'cercano' as const,
  
  opciones: {
    numeroOpciones: 4 as const,
    idioma: 'es' as const,
  },
};

// Genera las 3 encuestas del ciclo
const surveyFlow = await generateSurveyFlow(baseInput);

// surveyFlow.encuestas[0] → Avatar (D-5)
// surveyFlow.encuestas[1] → Dolor (D-2)
// surveyFlow.encuestas[2] → Compromiso (D-1)

// Programar envío
const dispatcher = new SurveyDispatcher(whatsappClient);
for (const encuesta of surveyFlow.encuestas) {
  const fechaBase = new Date(baseInput.fechaEvento);
  fechaBase.setDate(fechaBase.getDate() + encuesta.timingRelativo.dia);
  const [h, m] = encuesta.timingRelativo.hora.split(':').map(Number);
  
  await dispatcher.dispatchSurveyPipeline(groupId, encuesta, {
    previoEnviadoEn: new Date(fechaBase.setMinutes(m - 10)),
    encuestaEnviadaEn: new Date(fechaBase.setMinutes(m)),
    refuerzoEnviadoEn: new Date(fechaBase.setHours(h + 3)),
  });
}

// Cuando termine la encuesta, analizar resultados
const analyzer = new SurveyResultsAnalyzer();
const result = await analyzer.analyzeResults(encuesta1, votosDesdeCRM);

console.log(`Avatar dominante: ${result.avatarDominanteDetectado}`);
console.log(`Ajustes sugeridos:`, result.sugerenciasAjusteContenido);
```

---

## 8. INTEGRACIÓN CON OTROS MÓDULOS

### 8.1 Con "Mi Lanzamiento"

Los inputs del avatar y producto se heredan automáticamente del módulo "Mi Lanzamiento" del cliente. No hay que volver a pedirlos.

### 8.2 Con WhatsApp Marketing

Las encuestas se insertan en el flujo de WhatsApp en los slots D-5, D-2, D-1. El módulo de WhatsApp debe reservar esos slots y no generar mensajes propios en esas horas.

### 8.3 Con Email Marketing

Después de cada encuesta (2-24h), los emails posteriores se ajustan según el resultado. Ejemplo:
- Si ganan principiantes → los emails usan lenguaje "desde cero"
- Si gana "Todos los anteriores" → los emails enfatizan que el método es "completo"

### 8.4 Con Slides del Evento

El contenido de los slides se ajusta automáticamente según el avatar dominante detectado. Los slides tienen variables `{ejemplo_para_avatar}` que se reemplazan con el caso correcto.

### 8.5 Con el CRM

Cada voto genera una etiqueta en el lead. El CRM permite después:
- Filtrar leads por etiqueta (ej: todos los que votaron "avatar_principiante")
- Generar segmentaciones dinámicas para mensajes 1 a 1 posteriores
- Calcular métricas: ¿qué % de cada avatar convierte al final?

---

## 9. TESTS UNITARIOS RECOMENDADOS

```typescript
// tests/surveys.test.ts

describe('Survey Generator', () => {
  it('genera encuesta avatar con 3-4 opciones', async () => {
    const survey = await generateSurvey({
      surveyType: 'avatar_segmentation',
      ...mockInput,
    });
    expect(survey.opciones.length).toBeGreaterThanOrEqual(3);
    expect(survey.opciones.length).toBeLessThanOrEqual(4);
  });
  
  it('pain_point_deep_dive SIEMPRE incluye "Todos los anteriores"', async () => {
    const survey = await generateSurvey({
      surveyType: 'pain_point_deep_dive',
      ...mockInput,
    });
    const tieneTodos = survey.opciones.some(o => 
      o.texto.toLowerCase().includes('todos los anteriores')
    );
    expect(tieneTodos).toBe(true);
  });
  
  it('commitment_check SIEMPRE tiene 3 opciones', async () => {
    const survey = await generateSurvey({
      surveyType: 'commitment_check',
      ...mockInput,
    });
    expect(survey.opciones.length).toBe(3);
  });
  
  it('pregunta termina en "?"', async () => {
    const survey = await generateSurvey(mockInput);
    expect(survey.pregunta.trim()).toMatch(/\?$/);
  });
  
  it('opciones en primera persona', async () => {
    const survey = await generateSurvey(mockInput);
    survey.opciones.forEach(opt => {
      const startsInFirstPerson = /^(Tengo|Ya|Quiero|Necesito|No)/i.test(opt.texto.trim());
      expect(startsInFirstPerson).toBe(true);
    });
  });
  
  it('pipeline completo (previo + intro + refuerzo)', async () => {
    const survey = await generateSurvey(mockInput);
    expect(survey.mensajePrevio).toBeTruthy();
    expect(survey.mensajeIntroduccion).toBeTruthy();
    expect(survey.mensajeRefuerzo).toBeTruthy();
  });
});
```

---

## 10. CHECKLIST DE IMPLEMENTACIÓN

### Backend (prioridad alta)
- [ ] Crear tipos TypeScript en `src/types/surveys.ts`
- [ ] Implementar `generateSurvey()` con el prompt maestro
- [ ] Implementar `generateSurveyFlow()` para generar las 3 encuestas del ciclo
- [ ] Implementar `SurveyDispatcher` con whatsapp-web.js Poll
- [ ] Implementar `SurveyResultsAnalyzer` con sugerencias de IA
- [ ] Implementar validadores completos
- [ ] Tests unitarios (cobertura ≥80%)

### Frontend (dashboard WildsLaunch)
- [ ] Vista de las 3 encuestas generadas con edición inline
- [ ] Dashboard de resultados por encuesta (gráfico de barras + porcentajes)
- [ ] Visualización de avatar dominante detectado
- [ ] Panel de "Sugerencias de ajuste" con botón para aplicar automáticamente
- [ ] Comparativa histórica entre lanzamientos del mismo cliente

### Integraciones
- [ ] Conectar con módulo "Mi Lanzamiento" (inputs auto-rellenados)
- [ ] Reservar slots en el flujo de WhatsApp para las encuestas
- [ ] Propagar resultados a Email Marketing (ajustar subject/copy)
- [ ] Propagar resultados al generador de Slides del Evento
- [ ] Aplicar etiquetas CRM automáticamente cuando un lead vota

---

## 11. ROADMAP V2

### Prioritario
- [ ] A/B testing de wording de opciones (2 versiones, ver cuál genera más votos)
- [ ] Detección automática de "opción huérfana" (opción que nunca recibe votos → sugerir reemplazarla)
- [ ] Comparativa entre lanzamientos del mismo cliente (evolución del avatar)

### Medio plazo
- [ ] Encuestas post-evento (qué funcionó, qué no)
- [ ] Encuestas al comprador (motivo de compra real)
- [ ] Encuestas al no-comprador (motivo de no-compra)

### Largo plazo
- [ ] Modelo predictivo: dado un avatar, predecir qué opción ganará antes de lanzarla
- [ ] Sugerencia automática de opciones basada en leads históricos del cliente
- [ ] Encuestas adaptativas (la 2ª opción cambia según lo que votó en la 1ª)

---

**Fin del documento de instrucciones**
**Versión 1.0** — Abril 2026
**Listo para Claude Code**
