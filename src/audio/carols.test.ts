import { describe, expect, it } from 'vitest'
import { CAROLS, CHRISTMAS_MEDLEY, arrangeCarol } from './carols'

describe('carol medley', () => {
  it.each(CAROLS.map((carol) => [carol.title, carol] as const))('%s fills every bar exactly', (_, carol) => {
    const barLengths = carol.bars.map((bar) => bar.melody.reduce((sum, [, eighths]) => sum + eighths, 0))
    expect(barLengths).toEqual(carol.bars.map(() => carol.barLength))
  })

  it('plays the carols back to back, in order, within one loop', () => {
    const times = CHRISTMAS_MEDLEY.events.map((event) => event.time)
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(times[0]).toBe(0)
    expect(times[times.length - 1]).toBeLessThan(CHRISTMAS_MEDLEY.duration)
    const total = CAROLS.reduce((sum, carol) => sum + arrangeCarol(carol).duration, 0)
    expect(CHRISTMAS_MEDLEY.duration).toBeCloseTo(total)
  })
})
