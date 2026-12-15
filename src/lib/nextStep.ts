import type { DestinationId, StageId } from '../types'

export const JOURNEY = ['Register', 'Add your wish', 'Draw your snowflake', 'Find their gift'] as const

export interface NextStep {
  /** Index into JOURNEY of the step to do now; JOURNEY.length when all done. */
  step: number
  hint: string
  action: string | null
  stage: StageId | null
  /** The village card that belongs to this step, if any. */
  destination: DestinationId | null
  /** A quieter alternative to the main action. */
  secondary?: { label: string; stage: StageId }
}

/** Works out the one thing this person should do next, from where they are in the journey. */
export function nextStep(input: {
  onList: boolean
  /** Whether people who aren't on the list can still register themselves. */
  joinOpen: boolean
  hasWish: boolean
  drawOpen: boolean
  drawn: boolean
  /** When the organiser plans to open the draw, e.g. "today at 2:00 pm". */
  drawOpens: string | null
}): NextStep {
  if (!input.onList && input.joinOpen)
    return {
      step: 0,
      hint: 'New here? Register yourself to join this year’s Secret Santa — it takes less than a minute.',
      action: 'Register myself',
      stage: 'participants',
      destination: null,
      secondary: { label: 'Already on the list? Find your name', stage: 'identify' },
    }
  if (!input.onList)
    return {
      step: 0,
      hint: 'First, find your name on this year’s list so a snowflake can be made for you.',
      action: 'Find my name',
      stage: 'identify',
      destination: null,
    }
  if (input.drawn)
    return {
      step: 3,
      hint: 'Your snowflake has found you. Peek at their wishlist and plan a lovely surprise.',
      action: 'See their wishlist',
      stage: 'workshop',
      destination: 'workshop',
    }
  if (!input.hasWish)
    return {
      step: 1,
      hint: 'Next, tell your Secret Santa what would make you smile — a short wish is plenty.',
      action: 'Add my wish',
      stage: 'participants',
      destination: null,
    }
  if (input.drawOpen)
    return {
      step: 2,
      hint: 'You’re on the list and your wish is saved. Time to draw your snowflake!',
      action: 'Draw my snowflake',
      stage: 'chamber',
      destination: 'chamber',
    }
  return {
    step: 2,
    hint: input.drawOpens
      ? `You’re all set! The draw opens ${input.drawOpens} — come back then to draw your snowflake.`
      : 'You’re all set! The organiser will open the draw soon — come back then to draw your snowflake.',
    action: 'Find your snowflake',
    stage: 'chamber',
    destination: 'chamber',
  }
}
