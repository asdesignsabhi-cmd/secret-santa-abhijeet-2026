import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { SnowflakeMark } from '../christmas/illustrations/SnowflakeMark'
import { Eyebrow } from '../ui/Eyebrow'
import { velvetEase, rise } from '../../lib/motion'
import { christmasApi } from '../../services/christmasApi'
import type { ChristmasMessage, PostcardStamp } from '../../types'

function StampArt({ kind }: { kind: PostcardStamp }) {
  if (kind === 'snowflake') return <SnowflakeMark size={34} strokeWidth={4} className="text-snow" />
  if (kind === 'star')
    return (
      <svg viewBox="-20 -20 40 40" className="h-9 w-9">
        <path d="M0 -16 L4.6 -5 L16 -4.6 L7 3 L10 15 L0 8.6 L-10 15 L-7 3 L-16 -4.6 L-4.6 -5Z" fill="#F0D9A8" />
      </svg>
    )
  if (kind === 'bauble')
    return (
      <svg viewBox="-20 -20 40 40" className="h-9 w-9">
        <rect x="-3.5" y="-17" width="7" height="5" rx="1.5" fill="#D9B77B" />
        <circle cx="0" cy="2" r="13" fill="#FFFDF7" />
        <path d="M-13 2 Q0 7 13 2" stroke="#B84C43" strokeWidth="2.4" fill="none" />
        <circle cx="-5" cy="-3" r="3" fill="#fff" opacity="0.7" />
      </svg>
    )
  return (
    <svg viewBox="-20 -20 40 40" className="h-9 w-9">
      <path d="M0 -17 L9 -5 H5 L12 5 H6 L14 15 H-14 L-6 5 H-12 L-5 -5 H-9Z" fill="#FFFDF7" />
      <rect x="-2" y="15" width="4" height="4" fill="#D9B77B" />
    </svg>
  )
}

function Stamp({ kind }: { kind: PostcardStamp }) {
  const tones: Record<PostcardStamp, string> = {
    tree: 'bg-[linear-gradient(160deg,#3F6E57,#1E4234)]',
    star: 'bg-[linear-gradient(160deg,#C9594F,#8F352F)]',
    snowflake: 'bg-[linear-gradient(160deg,#2E5A47,#102C25)]',
    bauble: 'bg-[linear-gradient(160deg,#C9795F,#9C5A44)]',
  }
  return (
    <div className="rotate-3 rounded-[3px] bg-snow p-[5px] shadow-[0_2px_6px_rgba(0,0,0,0.2)] [mask-image:radial-gradient(circle_at_center,black_99%,transparent_100%)]">
      <div
        className={`flex h-[4.6rem] w-[3.9rem] flex-col items-center justify-center gap-1 ${tones[kind]}`}
        style={{ outline: '2px dotted rgba(255,253,247,0.9)', outlineOffset: '3px' }}
      >
        <StampArt kind={kind} />
        <span className="font-sans text-[0.5rem] font-semibold tracking-[0.2em] text-gold-300">2026</span>
      </div>
    </div>
  )
}

function Postmark() {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className="h-24 w-24 -rotate-12 text-forest-700/45">
      <defs>
        <path id={`${id}-ring`} d="M60 60 m-40 0 a40 40 0 1 1 80 0 a40 40 0 1 1 -80 0" />
      </defs>
      <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fontFamily="DM Sans Variable, sans-serif" fontSize="9.5" fontWeight="600" letterSpacing="3.2" fill="currentColor">
        <textPath href={`#${id}-ring`}>NORTH POLE POST · VILLAGE ·</textPath>
      </text>
      <text x="60" y="64" textAnchor="middle" fontFamily="DM Sans Variable, sans-serif" fontSize="11" fontWeight="700" letterSpacing="1.5" fill="currentColor">
        {new Date().getFullYear()}
      </text>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M100 ${46 + i * 9} q 8 -5 16 0 t 16 0`} fill="none" stroke="currentColor" strokeWidth="1.5" />
      ))}
    </svg>
  )
}

/** Little notes of cheer from around the office, posted as postcards. */
export function ChristmasPostOffice() {
  const [messages, setMessages] = useState<ChristmasMessage[]>([])
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)

  useEffect(() => {
    let alive = true
    christmasApi.listMessages().then((list) => alive && setMessages(list))
    return () => {
      alive = false
    }
  }, [])

  const total = messages.length
  const go = (step: number) => {
    if (!total) return
    setDirection(step)
    setIndex((current) => (current + step + total) % total)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') go(1)
    if (event.key === 'ArrowLeft') go(-1)
  }

  const message = messages[index]

  return (
    <motion.div
      initial="hidden"
      animate="show"
      className="relative flex min-h-full flex-col justify-center px-5 pb-14 pt-28 sm:px-8 lg:pl-[clamp(3rem,7vw,8rem)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(0deg,rgba(7,23,18,0.9),rgba(7,23,18,0.35)_60%,transparent)] lg:bg-[linear-gradient(90deg,rgba(7,23,18,0.88),rgba(7,23,18,0.55)_45%,transparent_75%)]"
      />
      <div className="relative w-full max-w-[36rem]">
        <motion.div variants={rise(0.1, 10)}>
          <Eyebrow align="start">The Christmas Post Office</Eyebrow>
        </motion.div>
        <motion.h1 variants={rise(0.22)} className="mt-5 font-serif text-[clamp(2.5rem,4.8vw,4.4rem)] font-medium leading-[0.96] text-snow">
          Little notes <em className="text-gold-foil font-normal italic">of cheer.</em>
        </motion.h1>
        <motion.p variants={rise(0.34)} className="mt-4 max-w-[42ch] text-ivory/75">
          Warm wishes posted by the village. Flip through the pile — there’s one for everyone.
        </motion.p>

        <motion.div
          variants={rise(0.48)}
          className="relative mt-10"
          role="region"
          aria-roledescription="carousel"
          aria-label="Christmas messages"
          tabIndex={0}
          onKeyDown={onKeyDown}
        >
          <div aria-hidden="true" className="paper absolute inset-0 translate-x-3 translate-y-3 rotate-[2.5deg] rounded-[1.2rem] opacity-70" />
          <div aria-hidden="true" className="paper absolute inset-0 translate-x-1.5 translate-y-1.5 -rotate-[1.5deg] rounded-[1.2rem] opacity-85" />
          <div className="relative min-h-[17.5rem]">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              {message && (
                <motion.article
                  key={message.id}
                  custom={direction}
                  aria-live="polite"
                  className="paper relative rounded-[1.2rem] p-6 shadow-[0_30px_70px_-30px_rgba(3,12,9,0.9)] sm:p-8"
                  initial={{ opacity: 0, x: direction * 80, rotate: direction * 4 }}
                  animate={{ opacity: 1, x: 0, rotate: index % 2 ? 0.8 : -0.8 }}
                  exit={{ opacity: 0, x: direction * -140, rotate: direction * -8, transition: { duration: 0.45, ease: velvetEase } }}
                  transition={{ duration: 0.7, ease: velvetEase }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <Postmark />
                    <Stamp kind={message.stamp} />
                  </div>
                  <p className="mt-2 font-serif text-[clamp(1.35rem,2vw,1.6rem)] italic leading-snug text-forest-800">
                    “{message.message}”
                  </p>
                  <p className="mt-5 border-t border-dashed border-gold-700/35 pt-4 font-sans text-[0.7rem] font-semibold uppercase tracking-label text-gold-700">
                    With love, {message.from} · {message.department}
                  </p>
                </motion.article>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <motion.div variants={rise(0.6)} className="relative mt-8 flex items-center gap-4">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous note"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full text-ivory ring-1 ring-inset ring-gold-500/40 transition-colors hover:bg-gold-500/10 hover:ring-gold-300"
          >
            <ArrowLeft size={18} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next note"
            className="inline-flex h-12 items-center gap-2 rounded-full px-6 font-sans text-[0.7rem] font-semibold uppercase tracking-label text-forest-900 bg-[linear-gradient(135deg,#F6E3B6,#D2AE70)] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-transform hover:-translate-y-0.5"
          >
            Next note <ArrowRight size={15} strokeWidth={1.8} />
          </button>
          <p className="ml-2 font-sans text-[0.78rem] tabular text-ivory/60" aria-live="polite">
            {total ? `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}` : ''}
          </p>
        </motion.div>
      </div>
    </motion.div>
  )
}
