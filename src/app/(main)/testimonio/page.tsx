import { miTestimonio, guardarTestimonio } from '@/features/testimonio/acciones'
import { PREGUNTAS, COMO_GRABAR } from '@/features/testimonio/preguntas'
import { Hoja } from '@/features/marca/components/Hoja'

export const dynamic = 'force-dynamic'

/**
 * TU TESTIMONIO.
 *
 * La última pantalla del camino, y la única que no es para ti: es para
 * el que viene detrás. Se escribe antes de grabar, porque un
 * testimonio grabado en frío sale genérico y uno escrito sale con la
 * escena, la cifra y la frase que se recuerda.
 */
export default async function TestimonioPage() {
  return (
    <Hoja
      bloque="Has llegado · Líder Salvaje"
      titulo="Cuenta cómo fue"
      entradilla="Superaste los diez mil. Eso es lo que prometía 11.10K y lo has hecho tú. Ahora queda una cosa, y no es para ti: es para quien está donde tú estabas hace unos meses y todavía no se atreve."
      aviso={COMO_GRABAR}
      secciones={PREGUNTAS.map((p) => ({
        id: p.id,
        numero: p.numero,
        titulo: p.titulo,
        objetivo: p.objetivo,
        claves: p.claves,
        cuidado: p.cuidado,
      }))}
      inicial={await miTestimonio()}
      alGuardar={guardarTestimonio}
    />
  )
}
