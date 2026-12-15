import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { RibbonBow } from '../christmas/RibbonBow'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { ChristmasButton } from '../ui/ChristmasButton'
import { budgetLabel, celebration, daysUntilExchange, drawOpensLabel, exchangeDay, exchangeHours, formatDay } from '../../config/event'
import { rise, velvetEase } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { findYourSnowflake } from '../../state/router'

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const shortDay = (date: string | null) => (date ? formatDay(date, { day: 'numeric', month: 'short' }) : 'Coming soon')

/** An engraved invitation to the celebration, with the schedule and key dates. */
export function CelebrationDetails() {
  const assignment = useExperience((state) => state.assignment)
  const { exchange } = celebration
  const date = exchangeDay({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const venue = exchange.venue
  const where = [exchangeHours(), venue].filter(Boolean).join(' · ')
  const days = daysUntilExchange()

  const details = [
    { label: 'Gift budget', value: budgetLabel() },
    { label: 'The draw', value: celebration.drawOpen ? 'Open now' : capitalise(drawOpensLabel()?.replace(/^on /, '') ?? 'Opening soon') },
    { label: 'Draw closes', value: shortDay(celebration.drawCloses) },
    { label: 'Gift exchange', value: shortDay(exchange.date) },
    ...(exchange.dressCode ? [{ label: 'Dress code', value: exchange.dressCode }] : []),
  ]

  return (
    <motion.div initial="hidden" animate="show" className="relative flex min-h-full items-center justify-center px-4 pb-14 pt-28 sm:px-8 lg:justify-end lg:pr-[clamp(2rem,6vw,7rem)]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(0deg,rgba(7,23,18,0.85),rgba(7,23,18,0.3)_60%,transparent)] lg:bg-[linear-gradient(270deg,rgba(7,23,18,0.85),rgba(7,23,18,0.45)_45%,transparent_75%)]"
      />

      <motion.article
        variants={rise(0.2, 24)}
        aria-labelledby="invitation-title"
        className="paper relative w-full max-w-[34rem] rounded-[1.75rem] px-7 pb-9 pt-12 text-center shadow-[0_40px_100px_-30px_rgba(3,12,9,0.9)] sm:px-11"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.35rem] border border-gold-700/40" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-[1.05rem] rounded-[1.15rem] border border-gold-700/15" />
        <div aria-hidden="true" className="absolute -right-5 -top-6 w-32 rotate-12">
          <RibbonBow />
        </div>

        <p className="font-sans text-[0.66rem] font-semibold uppercase tracking-mark text-gold-700">You’re invited to</p>
        <h1 id="invitation-title" className="mt-3 font-serif text-[clamp(2.3rem,4.2vw,3.4rem)] font-medium leading-[0.98] text-forest-800">
          The {celebration.shortName} <em className="font-normal italic text-berry-500">Celebration</em>
        </h1>

        <div aria-hidden="true" className="mx-auto mt-5 flex items-center justify-center gap-3 text-gold-700/70">
          <span className="h-px w-14 bg-gradient-to-r from-transparent to-gold-700/60" />
          <SnowflakeMark size={12} strokeWidth={4} />
          <span className="h-px w-14 bg-gradient-to-l from-transparent to-gold-700/60" />
        </div>

        {date ? (
          <>
            <p className="mt-5 font-serif text-[1.5rem] leading-tight text-forest-800">{date}</p>
            {where && <p className="mt-1 font-sans text-[0.92rem] text-forest-700">{where}</p>}
          </>
        ) : (
          <p className="mt-5 font-serif text-[1.35rem] italic leading-snug text-forest-700">
            {venue ? `${venue} · date coming soon` : 'Date & venue coming soon'}
          </p>
        )}
        {days !== null && days > 0 && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-forest-800 px-3.5 py-1 font-sans text-[0.68rem] font-semibold uppercase tracking-label text-gold-300">
            {days} {days === 1 ? 'sleep' : 'sleeps'} to go
          </p>
        )}

        <dl className="mt-7 grid grid-cols-2 gap-2.5 font-sans">
          {details.map((item, index) => (
            <div
              key={item.label}
              className={`rounded-2xl bg-gold-500/[0.07] px-4 py-3.5 ring-1 ring-inset ring-gold-700/20 ${
                details.length % 2 === 1 && index === details.length - 1 ? 'col-span-2' : ''
              }`}
            >
              <dt className="text-[0.58rem] font-semibold uppercase tracking-label text-gold-700">{item.label}</dt>
              <dd className="mt-1 font-serif text-[1.2rem] leading-tight text-forest-800">{item.value}</dd>
            </div>
          ))}
        </dl>

        {celebration.schedule.length > 0 && (
          <ol className="mt-7 space-y-3 border-t border-dashed border-gold-700/30 pt-6 text-left">
            {celebration.schedule.map((item, index) => (
              <motion.li
                key={item.time}
                className="grid grid-cols-[3.4rem_1fr] gap-3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, ease: velvetEase, delay: 0.6 + index * 0.08 }}
              >
                <span className="pt-0.5 font-sans text-[0.8rem] font-semibold tabular text-berry-500">{item.time}</span>
                <span>
                  <span className="block font-serif text-[1.2rem] leading-tight text-forest-800">{item.title}</span>
                  <span className="block font-sans text-[0.82rem] text-forest-700/80">{item.detail}</span>
                </span>
              </motion.li>
            ))}
          </ol>
        )}

        <ChristmasButton variant="velvet" className="mt-8" trailingIcon={<ArrowRight size={15} strokeWidth={1.8} />} onClick={findYourSnowflake}>
          {assignment ? 'See your snowflake' : 'Find your snowflake'}
        </ChristmasButton>
      </motion.article>
    </motion.div>
  )
}
