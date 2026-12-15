import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { Gift } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HangingOrnaments } from '../christmas/HangingOrnaments'
import { RibbonBow } from '../christmas/RibbonBow'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { ChristmasButton } from '../ui/ChristmasButton'
import { audioEngine } from '../../audio/audioEngine'
import { burstFromElement } from '../../lib/sparkles'
import { velvetEase } from '../../lib/motion'
import { navigate } from '../../state/router'
import { useRecipient } from '../../state/useRecipient'

function GlowingSnowflake({ size }: { size: 'hero' | 'seal' }) {
  const hero = size === 'hero'
  return (
    <motion.div
      layoutId="reveal-snowflake"
      transition={{ duration: 1.2, ease: velvetEase }}
      className={
        hero
          ? 'relative flex h-44 w-44 items-center justify-center'
          : 'relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#F6E3B6,#D2AE70_55%,#A9844B)] shadow-[0_10px_24px_-8px_rgba(120,80,30,0.7),inset_0_1px_0_rgba(255,255,255,0.6)] ring-1 ring-gold-700/50'
      }
    >
      {hero && (
        <motion.span
          className="absolute inset-[-60%] rounded-full bg-[radial-gradient(closest-side,rgba(255,236,200,0.55),rgba(245,200,130,0.18)_55%,transparent)]"
          animate={{ scale: [0.92, 1.06, 0.92], opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <motion.span
        className={hero ? 'relative text-snow drop-shadow-[0_0_18px_rgba(255,226,170,0.95)]' : 'relative text-forest-800/85'}
        animate={{ rotate: hero ? 60 : 0 }}
        transition={{ duration: hero ? 6 : 1, ease: 'linear', repeat: hero ? Infinity : 0 }}
      >
        <SnowflakeMark size={hero ? 150 : 40} strokeWidth={hero ? 2.6 : 3.4} />
      </motion.span>
    </motion.div>
  )
}

function RevealedName({ name, show }: { name: string; show: boolean }) {
  const words = name.split(' ')
  const offsets = words.map((_, w) => words.slice(0, w).reduce((sum, word) => sum + word.length, 0))
  return (
    <span className="block">
      <span className="sr-only">{name}</span>
      <span aria-hidden="true" className="inline-flex flex-wrap justify-center gap-x-[0.28em]">
        {words.map((word, w) => (
          <span key={w} className="inline-flex">
            {word.split('').map((letter, l) => (
              <motion.span
                key={l}
                className="inline-block"
                initial={{ opacity: 0, y: '0.35em', filter: 'blur(10px)' }}
                animate={show ? { opacity: 1, y: '0em', filter: 'blur(0px)' } : undefined}
                transition={{ duration: 0.9, ease: velvetEase, delay: (offsets[w] + l) * 0.055 }}
              >
                {letter}
              </motion.span>
            ))}
          </span>
        ))}
      </span>
    </span>
  )
}

/** The big reveal: one glowing snowflake opens into a gift card bearing a name. */
export function RecipientReveal() {
  const { recipient } = useRecipient()
  const reduced = useReducedMotion()
  const [step, setStep] = useState<'snowflake' | 'card'>(reduced ? 'card' : 'snowflake')
  const [nameShown, setNameShown] = useState(Boolean(reduced))
  const nameRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (reduced) return
    const timer = window.setTimeout(() => setStep('card'), 1900)
    return () => window.clearTimeout(timer)
  }, [reduced])

  useEffect(() => {
    if (step !== 'card' || !recipient || nameShown) return
    const timer = window.setTimeout(() => {
      setNameShown(true)
      audioEngine.playSparkle()
      window.setTimeout(() => nameRef.current && burstFromElement(nameRef.current, 22), 650)
    }, 1150)
    return () => window.clearTimeout(timer)
  }, [step, recipient, nameShown])

  return (
    <div className="relative flex min-h-full items-center justify-center px-4 pb-14 pt-28 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(16,44,37,0.25),rgba(7,23,18,0.82)_70%)]"
      />
      <HangingOrnaments className="fixed" />

      <LayoutGroup>
        <AnimatePresence mode="popLayout">
          {step === 'snowflake' && (
            <motion.div
              key="snowflake"
              className="relative flex flex-col items-center"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1, transition: { duration: 1.1, ease: velvetEase } }}
              exit={{ opacity: 1 }}
            >
              <GlowingSnowflake size="hero" />
            </motion.div>
          )}
        </AnimatePresence>

        {step === 'card' && (
          <motion.article
            aria-labelledby="reveal-heading"
            className="paper relative w-full max-w-[35rem] rounded-[2rem] px-7 pb-10 pt-[4.25rem] text-center sm:px-12"
            initial={{ clipPath: 'circle(0% at 50% 0%)', opacity: 0.6 }}
            animate={{ clipPath: 'circle(160% at 50% 0%)', opacity: 1 }}
            transition={{ duration: 1.5, ease: velvetEase }}
            style={{ boxShadow: '0 40px 100px -30px rgba(3,12,9,0.9), 0 0 0 1px rgba(169,132,75,0.3)' }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-gold-700/35" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-[1.05rem] rounded-[1.3rem] border border-gold-700/15" />

            <div aria-hidden="true" className="absolute -left-3 -top-3 w-28 -rotate-12 sm:-left-6 sm:-top-6 sm:w-36">
              <RibbonBow />
            </div>

            <div className="absolute inset-x-0 top-0 flex -translate-y-1/2 justify-center">
              <GlowingSnowflake size="seal" />
            </div>

            <motion.p
              id="reveal-heading"
              className="font-serif text-[clamp(1.5rem,2.6vw,1.9rem)] italic text-berry-500"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: velvetEase, delay: 0.55 }}
            >
              Your snowflake is…
            </motion.p>

            <h1
              ref={nameRef}
              className="mt-3 min-h-[1.05em] font-serif text-[clamp(2.7rem,6.2vw,4.6rem)] font-medium leading-[0.98] tracking-[-0.01em] text-forest-800"
            >
              {recipient ? <RevealedName name={recipient.name} show={nameShown} /> : <span className="opacity-0">…</span>}
            </h1>

            <motion.div
              initial={{ opacity: 0 }}
              animate={nameShown ? { opacity: 1 } : undefined}
              transition={{ duration: 1, delay: 0.9 }}
            >
              <p className="mt-3 font-sans text-[0.68rem] font-semibold uppercase tracking-label text-gold-700">
                {recipient?.department || recipient?.location}
              </p>
              <div aria-hidden="true" className="mx-auto mt-6 flex items-center justify-center gap-3 text-gold-700/70">
                <span className="h-px w-14 bg-gradient-to-r from-transparent to-gold-700/60" />
                <SnowflakeMark size={12} strokeWidth={4} />
                <span className="h-px w-14 bg-gradient-to-l from-transparent to-gold-700/60" />
              </div>
              <p className="mx-auto mt-5 max-w-[30ch] text-pretty font-sans text-[1.02rem] leading-relaxed text-forest-700">
                Looks like you’ve got someone special to surprise this Christmas!
              </p>
              <ChristmasButton
                variant="velvet"
                className="mt-8"
                icon={<Gift size={16} strokeWidth={1.7} />}
                onClick={() => navigate('workshop')}
              >
                Unwrap their wishlist
              </ChristmasButton>
              <p className="mt-5 font-serif text-[1rem] italic text-forest-700/60">Shh — only you can see this.</p>
            </motion.div>
          </motion.article>
        )}
      </LayoutGroup>
    </div>
  )
}
