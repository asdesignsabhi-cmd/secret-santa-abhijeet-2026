import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { sceneExit } from '../../lib/motion'
import { useExperience } from '../../state/experience'

interface SceneShellProps {
  children: ReactNode
  className?: string
  label: string
}

/**
 * Wraps each scene: a full-viewport scroll container that fades in with a soft
 * focus pull and drifts away when the journey moves on.
 */
export function SectionTransition({ children, className, label }: SceneShellProps) {
  return (
    <motion.section
      aria-label={label}
      className={cn('scene-scroll pointer-events-auto', className)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.6 } }}
      exit={sceneExit}
      onScroll={(event) => {
        const scrolled = event.currentTarget.scrollTop > 24
        if (scrolled !== useExperience.getState().scrolled) useExperience.setState({ scrolled })
      }}
    >
      {children}
    </motion.section>
  )
}

/** Dips the screen to evergreen (with a little snow-glow) while the 3D set changes. */
export function SceneDip() {
  const dipping = useExperience((state) => state.dipping)
  return (
    <AnimatePresence>
      {dipping && (
        <motion.div
          key="dip"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-forest-900"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.55, ease: [0.45, 0, 0.15, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(245,216,164,0.16),transparent_60%)]" />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** The very first fade from black into the wonderland. */
export function IntroCurtain() {
  const worldReady = useExperience((state) => state.worldReady)
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80] bg-forest-950"
      initial={{ opacity: 1 }}
      animate={{ opacity: worldReady ? 0 : 1 }}
      transition={{ duration: 1.4, ease: [0.45, 0, 0.15, 1] }}
    />
  )
}
