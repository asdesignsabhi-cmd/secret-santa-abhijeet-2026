import { motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import type { ComponentType } from 'react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { SnowflakeChamberMiniature } from '../christmas/illustrations/SnowflakeChamberMiniature'
import { GiftWorkshopMiniature } from '../christmas/illustrations/GiftWorkshopMiniature'
import { PostOfficeMiniature } from '../christmas/illustrations/PostOfficeMiniature'
import { CelebrationSquareMiniature } from '../christmas/illustrations/CelebrationSquareMiniature'
import { destinations } from '../../config/destinations'
import { celebration, drawOpensLabel } from '../../config/event'
import type { DestinationInfo } from '../../config/destinations'
import { cn } from '../../lib/cn'
import { rise, velvetEase } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { JOURNEY, nextStep } from '../../lib/nextStep'
import type { NextStep } from '../../lib/nextStep'
import { navigate } from '../../state/router'
import type { DestinationId } from '../../types'

const miniatures: Record<DestinationId, ComponentType<{ className?: string }>> = {
  chamber: SnowflakeChamberMiniature,
  workshop: GiftWorkshopMiniature,
  'post-office': PostOfficeMiniature,
  celebration: CelebrationSquareMiniature,
}

function useNextStep(): NextStep {
  // On the live site, being matched by sign-in (or having just registered) is enough to be on the list.
  const onList = useExperience((state) => Boolean(state.employee ?? state.platform.viewer))
  const myWish = useExperience((state) => state.myWish)
  const assignment = useExperience((state) => state.assignment)
  const preview = useExperience((state) => state.platform.identity === 'pick')
  const joinOpen = useExperience((state) => state.platform.joinOpen)
  return nextStep({
    onList,
    joinOpen,
    // The sample preview keeps no wishes, so don't stop people there.
    hasWish: preview || Boolean(myWish?.wish.trim()),
    drawOpen: celebration.drawOpen,
    drawn: Boolean(assignment),
    drawOpens: drawOpensLabel(),
  })
}

function Journey({ next }: { next: NextStep }) {
  return (
    <ol aria-label="Your Secret Santa journey" className="mx-auto mt-6 flex max-w-max flex-wrap items-center justify-center gap-x-2 gap-y-2">
      {JOURNEY.map((label, i) => {
        const done = i < next.step
        const current = i === next.step
        return (
          <li key={label} className="flex items-center gap-2" aria-current={current ? 'step' : undefined}>
            {i > 0 && <span aria-hidden="true" className={cn('h-px w-5 sm:w-8', done || current ? 'bg-gold-300/70' : 'bg-ivory/20')} />}
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full bg-forest-950/70 px-3 py-1.5 font-sans backdrop-blur-md text-[0.62rem] font-semibold uppercase tracking-label ring-1 transition-colors',
                current && 'text-gold-300 ring-gold-300/70 shadow-[0_0_24px_-6px_rgba(245,200,130,0.7)]',
                done && 'text-ivory/80 ring-ivory/25',
                !done && !current && 'text-ivory/55 ring-ivory/15',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-4 place-items-center rounded-full text-[0.55rem]',
                  current ? 'bg-gold-300 text-forest-950' : done ? 'bg-ivory/20 text-snow' : 'bg-ivory/10',
                )}
              >
                {done ? <Check size={10} strokeWidth={3} /> : i + 1}
              </span>
              {label}
              {done && <span className="sr-only">(done)</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function DestinationCard({
  destination,
  index,
  featured,
  badge,
}: {
  destination: DestinationInfo
  index: number
  featured: boolean
  badge: string
}) {
  const hovered = useExperience((state) => state.hoveredDestination === destination.id)
  const setHovered = useExperience((state) => state.setHoveredDestination)
  const Miniature = miniatures[destination.id]

  return (
    <motion.li
      className="relative"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: velvetEase, delay: 0.55 + index * 0.1 }}
    >
      <button
        type="button"
        onClick={() => navigate(destination.stage)}
        onPointerEnter={() => setHovered(destination.id)}
        onPointerLeave={() => setHovered(null)}
        onFocus={() => setHovered(destination.id)}
        onBlur={() => setHovered(null)}
        aria-describedby={`destination-${destination.id}`}
        className={cn(
          'group frost relative flex h-full w-full flex-col items-center rounded-[1.6rem] px-4 pb-5 pt-[4.1rem] text-center transition-[transform,box-shadow,border-color] duration-700 ease-[var(--ease-velvet)] sm:px-5 lg:pt-[6.4rem]',
          'hover:-translate-y-1.5 focus-visible:-translate-y-1.5',
          featured
            ? 'border-gold-500/55 shadow-[0_0_0_1px_rgba(217,183,123,0.25),0_30px_80px_-30px_rgba(233,166,107,0.55)]'
            : 'hover:border-gold-500/45',
          hovered && 'border-gold-300/70',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-1/2 top-0 w-[7.25rem] -translate-x-1/2 -translate-y-[50%] transition-transform duration-700 ease-[var(--ease-velvet)] group-hover:-translate-y-[60%] group-hover:scale-[1.05] group-focus-visible:-translate-y-[60%] sm:w-[9.5rem] lg:w-[11.75rem]',
            featured && 'lg:w-[12.75rem]',
          )}
        >
          <span
            className={cn(
              'absolute inset-[18%] rounded-full bg-[radial-gradient(closest-side,rgba(245,200,130,0.5),transparent)] blur-xl transition-opacity duration-700',
              featured || hovered ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
            )}
          />
          <Miniature className="relative w-full drop-shadow-[0_18px_22px_rgba(3,12,9,0.45)]" />
        </span>

        {featured && (
          <span className="absolute right-3 top-3 rounded-full bg-[linear-gradient(160deg,#C9594F,#8F352F)] px-2.5 py-1 font-sans text-[0.56rem] font-semibold uppercase tracking-label text-snow ring-1 ring-gold-500/50 sm:right-4 sm:top-4">
            {badge}
          </span>
        )}

        <span className="font-serif text-[1.3rem] leading-[1.05] text-snow sm:text-[1.5rem] lg:text-[1.65rem]">
          {destination.title}
        </span>
        <span
          id={`destination-${destination.id}`}
          className="mt-2 hidden max-w-[22ch] text-[0.85rem] leading-snug text-ivory/65 sm:block"
        >
          {destination.description}
        </span>
        <span
          className={cn(
            'mt-auto inline-flex items-center gap-2 pt-4 font-sans text-[0.62rem] font-semibold uppercase tracking-label',
            featured ? 'text-gold-300' : 'text-gold-500',
          )}
        >
          {destination.action}
          <ArrowRight size={13} strokeWidth={2} className="transition-transform duration-500 group-hover:translate-x-1" />
        </span>
      </button>
    </motion.li>
  )
}

/** The main navigation: four little places in the village, one big secret. */
export function VillageNavigation() {
  const next = useNextStep()
  return (
    <motion.div className="flex min-h-full flex-col" initial="hidden" animate="show">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[42%] bg-gradient-to-b from-forest-950/75 via-forest-950/30 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-forest-950/80 via-forest-950/35 to-transparent"
      />

      <header className="relative px-6 pt-[clamp(6rem,13vh,8.5rem)] text-center">
        <motion.div variants={rise(0.15, 10)}>
          <Eyebrow>The Christmas Village</Eyebrow>
        </motion.div>
        <motion.h1
          variants={rise(0.3)}
          className="mt-4 font-serif text-[clamp(2.4rem,4.6vw,4.4rem)] font-medium leading-[0.95] tracking-[-0.01em] text-snow [text-shadow:0_4px_30px_rgba(7,23,18,0.6)]"
        >
          Where shall we <em className="text-gold-foil font-normal italic">wander</em> first?
        </motion.h1>
        <motion.p
          variants={rise(0.45)}
          className="mx-auto mt-4 max-w-[46ch] text-pretty text-[clamp(0.95rem,1.1vw,1.08rem)] leading-relaxed text-ivory/75"
        >
          {next.hint}
        </motion.p>
        <motion.div variants={rise(0.55)}>
          <Journey next={next} />
        </motion.div>
        {next.action && next.stage && (
          <motion.div variants={rise(0.65)} className="mt-6 flex flex-col items-center gap-3">
            <ChristmasButton icon={<ArrowRight size={16} strokeWidth={1.7} />} onClick={() => navigate(next.stage!)}>
              {next.action}
            </ChristmasButton>
            {next.secondary && (
              <button
                type="button"
                onClick={() => navigate(next.secondary!.stage)}
                className="rounded-full bg-forest-950/50 px-3 py-1 font-sans text-[0.82rem] text-ivory/75 underline decoration-gold-500/40 underline-offset-4 backdrop-blur-sm transition-colors hover:text-snow"
              >
                {next.secondary.label}
              </button>
            )}
          </motion.div>
        )}
      </header>

      <nav aria-label="Village destinations" className="relative mt-auto px-4 pb-[clamp(1.25rem,4vh,2.75rem)] pt-24 sm:px-6">
        <ul className="pointer-events-auto mx-auto grid max-w-[78rem] grid-cols-2 gap-x-3 gap-y-[5.25rem] sm:gap-x-4 lg:grid-cols-4 lg:gap-6">
          {destinations.map((destination, index) => (
            <DestinationCard
              key={destination.id}
              destination={destination}
              index={index}
              featured={destination.id === next.destination}
              badge="Next step"
            />
          ))}
        </ul>
      </nav>
    </motion.div>
  )
}
