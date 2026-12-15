import { create } from 'zustand'
import type {
  Assignment,
  DestinationId,
  Employee,
  Layout,
  Quality,
  ShufflePhase,
  StageId,
} from '../types'
import { christmasApi, configureChristmasApi, createMockChristmasApi } from '../services/christmasApi'
import { azureApi, connectAzure, createAzureChristmasApi, toEmployee } from '../services/azureApi'
import type { ApiWish, ConfigResponse, JoinInput, Provider } from '../services/azureApi'
import { clearSession, loadSession, saveSession } from '../services/session'
import type { SessionRecord } from '../services/session'
import { createLocalStore } from '../services/storage'
import { applyEventConfig, celebration } from '../config/event'
import { employees as sampleEmployees } from '../data/employees'
import { christmasMessages, messagesFromConfig } from '../data/messages'
import { wishlists as sampleWishlists } from '../data/wishlists'
import { detectLayout, detectQuality, prefersReducedMotion } from '../lib/device'

export type WorldSet = 'village' | 'chamber' | 'workshop'

export function setForStage(stage: StageId): WorldSet {
  if (stage === 'chamber' || stage === 'reveal') return 'chamber'
  if (stage === 'workshop') return 'workshop'
  return 'village'
}

export interface PlatformInfo {
  /** `azure` when served with the API (real sign-in, shared list); `browser` for the local sample preview. */
  host: 'azure' | 'browser'
  viewerEmail: string | null
  /** How the viewer signed in. */
  provider: Provider | null
  /** Organisers (santa.config.json `auth.admins`) see the admin page. */
  admin: boolean
  /** Display name from the sign-in, used to prefill "add yourself". */
  viewerName: string | null
  /** The signed-in viewer's participant record — matched by email or claimed earlier. */
  viewer: Employee | null
  /** `configured` on Azure (the real list); `sample` in the local preview. */
  directory: 'sample' | 'configured'
  /**
   * How people say who they are: `email` (matched by their sign-in), `claim`
   * (signed in but not matched: claim a name from the sheet or add yourself) or `pick` (preview).
   */
  identity: 'pick' | 'email' | 'claim'
  /** Participants already linked to another account, so this viewer can't claim them. */
  unavailable: string[]
  /** The sheet name an unmatched sign-in most likely belongs to ("Is this you?"). */
  suggestion: Employee | null
  /** Signed in with an account whose email domain can't take part. */
  excluded: boolean
  /** Allowed email domains, e.g. ["example.com"]; empty means anyone the organiser lets sign in. */
  domains: string[]
  /** People can still add themselves (closes when the draw opens). */
  joinOpen: boolean
}

export type ClaimOutcome = 'ok' | 'taken' | 'error'

export type SaveOutcome = { ok: true } | { ok: false; message: string }

export interface ExperienceState {
  hydrated: boolean
  /** `error` when the live API couldn't be reached; `signin` while nobody is signed in. */
  connection: 'ok' | 'error' | 'signin'
  /** The organiser's public settings, for the sign-in screen. */
  config: ConfigResponse | null
  platform: PlatformInfo
  stage: StageId
  previousStage: StageId | null

  employee: Employee | null
  assignment: Assignment | null
  missionAccepted: boolean
  session: SessionRecord | null
  /** The viewer's own wish — visible only to them and, once drawn, their Secret Santa. */
  myWish: ApiWish | null

  hoveredDestination: DestinationId | null
  shufflePhase: ShufflePhase
  /** `performance.now()` when the current shuffle phase began — drives the 3D choreography. */
  phaseStartedAt: number
  stageChangedAt: number

  layout: Layout
  quality: Quality
  reducedMotion: boolean
  menuOpen: boolean
  /** Which 3D set is on stage, and whether the scene is dipping to evergreen to swap it. */
  activeSet: WorldSet
  dipping: boolean
  worldReady: boolean
  /** A warm golden flash that bridges the shuffle and the reveal. */
  flash: boolean
  /** Whether the current scene has been scrolled (the nav gains a backdrop). */
  scrolled: boolean

  setStage: (stage: StageId) => void
  setHoveredDestination: (id: DestinationId | null) => void
  setShufflePhase: (phase: ShufflePhase) => void
  identify: (employee: Employee, assignment: Assignment | null) => void
  forgetIdentity: () => void
  setAssignment: (assignment: Assignment) => void
  acceptMission: () => void
  setLayout: (layout: Layout) => void
  setReducedMotion: (reduced: boolean) => void
  setMenuOpen: (open: boolean) => void
  /** Links a participant to the signed-in account (claim mode). */
  claimIdentity: (employee: Employee) => Promise<ClaimOutcome>
  /** Adds the signed-in viewer to this year's list. */
  joinCircle: (input: JoinInput) => Promise<SaveOutcome>
  saveMyWish: (wish: string) => Promise<SaveOutcome>
}

const failure = (error: unknown): SaveOutcome => ({
  ok: false,
  message: error instanceof Error ? error.message : 'We couldn’t reach the village records just now. Please try again.',
})

export const useExperience = create<ExperienceState>()((set, get) => ({
  hydrated: false,
  connection: 'ok',
  config: null,
  platform: {
    host: 'browser',
    viewerEmail: null,
    provider: null,
    admin: false,
    viewer: null,
    directory: 'sample',
    identity: 'pick',
    viewerName: null,
    unavailable: [],
    suggestion: null,
    excluded: false,
    domains: [],
    joinOpen: false,
  },
  stage: 'landing',
  previousStage: null,

  employee: null,
  assignment: null,
  missionAccepted: false,
  session: null,
  myWish: null,

  hoveredDestination: null,
  shufflePhase: 'idle',
  phaseStartedAt: 0,
  stageChangedAt: 0,

  layout: detectLayout(),
  quality: detectQuality(),
  reducedMotion: prefersReducedMotion(),
  menuOpen: false,
  activeSet: 'village',
  dipping: false,
  worldReady: false,
  flash: false,
  scrolled: false,

  setStage: (stage) => {
    const current = get().stage
    if (current === stage) return
    set({
      stage,
      previousStage: current,
      stageChangedAt: performance.now(),
      hoveredDestination: null,
      menuOpen: false,
      scrolled: false,
      ...(stage === 'chamber' ? { shufflePhase: 'idle' as const } : {}),
    })
  },

  setHoveredDestination: (hoveredDestination) => set({ hoveredDestination }),

  setShufflePhase: (shufflePhase) => set({ shufflePhase, phaseStartedAt: performance.now() }),

  identify: (employee, assignment) => {
    const previous = get().session
    const sameEmployee = previous?.employeeId === employee.id
    const session: SessionRecord = {
      employeeId: employee.id,
      identifiedAt: new Date().toISOString(),
      missionAcceptedAt: sameEmployee ? previous?.missionAcceptedAt : undefined,
    }
    void saveSession(session).catch(() => undefined)
    set({
      employee,
      assignment,
      session,
      missionAccepted: sameEmployee && Boolean(previous?.missionAcceptedAt),
    })
  },

  forgetIdentity: () => {
    void clearSession().catch(() => undefined)
    set({ employee: null, assignment: null, session: null, missionAccepted: false, shufflePhase: 'idle' })
  },

  setAssignment: (assignment) => set({ assignment }),

  acceptMission: () => {
    const current = get().session
    const session = current ? { ...current, missionAcceptedAt: new Date().toISOString() } : null
    if (session) void saveSession(session).catch(() => undefined)
    set({ missionAccepted: true, session })
  },

  setLayout: (layout) => set({ layout }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),

  claimIdentity: async (employee) => {
    const { platform } = get()
    if (platform.host !== 'azure') return 'error'
    try {
      const linked = toEmployee(await azureApi.claim(employee.id))
      const me = await azureApi.me()
      set({ platform: { ...platform, viewer: linked, identity: 'email', suggestion: null }, myWish: me.wish })
      return 'ok'
    } catch (error) {
      if ((error as { status?: number }).status === 409) {
        set({ platform: { ...platform, unavailable: [...new Set([...platform.unavailable, employee.id])] } })
        return 'taken'
      }
      return 'error'
    }
  },

  joinCircle: async (input) => {
    const { platform } = get()
    if (platform.host !== 'azure') return { ok: false, message: 'Joining works on the live site, once you’re signed in.' }
    try {
      const joined = toEmployee(await azureApi.join(input))
      const me = await azureApi.me()
      set({ platform: { ...platform, viewer: joined, identity: 'email' }, myWish: me.wish })
      return { ok: true }
    } catch (error) {
      return failure(error)
    }
  },

  saveMyWish: async (wish) => {
    if (get().platform.host !== 'azure') return { ok: false, message: 'Wishes are saved on the live site, once you’re signed in.' }
    try {
      set({ myWish: await azureApi.saveWish(wish) })
      return { ok: true }
    } catch (error) {
      return failure(error)
    }
  },
}))

/**
 * Connects to the hosting platform and restores where the visitor left off.
 *
 * On the live site visitors sign in first (see SignInScreen). The API matches
 * them to the participant list by email or invite; if their sign-in
 * isn't on the list they can claim their name once, or add themselves. Draws
 * and wishes live server-side. Elsewhere (`npm run dev`, previews) the visitor
 * picks a sample colleague and progress is kept in this browser.
 */
/** Shows the organiser's newly saved event details everywhere straight away. */
export function applySavedEvent(event: Record<string, unknown>): void {
  const current = useExperience.getState().config
  if (!current) return
  const config: ConfigResponse = { ...current, event, setupDone: true }
  applyEventConfig(config, celebration.drawOpen)
  document.title = `${celebration.name} · ${celebration.tagline}`
  useExperience.setState({ config })
}

export async function hydrateExperience(): Promise<void> {
  const connection = await connectAzure()
  if (connection.status === 'signin') {
    applyEventConfig(connection.config, connection.config.drawOpen)
    document.title = `${celebration.name} · ${celebration.tagline}`
    useExperience.setState({ connection: 'signin', config: connection.config })
    return
  }
  // Only a site with no API at all runs the sample preview; a failing live API must never look like one.
  if (connection.status === 'error') {
    useExperience.setState({ connection: 'error' })
    return
  }
  const me = connection.status === 'ok' ? connection.me : null
  const config: ConfigResponse | null = connection.status === 'ok' ? connection.config : null
  applyEventConfig(config, me ? me.drawOpen : true)
  document.title = `${celebration.name} · ${celebration.tagline}`
  const messages = messagesFromConfig(config) ?? christmasMessages

  let platform: PlatformInfo
  let myWish: ApiWish | null = null
  let participants: Employee[]

  if (me) {
    myWish = me.wish
    configureChristmasApi(
      createAzureChristmasApi({
        viewerId: () => useExperience.getState().platform.viewer?.id ?? null,
        assignment: me.assignment,
        messages,
      }),
    )
    const viewer = me.participant ? toEmployee(me.participant) : null
    let unavailable: string[] = []
    let suggestion: Employee | null = null
    participants = viewer ? [viewer] : []
    if (me.allowed && !viewer) {
      try {
        const list = await azureApi.participants()
        unavailable = list.filter((person) => !person.claimable).map((person) => person.id)
        participants = list.map(toEmployee)
        const likely = list.find((person) => person.suggested)
        suggestion = likely ? toEmployee(likely) : null
      } catch {
        // Claims are re-checked by the server when someone picks a name, so a failed read here is safe.
      }
    }
    platform = {
      host: 'azure',
      viewerEmail: me.email,
      provider: me.provider,
      admin: me.admin,
      viewerName: me.name,
      viewer,
      directory: 'configured',
      identity: viewer ? 'email' : 'claim',
      unavailable,
      suggestion,
      excluded: !me.allowed,
      domains: me.domains,
      joinOpen: me.joinOpen,
    }
  } else {
    participants = sampleEmployees
    configureChristmasApi(
      createMockChristmasApi({
        store: createLocalStore(),
        employees: sampleEmployees,
        wishlists: sampleWishlists,
        messages,
        drawOpen: celebration.drawOpen,
        latencyMs: 160,
      }),
    )
    platform = {
      host: 'browser',
      viewerEmail: null,
      provider: null,
      admin: false,
      viewerName: null,
      viewer: null,
      directory: 'sample',
      identity: 'pick',
      unavailable: [],
      suggestion: null,
      excluded: false,
      domains: [],
      joinOpen: false,
    }
  }

  let session: SessionRecord | null = null
  let employee: Employee | null = null
  let assignment: Assignment | null = null
  try {
    session = await loadSession()
    // On the live site, identity only ever comes from the sign-in.
    const id = me ? (platform.viewer?.id ?? null) : (session?.employeeId ?? null)
    if (id && session?.employeeId === id) employee = participants.find((person) => person.id === id) ?? null
    if (employee) assignment = await christmasApi.getAssignment(employee.id)
  } catch {
    // A failed restore simply starts the visitor from the beginning.
  }

  // A brand-new deployment: send the organiser straight to the setup form.
  if (me?.admin && config && !config.setupDone && window.location.hash.replace(/^#\/?/, '') === '') {
    window.history.replaceState(null, '', '#/admin')
  }

  useExperience.setState({
    config,
    platform,
    myWish,
    employee,
    assignment,
    session: employee ? session : null,
    missionAccepted: Boolean(employee && assignment && session?.missionAcceptedAt),
  })
}
