import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { lineReveal, rise } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { celebration } from '../../config/event'
import { navigate } from '../../state/router'

let introPlayed = false

/** The opening scene: headline, promise and the way in. */
export function LandingHero() {
  const worldReady = useExperience((state) => state.worldReady)
  const [firstVisit] = useState(() => !introPlayed)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setFallback(true), 1800)
    return () => window.clearTimeout(timer)
  }, [])

  const play = worldReady || fallback
  useEffect(() => {
    if (play) introPlayed = true
  }, [play])

  const base = firstVisit ? 1.25 : 0.15

  return (
    <motion.div
      className="relative flex h-full flex-col items-center px-6 text-center"
      initial="hidden"
      animate={play ? 'show' : 'hidden'}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[72%] bg-[radial-gradient(ellipse_58%_62%_at_50%_36%,rgba(9,28,23,0.6),rgba(9,28,23,0.22)_58%,transparent_78%)]"
      />

      <div className="relative flex flex-col items-center pt-[clamp(6rem,14vh,9rem)]">
        <motion.div variants={rise(base, 10)}>
          <Eyebrow>
            {celebration.name} · {celebration.tagline}
          </Eyebrow>
        </motion.div>

        <h1 className="mt-[clamp(0.9rem,2.2vh,1.6rem)] font-serif text-[clamp(3rem,min(6.9vw,10.6vh),7.25rem)] font-medium leading-[0.9] tracking-[-0.018em] text-snow [text-shadow:0_6px_40px_rgba(7,23,18,0.55)]">
          <span className="-mb-[0.16em] block overflow-hidden pb-[0.22em]">
            <motion.span className="block" variants={lineReveal(base + 0.2)}>
              A little magic.
            </motion.span>
          </span>
          <span className="-mb-[0.12em] block overflow-hidden pb-[0.24em]">
            <motion.span className="block" variants={lineReveal(base + 0.42)}>
              <em className="text-gold-foil pr-[0.06em] font-normal italic">A little mystery.</em>
            </motion.span>
          </span>
        </h1>

        <motion.p
          variants={rise(base + 0.95)}
          className="mt-[clamp(1rem,2.6vh,1.75rem)] max-w-[30ch] text-pretty font-sans text-[clamp(1rem,1.2vw,1.18rem)] leading-relaxed text-ivory/80 [text-shadow:0_2px_18px_rgba(7,23,18,0.7)]"
        >
          Christmas is better when there’s someone special to surprise.
        </motion.p>

        <motion.div variants={rise(base + 1.25)} className="pointer-events-auto mt-[clamp(1.4rem,3.6vh,2.4rem)] flex flex-col items-center gap-3.5">
          <ChristmasButton onClick={() => navigate('village')} trailingIcon={<ArrowRight size={16} strokeWidth={1.8} />}>
            Enter the Christmas Wonderland
          </ChristmasButton>
          <motion.p
            variants={rise(base + 1.55, 8)}
            className="rounded-full px-3 font-serif text-[1.08rem] italic text-ivory/75 [text-shadow:0_1px_2px_rgba(7,23,18,0.9),0_2px_18px_rgba(7,23,18,0.9)]"
          >
            Your Christmas surprise is waiting.
          </motion.p>
        </motion.div>
      </div>

    </motion.div>
  )
}
