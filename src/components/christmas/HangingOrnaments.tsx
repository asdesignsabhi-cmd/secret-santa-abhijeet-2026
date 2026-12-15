import { motion } from 'framer-motion'
import { useId } from 'react'
import { cn } from '../../lib/cn'

interface Bauble {
  x: string
  thread: number
  size: number
  color: [string, string, string]
  delay: number
  sway: number
  band?: string
}

const defaultBaubles: Bauble[] = [
  { x: '7%', thread: 120, size: 54, color: ['#E3887C', '#B84C43', '#6E2621'], delay: 0.1, sway: 3.6, band: '#F0D9A8' },
  { x: '17%', thread: 210, size: 34, color: ['#F6E3B6', '#D9B77B', '#8E6A36'], delay: 0.25, sway: 4.4 },
  { x: '83%', thread: 170, size: 46, color: ['#FFFDF7', '#EADBC4', '#A99A82'], delay: 0.18, sway: 3.9, band: '#B84C43' },
  { x: '93%', thread: 90, size: 32, color: ['#7FA08C', '#2E5A47', '#132A22'], delay: 0.32, sway: 4.8, band: '#D9B77B' },
]

/** Glossy baubles that drop in on gold threads and sway gently. */
export function HangingOrnaments({ className, baubles = defaultBaubles }: { className?: string; baubles?: Bauble[] }) {
  const id = useId().replace(/:/g, '')
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 top-0 h-[22rem] overflow-hidden', className)}>
      {baubles.map((bauble, index) => {
        const gradient = `${id}-g${index}`
        const shine = `${id}-s${index}`
        return (
          <motion.div
            key={index}
            className="absolute top-0"
            style={{ left: bauble.x, transformOrigin: '50% 0%' }}
            initial={{ y: -(bauble.thread + bauble.size + 40) }}
            animate={{ y: 0, rotate: [-2.5, 2.5] }}
            transition={{
              y: { type: 'spring', stiffness: 70, damping: 11, delay: 0.4 + bauble.delay },
              rotate: { duration: bauble.sway, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: bauble.delay },
            }}
          >
            <svg width={bauble.size + 12} height={bauble.thread + bauble.size + 16} viewBox={`0 0 ${bauble.size + 12} ${bauble.thread + bauble.size + 16}`} className="-translate-x-1/2">
              <defs>
                <radialGradient id={gradient} cx="35%" cy="32%" r="75%">
                  <stop offset="0%" stopColor={bauble.color[0]} />
                  <stop offset="55%" stopColor={bauble.color[1]} />
                  <stop offset="100%" stopColor={bauble.color[2]} />
                </radialGradient>
                <radialGradient id={shine} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
              </defs>
              <line x1={(bauble.size + 12) / 2} y1="0" x2={(bauble.size + 12) / 2} y2={bauble.thread} stroke="#D9B77B" strokeOpacity="0.6" strokeWidth="1" />
              <rect x={(bauble.size + 12) / 2 - 5} y={bauble.thread} width="10" height="9" rx="2" fill="#C9A464" />
              <circle cx={(bauble.size + 12) / 2} cy={bauble.thread + 8 + bauble.size / 2} r={bauble.size / 2} fill={`url(#${gradient})`} />
              {bauble.band && (
                <ellipse
                  cx={(bauble.size + 12) / 2}
                  cy={bauble.thread + 8 + bauble.size / 2}
                  rx={bauble.size / 2}
                  ry={bauble.size / 9}
                  fill="none"
                  stroke={bauble.band}
                  strokeWidth={bauble.size / 16}
                  opacity="0.9"
                />
              )}
              <ellipse
                cx={(bauble.size + 12) / 2 - bauble.size * 0.16}
                cy={bauble.thread + 8 + bauble.size * 0.32}
                rx={bauble.size * 0.16}
                ry={bauble.size * 0.1}
                fill={`url(#${shine})`}
              />
            </svg>
          </motion.div>
        )
      })}
    </div>
  )
}
