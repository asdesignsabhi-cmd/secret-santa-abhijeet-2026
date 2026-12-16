import type { Assignment, ChristmasMessage, Employee, EmployeeId, Wishlist } from '../types'
import type { ChristmasApi } from './christmasApi'

/**
 * Client for the API (/api, see api/src). People sign in with one of the providers
 * the organiser enabled (Microsoft, GitHub, Google or a personal invite link), and
 * the API works out who is asking from that sign-in — never from anything the page sends.
 */
export interface ApiParticipant {
  id: string
  name: string
  location?: string
  /** This participant is the signed-in viewer. */
  you?: true
  /** A sheet entry nobody has signed in to yet, which the (unmatched) viewer may claim. */
  claimable?: true
  /** The claimable entry the viewer's sign-in most likely belongs to. */
  suggested?: true
}

export interface ApiWish {
  wish: string
  updatedAt: string
}

export type Provider = 'microsoft' | 'google' | 'github' | 'invite'

/** Public organiser settings from santa.config.json, readable before signing in. */
export interface ConfigResponse {
  event?: Record<string, unknown>
  messages?: unknown
  providers: Provider[]
  domains: string[]
  selfRegistration: boolean
  /** People can register themselves with the organiser's shared join code. */
  joinWithCode: boolean
  drawOpen: boolean
  /** An organiser has filled in the setup form. */
  setupDone: boolean
}

export interface MeResponse {
  /** Email, `github:username` or `invite:<participant id>`. */
  identity: string
  email: string | null
  name: string | null
  provider: Provider
  /** Whether this account may take part (on the list, or an allowed email domain). */
  allowed: boolean
  /** Organisers listed in santa.config.json can open the admin page. */
  admin: boolean
  domains: string[]
  selfRegistration: boolean
  drawOpen: boolean
  joinOpen: boolean
  participant: ApiParticipant | null
  wish: ApiWish | null
  assignment: Assignment | null
}

export interface JoinInput {
  name: string
  location?: string
  wish?: string
}

export class ApiRequestError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function call<T>(path: string, init?: { method: 'POST' | 'PUT'; body?: unknown }): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method: init?.method ?? 'GET',
    credentials: 'same-origin',
    headers: init ? { 'content-type': 'application/json' } : undefined,
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  })
  const data = (await response.json().catch(() => null)) as { error?: string } | null
  if (!response.ok) {
    throw new ApiRequestError(response.status, data?.error ?? 'We couldn’t reach the village records just now. Please try again.')
  }
  return data as T
}

export const azureApi = {
  me: () => call<MeResponse>('me'),
  participants: () => call<ApiParticipant[]>('participants'),
  join: (input: JoinInput) => call<ApiParticipant>('participants/join', { method: 'POST', body: input }),
  claim: (participantId: string) => call<ApiParticipant>('participants/claim', { method: 'POST', body: { participantId } }),
  saveWish: (wish: string) => call<ApiWish>('wish', { method: 'PUT', body: { wish } }),
  draw: () => call<Assignment>('draw', { method: 'POST' }),
  recipient: () => call<{ recipient: ApiParticipant; wish: ApiWish | null }>('recipient'),
  /** Registers with the shared join code and signs this browser in as the new participant. */
  joinWithCode: (input: JoinInput & { code: string }) => call<{ id: string; name: string }>('auth/join', { method: 'POST', body: input }),
}

export type Connection =
  | { status: 'ok'; config: ConfigResponse; me: MeResponse }
  /** Nobody is signed in (or the session expired): show the sign-in screen. */
  | { status: 'signin'; config: ConfigResponse }
  /** No API is being served here at all (a static preview without one). */
  | { status: 'absent' }
  /** The API is there but failing, even after retries. */
  | { status: 'error' }

const here = () => window.location.pathname + window.location.hash

/** Where each provider's sign-in starts; all of them come back to `returnTo`. */
export function signInUrl(provider: Exclude<Provider, 'invite'>, returnTo = here()): string {
  const back = encodeURIComponent(returnTo || '/')
  if (provider === 'google') return `/api/auth/google?redirect=${back}`
  return `/.auth/login/${provider === 'microsoft' ? 'aad' : 'github'}?post_login_redirect_uri=${back}`
}

export const signOutUrl = '/api/auth/logout'

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

type Fetched = { kind: 'ok'; data: unknown } | { kind: 'signin' } | { kind: 'absent' } | { kind: 'error' }

async function fetchJson(path: string): Promise<Fetched> {
  try {
    const response = await fetch(`/api/${path}`, { credentials: 'same-origin', redirect: 'manual', cache: 'no-store' })
    if (response.type === 'opaqueredirect' || response.status === 401) return { kind: 'signin' }
    const json = response.headers.get('content-type')?.includes('application/json')
    if (response.ok && json) return { kind: 'ok', data: await response.json() }
    if (response.status === 404 || (response.ok && !json)) return { kind: 'absent' }
  } catch {
    // Network hiccup: retried below.
  }
  return { kind: 'error' }
}

/**
 * Loads the organiser's settings and the signed-in viewer. Retries briefly, because
 * the first request after a quiet spell can fail while the API wakes up.
 */
export async function connectAzure(attempts = 3): Promise<Connection> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (attempt) await wait(1200 * attempt)
    const config = await fetchJson('config')
    if (config.kind === 'absent') return { status: 'absent' }
    if (config.kind !== 'ok') continue
    const me = await fetchJson('me')
    if (me.kind === 'signin') return { status: 'signin', config: config.data as ConfigResponse }
    if (me.kind === 'ok') return { status: 'ok', config: config.data as ConfigResponse, me: me.data as MeResponse }
  }
  return { status: 'error' }
}

export function toEmployee(participant: ApiParticipant): Employee {
  return {
    id: participant.id,
    name: participant.name,
    preferredName: participant.name.split(/\s+/)[0],
    department: '',
    ...(participant.location ? { location: participant.location } : {}),
  }
}

const toWishlist = (employeeId: EmployeeId, wish: ApiWish | null): Wishlist => ({
  employeeId,
  wish: wish?.wish ?? '',
  items: [],
  updatedAt: wish?.updatedAt ?? new Date().toISOString(),
})

interface AzureApiOptions {
  /** The viewer's participant id, if they're on the list. */
  viewerId: () => EmployeeId | null
  /** The viewer's own draw, as returned by /api/me. */
  assignment: Assignment | null
  messages: ChristmasMessage[]
}

/** `ChristmasApi` backed by the Azure API; the server only ever answers for the signed-in viewer. */
export function createAzureChristmasApi({ viewerId, assignment, messages }: AzureApiOptions): ChristmasApi {
  let people: Promise<Employee[]> | null = null
  let own = assignment
  const list = () => (people ??= azureApi.participants().then((all) => all.map(toEmployee)))

  return {
    listEmployees: async () => {
      people = null
      return list()
    },
    getEmployee: async (id) => (await list()).find((person) => person.id === id) ?? null,
    getAssignment: async (giverId) => (own && own.giverId === giverId && giverId === viewerId() ? own : null),
    drawSnowflake: async () => (own = await azureApi.draw()),
    getWishlist: async (employeeId) => {
      if (employeeId === viewerId()) return toWishlist(employeeId, (await azureApi.me()).wish)
      const { recipient, wish } = await azureApi.recipient()
      return recipient.id === employeeId ? toWishlist(employeeId, wish) : null
    },
    listMessages: async () => messages,
  }
}

export interface AdminState {
  drawOpen: boolean
  /** The circle is fixed (the draw has opened at least once). */
  locked: boolean
  joinOpen: boolean
  joinCode: string
  /** Pairs who won't draw each other, as participant ids. */
  exclusions: [string, string][]
  /** The event details people see (santa.config.json plus anything saved in the setup form). */
  event: Record<string, unknown>
  setupDone: boolean
}

export interface AdminParticipant extends ApiParticipant {
  email: string | null
  aliases: string[]
  source: 'sheet' | 'self'
  linked: boolean
  lateJoin: boolean
  hasWish: boolean
  drawnAt: string | null
  inviteLink: string
}

export interface AdminPerson {
  name: string
  email?: string
  location?: string
  wish?: string
}

/** Organiser-only endpoints; the API refuses them for anyone not in `auth.admins`. */
export const adminApi = {
  overview: () => call<{ state: AdminState; providers: Provider[]; participants: AdminParticipant[] }>('admin/overview'),
  pairings: () => call<{ giver: string; recipient: string; drawnAt: string }[]>('admin/pairings'),
  add: (people: AdminPerson[]) => call<{ added: string[]; skipped: { name: string; reason: string }[] }>('admin/participants', { method: 'POST', body: { people } }),
  remove: (id: string) => call<{ removed: string }>('admin/participants/remove', { method: 'POST', body: { id } }),
  unlink: (id: string) => call<{ unlinked: string }>('admin/participants/unlink', { method: 'POST', body: { id } }),
  update: (change: { drawOpen?: boolean; joinCode?: string; event?: Record<string, unknown>; exclusions?: [string, string][] }) => call<AdminState>('admin/state', { method: 'POST', body: change }),
}
