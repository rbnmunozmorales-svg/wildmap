import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { paleta, tipos, type PaginaCaptacion } from '@/features/captacion-web/tipos'

/**
 * LA POLÍTICA DE PRIVACIDAD DE CADA SALVAJE.
 *
 * Se escribe sola con cuatro datos suyos: quién responde, su
 * identificación fiscal, dónde está y a qué correo se le escribe. Todo
 * lo demás del texto es igual para cualquiera que recoja un nombre y
 * un correo en una página, así que preguntarlo sería hacerle perder el
 * tiempo.
 *
 * No es asesoramiento legal y en la página se dice: es el mínimo
 * honesto para no pedir que acepten algo que no existe.
 */
export default async function Privacidad({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.rpc('pagina_captacion', { p_slug: slug })
  const p = (Array.isArray(data) ? data[0] : null) as (PaginaCaptacion & {
    legal_nombre: string
    legal_id: string
    legal_pais: string
    legal_email: string
  }) | null
  if (!p) notFound()

  const c = paleta(p.colores)
  const f = tipos(p.fuentes)
  const responsable = p.legal_nombre || '[nombre del responsable]'
  const correo = p.legal_email || '[correo de contacto]'

  const bloques: { titulo: string; texto: string }[] = [
    {
      titulo: 'Quién es el responsable',
      texto: [
        responsable,
        p.legal_id && `con identificación fiscal ${p.legal_id}`,
        p.legal_pais && `con domicilio en ${p.legal_pais}`,
      ]
        .filter(Boolean)
        .join(', ') + `. Puedes escribir a ${correo} para cualquier cuestión sobre tus datos.`,
    },
    {
      titulo: 'Qué datos se recogen',
      texto:
        'Solo tu nombre y tu correo electrónico, los que escribes en el formulario de esta página. Nada más.',
    },
    {
      titulo: 'Para qué se usan',
      texto:
        `Para darte acceso al evento “${p.evento}”, avisarte de cuándo empieza y enviarte información relacionada con él. Si más adelante se te envían otras comunicaciones comerciales, podrás darte de baja en cualquiera de ellas.`,
    },
    {
      titulo: 'Por qué se pueden usar',
      texto:
        'Porque tú das tu consentimiento al enviar el formulario. Ese consentimiento lo puedes retirar cuando quieras, sin tener que dar explicaciones.',
    },
    {
      titulo: 'Cuánto tiempo se guardan',
      texto:
        'Mientras siga habiendo una relación o hasta que pidas que se borren. Cuando lo pidas, se borran.',
    },
    {
      titulo: 'Quién más los ve',
      texto:
        'Los proveedores necesarios para que esto funcione: el sistema donde se guardan los datos y el que envía los correos. Ninguno los usa para otra cosa, y no se venden ni se ceden a terceros.',
    },
    {
      titulo: 'Tus derechos',
      texto:
        `Puedes pedir acceso a tus datos, corregirlos, borrarlos, limitar su uso, llevártelos a otro sitio u oponerte a que se usen. Basta con escribir a ${correo}. Si crees que no se han tratado bien, puedes reclamar ante la autoridad de protección de datos de tu país.`,
    },
  ]

  return (
    <div
      className="min-h-screen px-6 py-20"
      style={{
        background: c.fondo,
        color: c.tinta,
        fontFamily: `"${f.cuerpo}", -apple-system, sans-serif`,
      }}
    >
      <link
        rel="stylesheet"
        href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.cuerpo)}:wght@400;700;900&display=swap`}
      />

      <div className="mx-auto max-w-[640px]">
        <Link
          href={`/${slug}`}
          className="text-[12.5px] font-semibold opacity-60 hover:opacity-100"
          style={{ color: c.principal }}
        >
          ← Volver
        </Link>

        <h1
          className="mt-8 text-[clamp(28px,4.5vw,40px)] font-bold leading-[1.15] tracking-[-0.02em]"
          style={{ fontFamily: `"${f.titulos}", Georgia, serif` }}
        >
          Política de privacidad
        </h1>

        <div className="mt-10 grid gap-9">
          {bloques.map((b) => (
            <section key={b.titulo}>
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.18em]"
                style={{ color: c.principal }}
              >
                {b.titulo}
              </h2>
              <p className="mt-2.5 text-[15px] leading-[1.8] opacity-80">{b.texto}</p>
            </section>
          ))}
        </div>

        <p className="mt-14 text-[12px] leading-[1.7] opacity-45">
          Este texto es el mínimo honesto para una página que solo recoge un
          nombre y un correo. No sustituye al criterio de un asesor legal.
        </p>
      </div>
    </div>
  )
}
