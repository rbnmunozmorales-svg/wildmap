import { cache } from 'react'
import { createClient } from './server'

/**
 * SI QUIEN MIRA ES ADMINISTRADOR.
 *
 * Lo decide la base de datos con `es_admin()`, no el navegador: aquí
 * solo se pregunta para abrir o cerrar lo que se ve. Aunque alguien
 * forzara la respuesta, las políticas de la base seguirían parándole.
 *
 * Vive fuera de cualquier módulo porque no es de ninguno: lo usan los
 * directos, para enseñar el formulario de subida, y los candados de la
 * formación, para que Rubén entre en todos los módulos sin tener que
 * cerrarlos uno a uno como un alumno.
 */
export const soyAdmin = cache(async (): Promise<boolean> => {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('es_admin')
  if (error) {
    console.error(`[permisos] no se pudo comprobar si es admin: ${error.message}`)
    return false
  }
  return data === true
})
