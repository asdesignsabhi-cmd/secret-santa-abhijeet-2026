import { afterEach, describe, expect, it } from 'vitest'
import { applyEventConfig, atEventTime, budgetLabel, celebration, daysUntilExchange, drawOpensLabel, exchangeDay, exchangeHours } from './event'

afterEach(() => applyEventConfig(null))

describe('applyEventConfig', () => {
  it('reads organiser details and leaves undecided ones to be announced', () => {
    applyEventConfig(
      { event: { name: 'Office Santa', currency: 'GBP', locale: 'en-GB', timeZone: 'Europe/London', budget: 25, exchange: { date: '2026-12-23', time: '16:00', endTime: '19:00', venue: '  Atrium ' } } },
      false,
    )
    expect(celebration).toMatchObject({ name: 'Office Santa', shortName: 'Office Santa', drawOpen: false })
    expect(budgetLabel()).toBe('Up to £25')
    expect(exchangeDay({ day: 'numeric', month: 'long' })).toBe('23 December')
    expect(exchangeHours()).toBe('16:00 – 19:00')
    expect(celebration.exchange.venue).toBe('Atrium')
    expect(celebration.exchange.dressCode).toBeNull()
    expect(daysUntilExchange(new Date('2026-12-20T10:00:00Z'))).toBe(4)
  })

  it('reads dates and times in the event’s time zone', () => {
    applyEventConfig({ event: { timeZone: 'Asia/Kolkata', drawOpens: '2026-12-15T14:00' } })
    expect(atEventTime('2026-12-15', '14:00').toISOString()).toBe('2026-12-15T08:30:00.000Z')
    expect(drawOpensLabel(new Date('2026-12-15T03:00:00Z'))).toMatch(/^today at 2:00\s?pm$/i)
    expect(drawOpensLabel(new Date('2026-12-13T03:00:00Z'))).toMatch(/^on Tue, Dec 15 at 2:00\sPM$/)
    applyEventConfig({ event: { timeZone: 'America/New_York' } })
    expect(atEventTime('2026-07-01', '09:00').toISOString()).toBe('2026-07-01T13:00:00.000Z')
  })

  it('ignores malformed fields instead of breaking the event', () => {
    applyEventConfig({ event: { name: '', budget: -5, currency: 'POUNDS', timeZone: 'Mars/Base', drawCloses: '18/12', drawOpens: 'soon', exchange: { date: 'soon', time: '4pm' }, schedule: [{ time: '16:00' }, 'x'] } })
    expect(celebration.name).toBe('Secret Santa')
    expect(celebration.timeZone).toBe('UTC')
    expect(budgetLabel()).toBe('To be announced')
    expect(celebration.drawCloses).toBeNull()
    expect(drawOpensLabel()).toBeNull()
    expect(exchangeDay()).toBeNull()
    expect(exchangeHours()).toBeNull()
    expect(daysUntilExchange()).toBeNull()
    expect(celebration.schedule).toEqual([])
  })
})
