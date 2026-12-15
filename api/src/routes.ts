import {
  adminAddParticipants,
  adminOverview,
  adminPairings,
  adminRemoveParticipant,
  adminUnlinkParticipant,
  adminUpdateState,
  claim,
  drawSnowflake,
  getConfig,
  getMe,
  getRecipient,
  join,
  listParticipants,
  saveWish,
} from './core.ts'
import type { Context } from './core.ts'

export type Method = 'GET' | 'POST' | 'PUT'
export type Handler = (ctx: Context, body: unknown) => Promise<unknown> | unknown

/** JSON endpoints under /api; the sign-in endpoints (/api/auth/*) live in server.ts. */
export const routes: { name: string; method: Method; path: string; handler: Handler }[] = [
  { name: 'config', method: 'GET', path: 'config', handler: getConfig },
  { name: 'me', method: 'GET', path: 'me', handler: getMe },
  { name: 'participants', method: 'GET', path: 'participants', handler: listParticipants },
  { name: 'join', method: 'POST', path: 'participants/join', handler: join },
  { name: 'claim', method: 'POST', path: 'participants/claim', handler: claim },
  { name: 'wish', method: 'PUT', path: 'wish', handler: saveWish },
  { name: 'draw', method: 'POST', path: 'draw', handler: drawSnowflake },
  { name: 'recipient', method: 'GET', path: 'recipient', handler: getRecipient },
  { name: 'adminOverview', method: 'GET', path: 'admin/overview', handler: adminOverview },
  { name: 'adminPairings', method: 'GET', path: 'admin/pairings', handler: adminPairings },
  { name: 'adminAdd', method: 'POST', path: 'admin/participants', handler: adminAddParticipants },
  { name: 'adminRemove', method: 'POST', path: 'admin/participants/remove', handler: adminRemoveParticipant },
  { name: 'adminUnlink', method: 'POST', path: 'admin/participants/unlink', handler: adminUnlinkParticipant },
  { name: 'adminState', method: 'POST', path: 'admin/state', handler: adminUpdateState },
]
