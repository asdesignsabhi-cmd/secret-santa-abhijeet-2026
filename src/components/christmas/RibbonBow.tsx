import { useId } from 'react'
import { cn } from '../../lib/cn'

/** A velvet ribbon bow with soft sheen — used to "wrap" cards. */
export function RibbonBow({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 160 130" aria-hidden="true" className={cn('drop-shadow-[0_8px_12px_rgba(60,14,12,0.35)]', className)}>
      <defs>
        <linearGradient id={`${id}-v`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D9675C" />
          <stop offset="45%" stopColor="#B84C43" />
          <stop offset="100%" stopColor="#7E2C27" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M72 62 C60 80 52 100 40 124 L58 118 L66 128 C72 104 76 84 80 66Z" fill={`url(#${id}-v)`} />
      <path d="M88 62 C100 80 108 100 120 124 L102 118 L94 128 C88 104 84 84 80 66Z" fill={`url(#${id}-v)`} />
      <path d="M78 58 C58 30 22 14 14 34 C8 50 30 66 76 66Z" fill={`url(#${id}-v)`} />
      <path d="M82 58 C102 30 138 14 146 34 C152 50 130 66 84 66Z" fill={`url(#${id}-v)`} />
      <path d="M30 34 C42 30 58 40 70 54" stroke={`url(#${id}-sheen)`} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M130 34 C118 30 102 40 90 54" stroke={`url(#${id}-sheen)`} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M26 44 C34 56 56 62 74 62" stroke="#5E201C" strokeOpacity="0.35" strokeWidth="2" fill="none" />
      <path d="M134 44 C126 56 104 62 86 62" stroke="#5E201C" strokeOpacity="0.35" strokeWidth="2" fill="none" />
      <rect x="68" y="50" width="24" height="22" rx="8" fill="#A9443C" />
      <rect x="71" y="53" width="18" height="6" rx="3" fill="#fff" fillOpacity="0.18" />
    </svg>
  )
}
