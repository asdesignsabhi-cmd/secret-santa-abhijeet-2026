import { describe, expect, it } from 'vitest'
import { nextStep } from './nextStep'

const base = { onList: true, joinOpen: true, hasWish: true, drawOpen: true, drawn: false, drawOpens: null }

describe('nextStep', () => {
  it('asks people who are not on the list to register, or to find their name once joining has closed', () => {
    const newcomer = nextStep({ ...base, onList: false, hasWish: false })
    expect(newcomer).toMatchObject({ step: 0, action: 'Register myself', stage: 'participants' })
    expect(newcomer.secondary?.stage).toBe('identify')
    expect(nextStep({ ...base, onList: false, joinOpen: false })).toMatchObject({ step: 0, stage: 'identify' })
  })

  it('asks for a wish before the draw', () => {
    expect(nextStep({ ...base, hasWish: false })).toMatchObject({ step: 1, stage: 'participants' })
  })

  it('points to the chamber once the draw is open, and waits when it is not', () => {
    expect(nextStep(base)).toMatchObject({ step: 2, destination: 'chamber' })
    const waiting = nextStep({ ...base, drawOpen: false, drawOpens: 'today at 2:00 pm' })
    expect(waiting).toMatchObject({ step: 2, action: 'Find your snowflake', stage: 'chamber' })
    expect(waiting.hint).toContain('opens today at 2:00 pm')
    expect(nextStep({ ...base, drawOpen: false }).hint).toContain('will open the draw soon')
  })

  it('moves on to the wishlist after drawing', () => {
    expect(nextStep({ ...base, hasWish: false, drawn: true })).toMatchObject({ step: 3, destination: 'workshop' })
  })
})
