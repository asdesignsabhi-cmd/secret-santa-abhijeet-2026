import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ChristmasButton } from '../ui/ChristmasButton'
import { cn } from '../../lib/cn'
import { adminApi } from '../../services/azureApi'
import type { AdminState } from '../../services/azureApi'

const field =
  'mt-1.5 h-10 w-full rounded-xl bg-forest-950/55 px-3 font-sans text-sm text-snow ring-1 ring-inset ring-gold-500/25 placeholder:text-ivory/35 focus:outline-none focus:ring-gold-300 [color-scheme:dark]'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'SGD', 'AED', 'CHF', 'SEK', 'NZD', 'ZAR', 'BRL', 'MXN']

const str = (value: unknown) => (typeof value === 'string' ? value : '')
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const zoneNames = (): string[] => {
  try {
    return (Intl as unknown as { supportedValuesOf(key: string): string[] }).supportedValuesOf('timeZone')
  } catch {
    return []
  }
}

interface Values {
  shortName: string
  name: string
  tagline: string
  timeZone: string
  currency: string
  budget: string
  drawOpens: string
  drawCloses: string
  date: string
  time: string
  endTime: string
  venue: string
  dressCode: string
  locations: string
}

function initialValues(event: Record<string, unknown>, firstRun: boolean): Values {
  const exchange = (event.exchange && typeof event.exchange === 'object' ? event.exchange : {}) as Record<string, unknown>
  const year = new Date().getFullYear()
  // On the very first run, only keep the deployment's text if it's more than the bare default.
  const name = str(event.name)
  return {
    shortName: firstRun && str(event.shortName) === 'Secret Santa' ? '' : str(event.shortName),
    name: firstRun && (!name || name === 'Secret Santa') ? `Secret Santa ${year}` : name,
    tagline: str(event.tagline) || 'Find Your Snowflake',
    timeZone: str(event.timeZone) || browserZone(),
    currency: str(event.currency) || 'USD',
    budget: typeof event.budget === 'number' ? String(event.budget) : '',
    drawOpens: str(event.drawOpens),
    drawCloses: str(event.drawCloses),
    date: str(exchange.date),
    time: str(exchange.time),
    endTime: str(exchange.endTime),
    venue: str(exchange.venue),
    dressCode: str(exchange.dressCode),
    locations: Array.isArray(event.locations) ? event.locations.filter((place) => typeof place === 'string').join(', ') : '',
  }
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-gold-500/15 pt-5 first:border-t-0 first:pt-0">
      <legend className="font-sans text-[0.7rem] font-medium uppercase tracking-label text-gold-300/90">{title}</legend>
      {hint && <p className="mt-1.5 font-sans text-[0.8rem] leading-relaxed text-ivory/55">{hint}</p>}
      <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function Field({ label, optional, wide, children }: { label: string; optional?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <label className={cn('block font-sans text-xs text-ivory/75', wide && 'sm:col-span-2')}>
      {label}
      {optional && <span className="ml-1 text-ivory/40">(optional)</span>}
      {children}
    </label>
  )
}

/** The company and event details form: what people see on the site (name, dates, budget, venue, offices). */
export function EventSettingsForm({
  event,
  firstRun = false,
  submitLabel,
  onSaved,
}: {
  event: Record<string, unknown>
  firstRun?: boolean
  submitLabel: string
  onSaved: (state: AdminState) => void
}) {
  const [values, setValues] = useState<Values>(() => initialValues(event, firstRun))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const zoneList = useState(zoneNames)[0]

  const set = (key: keyof Values) => (e: { target: { value: string } }) => {
    setValues({ ...values, [key]: e.target.value })
    setSaved(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setProblem(null)
    try {
      const state = await adminApi.update({
        event: {
          name: values.name,
          shortName: values.shortName,
          tagline: values.tagline,
          timeZone: values.timeZone,
          currency: values.currency,
          locale: str(event.locale) || navigator.language || 'en-US',
          budget: values.budget.trim() === '' ? null : Number(values.budget),
          drawOpens: values.drawOpens,
          drawCloses: values.drawCloses,
          exchange: { date: values.date, time: values.time, endTime: values.endTime, venue: values.venue, dressCode: values.dressCode },
          locations: values.locations.split(',').map((place) => place.trim()).filter(Boolean),
        },
      })
      setSaved(true)
      onSaved(state)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That didn’t save — please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Group title="Your company">
        <Field label="Company or team name">
          <input required value={values.shortName} onChange={set('shortName')} maxLength={40} placeholder="e.g. Northwind" className={field} />
        </Field>
        <Field label="Event name">
          <input required value={values.name} onChange={set('name')} maxLength={80} placeholder="Secret Santa 2026" className={field} />
        </Field>
        <Field label="Tagline" optional wide>
          <input value={values.tagline} onChange={set('tagline')} maxLength={80} placeholder="Find Your Snowflake" className={field} />
        </Field>
        <Field label="Offices or teams" optional wide>
          <input value={values.locations} onChange={set('locations')} placeholder="London, Berlin, Remote" className={field} />
        </Field>
      </Group>

      <Group title="The draw" hint="Shown to everyone while the draw is closed. You still open it yourself from this page.">
        <Field label="Draw opens" optional>
          <input type="datetime-local" value={values.drawOpens} onChange={set('drawOpens')} className={field} />
        </Field>
        <Field label="Last day to draw" optional>
          <input type="date" value={values.drawCloses} onChange={set('drawCloses')} className={field} />
        </Field>
        <Field label="Time zone" wide>
          <input required value={values.timeZone} onChange={set('timeZone')} list="event-zones" className={field} />
          <datalist id="event-zones">
            {zoneList.map((zone) => (
              <option key={zone} value={zone} />
            ))}
          </datalist>
        </Field>
      </Group>

      <Group title="Gifts">
        <Field label="Currency">
          <input required value={values.currency} onChange={set('currency')} list="event-currencies" maxLength={3} className={cn(field, 'uppercase')} />
          <datalist id="event-currencies">
            {CURRENCIES.map((code) => (
              <option key={code} value={code} />
            ))}
          </datalist>
        </Field>
        <Field label="Budget per gift" optional>
          <input type="number" min={0} step="any" value={values.budget} onChange={set('budget')} placeholder="25" className={field} />
        </Field>
      </Group>

      <Group title="The gift exchange" hint="Leave anything you haven’t decided yet blank — it shows as “to be announced”.">
        <Field label="Date" optional>
          <input type="date" value={values.date} onChange={set('date')} className={field} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" optional>
            <input type="time" value={values.time} onChange={set('time')} className={field} />
          </Field>
          <Field label="Ends" optional>
            <input type="time" value={values.endTime} onChange={set('endTime')} className={field} />
          </Field>
        </div>
        <Field label="Venue" optional>
          <input value={values.venue} onChange={set('venue')} maxLength={120} placeholder="The big meeting room" className={field} />
        </Field>
        <Field label="Dress code" optional>
          <input value={values.dressCode} onChange={set('dressCode')} maxLength={120} placeholder="Festive jumpers" className={field} />
        </Field>
      </Group>

      {problem && (
        <p role="alert" className="font-sans text-[0.82rem] text-berry-300">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <ChristmasButton type="submit" size="md" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </ChristmasButton>
        {saved && !firstRun && <p className="font-sans text-[0.82rem] text-gold-300">Saved — everyone sees the new details now.</p>}
      </div>
    </form>
  )
}
