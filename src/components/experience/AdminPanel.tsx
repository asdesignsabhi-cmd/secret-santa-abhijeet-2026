import { ArrowLeft, ArrowRight, Check, ClipboardPaste, Copy, Download, HeartHandshake, Link2, Lock, PartyPopper, RefreshCw, Settings2, Trash2, Unlink, Upload, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent, ReactNode } from 'react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { Eyebrow } from '../ui/Eyebrow'
import { GlassCard } from '../ui/GlassCard'
import { cn } from '../../lib/cn'
import { EXAMPLE_SHEET, parseCsv, parsePastedList, parseXlsx, rowsToPeople } from '../../lib/sheet'
import { adminApi } from '../../services/azureApi'
import type { AdminParticipant, AdminPerson, AdminState } from '../../services/azureApi'
import { applySavedEvent, useExperience } from '../../state/experience'
import { EventSettingsForm } from './EventSettingsForm'

const field =
  'h-10 w-full rounded-xl bg-forest-950/55 px-3 font-sans text-sm text-snow ring-1 ring-inset ring-gold-500/25 placeholder:text-ivory/35 focus:outline-none focus:ring-gold-300'
const smallButton =
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[0.72rem] text-gold-300 ring-1 ring-inset ring-gold-500/30 transition-colors hover:bg-gold-500/10 hover:text-ivory disabled:opacity-40'

type Message = { tone: 'error' | 'success'; text: string } | null

const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong — please try again.')

function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <GlassCard className="p-6 sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-snow">{title}</h2>
        {aside}
      </div>
      {children}
    </GlassCard>
  )
}

function Status({ message }: { message: Message }) {
  if (!message) return null
  return (
    <p role={message.tone === 'error' ? 'alert' : 'status'} className={cn('mt-3 font-sans text-[0.82rem]', message.tone === 'error' ? 'text-berry-300' : 'text-gold-300')}>
      {message.text}
    </p>
  )
}

function DrawControls({ state, count, onChange }: { state: AdminState; count: number; onChange: (state: AdminState) => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  const [code, setCode] = useState('')

  const update = async (change: { drawOpen?: boolean; joinCode?: string }, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(true)
    setMessage(null)
    try {
      onChange(await adminApi.update(change))
      setCode('')
      setMessage({ tone: 'success', text: 'Saved.' })
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  const setJoinCode = (event: FormEvent) => {
    event.preventDefault()
    void update({ joinCode: code })
  }

  return (
    <Section title="The draw">
      <p className="font-sans text-sm leading-relaxed text-ivory/75">
        {state.drawOpen
          ? 'The bowl is open — people can draw their snowflake now.'
          : state.locked
            ? 'The bowl is paused. The circle is fixed; reopen it to let people carry on drawing.'
            : `The bowl is closed while people register (${count} so far). Opening it fixes the circle: after that, nobody can register themselves and you can only add people here.`}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {state.drawOpen ? (
          <ChristmasButton size="sm" variant="ghost" disabled={busy} onClick={() => update({ drawOpen: false }, 'Pause the draw? Nobody will be able to draw until you reopen it.')}>
            Pause the draw
          </ChristmasButton>
        ) : (
          <ChristmasButton
            size="sm"
            disabled={busy}
            onClick={() =>
              update(
                { drawOpen: true },
                state.locked ? undefined : `Open the draw for ${count} people? Registration closes and the circle is fixed — you can still add late joiners here.`,
              )
            }
          >
            {state.locked ? 'Reopen the draw' : 'Open the draw'}
          </ChristmasButton>
        )}
      </div>

      <div className="mt-7 border-t border-gold-500/15 pt-5">
        <h3 className="font-sans text-[0.7rem] font-medium uppercase tracking-label text-gold-300/90">Join code</h3>
        <p className="mt-2 font-sans text-[0.82rem] leading-relaxed text-ivory/65">
          Share one code (say, in a team chat) and anyone can register with just their name — no account needed.
          {state.locked && ' Registration is closed now the draw has opened.'}
        </p>
        <p className="mt-3 font-sans text-sm text-ivory">
          {state.joinCode ? (
            <>
              Current code: <strong className="font-mono tracking-[0.15em] text-gold-200">{state.joinCode}</strong>
            </>
          ) : (
            <span className="text-ivory/55">No join code set.</span>
          )}
        </p>
        <form onSubmit={setJoinCode} className="mt-3 flex flex-wrap gap-2">
          <input value={code} onChange={(event) => setCode(event.target.value)} placeholder="Choose a code" className={cn(field, 'max-w-[12rem] uppercase')} />
          <button type="submit" disabled={busy || code.trim().length < 4} className={smallButton}>
            Set
          </button>
          <button type="button" disabled={busy} className={smallButton} onClick={() => update({ joinCode: 'generate' })}>
            <RefreshCw size={12} aria-hidden="true" /> Generate
          </button>
          {state.joinCode && (
            <button type="button" disabled={busy} className={smallButton} onClick={() => update({ joinCode: '' })}>
              Turn off
            </button>
          )}
        </form>
      </div>
      <Status message={message} />
    </Section>
  )
}

type Preview = { people: AdminPerson[]; warnings: string[]; source: string }

function downloadExample() {
  const url = URL.createObjectURL(new Blob([EXAMPLE_SHEET], { type: 'text/csv' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: 'secret-santa-people.csv' })
  link.click()
  URL.revokeObjectURL(url)
}

function AddPeople({ locked, onAdded }: { locked: boolean; onAdded: () => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  const [person, setPerson] = useState<AdminPerson>({ name: '', email: '' })
  const [pasting, setPasting] = useState(false)
  const [pasted, setPasted] = useState('')
  const [preview, setPreview] = useState<Preview | null>(null)

  const add = async (people: AdminPerson[], warnings: string[] = []) => {
    if (!people.length) {
      setMessage({ tone: 'error', text: warnings[0] ?? 'No people found.' })
      return
    }
    if (locked && !window.confirm(`The draw has started. Each of these ${people.length} people will be slotted into the circle with someone who hasn’t drawn yet. Continue?`)) return
    setBusy(true)
    setMessage(null)
    try {
      const { added, skipped } = await adminApi.add(people)
      const notes = skipped.map((skip) => `${skip.name}: ${skip.reason}`)
      setMessage({ tone: skipped.length ? 'error' : 'success', text: [`Added ${added.length}.`, ...notes].join(' ') })
      setPerson({ name: '', email: '' })
      setPreview(null)
      setPasted('')
      setPasting(false)
      onAdded()
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  const show = (result: { people: AdminPerson[]; warnings: string[] }, source: string) => {
    setMessage(null)
    if (!result.people.length) setMessage({ tone: 'error', text: result.warnings[0] ?? 'No names found — check the list and try again.' })
    else setPreview({ ...result, source })
  }

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const rows = file.name.toLowerCase().endsWith('.csv')
        ? parseCsv(await file.text())
        : parseXlsx(new Uint8Array(await file.arrayBuffer()), (await import('fflate')).unzipSync)
      show(rowsToPeople(rows), file.name)
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void add([{ name: person.name, ...(person.email?.trim() ? { email: person.email.trim() } : {}) }])
  }

  if (preview) {
    const shown = preview.people.slice(0, 50)
    return (
      <Section title="Check the list" aside={<p className="font-sans text-[0.78rem] text-ivory/60">from {preview.source}</p>}>
        <p className="font-sans text-[0.86rem] text-ivory/75">
          Found <strong className="text-snow">{preview.people.length}</strong> {preview.people.length === 1 ? 'person' : 'people'}. Nothing is saved until you add them.
        </p>
        <div className="-mx-2 mt-4 max-h-72 overflow-auto">
          <table className="w-full border-separate border-spacing-x-2 font-sans text-[0.82rem] text-ivory/85">
            <thead>
              <tr className="text-left text-[0.66rem] uppercase tracking-label text-gold-300/80">
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 font-medium">Email</th>
                <th className="pb-2 font-medium">Location</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={`${row.name}|${row.email ?? ''}`}>
                  <td className="border-t border-gold-500/10 py-1.5 text-snow">{row.name}</td>
                  <td className="max-w-[14rem] truncate border-t border-gold-500/10 py-1.5 text-ivory/60">{row.email || '—'}</td>
                  <td className="border-t border-gold-500/10 py-1.5 text-ivory/60">{row.location || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {preview.people.length > shown.length && <p className="mt-2 font-sans text-[0.78rem] text-ivory/55">…and {preview.people.length - shown.length} more.</p>}
        {preview.warnings.length > 0 && (
          <ul className="mt-3 space-y-1 font-sans text-[0.78rem] text-berry-300">
            {preview.warnings.slice(0, 8).map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <ChristmasButton size="sm" disabled={busy} onClick={() => add(preview.people)}>
            Add {preview.people.length} {preview.people.length === 1 ? 'person' : 'people'}
          </ChristmasButton>
          <button type="button" disabled={busy} className={smallButton} onClick={() => setPreview(null)}>
            Cancel
          </button>
        </div>
        <Status message={message} />
      </Section>
    )
  }

  return (
    <Section title="Add people">
      <p className="font-sans text-[0.82rem] leading-relaxed text-ivory/65">
        Upload a CSV or Excel sheet with a <strong>Name</strong> column and, optionally, <strong>Email</strong>, <strong>Location</strong> and{' '}
        <strong>Wish</strong> — or paste a list straight from a spreadsheet or an email’s “To” line. People whose email matches their sign-in are recognised
        automatically; anyone else can use their personal invite link.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className={cn(smallButton, 'cursor-pointer px-4 py-2 text-[0.8rem]', busy && 'pointer-events-none opacity-40')}>
          <Upload size={14} aria-hidden="true" /> Upload sheet
          <input type="file" accept=".csv,.xlsx" className="sr-only" onChange={upload} disabled={busy} />
        </label>
        <button type="button" aria-expanded={pasting} className={cn(smallButton, 'px-4 py-2 text-[0.8rem]')} onClick={() => setPasting(!pasting)}>
          <ClipboardPaste size={14} aria-hidden="true" /> Paste a list
        </button>
        <button type="button" className={cn(smallButton, 'px-4 py-2 text-[0.8rem]')} onClick={downloadExample}>
          <Download size={14} aria-hidden="true" /> Example sheet
        </button>
      </div>
      {pasting && (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault()
            show(parsePastedList(pasted), 'your pasted list')
          }}
        >
          <textarea
            aria-label="Paste a list of people"
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            rows={6}
            placeholder={'One person per line, e.g.\nJane Doe, jane.doe@yourcompany.com, London\nSam Lee\n\n…or paste rows from Excel, or an email “To” line.'}
            className={cn(field, 'h-auto py-2.5 leading-relaxed')}
          />
          <button type="submit" disabled={!pasted.trim()} className={cn(smallButton, 'mt-2 px-4')}>
            Preview
          </button>
        </form>
      )}
      <form onSubmit={submit} className="mt-5 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input required value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} placeholder="Full name" className={field} />
        <input type="email" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} placeholder="Email (optional)" className={field} />
        <button type="submit" disabled={busy} className={cn(smallButton, 'justify-center px-4')}>
          Add
        </button>
      </form>
      <Status message={message} />
    </Section>
  )
}

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={smallButton}
      title="Copy this person’s personal sign-in link"
      onClick={async () => {
        await navigator.clipboard.writeText(link)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1600)
      }}
    >
      {copied ? <Check size={12} aria-hidden="true" /> : <Link2 size={12} aria-hidden="true" />}
      {copied ? 'Copied' : 'Invite link'}
    </button>
  )
}

function PeopleTable({ people, state, invites, onChanged }: { people: AdminParticipant[]; state: AdminState; invites: boolean; onChanged: () => void }) {
  const [message, setMessage] = useState<Message>(null)

  const act = async (run: () => Promise<unknown>, confirmText: string) => {
    if (!window.confirm(confirmText)) return
    setMessage(null)
    try {
      await run()
      onChanged()
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
    }
  }

  const drawn = people.filter((person) => person.drawnAt).length
  const wished = people.filter((person) => person.hasWish).length

  return (
    <Section title="People" aside={<p className="font-sans text-[0.78rem] text-ivory/60">{people.length} taking part · {wished} wishes · {drawn} drawn</p>}>
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[40rem] border-separate border-spacing-x-2 font-sans text-[0.84rem] text-ivory/85">
          <thead>
            <tr className="text-left text-[0.66rem] uppercase tracking-label text-gold-300/80">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Email</th>
              <th className="pb-2 font-medium">Signed in</th>
              <th className="pb-2 font-medium">Wish</th>
              <th className="pb-2 font-medium">Drawn</th>
              <th className="pb-2 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className="align-middle">
                <td className="border-t border-gold-500/10 py-2.5 text-snow">
                  {person.name}
                  {person.location && <span className="ml-1.5 text-ivory/45">· {person.location}</span>}
                  {person.lateJoin && <span className="ml-1.5 text-[0.7rem] text-gold-300">late</span>}
                </td>
                <td className="max-w-[14rem] truncate border-t border-gold-500/10 py-2.5 text-ivory/60" title={[person.email, ...person.aliases].filter(Boolean).join(', ')}>
                  {person.email ?? (person.source === 'self' ? 'self-registered' : '—')}
                </td>
                <td className="border-t border-gold-500/10 py-2.5">{person.linked ? '✓' : '—'}</td>
                <td className="border-t border-gold-500/10 py-2.5">{person.hasWish ? '✓' : '—'}</td>
                <td className="border-t border-gold-500/10 py-2.5">{person.drawnAt ? new Date(person.drawnAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }) : '—'}</td>
                <td className="border-t border-gold-500/10 py-2.5">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {invites && <CopyLink link={person.inviteLink} />}
                    {person.linked && (
                      <button
                        type="button"
                        className={smallButton}
                        title="Forget the sign-ins linked to this name"
                        onClick={() => act(() => adminApi.unlink(person.id), `Unlink ${person.name}? They (or whoever claimed the name) will need to sign in and pick it again.`)}
                      >
                        <Unlink size={12} aria-hidden="true" /> Unlink
                      </button>
                    )}
                    {!state.locked && (
                      <button
                        type="button"
                        className={smallButton}
                        onClick={() => act(() => adminApi.remove(person.id), `Remove ${person.name} from the Secret Santa?`)}
                      >
                        <Trash2 size={12} aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {people.length === 0 && <p className="mt-2 font-sans text-sm text-ivory/60">Nobody yet — upload a sheet or share a join code.</p>}
      <Status message={message} />
    </Section>
  )
}

/** Pairs who mustn't draw each other (couples, housemates…). Editable until the draw opens. */
function KeepApart({ people, state, onChange }: { people: AdminParticipant[]; state: AdminState; onChange: (state: AdminState) => void }) {
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  const names = new Map(people.map((person) => [person.id, person.name]))
  const sorted = people.filter((person) => !person.lateJoin)

  const save = async (exclusions: [string, string][], done: string) => {
    setBusy(true)
    setMessage(null)
    try {
      onChange(await adminApi.update({ exclusions }))
      setMessage({ tone: 'success', text: done })
      return true
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
      return false
    } finally {
      setBusy(false)
    }
  }

  const add = async (event: FormEvent) => {
    event.preventDefault()
    if (!first || !second || first === second) return
    if (await save([...state.exclusions, [first, second]], `${names.get(first)} and ${names.get(second)} won’t draw each other.`)) {
      setFirst('')
      setSecond('')
    }
  }

  return (
    <Section title="Keep apart" aside={<p className="font-sans text-[0.78rem] text-ivory/60">{state.exclusions.length} {state.exclusions.length === 1 ? 'pair' : 'pairs'}</p>}>
      <p className="font-sans text-[0.82rem] leading-relaxed text-ivory/65">
        Couples, housemates or people who already swap gifts? Pick two names and neither will draw the other.
        {state.locked && ' The draw has opened, so these are fixed now.'}
      </p>
      {state.exclusions.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {state.exclusions.map(([a, b]) => (
            <li key={`${a}|${b}`} className="inline-flex items-center gap-2 rounded-full bg-forest-950/55 py-1 pl-3 pr-1.5 font-sans text-[0.8rem] text-ivory ring-1 ring-inset ring-gold-500/25">
              <HeartHandshake size={13} className="text-gold-300" aria-hidden="true" />
              {names.get(a) ?? a} <span className="text-ivory/40">&amp;</span> {names.get(b) ?? b}
              {!state.locked && (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Let ${names.get(a) ?? a} and ${names.get(b) ?? b} draw each other again`}
                  className="grid size-5 place-items-center rounded-full text-ivory/50 hover:bg-gold-500/15 hover:text-ivory disabled:opacity-40"
                  onClick={() => save(state.exclusions.filter(([x, y]) => x !== a || y !== b), 'Removed.')}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!state.locked &&
        (sorted.length < 3 ? (
          <p className="mt-4 font-sans text-sm text-ivory/55">Add at least three people first.</p>
        ) : (
          <form onSubmit={add} className="mt-5 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <select aria-label="First person" value={first} onChange={(event) => setFirst(event.target.value)} className={field}>
              <option value="">Choose someone…</option>
              {sorted.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
            <select aria-label="Second person" value={second} onChange={(event) => setSecond(event.target.value)} className={field}>
              <option value="">…and who they shouldn’t get</option>
              {sorted
                .filter((person) => person.id !== first)
                .map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
            </select>
            <button type="submit" disabled={busy || !first || !second || first === second} className={cn(smallButton, 'justify-center px-4')}>
              Keep apart
            </button>
          </form>
        ))}
      <Status message={message} />
    </Section>
  )
}

function Pairings() {
  const [pairs, setPairs] = useState<{ giver: string; recipient: string; drawnAt: string }[] | null>(null)
  const [message, setMessage] = useState<Message>(null)

  const reveal = async () => {
    if (!window.confirm('Reveal who drew whom? Keep it to yourself — that’s the whole fun.')) return
    try {
      setPairs(await adminApi.pairings())
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
    }
  }

  const copy = () => pairs && navigator.clipboard.writeText(pairs.map((pair) => `${pair.giver} → ${pair.recipient}`).join('\n'))

  return (
    <Section
      title="Who drew whom"
      aside={
        pairs ? (
          <div className="flex gap-2">
            <button type="button" className={smallButton} onClick={copy}>
              <Copy size={12} aria-hidden="true" /> Copy
            </button>
            <button type="button" className={smallButton} onClick={() => setPairs(null)}>
              Hide
            </button>
          </div>
        ) : null
      }
    >
      {pairs ? (
        pairs.length ? (
          <ol className="space-y-1.5 font-sans text-sm text-ivory/85">
            {pairs.map((pair) => (
              <li key={pair.giver}>
                <strong className="font-medium text-snow">{pair.giver}</strong> → {pair.recipient}
              </li>
            ))}
          </ol>
        ) : (
          <p className="font-sans text-sm text-ivory/60">Nobody has drawn yet.</p>
        )
      ) : (
        <>
          <p className="flex items-start gap-2 font-sans text-[0.82rem] leading-relaxed text-ivory/65">
            <Lock size={13} className="mt-0.5 shrink-0 text-gold-500" aria-hidden="true" />
            Hidden until you ask. Only completed draws are shown — useful if someone forgets who they got.
          </p>
          <ChristmasButton size="sm" variant="ghost" className="mt-4" onClick={reveal}>
            Reveal pairings
          </ChristmasButton>
        </>
      )}
      <Status message={message} />
    </Section>
  )
}

type Overview = Awaited<ReturnType<typeof adminApi.overview>>
type Step = 1 | 2 | 3

const STEPS: { step: Step; label: string }[] = [
  { step: 1, label: 'Your event' },
  { step: 2, label: 'Add people' },
  { step: 3, label: 'Invite & open' },
]

function Stepper({ current }: { current: Step }) {
  return (
    <ol className="flex flex-wrap items-center justify-center gap-2 sm:gap-3" aria-label="Setup steps">
      {STEPS.map(({ step, label }) => (
        <li
          key={step}
          aria-current={step === current ? 'step' : undefined}
          className={cn(
            'flex items-center gap-2 rounded-full px-3.5 py-1.5 font-sans text-[0.72rem] uppercase tracking-label ring-1 ring-inset',
            step === current ? 'bg-gold-500/15 text-gold-200 ring-gold-300/60' : step < current ? 'text-gold-300/80 ring-gold-500/30' : 'text-ivory/45 ring-ivory/15',
          )}
        >
          <span className="grid size-5 place-items-center rounded-full bg-forest-950/60 text-[0.68rem]">{step < current ? <Check size={11} aria-hidden="true" /> : step}</span>
          {label}
        </li>
      ))}
    </ol>
  )
}

function CopySiteLink() {
  const [copied, setCopied] = useState(false)
  const link = `${window.location.origin}/`
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-forest-950/50 px-4 py-3 ring-1 ring-inset ring-gold-500/20">
      <code className="min-w-0 flex-1 truncate font-mono text-sm text-gold-200">{link}</code>
      <button
        type="button"
        className={smallButton}
        onClick={async () => {
          await navigator.clipboard.writeText(link)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1600)
        }}
      >
        {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />} {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  )
}

/** First-run setup: event details, then people, then invitations and the draw. */
function SetupWizard({ data, step, setStep, setData, reload }: { data: Overview; step: Step; setStep: (step: Step | null) => void; setData: (data: Overview) => void; reload: () => void }) {
  const count = data.participants.filter((person) => !person.lateJoin).length
  const nav = (back: Step | null, next: ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {back ? (
        <button type="button" className={smallButton} onClick={() => setStep(back)}>
          <ArrowLeft size={12} aria-hidden="true" /> Back
        </button>
      ) : (
        <span />
      )}
      {next}
    </div>
  )

  return (
    <div className="space-y-6">
      <Stepper current={step} />
      {step === 1 && (
        <Section title="Tell us about your Secret Santa">
          <p className="-mt-1 mb-6 font-sans text-[0.86rem] leading-relaxed text-ivory/65">
            This is what everyone sees on the site. You can change any of it later from this page.
          </p>
          <EventSettingsForm
            event={data.state.event}
            firstRun={!data.state.setupDone}
            submitLabel="Save and continue"
            onSaved={(state) => {
              setData({ ...data, state })
              applySavedEvent(state.event)
              setStep(2)
            }}
          />
        </Section>
      )}
      {step === 2 && (
        <>
          <AddPeople locked={data.state.locked} onAdded={reload} />
          <PeopleTable people={data.participants} state={data.state} invites={data.providers.includes('invite')} onChanged={reload} />
          <KeepApart people={data.participants} state={data.state} onChange={(state) => setData({ ...data, state })} />
          {nav(
            1,
            <ChristmasButton size="md" onClick={() => setStep(3)}>
              {count ? `Continue with ${count} ${count === 1 ? 'person' : 'people'}` : 'Skip — people will join themselves'} <ArrowRight size={14} aria-hidden="true" />
            </ChristmasButton>,
          )}
        </>
      )}
      {step === 3 && (
        <>
          <Section title="Invite everyone">
            <p className="font-sans text-[0.86rem] leading-relaxed text-ivory/70">
              Share the site link in an email or your team chat. People on your list just sign in; anyone else can register with the join code below
              {data.providers.includes('invite') ? ', or use the personal invite link from the People list.' : '.'}
            </p>
            <CopySiteLink />
          </Section>
          <DrawControls state={data.state} count={count} onChange={(state) => setData({ ...data, state })} />
          {nav(
            2,
            <ChristmasButton size="md" onClick={() => setStep(null)}>
              <PartyPopper size={14} aria-hidden="true" /> Finish setup
            </ChristmasButton>,
          )}
        </>
      )}
    </div>
  )
}

function EventDetails({ data, setData }: { data: Overview; setData: (data: Overview) => void }) {
  const [open, setOpen] = useState(false)
  const name = typeof data.state.event.name === 'string' ? data.state.event.name : 'Secret Santa'
  return (
    <Section
      title="Your event"
      aside={
        <button type="button" className={smallButton} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Settings2 size={12} aria-hidden="true" /> {open ? 'Close' : 'Edit details'}
        </button>
      }
    >
      {open ? (
        <EventSettingsForm
          event={data.state.event}
          submitLabel="Save changes"
          onSaved={(state) => {
            setData({ ...data, state })
            applySavedEvent(state.event)
          }}
        />
      ) : (
        <p className="font-sans text-[0.86rem] text-ivory/70">
          <strong className="font-medium text-snow">{name}</strong> — company name, dates, budget, venue and offices.
        </p>
      )}
    </Section>
  )
}

/** The organiser's page: add people, open the draw, hand out invite links. */
export function AdminPanel() {
  const admin = useExperience((state) => state.platform.admin)
  const [data, setData] = useState<Overview | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [step, setStep] = useState<Step | null>(null)

  const load = useCallback(() => {
    adminApi
      .overview()
      .then((overview) => {
        setData(overview)
        setProblem(null)
        if (!overview.state.setupDone) setStep((current) => current ?? 1)
      })
      .catch((error: unknown) => setProblem(errorText(error)))
  }, [])

  useEffect(() => {
    if (admin) load()
  }, [admin, load])

  return (
    <div className="relative min-h-full px-4 pb-16 pt-28 sm:px-8">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[rgba(7,23,18,0.88)]" />
      <header className="relative mx-auto max-w-3xl text-center">
        <Eyebrow>{step ? 'Organiser setup' : 'Organiser'}</Eyebrow>
        <h1 className="mt-5 font-serif text-[clamp(2.3rem,4.5vw,3.8rem)] font-medium leading-[0.98] text-snow">
          {step ? 'Set up your' : 'Run the'} <em className="text-gold-foil font-normal italic">Secret Santa</em>
        </h1>
        {step && <p className="mt-4 font-sans text-sm text-ivory/65">Three quick steps and your office is ready to draw.</p>}
      </header>

      <div className="relative mx-auto mt-10 max-w-[64rem] space-y-6">
        {!admin ? (
          <GlassCard className="p-6 text-center font-sans text-sm text-ivory/75">
            This page is for organisers. Ask whoever set up the Secret Santa to add your email to <code>auth.admins</code> in santa.config.json.
          </GlassCard>
        ) : problem ? (
          <GlassCard className="p-6 text-center font-sans text-sm text-berry-300">{problem}</GlassCard>
        ) : !data ? (
          <p className="text-center font-sans text-sm text-ivory/60">Loading…</p>
        ) : step ? (
          <SetupWizard data={data} step={step} setStep={setStep} setData={setData} reload={load} />
        ) : (
          <>
            <EventDetails data={data} setData={setData} />
            <div className="grid gap-6 lg:grid-cols-2">
              <DrawControls
                state={data.state}
                count={data.participants.filter((person) => !person.lateJoin).length}
                onChange={(state) => setData({ ...data, state })}
              />
              <AddPeople locked={data.state.locked} onAdded={load} />
            </div>
            <PeopleTable people={data.participants} state={data.state} invites={data.providers.includes('invite')} onChanged={load} />
            <KeepApart people={data.participants} state={data.state} onChange={(state) => setData({ ...data, state })} />
            <Pairings />
          </>
        )}
      </div>
    </div>
  )
}
