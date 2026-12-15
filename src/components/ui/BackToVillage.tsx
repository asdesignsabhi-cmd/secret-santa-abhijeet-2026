import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { velvetEase } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'

/** A way out of every inner section: a "Village" button under the nav, and the Esc key. */
export function BackToVillage() {
  const stage = useExperience((state) => state.stage)
  const hydrated = useExperience((state) => state.hydrated)
  const menuOpen = useExperience((state) => state.menuOpen)
  // Don't interrupt the shuffle mid-animation.
  const busy = useExperience((state) => state.shufflePhase === 'shuffling' || state.shufflePhase === 'emerging')
  const visible = hydrated && !menuOpen && !busy && stage !== 'landing' && stage !== 'village'

  useEffect(() => {
    if (!visible) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      navigate('village')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="back"
          type="button"
          onClick={() => navigate('village')}
          aria-label="Back to the village"
          title="Back to the village (Esc)"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0, transition: { duration: 0.7, ease: velvetEase, delay: 0.4 } }}
          exit={{ opacity: 0, x: -12, transition: { duration: 0.3 } }}
          className="group fixed left-[clamp(1.1rem,3.2vw,3rem)] top-[5.6rem] z-40 inline-flex h-10 items-center gap-2 rounded-full bg-forest-950/60 pl-3 pr-4 font-sans text-[0.66rem] font-semibold uppercase tracking-label text-ivory/85 ring-1 ring-gold-500/35 backdrop-blur-md transition-colors duration-500 hover:text-snow hover:ring-gold-300/80 focus-visible:ring-gold-300"
        >
          <ArrowLeft size={15} strokeWidth={1.9} className="transition-transform duration-500 group-hover:-translate-x-0.5" />
          Village
        </motion.button>
      )}
    </AnimatePresence>
  )
}
