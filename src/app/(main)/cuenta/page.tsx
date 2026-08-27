import Link from 'next/link'

export default function CuentaPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold text-salvaje-deep">Cuenta</h1>
        <p className="mt-1.5 text-[13px] leading-[1.6] text-neutral-500">
          Gestiona tu suscripción, tu cuenta y tus integraciones.
        </p>
      </header>

      <div className="space-y-3">
        <Link
          href="/cuenta/suscripcion"
          className="block rounded-2xl border-[1.5px] border-[#2F6262] bg-white p-5 transition-colors hover:bg-[#FAF5EB]"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: '17px',
                  fontWeight: 700,
                  color: '#244B4B',
                }}
              >
                Suscripción y facturación
              </div>
              <p className="mt-1 text-[13px] text-neutral-600">
                Tu plan actual, próximo cobro, método de pago y baja.
              </p>
            </div>
            <span className="text-[#244B4B]">→</span>
          </div>
        </Link>
      </div>
    </div>
  )
}
