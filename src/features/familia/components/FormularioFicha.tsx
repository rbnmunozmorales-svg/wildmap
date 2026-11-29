'use client'

import { useCallback, useRef, useState, useTransition } from 'react'
import { textoDelEstado, useGuardadoSolo } from '@/shared/hooks/useGuardadoSolo'
import { guardarMiFicha } from '../actions'
import { subirFotoFicha } from '../subirFoto'
import { RecortarFoto } from './RecortarFoto'
import { MESES, type MiFicha } from '../tipos'

/**
 * MI FICHA.
 *
 * Corta a propósito. Todo lo que el sistema ya sabe (tu evento, tu
 * promesa, lo que has facturado, por dónde vas) NO se pregunta: sale
 * solo. Aquí solo lo que nadie más puede saber.
 *
 * Tampoco hay interruptores de privacidad. El que decide es el propio
 * dato: si escribes tu teléfono, la familia lo ve para escribirte; si
 * lo dejas vacío, no hay nada que compartir. Un campo, una regla.
 */
export function FormularioFicha({ inicial }: { inicial: MiFicha }) {
  const [f, setF] = useState(inicial)
  const [pendiente, empezar] = useTransition()
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [fallo, setFallo] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)

  const set = <K extends keyof MiFicha>(k: K, v: MiFicha[K]) => {
    setF((p) => ({ ...p, [k]: v }))
    setAviso(null)
  }

  // Entre elegir y subir se mete el recorte. La ficha enseña la foto
  // en un círculo, así que quien decide qué cuadrado entra ahí es la
  // persona y no un recorte automático por el centro.
  const [porRecortar, setPorRecortar] = useState<File | null>(null)

  const elegirFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f0 = e.target.files?.[0]
    // Se vacía el input SIEMPRE. Si no, elegir la misma foto otra vez
    // después de un fallo no dispara nada y parece que se ha colgado.
    e.target.value = ''
    if (!f0) return
    setFallo(null)
    setPorRecortar(f0)
  }

  const subir = async (recortada: File) => {
    setPorRecortar(null)
    setSubiendo(true)
    const datos = new FormData()
    datos.append('foto', recortada)
    const r = await subirFotoFicha(datos)
    setSubiendo(false)

    if (r.error || !r.url) {
      setFallo(r.error ?? 'No se pudo subir la foto')
      return
    }
    set('foto_url', r.url)
  }

  /**
   * LA FICHA SE GUARDA SOLA.
   *
   * Aquí se escribe la misión, la frase y lo que le ha aportado 11.10K.
   * Nadie tiene por qué acordarse de pulsar un botón para no perder eso.
   * El botón sigue, para quien quiera asegurarse.
   */
  const ultimoGuardado = useRef(JSON.stringify(inicial))
  const escribirEnLaBase = useCallback(async (texto: string) => {
    const r = await guardarMiFicha(JSON.parse(texto) as MiFicha)
    if (r.ok) {
      ultimoGuardado.current = texto
      return { ok: true as const }
    }
    return { ok: false as const, error: r.error ?? 'No se ha podido guardar' }
  }, [])

  const solo = useGuardadoSolo({
    valor: JSON.stringify(f),
    guardado: ultimoGuardado.current,
    guardar: escribirEnLaBase,
  })

  const guardar = () =>
    empezar(async () => {
      const r = await guardarMiFicha(f)
      setAviso(
        r.ok
          ? { ok: true, texto: 'Guardada. Ya te ve el resto de la familia.' }
          : { ok: false, texto: r.error ?? 'No se ha podido guardar' },
      )
    })

  const campo = (
    k: keyof MiFicha,
    etiqueta: string,
    ayuda?: string,
    marcador?: string,
  ) => (
    <label className="block">
      <span className="text-[12.5px] font-semibold text-neutral-900">{etiqueta}</span>
      {ayuda && <span className="mt-0.5 block text-[11px] text-neutral-500">{ayuda}</span>}
      <input
        type="text"
        value={f[k]}
        onChange={(e) => set(k, e.target.value)}
        placeholder={marcador}
        className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
      />
    </label>
  )

  const texto = (
    k: keyof MiFicha,
    etiqueta: string,
    ayuda: string,
    marcador: string,
  ) => (
    <label className="block">
      <span className="text-[12.5px] font-semibold text-neutral-900">{etiqueta}</span>
      <span className="mt-0.5 block text-[11px] leading-[1.55] text-neutral-500">
        {ayuda}
      </span>
      <textarea
        value={f[k]}
        onChange={(e) => set(k, e.target.value)}
        rows={3}
        placeholder={marcador}
        className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.7] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
      />
    </label>
  )

  return (
    <div className="space-y-5">
      {porRecortar && (
        <RecortarFoto
          archivo={porRecortar}
          onCancelar={() => setPorRecortar(null)}
          onListo={subir}
        />
      )}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Quién eres
        </h2>

        {/* LA FOTO.
            Se sube el archivo, no se pega un enlace. Pedir una URL era
            pedirle a la persona que primero subiera la foto a otro
            sitio, y ese paso extra es donde la mitad se cae y se queda
            sin cara en el listado. */}
        <div className="mt-6 flex items-center gap-5">
          {f.foto_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={f.foto_url}
              alt=""
              className="h-[72px] w-[72px] flex-shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-[72px] w-[72px] flex-shrink-0 items-center justify-center rounded-full bg-salvaje-faint text-[24px] font-bold text-salvaje">
              {f.nombre.trim().charAt(0).toUpperCase() || '·'}
            </span>
          )}

          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-neutral-900">Tu foto</p>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              JPG, PNG o WEBP, hasta 8 MB. La ajustas antes de subirla
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => archivo.current?.click()}
                disabled={subiendo}
                className="rounded-lg border border-neutral-200 bg-off-white px-4 py-2 text-[12.5px] font-semibold text-neutral-900 transition-colors hover:border-salvaje disabled:opacity-50"
              >
                {subiendo ? 'Subiendo…' : f.foto_url ? 'Cambiar foto' : 'Subir foto'}
              </button>
              {f.foto_url && !subiendo && (
                <button
                  type="button"
                  onClick={() => set('foto_url', '')}
                  className="text-[12px] text-neutral-500 transition-colors hover:text-neutral-900"
                >
                  Quitar
                </button>
              )}
              {fallo && <span className="text-[11.5px] text-status-red">{fallo}</span>}
            </div>
            <input
              ref={archivo}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={elegirFoto}
              className="hidden"
            />
          </div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          {campo('nombre', 'Tu nombre', 'El que verá el resto')}
          {campo('ciudad', 'Dónde estás', 'Ciudad o país', 'Madrid, España')}
          {campo(
            'telefono',
            'Teléfono',
            'Los salvajes lo verán para escribirte por WhatsApp. Déjalo vacío si prefieres no compartirlo',
            '+34600000000',
          )}

          <label className="block">
            <span className="text-[12.5px] font-semibold text-neutral-900">
              Tu cumpleaños
            </span>
            <span className="mt-0.5 block text-[11px] text-neutral-500">
              Día y mes. El año no hace falta para felicitarte
            </span>
            <div className="mt-2 flex gap-2.5">
              <input
                type="number"
                min={1}
                max={31}
                value={f.cumple_dia}
                onChange={(e) => set('cumple_dia', e.target.value)}
                placeholder="Día"
                className="w-[80px] rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
              />
              <select
                value={f.cumple_mes}
                onChange={(e) => set('cumple_mes', e.target.value)}
                className="flex-1 rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
              >
                <option value="">Mes</option>
                {MESES.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </label>
        </div>
      </section>

      {/* LAS REDES.
          Se pega el ENLACE del perfil, no el usuario. El botón de la
          tarjeta abre ese enlace tal cual, así que nadie acaba en una
          página que no existe porque su canal no lleve arroba. */}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Dónde te encuentran
        </h2>
        <p className="mt-2 max-w-2xl text-[12.5px] leading-[1.6] text-neutral-500">
          Pega el enlace de tu perfil, el mismo que copias desde la app. El
          resto de la familia entrará ahí con un clic.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {campo(
            'instagram',
            'Instagram',
            'El enlace a tu perfil',
            'https://instagram.com/tuusuario',
          )}
          {campo(
            'youtube',
            'YouTube',
            'El enlace a tu canal, si tienes',
            'https://youtube.com/@tucanal',
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Tú
        </h2>
        {/* La misión no se edita aquí a propósito: se escribe una vez,
            con sus seis preguntas delante, y no entre el teléfono y el
            cumpleaños. Pero quien mire su ficha tiene que saber de
            dónde sale lo que ve. */}
        <p className="mt-2 text-[12.5px] leading-[1.7] text-neutral-500">
          Tu misión, la que sale la primera en tu ficha, se escribe en{' '}
          <a href="/mision" className="font-semibold text-salvaje underline underline-offset-2">
            Brújula · Mi misión
          </a>
          .
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {texto(
            'frase_favorita',
            '¿Cuál es tu frase?',
            'La que te levanta cuando no te apetece',
            '',
          )}
          {texto(
            'cambio',
            '¿Qué te ha aportado 11.10K?',
            'Escríbelo como se lo contarías a un amigo',
            '',
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente}
          className="rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : 'Guardar mi ficha'}
        </button>
        <span
          className={`text-[12.5px] ${solo.estado === 'error' ? 'text-[#8c2b1f]' : 'text-neutral-400'}`}
        >
          {solo.error ?? textoDelEstado(solo.estado)}
        </span>
        {aviso && (
          <span
            className={`text-[12.5px] ${aviso.ok ? 'text-salvaje' : 'text-status-red'}`}
          >
            {aviso.texto}
          </span>
        )}
      </div>
    </div>
  )
}
