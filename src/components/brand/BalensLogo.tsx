import { cn } from '@/lib/utils'

interface BalensLogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showText?: boolean
}

const sizes = {
  sm: { icon: 24, text: 'text-lg' },
  md: { icon: 32, text: 'text-xl' },
  lg: { icon: 40, text: 'text-2xl' },
}

export function BalensLogo({
  size = 'md',
  className,
  showText = true,
}: BalensLogoProps) {
  const s = sizes[size]

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      {/* Abstract balance icon */}
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Left pan */}
        <circle
          cx="9"
          cy="26"
          r="6.5"
          fill="oklch(0.56 0.24 290 / 0.15)"
          stroke="oklch(0.56 0.24 290)"
          strokeWidth="1.5"
        />
        {/* Right pan (slightly raised) */}
        <circle
          cx="31"
          cy="22"
          r="6.5"
          fill="oklch(0.70 0.17 162 / 0.15)"
          stroke="oklch(0.70 0.17 162)"
          strokeWidth="1.5"
        />
        {/* Beam */}
        <line
          x1="9"
          y1="26"
          x2="31"
          y2="22"
          stroke="oklch(0.95 0.005 260)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Pivot */}
        <circle cx="20" cy="24" r="2" fill="oklch(0.95 0.005 260)" />
        {/* Stand */}
        <line
          x1="20"
          y1="24"
          x2="20"
          y2="36"
          stroke="oklch(0.95 0.005 260)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Base */}
        <line
          x1="14"
          y1="36"
          x2="26"
          y2="36"
          stroke="oklch(0.95 0.005 260)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {showText && (
        <span className={cn('font-semibold tracking-tight', s.text)}>
          balens
        </span>
      )}
    </div>
  )
}
