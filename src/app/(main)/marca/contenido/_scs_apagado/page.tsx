import { getBrainResumen, getUltimasSemanas } from '@/features/marca/scs/acciones'
import { PanelSCS } from '@/features/marca/components/scs/PanelSCS'

export const dynamic = 'force-dynamic'
// Generar la semana entera es una sola llamada larga al modelo, medida
// en 36 s con 41 piezas de brain. Sin esto, Vercel corta antes y el
// boton se queda girando sin decir nada.
export const maxDuration = 60

/**
 * SCS · Sistema de Contenido Salvaje.
 *
 * Vive dentro de Marca -> Contenido. La pagina de arriba
 * (`SistemaContenido`) sigue existiendo para la frecuencia semanal, esto
 * es el paso siguiente: quien ya sabe cuantas piezas hace, aqui decide
 * QUE dice cada semana.
 */
export default async function SCSPage() {
  const [brain, semanas] = await Promise.all([
    getBrainResumen(),
    getUltimasSemanas(),
  ])

  return <PanelSCS brainInicial={brain} semanasIniciales={semanas} />
}
