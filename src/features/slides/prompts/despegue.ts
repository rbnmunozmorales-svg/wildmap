// Prompt parcial para los slides de la fase Despegue. La generación real
// se hace en services/generateDeck.ts en una sola llamada batched, pero
// este archivo conserva el "ADN" textual de la fase para el system prompt.

export const DESPEGUE_GUIDELINES = `FASE DESPEGUE — Objetivos:
· Conectar emocionalmente con la audiencia desde la primera diapositiva.
· Definir los problemas reales del avatar y sus consecuencias futuras.
· Filtrar a quién va dirigido y a quién no.
· Generar hype y compromiso para que se queden hasta el final.
· Construir autoridad mediante la historia personal del creador (gancho → crisis → clímax).

Tono: confesional, primera persona, párrafos cortos, frases con ritmo.
Cada slide debe ser visualmente limpio: 1 idea principal + 1-2 frases máx.`
