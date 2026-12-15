import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Search, ShieldCheck, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { GlassCard } from '../ui/GlassCard'
import { Monogram } from '../ui/Monogram'
import { cn } from '../../lib/cn'
import { rise, velvetEase } from '../../lib/motion'
import { signOutUrl } from '../../services/azureApi'
import { christmasApi } from '../../services/christmasApi'
import { useExperience } from '../../state/experience'
import { navigate } from '../../state/router'
import type { Employee } from '../../types'

const normalise = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  const q = normalise(query)
  if (!q) return text
  const index = normalise(text).indexOf(q)
  if (index < 0) return text
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-sm bg-transparent text-gold-300">{text.slice(index, index + q.length)}</mark>
      {text.slice(index + q.length)}
    </>
  )
}

interface ComboboxProps {
  employees: Employee[]
  loading: boolean
  onSelect: (employee: Employee) => void
  /** Participants already linked to another account. */
  unavailable?: ReadonlySet<string>
}

const subtitle = (employee: Employee) => employee.department || employee.location || ''

function EmployeeCombobox({ employees, loading, onSelect, unavailable }: ComboboxProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()

  const results = useMemo(() => {
    const q = normalise(query)
    const matches = q
      ? employees.filter(
          (employee) =>
            normalise(employee.name).includes(q) ||
            normalise(employee.preferredName).includes(q) ||
            normalise(subtitle(employee)).includes(q),
        )
      : employees
    return matches.slice(0, 40)
  }, [employees, query])

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0))

  useEffect(() => {
    const option = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
    option?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const choose = (employee: Employee) => {
    if (unavailable?.has(employee.id)) return
    setOpen(false)
    setQuery(employee.name)
    onSelect(employee)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, results.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      if (open && results[activeIndex]) {
        event.preventDefault()
        choose(results[activeIndex])
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const optionId = (employee: Employee) => `${listId}-${employee.id}`

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Find your name
      </label>
      <div
        className={cn(
          'frost flex h-[4.25rem] items-center gap-3 rounded-full pl-6 pr-3 transition-[border-color,box-shadow] duration-500',
          open && 'border-gold-500/55 shadow-[0_0_0_4px_rgba(217,183,123,0.12),0_30px_80px_-30px_rgba(3,12,9,0.8)]',
        )}
      >
        <Search size={19} strokeWidth={1.6} className="shrink-0 text-gold-500" aria-hidden="true" />
        <input
          ref={inputRef}
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[activeIndex] ? optionId(results[activeIndex]) : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Find your name…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent font-sans text-[1.08rem] text-snow outline-none placeholder:text-ivory/45 focus-visible:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              setOpen(true)
              inputRef.current?.focus()
            }}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ivory/60 transition-colors hover:bg-ivory/10 hover:text-ivory"
          >
            <X size={17} strokeWidth={1.6} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label="Employees"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.3, ease: velvetEase }}
            className="frost absolute inset-x-0 top-full z-10 mt-3 max-h-[min(19rem,42vh)] origin-top overflow-y-auto overscroll-contain rounded-[1.5rem] p-2"
          >
            {loading && <li className="px-4 py-5 text-center font-serif text-lg italic text-ivory/60">Gathering the village…</li>}
            {!loading && results.length === 0 && (
              <li className="px-4 py-5 text-center font-serif text-lg italic text-ivory/60">
                No one by that name in the village yet.
              </li>
            )}
            {results.map((employee, index) => {
              const taken = unavailable?.has(employee.id) ?? false
              return (
                <li
                  key={employee.id}
                  id={optionId(employee)}
                  data-index={index}
                  role="option"
                  aria-selected={index === activeIndex}
                  aria-disabled={taken || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(employee)}
                  onMouseMove={() => setActive(index)}
                  className={cn(
                    'flex items-center gap-3.5 rounded-2xl px-3 py-2.5 transition-colors duration-200',
                    taken ? 'cursor-not-allowed opacity-45' : 'cursor-pointer',
                    index === activeIndex && !taken ? 'bg-gold-500/15' : !taken && 'hover:bg-ivory/5',
                  )}
                >
                  <Monogram name={employee.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-sans text-[0.98rem] text-snow">
                      <Highlight text={employee.name} query={query} />
                    </span>
                    <span className="block truncate font-sans text-[0.76rem] text-ivory/55">
                      {taken ? 'Already linked to another account' : subtitle(employee)}
                    </span>
                  </span>
                  {index === activeIndex && !taken && <ArrowRight size={15} className="shrink-0 text-gold-500" aria-hidden="true" />}
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

function SignedInNote({ email, children }: { email: string; children?: ReactNode }) {
  return (
    <p className="mb-5 flex items-start gap-3 rounded-2xl bg-forest-950/40 px-4 py-3 font-sans text-[0.82rem] leading-snug text-ivory/75 ring-1 ring-gold-500/20">
      <ShieldCheck size={16} strokeWidth={1.7} className="mt-0.5 shrink-0 text-gold-500" aria-hidden="true" />
      <span>
        Signed in as <strong className="font-medium text-ivory">{email}</strong>
        {children}
      </span>
    </p>
  )
}

function NotAllowed({ email, domains }: { email: string | null; domains: string[] }) {
  return (
    <GlassCard className="p-7 sm:p-8">
      <p className="font-sans text-[0.66rem] font-medium uppercase tracking-label text-gold-500">Wrong account</p>
      <p className="mt-3 font-serif text-[1.6rem] leading-snug text-snow">
        You’re signed in as {email ? <strong className="font-medium text-candle">{email}</strong> : 'another account'}.
      </p>
      <p className="mt-4 font-sans text-[0.92rem] leading-relaxed text-ivory/70">
        {domains.length
          ? `Only ${domains.map((domain) => `@${domain}`).join(', ')} accounts can take part in this Secret Santa — or ask the organiser to add you.`
          : 'This account isn’t on the list for this Secret Santa — ask the organiser to add you.'}
      </p>
      <ChristmasButton variant="ghost" size="md" className="mt-6" onClick={() => window.location.assign(signOutUrl)}>
        Sign in with a different account
      </ChristmasButton>
    </GlassCard>
  )
}

/** "Before the magic begins…" — a gentle way to say who you are. */
export function EmployeeSelector() {
  const remembered = useExperience((state) => state.employee)
  const platform = useExperience((state) => state.platform)
  const identify = useExperience((state) => state.identify)
  const forgetIdentity = useExperience((state) => state.forgetIdentity)

  const claimIdentity = useExperience((state) => state.claimIdentity)

  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Employee | null>(remembered ?? platform.viewer)
  const [entering, setEntering] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const verified = Boolean(platform.viewer && selected?.id === platform.viewer.id)
  const claiming = platform.identity === 'claim' && !platform.viewer
  const unavailable = useMemo(() => new Set(platform.unavailable), [platform.unavailable])

  useEffect(() => {
    let alive = true
    christmasApi.listEmployees().then((list) => {
      if (!alive) return
      setEmployees(list)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  const returning = Boolean(remembered && selected?.id === remembered.id)

  const begin = async () => {
    if (!selected || entering) return
    setEntering(true)
    setProblem(null)
    try {
      if (claiming) {
        const outcome = await claimIdentity(selected)
        if (outcome === 'taken') {
          setProblem(`${selected.name} is already linked to another account. If that’s you, ask the organiser to reset it.`)
          setSelected(null)
          return
        }
        if (outcome === 'error') {
          setProblem('We couldn’t reach the village records just now. Please try again in a moment.')
          return
        }
      }
      const assignment = await christmasApi.getAssignment(selected.id)
      identify(selected, assignment)
      navigate('chamber')
    } finally {
      setEntering(false)
    }
  }

  return (
    <motion.div
      initial="hidden"
      animate="show"
      className="relative flex min-h-full flex-col justify-end px-5 pb-8 pt-28 sm:px-8 lg:justify-center lg:pb-16 lg:pl-[clamp(3rem,8vw,9rem)] lg:pr-0"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(0deg,rgba(7,23,18,0.94),rgba(7,23,18,0.72)_58%,rgba(7,23,18,0.15))] lg:bg-[linear-gradient(90deg,rgba(7,23,18,0.86),rgba(7,23,18,0.55)_38%,transparent_70%)]"
      />

      <div className="relative w-full max-w-[31rem]">
        <motion.div variants={rise(0.1, 10)}>
          <Eyebrow align="start">The Snowflake Chamber</Eyebrow>
        </motion.div>
        <motion.h1
          variants={rise(0.22)}
          className="mt-5 font-serif text-[clamp(2.6rem,5vw,4.6rem)] font-medium leading-[0.95] tracking-[-0.012em] text-snow"
        >
          Before the magic <em className="text-gold-foil font-normal italic">begins…</em>
        </motion.h1>
        <motion.p variants={rise(0.34)} className="mt-4 font-sans text-[1.05rem] text-ivory/75">
          {platform.viewer ? 'The village already knows who you are.' : 'Let’s find out who you are.'}
        </motion.p>

        <motion.div variants={rise(0.48)} className="mt-8">
          <AnimatePresence mode="wait" initial={false}>
            {platform.excluded ? (
              <motion.div key="excluded" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <NotAllowed email={platform.viewerEmail} domains={platform.domains} />
              </motion.div>
            ) : !selected ? (
              <motion.div
                key="search"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
                transition={{ duration: 0.5, ease: velvetEase }}
              >
                {(platform.viewerEmail ?? platform.viewerName) && (
                  <SignedInNote email={platform.viewerEmail ?? platform.viewerName ?? ''}>
                    {claiming
                      ? '. If the organisers added you under another email, find your name — it will be linked to this account, so only you can open your snowflake.'
                      : '.'}
                  </SignedInNote>
                )}
                {problem && (
                  <p role="alert" className="mb-4 rounded-2xl bg-berry-700/25 px-4 py-3 font-sans text-[0.85rem] text-ivory ring-1 ring-berry-300/30">
                    {problem}
                  </p>
                )}
                <EmployeeCombobox
                  employees={employees}
                  loading={loading}
                  onSelect={(employee) => {
                    setProblem(null)
                    setSelected(employee)
                  }}
                  unavailable={claiming ? unavailable : undefined}
                />
                <p className="mt-4 pl-6 font-sans text-[0.78rem] text-ivory/50">
                  Your snowflake is only ever shown to you.
                </p>
                {claiming && platform.joinOpen && (
                  <p className="mt-3 pl-6 font-sans text-[0.85rem] text-ivory/70">
                    Not on the list?{' '}
                    <button
                      type="button"
                      onClick={() => navigate('participants')}
                      className="text-gold-300 underline decoration-gold-500/40 underline-offset-4 hover:text-gold-200"
                    >
                      Register yourself
                    </button>
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="welcome"
                initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.7, ease: velvetEase }}
              >
                <GlassCard className="relative overflow-hidden p-7 sm:p-8">
                  <div aria-hidden="true" className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(closest-side,rgba(245,200,130,0.28),transparent)]" />
                  <div className="relative flex items-center gap-5">
                    <Monogram name={selected.name} size="lg" />
                    <div className="min-w-0">
                      <p className="font-sans text-[0.66rem] font-medium uppercase tracking-label text-gold-500">
                        {returning ? 'Welcome back' : 'You’re on the list'}
                      </p>
                      <p className="mt-1 truncate font-serif text-[2rem] leading-tight text-snow">{selected.name}</p>
                      <p className="flex items-center gap-1.5 truncate font-sans text-[0.85rem] text-ivory/60">
                        {verified && <ShieldCheck size={14} strokeWidth={1.8} className="shrink-0 text-gold-500" aria-label="Verified" />}
                        {verified ? 'Linked to your sign-in' : subtitle(selected)}
                      </p>
                    </div>
                  </div>
                  <p className="relative mt-6 font-serif text-[1.55rem] italic leading-snug text-candle" role="status">
                    Welcome to the Christmas wonderland!
                  </p>
                  {claiming && (
                    <p className="relative mt-3 font-sans text-[0.84rem] leading-relaxed text-ivory/65">
                      Continuing links <strong className="font-medium text-ivory">{selected.name}</strong> to{' '}
                      {platform.viewerEmail}. It can’t be switched later, so make sure it’s really you.
                    </p>
                  )}
                  {problem && (
                    <p role="alert" className="relative mt-3 font-sans text-[0.84rem] text-berry-300">
                      {problem}
                    </p>
                  )}
                  <div className="relative mt-7 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <ChristmasButton onClick={begin} disabled={entering} trailingIcon={<ArrowRight size={16} strokeWidth={1.8} />}>
                      {claiming ? 'Yes, that’s me' : 'Let the magic begin'}
                    </ChristmasButton>
                    {!verified && (
                      <button
                        type="button"
                        onClick={() => {
                          if (returning) forgetIdentity()
                          setProblem(null)
                          setSelected(null)
                        }}
                        className="rounded-full px-2 py-1 font-sans text-[0.8rem] text-ivory/60 underline decoration-gold-500/40 underline-offset-4 transition-colors hover:text-ivory"
                      >
                        Not you? Choose again
                      </button>
                    )}
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  )
}
