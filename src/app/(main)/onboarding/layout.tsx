import Link from 'next/link'

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-display text-xl font-bold text-garnet">
            WildsLaunch
          </Link>
          <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Onboarding
          </span>
        </div>
      </header>
      <main className="flex min-h-[calc(100vh-65px)] items-start justify-center px-6 py-12 sm:items-center">
        {children}
      </main>
    </div>
  )
}
