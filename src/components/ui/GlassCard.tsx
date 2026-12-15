import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'frost' | 'paper'
}

/** Frosted-glass panel for the evergreen scenes, or textured ivory paper. */
export function GlassCard({ tone = 'frost', className, ...rest }: GlassCardProps) {
  return (
    <div
      className={cn(
        tone === 'frost'
          ? 'frost rounded-[2rem]'
          : 'paper rounded-[1.75rem] shadow-[0_30px_70px_-30px_rgba(3,12,9,0.85),inset_0_0_0_1px_rgba(169,132,75,0.25)]',
        className,
      )}
      {...rest}
    />
  )
}
