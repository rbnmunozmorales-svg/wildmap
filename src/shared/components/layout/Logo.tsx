import Image from 'next/image'

interface LogoProps {
  size?: number
  className?: string
}

/** Logo oficial de Emprendimiento Salvaje — PNG en /public/images/. */
export function Logo({ size = 36, className = '' }: LogoProps) {
  return (
    <Image
      src="/images/logo-wildslaunch.png"
      alt="Emprendimiento Salvaje"
      width={size}
      height={size}
      className={className}
      priority
    />
  )
}
