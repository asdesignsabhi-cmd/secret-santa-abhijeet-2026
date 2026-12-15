import { motion } from 'framer-motion'
import { ArrowLeft, Gift } from 'lucide-react'
import { useEffect } from 'react'
import { WaxSeal } from '../christmas/WaxSeal'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { GlassCard } from '../ui/GlassCard'
import { Monogram } from '../ui/Monogram'
import { budgetLabel, celebration, exchangeDay, exchangeHours, TBA } from '../../config/event'
import { burstSparkles } from '../../lib/sparkles'
import { lineReveal, rise } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'
import { useRecipient } from '../../state/useRecipient'

/** The closing scene: lanterns rise, the mission begins, the secret is kept. */
export function ChristmasFinale() {
  const employee = useExperience((state) => state.employee)
  const { recipient } = useRecipient()

  useEffect(() => {
    const timer = window.setTimeout(() => burstSparkles(window.innerWidth / 2, window.innerHeight * 0.32, 24), 1400)
    return () => window.clearTimeout(timer)
  }, [])

  const exchange = exchangeDay() ?? TBA
  const where = [exchangeHours(), celebration.exchange.venue].filter(Boolean).join(', ') || TBA

  return (
    <motion.div initial="hidden" animate="show" className="relative flex min-h-full flex-col items-center px-5 pb-20 pt-28 text-center sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_38%,rgba(7,23,18,0.62),rgba(7,23,18,0.2)_60%,transparent_80%)]"
      />

      <motion.div variants={rise(0.2, 10)} className="relative">
        <Eyebrow>Merry Christmas, {employee?.preferredName ?? 'friend'}</Eyebrow>
      </motion.div>

      <h1 className="relative mt-6 text-balance font-serif text-[clamp(2.5rem,min(6vw,9.5vh),6.2rem)] font-medium leading-[0.94] tracking-[-0.015em] text-snow [text-shadow:0_6px_40px_rgba(7,23,18,0.7)]">
        <span className="block overflow-hidden pb-[0.06em]">
          <motion.span className="block" variants={lineReveal(0.35)}>
            Your Christmas mission has
          </motion.span>
        </span>
        <span className="block overflow-hidden pb-[0.12em]">
          <motion.span className="block" variants={lineReveal(0.55)}>
            <em className="text-gold-foil font-normal italic">officially begun.</em>
          </motion.span>
        </span>
      </h1>

      <motion.div variants={rise(1.05)} className="relative mt-8 inline-flex items-center gap-4 rounded-[2rem] bg-forest-950/55 py-2 pl-2 pr-6 ring-1 ring-gold-500/25 backdrop-blur-md sm:rounded-full">
        <WaxSeal className="h-14 w-14" />
        <p className="text-left">
          <span className="block font-serif text-[1.45rem] italic leading-tight text-candle">Keep the surprise a secret!</span>
          <span className="block font-sans text-[0.78rem] text-ivory/60">No hints, no peeking — just a little Christmas magic.</span>
        </p>
      </motion.div>

      <motion.div variants={rise(1.3)} className="relative mt-10 w-full max-w-xl">
        <GlassCard className="p-6 text-left sm:p-7">
          <div className="flex items-center gap-4">
            {recipient && <Monogram name={recipient.name} />}
            <div className="min-w-0">
              <p className="font-sans text-[0.64rem] font-semibold uppercase tracking-label text-gold-500">You’re making Christmas special for</p>
              <p className="truncate font-serif text-[1.8rem] leading-tight text-snow">{recipient?.name ?? '…'}</p>
            </div>
          </div>
          <dl className="mt-5 grid gap-3 border-t border-gold-500/15 pt-5 font-sans text-[0.9rem] sm:grid-cols-3">
            <div>
              <dt className="text-[0.62rem] font-semibold uppercase tracking-label text-gold-500/90">Exchange</dt>
              <dd className="mt-1 text-ivory">{exchange}</dd>
            </div>
            <div>
              <dt className="text-[0.62rem] font-semibold uppercase tracking-label text-gold-500/90">Time & place</dt>
              <dd className="mt-1 text-ivory">{where}</dd>
            </div>
            <div>
              <dt className="text-[0.62rem] font-semibold uppercase tracking-label text-gold-500/90">Budget</dt>
              <dd className="mt-1 text-ivory">{budgetLabel()}</dd>
            </div>
          </dl>
        </GlassCard>
      </motion.div>

      <motion.div variants={rise(1.5)} className="relative mt-9 flex flex-col items-center gap-3 sm:flex-row">
        <ChristmasButton variant="ghost" size="md" icon={<Gift size={15} strokeWidth={1.7} />} onClick={() => navigate('workshop')}>
          Revisit their wishlist
        </ChristmasButton>
        <ChristmasButton size="md" icon={<ArrowLeft size={15} strokeWidth={1.7} />} onClick={() => navigate('village')}>
          Back to the village
        </ChristmasButton>
      </motion.div>

      <motion.p
        variants={rise(1.8)}
        className="relative mt-auto translate-y-6 rounded-full bg-forest-950/50 px-5 py-1.5 font-serif text-[1.1rem] italic text-ivory/80 backdrop-blur-sm"
      >
        Wishing you a warm, bright and magical Christmas.
      </motion.p>
    </motion.div>
  )
}
