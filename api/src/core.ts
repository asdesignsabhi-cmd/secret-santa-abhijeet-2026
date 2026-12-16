/**
 * Server-side rules for the Secret Santa. Pure functions over a `Store`, so the
 * same logic runs against Azure Table Storage in production and an in-memory
 * store in tests and `npm run dev`.
 *
 * Privacy rules enforced here:
 * - Everyone taking part can see who else is (name + location only).
 * - A wish is only returned to its owner, and to their Secret Santa once drawn.
 * - A draw is only ever returned to the person who drew it — and to organisers,
 *   who can reveal the pairings on the admin page if they choose to.
 */
import { createSecretSantaCycle } from '../../src/data/assignments.ts'
import type { Exclusion } from '../../src/data/assignments.ts'
import { inviteLink, randomToken } from './auth.ts'
import type { Principal } from './auth.ts'
import type { Settings } from './config.ts'
import type { Draw, EventState, Participant, Store, Wish } from './types.ts'

export type { Principal } from './auth.ts'
export type { Settings } from './config.ts'
export type { Draw, EventState, Participant, Store, Wish } from './types.ts'

/** Everything a rule needs to answer one request. */
export interface Context {
  store: Store
  settings: Settings
  state: EventState
  principal: Principal | null
  /** Public origin of the site, e.g. https://santa.example.com — used to build invite links. */
  origin: string
}

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const MAX_WISH = 600
const MAX_NAME = 60
const MAX_LOCATION = 40
const MAX_IMPORT = 500

const tidy = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '')

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

/** Loads the event state, creating it (closed draw, fresh secrets) on first use. */
export async function ensureState(store: Store): Promise<EventState> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await store.getState()
    if (current?.seed && current.secret) return current
    const fresh: EventState = {
      drawOpen: current?.drawOpen ?? false,
      locked: current?.locked ?? false,
      joinCode: current?.joinCode ?? '',
      seed: current?.seed || randomToken(),
      secret: current?.secret || randomToken(32),
      event: current?.event ?? '',
      exclusions: current?.exclusions ?? '',
      ...(current?.etag ? { etag: current.etag } : {}),
    }
    if (await store.saveState(fresh)) return (await store.getState()) ?? fresh
  }
  throw new ApiError(503, 'The village records are busy — please try again.')
}

export const joinOpen = (state: EventState) => !state.locked && !state.drawOpen

/** Whether the email domain (or, for non-email sign-ins, the open setting) lets this account in. */
export function domainAllowed(principal: Principal, domains: string[]): boolean {
  if (!domains.length) return !principal.id.startsWith('invite:')
  const domain = principal.email?.split('@').pop() ?? ''
  return domains.includes(domain)
}

const matches = (participant: Participant, id: string) =>
  participant.email === id || participant.aliases.includes(id) || id === `invite:${participant.id}`

export const findViewer = (participants: Participant[], id: string) => participants.find((participant) => matches(participant, id)) ?? null

export function isAdmin(principal: Principal | null, settings: Settings, viewer: Participant | null = null): boolean {
  if (!principal) return false
  return settings.admins.includes(principal.id) || Boolean(viewer?.email && settings.admins.includes(viewer.email))
}

const publicView = (participant: Participant) => ({
  id: participant.id,
  name: participant.name,
  ...(participant.location ? { location: participant.location } : {}),
})

export type PublicParticipant = ReturnType<typeof publicView>

const signInFirst = () => new ApiError(401, 'Please sign in.')

/** The viewer, the full list, and whether they may take part (on the list, or from an allowed domain). */
async function access(ctx: Context) {
  const principal = ctx.principal
  if (!principal) throw signInFirst()
  const all = await ctx.store.listParticipants()
  const viewer = findViewer(all, principal.id)
  return { principal, all, viewer, allowed: Boolean(viewer) || domainAllowed(principal, ctx.settings.domains) }
}

function refused(settings: Settings): ApiError {
  const domains = settings.domains.map((domain) => `@${domain}`).join(', ')
  return new ApiError(403, domains ? `Only ${domains} accounts can take part — or ask the organiser to add you.` : 'Ask the organiser to add you to the list.')
}

async function requireAllowed(ctx: Context) {
  const result = await access(ctx)
  if (!result.allowed) throw refused(ctx.settings)
  return result
}

async function requireViewer(ctx: Context) {
  const result = await requireAllowed(ctx)
  if (!result.viewer) throw new ApiError(403, 'You’re not on the participant list yet.')
  return { ...result, viewer: result.viewer }
}

/** Draws stored with an empty `drawnAt` are reserved for a late joiner's splice and stay hidden until drawn. */
const isDrawn = (draw: Draw | null) => Boolean(draw?.drawnAt)

/** Public settings for the sign-in screen and landing page; no sign-in needed. */
/** The organiser's saved event details (from the setup form), or `{}` before setup. */
function savedEvent(state: EventState): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(state.event || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** santa.config.json's `event`, with anything the organiser saved on the admin page on top. */
const mergedEvent = (ctx: Context) => ({ ...ctx.settings.public.event, ...savedEvent(ctx.state) })

export function getConfig(ctx: Context) {
  const { settings, state } = ctx
  return {
    ...settings.public,
    event: mergedEvent(ctx),
    /** Whether an organiser has been through the setup form yet. */
    setupDone: Boolean(state.event),
    providers: settings.providers.filter((provider) => provider !== 'google' || settings.google),
    domains: settings.domains,
    selfRegistration: settings.selfRegistration,
    /** Invite mode: a shared join code is set and people can still register with it. */
    joinWithCode: settings.providers.includes('invite') && settings.selfRegistration && Boolean(state.joinCode) && joinOpen(state),
    drawOpen: state.drawOpen,
  }
}

export async function getMe(ctx: Context) {
  const { principal, viewer: found, allowed } = await access(ctx)
  let viewer = found
  if (viewer && !viewer.linkedAt) {
    // First sign-in for this entry: mark it linked so nobody else can claim it.
    const linked = { ...viewer, linkedAt: new Date().toISOString() }
    if (await ctx.store.updateParticipant(linked)) viewer = linked
  }
  const base = {
    identity: principal.id,
    email: principal.email ?? null,
    name: principal.name ?? null,
    provider: principal.provider,
    allowed,
    admin: isAdmin(principal, ctx.settings, viewer),
    domains: ctx.settings.domains,
    selfRegistration: ctx.settings.selfRegistration,
    drawOpen: ctx.state.drawOpen,
    joinOpen: joinOpen(ctx.state),
  }
  if (!viewer || !allowed) return { ...base, participant: null, wish: null, assignment: null }
  const [wish, draw] = await Promise.all([ctx.store.getWish(viewer.id), ctx.store.getDraw(viewer.id)])
  return { ...base, participant: publicView(viewer), wish, assignment: isDrawn(draw) ? draw : null }
}

const letters = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '')

/**
 * Whether a sign-in plausibly belongs to a list entry stored under another address —
 * e.g. `jsmith@` for "Jane Smith" / `jane.smith@`. Only used to suggest a name; the viewer still confirms it.
 */
export function looksLike(participant: Participant, identity: string): boolean {
  const alias = letters(identity.replace(/^github:/, '').split('@')[0] ?? '')
  const words = [...participant.name.split(/\s+/), ...(participant.email?.split('@')[0]?.split(/[._-]/) ?? [])]
    .map(letters)
    .filter((word) => word.length >= 3)
  const first = words[0]
  if (alias.length < 4 || !first) return false
  return alias.startsWith(first.slice(0, 2)) && words.some((word) => word.length >= 4 && alias.includes(word))
}

export async function listParticipants(ctx: Context) {
  const { principal, all, viewer } = await requireAllowed(ctx)
  // Unmatched viewers may link themselves to an organiser-added entry nobody has signed in to yet.
  const claimable = (participant: Participant) => !viewer && participant.source === 'sheet' && !participant.linkedAt
  const likely = all.filter((participant) => claimable(participant) && looksLike(participant, principal.id))
  const suggested = likely.length === 1 ? likely[0]?.id : undefined
  return all
    .map((participant) => ({
      ...publicView(participant),
      ...(participant.id === viewer?.id ? { you: true } : {}),
      ...(claimable(participant) ? { claimable: true } : {}),
      ...(participant.id === suggested ? { suggested: true } : {}),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

interface NewPerson {
  name: string
  location: string
  wish: string
  email: string
}

function readPerson(input: unknown, { emailRequired = false } = {}): NewPerson {
  const body = (input ?? {}) as Record<string, unknown>
  const person = { name: tidy(body.name), location: tidy(body.location), wish: tidy(body.wish), email: tidy(body.email).toLowerCase() }
  if (person.name.length < 2 || person.name.length > MAX_NAME) throw new ApiError(400, `Please enter a name (2–${MAX_NAME} characters).`)
  if (person.location.length > MAX_LOCATION) throw new ApiError(400, `Location can be at most ${MAX_LOCATION} characters.`)
  if (person.wish.length > MAX_WISH) throw new ApiError(400, `A wish can be at most ${MAX_WISH} characters.`)
  if (person.email && !EMAIL.test(person.email)) throw new ApiError(400, `“${person.email}” isn’t an email address.`)
  if (emailRequired && !person.email) throw new ApiError(400, 'Please enter an email address.')
  return person
}

/** Stores a new participant under a free id derived from their name. */
async function addParticipant(store: Store, all: Participant[], fields: Omit<Participant, 'id'>, wish: string): Promise<Participant> {
  const now = new Date().toISOString()
  const base = slugify(fields.name) || 'participant'
  const taken = new Set(all.map((participant) => participant.id))
  for (let n = 1; n < 50; n++) {
    const id = n === 1 ? base : `${base}-${n}`
    if (taken.has(id)) continue
    const participant: Participant = { ...fields, id, joinedAt: fields.joinedAt ?? now }
    if (await store.createParticipant(participant)) {
      if (wish) await store.putWish(id, { wish, updatedAt: now })
      all.push(participant)
      return participant
    }
  }
  throw new ApiError(503, 'Couldn’t add that person just now — please try again.')
}

function requireRegistration(ctx: Context) {
  if (!ctx.settings.selfRegistration) throw new ApiError(403, 'Registration is by invitation — ask the organiser to add you.')
  if (!joinOpen(ctx.state)) throw new ApiError(409, 'The draw has started, so the list is closed. Ask the organiser to add you.')
}

/** A signed-in viewer from an allowed domain adds themselves. */
export async function join(ctx: Context, input: unknown) {
  const { principal, all, viewer } = await requireAllowed(ctx)
  requireRegistration(ctx)
  if (viewer) throw new ApiError(409, 'You’re already on the list.')
  if (principal.id.startsWith('invite:')) throw new ApiError(403, 'Ask the organiser to add you.')
  const person = readPerson(input)
  const now = new Date().toISOString()
  const participant = await addParticipant(
    ctx.store,
    all,
    {
      name: person.name,
      ...(person.location ? { location: person.location } : {}),
      ...(principal.email ? { email: principal.email } : {}),
      aliases: principal.email ? [] : [principal.id],
      source: 'self',
      linkedAt: now,
    },
    person.wish,
  )
  return publicView(participant)
}

/** Invite mode: someone without a sign-in provider registers with the organiser's shared join code. */
export async function joinWithCode(ctx: Context, input: unknown): Promise<Participant> {
  if (!ctx.settings.providers.includes('invite') || !ctx.state.joinCode) throw new ApiError(403, 'Joining with a code isn’t enabled.')
  requireRegistration(ctx)
  const code = tidy((input as { code?: unknown } | null)?.code).toUpperCase()
  if (code !== ctx.state.joinCode.toUpperCase()) throw new ApiError(403, 'That join code isn’t right — check with the organiser.')
  const person = readPerson(input)
  const all = await ctx.store.listParticipants()
  if (all.some((participant) => participant.name.toLowerCase() === person.name.toLowerCase())) {
    throw new ApiError(409, `${person.name} is already on the list. If that’s you, ask the organiser for your personal link.`)
  }
  return addParticipant(
    ctx.store,
    all,
    { name: person.name, ...(person.location ? { location: person.location } : {}), aliases: [], source: 'self', linkedAt: new Date().toISOString() },
    person.wish,
  )
}

/** Links the viewer's sign-in to an organiser-added entry whose email didn't match theirs. */
export async function claim(ctx: Context, input: unknown) {
  const { principal, viewer } = await requireAllowed(ctx)
  const id = tidy((input as { participantId?: unknown } | null)?.participantId)
  if (viewer) throw new ApiError(409, 'Your sign-in is already linked to a name.')
  const participant = id ? await ctx.store.getParticipant(id) : null
  if (!participant) throw new ApiError(404, 'That name isn’t on the list.')
  const taken = `${participant.name} is already linked to another account. If that’s you, ask the organiser to reset it.`
  if (participant.source !== 'sheet' || participant.linkedAt) throw new ApiError(409, taken)
  const linked: Participant = {
    ...participant,
    aliases: [...new Set([...participant.aliases, principal.id])],
    linkedAt: new Date().toISOString(),
  }
  if (!(await ctx.store.updateParticipant(linked))) throw new ApiError(409, taken)
  return publicView(linked)
}

export async function saveWish(ctx: Context, input: unknown) {
  const { viewer } = await requireViewer(ctx)
  const wish = tidy((input as { wish?: unknown } | null)?.wish)
  if (wish.length > MAX_WISH) throw new ApiError(400, `Your wish can be at most ${MAX_WISH} characters.`)
  const saved = { wish, updatedAt: new Date().toISOString() }
  await ctx.store.putWish(viewer.id, saved)
  return saved
}

const MAX_EXCLUSIONS = 200

/** The organiser's “keep apart” pairs. */
export function exclusionsOf(state: EventState): Exclusion[] {
  try {
    const parsed: unknown = JSON.parse(state.exclusions || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (pair): pair is Exclusion => Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' && typeof pair[1] === 'string',
    )
  } catch {
    return []
  }
}

/** The seeded circle, respecting exclusions. Late joiners are left out: their draws are stored when they're spliced in. */
export const circleFor = (participants: Participant[], state: EventState) =>
  createSecretSantaCycle(
    participants.filter((participant) => !participant.lateJoin).map((participant) => participant.id),
    state.seed,
    exclusionsOf(state),
  )

/** Throws a friendly 400 when no circle fits the list and its exclusions. */
function requireDrawPossible(participants: Participant[], state: EventState) {
  if (participants.filter((participant) => !participant.lateJoin).length < 2) return
  try {
    circleFor(participants, state)
  } catch (error) {
    throw new ApiError(400, (error as Error).message)
  }
}

/** Validates `[[idA, idB], …]` against the list: both people exist and differ; duplicates in either order are merged. */
function readExclusions(input: unknown, all: Participant[]): Exclusion[] {
  if (!Array.isArray(input)) throw new ApiError(400, 'Exclusions need to be a list of pairs.')
  if (input.length > MAX_EXCLUSIONS) throw new ApiError(400, `You can keep at most ${MAX_EXCLUSIONS} pairs apart.`)
  const names = new Map(all.map((participant) => [participant.id, participant.name]))
  const seen = new Set<string>()
  const pairs: Exclusion[] = []
  for (const raw of input) {
    const [a, b] = (Array.isArray(raw) ? raw : []).map(tidy)
    if (!a || !b || !names.has(a) || !names.has(b)) throw new ApiError(400, 'One of those people isn’t on the list any more — refresh and try again.')
    if (a === b) throw new ApiError(400, `${names.get(a)} can’t be kept apart from themselves.`)
    const pair = [a, b].sort() as [string, string]
    const key = pair.join('|')
    if (seen.has(key)) continue
    seen.add(key)
    pairs.push(pair)
  }
  return pairs
}

export async function drawSnowflake(ctx: Context) {
  const { viewer, all } = await requireViewer(ctx)
  const existing = await ctx.store.getDraw(viewer.id)
  if (existing && isDrawn(existing)) return existing
  if (!ctx.state.drawOpen) throw new ApiError(409, 'The draw hasn’t opened yet.')
  if (existing) {
    const drawn = { ...existing, drawnAt: new Date().toISOString() }
    await ctx.store.markDrawn(drawn)
    return drawn
  }
  const recipientId = circleFor(all, ctx.state).get(viewer.id)
  if (!recipientId) throw new ApiError(409, 'You’re not part of this year’s draw.')
  const draw: Draw = { giverId: viewer.id, recipientId, drawnAt: new Date().toISOString() }
  if (await ctx.store.createDraw(draw)) return draw
  const raced = await ctx.store.getDraw(viewer.id)
  if (raced) return raced
  throw new ApiError(503, 'Couldn’t save your draw — please try again.')
}

/** The viewer's recipient and their wish — only after the viewer has drawn them. */
export async function getRecipient(ctx: Context) {
  const { viewer } = await requireViewer(ctx)
  const draw = await ctx.store.getDraw(viewer.id)
  if (!draw || !isDrawn(draw)) throw new ApiError(404, 'You haven’t drawn your snowflake yet.')
  const [recipient, wish] = await Promise.all([ctx.store.getParticipant(draw.recipientId), ctx.store.getWish(draw.recipientId)])
  if (!recipient) throw new ApiError(404, 'Your snowflake has left the village.')
  return { recipient: publicView(recipient), wish }
}

// Organiser tools (admin page).

async function requireAdmin(ctx: Context) {
  const { principal, all, viewer } = await access(ctx)
  if (!isAdmin(principal, ctx.settings, viewer)) throw new ApiError(403, 'Only the organisers can open the admin page.')
  return { principal, all }
}

export async function adminOverview(ctx: Context) {
  const { all } = await requireAdmin(ctx)
  const [wishes, draws] = await Promise.all([ctx.store.listWishes(), ctx.store.listDraws()])
  const wished = new Set(wishes.filter((wish) => wish.wish.trim()).map((wish) => wish.id))
  const drawnAt = new Map(draws.filter(isDrawn).map((draw) => [draw.giverId, draw.drawnAt]))
  const { state } = ctx
  return {
    state: stateView(ctx),
    providers: ctx.settings.providers,
    participants: all
      .map((participant) => ({
        ...publicView(participant),
        email: participant.email ?? null,
        aliases: participant.aliases.filter((alias) => alias !== participant.email),
        source: participant.source,
        linked: Boolean(participant.linkedAt),
        lateJoin: Boolean(participant.lateJoin),
        hasWish: wished.has(participant.id),
        drawnAt: drawnAt.get(participant.id) ?? null,
        inviteLink: inviteLink(ctx.origin, state.secret, participant.id),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }
}

/** Who drew whom, in the order they drew. Only completed draws — pending ones stay secret even from organisers. */
export async function adminPairings(ctx: Context) {
  const { all } = await requireAdmin(ctx)
  const names = new Map(all.map((participant) => [participant.id, participant.name]))
  return (await ctx.store.listDraws())
    .filter(isDrawn)
    .sort((a, b) => a.drawnAt.localeCompare(b.drawnAt))
    .map((draw) => ({ giver: names.get(draw.giverId) ?? draw.giverId, recipient: names.get(draw.recipientId) ?? draw.recipientId, drawnAt: draw.drawnAt }))
}

/**
 * Splices a newcomer into the fixed circle without moving anyone else's pairing:
 * a random giver who hasn't drawn yet (G → R) becomes G → new → R.
 */
async function spliceLateJoiner(ctx: Context, all: Participant[], person: NewPerson): Promise<Participant> {
  const pairs = circleFor(all, ctx.state)
  const waiting = [...pairs.keys()].sort(() => Math.random() - 0.5)
  const drawn = new Set((await ctx.store.listDraws()).map((draw) => draw.giverId))
  if (!waiting.some((giverId) => !drawn.has(giverId))) throw new ApiError(409, 'Everyone has already drawn, so there’s no place to fit someone new in.')

  const participant = await addParticipant(
    ctx.store,
    all,
    {
      name: person.name,
      ...(person.location ? { location: person.location } : {}),
      ...(person.email ? { email: person.email } : {}),
      aliases: [],
      source: 'sheet',
      lateJoin: true,
    },
    person.wish,
  )
  for (const giverId of waiting) {
    if (drawn.has(giverId)) continue
    // Storing the giver's draw first fails if they draw at this very moment, so nobody's pairing changes under them.
    if (!(await ctx.store.createDraw({ giverId, recipientId: participant.id, drawnAt: '' }))) continue
    await ctx.store.createDraw({ giverId: participant.id, recipientId: pairs.get(giverId) as string, drawnAt: '' })
    return participant
  }
  await ctx.store.deleteParticipant(participant.id)
  throw new ApiError(409, 'Everyone has already drawn, so there’s no place to fit someone new in.')
}

/** Adds people to the list. Before the draw opens they join the circle; afterwards each is spliced in. */
export async function adminAddParticipants(ctx: Context, input: unknown) {
  const { all } = await requireAdmin(ctx)
  const people = (input as { people?: unknown } | null)?.people
  if (!Array.isArray(people) || !people.length) throw new ApiError(400, 'Add at least one person.')
  if (people.length > MAX_IMPORT) throw new ApiError(400, `Add at most ${MAX_IMPORT} people at a time.`)

  const added: string[] = []
  const skipped: { name: string; reason: string }[] = []
  for (const raw of people) {
    let person: NewPerson
    try {
      person = readPerson(raw)
    } catch (error) {
      skipped.push({ name: tidy((raw as { name?: unknown } | null)?.name) || '(no name)', reason: (error as Error).message })
      continue
    }
    if (person.email && findViewer(all, person.email)) {
      skipped.push({ name: person.name, reason: `${person.email} is already on the list.` })
      continue
    }
    if (ctx.state.locked) {
      await spliceLateJoiner(ctx, all, person)
    } else {
      await addParticipant(
        ctx.store,
        all,
        {
          name: person.name,
          ...(person.location ? { location: person.location } : {}),
          ...(person.email ? { email: person.email } : {}),
          aliases: [],
          source: 'sheet',
        },
        person.wish,
      )
    }
    added.push(person.name)
  }
  return { added, skipped }
}

const participantId = (input: unknown) => tidy((input as { id?: unknown } | null)?.id)

export async function adminRemoveParticipant(ctx: Context, input: unknown) {
  await requireAdmin(ctx)
  if (ctx.state.locked) throw new ApiError(409, 'The draw has started, so removing someone would break the circle.')
  const id = participantId(input)
  if (!id || !(await ctx.store.getParticipant(id))) throw new ApiError(404, 'That person isn’t on the list.')
  await ctx.store.deleteParticipant(id)
  const exclusions = exclusionsOf(ctx.state)
  const kept = exclusions.filter((pair) => !pair.includes(id))
  if (kept.length !== exclusions.length && (await ctx.store.saveState({ ...ctx.state, exclusions: JSON.stringify(kept) }))) {
    ctx.state = (await ctx.store.getState()) ?? ctx.state
  }
  return { removed: id }
}

/** Clears the sign-ins linked to an entry, e.g. after someone claimed the wrong name. */
export async function adminUnlinkParticipant(ctx: Context, input: unknown) {
  await requireAdmin(ctx)
  const participant = await ctx.store.getParticipant(participantId(input))
  if (!participant) throw new ApiError(404, 'That person isn’t on the list.')
  const unlinked: Participant = { ...participant, aliases: [] }
  delete unlinked.linkedAt
  if (!(await ctx.store.updateParticipant(unlinked))) throw new ApiError(409, 'That entry just changed — please try again.')
  return { unlinked: participant.id }
}

const joinCodeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateJoinCode(): string {
  const bytes = randomToken(12)
  let code = ''
  for (let index = 0; index < 8; index++) code += joinCodeAlphabet[bytes.charCodeAt(index) % joinCodeAlphabet.length]
  return `${code.slice(0, 4)}-${code.slice(4)}`
}

const stateView = (ctx: Context) => ({
  drawOpen: ctx.state.drawOpen,
  locked: ctx.state.locked,
  joinOpen: joinOpen(ctx.state),
  joinCode: ctx.state.joinCode,
  exclusions: exclusionsOf(ctx.state),
  event: mergedEvent(ctx),
  setupDone: Boolean(ctx.state.event),
})

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
const CLOCK = /^\d{2}:\d{2}$/

/** Validates the setup form. Blank optional fields are kept as `null` so they override santa.config.json with "to be announced". */
export function readEventSettings(input: unknown): Record<string, unknown> {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const text = (value: unknown, max: number, label: string) => {
    const clean = tidy(value)
    if (clean.length > max) throw new ApiError(400, `${label} can be at most ${max} characters.`)
    return clean || null
  }
  const pattern = (value: unknown, shape: RegExp, label: string) => {
    const clean = tidy(value)
    if (clean && !shape.test(clean)) throw new ApiError(400, `${label} isn’t a valid date or time.`)
    return clean || null
  }
  const name = text(body.name, 80, 'The event name')
  if (!name) throw new ApiError(400, 'Give your Secret Santa a name.')
  const exchange = (body.exchange && typeof body.exchange === 'object' ? body.exchange : {}) as Record<string, unknown>
  const budget = body.budget === null || body.budget === '' || body.budget === undefined ? null : Number(body.budget)
  if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 1_000_000)) throw new ApiError(400, 'The budget needs to be a positive number.')
  const locations = (Array.isArray(body.locations) ? body.locations : [])
    .map((place) => tidy(place).slice(0, 60))
    .filter(Boolean)
    .slice(0, 20)
  return {
    name,
    shortName: text(body.shortName, 40, 'The company name') ?? name,
    tagline: text(body.tagline, 80, 'The tagline'),
    timeZone: text(body.timeZone, 60, 'The time zone'),
    currency: text(body.currency, 3, 'The currency')?.toUpperCase() ?? null,
    locale: text(body.locale, 35, 'The locale'),
    budget: budget || null,
    drawOpens: pattern(body.drawOpens, DATE_TIME, 'When the draw opens'),
    drawCloses: pattern(body.drawCloses, DATE_ONLY, 'The last day to draw'),
    exchange: {
      date: pattern(exchange.date, DATE_ONLY, 'The exchange date'),
      time: pattern(exchange.time, CLOCK, 'The start time'),
      endTime: pattern(exchange.endTime, CLOCK, 'The end time'),
      venue: text(exchange.venue, 120, 'The venue'),
      dressCode: text(exchange.dressCode, 120, 'The dress code'),
    },
    locations,
  }
}

/** Opens or closes the draw, sets the join code, exclusions and event details. Opening the draw for the first time fixes the circle. */
export async function adminUpdateState(ctx: Context, input: unknown) {
  const { all } = await requireAdmin(ctx)
  const body = (input ?? {}) as { drawOpen?: unknown; joinCode?: unknown; event?: unknown; exclusions?: unknown }
  const next: EventState = { ...ctx.state }

  if (typeof body.drawOpen === 'boolean') {
    if (body.drawOpen && all.filter((participant) => !participant.lateJoin).length < 2) {
      throw new ApiError(400, 'Add at least two people before opening the draw.')
    }
    if (body.drawOpen && !next.locked) requireDrawPossible(all, next)
    next.drawOpen = body.drawOpen
    if (body.drawOpen) next.locked = true
  }
  if (body.exclusions !== undefined) {
    if (ctx.state.locked) throw new ApiError(409, 'The draw has started, so the circle is fixed and exclusions can’t change.')
    next.exclusions = JSON.stringify(readExclusions(body.exclusions, all))
    requireDrawPossible(all, next)
  }
  if (body.joinCode === 'generate') next.joinCode = generateJoinCode()
  else if (body.joinCode === '' || body.joinCode === null) next.joinCode = ''
  else if (typeof body.joinCode === 'string') {
    const code = tidy(body.joinCode).toUpperCase()
    if (code.length < 4 || code.length > 40) throw new ApiError(400, 'A join code needs 4–40 characters.')
    next.joinCode = code
  }
  if (body.event !== undefined) next.event = JSON.stringify(readEventSettings(body.event))

  if (!(await ctx.store.saveState(next))) throw new ApiError(409, 'Someone else just changed the settings — refresh and try again.')
  ctx.state = (await ctx.store.getState()) ?? next
  return stateView(ctx)
}

export function createMemoryStore(seed: Participant[] = []): Store {
  const participants = new Map(seed.map((participant) => [participant.id, { ...participant, etag: '1' }]))
  const wishes = new Map<string, Wish>()
  const draws = new Map<string, Draw>()
  let state: EventState | null = null
  const copy = <T>(value: T | undefined) => (value ? { ...value } : null)
  return {
    listParticipants: async () => [...participants.values()].map((participant) => ({ ...participant })),
    getParticipant: async (id) => copy(participants.get(id)),
    createParticipant: async (participant) => {
      if (participants.has(participant.id)) return false
      participants.set(participant.id, { ...participant, etag: '1' })
      return true
    },
    updateParticipant: async (participant) => {
      const current = participants.get(participant.id)
      if (!current || current.etag !== participant.etag) return false
      participants.set(participant.id, { ...participant, etag: String(Number(current.etag) + 1) })
      return true
    },
    deleteParticipant: async (id) => {
      participants.delete(id)
      wishes.delete(id)
    },
    getWish: async (id) => copy(wishes.get(id)),
    putWish: async (id, wish) => void wishes.set(id, { ...wish }),
    listWishes: async () => [...wishes.entries()].map(([id, wish]) => ({ id, ...wish })),
    getDraw: async (id) => copy(draws.get(id)),
    listDraws: async () => [...draws.values()].map((draw) => ({ ...draw })),
    createDraw: async (draw) => {
      if (draws.has(draw.giverId)) return false
      draws.set(draw.giverId, { ...draw })
      return true
    },
    markDrawn: async (draw) => void draws.set(draw.giverId, { ...draw }),
    getState: async () => copy(state ?? undefined),
    saveState: async ({ etag, ...next }) => {
      if ((state?.etag ?? undefined) !== etag) return false
      state = { ...next, etag: String(Number(etag ?? 0) + 1) }
      return true
    },
  }
}
