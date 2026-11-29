export default function CuentaPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold text-salvaje-deep">Cuenta</h1>
        <p className="mt-1.5 text-[13px] leading-[1.6] text-neutral-500">
          Tu cuenta de WildMap.
        </p>
      </header>

      <div className="rounded-2xl border-[1.5px] border-[#2F6262] bg-white p-5">
        <p className="text-[13px] leading-[1.6] text-neutral-600">
          Si necesitas cambiar algo de tu cuenta, escribe a{' '}
          <a href="mailto:rubenm@emprendimientosalvaje.com" className="font-semibold text-[#244B4B] underline underline-offset-2">
            rubenm@emprendimientosalvaje.com
          </a>
          .
        </p>
      </div>
    </div>
  )
}
