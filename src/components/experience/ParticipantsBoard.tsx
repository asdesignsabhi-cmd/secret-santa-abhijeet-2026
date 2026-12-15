import { AnimatePresence, motion } from 'framer-motion'
import { Check, Lock, MapPin, UserPlus } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { GlassCard } from '../ui/GlassCard'
import { Monogram } from '../ui/Monogram'
import { cn } from '../../lib/cn'
import { rise, velvetEase } from '../../lib/motion'
import { celebration } from '../../config/event'
import { signOutUrl } from '../../services/azureApi'
import { christmasApi } from '../../services/christmasApi'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'
import type { Employee } from '../../types'

const MAX_WISH = 600

const field =
  'w-full rounded-2xl bg-forest-950/45 px-4 py-3 font-sans text-[0.95rem] text-snow ring-1 ring-gold-500/25 transition-shadow placeholder:text-ivory/40 focus:outline-none focus:ring-2 focus:ring-gold-300/70'

const label = 'mb-2 block font-sans text-[0.66rem] font-medium uppercase tracking-label text-gold-300/90'

function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-2xl px-4 py-3 font-sans text-[0.85rem] leading-snug ring-1',
        tone === 'error' && 'bg-berry-700/25 text-ivory ring-berry-300/30',
        tone === 'success' && 'bg-forest-700/30 text-ivory ring-gold-500/30',
        tone === 'info' && 'bg-forest-950/40 text-ivory/75 ring-gold-500/20',
      )}
    >
      {children}
    </p>
  )
}

function PrivacyNote() {
  return (
    <p className="flex items-start gap-2 font-sans text-[0.78rem] leading-snug text-ivory/60">
      <Lock size={13} strokeWidth={1.8} className="mt-0.5 shrink-0 text-gold-500" aria-hidden="true" />
      Only you can see your wish here — and your Secret Santa, once they draw your name. It never appears on this list.
    </p>
  )
}

function WishEditor() {
  const myWish = useExperience((state) => state.myWish)
  const saveMyWish = useExperience((state) => state.saveMyWish)
  const viewer = useExperience((state) => state.platform.viewer)
  const [draft, setDraft] = useState(myWish?.wish ?? '')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const id = useId()
  const dirty = draft.trim() !== (myWish?.wish ?? '')

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !dirty) return
    setSaving(true)
    setStatus(null)
    const outcome = await saveMyWish(draft)
    setSaving(false)
    setStatus(outcome.ok ? { tone: 'success', text: 'Saved — your Secret Santa will see this.' } : { tone: 'error', text: outcome.message })
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex items-center gap-4">
        {viewer && <Monogram name={viewer.name} />}
        <div className="min-w-0">
          <p className="font-sans text-[0.66rem] font-medium uppercase tracking-label text-gold-500">You’re in the circle</p>
          <p className="truncate font-serif text-[1.6rem] leading-tight text-snow">{viewer?.name}</p>
        </div>
      </div>
      <div>
        <label htmlFor={id} className={label}>
          Your wishlist
        </label>
        <textarea
          id={id}
          rows={5}
          maxLength={MAX_WISH}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
            setStatus(null)
          }}
          placeholder="A good book, something for my desk, anything musical…"
          className={cn(field, 'resize-y leading-relaxed')}
        />
        <p className="mt-1.5 text-right font-sans text-[0.72rem] text-ivory/45">
          {draft.length}/{MAX_WISH}
        </p>
      </div>
      <PrivacyNote />
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <ChristmasButton type="submit" size="md" disabled={saving || !dirty} trailingIcon={<Check size={15} strokeWidth={2} />}>
        {saving ? 'Saving…' : 'Save my wish'}
      </ChristmasButton>
    </form>
  )
}

function SuggestedMatch({ onLinked }: { onLinked: () => void }) {
  const suggestion = useExperience((state) => state.platform.suggestion)
  const claimIdentity = useExperience((state) => state.claimIdentity)
  const [dismissed, setDismissed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  if (!suggestion || dismissed) return null

  const confirm = async () => {
    setSaving(true)
    setProblem(null)
    const outcome = await claimIdentity(suggestion)
    setSaving(false)
    if (outcome === 'ok') onLinked()
    else if (outcome === 'taken') setDismissed(true)
    else setProblem('Couldn’t link your name just now — please try again.')
  }

  return (
    <div className="mb-6 space-y-4 rounded-2xl bg-gold-500/10 p-4 ring-1 ring-gold-300/40">
      <p className="font-sans text-[0.66rem] font-medium uppercase tracking-label text-gold-300">Is this you?</p>
      <div className="flex items-center gap-3">
        <Monogram name={suggestion.name} size="sm" />
        <span className="min-w-0">
          <span className="block truncate font-serif text-[1.35rem] leading-tight text-snow">{suggestion.name}</span>
          <span className="block font-sans text-[0.76rem] text-ivory/60">Already on the list under another email.</span>
        </span>
      </div>
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <ChristmasButton type="button" size="md" disabled={saving} onClick={confirm} trailingIcon={<Check size={15} strokeWidth={2} />}>
          {saving ? 'Linking…' : 'Yes, that’s me'}
        </ChristmasButton>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="font-sans text-[0.8rem] text-ivory/60 underline decoration-gold-500/40 underline-offset-4 hover:text-ivory"
        >
          No, that’s not me
        </button>
      </div>
    </div>
  )
}

function JoinForm({ onJoined }: { onJoined: () => void }) {
  const viewerName = useExperience((state) => state.platform.viewerName)
  const viewerEmail = useExperience((state) => state.platform.viewerEmail)
  const joinCircle = useExperience((state) => state.joinCircle)
  const [name, setName] = useState(viewerName ?? '')
  const [location, setLocation] = useState('')
  const [wish, setWish] = useState('')
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const ids = { name: useId(), location: useId(), wish: useId(), places: useId() }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setProblem(null)
    const outcome = await joinCircle({ name, location, wish })
    setSaving(false)
    if (outcome.ok) onJoined()
    else setProblem(outcome.message)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <p className="font-sans text-[0.66rem] font-medium uppercase tracking-label text-gold-500">New here?</p>
        <h2 className="mt-1 font-serif text-[1.8rem] leading-tight text-snow">Register yourself</h2>
        {viewerEmail && (
          <p className="mt-1 font-sans text-[0.8rem] text-ivory/60">
            You’ll register as <strong className="font-medium text-ivory">{viewerEmail}</strong>.
          </p>
        )}
      </div>
      <div>
        <label htmlFor={ids.name} className={label}>
          Your name
        </label>
        <input id={ids.name} required minLength={2} maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className={field} autoComplete="name" />
      </div>
      <div>
        <label htmlFor={ids.location} className={label}>
          Location
        </label>
        <input
          id={ids.location}
          list={ids.places}
          maxLength={40}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder={celebration.locations[0] ?? 'Your office'}
          className={field}
        />
        <datalist id={ids.places}>
          {celebration.locations.map((place) => (
            <option key={place} value={place} />
          ))}
        </datalist>
      </div>
      <div>
        <label htmlFor={ids.wish} className={label}>
          Your wishlist <span className="normal-case tracking-normal text-ivory/45">(optional)</span>
        </label>
        <textarea
          id={ids.wish}
          rows={3}
          maxLength={MAX_WISH}
          value={wish}
          onChange={(event) => setWish(event.target.value)}
          placeholder="A good book, something for my desk, anything musical…"
          className={cn(field, 'resize-y leading-relaxed')}
        />
      </div>
      <PrivacyNote />
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex flex-col items-start gap-4">
        <ChristmasButton type="submit" size="md" disabled={saving} sparkle trailingIcon={<UserPlus size={15} strokeWidth={1.8} />}>
          {saving ? 'Registering…' : 'Register me'}
        </ChristmasButton>
        <p className="font-sans text-[0.8rem] leading-relaxed text-ivory/60">
          Already on the list under another email?{' '}
          <button
            type="button"
            onClick={() => navigate('identify')}
            className="whitespace-nowrap text-gold-300 underline decoration-gold-500/40 underline-offset-4 transition-colors hover:text-ivory"
          >
            Find your name
          </button>
        </p>
      </div>
    </form>
  )
}

function YourCorner({ onJoined }: { onJoined: () => void }) {
  const platform = useExperience((state) => state.platform)

  let content: ReactNode
  if (platform.host !== 'azure') {
    content = (
      <Notice>
        This preview lists sample colleagues. On the live site you’ll sign in first, and you can add yourself and
        write your wish here.
      </Notice>
    )
  } else if (platform.excluded) {
    content = (
      <div className="space-y-4">
        <Notice tone="error">
          You’re signed in as <strong className="font-medium">{platform.viewerEmail ?? platform.viewerName ?? 'another account'}</strong>. {' '}
          {platform.domains.length
            ? `Only ${platform.domains.map((domain) => `@${domain}`).join(', ')} accounts can take part — or ask the organiser to add you.`
            : 'This account isn’t on the list — ask the organiser to add you.'}
        </Notice>
        <a
          href={signOutUrl}
          className="inline-block font-sans text-[0.85rem] text-gold-300 underline decoration-gold-500/40 underline-offset-4 hover:text-gold-200"
        >
          Sign in with a different account
        </a>
      </div>
    )
  } else if (platform.viewer) {
    content = <WishEditor />
  } else if (platform.joinOpen) {
    content = (
      <>
        <SuggestedMatch onLinked={onJoined} />
        <JoinForm onJoined={onJoined} />
      </>
    )
  } else {
    content = (
      <Notice>
        The draw has started, so the circle is closed. If you should be in it, ask the organisers — or{' '}
        <button type="button" onClick={() => navigate('identify')} className="underline decoration-gold-500/40 underline-offset-4">
          find your name
        </button>{' '}
        if you’re already on the list under another email.
      </Notice>
    )
  }

  return <GlassCard className="p-6 sm:p-8">{content}</GlassCard>
}

/** Everyone in this year's Secret Santa (names only), plus a corner to join or update your wish. */
export function ParticipantsBoard() {
  const viewerId = useExperience((state) => state.platform.viewer?.id)
  // On small screens, put the registration form above the list so newcomers see it first.
  const registering = useExperience(
    (state) => state.platform.host === 'azure' && !state.platform.viewer && !state.platform.excluded && state.platform.joinOpen,
  )
  const [people, setPeople] = useState<Employee[] | null>(null)
  const [problem, setProblem] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let alive = true
    christmasApi
      .listEmployees()
      .then((list) => {
        if (!alive) return
        setPeople(list)
        setProblem(false)
      })
      .catch(() => alive && setProblem(true))
    return () => {
      alive = false
    }
  }, [version])

  return (
    <motion.div initial="hidden" animate="show" className="relative min-h-full px-4 pb-16 pt-28 sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_70%_at_50%_45%,rgba(7,23,18,0.6),rgba(7,23,18,0.9))]"
      />

      <header className="relative mx-auto max-w-3xl text-center">
        <motion.div variants={rise(0.1, 10)}>
          <Eyebrow>This year’s circle</Eyebrow>
        </motion.div>
        <motion.h1 variants={rise(0.22)} className="mt-5 font-serif text-[clamp(2.5rem,5vw,4.4rem)] font-medium leading-[0.96] text-snow">
          Every snowflake <em className="text-gold-foil font-normal italic">in the bowl.</em>
        </motion.h1>
        <motion.p variants={rise(0.34)} className="mt-4 font-sans text-[1rem] text-ivory/70" aria-live="polite">
          {people ? `${people.length} ${people.length === 1 ? 'person is' : 'people are'} taking part.` : 'Gathering the village…'}
        </motion.p>
      </header>

      <div className="relative mx-auto mt-12 grid max-w-[72rem] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <motion.section
          aria-label="Participants"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: velvetEase, delay: 0.4 }}
        >
          {problem && <Notice tone="error">We couldn’t load the list just now. Please refresh in a moment.</Notice>}
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence initial={false}>
              {people?.map((person) => {
                const you = person.id === viewerId
                return (
                  <motion.li
                    key={person.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      'frost flex items-center gap-3.5 rounded-2xl px-4 py-3',
                      you && 'ring-1 ring-gold-300/70 shadow-[0_0_0_4px_rgba(217,183,123,0.12)]',
                    )}
                  >
                    <Monogram name={person.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-sans text-[0.98rem] text-snow">{person.name}</span>
                        {you && (
                          <span className="shrink-0 rounded-full bg-gold-500/20 px-2 py-0.5 font-sans text-[0.6rem] font-semibold uppercase tracking-label text-gold-300">
                            You
                          </span>
                        )}
                      </span>
                      {person.location && (
                        <span className="mt-0.5 flex items-center gap-1 truncate font-sans text-[0.76rem] text-ivory/55">
                          <MapPin size={11} strokeWidth={1.8} aria-hidden="true" />
                          {person.location}
                        </span>
                      )}
                    </span>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        </motion.section>

        <motion.aside
          aria-label="Your corner"
          className={cn('lg:sticky lg:top-28', registering && 'order-first lg:order-none')}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: velvetEase, delay: 0.5 }}
        >
          <YourCorner onJoined={() => setVersion((count) => count + 1)} />
        </motion.aside>
      </div>
    </motion.div>
  )
}
