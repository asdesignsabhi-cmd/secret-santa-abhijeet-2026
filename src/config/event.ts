import type { PriceRange } from '../types'

export interface ScheduleItem {
  time: string
  title: string
  detail: string
}

export interface Celebration {
  /** "Secret Santa 2026" — page title, landing page and invitation. */
  name: string
  /** "Secret Santa" — the brand mark in the nav and on the post-office stamp. */
  shortName: string
  /** "Find Your Snowflake". */
  tagline: string
  /** IANA time zone the dates and times below are in, e.g. "Europe/London". */
  timeZone: string
  currency: { code: string; locale: string }
  budget: { max: number } | null
  /** YYYY-MM-DDTHH:mm — when the organiser plans to open the draw (shown while it's closed). */
  drawOpens: string | null
  /** YYYY-MM-DD — the day everyone should have drawn by. */
  drawCloses: string | null
  /** Whether the bowl is open right now (set by the organiser on the admin page). */
  drawOpen: boolean
  exchange: {
    /** YYYY-MM-DD, or `null` while the date is still being decided. */
    date: string | null
    /** HH:mm in `timeZone`. */
    time: string | null
    endTime: string | null
    venue: string | null
    dressCode: string | null
  }
  schedule: ScheduleItem[]
  /** Suggestions for the location field when people register. */
  locations: string[]
}

/** Used until the organiser's santa.config.json says otherwise; anything `null` reads "to be announced". */
const defaults: Celebration = {
  name: 'Secret Santa',
  shortName: 'Secret Santa',
  tagline: 'Find Your Snowflake',
  timeZone: 'UTC',
  currency: { code: 'USD', locale: 'en-US' },
  budget: null,
  drawOpens: null,
  drawCloses: null,
  drawOpen: true,
  exchange: { date: null, time: null, endTime: null, venue: null, dressCode: null },
  schedule: [],
  locations: [],
}

export const celebration: Celebration = structuredClone(defaults)

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const asDate = (value: unknown) =>
  typeof value === 'string' && DATE.test(value.trim()) && !Number.isNaN(Date.parse(value)) ? value.trim() : null
const asTime = (value: unknown) => (typeof value === 'string' && TIME.test(value.trim()) ? value.trim() : null)
const asDateTime = (value: unknown) => {
  if (typeof value !== 'string') return null
  const [date, time] = value.trim().split('T')
  return asDate(date) && asTime(time) ? `${date}T${time}` : null
}

function validZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

function validCurrency(code: string, locale: string): boolean {
  try {
    new Intl.NumberFormat(locale, { style: 'currency', currency: code })
    return true
  } catch {
    return false
  }
}

/**
 * Applies the organiser's public settings (the `event` section of santa.config.json,
 * served by /api/config) and whether the draw is open. Malformed fields are ignored,
 * so a typo never breaks the app.
 */
export function applyEventConfig(config: unknown, drawOpen = true): void {
  Object.assign(celebration, structuredClone(defaults))
  celebration.drawOpen = drawOpen

  const event = (config as { event?: unknown } | null)?.event as Record<string, unknown> | undefined
  if (!event || typeof event !== 'object') return

  if (isText(event.name)) celebration.name = event.name.trim()
  celebration.shortName = isText(event.shortName) ? event.shortName.trim() : celebration.name
  if (isText(event.tagline)) celebration.tagline = event.tagline.trim()
  if (isText(event.timeZone) && validZone(event.timeZone.trim())) celebration.timeZone = event.timeZone.trim()
  const code = isText(event.currency) ? event.currency.trim().toUpperCase() : celebration.currency.code
  const locale = isText(event.locale) ? event.locale.trim() : celebration.currency.locale
  if (validCurrency(code, locale)) celebration.currency = { code, locale }
  if (typeof event.budget === 'number' && event.budget > 0) celebration.budget = { max: event.budget }
  celebration.drawOpens = asDateTime(event.drawOpens)
  celebration.drawCloses = asDate(event.drawCloses)

  const exchange = event.exchange as Record<string, unknown> | undefined
  if (exchange && typeof exchange === 'object') {
    celebration.exchange = {
      date: asDate(exchange.date),
      time: asTime(exchange.time),
      endTime: asTime(exchange.endTime),
      venue: isText(exchange.venue) ? exchange.venue.trim() : null,
      dressCode: isText(exchange.dressCode) ? exchange.dressCode.trim() : null,
    }
  }

  if (Array.isArray(event.schedule)) {
    celebration.schedule = event.schedule
      .filter((item): item is ScheduleItem => isText(item?.time) && isText(item?.title))
      .map((item) => ({ time: item.time.trim(), title: item.title.trim(), detail: isText(item.detail) ? item.detail.trim() : '' }))
  }
  if (Array.isArray(event.locations)) celebration.locations = event.locations.filter(isText).map((item) => item.trim()).slice(0, 20)
}

export const TBA = 'To be announced'

/** Minutes the event's time zone is ahead of UTC at `instant`. */
function zoneOffset(instant: number, zone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(instant))
      .map((part) => [part.type, Number(part.value)]),
  )
  return (Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant) / 60_000
}

/** The instant a calendar date and time in the event's time zone refers to. */
export function atEventTime(date: string, time = '12:00'): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  const [hour, minute] = time.split(':').map(Number) as [number, number]
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  let instant = wall - zoneOffset(wall, celebration.timeZone) * 60_000
  instant = wall - zoneOffset(instant, celebration.timeZone) * 60_000
  return new Date(instant)
}

export function formatDay(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(celebration.currency.locale, { timeZone: celebration.timeZone, ...options }).format(atEventTime(date))
}

export function formatClock(time: string): string {
  return new Intl.DateTimeFormat(celebration.currency.locale, {
    timeZone: celebration.timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(atEventTime('2026-01-01', time))
}

/** "today at 2:00 pm", "on Tue 15 Dec at 2:00 pm" — or `null` if the organiser hasn't set a time. */
export function drawOpensLabel(now = new Date()): string | null {
  if (!celebration.drawOpens) return null
  const [date, time] = celebration.drawOpens.split('T') as [string, string]
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: celebration.timeZone }).format(now)
  const day = date === today ? 'today' : `on ${formatDay(date, { weekday: 'short', day: 'numeric', month: 'short' })}`
  return `${day} at ${formatClock(time)}`
}

/** "Wednesday, 23 December" — or `null` while the date is still to be announced. */
export function exchangeDay(
  options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' },
): string | null {
  return celebration.exchange.date ? formatDay(celebration.exchange.date, options) : null
}

/** "4:00 pm – 7:00 pm", "4:00 pm", or `null`. */
export function exchangeHours(): string | null {
  const { date, time, endTime } = celebration.exchange
  if (!date || !time) return null
  return endTime ? `${formatClock(time)} – ${formatClock(endTime)}` : formatClock(time)
}

export function daysUntilExchange(now = new Date()): number | null {
  const { date, time } = celebration.exchange
  if (!date) return null
  return Math.max(0, Math.ceil((atEventTime(date, time ?? '00:00').getTime() - now.getTime()) / 86_400_000))
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat(celebration.currency.locale, {
    style: 'currency',
    currency: celebration.currency.code,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatPrice(price: PriceRange): string {
  return price.min ? `${formatMoney(price.min)} – ${formatMoney(price.max)}` : `Up to ${formatMoney(price.max)}`
}

export function budgetLabel(): string {
  return celebration.budget ? `Up to ${formatMoney(celebration.budget.max)}` : TBA
}
