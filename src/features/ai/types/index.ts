import { z } from 'zod'

/**
 * Contexto común que reciben todos los prompts.
 *
 * Separa limpiamente EVENTO (captación gratis) de PRODUCTO (lo que se vende):
 * - Prompts de LANDING DE CAPTACIÓN → usan event_* + nombre_proyecto + tono + colores
 * - Prompts de OFERTA y SALES PAGE → usan producto_* + resultado_prometido + que_incluye
 * - Prompts de AVATAR → usan el cliente del producto
 * - Prompts de EMAILS → mezclan ambos según la fase
 *
 * Todos los campos (salvo profile_type + nombre_proyecto) son opcionales.
 */
export const launchContextSchema = z.object({
  profile_type: z.enum(['sonador', 'lanzador']),
  nombre_proyecto: z.string(),

  // Evento (captación gratuita)
  event_name: z.string().optional(),
  event_promise: z.string().optional(),
  event_duration_days: z.number().optional(),
  event_date: z.string().optional(),
  event_format: z
    .enum(['taller_live', 'masterclass', 'reto', 'webinar', 'workshop', 'sesion_live'])
    .optional(),
  event_transformation: z.string().optional(),
  event_takeaways: z.array(z.string()).optional(),
  event_why_attend: z.string().optional(),
  event_modules: z
    .array(
      z.object({
        day: z.number(),
        title: z.string(),
        description: z.string(),
      })
    )
    .optional(),

  // Producto (lo que se vende)
  producto_tipo: z.string().optional(),
  producto_nombre: z.string().optional(),
  resultado_prometido: z.string().optional(),
  para_quien: z.string().optional(),
  que_incluye: z.string().optional(),
  precio_final: z.number().optional(),
  precio_mensual: z.number().optional(),
  precio_early_bird: z.number().optional(),
  duracion_programa: z.string().optional(),
  periodicidad: z.string().optional(),
  num_sesiones: z.number().optional(),
  modalidad: z.string().optional(),
  num_plazas: z.number().optional(),

  // Comercial común
  cart_open_days: z.number().optional(),

  // Marca visual
  color_primario: z.string().optional(),
  color_secundario: z.string().optional(),
  tipografia: z.string().optional(),

  // Tono
  tono: z.string().optional(),

  // ADN de marca (Brand Book Salvaje) — sostiene toda la coherencia narrativa
  proposito: z.string().optional(),
  valores: z.array(z.string()).optional(),
  enemigo_comun: z.string().optional(),
  factor_x: z.string().optional(),

  // Para Soñador
  ikigai_summary: z.string().optional(),

  // Alias retrocompatibles con prompts existentes
  nicho: z.string().optional(),
  avatar_breve: z.string().optional(),

  // SU MARCA INTERNA.
  //
  // Lo que escribe en Marca · Marca interna. Sin esto, todo lo que
  // genera la IA suena a cualquiera del nicho: correcto y de nadie.
  marca_mensaje: z.string().optional(),
  marca_enemigo: z.string().optional(),
  marca_factor_x: z.string().optional(),
  /**
   * Cómo quiere que le perciban y qué valores defiende. Entraron el 23
   * sep 2026, cuando Marca interna pasó de cuatro piezas a cinco.
   * `marca_vision` se mantiene porque sigue leyéndose lo ya escrito de
   * quien tenga esa pieza guardada de antes.
   */
  marca_percepcion: z.string().optional(),
  marca_valores: z.string().optional(),
  marca_vision: z.string().optional(),
})

export type LaunchContext = z.infer<typeof launchContextSchema>
