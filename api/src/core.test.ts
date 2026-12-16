import { describe, expect, it } from 'vitest'
import { inviteLink, principalFromHeader, principalFromSession, sessionCookie, verifyInvite } from './auth.ts'
import type { Principal } from './auth.ts'
import { parseSettings } from './config.ts'
import {
  adminAddParticipants,
  adminOverview,
  adminPairings,
  adminRemoveParticipant,
  adminUpdateState,
  claim,
  createMemoryStore,
  drawSnowflake,
  ensureState,
  getConfig,
  getMe,
  getRecipient,
  join,
  joinWithCode,
  listParticipants,
  looksLike,
  saveWish,
} from './core.ts'
import type { Context, Participant, Store } from './core.ts'

const sheet = (id: string, name: string, email: string): Participant => ({ id, name, email, aliases: [], source: 'sheet', location: 'London' })

const people = () => [
  sheet('jane', 'Jane Doe', 'jane.doe@example.com'),
  sheet('sam', 'Sam Lee', 'sam.lee@example.com'),
  sheet('olivia', 'Olivia Organiser', 'organiser@example.com'),
]

const settings = parseSettings({
  auth: { providers: ['microsoft', 'google', 'github', 'invite'], allowedDomains: ['example.com'], admins: ['organiser@example.com'] },
})

const email = (address: string): Principal => ({ id: address, email: address, provider: 'microsoft' })

async function contextFor(store: Store, principal: Principal | null): Promise<Context> {
  return { store, settings, state: await ensureState(store), principal, origin: 'https://santa.example.com' }
}

async function openDraw(store: Store) {
  await adminUpdateState(await contextFor(store, email('organiser@example.com')), { drawOpen: true })
}

describe('sign-in', () => {
  const header = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64')

  it('reads Microsoft and GitHub sign-ins from Static Web Apps', () => {
    expect(principalFromHeader(header({ identityProvider: 'aad', userDetails: 'Jane.Doe@Example.com', claims: [{ typ: 'name', val: 'Jane' }] }), settings.providers)).toEqual({
      id: 'jane.doe@example.com',
      email: 'jane.doe@example.com',
      name: 'Jane',
      provider: 'microsoft',
    })
    expect(principalFromHeader(header({ identityProvider: 'github', userDetails: 'OctoCat' }), settings.providers)).toMatchObject({ id: 'github:octocat', provider: 'github' })
    expect(principalFromHeader(header({ identityProvider: 'github', userDetails: 'octocat' }), ['microsoft'])).toBeNull()
    expect(principalFromHeader('not base64 json', settings.providers)).toBeNull()
  })

  it('accepts only untampered, unexpired session cookies', () => {
    const { value } = sessionCookie('secret', email('jane.doe@example.com'), true)
    expect(principalFromSession('secret', value, settings.providers)).toMatchObject({ id: 'jane.doe@example.com' })
    expect(principalFromSession('other-secret', value, settings.providers)).toBeNull()
    const [body, signature] = value.split('.')
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body as string, 'base64url').toString()), id: 'organiser@example.com' })).toString('base64url')
    expect(principalFromSession('secret', `${forged}.${signature}`, settings.providers)).toBeNull()
  })

  it('signs personal invite links', () => {
    const link = new URL(inviteLink('https://santa.example.com', 'secret', 'jane'))
    expect(verifyInvite('secret', 'jane', link.searchParams.get('t') as string)).toBe(true)
    expect(verifyInvite('secret', 'sam', link.searchParams.get('t') as string)).toBe(false)
  })

  it('matches the list by email and keeps other domains out', async () => {
    const store = createMemoryStore(people())
    expect((await getMe(await contextFor(store, email('jane.doe@example.com')))).participant).toEqual({ id: 'jane', name: 'Jane Doe', location: 'London' })
    const outsider = await getMe(await contextFor(store, email('someone@gmail.com')))
    expect(outsider).toMatchObject({ allowed: false, participant: null })
    await expect(listParticipants(await contextFor(store, email('someone@gmail.com')))).rejects.toMatchObject({ status: 403 })
  })

  it('lets organisers add people from any domain', async () => {
    const store = createMemoryStore([...people(), sheet('max', 'Max Gmail', 'max@gmail.com')])
    expect(await getMe(await contextFor(store, email('max@gmail.com')))).toMatchObject({ allowed: true, participant: { id: 'max' } })
  })

  it('hides Google when it has no client credentials', async () => {
    const config = getConfig(await contextFor(createMemoryStore(), null))
    expect(config.providers).toEqual(['microsoft', 'github', 'invite'])
  })
})

describe('participant list', () => {
  it('shows everyone by name only, never emails', async () => {
    const list = await listParticipants(await contextFor(createMemoryStore(people()), email('jane.doe@example.com')))
    expect(list.map((person) => person.name)).toEqual(['Jane Doe', 'Olivia Organiser', 'Sam Lee'])
    expect(JSON.stringify(list)).not.toContain('@')
    expect(list.find((person) => person.id === 'jane')).toMatchObject({ you: true })
  })

  it('lets someone add themselves once, until the draw opens', async () => {
    const store = createMemoryStore(people())
    const ctx = await contextFor(store, email('new.person@example.com'))
    await expect(join(ctx, { name: '  New   Person ', location: 'Remote', wish: 'Socks' })).resolves.toEqual({ id: 'new-person', name: 'New Person', location: 'Remote' })
    await expect(join(ctx, { name: 'Again' })).rejects.toMatchObject({ status: 409 })
    await openDraw(store)
    await expect(join(await contextFor(store, email('late@example.com')), { name: 'Late' })).rejects.toMatchObject({ status: 409 })
  })

  it('registers GitHub users under their username', async () => {
    const store = createMemoryStore(people())
    const open = { ...settings, domains: [] }
    const ctx = { ...(await contextFor(store, { id: 'github:octocat', name: 'Octo', provider: 'github' as const })), settings: open }
    await join(ctx, { name: 'Octo Cat' })
    expect((await getMe(ctx)).participant).toMatchObject({ id: 'octo-cat' })
  })

  it('lets an unmatched sign-in claim an unlinked name once', async () => {
    const store = createMemoryStore(people())
    const ctx = await contextFor(store, email('jdoe@example.com'))
    expect((await listParticipants(ctx)).find((person) => person.id === 'jane')).toMatchObject({ claimable: true })
    await claim(ctx, { participantId: 'jane' })
    expect((await getMe(ctx)).participant?.id).toBe('jane')
    await expect(claim(await contextFor(store, email('other@example.com')), { participantId: 'jane' })).rejects.toMatchObject({ status: 409 })
  })

  it('suggests the likely name for an alias', () => {
    expect(looksLike(sheet('jane', 'Jane Doe', 'jane.doe@example.com'), 'janedoe@example.com')).toBe(true)
    expect(looksLike(sheet('jane', 'Jane Doe', 'jane.doe@example.com'), 'samlee@example.com')).toBe(false)
  })
})

describe('invite mode', () => {
  it('registers with the shared join code', async () => {
    const store = createMemoryStore(people())
    await adminUpdateState(await contextFor(store, email('organiser@example.com')), { joinCode: 'snow-2026' })
    const ctx = await contextFor(store, null)
    expect(getConfig(ctx).joinWithCode).toBe(true)
    await expect(joinWithCode(ctx, { code: 'wrong', name: 'Ann' })).rejects.toMatchObject({ status: 403 })
    const ann = await joinWithCode(ctx, { code: 'SNOW-2026', name: 'Ann Other' })
    expect((await getMe(await contextFor(store, { id: `invite:${ann.id}`, provider: 'invite' }))).participant).toMatchObject({ name: 'Ann Other' })
    await expect(joinWithCode(ctx, { code: 'SNOW-2026', name: 'ann other' })).rejects.toMatchObject({ status: 409 })
  })
})

describe('the draw', () => {
  it('stays closed until the organiser opens it, then gives everyone one snowflake', async () => {
    const store = createMemoryStore(people())
    await saveWish(await contextFor(store, email('sam.lee@example.com')), { wish: 'Board games' })
    await expect(drawSnowflake(await contextFor(store, email('jane.doe@example.com')))).rejects.toMatchObject({ status: 409 })
    await openDraw(store)

    const givers = ['jane.doe@example.com', 'sam.lee@example.com', 'organiser@example.com']
    const draws = await Promise.all(givers.map(async (giver) => drawSnowflake(await contextFor(store, email(giver)))))
    expect(new Set(draws.map((draw) => draw.recipientId)).size).toBe(3)
    expect(draws.every((draw) => draw.giverId !== draw.recipientId)).toBe(true)
    // Drawing again returns the same snowflake.
    expect(await drawSnowflake(await contextFor(store, email(givers[0] as string)))).toEqual(draws[0])

    const samsSanta = draws.find((draw) => draw.recipientId === 'sam')
    const santa = givers[draws.indexOf(samsSanta as (typeof draws)[number])] as string
    expect(await getRecipient(await contextFor(store, email(santa)))).toMatchObject({ recipient: { id: 'sam' }, wish: { wish: 'Board games' } })
  })
})

describe('organiser tools', () => {
  const organiser = (store: Store) => contextFor(store, email('organiser@example.com'))

  it('is only for admins', async () => {
    const store = createMemoryStore(people())
    await expect(adminOverview(await contextFor(store, email('jane.doe@example.com')))).rejects.toMatchObject({ status: 403 })
    expect((await getMe(await organiser(store))).admin).toBe(true)
  })

  it('imports people, then locks the list when the draw opens', async () => {
    const store = createMemoryStore(people())
    const result = await adminAddParticipants(await organiser(store), {
      people: [{ name: 'New One', email: 'new.one@example.com' }, { name: 'Dupe', email: 'jane.doe@example.com' }, { name: 'x' }],
    })
    expect(result.added).toEqual(['New One'])
    expect(result.skipped.map((skip) => skip.name)).toEqual(['Dupe', 'x'])
    await adminRemoveParticipant(await organiser(store), { id: 'new-one' })

    await expect(adminUpdateState(await contextFor(createMemoryStore([]), email('organiser@example.com')), { drawOpen: true })).rejects.toMatchObject({ status: 400 })
    await openDraw(store)
    await adminUpdateState(await organiser(store), { drawOpen: false })
    const overview = await adminOverview(await organiser(store))
    expect(overview.state).toMatchObject({ drawOpen: false, locked: true, joinOpen: false })
    await expect(adminRemoveParticipant(await organiser(store), { id: 'jane' })).rejects.toMatchObject({ status: 409 })
  })

  it('splices a late joiner in without moving anyone’s snowflake', async () => {
    const store = createMemoryStore([...people(), sheet('priya', 'Priya Shah', 'priya.shah@example.com')])
    await openDraw(store)
    const first = await drawSnowflake(await contextFor(store, email('jane.doe@example.com')))
    await adminAddParticipants(await organiser(store), { people: [{ name: 'Late Comer', email: 'late@example.com' }] })

    const givers = ['jane.doe@example.com', 'sam.lee@example.com', 'organiser@example.com', 'priya.shah@example.com', 'late@example.com']
    const draws: Awaited<ReturnType<typeof drawSnowflake>>[] = []
    for (const giver of givers) draws.push(await drawSnowflake(await contextFor(store, email(giver))))
    expect(draws[0]).toEqual(first)
    expect(new Set(draws.map((draw) => draw.recipientId)).size).toBe(5)
    expect(draws.some((draw) => draw.recipientId === 'late-comer')).toBe(true)

    const pairings = await adminPairings(await organiser(store))
    expect(pairings).toHaveLength(5)
    expect(pairings[0]).toMatchObject({ giver: 'Jane Doe' })
  })

  it('lists invite links and draw progress', async () => {
    const store = createMemoryStore(people())
    await openDraw(store)
    await drawSnowflake(await contextFor(store, email('sam.lee@example.com')))
    const { participants } = await adminOverview(await organiser(store))
    expect(participants.find((person) => person.id === 'sam')?.drawnAt).toBeTruthy()
    expect(participants.find((person) => person.id === 'jane')).toMatchObject({ drawnAt: null, email: 'jane.doe@example.com' })
    expect(participants[0]?.inviteLink).toMatch(/^https:\/\/santa\.example\.com\/api\/auth\/invite\?p=/)
  })
})

describe('setup form', () => {
  it('saves the organiser’s event details over the config file and marks setup done', async () => {
    const store = createMemoryStore(people())
    const organiser = email('organiser@example.com')
    const base = { ...settings, public: { event: { name: 'From the file', currency: 'GBP', exchange: { venue: 'Atrium' } } } }
    const before = getConfig({ ...(await contextFor(store, null)), settings: base })
    expect(before).toMatchObject({ setupDone: false, event: { name: 'From the file' } })

    await adminUpdateState({ ...(await contextFor(store, organiser)), settings: base }, {
      event: { name: '  Northwind  Santa ', shortName: '', budget: '30', exchange: { date: '2026-12-22', venue: '' }, locations: ['Oslo', ' ', 'Remote'] },
    })
    const after = getConfig({ ...(await contextFor(store, null)), settings: base })
    expect(after.setupDone).toBe(true)
    expect(after.event).toMatchObject({
      name: 'Northwind Santa',
      shortName: 'Northwind Santa',
      budget: 30,
      exchange: { date: '2026-12-22', venue: null },
      locations: ['Oslo', 'Remote'],
    })
  })

  it('rejects a missing name or malformed dates, and non-organisers', async () => {
    const store = createMemoryStore(people())
    const organiser = await contextFor(store, email('organiser@example.com'))
    await expect(adminUpdateState(organiser, { event: { name: ' ' } })).rejects.toMatchObject({ status: 400 })
    await expect(adminUpdateState(organiser, { event: { name: 'Santa', drawOpens: '15/12/2026' } })).rejects.toMatchObject({ status: 400 })
    await expect(adminUpdateState(await contextFor(store, email('jane.doe@example.com')), { event: { name: 'Mine now' } })).rejects.toMatchObject({ status: 403 })
  })
})

describe('keeping people apart', () => {
  const four = () => [...people(), sheet('priya', 'Priya Shah', 'priya.shah@example.com')]
  const organiser = (store: Store) => contextFor(store, email('organiser@example.com'))

  it('never pairs excluded people, and freezes the rules once the draw opens', async () => {
    for (let round = 0; round < 15; round++) {
      const store = createMemoryStore(four())
      const state = await adminUpdateState(await organiser(store), { exclusions: [['jane', 'sam'], ['sam', 'jane'], ['olivia', 'priya']] })
      expect(state.exclusions).toEqual([['jane', 'sam'], ['olivia', 'priya']])
      await openDraw(store)
      const givers = ['jane.doe@example.com', 'sam.lee@example.com', 'organiser@example.com', 'priya.shah@example.com']
      const pairs = new Map<string, string>()
      for (const giver of givers) {
        const draw = await drawSnowflake(await contextFor(store, email(giver)))
        pairs.set(draw.giverId, draw.recipientId)
      }
      expect(pairs.get('jane')).not.toBe('sam')
      expect(pairs.get('sam')).not.toBe('jane')
      expect(pairs.get('olivia')).not.toBe('priya')
      expect(pairs.get('priya')).not.toBe('olivia')
      expect(new Set(pairs.values()).size).toBe(4)
      if (round === 0) await expect(adminUpdateState(await organiser(store), { exclusions: [] })).rejects.toMatchObject({ status: 409 })
    }
  })

  it('refuses rules that make the draw impossible, unknown people, and drops a removed person’s rules', async () => {
    const store = createMemoryStore(people())
    await expect(adminUpdateState(await organiser(store), { exclusions: [['jane', 'sam']] })).rejects.toMatchObject({
      status: 400,
      message: expect.stringMatching(/No draw is possible/),
    })
    await expect(adminUpdateState(await organiser(store), { exclusions: [['jane', 'nobody']] })).rejects.toMatchObject({ status: 400 })
    await expect(adminUpdateState(await organiser(store), { exclusions: [['jane', 'jane']] })).rejects.toMatchObject({ status: 400 })

    await adminAddParticipants(await organiser(store), { people: [{ name: 'Priya Shah' }] })
    await adminUpdateState(await organiser(store), { exclusions: [['jane', 'priya-shah']] })
    await adminRemoveParticipant(await organiser(store), { id: 'priya-shah' })
    expect((await adminOverview(await organiser(store))).state.exclusions).toEqual([])
  })
})
