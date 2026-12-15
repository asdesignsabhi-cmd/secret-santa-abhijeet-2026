import { useId } from 'react'
import { SnowflakeMark } from './illustrations/SnowflakeMark'
import { cn } from '../../lib/cn'

/** A red wax seal pressed with the snowflake mark. */
export function WaxSeal({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <span aria-hidden="true" className={cn('relative inline-flex items-center justify-center', className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-[0_8px_14px_rgba(40,8,6,0.5)]">
        <defs>
          <radialGradient id={`${id}-wax`} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#D9675C" />
            <stop offset="55%" stopColor="#A9443C" />
            <stop offset="100%" stopColor="#6E2621" />
          </radialGradient>
        </defs>
        <path
          d="M50 4 C62 2 66 10 76 12 C86 14 92 22 92 32 C96 42 98 50 94 60 C94 72 86 80 76 86 C66 94 58 98 48 96 C36 98 28 92 20 86 C10 80 6 70 6 60 C2 50 4 40 8 32 C10 20 20 12 30 10 C38 6 44 4 50 4Z"
          fill={`url(#${id}-wax)`}
        />
        <circle cx="50" cy="50" r="31" fill="none" stroke="#5E201C" strokeOpacity="0.45" strokeWidth="3" />
        <circle cx="50" cy="50" r="31" fill="none" stroke="#F3A08F" strokeOpacity="0.25" strokeWidth="1" transform="translate(-1 -1)" />
      </svg>
      <SnowflakeMark size={30} strokeWidth={4} className="relative text-[#5E201C]/70" />
    </span>
  )
}
