import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import type { ComponentType } from 'react'
import { SnowflakeChamberMiniature } from '../christmas/illustrations/SnowflakeChamberMiniature'
import { GiftWorkshopMiniature } from '../christmas/illustrations/GiftWorkshopMiniature'
import { CelebrationSquareMiniature } from '../christmas/illustrations/CelebrationSquareMiniature'
import { PostOfficeMiniature } from '../christmas/illustrations/PostOfficeMiniature'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { celebration, exchangeDay, formatMoney } from '../../config/event'
import { rise, velvetEase } from '../../lib/motion'
import { findYourSnowflake } from '../../state/router'

interface Step {
  numeral: string
  title: string
  body: string
  art: ComponentType<{ className?: string }>
}

function buildSteps(day: string | null): Step[] {
  return [
  {
    numeral: 'I',
    title: 'Find your name',
    body: 'Step into the Snowflake Chamber and tell the village who you are.',
    art: PostOfficeMiniature,
  },
  {
    numeral: 'II',
    title: 'Shuffle the snowflakes',
    body: 'Give the glass bowl a shuffle. One snowflake — one colleague — is yours to surprise.',
    art: SnowflakeChamberMiniature,
  },
  {
    numeral: 'III',
    title: 'Unwrap their wishlist',
    body: 'Peek at what they’re hoping for in the Gift Workshop, then choose something thoughtful.',
    art: GiftWorkshopMiniature,
  },
  {
    numeral: 'IV',
    title: 'Make their Christmas',
    body: day
      ? `Wrap it with care and bring it to the celebration on ${day}.`
      : 'Wrap it with care and bring it to the celebration — the date will be announced soon.',
    art: CelebrationSquareMiniature,
  },
  ]
}

/** Four little steps to a lot of joy. */
export function HowItWorks() {
  // Built at render time so organiser overrides from EVENT_CONFIG apply.
  const steps = buildSteps(exchangeDay({ day: 'numeric', month: 'long' }))
  const rules = [
    'Keep it secret — no hints, no peeking.',
    celebration.budget
      ? `Stay within ${formatMoney(celebration.budget.max)}; thoughtful beats expensive.`
      : 'Thoughtful beats expensive — it’s the gesture that counts.',
    'Label the gift with their name, never yours.',
    'Snowflakes are drawn once — there are no re-draws.',
  ]
  return (
    <motion.div initial="hidden" animate="show" className="relative min-h-full px-4 pb-16 pt-28 sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_70%_at_50%_45%,rgba(7,23,18,0.55),rgba(7,23,18,0.85))]"
      />

      <header className="relative mx-auto max-w-3xl text-center">
        <motion.div variants={rise(0.1, 10)}>
          <Eyebrow>How it works</Eyebrow>
        </motion.div>
        <motion.h1 variants={rise(0.22)} className="mt-5 font-serif text-[clamp(2.5rem,5vw,4.6rem)] font-medium leading-[0.96] text-snow">
          Four little steps to <em className="text-gold-foil font-normal italic">a lot of joy.</em>
        </motion.h1>
      </header>

      <ol className="relative mx-auto mt-14 grid max-w-[78rem] gap-x-5 gap-y-20 pt-16 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => {
          const Art = step.art
          return (
            <motion.li
              key={step.numeral}
              className="frost relative flex flex-col items-center rounded-[1.6rem] px-6 pb-7 pt-24 text-center"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: velvetEase, delay: 0.35 + index * 0.1 }}
            >
              <Art className="absolute left-1/2 top-0 w-[9.5rem] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_16px_20px_rgba(3,12,9,0.45)]" />
              <span className="font-serif text-[1.1rem] italic text-gold-500">{step.numeral}.</span>
              <h2 className="mt-1 font-serif text-[1.7rem] leading-tight text-snow">{step.title}</h2>
              <p className="mt-2 text-[0.9rem] leading-relaxed text-ivory/70">{step.body}</p>
            </motion.li>
          )
        })}
      </ol>

      <motion.section
        aria-labelledby="village-rules"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: velvetEase, delay: 0.8 }}
        className="relative mx-auto mt-16 max-w-3xl text-center"
      >
        <h2 id="village-rules" className="font-serif text-[1.9rem] italic text-candle">
          A few village rules
        </h2>
        <ul className="mt-5 grid gap-3 text-left sm:grid-cols-2">
          {rules.map((rule) => (
            <li key={rule} className="flex gap-3 rounded-2xl bg-forest-950/35 px-4 py-3 text-[0.92rem] text-ivory/80 ring-1 ring-gold-500/15">
              <span aria-hidden="true" className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-gold-500" />
              {rule}
            </li>
          ))}
        </ul>
        <ChristmasButton className="mt-10" trailingIcon={<ArrowRight size={16} strokeWidth={1.8} />} onClick={findYourSnowflake}>
          Find your snowflake
        </ChristmasButton>
      </motion.section>
    </motion.div>
  )
}
