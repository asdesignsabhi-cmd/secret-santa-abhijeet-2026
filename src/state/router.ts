import type { StageId } from '../types'
import { useExperience } from './experience'
import type { ExperienceState } from './experience'

export const stagePaths: Record<StageId, string> = {
  landing: '/',
  village: '/village',
  identify: '/enter',
  chamber: '/snowflake-chamber',
  reveal: '/your-snowflake',
  workshop: '/gift-workshop',
  finale: '/merry-christmas',
  'post-office': '/post-office',
  celebration: '/celebration',
  'how-it-works': '/how-it-works',
  participants: '/participants',
  admin: '/admin',
}

const stageByPath = new Map(
  (Object.entries(stagePaths) as [StageId, string][]).map(([stage, path]) => [path, stage]),
)

function stageFromLocation(): StageId {
  const path = window.location.hash.replace(/^#/, '') || '/'
  return stageByPath.get(path) ?? 'landing'
}

function urlFor(stage: StageId): string {
  return stage === 'landing'
    ? `${window.location.pathname}${window.location.search}`
    : `#${stagePaths[stage]}`
}

type GuardState = Pick<ExperienceState, 'employee' | 'assignment' | 'missionAccepted'>

/** Keeps visitors on the path: no chamber without a name, no reveal without a draw. */
export function guardStage(stage: StageId, state: GuardState): StageId {
  switch (stage) {
    case 'chamber':
      return state.employee ? stage : 'identify'
    case 'reveal':
      if (!state.employee) return 'identify'
      return state.assignment ? stage : 'chamber'
    case 'finale':
      if (!state.employee) return 'identify'
      if (!state.assignment) return 'chamber'
      return state.missionAccepted ? stage : 'workshop'
    default:
      return stage
  }
}

export function navigate(stage: StageId, options: { replace?: boolean } = {}): void {
  const state = useExperience.getState()
  const target = guardStage(stage, state)
  const alreadyThere =
    stageFromLocation() === target && (target !== 'landing' || window.location.hash === '')
  if (!alreadyThere) {
    const url = urlFor(target)
    if (options.replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
  }
  state.setStage(target)
}

/** "Find Your Snowflake" always takes people to the most useful next step. */
export function findYourSnowflake(): void {
  const { employee, assignment } = useExperience.getState()
  navigate(!employee ? 'identify' : assignment ? 'reveal' : 'chamber')
}

export function startRouter(): () => void {
  const sync = () => {
    const requested = stageFromLocation()
    const state = useExperience.getState()
    const target = guardStage(requested, state)
    if (target !== requested) window.history.replaceState(null, '', urlFor(target))
    state.setStage(target)
  }

  window.addEventListener('popstate', sync)
  sync()
  return () => window.removeEventListener('popstate', sync)
}
