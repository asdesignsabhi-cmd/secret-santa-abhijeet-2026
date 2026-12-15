import type { ReactNode } from 'react'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { cn } from '../../lib/cn'

/** Small-caps label flanked by hairlines and snowflakes. */
export function Eyebrow({ children, className, align = 'center' }: { children: ReactNode; className?: string; align?: 'center' | 'start' }) {
  return (
    <p
      className={cn(
        'flex items-center gap-3 font-sans text-[0.68rem] font-medium uppercase tracking-mark text-gold-300/90',
        align === 'center' ? 'justify-center' : 'justify-start',
        className,
      )}
    >
      {align === 'center' && <span aria-hidden="true" className="hidden h-px w-12 bg-gradient-to-r from-transparent to-gold-500/70 sm:block" />}
      <SnowflakeMark size={11} strokeWidth={4} className="shrink-0 text-gold-500" />
      <span className="text-balance">{children}</span>
      {align === 'center' && <SnowflakeMark size={11} strokeWidth={4} className="shrink-0 text-gold-500" />}
      <span aria-hidden="true" className="hidden h-px w-12 bg-gradient-to-l from-transparent to-gold-500/70 sm:block" />
    </p>
  )
}
