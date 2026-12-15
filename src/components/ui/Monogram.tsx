import { cn } from '../../lib/cn'
import { hashString } from '../../lib/random'

const tones = [
  'bg-[linear-gradient(150deg,#C9594F,#8F352F)]',
  'bg-[linear-gradient(150deg,#3F6E57,#1E4234)]',
  'bg-[linear-gradient(150deg,#C9795F,#9C5A44)]',
  'bg-[linear-gradient(150deg,#2E5A47,#193D32)]',
]

function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/** A gold-ringed initial medallion — no photos needed. */
export function Monogram({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const tone = tones[hashString(name) % tones.length]
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full font-serif font-medium text-snow ring-1 ring-gold-500/60',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_16px_-6px_rgba(3,12,9,0.8)]',
        size === 'sm' && 'h-9 w-9 text-[0.95rem]',
        size === 'md' && 'h-11 w-11 text-[1.1rem]',
        size === 'lg' && 'h-20 w-20 text-[1.9rem] ring-2 ring-offset-4 ring-offset-transparent',
        tone,
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  )
}
