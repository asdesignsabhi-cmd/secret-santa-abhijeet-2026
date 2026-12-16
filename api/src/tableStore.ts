import { TableClient } from '@azure/data-tables'
import type { Draw, EventState, Participant, Store, Wish } from './types.ts'

/**
 * One table, four partitions: `participant`, `wish` and `draw`, each keyed by
 * participant id (ids are slugs, so always valid row keys), plus `meta/state`.
 */
export const TABLE = 'santa'

const P = 'participant'
const W = 'wish'
const D = 'draw'
const M = 'meta'
const STATE = 'state'

interface ParticipantEntity {
  partitionKey: string
  rowKey: string
  name: string
  location?: string
  email?: string
  aliases?: string
  source: string
  linkedAt?: string
  joinedAt?: string
  lateJoin?: boolean
  etag?: string
}

const status = (error: unknown) => (error as { statusCode?: number }).statusCode

function toParticipant(entity: ParticipantEntity): Participant {
  let aliases: string[] = []
  try {
    const parsed = JSON.parse(entity.aliases ?? '[]')
    if (Array.isArray(parsed)) aliases = parsed.filter((alias): alias is string => typeof alias === 'string')
  } catch {
    // A hand-edited alias list that isn't JSON is ignored rather than breaking sign-in.
  }
  return {
    id: entity.rowKey,
    name: entity.name,
    ...(entity.location ? { location: entity.location } : {}),
    ...(entity.email ? { email: entity.email.toLowerCase() } : {}),
    aliases: aliases.map((alias) => alias.toLowerCase()),
    source: entity.source === 'self' ? 'self' : 'sheet',
    ...(entity.linkedAt ? { linkedAt: entity.linkedAt } : {}),
    ...(entity.joinedAt ? { joinedAt: entity.joinedAt } : {}),
    ...(entity.lateJoin ? { lateJoin: true } : {}),
    ...(entity.etag ? { etag: entity.etag } : {}),
  }
}

function toEntity(participant: Participant): ParticipantEntity {
  return {
    partitionKey: P,
    rowKey: participant.id,
    name: participant.name,
    location: participant.location ?? '',
    email: participant.email ?? '',
    aliases: JSON.stringify(participant.aliases),
    source: participant.source,
    linkedAt: participant.linkedAt ?? '',
    joinedAt: participant.joinedAt ?? '',
    lateJoin: participant.lateJoin ?? false,
  }
}

async function getEntity<T extends object>(client: TableClient, partition: string, id: string): Promise<T | null> {
  try {
    return (await client.getEntity<T>(partition, id)) as T
  } catch (error) {
    if (status(error) === 404) return null
    throw error
  }
}

async function createEntity(client: TableClient, entity: { partitionKey: string; rowKey: string }): Promise<boolean> {
  try {
    await client.createEntity(entity)
    return true
  } catch (error) {
    if (status(error) === 409) return false
    throw error
  }
}

async function listPartition<T extends object>(client: TableClient, partition: string): Promise<T[]> {
  const items: T[] = []
  for await (const entity of client.listEntities<T>({ queryOptions: { filter: `PartitionKey eq '${partition}'` } })) items.push(entity)
  return items
}

async function deleteEntity(client: TableClient, partition: string, id: string): Promise<void> {
  try {
    await client.deleteEntity(partition, id)
  } catch (error) {
    if (status(error) !== 404) throw error
  }
}

const toDraw = (entity: Draw) => ({ giverId: entity.giverId, recipientId: entity.recipientId, drawnAt: entity.drawnAt ?? '' })

export function createTableStore(connectionString: string): Store & { client: TableClient; ensureTable(): Promise<void> } {
  const client = TableClient.fromConnectionString(connectionString, TABLE)

  return {
    client,
    ensureTable: async () => {
      try {
        await client.createTable()
      } catch (error) {
        if (status(error) !== 409) throw error
      }
    },

    listParticipants: async () => (await listPartition<ParticipantEntity>(client, P)).map(toParticipant),

    getParticipant: async (id) => {
      const entity = await getEntity<ParticipantEntity>(client, P, id)
      return entity ? toParticipant(entity) : null
    },

    createParticipant: (participant) => createEntity(client, toEntity(participant)),

    updateParticipant: async (participant) => {
      try {
        await client.updateEntity(toEntity(participant), 'Replace', { etag: participant.etag ?? '*' })
        return true
      } catch (error) {
        if (status(error) === 412 || status(error) === 404) return false
        throw error
      }
    },

    deleteParticipant: async (id) => {
      await deleteEntity(client, P, id)
      await deleteEntity(client, W, id)
    },

    getWish: async (id) => {
      const entity = await getEntity<Wish>(client, W, id)
      return entity ? { wish: entity.wish ?? '', updatedAt: entity.updatedAt } : null
    },

    putWish: async (id, wish) => {
      await client.upsertEntity({ partitionKey: W, rowKey: id, ...wish }, 'Replace')
    },

    listWishes: async () =>
      (await listPartition<Wish & { rowKey: string }>(client, W)).map((entity) => ({ id: entity.rowKey, wish: entity.wish ?? '', updatedAt: entity.updatedAt })),

    getDraw: async (giverId) => {
      const entity = await getEntity<Draw>(client, D, giverId)
      return entity ? toDraw(entity) : null
    },

    listDraws: async () => (await listPartition<Draw>(client, D)).map(toDraw),

    createDraw: (draw) => createEntity(client, { partitionKey: D, rowKey: draw.giverId, ...draw }),

    markDrawn: async (draw) => {
      await client.updateEntity({ partitionKey: D, rowKey: draw.giverId, drawnAt: draw.drawnAt }, 'Merge')
    },

    getState: async () => {
      const entity = await getEntity<EventState & { etag?: string }>(client, M, STATE)
      if (!entity) return null
      return {
        drawOpen: entity.drawOpen === true,
        locked: entity.locked === true,
        joinCode: entity.joinCode ?? '',
        seed: entity.seed ?? '',
        secret: entity.secret ?? '',
        event: typeof entity.event === 'string' ? entity.event : '',
        exclusions: typeof entity.exclusions === 'string' ? entity.exclusions : '',
        ...(entity.etag ? { etag: entity.etag } : {}),
      }
    },

    saveState: async ({ etag, ...state }) => {
      const entity = { partitionKey: M, rowKey: STATE, ...state }
      if (!etag) return createEntity(client, entity)
      try {
        await client.updateEntity(entity, 'Replace', { etag })
        return true
      } catch (error) {
        if (status(error) === 412 || status(error) === 404) return false
        throw error
      }
    },
  }
}
