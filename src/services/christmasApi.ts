import type {
  Assignment,
  ChristmasMessage,
  Employee,
  EmployeeId,
  Wishlist,
} from '../types'
import { createSecretSantaCycle } from '../data/assignments'
import { employees as sampleEmployees } from '../data/employees'
import { christmasMessages } from '../data/messages'
import { wishlists as sampleWishlists } from '../data/wishlists'
import { hashString } from '../lib/random'
import { createLocalStore } from './storage'
import type { AsyncStore } from './storage'

/**
 * The single data boundary of the experience. Every screen talks to this
 * interface, so connecting the real employee directory, assignment engine and
 * wishlist service only means providing another implementation.
 *
 * In production the assignment calls must be answered by a server that knows
 * who the signed-in employee is, so nobody can ever request somebody else's
 * snowflake.
 */
export interface ChristmasApi {
  listEmployees(): Promise<Employee[]>
  getEmployee(id: EmployeeId): Promise<Employee | null>
  /** The giver's assignment, or `null` when their snowflake has not been drawn yet. */
  getAssignment(giverId: EmployeeId): Promise<Assignment | null>
  /** Draws the giver's snowflake. Idempotent: once drawn, the same assignment is returned forever. */
  drawSnowflake(giverId: EmployeeId): Promise<Assignment>
  getWishlist(employeeId: EmployeeId): Promise<Wishlist | null>
  listMessages(): Promise<ChristmasMessage[]>
}

interface MockApiOptions {
  store: AsyncStore
  employees?: Employee[]
  wishlists?: Record<EmployeeId, Wishlist>
  messages?: ChristmasMessage[]
  seed?: string
  /** While `false`, nobody can draw a new snowflake; existing draws stay readable. */
  drawOpen?: boolean
  latencyMs?: number
  now?: () => Date
}

export const DRAW_CLOSED_MESSAGE = 'The draw hasn’t opened yet.'

/** Storage key for one giver's draw (keys stay short and character-safe). */
const drawKey = (giverId: EmployeeId) => `draw-${hashString(giverId).toString(36)}`

export function createMockChristmasApi({
  store,
  employees = sampleEmployees,
  wishlists = sampleWishlists,
  messages = christmasMessages,
  seed = 'secret-santa-preview',
  drawOpen = true,
  latencyMs = 0,
  now = () => new Date(),
}: MockApiOptions): ChristmasApi {
  const pairs = createSecretSantaCycle(
    employees.map((employee) => employee.id),
    seed,
  )

  const respond = <T>(value: T): Promise<T> =>
    latencyMs > 0
      ? new Promise((resolve) => setTimeout(() => resolve(value), latencyMs))
      : Promise.resolve(value)

  const readDraw = async (giverId: EmployeeId) => {
    const stored = await store.get<Assignment>(drawKey(giverId))
    return stored?.giverId === giverId ? stored : null
  }

  return {
    listEmployees: () => respond([...employees].sort((a, b) => a.name.localeCompare(b.name))),

    getEmployee: (id) => respond(employees.find((employee) => employee.id === id) ?? null),

    getAssignment: async (giverId) => respond(await readDraw(giverId)),

    drawSnowflake: async (giverId) => {
      const existing = await readDraw(giverId)
      if (existing) return respond(existing)
      if (!drawOpen) throw new Error(DRAW_CLOSED_MESSAGE)

      const recipientId = pairs.get(giverId)
      if (!recipientId) throw new Error(`${giverId} is not taking part in this year’s draw.`)

      const assignment: Assignment = { giverId, recipientId, drawnAt: now().toISOString() }
      await store.set(drawKey(giverId), assignment)
      return respond(assignment)
    },

    getWishlist: (employeeId) => respond(wishlists[employeeId] ?? null),

    listMessages: () => respond(messages),
  }
}

let current: ChristmasApi | null = null

const active = () => (current ??= createMockChristmasApi({ store: createLocalStore(), latencyMs: 160 }))

/** Swaps the implementation behind `christmasApi` (done once at start-up). */
export function configureChristmasApi(api: ChristmasApi): void {
  current = api
}

export const christmasApi: ChristmasApi = {
  listEmployees: () => active().listEmployees(),
  getEmployee: (id) => active().getEmployee(id),
  getAssignment: (giverId) => active().getAssignment(giverId),
  drawSnowflake: (giverId) => active().drawSnowflake(giverId),
  getWishlist: (employeeId) => active().getWishlist(employeeId),
  listMessages: () => active().listMessages(),
}
