import type { DestinationId, StageId } from '../types'

export interface DestinationInfo {
  id: DestinationId
  stage: StageId
  title: string
  description: string
  action: string
}

export const destinations: DestinationInfo[] = [
  {
    id: 'chamber',
    stage: 'chamber',
    title: 'The Snowflake Chamber',
    description: 'Start your Secret Santa draw.',
    action: 'Find your snowflake',
  },
  {
    id: 'workshop',
    stage: 'workshop',
    title: 'The Gift Workshop',
    description: 'Discover your recipient’s wishlist.',
    action: 'Step inside',
  },
  {
    id: 'post-office',
    stage: 'post-office',
    title: 'The Christmas Post Office',
    description: 'Read Christmas messages.',
    action: 'Open the mail',
  },
  {
    id: 'celebration',
    stage: 'celebration',
    title: 'The Celebration Square',
    description: 'Discover the event.',
    action: 'See the plans',
  },
]

export const destinationById = Object.fromEntries(
  destinations.map((destination) => [destination.id, destination]),
) as Record<DestinationId, DestinationInfo>
