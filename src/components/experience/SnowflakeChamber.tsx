import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Sparkles, Volume2 } from 'lucide-react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { useShuffle } from './useShuffle'
import { useAudio } from '../../audio/useAudio'
import { celebration, drawOpensLabel } from '../../config/event'
import { rise, velvetEase } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'

const statusLines = {
  shuffling: 'The snowflakes are dancing…',
  emerging: 'One of them is finding its way to you…',
} as const

/** The signature moment: a glass bowl of snowflakes, waiting for a shuffle. */
export function SnowflakeChamber() {
  const employee = useExperience((state) => state.employee)
  const assignment = useExperience((state) => state.assignment)
  const phase = useExperience((state) => state.shufflePhase)
  const { start, error } = useShuffle()
  const { enabled: soundOn, enable: enableSound } = useAudio()

  const idle = phase === 'idle'
  const alreadyDrawn = Boolean(assignment)
  // Organisers open the draw once the participant list is final.
  const waiting = !celebration.drawOpen && !alreadyDrawn
  const drawOpens = drawOpensLabel()

  return (
    <motion.div initial="hidden" animate="show" className="relative flex min-h-full flex-col items-center px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[40%] bg-gradient-to-b from-forest-950/80 via-forest-950/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-forest-950/85 via-forest-950/40 to-transparent"
      />

      <AnimatePresence mode="wait">
        {idle ? (
          <motion.header
            key="intro"
            className="relative pt-[clamp(5.75rem,12vh,8rem)]"
            exit={{ opacity: 0, y: -16, filter: 'blur(8px)', transition: { duration: 0.6, ease: velvetEase } }}
          >
            <motion.div variants={rise(0.2, 10)}>
              <Eyebrow>
                {waiting ? 'Almost time' : alreadyDrawn ? 'Your snowflake is safe' : `Ready, ${employee?.preferredName ?? 'friend'}?`}
              </Eyebrow>
            </motion.div>
            <motion.h1
              variants={rise(0.35)}
              className="mx-auto mt-4 max-w-[17ch] font-serif text-[clamp(2.3rem,min(4.6vw,7.4vh),4.5rem)] font-medium leading-[0.98] tracking-[-0.012em] text-snow [text-shadow:0_4px_30px_rgba(7,23,18,0.7)]"
            >
              {waiting ? (
                <>
                  The snowflakes are <em className="text-gold-foil font-normal italic">still settling.</em>
                </>
              ) : alreadyDrawn ? (
                <>
                  Your snowflake has <em className="text-gold-foil font-normal italic">already found you.</em>
                </>
              ) : (
                <>
                  Every snowflake holds a <em className="text-gold-foil font-normal italic">little surprise.</em>
                </>
              )}
            </motion.h1>
            <motion.p
              variants={rise(0.5)}
              className="mx-auto mt-4 max-w-[44ch] text-pretty text-[clamp(0.95rem,1.15vw,1.1rem)] leading-relaxed text-ivory/78"
            >
              {waiting
                ? drawOpens
                  ? `The bowl opens ${drawOpens} — come back then to draw your snowflake.`
                  : 'The organiser will open the bowl soon — come back then to draw your snowflake.'
                : alreadyDrawn
                  ? 'Snowflakes are only ever drawn once. Yours has been kept safe and warm, just for you.'
                  : 'Give the bowl a shuffle and discover the person you’re making Christmas special for.'}
            </motion.p>
          </motion.header>
        ) : null}
      </AnimatePresence>

      <div className="relative mt-auto flex flex-col items-center gap-4 pb-[clamp(1.75rem,6vh,3.5rem)]">
        <AnimatePresence mode="wait">
          {!idle && (
            <motion.p
              key={phase}
              role="status"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: velvetEase } }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.4 } }}
              className="font-serif text-[clamp(1.5rem,2.4vw,2.2rem)] italic text-candle [text-shadow:0_2px_24px_rgba(7,23,18,0.9)]"
            >
              {phase === 'shuffling' || phase === 'emerging' ? statusLines[phase] : '\u00a0'}
            </motion.p>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {idle && (
            <motion.div
              key="actions"
              className="flex flex-col items-center gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.9, ease: velvetEase, delay: 0.7 } }}
              exit={{ opacity: 0, y: 16, filter: 'blur(6px)', transition: { duration: 0.5 } }}
            >
              {waiting ? (
                <ChristmasButton variant="ghost" icon={<ArrowLeft size={16} strokeWidth={1.7} />} onClick={() => navigate('village')}>
                  Explore the village
                </ChristmasButton>
              ) : (
                <ChristmasButton icon={<Sparkles size={16} strokeWidth={1.7} />} onClick={() => start({ replay: alreadyDrawn })}>
                  {alreadyDrawn ? 'See your snowflake' : 'Shuffle the snowflakes'}
                </ChristmasButton>
              )}
              {!soundOn && (
                <button
                  type="button"
                  onClick={() => void enableSound()}
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-[0.74rem] text-ivory/60 transition-colors hover:text-ivory"
                >
                  <Volume2 size={14} strokeWidth={1.7} className="text-gold-500" />
                  Turn on music for the full magic
                </button>
              )}
              {error && (
                <p role="alert" className="max-w-[40ch] font-sans text-[0.85rem] text-berry-300">
                  {error}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
