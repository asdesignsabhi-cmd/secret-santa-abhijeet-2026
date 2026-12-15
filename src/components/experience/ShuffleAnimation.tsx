import { AnimatePresence, motion } from 'framer-motion'
import { useExperience } from '../../state/experience'

/** Warm golden flash that bridges the chamber and the reveal. */
export function RevealFlash() {
  const flash = useExperience((state) => state.flash)
  return (
    <AnimatePresence>
      {flash && (
        <motion.div
          key="flash"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[65]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.38, ease: [0.45, 0, 0.15, 1] } }}
          exit={{ opacity: 0, transition: { duration: 1.3, ease: [0.22, 1, 0.36, 1] } }}
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(255,250,236,1) 0%, rgba(250,226,180,0.96) 28%, rgba(217,183,123,0.88) 55%, rgba(16,44,37,0.95) 100%)',
          }}
        />
      )}
    </AnimatePresence>
  )
}
