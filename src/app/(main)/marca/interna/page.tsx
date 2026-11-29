import { miMarcaInterna, guardarMarcaInterna } from '@/features/marca/acciones'
import { PIEZAS } from '@/features/marca/interna'
import { Hoja } from '@/features/marca/components/Hoja'

export const dynamic = 'force-dynamic'

/**
 * MARCA INTERNA.
 *
 * Lo que no se ve pero decide todo lo demás: a dónde llevas a la
 * gente, contra qué escribes y por qué te eligen a ti.
 */
export default async function InternaPage() {
  return (
    <Hoja
      bloque="Bloque 5 · Marca"
      titulo="Marca interna"
      entradilla="Lo que no se ve de tu marca y decide todo lo que sí se ve: el tono con el que hablas, contra qué escribes y por qué te eligen a ti."
      secciones={PIEZAS.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        objetivo: p.para,
        claves: p.claves,
        marcador: p.ejemplo,
      }))}
      inicial={await miMarcaInterna()}
      alGuardar={guardarMarcaInterna}
      volver={{ texto: 'Ir a tu marca externa', ruta: '/marca/branding' }}
    />
  )
}
