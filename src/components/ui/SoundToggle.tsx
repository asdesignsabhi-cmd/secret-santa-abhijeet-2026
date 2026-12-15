import { motion } from 'framer-motion'
import { useAudio } from '../../audio/useAudio'
import { cn } from '../../lib/cn'

const bars = [0.55, 1, 0.7, 0.85]

/** Visible music control. Music starts on the first click anywhere (see autoplay.ts); this switches it on or off. */
export function SoundToggle({ className, showLabel = true }: { className?: string; showLabel?: boolean }) {
  const { enabled, toggle } = useAudio()
  return (
    <button
      type="button"
      data-sound-toggle
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Turn festive music off' : 'Turn festive music on'}
      className={cn(
        'group inline-flex h-10 items-center gap-3 rounded-full px-3.5 text-ivory/75 ring-1 ring-inset ring-gold-500/25 transition-colors duration-500 hover:text-ivory hover:ring-gold-300/60',
        enabled && 'text-gold-300 ring-gold-500/50',
        className,
      )}
    >
      <span aria-hidden="true" className="flex h-3.5 items-end gap-[3px]">
        {bars.map((height, index) => (
          <motion.span
            key={index}
            className="w-[2px] rounded-full bg-current"
            animate={
              enabled
                ? { height: [`${height * 40}%`, `${height * 100}%`, `${height * 55}%`, `${height * 90}%`] }
                : { height: '18%' }
            }
            transition={
              enabled
                ? { duration: 1.1 + index * 0.17, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
                : { duration: 0.4 }
            }
          />
        ))}
      </span>
      {showLabel && (
        <span className="font-sans text-[0.64rem] font-medium uppercase tracking-label">
          {enabled ? 'Music on' : 'Music off'}
        </span>
      )}
    </button>
  )
}
