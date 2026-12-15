import { motion } from 'framer-motion'
import { CalendarDays, Check, ExternalLink, MapPin, PenLine, Wallet } from 'lucide-react'
import type { CSSProperties } from 'react'
import { GiftVignette } from '../christmas/illustrations/GiftVignette'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { GlassCard } from '../ui/GlassCard'
import { budgetLabel, celebration, exchangeDay, formatClock, formatPrice, TBA } from '../../config/event'
import { cn } from '../../lib/cn'
import { rise, velvetEase } from '../../lib/motion'
import { useExperience } from '../../state/experience'
import { findYourSnowflake, navigate } from '../../state/router'
import { useRecipient } from '../../state/useRecipient'
import type { Employee, GiftCategory, WishlistItem } from '../../types'

const tagShape: CSSProperties = {
  clipPath: 'polygon(17% 0, 83% 0, 100% 6.5%, 100% 100%, 0 100%, 0 6.5%)',
}

const restingTilt = [-2.2, 1.6, -1.2, 2.4, -1.8, 1.2]
const dropOffsets = ['lg:mt-0', 'lg:mt-12', 'lg:mt-5', 'lg:mt-16', 'lg:mt-3', 'lg:mt-10']

function GiftTag({ item, index, recipientName }: { item: WishlistItem; index: number; recipientName: string }) {
  const tilt = restingTilt[index % restingTilt.length]
  return (
    <motion.li
      className={cn('relative flex justify-center pt-12', dropOffsets[index % dropOffsets.length])}
      initial={{ opacity: 0, y: -50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 80, damping: 13, delay: 0.15 + index * 0.12 }}
    >
      <motion.article
        aria-labelledby={`gift-${item.id}`}
        tabIndex={0}
        className="group relative w-full max-w-[19.5rem] origin-top outline-none"
        initial={{ rotate: tilt }}
        animate={{ rotate: [tilt, tilt * -0.6, tilt] }}
        whileHover={{ rotate: 0, y: -6 }}
        whileFocus={{ rotate: 0, y: -6 }}
        transition={{ rotate: { duration: 5 + index, repeat: Infinity, ease: 'easeInOut' }, y: { type: 'spring', stiffness: 300, damping: 22 } }}
      >
        <svg aria-hidden="true" className="absolute -top-12 left-1/2 h-14 w-6 -translate-x-1/2" viewBox="0 0 24 56">
          <path d="M12 0 C 9 16, 15 30, 12 46" stroke="#C9A464" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M12 0 C 15 16, 9 30, 12 46" stroke="#A9844B" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.6" />
        </svg>

        <div className="drop-shadow-[0_22px_32px_rgba(3,12,9,0.55)] transition-[filter] duration-500 group-hover:drop-shadow-[0_28px_40px_rgba(3,12,9,0.65)]">
          <div className="paper relative px-6 pb-7 pt-10 text-left" style={tagShape}>
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-[0.95rem] h-4 w-4 -translate-x-1/2 rounded-full bg-forest-900/85 ring-[3px] ring-gold-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]"
            />
            <span aria-hidden="true" className="absolute right-5 top-5 font-sans text-[0.6rem] font-semibold tracking-label text-gold-700">
              N° {String(index + 1).padStart(2, '0')}
            </span>

            <div className="flex justify-center">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt=""
                  className="aspect-[4/3] w-full rounded-xl object-cover ring-1 ring-gold-700/30"
                  loading="lazy"
                />
              ) : item.category ? (
                <GiftVignette kind={item.category} className="h-28 w-28 transition-transform duration-700 ease-[var(--ease-velvet)] group-hover:-translate-y-1 group-hover:scale-105" />
              ) : null}
            </div>

            <h3 id={`gift-${item.id}`} className="mt-3 font-serif text-[1.62rem] font-medium leading-[1.05] text-forest-800">
              {item.name}
            </h3>
            <p className="mt-2 font-sans text-[0.9rem] leading-relaxed text-forest-700/90">{item.description}</p>

            {item.price && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[linear-gradient(135deg,#F3DDAA,#D9B77B)] px-3 py-1 font-sans text-[0.72rem] font-semibold text-forest-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
                <span className="sr-only">Budget:</span>
                <span className="tabular">{formatPrice(item.price)}</span>
              </p>
            )}

            {item.notes && (
              <p className="mt-4 flex gap-2 border-t border-dashed border-gold-700/35 pt-3 font-serif text-[1.08rem] italic leading-snug text-berry-700">
                <PenLine size={14} strokeWidth={1.7} className="mt-1 shrink-0 text-gold-700" aria-hidden="true" />
                <span>
                  <span className="sr-only">A note from {recipientName}: </span>“{item.notes}”
                </span>
              </p>
            )}

            {item.link && (
              <a
                href={item.link}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 font-sans text-[0.72rem] font-semibold uppercase tracking-label text-forest-700 underline decoration-gold-500/60 underline-offset-4"
              >
                Where to find it <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </motion.article>
    </motion.li>
  )
}

function Garland() {
  const bulbs = Array.from({ length: 15 }, (_, i) => {
    const x = 40 + i * 80
    const y = 30 + Math.sin((i / 14) * Math.PI * 3) * 10 + Math.sin((i / 14) * Math.PI) * 18
    return { x, y, delay: (i * 0.37) % 2.8 }
  })
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 80" preserveAspectRatio="none" className="absolute inset-x-0 top-0 hidden h-20 w-full lg:block">
      <defs>
        <filter id="garland-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <path d="M0 22 C 200 62, 400 2, 600 40 S 1000 2, 1200 22" stroke="#1E4234" strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d="M0 22 C 200 62, 400 2, 600 40 S 1000 2, 1200 22" stroke="#2E5A47" strokeWidth="9" fill="none" strokeDasharray="2 5" strokeLinecap="round" />
      <path d="M0 22 C 200 62, 400 2, 600 40 S 1000 2, 1200 22" stroke="#3F6E57" strokeWidth="4" fill="none" strokeDasharray="1 9" strokeLinecap="round" />
      {bulbs.map((bulb, i) => (
        <g key={i} style={{ animation: `bulb-twinkle 2.6s ease-in-out ${bulb.delay}s infinite`, transformOrigin: `${bulb.x}px ${bulb.y}px` }}>
          <circle cx={bulb.x} cy={bulb.y + 8} r="9" fill={i % 4 === 0 ? '#E9775F' : '#F5C98A'} filter="url(#garland-glow)" opacity="0.8" />
          <ellipse cx={bulb.x} cy={bulb.y + 8} rx="3.4" ry="4.6" fill={i % 4 === 0 ? '#F3A08F' : '#FFE7BE'} />
        </g>
      ))}
    </svg>
  )
}

function LockedWorkshop() {
  return (
    <motion.div initial="hidden" animate="show" className="relative flex min-h-full flex-col items-center justify-center px-6 py-28 text-center">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(20,12,6,0.45),rgba(12,8,4,0.85)_70%)]" />
      <motion.div variants={rise(0.1, 10)} className="relative">
        <Eyebrow>The Gift Workshop</Eyebrow>
      </motion.div>
      <motion.h1 variants={rise(0.25)} className="relative mt-5 max-w-[18ch] font-serif text-[clamp(2.4rem,5vw,4.4rem)] font-medium leading-[0.98] text-snow">
        The workshop is waiting for <em className="text-gold-foil font-normal italic">your snowflake.</em>
      </motion.h1>
      <motion.p variants={rise(0.4)} className="relative mt-5 max-w-[40ch] text-ivory/75">
        Draw your snowflake in the Snowflake Chamber, then come back here to unwrap their wishlist.
      </motion.p>
      <motion.div variants={rise(0.55)} className="relative mt-9">
        <ChristmasButton onClick={findYourSnowflake}>Find your snowflake</ChristmasButton>
      </motion.div>
    </motion.div>
  )
}

const PLACEHOLDER_WISH = /^(?:thinking|loading|tbd|tba|tbc|not sure(?: yet)?|will (?:update|add)|coming soon|\?+|-+|\.+|…+)?[\s.…!?]*$/i
const OPEN_WISH = /\b(?:any ?thing|idk|surprise me)\b/i
const NUDGE_POOL: GiftCategory[] = ['candle', 'sweets', 'plant', 'book', 'mug', 'game']

/** A few gentle gift ideas for open-ended wishes — never one they've ruled out. */
function nudgesFor(wish: string): GiftCategory[] {
  const ruledOut = /\b(?:except|no|not|but not)\s+(\w+)/i.exec(wish)?.[1]?.toLowerCase() ?? ''
  const preferred: GiftCategory[] = /music/i.test(wish) ? ['music'] : []
  return [...preferred, ...NUDGE_POOL.filter((kind) => !ruledOut.startsWith(kind))].slice(0, 4)
}

function WishCard({ wish, recipient }: { wish: string; recipient: Employee | null }) {
  const deciding = PLACEHOLDER_WISH.test(wish.trim())
  const open = deciding || (OPEN_WISH.test(wish) && wish.length <= 30)
  const nudges = nudgesFor(wish)
  const name = recipient?.preferredName ?? 'They'
  return (
    <motion.figure
      className="relative mx-auto flex max-w-[34rem] justify-center pt-12"
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 70, damping: 13, delay: 0.35 }}
    >
      <motion.div
        className="relative w-full origin-top"
        animate={{ rotate: [-1.4, 1, -1.4] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <svg aria-hidden="true" className="absolute -top-12 left-1/2 h-14 w-6 -translate-x-1/2" viewBox="0 0 24 56">
          <path d="M12 0 C 9 16, 15 30, 12 46" stroke="#C9A464" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
        <div className="drop-shadow-[0_26px_40px_rgba(3,12,9,0.6)]">
          <div className="paper relative px-8 pb-9 pt-12 text-center sm:px-12" style={tagShape}>
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-[1.05rem] h-4 w-4 -translate-x-1/2 rounded-full bg-forest-900/85 ring-[3px] ring-gold-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]"
            />
            <p className="font-sans text-[0.64rem] font-semibold uppercase tracking-label text-gold-700">
              {deciding ? 'Still deciding' : 'In their own words'}
            </p>
            <blockquote className="mt-4 text-balance font-serif text-[clamp(1.7rem,3.4vw,2.35rem)] italic leading-[1.15] text-forest-800">
              {deciding ? (wish ? `“${wish}”` : '“Hmm…”') : `“${wish}”`}
            </blockquote>
            <figcaption className="mt-4 font-sans text-[0.7rem] font-semibold uppercase tracking-label text-gold-700">
              — {[recipient?.name, recipient?.location || recipient?.department].filter(Boolean).join(', ')}
            </figcaption>
            {deciding && (
              <p className="mx-auto mt-5 max-w-[34ch] font-sans text-[0.92rem] leading-relaxed text-forest-700">
                {name} hasn’t settled on a wish yet. Peek back here later — or trust your instincts.
              </p>
            )}
            {open && (
              <div className="mt-6 border-t border-dashed border-gold-700/35 pt-5">
                <p className="font-sans text-[0.62rem] font-semibold uppercase tracking-label text-gold-700">Need a little nudge?</p>
                <ul className="mt-3 flex justify-center gap-3">
                  {nudges.map((kind) => (
                    <li key={kind} className="flex flex-col items-center">
                      <GiftVignette kind={kind} className="h-14 w-14" />
                      <span className="mt-1 font-sans text-[0.7rem] capitalize text-forest-700/80">{kind}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.figure>
  )
}

/** A cosy workshop where the recipient's wishes hang like gift tags. */
export function WishlistWorkshop() {
  const assignment = useExperience((state) => state.assignment)
  const missionAccepted = useExperience((state) => state.missionAccepted)
  const acceptMission = useExperience((state) => state.acceptMission)
  const { recipient, wishlist, loading } = useRecipient()

  if (!assignment) return <LockedWorkshop />

  const name = recipient?.preferredName ?? 'your snowflake'
  const day = exchangeDay({ weekday: 'short', day: 'numeric', month: 'short' })
  const time = celebration.exchange.time
  const exchange = day ? [day, time && formatClock(time)].filter(Boolean).join(' · ') : TBA

  return (
    <motion.div initial="hidden" animate="show" className="relative min-h-full px-4 pb-24 pt-28 sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_40%,rgba(18,10,4,0.35),rgba(12,8,4,0.78)_80%)]"
      />

      <header className="relative mx-auto max-w-3xl text-center">
        <motion.div variants={rise(0.1, 10)}>
          <Eyebrow>The Gift Workshop</Eyebrow>
        </motion.div>
        <motion.h1
          variants={rise(0.22)}
          className="mt-5 font-serif text-[clamp(2.5rem,5.4vw,5rem)] font-medium leading-[0.96] tracking-[-0.012em] text-snow [text-shadow:0_4px_30px_rgba(12,8,4,0.7)]"
        >
          Time to make their Christmas <em className="text-gold-foil font-normal italic">special.</em>
        </motion.h1>
        <motion.p variants={rise(0.36)} className="mx-auto mt-5 max-w-[48ch] text-pretty text-[1.05rem] leading-relaxed text-ivory/80">
          A peek at what <strong className="font-medium text-candle">{recipient?.name ?? '…'}</strong> is wishing for. Pick something that feels like them — the thought is the real gift.
        </motion.p>
      </header>

      {wishlist?.note && (
        <motion.figure
          variants={rise(0.5)}
          className="relative mx-auto mt-10 max-w-md -rotate-1"
        >
          <div className="paper relative rounded-[1.1rem] px-7 py-6 shadow-[0_24px_50px_-24px_rgba(3,12,9,0.9)]">
            <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#E3887C,#8F352F)] shadow-[0_3px_6px_rgba(0,0,0,0.4)]" />
            <blockquote className="font-serif text-[1.35rem] italic leading-snug text-forest-800">“{wishlist.note}”</blockquote>
            <figcaption className="mt-3 font-sans text-[0.7rem] font-semibold uppercase tracking-label text-gold-700">
              — {[recipient?.name, recipient?.department || recipient?.location].filter(Boolean).join(', ')}
            </figcaption>
          </div>
        </motion.figure>
      )}

      <section aria-label={`${name}’s wishlist`} className="relative mx-auto mt-14 max-w-[84rem] lg:mt-16">
        <Garland />
        {loading && <p className="pt-16 text-center font-serif text-xl italic text-ivory/70">Unwrapping the wishlist…</p>}
        {!loading && wishlist && wishlist.items.length === 0 && wishlist.wish !== undefined && (
          <WishCard wish={wishlist.wish} recipient={recipient} />
        )}
        {!loading && wishlist && wishlist.items.length > 0 && (
          <ul className="grid justify-items-center gap-x-6 gap-y-2 sm:grid-cols-2 sm:gap-y-4 lg:grid-cols-4 lg:pt-6">
            {wishlist.items.map((item, index) => (
              <GiftTag key={item.id} item={item} index={index} recipientName={name} />
            ))}
          </ul>
        )}
        {!loading && !wishlist && (
          <p className="pt-16 text-center font-serif text-xl italic text-ivory/75">
            {name} hasn’t written a wishlist yet — a thoughtful surprise is always welcome.
          </p>
        )}
      </section>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: velvetEase }}
        className="relative mx-auto mt-16 max-w-4xl"
      >
        <GlassCard className="grid gap-5 px-6 py-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-gold-500/20 sm:px-2">
          {[
            { icon: Wallet, label: 'Budget', value: budgetLabel() },
            { icon: CalendarDays, label: 'Exchange', value: exchange },
            { icon: MapPin, label: 'Where', value: celebration.exchange.venue ?? TBA },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 sm:justify-center sm:px-5">
              <Icon size={18} strokeWidth={1.5} className="shrink-0 text-gold-500" aria-hidden="true" />
              <p className="text-left">
                <span className="block font-sans text-[0.62rem] font-semibold uppercase tracking-label text-gold-500/90">{label}</span>
                <span className="block font-sans text-[0.92rem] text-ivory">{value}</span>
              </p>
            </div>
          ))}
        </GlassCard>
      </motion.div>

      <motion.footer
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: velvetEase }}
        className="relative mx-auto mt-20 flex max-w-2xl flex-col items-center text-center"
      >
        <SnowflakeMark size={22} strokeWidth={3.4} className="text-gold-500" />
        <p className="mt-5 font-serif text-[clamp(2rem,4.4vw,3.6rem)] font-medium leading-[1] text-snow">
          Good things come to <em className="text-gold-foil font-normal italic">those who give.</em>
        </p>
        <ChristmasButton
          className="mt-10"
          onClick={() => {
            acceptMission()
            navigate('finale')
          }}
        >
          I’ve got this!
        </ChristmasButton>
        {missionAccepted && (
          <p className="mt-4 inline-flex items-center gap-2 font-sans text-[0.8rem] text-ivory/60">
            <Check size={14} className="text-gold-500" aria-hidden="true" /> Mission accepted — you’re all set.
          </p>
        )}
      </motion.footer>
    </motion.div>
  )
}
