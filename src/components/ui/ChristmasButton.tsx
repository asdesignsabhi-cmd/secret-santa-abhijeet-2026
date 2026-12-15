import { motion } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { burstSparkles } from '../../lib/sparkles'
import { audioEngine } from '../../audio/audioEngine'

type Variant = 'gold' | 'velvet' | 'ghost'
type Size = 'lg' | 'md' | 'sm'

interface ChristmasButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  trailingIcon?: ReactNode
  /** Golden star burst + chime on press. */
  sparkle?: boolean
  children: ReactNode
}

const sizes: Record<Size, string> = {
  lg: 'h-14 px-6 text-[0.7rem] gap-2.5 tracking-[0.14em] sm:h-[3.75rem] sm:px-9 sm:text-[0.78rem] sm:gap-3 sm:tracking-label',
  md: 'h-12 px-6 text-[0.68rem] gap-2.5 tracking-[0.16em] sm:px-7 sm:text-[0.72rem] sm:tracking-label',
  sm: 'h-10 px-5 text-[0.66rem] gap-2 tracking-label',
}

const variants: Record<Variant, string> = {
  gold: cn(
    'text-forest-900',
    'bg-[linear-gradient(135deg,#F6E3B6_0%,#E2C48C_38%,#D2AE70_62%,#B8935A_100%)]',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-3px_8px_rgba(120,80,30,0.28),0_14px_34px_-12px_rgba(233,166,107,0.75)]',
    'hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-3px_8px_rgba(120,80,30,0.22),0_18px_44px_-10px_rgba(245,190,120,0.9)]',
  ),
  velvet: cn(
    'text-snow ring-1 ring-gold-500/45',
    'bg-[linear-gradient(160deg,#C9594F_0%,#A9443C_55%,#8A322D_100%)]',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-3px_10px_rgba(60,10,10,0.35),0_14px_34px_-12px_rgba(184,76,67,0.8)]',
  ),
  ghost: cn(
    'text-ivory ring-1 ring-inset ring-gold-500/40 bg-forest-900/30 backdrop-blur-sm',
    'hover:ring-gold-300/80 hover:bg-gold-500/10',
  ),
}

/** The house button: tactile, softly glowing, with a slow golden shimmer. */
export function ChristmasButton({
  variant = 'gold',
  size = 'lg',
  icon,
  trailingIcon,
  sparkle = variant === 'gold',
  className,
  onClick,
  children,
  disabled,
  ...rest
}: ChristmasButtonProps) {
  return (
    <motion.button
      type="button"
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.97, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      disabled={disabled}
      onClick={(event) => {
        if (sparkle) {
          burstSparkles(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2)
          audioEngine.playChime()
        }
        onClick?.(event)
      }}
      className={cn(
        'group relative isolate inline-flex max-w-full select-none items-center justify-center rounded-full font-sans font-semibold uppercase whitespace-nowrap',
        'transition-[box-shadow,background-color,opacity] duration-500 ease-[var(--ease-velvet)] disabled:opacity-50',
        sizes[size],
        variants[variant],
        className,
      )}
      {...rest}
    >
      {variant === 'gold' && (
        <span
          aria-hidden="true"
          className="absolute -inset-4 -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(245,190,120,0.45),transparent)] opacity-70 blur-md animate-breathe transition-opacity duration-500 group-hover:opacity-100"
        />
      )}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
        <span
          className={cn(
            'absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent to-transparent',
            variant === 'ghost' ? 'via-gold-300/20' : 'via-white/50',
          )}
        />
      </span>
      {icon && <span className="relative -ml-1 flex items-center">{icon}</span>}
      <span className="relative">{children}</span>
      {trailingIcon && (
        <span className="relative -mr-1 flex items-center transition-transform duration-500 ease-[var(--ease-velvet)] group-hover:translate-x-1">
          {trailingIcon}
        </span>
      )}
    </motion.button>
  )
}
