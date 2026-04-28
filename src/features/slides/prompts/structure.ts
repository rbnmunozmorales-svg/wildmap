// Estructura canónica del deck — 42 slides en 4 fases.
// Basada en docs/Metodologia/PDF METODOLOGIA/6_11.10k - ESTRUCTURA de Evento.pdf
// y la spec aprobada en DOCUMENTO_CONJUNTO §2.10.

import type { SlidePhase } from '../types'

export interface PlannedSlide {
  position: number      // 1-indexed
  phase: SlidePhase
  function_label: string
  /** Brief para el LLM: qué tiene que conseguir este slide. */
  brief: string
}

export const DECK_PLAN: PlannedSlide[] = [
  // ─── DESPEGUE ─── (10 slides)
  { position: 1, phase: 'despegue', function_label: 'Bienvenida',
    brief: 'Slide de apertura con nombre del evento + titular principal + una línea de bienvenida emocional. Sin párrafos largos.' },
  { position: 2, phase: 'despegue', function_label: 'Interacción inicial',
    brief: 'Anécdota corta o pregunta abierta para conectar con la audiencia y captar atención. Crea contexto.' },
  { position: 3, phase: 'despegue', function_label: 'Avatar y hype',
    brief: 'Tipo "esto es para ti si... / esto NO es para ti si...". Filtra y genera identificación.' },
  { position: 4, phase: 'despegue', function_label: 'Problema y promesa',
    brief: 'El problema que supone NO saber esto + las consecuencias. Y luego la promesa: qué van a conseguir hoy.' },
  { position: 5, phase: 'despegue', function_label: 'Oportunidad y compromiso',
    brief: 'Por qué AHORA es el momento + pide compromiso para quedarse hasta el final.' },
  { position: 6, phase: 'despegue', function_label: 'Reglas del evento',
    brief: 'Estándares de comportamiento (atención, notas, off-distracciones) + crea hype del Vuelo (las 3 claves).' },
  { position: 7, phase: 'despegue', function_label: 'Historia personal: gancho y contexto',
    brief: 'Cómo era el creador antes. Vida normal, dolor del avatar reflejado en él.' },
  { position: 8, phase: 'despegue', function_label: 'Historia personal: crisis, búsqueda y conflicto',
    brief: 'El suceso determinante. Fracasos, búsquedas que no funcionaron. Pico emocional.' },
  { position: 9, phase: 'despegue', function_label: 'Historia personal: clímax y autoridad',
    brief: 'Qué consiguió. Cómo se siente hoy. Cifras o resultados concretos. Establece autoridad sin presumir.' },
  { position: 10, phase: 'despegue', function_label: 'Puente',
    brief: 'Conecta la historia del creador con lo que el avatar desea. Vincula sutilmente con el programa que se presentará al final.' },

  // ─── VUELO ─── (12 slides, 4 por clave)
  { position: 11, phase: 'vuelo', function_label: 'Intro Clave 1 — Nueva oportunidad',
    brief: 'Título grande con el nombre de la Clave 1. Promesa de lo que aprenderán en esta clave.' },
  { position: 12, phase: 'vuelo', function_label: 'Clave 1: Teoría',
    brief: 'Derriba creencias antiguas y presenta el método como una nueva oportunidad. Errores del viejo paradigma vs nuevo.' },
  { position: 13, phase: 'vuelo', function_label: 'Clave 1: Historia',
    brief: 'Historia real (cliente o propia) que ilustra la Clave 1 en acción. Con detalle sensorial.' },
  { position: 14, phase: 'vuelo', function_label: 'Clave 1: Ejercicio',
    brief: 'Mini-ejercicio para que el asistente aplique la clave AHORA. Incluye una ancla de precio sutil (ej. "esto solo vale el doble").' },

  { position: 15, phase: 'vuelo', function_label: 'Intro Clave 2 — Visualización del proceso',
    brief: 'Título grande Clave 2. Promesa: hoy verás CÓMO funciona el método paso a paso.' },
  { position: 16, phase: 'vuelo', function_label: 'Clave 2: Teoría',
    brief: 'Visualización del proceso. Metodología paso a paso explicada visualmente. Usa números o etapas.' },
  { position: 17, phase: 'vuelo', function_label: 'Clave 2: Historia',
    brief: 'Historia real de alguien aplicando este proceso. Antes / durante / después.' },
  { position: 18, phase: 'vuelo', function_label: 'Clave 2: Ejercicio',
    brief: 'El asistente se imagina aplicando la metodología. Ancla de precio media (más explícita).' },

  { position: 19, phase: 'vuelo', function_label: 'Intro Clave 3 — Falsas creencias',
    brief: 'Título grande Clave 3. Promesa: vamos a romper las creencias limitantes que te frenan.' },
  { position: 20, phase: 'vuelo', function_label: 'Clave 3: Teoría',
    brief: 'Derriba objeciones. Hace al asistente responsable. Muestra que sí puede.' },
  { position: 21, phase: 'vuelo', function_label: 'Clave 3: Historia',
    brief: 'Caso de éxito que destruye la principal objeción del avatar. Antes-después con números.' },
  { position: 22, phase: 'vuelo', function_label: 'Clave 3: Ejercicio',
    brief: 'Reflexión profunda + ancla de precio alta (cerca del precio real del programa).' },

  // ─── ATERRIZAJE ─── (14 slides)
  { position: 23, phase: 'aterrizaje', function_label: 'Historia de transición',
    brief: 'Conecta el contenido del Vuelo con la presentación de la oferta. "Lo que acabamos de ver es solo la punta del iceberg…".' },
  { position: 24, phase: 'aterrizaje', function_label: 'Pedir permiso',
    brief: 'El creador pide permiso a la audiencia para presentar su programa. Tono humilde, no pushy.' },
  { position: 25, phase: 'aterrizaje', function_label: 'Nombre del programa y destino',
    brief: 'Nombre del programa + qué van a conseguir (resultado final concreto y medible).' },
  { position: 26, phase: 'aterrizaje', function_label: 'Qué es y por qué es diferente',
    brief: 'Desapego del programa, apego al resultado. No hablar del producto, hablar de la transformación.' },
  { position: 27, phase: 'aterrizaje', function_label: 'Recordatorio del avatar',
    brief: 'Recordar dolores y deseos del avatar EN ESTE MOMENTO. Empatía total.' },
  { position: 28, phase: 'aterrizaje', function_label: 'Entregables desglosados',
    brief: 'Lista de módulos / sesiones / lo que incluye, cada uno con su beneficio específico.' },
  { position: 29, phase: 'aterrizaje', function_label: 'Bonus 1',
    brief: 'Qué es el bonus 1 + qué objeción específica elimina + valor percibido (precio si se vendiera por separado).' },
  { position: 30, phase: 'aterrizaje', function_label: 'Bonus 2',
    brief: 'Qué es el bonus 2 + qué objeción elimina + valor percibido.' },
  { position: 31, phase: 'aterrizaje', function_label: 'Precio',
    brief: 'Razonamiento lógico de valor. Comparativa con alternativas. Precio final destacado en grande.' },
  { position: 32, phase: 'aterrizaje', function_label: 'Bonus de acción rápida',
    brief: 'Bonus exclusivo solo para los que se inscriban HOY. Crea escasez y urgencia honestas.' },
  { position: 33, phase: 'aterrizaje', function_label: 'Garantía',
    brief: 'Elimina el riesgo de compra. Texto claro y sin letra pequeña.' },
  { position: 34, phase: 'aterrizaje', function_label: 'Repaso de todo lo incluido',
    brief: 'Resumen visual de TODO lo que reciben (programa + bonus + acción rápida + garantía). Refuerza el valor antes del CTA.' },
  { position: 35, phase: 'aterrizaje', function_label: 'CTA principal',
    brief: 'Instrucción clarísima de cómo comprar AHORA. URL, paso a paso, qué hacer.' },
  { position: 36, phase: 'aterrizaje', function_label: 'Resolución de dudas',
    brief: 'Última pasada de objeciones frecuentes en formato "¿Y si…?". Despeja dudas pendientes.' },

  // ─── CIERRE ─── (6 slides, alternando CTA y testimonio)
  { position: 37, phase: 'cierre', function_label: 'CTA recordatorio',
    brief: 'Recordatorio breve y directo. URL + acción.' },
  { position: 38, phase: 'cierre', function_label: 'Testimonio 1',
    brief: 'Cliente real con su transformación concreta. Antes-después con cifras.' },
  { position: 39, phase: 'cierre', function_label: 'CTA recordatorio',
    brief: 'Otra vuelta al CTA con micro-variación de copy.' },
  { position: 40, phase: 'cierre', function_label: 'Testimonio 2',
    brief: 'Otro cliente con perfil distinto al testimonio 1.' },
  { position: 41, phase: 'cierre', function_label: 'CTA recordatorio',
    brief: 'Tercer recordatorio del CTA, más urgente.' },
  { position: 42, phase: 'cierre', function_label: 'Cierre de poder',
    brief: 'Slide final con energía, claridad y urgencia para actuar AHORA. Una sola frase potente + URL.' },
]

export const DECK_TOTAL = DECK_PLAN.length
